/** Pure helpers for OpenDRIVE → Apollo HD map entity conversion. */

import type {
  ApolloPolygon,
  AreaType,
  BarrierGateType,
  BoundaryLineType,
  Curve,
  CurveSegment,
  LaneBoundary,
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
  RoadPose,
  RoadSignal,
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
}

export function createConversionContext(
  projection: Projection,
  diagnostics: OpenDriveConversionDiagnostic[],
): ConversionContext {
  return { projection, diagnostics, diagnosticKeys: new Set(), bounds: null };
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

  const sorted = Array.from(breakpoints).sort((a, b) => a - b);
  const varying =
    hasVariableCubic(lane.width) ||
    hasVariableCubic(lane.border) ||
    hasVariableCubic(road.laneOffsets);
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
  const lineType = boundaryLineTypeForLane(lane.type);
  const leftSamples = samples.map((sample) => ({ s: sample.centerCum, width: sample.halfWidth }));
  const rightSamples = samples.map((sample) => ({ s: sample.centerCum, width: sample.halfWidth }));
  return {
    centralCurve: center.curve,
    leftBoundary: {
      curve: left.curve,
      length: left.length,
      virtual: false,
      boundaryType: [{ s: 0, types: [lineType] }],
    },
    rightBoundary: {
      curve: right.curve,
      length: right.length,
      virtual: false,
      boundaryType: [{ s: 0, types: [lineType] }],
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
  shared: 'SHARED',
  sidewalk: 'SIDEWALK',
  curb: 'SIDEWALK',
  biking: 'BIKING',
  parking: 'PARKING',
  parkingspace: 'PARKING',
  shoulder: 'SHOULDER',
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
  if (key === 'sidewalk' || key === 'shoulder' || key === 'curb') return 'CURB';
  return 'SOLID_WHITE';
}

export function speedLimitMps(lane: OpenDriveLane, ctx: ConversionContext): number | undefined {
  const record =
    lane.speed.find((rec) => rec.max !== undefined && rec.sOffset <= 0) ??
    lane.speed.find((rec) => rec.max !== undefined);
  if (!record || record.max === undefined || !Number.isFinite(record.max)) return undefined;
  const unit = (record.unit ?? 'm/s').trim().toLowerCase();
  if (unit === 'km/h' || unit === 'kmh' || unit === 'kph') return record.max / 3.6;
  if (unit === 'mph') return record.max * 0.44704;
  if (unit === 'm/s' || unit === 'mps') return record.max;
  addDiagnostic(
    ctx,
    'warning',
    'unsupported-speed-unit',
    `Unsupported OpenDRIVE lane speed unit "${record.unit}" treated as m/s`,
  );
  return record.max;
}

export function subsignalTypeFor(signal: RoadSignal): SubsignalType {
  const text = `${signal.type ?? ''} ${signal.subtype ?? ''} ${signal.name ?? ''}`.toLowerCase();
  const hasLeft = /left/.test(text);
  const hasRight = /right/.test(text);
  const hasForward = /forward|straight|ahead/.test(text);
  if (/u[-_ ]?turn/.test(text)) return 'ARROW_U_TURN';
  if (hasLeft && hasForward) return 'ARROW_LEFT_AND_FORWARD';
  if (hasRight && hasForward) return 'ARROW_RIGHT_AND_FORWARD';
  if (hasLeft) return 'ARROW_LEFT';
  if (hasRight) return 'ARROW_RIGHT';
  if (hasForward) return 'ARROW_FORWARD';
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

/** Stop-line style curve spanning the lane nearest to `t` at road coordinate `s`. */
export function buildCrossLaneCurve(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  s: number,
  t: number,
  fallbackHalfWidth?: number,
): Curve | null {
  const section = findSectionForS(road, s);
  let leftT = 0;
  let rightT = 0;
  let found = false;
  if (section) {
    let bestGap = Infinity;
    let bestBounds: LaneBounds | null = null;
    for (const lane of sectionLanes(section)) {
      const bounds = laneBoundsInSection(road, section, lane.id, s);
      if (!bounds) continue;
      const lo = Math.min(bounds.innerT, bounds.outerT);
      const hi = Math.max(bounds.innerT, bounds.outerT);
      const gap = t < lo ? lo - t : t > hi ? t - hi : 0;
      if (gap < bestGap) {
        bestGap = gap;
        bestBounds = bounds;
      }
    }
    if (bestBounds) {
      leftT = Math.max(bestBounds.innerT, bestBounds.outerT);
      rightT = Math.min(bestBounds.innerT, bestBounds.outerT);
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

function droppedSignalAttributes(signal: RoadSignal): string[] {
  const dropped: string[] = [];
  if (signal.name !== undefined) dropped.push('name');
  if (signal.type !== undefined) dropped.push('type');
  if (signal.subtype !== undefined) dropped.push('subtype');
  if (signal.dynamic !== undefined) dropped.push('dynamic');
  if (signal.value !== undefined) dropped.push('value');
  if (signal.unit !== undefined) dropped.push('unit');
  if (signal.height !== undefined) dropped.push('height');
  if (signal.orientation !== undefined) dropped.push('orientation');
  if (signal.z !== undefined) dropped.push('z');
  return dropped;
}

export function buildSignalEntities(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  roadEntityId: string,
): SignalEntity[] {
  const out: SignalEntity[] = [];
  for (const signal of road.signals) {
    const pose = roadPointToWorld(road, signal.s, signal.t);
    const center = poseToEnu(pose);
    const heading = normalizeAngle(pose.h + (signal.hdg ?? 0));
    const id = `signal:${roadEntityId}:${signal.id}`;
    const width = signal.width !== undefined && signal.width > 0 ? signal.width : 0.5;
    const boundary = projectPolygon(ctx, rectanglePolygonEnu(center, heading, 0.5, width));
    const location = projectEnuPoint(ctx, center);
    const stopCurve = buildCrossLaneCurve(ctx, road, signal.s, signal.t);
    const dropped = droppedSignalAttributes(signal);
    if (dropped.length > 0) {
      addDiagnostic(
        ctx,
        'info',
        'signal-attributes-dropped',
        `Signal ${road.id}/${signal.id} attributes not representable in Apollo SignalEntity: ${dropped.join(', ')}`,
      );
    }
    out.push({
      id,
      entityType: 'signal',
      boundary,
      subsignals: [{ id: `${id}:0`, type: subsignalTypeFor(signal), location }],
      type: 'SINGLE',
      overlapIds: [],
      stopLines: stopCurve ? [stopCurve] : [],
      signInfo: [],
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

function objectSize(object: RoadObject, typeKey: string): ObjectSize {
  const fallback = DEFAULT_OBJECT_SIZES[typeKey] ?? { length: 1, width: 1 };
  return {
    length: object.length !== undefined && object.length > 0 ? object.length : fallback.length,
    width: object.width !== undefined && object.width > 0 ? object.width : fallback.width,
  };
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
  if (text.includes('undrive') || text.includes('grass') || text.includes('green')) {
    return 'UnDriveable';
  }
  return 'Driveable';
}

export function buildObjectEntities(
  ctx: ConversionContext,
  road: OpenDriveRoad,
  roadEntityId: string,
): MapEntity[] {
  const out: MapEntity[] = [];
  for (const object of road.objects) {
    const typeKey = normalizeObjectType(object.type);
    const pose = roadPointToWorld(road, object.s, object.t);
    const center = poseToEnu(pose);
    const heading = normalizeAngle(pose.h + (object.hdg ?? 0));
    const size = objectSize(object, typeKey);
    const polygon = () =>
      projectPolygon(ctx, rectanglePolygonEnu(center, heading, size.length, size.width));
    const crossCurve = () => buildCrossLaneCurve(ctx, road, object.s, object.t, size.width / 2);
    const suffix = `${roadEntityId}:${object.id}`;
    switch (typeKey) {
      case 'crosswalk':
        out.push({
          id: `crosswalk:${suffix}`,
          entityType: 'crosswalk',
          polygon: polygon(),
          overlapIds: [],
        });
        break;
      case 'parkingspace':
      case 'parking':
        out.push({
          id: `parkingSpace:${suffix}`,
          entityType: 'parkingSpace',
          polygon: polygon(),
          heading,
          overlapIds: [],
        });
        break;
      case 'parkinglot':
      case 'parkingarea':
        out.push({
          id: `parkingLot:${suffix}`,
          entityType: 'parkingLot',
          polygon: polygon(),
          overlapIds: [],
        });
        break;
      case 'speedbump': {
        const curve = crossCurve();
        out.push({
          id: `speedBump:${suffix}`,
          entityType: 'speedBump',
          position: curve ? [curve] : [],
          overlapIds: [],
        });
        break;
      }
      case 'barrier':
      case 'barriergate':
      case 'gate': {
        const curve = crossCurve();
        out.push({
          id: `barrierGate:${suffix}`,
          entityType: 'barrierGate',
          type: barrierGateTypeFor(object),
          polygon: polygon(),
          stopLines: curve ? [curve] : [],
          overlapIds: [],
        });
        break;
      }
      case 'area':
      case 'zone':
      case 'region':
        out.push({
          id: `area:${suffix}`,
          entityType: 'area',
          type: areaTypeFor(object),
          polygon: polygon(),
          overlapIds: [],
          ...(object.name !== undefined ? { name: object.name } : {}),
        });
        break;
      case 'cleararea':
        out.push({
          id: `clearArea:${suffix}`,
          entityType: 'clearArea',
          polygon: polygon(),
          overlapIds: [],
        });
        break;
      case 'stopsign': {
        const curve = crossCurve();
        out.push({
          id: `stopSign:${suffix}`,
          entityType: 'stopSign',
          stopLines: curve ? [curve] : [],
          overlapIds: [],
        });
        break;
      }
      case 'yieldsign': {
        const curve = crossCurve();
        out.push({
          id: `yieldSign:${suffix}`,
          entityType: 'yieldSign',
          stopLines: curve ? [curve] : [],
          overlapIds: [],
        });
        break;
      }
      default:
        addDiagnostic(
          ctx,
          'warning',
          'unsupported-object',
          `Unsupported OpenDRIVE object type "${object.type}" (road ${road.id}, object ${object.id})`,
        );
    }
  }
  return out;
}
