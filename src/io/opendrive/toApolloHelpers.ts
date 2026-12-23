/** Pure helpers for OpenDRIVE → Apollo HD map entity conversion. */

import * as martinez from 'martinez-polygon-clipping';
import type {
  MultiPolygon as PCMultiPolygon,
  Polygon as PCPolygon,
  Ring,
} from 'martinez-polygon-clipping';
import type {
  ApolloPolygon,
  AreaType,
  BarrierGateType,
  BoundaryLineType,
  Curve,
  CurveSegment,
  LaneBoundary,
  LaneBoundaryTypeEntry,
  LaneDirection,
  LaneSampleAssociation,
  LaneType,
  SignalEntity,
  SubsignalType,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import type { PointXY, Projection } from '@/io/proto/projection';
import type {
  LaneSection,
  OpenDriveLane,
  OpenDriveRoad,
  PlanViewGeometry,
  RoadObject,
  RoadObjectOutline,
  RoadObjectRepeat,
  RoadPose,
  RoadSignal,
  SignalValidity,
} from '@/io/opendrive/types';
import {
  evaluateRoadPose,
  laneOffsetAt,
  normalizeAngle,
  roadPointToWorld,
} from '@/io/opendrive/geometry';

export const WGS84_IDENTITY_PROJ = '+proj=longlat +datum=WGS84 +no_defs';
const EPSILON = 1e-9;
const MAX_SAMPLE_STEP = 2;
const MAX_SUBDIVISIONS = 128;

export type EnuPoint = PointXY;

export interface OpenDriveConversionDiagnostic {
  severity: 'warning' | 'info';
  code: string;
  message: string;
}

export interface ConversionContext {
  projection: Projection;
  diagnostics: OpenDriveConversionDiagnostic[];
  diagnosticKeys: Set<string>;
  bounds: { minX: number; minY: number; maxX: number; maxY: number } | null;
  usedEntityIds: Set<string>;
}

export function createConversionContext(
  projection: Projection,
  diagnostics: OpenDriveConversionDiagnostic[],
): ConversionContext {
  return {
    projection,
    diagnostics,
    diagnosticKeys: new Set(),
    bounds: null,
    usedEntityIds: new Set(),
  };
}

export function addDiagnostic(
  ctx: ConversionContext,
  severity: OpenDriveConversionDiagnostic['severity'],
  code: string,
  message: string,
): void {
  const key = `${severity}|${code}|${message}`;
  if (ctx.diagnosticKeys.has(key)) return;
  ctx.diagnosticKeys.add(key);
  ctx.diagnostics.push({ severity, code, message });
}

/** Allocate a globally unique entity id, deterministically suffixing `#2`, `#3`, ... on collision. */
export function allocateEntityId(
  ctx: ConversionContext,
  base: string,
  kind: string,
  label: string,
): string {
  if (!ctx.usedEntityIds.has(base)) {
    ctx.usedEntityIds.add(base);
    return base;
  }
  let suffix = 2;
  let candidate = `${base}#${suffix}`;
  while (ctx.usedEntityIds.has(candidate)) {
    suffix += 1;
    candidate = `${base}#${suffix}`;
  }
  ctx.usedEntityIds.add(candidate);
  addDiagnostic(
    ctx,
    'info',
    `duplicate-${kind}-id`,
    `${label}: duplicate id "${base}" renamed to "${candidate}"`,
  );
  return candidate;
}

function extendBounds(ctx: ConversionContext, point: GeoPoint): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
  const bounds = ctx.bounds;
  if (!bounds) {
    ctx.bounds = { minX: point.x, minY: point.y, maxX: point.x, maxY: point.y };
    return;
  }
  if (point.x < bounds.minX) bounds.minX = point.x;
  if (point.x > bounds.maxX) bounds.maxX = point.x;
  if (point.y < bounds.minY) bounds.minY = point.y;
  if (point.y > bounds.maxY) bounds.maxY = point.y;
}

export function projectEnuPoint(ctx: ConversionContext, point: EnuPoint): GeoPoint {
  const projected = ctx.projection.toLonLat(point);
  const geo: GeoPoint =
    projected.z === undefined
      ? { x: projected.x, y: projected.y }
      : { x: projected.x, y: projected.y, z: projected.z };
  extendBounds(ctx, geo);
  return geo;
}

function poseToEnu(pose: RoadPose): EnuPoint {
  return pose.z === undefined ? { x: pose.x, y: pose.y } : { x: pose.x, y: pose.y, z: pose.z };
}

// ─── Lane section bounds / sampling ─────────────────────────────────────

export interface LaneBounds {
  innerT: number;
  outerT: number;
}

function pickAtOrBefore<T>(records: readonly T[], s: number, sOf: (record: T) => number): T | null {
  let chosen: T | null = null;
  for (const record of records) {
    if (sOf(record) <= s + EPSILON) chosen = record;
  }
  return chosen ?? records[0] ?? null;
}

function evalCubic(record: { a: number; b: number; c: number; d: number }, ds: number): number {
  return record.a + record.b * ds + record.c * ds * ds + record.d * ds * ds * ds;
}

function laneWidthAt(lane: OpenDriveLane, sectionS: number, s: number): number {
  if (lane.width.length === 0) return 0;
  const localS = s - sectionS;
  const record = pickAtOrBefore(lane.width, localS, (rec) => rec.sOffset);
  if (!record) return 0;
  return evalCubic(record, Math.max(localS - record.sOffset, 0));
}

function laneBorderAt(lane: OpenDriveLane, sectionS: number, s: number): number | null {
  if (lane.border.length === 0) return null;
  const localS = s - sectionS;
  const record = pickAtOrBefore(lane.border, localS, (rec) => rec.sOffset);
  if (!record) return null;
  return evalCubic(record, Math.max(localS - record.sOffset, 0));
}

export function sectionLanes(section: LaneSection): OpenDriveLane[] {
  return [...section.left, ...section.right].filter((lane) => lane.id !== 0);
}

/** Inner/outer lateral bounds of a lane evaluated within one specific lane section. */
export function laneBoundsInSection(
  road: OpenDriveRoad,
  section: LaneSection,
  laneId: number,
  s: number,
): LaneBounds | null {
  const base = laneOffsetAt(road, s);
  if (laneId === 0) return { innerT: base, outerT: base };
  const side = laneId > 0 ? section.left : section.right;
  const lanes = side
    .filter((lane) => lane.id !== 0 && Math.sign(lane.id) === Math.sign(laneId))
    .sort((a, b) => Math.abs(a.id) - Math.abs(b.id));
  let innerT = base;
  for (const lane of lanes) {
    const sign = lane.id > 0 ? 1 : -1;
    const border = laneBorderAt(lane, section.s, s);
    const width = Math.max(laneWidthAt(lane, section.s, s), 0);
    const outerT = border !== null ? base + border : innerT + sign * width;
    if (lane.id === laneId) return { innerT, outerT };
    innerT = outerT;
  }
  return null;
}

export function findSectionForS(road: OpenDriveRoad, s: number): LaneSection | null {
  const sections = road.laneSections;
  if (sections.length === 0) return null;
  let chosen = sections[0]!;
  for (const section of sections) {
    if (section.s <= s + EPSILON) chosen = section;
    else break;
  }
  return chosen;
}

function geometryAt(road: OpenDriveRoad, s: number): PlanViewGeometry | null {
  const geometries = road.planView;
  if (geometries.length === 0) return null;
  let chosen = geometries[0]!;
  for (const geometry of geometries) {
    if (geometry.s <= s + EPSILON) chosen = geometry;
    else break;
  }
  return chosen;
}

function hasVariableCubic(records: readonly { b: number; c: number; d: number }[]): boolean {
  return records.some(
    (record) =>
      Math.abs(record.b) > EPSILON || Math.abs(record.c) > EPSILON || Math.abs(record.d) > EPSILON,
  );
}

function collectSectionSampleS(
  road: OpenDriveRoad,
  section: LaneSection,
  lane: OpenDriveLane,
  start: number,
  end: number,
): number[] {
  const breakpoints = new Set<number>([start, end]);
  const addClamped = (s: number) => {
    if (Number.isFinite(s) && s > start + EPSILON && s < end - EPSILON) breakpoints.add(s);
  };
  for (const geometry of road.planView) {
    addClamped(geometry.s);
    addClamped(geometry.s + geometry.length);
  }
  for (const record of lane.width) addClamped(section.s + record.sOffset);
  for (const record of lane.border) addClamped(section.s + record.sOffset);
  for (const record of lane.speed) addClamped(section.s + record.sOffset);
  for (const record of road.laneOffsets) addClamped(record.sOffset);
  for (const record of road.elevation) addClamped(record.s);

  const sorted = Array.from(breakpoints).sort((a, b) => a - b);
  const varying =
    hasVariableCubic(lane.width) ||
    hasVariableCubic(lane.border) ||
    hasVariableCubic(road.laneOffsets) ||
    hasVariableCubic(road.elevation);
  const out: number[] = [sorted[0]!];
  for (let i = 1; i < sorted.length; i += 1) {
    const a = sorted[i - 1]!;
    const b = sorted[i]!;
    const geometry = geometryAt(road, (a + b) / 2);
    const curved = geometry !== null && geometry.kind !== 'line';
    const subdivisions =
      curved || varying
        ? Math.min(MAX_SUBDIVISIONS, Math.max(1, Math.ceil((b - a) / MAX_SAMPLE_STEP)))
        : 1;
    for (let k = 1; k <= subdivisions; k += 1) {
      const next = k === subdivisions ? b : a + ((b - a) * k) / subdivisions;
      if (next - out[out.length - 1]! > EPSILON) out.push(next);
    }
  }
  return out;
}

interface CurveSample {
  s: number;
  heading: number;
  center: EnuPoint;
  left: EnuPoint;
  right: EnuPoint;
  halfWidth: number;
  centerCum: number;
}

function sampleLaneSection(
  road: OpenDriveRoad,
  section: LaneSection,
  lane: OpenDriveLane,
  sampleS: readonly number[],
): CurveSample[] {
  const samples: CurveSample[] = [];
  let cumulative = 0;
  let previous: EnuPoint | null = null;
  for (const s of sampleS) {
    const bounds = laneBoundsInSection(road, section, lane.id, s);
    if (!bounds) continue;
    const centerT = (bounds.innerT + bounds.outerT) / 2;
    const leftT = Math.max(bounds.innerT, bounds.outerT);
    const rightT = Math.min(bounds.innerT, bounds.outerT);
    const centerPose = roadPointToWorld(road, s, centerT);
    const center = poseToEnu(centerPose);
    if (previous) cumulative += Math.hypot(center.x - previous.x, center.y - previous.y);
    previous = center;
    samples.push({
      s,
      heading: normalizeAngle(centerPose.h),
      center,
      left: poseToEnu(roadPointToWorld(road, s, leftT)),
      right: poseToEnu(roadPointToWorld(road, s, rightT)),
      halfWidth: Math.abs(bounds.outerT - bounds.innerT) / 2,
      centerCum: cumulative,
    });
  }
  return samples;
}

type CurveField = 'center' | 'left' | 'right';

function buildCurve(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  samples: readonly CurveSample[],
  field: CurveField,
  range: { start: number; end: number },
): { curve: Curve; length: number } {
  const segments: CurveSegment[] = [];
  let runningS = 0;
  for (const geometry of road.planView) {
    const segStart = Math.max(geometry.s, range.start);
    const segEnd = Math.min(geometry.s + geometry.length, range.end);
    if (segEnd - segStart <= EPSILON) continue;
    const piece = samples.filter(
      (sample) => sample.s >= segStart - EPSILON && sample.s <= segEnd + EPSILON,
    );
    if (piece.length < 2) continue;
    const enuPoints = piece.map((sample) => sample[field]);
    const points = enuPoints.map((point) => projectEnuPoint(ctx, point));
    let length = 0;
    for (let i = 1; i < enuPoints.length; i += 1) {
      length += Math.hypot(
        enuPoints[i]!.x - enuPoints[i - 1]!.x,
        enuPoints[i]!.y - enuPoints[i - 1]!.y,
      );
    }
    const first = points[0]!;
    segments.push({
      lineSegment: { points },
      s: runningS,
      startPosition: { ...first },
      heading: piece[0]!.heading,
      length,
    });
    runningS += length;
  }
  return { curve: { segments }, length: runningS };
}

export interface BuiltLaneGeometry {
  centralCurve: Curve;
  leftBoundary: LaneBoundary;
  rightBoundary: LaneBoundary;
  length: number;
  leftSamples: LaneSampleAssociation[];
  rightSamples: LaneSampleAssociation[];
}

export function buildLaneGeometry(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  section: LaneSection,
  lane: OpenDriveLane,
  range: { start: number; end: number },
): BuiltLaneGeometry | null {
  const sampleS = collectSectionSampleS(road, section, lane, range.start, range.end);
  const samples = sampleLaneSection(road, section, lane, sampleS);
  if (samples.length < 2) return null;
  const center = buildCurve(ctx, road, samples, 'center', range);
  if (center.curve.segments.length === 0) return null;
  const left = buildCurve(ctx, road, samples, 'left', range);
  const right = buildCurve(ctx, road, samples, 'right', range);
  const boundaryTypes = boundaryTypesForLane(lane);
  const leftSamples = samples.map((sample) => ({ s: sample.centerCum, width: sample.halfWidth }));
  const rightSamples = samples.map((sample) => ({ s: sample.centerCum, width: sample.halfWidth }));
  return {
    centralCurve: center.curve,
    leftBoundary: {
      curve: left.curve,
      length: left.length,
      virtual: false,
      boundaryType: boundaryTypes.map((entry) => ({ ...entry, types: [...entry.types] })),
    },
    rightBoundary: {
      curve: right.curve,
      length: right.length,
      virtual: false,
      boundaryType: boundaryTypes.map((entry) => ({ ...entry, types: [...entry.types] })),
    },
    length: center.length,
    leftSamples,
    rightSamples,
  };
}

// ─── Attribute mappings ────────────────────────────────────────────────

const LANE_TYPE_ALIASES: Record<string, LaneType> = {
  driving: 'CITY_DRIVING',
  entry: 'CITY_DRIVING',
  exit: 'CITY_DRIVING',
  onramp: 'CITY_DRIVING',
  offramp: 'CITY_DRIVING',
  connectingramp: 'CITY_DRIVING',
  sliplane: 'CITY_DRIVING',
  weaving: 'CITY_DRIVING',
  bidirectional: 'CITY_DRIVING',
  restricted: 'CITY_DRIVING',
  roadworks: 'CITY_DRIVING',
  tram: 'CITY_DRIVING',
  rail: 'CITY_DRIVING',
  special1: 'CITY_DRIVING',
  special2: 'CITY_DRIVING',
  special3: 'CITY_DRIVING',
  shared: 'SHARED',
  sidewalk: 'SIDEWALK',
  curb: 'SIDEWALK',
  walkway: 'SIDEWALK',
  pedestrian: 'SIDEWALK',
  biking: 'BIKING',
  bike: 'BIKING',
  cycle: 'BIKING',
  parking: 'PARKING',
  parkingspace: 'PARKING',
  shoulder: 'SHOULDER',
  border: 'SHOULDER',
  stop: 'SHOULDER',
  emergency: 'SHOULDER',
  median: 'NONE',
  solid: 'NONE',
  island: 'NONE',
};

export function mapLaneType(rawType: string, ctx: ConversionContext): LaneType {
  const key = rawType
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  if (key === 'none' || key === '') return 'NONE';
  const mapped = LANE_TYPE_ALIASES[key];
  if (mapped) return mapped;
  addDiagnostic(
    ctx,
    'warning',
    'unsupported-lane-type',
    `Unsupported OpenDRIVE lane type "${rawType}" mapped to NONE`,
  );
  return 'NONE';
}

export function laneDirectionFor(rule: string, laneId: number): LaneDirection {
  const leftHand = rule.trim().toUpperCase() === 'LHT';
  if (laneId > 0) return leftHand ? 'FORWARD' : 'BACKWARD';
  return leftHand ? 'BACKWARD' : 'FORWARD';
}

export function boundaryLineTypeForLane(rawType: string): BoundaryLineType {
  const key = rawType
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  if (key === 'sidewalk' || key === 'shoulder' || key === 'curb' || key === 'border') return 'CURB';
  return 'SOLID_WHITE';
}

function boundaryLineTypeForRoadMark(type: string, color?: string): BoundaryLineType | null {
  const key = type
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  if (key === '' || key === 'none') return null;
  const yellow = (color ?? '').trim().toLowerCase() === 'yellow';
  if (key === 'curb') return 'CURB';
  if (key.includes('double')) return 'DOUBLE_YELLOW';
  if (
    key.includes('broken') ||
    key.includes('dash') ||
    key.includes('dotted') ||
    key.includes('botts')
  ) {
    return yellow ? 'DOTTED_YELLOW' : 'DOTTED_WHITE';
  }
  if (key.includes('solid') || key.includes('edge')) {
    return yellow ? 'SOLID_YELLOW' : 'SOLID_WHITE';
  }
  return null;
}

/** Apollo boundary type entries derived from lane `<roadMark>` records, with a lane-type fallback. */
export function boundaryTypesForLane(lane: OpenDriveLane): LaneBoundaryTypeEntry[] {
  const entries: LaneBoundaryTypeEntry[] = [];
  for (const mark of lane.roadMarks ?? []) {
    const mapped = boundaryLineTypeForRoadMark(mark.type, mark.color);
    if (!mapped) continue;
    entries.push({ s: Math.max(mark.sOffset, 0), types: [mapped] });
  }
  if (entries.length === 0) {
    return [{ s: 0, types: [boundaryLineTypeForLane(lane.type)] }];
  }
  const first = entries[0]!;
  if ((first.s ?? 0) > 0) entries.unshift({ s: 0, types: [...first.types] });
  return entries;
}

function speedToMps(
  max: number,
  unit: string | undefined,
  ctx: ConversionContext,
): number | undefined {
  if (!Number.isFinite(max)) return undefined;
  const normalized = (unit ?? 'm/s').trim().toLowerCase();
  if (normalized === 'km/h' || normalized === 'kmh' || normalized === 'kph') return max / 3.6;
  if (normalized === 'mph') return max * 0.44704;
  if (normalized === 'm/s' || normalized === 'mps') return max;
  addDiagnostic(
    ctx,
    'warning',
    'unsupported-speed-unit',
    `Unsupported OpenDRIVE lane speed unit "${unit}" treated as m/s`,
  );
  return max;
}

export function speedLimitMps(
  lane: OpenDriveLane,
  ctx: ConversionContext,
  road?: OpenDriveRoad,
  s?: number,
): number | undefined {
  const record =
    lane.speed.find((rec) => rec.max !== undefined && rec.sOffset <= 0) ??
    lane.speed.find((rec) => rec.max !== undefined);
  if (record && record.max !== undefined) {
    return speedToMps(record.max, record.unit, ctx);
  }
  const types = road?.types;
  if (types && types.length > 0) {
    const typeRecord = pickAtOrBefore(types, s ?? 0, (rec) => rec.s) ?? types[0];
    if (typeRecord?.speed) return speedToMps(typeRecord.speed.max, typeRecord.speed.unit, ctx);
  }
  return undefined;
}

export function subsignalTypeFor(signal: RoadSignal): SubsignalType {
  const text = `${signal.type ?? ''} ${signal.subtype ?? ''} ${signal.name ?? ''}`.toLowerCase();
  const hasLeft = /left/.test(text);
  const hasRight = /right/.test(text);
  const hasForward = /forward|straight|ahead/.test(text);
  if (/u[-_ ]?turn|uturn/.test(text)) return 'ARROW_U_TURN';
  if (hasLeft && hasForward) return 'ARROW_LEFT_AND_FORWARD';
  if (hasRight && hasForward) return 'ARROW_RIGHT_AND_FORWARD';
  if (hasLeft) return 'ARROW_LEFT';
  if (hasRight) return 'ARROW_RIGHT';
  if (hasForward) return 'ARROW_FORWARD';
  // esmini OpenDRIVE traffic-light signal codes: 1000001 = head, 1000002 = arrow head.
  if ((signal.type ?? '').trim() === '1000002') {
    const heading = normalizeAngle(signal.hOffset ?? 0);
    if (heading > 1.0) return 'ARROW_LEFT';
    if (heading < -1.0) return 'ARROW_RIGHT';
    return 'ARROW_FORWARD';
  }
  return 'CIRCLE';
}

// ─── Geometry primitives ───────────────────────────────────────────────

export function rectanglePolygonEnu(
  center: EnuPoint,
  heading: number,
  length: number,
  width: number,
): EnuPoint[] {
  const dx = Math.cos(heading);
  const dy = Math.sin(heading);
  const lx = -dy;
  const ly = dx;
  const halfLength = Math.max(length, 0) / 2;
  const halfWidth = Math.max(width, 0) / 2;
  const z = center.z === undefined ? {} : { z: center.z };
  const corner = (along: number, lateral: number): EnuPoint => ({
    x: center.x + dx * along + lx * lateral,
    y: center.y + dy * along + ly * lateral,
    ...z,
  });
  return [
    corner(halfLength, halfWidth),
    corner(halfLength, -halfWidth),
    corner(-halfLength, -halfWidth),
    corner(-halfLength, halfWidth),
  ];
}

export function projectPolygon(
  ctx: ConversionContext,
  enuPoints: readonly EnuPoint[],
): ApolloPolygon {
  return { points: enuPoints.map((point) => projectEnuPoint(ctx, point)) };
}

export function lineCurveFromEnu(
  ctx: ConversionContext,
  enuPoints: readonly EnuPoint[],
  heading: number,
): Curve {
  if (enuPoints.length < 2) return { segments: [] };
  const points = enuPoints.map((point) => projectEnuPoint(ctx, point));
  let length = 0;
  for (let i = 1; i < enuPoints.length; i += 1) {
    length += Math.hypot(
      enuPoints[i]!.x - enuPoints[i - 1]!.x,
      enuPoints[i]!.y - enuPoints[i - 1]!.y,
    );
  }
  const first = points[0]!;
  const segment: CurveSegment = {
    lineSegment: { points },
    s: 0,
    startPosition: { ...first },
    heading,
    length,
  };
  return { segments: [segment] };
}

export interface CrossLaneCurveOptions {
  fallbackHalfWidth?: number;
  laneRange?: { fromLane?: number; toLane?: number };
}

function laneRangeBounds(
  road: OpenDriveRoad,
  section: LaneSection,
  s: number,
  fromLane: number,
  toLane: number,
): LaneBounds | null {
  const lo = Math.min(fromLane, toLane);
  const hi = Math.max(fromLane, toLane);
  let minT = Infinity;
  let maxT = -Infinity;
  for (const lane of sectionLanes(section)) {
    if (lane.id < lo || lane.id > hi) continue;
    const bounds = laneBoundsInSection(road, section, lane.id, s);
    if (!bounds) continue;
    minT = Math.min(minT, bounds.innerT, bounds.outerT);
    maxT = Math.max(maxT, bounds.innerT, bounds.outerT);
  }
  return Number.isFinite(minT) && Number.isFinite(maxT) ? { innerT: minT, outerT: maxT } : null;
}

function nearestLaneBounds(
  road: OpenDriveRoad,
  section: LaneSection,
  s: number,
  t: number,
): LaneBounds | null {
  let bestGap = Infinity;
  let best: LaneBounds | null = null;
  for (const lane of sectionLanes(section)) {
    const bounds = laneBoundsInSection(road, section, lane.id, s);
    if (!bounds) continue;
    const lo = Math.min(bounds.innerT, bounds.outerT);
    const hi = Math.max(bounds.innerT, bounds.outerT);
    const gap = t < lo ? lo - t : t > hi ? t - hi : 0;
    if (gap < bestGap) {
      bestGap = gap;
      best = bounds;
    }
  }
  return best;
}

/** Stop-line style curve spanning the lane nearest to `t` (or `laneRange`) at road coordinate `s`. */
export function buildCrossLaneCurve(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  s: number,
  t: number,
  options: CrossLaneCurveOptions = {},
): Curve | null {
  const section = findSectionForS(road, s);
  const fallbackHalfWidth = options.fallbackHalfWidth;
  const laneRange = options.laneRange;
  let leftT = 0;
  let rightT = 0;
  let found = false;
  if (section) {
    const hasRange = laneRange?.fromLane !== undefined || laneRange?.toLane !== undefined;
    const bounds = hasRange
      ? laneRangeBounds(
          road,
          section,
          s,
          laneRange?.fromLane ?? laneRange?.toLane ?? 0,
          laneRange?.toLane ?? laneRange?.fromLane ?? 0,
        )
      : nearestLaneBounds(road, section, s, t);
    if (bounds) {
      leftT = Math.max(bounds.innerT, bounds.outerT);
      rightT = Math.min(bounds.innerT, bounds.outerT);
      found = true;
    }
  }
  if (!found) {
    if (fallbackHalfWidth === undefined) return null;
    leftT = t + fallbackHalfWidth;
    rightT = t - fallbackHalfWidth;
  }
  const left = poseToEnu(roadPointToWorld(road, s, leftT));
  const right = poseToEnu(roadPointToWorld(road, s, rightT));
  const heading = normalizeAngle(evaluateRoadPose(road, s).h + Math.PI / 2);
  return lineCurveFromEnu(ctx, [left, right], heading);
}

function cross(o: EnuPoint, a: EnuPoint, b: EnuPoint): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

/** Sample s coordinates over `[start, end]`, splitting at geometry/section/offset breakpoints. */
function collectRangeSamples(
  road: OpenDriveRoad,
  start: number,
  end: number,
  maxStep: number,
): number[] {
  const breakpoints = new Set<number>([start, end]);
  const addClamped = (s: number) => {
    if (Number.isFinite(s) && s > start + EPSILON && s < end - EPSILON) breakpoints.add(s);
  };
  for (const geometry of road.planView) {
    addClamped(geometry.s);
    addClamped(geometry.s + geometry.length);
  }
  for (const section of road.laneSections) addClamped(section.s);
  for (const record of road.laneOffsets) addClamped(record.sOffset);
  for (const record of road.elevation) addClamped(record.s);
  const sorted = Array.from(breakpoints).sort((a, b) => a - b);
  const samples: number[] = [sorted[0]!];
  for (let i = 1; i < sorted.length; i += 1) {
    const a = sorted[i - 1]!;
    const b = sorted[i]!;
    const subdivisions = Math.min(MAX_SUBDIVISIONS, Math.max(1, Math.ceil((b - a) / maxStep)));
    for (let k = 1; k <= subdivisions; k += 1) {
      const next = k === subdivisions ? b : a + ((b - a) * k) / subdivisions;
      if (next - samples[samples.length - 1]! > EPSILON) samples.push(next);
    }
  }
  return samples;
}

/** Outer lane corridor polygon of a road over `[startS, endS]`, sampled along the road. */
export function buildRoadCorridorPolygon(
  road: OpenDriveRoad,
  startS: number,
  endS: number,
): EnuPoint[] {
  const roadLength = road.length;
  const start = Math.max(0, Math.min(startS, roadLength));
  const end = Math.max(0, Math.min(endS, roadLength));
  if (end - start <= EPSILON) return [];
  const samples = collectRangeSamples(road, start, end, 5);
  const left: EnuPoint[] = [];
  const right: EnuPoint[] = [];
  for (const s of samples) {
    const section = findSectionForS(road, s);
    if (!section) continue;
    let minT = Infinity;
    let maxT = -Infinity;
    for (const lane of sectionLanes(section)) {
      const bounds = laneBoundsInSection(road, section, lane.id, s);
      if (!bounds) continue;
      minT = Math.min(minT, bounds.innerT, bounds.outerT);
      maxT = Math.max(maxT, bounds.innerT, bounds.outerT);
    }
    if (!Number.isFinite(minT) || !Number.isFinite(maxT)) continue;
    left.push(poseToEnu(roadPointToWorld(road, s, maxT)));
    right.push(poseToEnu(roadPointToWorld(road, s, minT)));
  }
  if (left.length < 2) return [];
  right.reverse();
  return [...left, ...right];
}

function ringArea(points: readonly EnuPoint[]): number {
  let area = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i]!;
    const b = points[j]!;
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area / 2);
}

function orient2d(a: EnuPoint, b: EnuPoint, c: EnuPoint): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function pointOnSegment(a: EnuPoint, b: EnuPoint, p: EnuPoint): boolean {
  return (
    p.x >= Math.min(a.x, b.x) - 1e-6 &&
    p.x <= Math.max(a.x, b.x) + 1e-6 &&
    p.y >= Math.min(a.y, b.y) - 1e-6 &&
    p.y <= Math.max(a.y, b.y) + 1e-6
  );
}

function segmentsIntersect(a: EnuPoint, b: EnuPoint, c: EnuPoint, d: EnuPoint): boolean {
  const o1 = orient2d(a, b, c);
  const o2 = orient2d(a, b, d);
  const o3 = orient2d(c, d, a);
  const o4 = orient2d(c, d, b);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) {
    return true;
  }
  if (Math.abs(o1) < 1e-9 && pointOnSegment(a, b, c)) return true;
  if (Math.abs(o2) < 1e-9 && pointOnSegment(a, b, d)) return true;
  if (Math.abs(o3) < 1e-9 && pointOnSegment(c, d, a)) return true;
  if (Math.abs(o4) < 1e-9 && pointOnSegment(c, d, b)) return true;
  return false;
}

/** Snap to centimeters and drop duplicate / collinear vertices so Martinez avoids degenerate edges. */
function sanitizeRing(points: readonly EnuPoint[]): EnuPoint[] | null {
  const snap = (value: number) => Math.round(value * 100) / 100;
  const deduped: EnuPoint[] = [];
  for (const point of points) {
    const snapped = { x: snap(point.x), y: snap(point.y) };
    const last = deduped[deduped.length - 1];
    if (!last || last.x !== snapped.x || last.y !== snapped.y) deduped.push(snapped);
  }
  if (deduped.length > 1) {
    const first = deduped[0]!;
    const last = deduped[deduped.length - 1]!;
    if (first.x === last.x && first.y === last.y) deduped.pop();
  }
  let changed = true;
  while (changed && deduped.length > 3) {
    changed = false;
    for (let i = 0; i < deduped.length; i += 1) {
      const a = deduped[(i - 1 + deduped.length) % deduped.length]!;
      const b = deduped[i]!;
      const c = deduped[(i + 1) % deduped.length]!;
      const cross = orient2d(a, b, c);
      const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
      if (Math.abs(cross) < 1e-6 && dot > 0) {
        deduped.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  if (deduped.length < 3 || ringArea(deduped) < 1e-6) return null;
  for (let i = 0; i < deduped.length; i += 1) {
    const a = deduped[i]!;
    const b = deduped[(i + 1) % deduped.length]!;
    for (let j = i + 2; j < deduped.length; j += 1) {
      if (i === 0 && j === deduped.length - 1) continue;
      const c = deduped[j]!;
      const d = deduped[(j + 1) % deduped.length]!;
      if (segmentsIntersect(a, b, c, d)) return null;
    }
  }
  return deduped;
}

/** Union of ENU polygons via Martinez clipping; returns open outer rings sorted by area desc. */
export function unionEnuPolygons(polygons: readonly EnuPoint[][]): EnuPoint[][] {
  const clipped: PCPolygon[] = [];
  for (const polygon of polygons) {
    const ring = sanitizeRing(polygon);
    if (!ring) return [];
    const coordinates: Ring = ring.map((point) => [point.x, point.y]);
    coordinates.push([ring[0]!.x, ring[0]!.y]);
    clipped.push([coordinates]);
  }
  if (clipped.length === 0) return [];
  try {
    const [first, ...rest] = clipped;
    if (!first) return [];
    let result: PCMultiPolygon = rest.length > 0 ? martinez.union(first, rest[0]!) : [first];
    for (let i = 1; i < rest.length; i += 1) {
      result = martinez.union(result, rest[i]!);
    }
    const rings: EnuPoint[][] = [];
    for (const polygon of result) {
      const outer = polygon[0];
      if (!outer || outer.length < 4) continue;
      const points: EnuPoint[] = outer.map((coordinate) => ({
        x: coordinate[0],
        y: coordinate[1],
      }));
      const firstPoint = points[0];
      const lastPoint = points[points.length - 1];
      if (firstPoint && lastPoint && firstPoint.x === lastPoint.x && firstPoint.y === lastPoint.y) {
        points.pop();
      }
      if (points.length >= 3) rings.push(points);
    }
    return rings.sort((a, b) => ringArea(b) - ringArea(a));
  } catch {
    return [];
  }
}

export function convexHullEnu(points: readonly EnuPoint[]): EnuPoint[] {
  if (points.length <= 2) return points.slice();
  const sorted = points.slice().sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const lower: EnuPoint[] = [];
  for (const point of sorted) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2]!, lower[lower.length - 1]!, point) <= 0
    ) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper: EnuPoint[] = [];
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const point = sorted[i]!;
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2]!, upper[upper.length - 1]!, point) <= 0
    ) {
      upper.pop();
    }
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

// ─── Signals ───────────────────────────────────────────────────────────

const DROPPED_SIGNAL_FIELDS: (keyof RoadSignal)[] = [
  'name',
  'type',
  'subtype',
  'country',
  'dynamic',
  'value',
  'unit',
  'height',
  'orientation',
  'z',
  'zOffset',
  'hOffset',
  'pitch',
  'roll',
  'validLength',
  'validity',
];

function droppedSignalAttributes(signal: RoadSignal): string[] {
  return DROPPED_SIGNAL_FIELDS.filter((field) => signal[field] !== undefined);
}

function signalValidityRange(
  validity: SignalValidity[] | undefined,
): { fromLane: number; toLane: number } | undefined {
  if (!validity || validity.length === 0) return undefined;
  let min = Infinity;
  let max = -Infinity;
  for (const entry of validity) {
    if (entry.fromLane === undefined && entry.toLane === undefined) continue;
    const a = entry.fromLane ?? entry.toLane!;
    const b = entry.toLane ?? entry.fromLane!;
    min = Math.min(min, a, b);
    max = Math.max(max, a, b);
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return undefined;
  return { fromLane: min, toLane: max };
}

export function buildSignalEntities(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  roadEntityId: string,
): SignalEntity[] {
  const out: SignalEntity[] = [];
  for (const signal of road.signals) {
    const pose = roadPointToWorld(road, signal.s, signal.t);
    const zOffset = signal.zOffset ?? signal.z;
    const center: EnuPoint =
      pose.z === undefined && zOffset === undefined
        ? { x: pose.x, y: pose.y }
        : { x: pose.x, y: pose.y, z: (pose.z ?? 0) + (zOffset ?? 0) };
    const orientation = signal.orientation?.trim() === '-' ? Math.PI : 0;
    const heading = normalizeAngle(pose.h + orientation + (signal.hOffset ?? signal.hdg ?? 0));
    const id = allocateEntityId(
      ctx,
      `signal:${roadEntityId}:${signal.id}`,
      'signal',
      `Signal ${road.id}/${signal.id}`,
    );
    const width = signal.width !== undefined && signal.width > 0 ? signal.width : 0.5;
    const boundary = projectPolygon(ctx, rectanglePolygonEnu(center, heading, 0.5, width));
    const location = projectEnuPoint(ctx, center);
    const stopCurve = buildCrossLaneCurve(ctx, road, signal.s, signal.t, {
      laneRange: signalValidityRange(signal.validity),
    });
    const dropped = droppedSignalAttributes(signal);
    if (dropped.length > 0) {
      addDiagnostic(
        ctx,
        'info',
        'signal-attributes-dropped',
        `Signal ${road.id}/${signal.id} attributes not representable in Apollo SignalEntity: ${dropped.join(', ')}`,
      );
    }
    const text = `${signal.name ?? ''} ${signal.type ?? ''} ${signal.subtype ?? ''}`.toLowerCase();
    const signInfo = /no[_ -]?right[_ -]?turn[_ -]?on[_ -]?red/.test(text)
      ? [{ type: 'NO_RIGHT_TURN_ON_RED' as const }]
      : [];
    out.push({
      id,
      entityType: 'signal',
      boundary,
      subsignals: [{ id: `${id}:0`, type: subsignalTypeFor(signal), location }],
      type: 'SINGLE',
      overlapIds: [],
      stopLines: stopCurve ? [stopCurve] : [],
      signInfo,
    });
  }
  return out;
}

// ─── Objects ───────────────────────────────────────────────────────────

interface ObjectSize {
  length: number;
  width: number;
}

const DEFAULT_OBJECT_SIZES: Record<string, ObjectSize> = {
  crosswalk: { length: 4, width: 3 },
  parkingspace: { length: 5, width: 2.5 },
  parking: { length: 5, width: 2.5 },
  parkinglot: { length: 10, width: 6 },
  parkingarea: { length: 10, width: 6 },
  speedbump: { length: 0.5, width: 3 },
  barrier: { length: 1, width: 4 },
  barriergate: { length: 1, width: 4 },
  gate: { length: 1, width: 4 },
  area: { length: 10, width: 10 },
  zone: { length: 10, width: 10 },
  region: { length: 10, width: 10 },
  cleararea: { length: 4, width: 4 },
  stopsign: { length: 0.5, width: 0.5 },
  yieldsign: { length: 0.5, width: 0.5 },
};

function normalizeObjectType(type: string): string {
  return type
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function barrierGateTypeFor(object: RoadObject): BarrierGateType {
  const text = `${object.type} ${object.name ?? ''}`.toLowerCase();
  if (text.includes('fence')) return 'FENCE';
  if (text.includes('advert')) return 'ADVERTISING';
  if (text.includes('telescop')) return 'TELESCOPIC';
  if (text.includes('barrier') || text.includes('gate')) return 'ROD';
  return 'OTHER';
}

function areaTypeFor(object: RoadObject): AreaType {
  const text = `${object.type} ${object.name ?? ''}`.toLowerCase();
  if (
    text.includes('undrive') ||
    text.includes('grass') ||
    text.includes('green') ||
    text.includes('building') ||
    text.includes('vegetation') ||
    text.includes('water')
  ) {
    return 'UnDriveable';
  }
  return 'Driveable';
}

interface ObjectInstance {
  s: number;
  t: number;
  deltaS: number;
  deltaT: number;
  length: number;
  width: number;
  stripLength?: number;
  headingOffset: number;
}

const MAX_REPEAT_INSTANCES = 256;

function objectInstances(
  object: RoadObject,
  ctx: ConversionContext,
  roadId: string,
): ObjectInstance[] {
  const headingOffset = object.hdg ?? 0;
  const repeat: RoadObjectRepeat | undefined = object.repeat;
  if (!repeat) {
    return [
      {
        s: object.s,
        t: object.t,
        deltaS: 0,
        deltaT: 0,
        length: object.length ?? 0,
        width: object.width ?? 0,
        headingOffset,
      },
    ];
  }
  const baseS = repeat.s ?? object.s;
  const baseT = repeat.tStart ?? object.t;
  const tEnd = repeat.tEnd ?? baseT;
  const distance = repeat.distance ?? 0;
  const totalLength = repeat.length ?? 0;
  const width = repeat.widthStart ?? repeat.widthEnd ?? object.width ?? 0;
  const length = repeat.lengthStart ?? repeat.lengthEnd ?? object.length ?? 0;
  if (distance > 0 && totalLength > 0) {
    const rawCount = Math.floor(totalLength / distance + 1e-9) + 1;
    const count = Math.min(rawCount, MAX_REPEAT_INSTANCES);
    if (rawCount > count) {
      addDiagnostic(
        ctx,
        'info',
        'object-repeat-truncated',
        `Object ${roadId}/${object.id}: repeat produced ${rawCount} instances; capped at ${count}`,
      );
    }
    const out: ObjectInstance[] = [];
    for (let i = 0; i < count; i += 1) {
      const deltaS = i * distance;
      const deltaT = totalLength > EPSILON ? ((tEnd - baseT) * deltaS) / totalLength : 0;
      out.push({
        s: baseS + deltaS,
        t: baseT + deltaT,
        deltaS,
        deltaT,
        length,
        width,
        headingOffset,
      });
    }
    return out;
  }
  return [
    {
      s: baseS,
      t: baseT,
      deltaS: 0,
      deltaT: 0,
      length: totalLength > 0 ? totalLength : length,
      width,
      stripLength: totalLength > 0 ? totalLength : undefined,
      headingOffset,
    },
  ];
}

function outlinePolygon(
  road: OpenDriveRoad,
  outline: RoadObjectOutline,
  instance: ObjectInstance,
): EnuPoint[] | null {
  if (outline.corners.length < 3) return null;
  const points: EnuPoint[] = [];
  for (const corner of outline.corners) {
    if (corner.kind === 'road') {
      const pose = roadPointToWorld(road, corner.s + instance.deltaS, corner.t + instance.deltaT);
      points.push(poseToEnu(pose));
    } else {
      const pose = roadPointToWorld(road, instance.s, instance.t);
      const heading = normalizeAngle(pose.h + instance.headingOffset);
      const x = pose.x + corner.u * Math.cos(heading) - corner.v * Math.sin(heading);
      const y = pose.y + corner.u * Math.sin(heading) + corner.v * Math.cos(heading);
      const z =
        pose.z === undefined && corner.z === undefined
          ? undefined
          : (pose.z ?? 0) + (corner.z ?? 0);
      points.push(z === undefined ? { x, y } : { x, y, z });
    }
  }
  return points.length >= 3 ? points : null;
}

interface RoadStripOptions {
  startS: number;
  length: number;
  tStart: number;
  tEnd: number;
  width: number;
}

function roadStripPolygon(road: OpenDriveRoad, options: RoadStripOptions): EnuPoint[] | null {
  const { startS, length, tStart, tEnd, width } = options;
  if (length <= EPSILON) return null;
  const start = Math.max(0, startS);
  const end = Math.min(road.length, startS + length);
  if (end - start <= EPSILON) return null;
  const halfWidth = Math.max(width, 0) > EPSILON ? width / 2 : 0.1;
  const samples = collectRangeSamples(road, start, end, 5);
  const left: EnuPoint[] = [];
  const right: EnuPoint[] = [];
  for (const s of samples) {
    const ratio = (s - start) / (end - start);
    const centerT = tStart + (tEnd - tStart) * ratio;
    left.push(poseToEnu(roadPointToWorld(road, s, centerT + halfWidth)));
    right.push(poseToEnu(roadPointToWorld(road, s, centerT - halfWidth)));
  }
  if (left.length < 2) return null;
  right.reverse();
  return [...left, ...right];
}

function objectPolygon(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  object: RoadObject,
  instance: ObjectInstance,
  typeKey: string,
): ApolloPolygon {
  const outline = object.outlines?.find((candidate) => candidate.corners.length >= 3);
  if (outline) {
    const points = outlinePolygon(road, outline, instance);
    if (points) return projectPolygon(ctx, points);
  }
  if (instance.stripLength !== undefined && instance.stripLength > EPSILON) {
    const strip = roadStripPolygon(road, {
      startS: instance.s,
      length: instance.stripLength,
      tStart: instance.t,
      tEnd: instance.t + instance.deltaT,
      width: instance.width,
    });
    if (strip) return projectPolygon(ctx, strip);
  }
  const pose = roadPointToWorld(road, instance.s, instance.t);
  const center = poseToEnu(pose);
  const heading = normalizeAngle(pose.h + instance.headingOffset);
  const fallback = DEFAULT_OBJECT_SIZES[typeKey] ?? { length: 1, width: 1 };
  const length = instance.length > 0 ? instance.length : fallback.length;
  const width = instance.width > 0 ? instance.width : fallback.width;
  return projectPolygon(ctx, rectanglePolygonEnu(center, heading, length, width));
}

export function buildObjectEntities(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  roadEntityId: string,
): MapEntity[] {
  const out: MapEntity[] = [];
  for (const object of road.objects) {
    const typeKey = normalizeObjectType(object.type);
    const instances = objectInstances(object, ctx, road.id);
    const baseSuffix = `${roadEntityId}:${object.id}`;
    const label = `Object ${road.id}/${object.id}`;
    const instanceSuffix = (index: number) => (index === 0 ? baseSuffix : `${baseSuffix}:${index}`);
    const crossCurve = (instance: ObjectInstance) => {
      const fallback = DEFAULT_OBJECT_SIZES[typeKey] ?? { length: 1, width: 1 };
      const width = instance.width > 0 ? instance.width : fallback.width;
      return buildCrossLaneCurve(ctx, road, instance.s, instance.t, {
        fallbackHalfWidth: width / 2,
      });
    };
    switch (typeKey) {
      case 'crosswalk':
        instances.forEach((instance, index) => {
          out.push({
            id: allocateEntityId(ctx, `crosswalk:${instanceSuffix(index)}`, 'object', label),
            entityType: 'crosswalk',
            polygon: objectPolygon(ctx, road, object, instance, typeKey),
            overlapIds: [],
          });
        });
        break;
      case 'parkingspace':
      case 'parking':
        instances.forEach((instance, index) => {
          const pose = roadPointToWorld(road, instance.s, instance.t);
          out.push({
            id: allocateEntityId(ctx, `parkingSpace:${instanceSuffix(index)}`, 'object', label),
            entityType: 'parkingSpace',
            polygon: objectPolygon(ctx, road, object, instance, typeKey),
            heading: normalizeAngle(pose.h + instance.headingOffset),
            overlapIds: [],
          });
        });
        break;
      case 'parkinglot':
      case 'parkingarea':
        instances.forEach((instance, index) => {
          out.push({
            id: allocateEntityId(ctx, `parkingLot:${instanceSuffix(index)}`, 'object', label),
            entityType: 'parkingLot',
            polygon: objectPolygon(ctx, road, object, instance, typeKey),
            overlapIds: [],
          });
        });
        break;
      case 'speedbump':
        instances.forEach((instance, index) => {
          const curve = crossCurve(instance);
          out.push({
            id: allocateEntityId(ctx, `speedBump:${instanceSuffix(index)}`, 'object', label),
            entityType: 'speedBump',
            position: curve ? [curve] : [],
            overlapIds: [],
          });
        });
        break;
      case 'barrier':
      case 'barriergate':
      case 'gate':
        instances.forEach((instance, index) => {
          const curve = crossCurve(instance);
          out.push({
            id: allocateEntityId(ctx, `barrierGate:${instanceSuffix(index)}`, 'object', label),
            entityType: 'barrierGate',
            type: barrierGateTypeFor(object),
            polygon: objectPolygon(ctx, road, object, instance, typeKey),
            stopLines: curve ? [curve] : [],
            overlapIds: [],
          });
        });
        break;
      case 'area':
      case 'zone':
      case 'region':
      case 'building':
        instances.forEach((instance, index) => {
          out.push({
            id: allocateEntityId(ctx, `area:${instanceSuffix(index)}`, 'object', label),
            entityType: 'area',
            type: areaTypeFor(object),
            polygon: objectPolygon(ctx, road, object, instance, typeKey),
            overlapIds: [],
            ...(object.name !== undefined ? { name: object.name } : {}),
          });
        });
        break;
      case 'cleararea':
        instances.forEach((instance, index) => {
          out.push({
            id: allocateEntityId(ctx, `clearArea:${instanceSuffix(index)}`, 'object', label),
            entityType: 'clearArea',
            polygon: objectPolygon(ctx, road, object, instance, typeKey),
            overlapIds: [],
          });
        });
        break;
      case 'stopsign':
        instances.forEach((instance, index) => {
          const curve = crossCurve(instance);
          out.push({
            id: allocateEntityId(ctx, `stopSign:${instanceSuffix(index)}`, 'object', label),
            entityType: 'stopSign',
            stopLines: curve ? [curve] : [],
            overlapIds: [],
          });
        });
        break;
      case 'yieldsign':
        instances.forEach((instance, index) => {
          const curve = crossCurve(instance);
          out.push({
            id: allocateEntityId(ctx, `yieldSign:${instanceSuffix(index)}`, 'object', label),
            entityType: 'yieldSign',
            stopLines: curve ? [curve] : [],
            overlapIds: [],
          });
        });
        break;
      default: {
        const subtype = object.subtype !== undefined ? ` (subtype "${object.subtype}")` : '';
        addDiagnostic(
          ctx,
          'warning',
          'unsupported-object',
          `Unsupported OpenDRIVE object type "${object.type}"${subtype} (road ${road.id}, object ${object.id})`,
        );
      }
    }
  }
  return out;
}
