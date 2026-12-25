/* eslint-disable no-console */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decodeMapBin } from '@/io/proto/binCodec';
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

export const DEFAULT_TOLERANCE_METERS = 0.25;
const MAP_DATA_ROOT = path.resolve(process.cwd(), 'assets/map_data');
const DEFAULT_OUT = path.resolve(process.cwd(), '.tmp/draw-recipes/maps');
const DEG_TO_M = 111_319.490_793_273_57;
const LANE_WIDTH_PRESETS = [2.5, 2.75, 3.0, 3.25, 3.5, 3.75] as const;

export type LngLatTuple = [number, number];

export interface RecipeLane {
  /** Central-curve anchors in WGS84 lon/lat, RDP-simplified at toleranceMeters. */
  points: LngLatTuple[];
  /** Full lane width in metres (snapped to a ToolStrip preset). */
  widthMeters: number;
  /** Raw average full width from the source lane samples. */
  sourceWidthMeters: number;
  direction: LaneEntity['direction'];
  laneType: LaneEntity['type'];
  turn: LaneEntity['turn'];
  speedLimit?: number;
  /** Index into recipe.rootRoads; null when the source lane is not in any road. */
  roadIndex: number | null;
  /** True for source lanes shorter than 0.55 m (below UI 0.5 m distinct-anchor floor + zoom-22 pixel snapping). */
  degenerate?: boolean;
}

export interface RecipeRoad {
  /** Lane indices per source road section. */
  sections: number[][];
  junctionId?: string;
}

export interface RecipePolygon {
  element: 'junction' | 'pncJunction' | 'parkingSpace' | 'crosswalk' | 'clearArea' | 'area';
  points: LngLatTuple[];
}

export interface RecipeLine {
  element: 'signal' | 'stopSign' | 'yieldSign' | 'speedBump' | 'barrierGate';
  points: LngLatTuple[];
}

export interface MapDrawRecipe {
  schemaVersion: 1;
  name: string;
  sourceFile: string;
  format: 'bin' | 'txt';
  projection: string;
  toleranceMeters: number;
  bounds: [[number, number], [number, number]];
  counts: Record<string, number>;
  lanes: RecipeLane[];
  roads: RecipeRoad[];
  polygons: RecipePolygon[];
  lines: RecipeLine[];
  stats: {
    sourceLanePoints: number;
    recipeLanePoints: number;
    sourcePolygonPoints: number;
    recipePolygonPoints: number;
    sourceLinePoints: number;
    recipeLinePoints: number;
  };
}

function curvePoints(curve: Curve): LngLatTuple[] {
  const out: LngLatTuple[] = [];
  for (const segment of curve.segments) {
    for (const point of segment.lineSegment.points) out.push([point.x, point.y]);
  }
  return out;
}

function polygonPoints(entity: {
  polygon: { points: Array<{ x: number; y: number }> };
}): LngLatTuple[] {
  return entity.polygon.points.map((p) => [p.x, p.y] as LngLatTuple);
}

function dropConsecutiveDuplicates(points: readonly LngLatTuple[]): LngLatTuple[] {
  const out: LngLatTuple[] = [];
  for (const p of points) {
    const prev = out[out.length - 1];
    if (prev && prev[0] === p[0] && prev[1] === p[1]) continue;
    out.push([p[0], p[1]]);
  }
  return out;
}

/**
 * Ramer–Douglas–Peucker in local metres, matching the app's Toolbox simplify
 * (src/core/toolbox/geometryTools.ts). Keeps endpoints; drops points within
 * toleranceMeters of the retained chord.
 */
export function simplifyPoints(
  points: readonly LngLatTuple[],
  toleranceMeters: number,
): LngLatTuple[] {
  if (points.length <= 2 || toleranceMeters <= 0) return points.map((p) => [p[0], p[1]]);
  let latSum = 0;
  for (const p of points) latSum += p[1];
  const cosLat = Math.cos(((latSum / points.length) * Math.PI) / 180);
  const xs = new Float64Array(points.length);
  const ys = new Float64Array(points.length);
  for (let i = 0; i < points.length; i += 1) {
    xs[i] = points[i]![0] * cosLat * DEG_TO_M;
    ys[i] = points[i]![1] * DEG_TO_M;
  }
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: Array<[number, number]> = [[0, points.length - 1]];
  const toleranceSq = toleranceMeters * toleranceMeters;
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    if (end - start <= 1) continue;
    let furthest = -1;
    let furthestDistSq = toleranceSq;
    for (let i = start + 1; i < end; i += 1) {
      const distSq = pointToSegmentDistSq(xs, ys, i, start, end);
      if (distSq > furthestDistSq) {
        furthestDistSq = distSq;
        furthest = i;
      }
    }
    if (furthest >= 0) {
      keep[furthest] = 1;
      stack.push([start, furthest], [furthest, end]);
    }
  }
  const out: LngLatTuple[] = [];
  for (let i = 0; i < points.length; i += 1) if (keep[i]) out.push([points[i]![0], points[i]![1]]);
  return out;
}

function pointToSegmentDistSq(
  xs: Float64Array,
  ys: Float64Array,
  index: number,
  start: number,
  end: number,
): number {
  const px = xs[index]!;
  const py = ys[index]!;
  const ax = xs[start]!;
  const ay = ys[start]!;
  const bx = xs[end]!;
  const by = ys[end]!;
  const dx = bx - ax;
  const dy = by - ay;
  if (dx === 0 && dy === 0) return (px - ax) ** 2 + (py - ay) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2;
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
  for (const s of samples) sum += s.width;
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

function discoverMapDirs(root: string): Array<{ name: string; dir: string }> {
  if (!existsSync(root)) return [];
  const dirs: Array<{ name: string; dir: string }> = [];
  const visit = (dir: string, depth: number) => {
    if (depth > 3) return;
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    if (entries.includes('base_map.bin') || entries.includes('base_map.txt')) {
      dirs.push({ name: path.relative(root, dir) || path.basename(dir), dir });
    }
    for (const entry of entries) {
      const child = path.join(dir, entry);
      try {
        if (statSync(child).isDirectory()) visit(child, depth + 1);
      } catch {
        // ignore unreadable directories
      }
    }
  };
  visit(root, 0);
  return dirs.sort((a, b) => a.name.localeCompare(b.name));
}

async function decodeMapFile(
  filePath: string,
): Promise<{ map: Record<string, unknown>; format: 'bin' | 'txt' }> {
  if (filePath.endsWith('.bin')) {
    return { map: await decodeMapBin(readFileSync(filePath)), format: 'bin' };
  }
  return {
    map: await decodeMapText(readFileSync(filePath, 'utf8')),
    format: 'txt',
  };
}

export async function extractMapRecipe(
  name: string,
  mapDir: string,
  toleranceMeters = DEFAULT_TOLERANCE_METERS,
): Promise<MapDrawRecipe> {
  const binPath = path.join(mapDir, 'base_map.bin');
  const txtPath = path.join(mapDir, 'base_map.txt');
  const sourceFile = existsSync(binPath) ? binPath : txtPath;
  if (!existsSync(sourceFile)) throw new Error(`No base_map.bin/txt in ${mapDir}`);
  const { map: decoded, format } = await decodeMapFile(sourceFile);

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

  // Road lane membership first so lanes can carry roadIndex.
  const roadsIn: RoadEntity[] = [];
  for (const entity of entities) if (entity.entityType === 'road') roadsIn.push(entity);
  const lanesIn: LaneEntity[] = [];
  for (const entity of entities) if (entity.entityType === 'lane') lanesIn.push(entity);
  const laneIndexById = new Map<string, number>();
  lanesIn.forEach((lane, index) => laneIndexById.set(lane.id, index));

  let sourceLanePoints = 0;
  let recipeLanePoints = 0;
  const lanes: RecipeLane[] = [];
  const oldToNewLaneIndex = new Map<number, number>();
  lanesIn.forEach((lane, oldIndex) => {
    const rawPoints = curvePoints(lane.centralCurve);
    sourceLanePoints += rawPoints.length;
    const simplified = dropConsecutiveDuplicates(simplifyPoints(rawPoints, toleranceMeters));
    if (simplified.length < 2) return;
    recipeLanePoints += simplified.length;
    const leftWidth = averageSampleWidth(lane.leftSamples);
    const rightWidth = averageSampleWidth(lane.rightSamples);
    const halfWidth =
      leftWidth !== null && rightWidth !== null
        ? (leftWidth + rightWidth) / 2
        : (leftWidth ?? rightWidth ?? 1.75);
    const sourceWidth = halfWidth * 2;
    oldToNewLaneIndex.set(oldIndex, lanes.length);
    let laneLengthMeters = 0;
    for (let i = 1; i < simplified.length; i += 1) {
      const a = simplified[i - 1]!;
      const b = simplified[i]!;
      laneLengthMeters += Math.hypot(
        (b[0] - a[0]) * DEG_TO_M * Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180)),
        (b[1] - a[1]) * DEG_TO_M,
      );
    }
    lanes.push({
      points: simplified,
      widthMeters: snapLaneWidth(halfWidth),
      sourceWidthMeters: Math.round(sourceWidth * 1000) / 1000,
      direction: lane.direction,
      laneType: lane.type,
      turn: lane.turn,
      ...(lane.speedLimit !== undefined ? { speedLimit: lane.speedLimit } : {}),
      roadIndex: null,
      ...(laneLengthMeters < 0.55 ? { degenerate: true } : {}),
    });
  });

  const roads: RecipeRoad[] = roadsIn.map((road) => ({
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
  const polygons: RecipePolygon[] = [];
  for (const entity of entities) {
    if (!isPolygonEntity(entity)) continue;
    const rawPoints = polygonPoints(entity);
    sourcePolygonPoints += rawPoints.length;
    let simplified = dropConsecutiveDuplicates(simplifyPoints(rawPoints, toleranceMeters));
    // Recipe stores the distinct vertices only; the app re-applies the
    // per-element open/closed ring convention when drawing.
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
  const lines: RecipeLine[] = [];
  for (const entity of entities) {
    if (!isLineEntity(entity)) continue;
    const curves = lineCurves(entity);
    if (curves.length === 0) continue;
    const rawPoints = curves.flatMap(curvePoints);
    sourceLinePoints += rawPoints.length;
    const simplified = dropConsecutiveDuplicates(
      simplifyPoints(curvePoints(curves[0]!), toleranceMeters),
    );
    if (simplified.length < 2) continue;
    recipeLinePoints += simplified.length;
    lines.push({ element: entity.entityType, points: simplified });
  }

  // Bounds from all recipe geometry (lon/lat).
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  const extend = (p: LngLatTuple) => {
    if (p[0] < minLon) minLon = p[0];
    if (p[0] > maxLon) maxLon = p[0];
    if (p[1] < minLat) minLat = p[1];
    if (p[1] > maxLat) maxLat = p[1];
  };
  for (const lane of lanes) for (const p of lane.points) extend(p);
  for (const poly of polygons) for (const p of poly.points) extend(p);
  for (const line of lines) for (const p of line.points) extend(p);

  return {
    schemaVersion: 1,
    name,
    sourceFile: path.relative(process.cwd(), sourceFile).replace(/\\/g, '/'),
    format,
    projection,
    toleranceMeters,
    bounds: [
      [minLon, minLat],
      [maxLon, maxLat],
    ],
    counts,
    lanes,
    roads,
    polygons,
    lines,
    stats: {
      sourceLanePoints,
      recipeLanePoints,
      sourcePolygonPoints,
      recipePolygonPoints,
      sourceLinePoints,
      recipeLinePoints,
    },
  };
}

export async function main() {
  const args = process.argv.slice(2);
  let only: Set<string> | null = null;
  let outDir = DEFAULT_OUT;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--only') {
      only = new Set((args[i + 1] ?? '').split(',').filter(Boolean));
      i += 1;
    } else if (args[i] === '--out') {
      outDir = path.resolve(process.cwd(), args[i + 1] ?? DEFAULT_OUT);
      i += 1;
    }
  }
  const dirs = discoverMapDirs(MAP_DATA_ROOT).filter((d) => !only || only.has(d.name));
  if (dirs.length === 0) {
    console.error(`No maps found under ${MAP_DATA_ROOT}`);
    process.exitCode = 1;
    return;
  }
  mkdirSync(outDir, { recursive: true });
  const manifest: Array<{
    name: string;
    projection: string;
    counts: Record<string, number>;
    lanes: number;
    roads: number;
    polygons: number;
    lines: number;
    stats: MapDrawRecipe['stats'];
  }> = [];
  for (const { name, dir } of dirs) {
    const started = Date.now();
    const recipe = await extractMapRecipe(name, dir);
    const safeName = name.replace(/[\\/]+/g, '__');
    writeFileSync(path.join(outDir, `${safeName}.json`), JSON.stringify(recipe));
    manifest.push({
      name,
      projection: recipe.projection,
      counts: recipe.counts,
      lanes: recipe.lanes.length,
      roads: recipe.roads.length,
      polygons: recipe.polygons.length,
      lines: recipe.lines.length,
      stats: recipe.stats,
    });
    const elapsed = ((Date.now() - started) / 1000).toFixed(1);
    console.log(
      `[recipe] ${name}: lanes=${recipe.lanes.length} roads=${recipe.roads.length} polygons=${recipe.polygons.length} lines=${recipe.lines.length} (${elapsed}s)`,
    );
  }
  writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`[recipe] wrote ${manifest.length} recipes to ${outDir}`);
}
