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
import type { Curve, LaneEntity, RoadEntity } from '@/types/apollo';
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

const DEG_TO_M = 111_319.490_793_273_57;
const LANE_WIDTH_PRESETS = [2.5, 2.75, 3.0, 3.25, 3.5, 3.75] as const;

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

/**
 * Build a tolerance-0 drawing recipe from an already-decoded target map.
 * Geometry is NOT simplified again; only consecutive duplicate points are
 * dropped (matching `extractMapRecipe` at tolerance 0). Every lane is kept and
 * undrawable lanes are flagged `degenerate` so callers can count total vs
 * drawable lanes.
 */
export async function buildTargetRecipeFromDecoded(
  name: string,
  decoded: Record<string, unknown>,
  options: { targetFileAbs: string; bytes: number; cwd?: string },
): Promise<{ recipe: TargetDrawRecipe; meta: TargetMeta }> {
  const cwd = options.cwd ?? process.cwd();
  const targetFile = path.relative(cwd, options.targetFileAbs).split(path.sep).join('/');

  const headerProj = readHeaderProjString(decoded);
  const samplePoints = await sampleMapPointCoordinates(decoded);
  const projection = headerProj
    ? resolveImportProjection(headerProj, samplePoints).projString
    : suggestProjectionForHeaderlessMap(samplePoints).projString;

  const { map: lonLatMap } = await apolloMapToLonLat(decoded, projection, { inPlace: true });
  const entities = apolloMapToEntities(lonLatMap as Parameters<typeof apolloMapToEntities>[0]);

  const counts: Record<string, number> = {};
  for (const entity of entities) {
    counts[entity.entityType] = (counts[entity.entityType] ?? 0) + 1;
  }

  const roadsIn: RoadEntity[] = [];
  for (const entity of entities) if (entity.entityType === 'road') roadsIn.push(entity);
  const lanesIn: LaneEntity[] = [];
  for (const entity of entities) if (entity.entityType === 'lane') lanesIn.push(entity);
  const laneIndexById = new Map<string, number>();
  lanesIn.forEach((lane, index) => laneIndexById.set(lane.id, index));

  let sourceLanePoints = 0;
  let recipeLanePoints = 0;
  const lanes: TargetRecipeLane[] = [];
  const oldToNewLaneIndex = new Map<number, number>();
  lanesIn.forEach((lane, oldIndex) => {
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
    oldToNewLaneIndex.set(oldIndex, lanes.length);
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
        .filter((index): index is number => index !== undefined && oldToNewLaneIndex.has(index))
        .map((index) => oldToNewLaneIndex.get(index)!),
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

  return { recipe, meta };
}

/** Decode `<targetDir>/base_map.txt` and build its tolerance-0 recipe + meta. */
export async function buildTargetRecipe(
  name: string,
  targetFileAbs: string,
  options: { cwd?: string } = {},
): Promise<{ recipe: TargetDrawRecipe; meta: TargetMeta }> {
  const text = readFileSync(targetFileAbs, 'utf8');
  const decoded = await decodeMapText(text);
  return buildTargetRecipeFromDecoded(name, decoded, {
    targetFileAbs,
    bytes: Buffer.byteLength(text, 'utf8'),
    ...(options.cwd ? { cwd: options.cwd } : {}),
  });
}
