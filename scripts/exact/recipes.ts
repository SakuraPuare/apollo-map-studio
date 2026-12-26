import { readFileSync } from 'node:fs';
import path from 'node:path';
import { decodeMapText } from '@/io/proto/textCodec';
import {
  apolloMapToLonLat,
  readHeaderProjString,
  sampleMapPointCoordinates,
} from '@/io/proto/adapter';
import { resolveImportProjection, suggestProjectionForHeaderlessMap } from '@/io/proto/projection';
import { apolloMapToEntities } from '@/io/proto/entityBridge';
import type {
  Curve,
  LaneBoundaryTypeEntry,
  LaneEntity,
  ObjectOverlapInfo,
  RoadEntity,
} from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

export type LngLatTuple = [number, number];

export interface TargetRecipeLane {
  points: LngLatTuple[];
  widthMeters: number;
  sourceWidthMeters: number;
  direction: string;
  laneType: string;
  turn: string;
  speedLimit?: number;
  roadIndex: number | null;
  /** True when the lane cannot be drawn (fewer than 2 distinct points or shorter than 0.55 m). */
  degenerate?: boolean;
}

export interface TargetRecipeRoad {
  sections: number[][];
  junctionId?: string;
}

export type TargetPolygonElement =
  'junction' | 'pncJunction' | 'parkingSpace' | 'crosswalk' | 'clearArea' | 'area';

export type TargetLineElement = 'signal' | 'stopSign' | 'yieldSign' | 'speedBump' | 'barrierGate';

export interface TargetRecipePolygon {
  element: TargetPolygonElement;
  points: LngLatTuple[];
}

export interface TargetRecipeLine {
  element: TargetLineElement;
  points: LngLatTuple[];
}

export interface TargetRecipeStats {
  sourceLanePoints: number;
  recipeLanePoints: number;
  sourcePolygonPoints: number;
  recipePolygonPoints: number;
  sourceLinePoints: number;
  recipeLinePoints: number;
}

/**
 * Same shape as the app's blank-retrace `MapDrawRecipe`, except the geometry
 * comes from an already-simplified target export (tolerance 0) and
 * `targetFile` points at the canonical `base_map.txt`.
 */
export interface TargetDrawRecipe {
  schemaVersion: 1;
  name: string;
  sourceFile: string;
  targetFile: string;
  format: 'txt';
  projection: string;
  toleranceMeters: 0;
  bounds: [[number, number], [number, number]];
  counts: Record<string, number>;
  lanes: TargetRecipeLane[];
  roads: TargetRecipeRoad[];
  polygons: TargetRecipePolygon[];
  lines: TargetRecipeLine[];
  stats: TargetRecipeStats;
}

export interface TargetMeta {
  map: string;
  targetFile: string;
  sourceFile: string;
  bytes: number;
  toleranceMeters: 0;
  projection: string;
  counts: Record<string, number>;
  recipe: {
    lanes: number;
    drawableLanes: number;
    degenerateLanes: number;
    roads: number;
    polygons: number;
    lines: number;
  };
  stats: TargetRecipeStats;
}

/**
 * Non-geometry target attributes emitted next to `draw.json` so the E2E UI
 * entry pass can set every inspector field without importing a snapshot or
 * pasting raw JSON.
 *
 * Entity buckets (`lanes`, `roads`, `overlaps`, `signals`, `other`) use the
 * same entity order as `draw.json` for lanes and roads, and the bridge entity
 * order for the rest. `header` carries every header metadata/projection/bounds
 * field that is present on the target map; bytes fields are decoded as latin1
 * strings (matching Apollo text-proto source spelling).
 */
export interface TargetAttributesHeader {
  version?: string;
  date?: string;
  district?: string;
  generation?: string;
  rev_major?: string;
  rev_minor?: string;
  vendor?: string;
  projection?: { proj?: string };
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
}

export interface TargetAttributesLaneBoundaryType {
  /** Proto `boundary_type.s` — omitted when the source omitted it. */
  s?: number;
  types: string[];
}

export interface TargetAttributesLane {
  id: string;
  type: string;
  turn: string;
  direction: string;
  speedLimit?: number;
  junctionId: string | null;
  predecessorIds: string[];
  successorIds: string[];
  leftNeighborForwardIds: string[];
  rightNeighborForwardIds: string[];
  leftNeighborReverseIds: string[];
  rightNeighborReverseIds: string[];
  selfReverseLaneIds: string[];
  overlapIds: string[];
  /** Mirrors proto `left_boundary.boundary_type` entries (empty array when absent). */
  leftBoundaryTypes: TargetAttributesLaneBoundaryType[];
  /** Mirrors proto `right_boundary.boundary_type` entries (empty array when absent). */
  rightBoundaryTypes: TargetAttributesLaneBoundaryType[];
  /** Present only when proto `left_boundary.virtual` is set (absence is significant). */
  leftVirtual?: boolean;
  /** Present only when proto `right_boundary.virtual` is set (absence is significant). */
  rightVirtual?: boolean;
}

export interface TargetAttributesRoadBoundaryEdgeTypes {
  /** Edge `type` enum names of `outer_polygon.edge` in order. */
  outer: string[];
  /** Edge `type` enum names per `hole` polygon, in order. */
  holes: string[][];
}

export interface TargetAttributesRoadSection {
  id: string;
  laneIds: string[];
  /** Present only when the section has a `boundary`; omit when absent. */
  boundaryEdgeTypes?: TargetAttributesRoadBoundaryEdgeTypes;
}

export interface TargetAttributesRoad {
  id: string;
  type?: string;
  junctionId: string | null;
  sections: TargetAttributesRoadSection[];
}

export interface TargetAttributesOverlapObject {
  objectType: string;
  objectId: string;
  laneOverlapInfo?: {
    startS?: number;
    endS?: number;
    isMerge?: boolean;
    regionOverlapId?: string;
  };
  regionOverlapId?: string;
}

export interface TargetAttributesPoint {
  x: number;
  y: number;
  z?: number;
}

export interface TargetAttributesPolygon {
  points: TargetAttributesPoint[];
}

export interface TargetAttributesRegionOverlap {
  id: string;
  polygons: TargetAttributesPolygon[];
}

export interface TargetAttributesOverlap {
  id: string;
  objects: TargetAttributesOverlapObject[];
  regionOverlapIds: string[];
  /**
   * Present only when at least one region overlap carries polygons; mirrors
   * `OverlapEntity.regionOverlaps` order and polygon point lists.
   */
  regionOverlaps?: TargetAttributesRegionOverlap[];
}

export interface TargetAttributesSignalStopLine {
  points: TargetAttributesPoint[];
}

export interface TargetAttributesSignal {
  id: string;
  type: string;
  signInfo: Array<{ type: string }>;
  subsignals: Array<{ id: string; type: string; location?: TargetAttributesPoint }>;
  /** All authored stop-line curves; drawn geometry covers the first curve. */
  stopLines: TargetAttributesSignalStopLine[];
  overlapIds: string[];
}

export interface TargetAttributesOther {
  entityType: string;
  id: string;
  type?: string;
  heading?: number;
  junctionId?: string | null;
  name?: string;
  overlapIds: string[];
}

export interface TargetAttributes {
  header: TargetAttributesHeader;
  lanes: TargetAttributesLane[];
  roads: TargetAttributesRoad[];
  overlaps: TargetAttributesOverlap[];
  signals: TargetAttributesSignal[];
  other: TargetAttributesOther[];
}

const DEG_TO_M = 111_319.490_793_273_57;
const LANE_WIDTH_PRESETS = [2.5, 2.75, 3.0, 3.25, 3.5, 3.75] as const;
const HEADER_BYTES_FIELDS = [
  'version',
  'date',
  'district',
  'generation',
  'rev_major',
  'rev_minor',
  'vendor',
] as const;
const HEADER_BOUNDS_FIELDS = ['left', 'top', 'right', 'bottom'] as const;

function curvePoints(curve: Curve): LngLatTuple[] {
  const out: LngLatTuple[] = [];
  for (const segment of curve.segments) {
    for (const point of segment.lineSegment.points) out.push([point.x, point.y]);
  }
  return out;
}

function dropConsecutiveDuplicates(points: readonly LngLatTuple[]): LngLatTuple[] {
  const out: LngLatTuple[] = [];
  for (const point of points) {
    const prev = out[out.length - 1];
    if (prev && prev[0] === point[0] && prev[1] === point[1]) continue;
    out.push([point[0], point[1]]);
  }
  return out;
}

function snapLaneWidth(halfWidthMeters: number): number {
  const full = halfWidthMeters * 2;
  let best: number = LANE_WIDTH_PRESETS[0]!;
  for (const preset of LANE_WIDTH_PRESETS) {
    if (Math.abs(preset - full) < Math.abs(best - full)) best = preset;
  }
  return best;
}

function averageSampleWidth(samples: readonly { width: number }[]): number | null {
  if (samples.length === 0) return null;
  let sum = 0;
  for (const sample of samples) sum += sample.width;
  return sum / samples.length;
}

function lineCurves(entity: { stopLines?: Curve[]; position?: Curve[] }): Curve[] {
  if (entity.stopLines && entity.stopLines.length > 0) return entity.stopLines;
  if (entity.position && entity.position.length > 0) return entity.position;
  return [];
}

function isPolygonEntity(entity: MapEntity): entity is Extract<
  MapEntity,
  {
    entityType: 'junction' | 'pncJunction' | 'parkingSpace' | 'crosswalk' | 'clearArea' | 'area';
  }
> {
  return (
    entity.entityType === 'junction' ||
    entity.entityType === 'pncJunction' ||
    entity.entityType === 'parkingSpace' ||
    entity.entityType === 'crosswalk' ||
    entity.entityType === 'clearArea' ||
    entity.entityType === 'area'
  );
}

function isLineEntity(
  entity: MapEntity,
): entity is Extract<
  MapEntity,
  { entityType: 'signal' | 'stopSign' | 'yieldSign' | 'speedBump' | 'barrierGate' }
> {
  return (
    entity.entityType === 'signal' ||
    entity.entityType === 'stopSign' ||
    entity.entityType === 'yieldSign' ||
    entity.entityType === 'speedBump' ||
    entity.entityType === 'barrierGate'
  );
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function bytesToText(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (value instanceof Uint8Array) {
    let out = '';
    for (let i = 0; i < value.length; i += 1) out += String.fromCharCode(value[i]!);
    return out;
  }
  if (Array.isArray(value)) {
    let out = '';
    for (const byte of value) {
      if (typeof byte !== 'number') return undefined;
      out += String.fromCharCode(byte);
    }
    return out;
  }
  return undefined;
}

function buildAttributesHeader(decoded: Record<string, unknown>): TargetAttributesHeader {
  const rawHeader = asRecord(decoded.header);
  if (!rawHeader) return {};
  const header: TargetAttributesHeader = {};
  for (const field of HEADER_BYTES_FIELDS) {
    const text = bytesToText(rawHeader[field]);
    if (text !== undefined) header[field] = text;
  }
  const projection = asRecord(rawHeader.projection);
  if (projection) {
    const proj = bytesToText(projection.proj);
    header.projection = proj !== undefined ? { proj } : {};
  }
  for (const field of HEADER_BOUNDS_FIELDS) {
    const value = rawHeader[field];
    if (typeof value === 'number') header[field] = value;
  }
  return header;
}

function boundaryTypeAttributes(
  entries: readonly LaneBoundaryTypeEntry[],
): TargetAttributesLaneBoundaryType[] {
  return entries.map((entry) => ({
    ...(entry.s !== undefined ? { s: entry.s } : {}),
    types: [...entry.types],
  }));
}

function pointAttributes(point: { x: number; y: number; z?: number }): TargetAttributesPoint {
  return point.z !== undefined
    ? { x: point.x, y: point.y, z: point.z }
    : { x: point.x, y: point.y };
}

function boundaryEdgeTypesAttributes(
  boundary: NonNullable<RoadEntity['sections'][number]['boundary']>,
): TargetAttributesRoadBoundaryEdgeTypes {
  return {
    outer: boundary.outerPolygon.edges.map((edge) => edge.type),
    holes: boundary.holes.map((hole) => hole.edges.map((edge) => edge.type)),
  };
}

function overlapObjectAttributes(object: ObjectOverlapInfo): TargetAttributesOverlapObject {
  const out: TargetAttributesOverlapObject = {
    objectType: object.objectType,
    objectId: object.objectId,
  };
  if (object.objectType === 'lane') {
    const info = object.laneOverlapInfo;
    const laneOverlapInfo: NonNullable<TargetAttributesOverlapObject['laneOverlapInfo']> = {};
    if (info.startS !== undefined) laneOverlapInfo.startS = info.startS;
    if (info.endS !== undefined) laneOverlapInfo.endS = info.endS;
    if (info.isMerge !== undefined) laneOverlapInfo.isMerge = info.isMerge;
    if (info.regionOverlapId !== undefined) {
      laneOverlapInfo.regionOverlapId = info.regionOverlapId;
    }
    out.laneOverlapInfo = laneOverlapInfo;
  } else if ('regionOverlapId' in object && object.regionOverlapId !== undefined) {
    out.regionOverlapId = object.regionOverlapId;
  }
  return out;
}

/**
 * Derive the non-geometry attribute entry sheet from a decoded target map and
 * its bridge entities. Lanes/roads keep the exact entity order used by
 * `buildTargetRecipeFromDecoded` (so `attributes.lanes[i]` describes
 * `draw.json.lanes[i]`), and road section lane IDs are filtered to lanes that
 * exist in `draw.json` just like `TargetRecipeRoad.sections`.
 */
export function buildTargetAttributes(
  decoded: Record<string, unknown>,
  entities: MapEntity[],
): TargetAttributes {
  const lanes: TargetAttributesLane[] = [];
  const laneIdSet = new Set<string>();
  const roads: TargetAttributesRoad[] = [];
  const overlaps: TargetAttributesOverlap[] = [];
  const signals: TargetAttributesSignal[] = [];
  const other: TargetAttributesOther[] = [];

  for (const entity of entities) {
    if (entity.entityType === 'lane') {
      laneIdSet.add(entity.id);
      lanes.push({
        id: entity.id,
        type: entity.type,
        turn: entity.turn,
        direction: entity.direction,
        ...(entity.speedLimit !== undefined ? { speedLimit: entity.speedLimit } : {}),
        junctionId: entity.junctionId,
        predecessorIds: [...entity.predecessorIds],
        successorIds: [...entity.successorIds],
        leftNeighborForwardIds: [...entity.leftNeighborForwardIds],
        rightNeighborForwardIds: [...entity.rightNeighborForwardIds],
        leftNeighborReverseIds: [...entity.leftNeighborReverseIds],
        rightNeighborReverseIds: [...entity.rightNeighborReverseIds],
        selfReverseLaneIds: [...entity.selfReverseLaneIds],
        overlapIds: [...entity.overlapIds],
        leftBoundaryTypes: boundaryTypeAttributes(entity.leftBoundary.boundaryType),
        rightBoundaryTypes: boundaryTypeAttributes(entity.rightBoundary.boundaryType),
        ...(entity.leftBoundary.virtual !== undefined
          ? { leftVirtual: entity.leftBoundary.virtual }
          : {}),
        ...(entity.rightBoundary.virtual !== undefined
          ? { rightVirtual: entity.rightBoundary.virtual }
          : {}),
      });
    }
  }

  for (const entity of entities) {
    if (entity.entityType === 'road') {
      roads.push({
        id: entity._apolloId ?? entity.id,
        ...(entity.type !== undefined ? { type: entity.type } : {}),
        junctionId: entity.junctionId,
        sections: entity.sections.map((section) => ({
          id: section.id,
          laneIds: section.laneIds.filter((laneId) => laneIdSet.has(laneId)),
          ...(section.boundary
            ? { boundaryEdgeTypes: boundaryEdgeTypesAttributes(section.boundary) }
            : {}),
        })),
      });
    } else if (entity.entityType === 'overlap') {
      const regionOverlaps = entity.regionOverlaps.some((region) => region.polygons.length > 0)
        ? entity.regionOverlaps.map((region) => ({
            id: region.id,
            polygons: region.polygons.map((polygon) => ({
              points: polygon.points.map(pointAttributes),
            })),
          }))
        : undefined;
      overlaps.push({
        id: entity.id,
        objects: entity.objects.map(overlapObjectAttributes),
        regionOverlapIds: entity.regionOverlaps.map((region) => region.id),
        ...(regionOverlaps !== undefined ? { regionOverlaps } : {}),
      });
    } else if (entity.entityType === 'signal') {
      signals.push({
        id: entity.id,
        type: entity.type,
        signInfo: entity.signInfo.map((info) => ({ type: info.type })),
        subsignals: entity.subsignals.map((sub) => ({
          id: sub.id,
          type: sub.type,
          ...(sub.location !== undefined ? { location: pointAttributes(sub.location) } : {}),
        })),
        stopLines: entity.stopLines.map((curve) => ({
          points: curvePoints(curve).map(([x, y]) => ({ x, y })),
        })),
        overlapIds: [...entity.overlapIds],
      });
    } else if (entity.entityType !== 'lane') {
      const type = 'type' in entity && typeof entity.type === 'string' ? entity.type : undefined;
      const heading =
        'heading' in entity && typeof entity.heading === 'number' ? entity.heading : undefined;
      const junctionId = 'junctionId' in entity ? entity.junctionId : undefined;
      const name = 'name' in entity && typeof entity.name === 'string' ? entity.name : undefined;
      other.push({
        entityType: entity.entityType,
        id: entity.id,
        ...(type !== undefined ? { type } : {}),
        ...(heading !== undefined ? { heading } : {}),
        ...(junctionId !== undefined ? { junctionId } : {}),
        ...(name !== undefined ? { name } : {}),
        overlapIds: 'overlapIds' in entity ? [...entity.overlapIds] : [],
      });
    }
  }

  return { header: buildAttributesHeader(decoded), lanes, roads, overlaps, signals, other };
}

/**
 * Build a tolerance-0 drawing recipe from an already-decoded target map.
 * Geometry is NOT simplified again; only consecutive duplicate points are
 * dropped (matching `extractMapRecipe` at tolerance 0). Every lane is kept and
 * undrawable lanes are flagged `degenerate` so callers can count total vs
 * drawable lanes.
 *
 * Consumes `decoded`: it is mutated in place from ENU to WGS84 lon/lat
 * coordinates (the same map is then passed to `buildTargetAttributes`).
 */
export async function buildTargetRecipeFromDecoded(
  name: string,
  decoded: Record<string, unknown>,
  options: { targetFileAbs: string; bytes: number; cwd?: string },
): Promise<{ recipe: TargetDrawRecipe; meta: TargetMeta; attributes: TargetAttributes }> {
  const cwd = options.cwd ?? process.cwd();
  const targetFile = path.relative(cwd, options.targetFileAbs).split(path.sep).join('/');

  const headerProj = readHeaderProjString(decoded);
  const samplePoints = await sampleMapPointCoordinates(decoded);
  const projection = headerProj
    ? resolveImportProjection(headerProj, samplePoints).projString
    : suggestProjectionForHeaderlessMap(samplePoints).projString;

  const { map: lonLatMap } = await apolloMapToLonLat(decoded, projection, { inPlace: true });
  const entities = apolloMapToEntities(lonLatMap as Parameters<typeof apolloMapToEntities>[0]);
  const attributes = buildTargetAttributes(decoded, entities);

  const counts: Record<string, number> = {};
  const roadsIn: RoadEntity[] = [];
  const lanesIn: LaneEntity[] = [];
  for (const entity of entities) {
    counts[entity.entityType] = (counts[entity.entityType] ?? 0) + 1;
    if (entity.entityType === 'road') roadsIn.push(entity);
    else if (entity.entityType === 'lane') lanesIn.push(entity);
  }
  // Recipe lanes are emitted in `lanesIn` order with no skips, so the recipe
  // lane index equals the lane's source index.
  const laneIndexById = new Map<string, number>();
  lanesIn.forEach((lane, index) => laneIndexById.set(lane.id, index));

  let sourceLanePoints = 0;
  let recipeLanePoints = 0;
  const lanes: TargetRecipeLane[] = [];
  lanesIn.forEach((lane) => {
    const rawPoints = curvePoints(lane.centralCurve);
    sourceLanePoints += rawPoints.length;
    const points = dropConsecutiveDuplicates(rawPoints);
    recipeLanePoints += points.length;
    const leftWidth = averageSampleWidth(lane.leftSamples);
    const rightWidth = averageSampleWidth(lane.rightSamples);
    const halfWidth =
      leftWidth !== null && rightWidth !== null
        ? (leftWidth + rightWidth) / 2
        : (leftWidth ?? rightWidth ?? 1.75);
    const sourceWidth = halfWidth * 2;
    let laneLengthMeters = 0;
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1]!;
      const b = points[i]!;
      laneLengthMeters += Math.hypot(
        (b[0] - a[0]) * DEG_TO_M * Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180)),
        (b[1] - a[1]) * DEG_TO_M,
      );
    }
    lanes.push({
      points,
      widthMeters: snapLaneWidth(halfWidth),
      sourceWidthMeters: Math.round(sourceWidth * 1000) / 1000,
      direction: lane.direction,
      laneType: lane.type,
      turn: lane.turn,
      ...(lane.speedLimit !== undefined ? { speedLimit: lane.speedLimit } : {}),
      roadIndex: null,
      ...(points.length < 2 || laneLengthMeters < 0.55 ? { degenerate: true } : {}),
    });
  });

  const roads: TargetRecipeRoad[] = roadsIn.map((road) => ({
    sections: road.sections.map((section) =>
      section.laneIds
        .map((laneId) => laneIndexById.get(laneId))
        .filter((index): index is number => index !== undefined),
    ),
    ...(road.junctionId ? { junctionId: road.junctionId } : {}),
  }));
  roads.forEach((road, roadIndex) => {
    for (const section of road.sections) {
      for (const laneIndex of section) lanes[laneIndex]!.roadIndex = roadIndex;
    }
  });

  let sourcePolygonPoints = 0;
  let recipePolygonPoints = 0;
  const polygons: TargetRecipePolygon[] = [];
  for (const entity of entities) {
    if (!isPolygonEntity(entity)) continue;
    const rawPoints = entity.polygon.points.map((p) => [p.x, p.y] as LngLatTuple);
    sourcePolygonPoints += rawPoints.length;
    let simplified = dropConsecutiveDuplicates(rawPoints);
    if (simplified.length >= 2) {
      const first = simplified[0]!;
      const last = simplified[simplified.length - 1]!;
      if (first[0] === last[0] && first[1] === last[1]) simplified = simplified.slice(0, -1);
    }
    const minPoints = entity.entityType === 'parkingSpace' ? 4 : 3;
    if (simplified.length < minPoints) continue;
    recipePolygonPoints += simplified.length;
    polygons.push({ element: entity.entityType, points: simplified });
  }

  let sourceLinePoints = 0;
  let recipeLinePoints = 0;
  const lines: TargetRecipeLine[] = [];
  for (const entity of entities) {
    if (!isLineEntity(entity)) continue;
    const curves = lineCurves(entity);
    if (curves.length === 0) continue;
    const rawPoints = curves.flatMap(curvePoints);
    sourceLinePoints += rawPoints.length;
    const simplified = dropConsecutiveDuplicates(curvePoints(curves[0]!));
    if (simplified.length < 2) continue;
    recipeLinePoints += simplified.length;
    lines.push({ element: entity.entityType, points: simplified });
  }

  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  const extend = (point: LngLatTuple) => {
    if (point[0] < minLon) minLon = point[0];
    if (point[0] > maxLon) maxLon = point[0];
    if (point[1] < minLat) minLat = point[1];
    if (point[1] > maxLat) maxLat = point[1];
  };
  for (const lane of lanes) for (const point of lane.points) extend(point);
  for (const polygon of polygons) for (const point of polygon.points) extend(point);
  for (const line of lines) for (const point of line.points) extend(point);
  const bounds: [[number, number], [number, number]] =
    Number.isFinite(minLon) && Number.isFinite(minLat)
      ? [
          [minLon, minLat],
          [maxLon, maxLat],
        ]
      : [
          [0, 0],
          [0, 0],
        ];

  const stats: TargetRecipeStats = {
    sourceLanePoints,
    recipeLanePoints,
    sourcePolygonPoints,
    recipePolygonPoints,
    sourceLinePoints,
    recipeLinePoints,
  };

  const recipe: TargetDrawRecipe = {
    schemaVersion: 1,
    name,
    sourceFile: targetFile,
    targetFile,
    format: 'txt',
    projection,
    toleranceMeters: 0,
    bounds,
    counts,
    lanes,
    roads,
    polygons,
    lines,
    stats,
  };

  const degenerateLanes = lanes.filter((lane) => lane.degenerate).length;
  const meta: TargetMeta = {
    map: name,
    targetFile,
    sourceFile: targetFile,
    bytes: options.bytes,
    toleranceMeters: 0,
    projection,
    counts,
    recipe: {
      lanes: lanes.length,
      drawableLanes: lanes.length - degenerateLanes,
      degenerateLanes,
      roads: roads.length,
      polygons: polygons.length,
      lines: lines.length,
    },
    stats,
  };

  return { recipe, meta, attributes };
}

/** Decode `<targetDir>/base_map.txt` and build its tolerance-0 recipe + meta + attributes. */
export async function buildTargetRecipe(
  name: string,
  targetFileAbs: string,
  options: { cwd?: string } = {},
): Promise<{ recipe: TargetDrawRecipe; meta: TargetMeta; attributes: TargetAttributes }> {
  const text = readFileSync(targetFileAbs, 'utf8');
  const decoded = await decodeMapText(text);
  return buildTargetRecipeFromDecoded(name, decoded, {
    targetFileAbs,
    bytes: Buffer.byteLength(text, 'utf8'),
    ...(options.cwd ? { cwd: options.cwd } : {}),
  });
}
