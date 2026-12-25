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
import {
  resolveImportProjection,
  sanitizeProjString,
  suggestProjectionForHeaderlessMap,
} from '@/io/proto/projection';
import { apolloMapToEntities } from '@/io/proto/entityBridge';
import type { Curve, LaneEntity, RoadEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

export const EXPECTED_TOLERANCE_METERS = 0.25;
/** Small allowance for independent local-metric distance evaluation. */
export const DISTANCE_EPSILON_METERS = 1e-3;
const DEG_TO_M = 111_319.490_793_273_57;
const LANE_WIDTH_PRESETS = [2.5, 2.75, 3.0, 3.25, 3.5, 3.75] as const;

const DEFAULT_MAP_DATA_ROOT = path.resolve(process.cwd(), 'assets/map_data');
const DEFAULT_RECIPE_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/maps');
const DEFAULT_REPORT = path.resolve(process.cwd(), '.tmp/draw-recipes/validate-report.json');
const DEFAULT_DEMO_FIXTURE = path.resolve(
  process.cwd(),
  'tests/e2e/fixtures/draw-recipes/maps/demo.json',
);
const DEFAULT_DEMO_EXPORT = path.resolve(
  process.cwd(),
  '.tmp/draw-recipes/exported/demo-retraced.txt',
);

type LngLatTuple = [number, number];

interface RecipeLane {
  points: LngLatTuple[];
  widthMeters: number;
  sourceWidthMeters: number;
  direction: string;
  laneType: string;
  turn: string;
  speedLimit?: number;
  roadIndex: number | null;
}

interface RecipeRoad {
  sections: number[][];
  junctionId?: string;
}

interface RecipePolygon {
  element: string;
  points: LngLatTuple[];
}

interface RecipeLine {
  element: string;
  points: LngLatTuple[];
}

interface MapDrawRecipe {
  schemaVersion: number;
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

type PolygonEntity = Extract<
  MapEntity,
  {
    entityType: 'junction' | 'pncJunction' | 'parkingSpace' | 'crosswalk' | 'clearArea' | 'area';
  }
>;

type LineEntity = Extract<
  MapEntity,
  { entityType: 'signal' | 'stopSign' | 'yieldSign' | 'speedBump' | 'barrierGate' }
>;

interface GeoSourceEntity {
  sourceIndex: number;
  entity: { id: string; entityType: string };
  rawPoints: LngLatTuple[];
  /** All curve points (lines can have several stop_lines; only the first is drawn). */
  allRawPoints: LngLatTuple[];
  curveCount: number;
  extraCurvePoints: number;
}

interface RecipeGeom {
  points: LngLatTuple[];
  element?: string;
}

interface Alignment {
  pairs: Array<{ sourceIndex: number; recipeIndex: number }>;
  skippedSources: number[];
  unmatchedRecipes: number[];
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

function lineCurves(entity: { stopLines?: Curve[]; position?: Curve[] }): Curve[] {
  if (entity.stopLines && entity.stopLines.length > 0) return entity.stopLines;
  if (entity.position && entity.position.length > 0) return entity.position;
  return [];
}

function isPolygonEntity(entity: MapEntity): entity is PolygonEntity {
  return (
    entity.entityType === 'junction' ||
    entity.entityType === 'pncJunction' ||
    entity.entityType === 'parkingSpace' ||
    entity.entityType === 'crosswalk' ||
    entity.entityType === 'clearArea' ||
    entity.entityType === 'area'
  );
}

function isLineEntity(entity: MapEntity): entity is LineEntity {
  return (
    entity.entityType === 'signal' ||
    entity.entityType === 'stopSign' ||
    entity.entityType === 'yieldSign' ||
    entity.entityType === 'speedBump' ||
    entity.entityType === 'barrierGate'
  );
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

function refPointToSegmentDistSq(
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

/**
 * Independent reference RDP (used only to explain why a source entity could
 * legitimately be dropped by the recipe extraction filters).
 */
function refSimplifyPoints(points: readonly LngLatTuple[], toleranceMeters: number): LngLatTuple[] {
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
      const distSq = refPointToSegmentDistSq(xs, ys, i, start, end);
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

/**
 * Perpendicular distance from lon/lat point p to segment a-b in local metres,
 * using a local equirectangular frame centred on p (accurate for map-scale
 * segments; independent of the recipe simplification implementation).
 */
function pointToSegmentMeters(
  p: readonly [number, number],
  a: readonly [number, number],
  b: readonly [number, number],
): number {
  const latRad = (p[1] * Math.PI) / 180;
  const cosLat = Math.cos(latRad);
  const scaleX = cosLat * DEG_TO_M;
  const ax = (a[0] - p[0]) * scaleX;
  const ay = (a[1] - p[1]) * DEG_TO_M;
  const bx = (b[0] - p[0]) * scaleX;
  const by = (b[1] - p[1]) * DEG_TO_M;
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(ax, ay);
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

interface DeviationStats {
  pointCount: number;
  max: number;
  mean: number;
  worstPointIndex: number;
}

function pointsToPolylineDeviation(
  points: readonly LngLatTuple[],
  polyline: readonly LngLatTuple[],
): DeviationStats {
  if (points.length === 0) return { pointCount: 0, max: 0, mean: 0, worstPointIndex: -1 };
  if (polyline.length === 0) {
    return { pointCount: points.length, max: Infinity, mean: Infinity, worstPointIndex: 0 };
  }
  let max = 0;
  let worstPointIndex = -1;
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i]!;
    let best = Infinity;
    if (polyline.length === 1) {
      const q = polyline[0]!;
      best = pointToSegmentMeters(p, q, q);
    } else {
      for (let j = 0; j < polyline.length - 1; j += 1) {
        const d = pointToSegmentMeters(p, polyline[j]!, polyline[j + 1]!);
        if (d < best) best = d;
      }
    }
    sum += best;
    if (best > max) {
      max = best;
      worstPointIndex = i;
    }
  }
  return { pointCount: points.length, max, mean: sum / points.length, worstPointIndex };
}

/** True when `cand` is an ordered subsequence of `raw` (points are original
 * transformed vertices, so simplification only removes points). */
function isSubsequence(raw: readonly LngLatTuple[], cand: readonly LngLatTuple[]): boolean {
  if (cand.length === 0) return false;
  let j = 0;
  for (let i = 0; i < raw.length && j < cand.length; i += 1) {
    const epsDeg = 1e-9;
    if (
      Math.abs(raw[i]![0] - cand[j]![0]) <= epsDeg &&
      Math.abs(raw[i]![1] - cand[j]![1]) <= epsDeg
    ) {
      j += 1;
    }
  }
  return j === cand.length;
}

function alignSequences(
  sources: readonly GeoSourceEntity[],
  recipes: readonly RecipeGeom[],
): Alignment {
  const pairs: Array<{ sourceIndex: number; recipeIndex: number }> = [];
  const skippedSources: number[] = [];
  const unmatchedRecipes: number[] = [];
  let s = 0;
  let r = 0;
  while (r < recipes.length && s < sources.length) {
    const cand = recipes[r]!.points;
    if (isSubsequence(sources[s]!.rawPoints, cand)) {
      pairs.push({ sourceIndex: s, recipeIndex: r });
      s += 1;
      r += 1;
      continue;
    }
    let found = -1;
    for (let t = s + 1; t < sources.length; t += 1) {
      if (isSubsequence(sources[t]!.rawPoints, cand)) {
        found = t;
        break;
      }
    }
    if (found >= 0) {
      for (let t = s; t < found; t += 1) skippedSources.push(t);
      pairs.push({ sourceIndex: found, recipeIndex: r });
      s = found + 1;
      r += 1;
    } else {
      unmatchedRecipes.push(r);
      r += 1;
    }
  }
  while (s < sources.length) {
    skippedSources.push(s);
    s += 1;
  }
  while (r < recipes.length) {
    unmatchedRecipes.push(r);
    r += 1;
  }
  return { pairs, skippedSources, unmatchedRecipes };
}

function averageSampleWidth(samples: readonly { width: number }[]): number | null {
  if (samples.length === 0) return null;
  let sum = 0;
  for (const s of samples) sum += s.width;
  return sum / samples.length;
}

function snapLaneWidth(halfWidthMeters: number): number {
  const full = halfWidthMeters * 2;
  let best: number = LANE_WIDTH_PRESETS[0]!;
  for (const preset of LANE_WIDTH_PRESETS) {
    if (Math.abs(preset - full) < Math.abs(best - full)) best = preset;
  }
  return best;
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

function sortedCounts(counts: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of Object.keys(counts).sort()) out[key] = counts[key]!;
  return out;
}

function decodeSourceMap(filePath: string): Promise<Record<string, unknown>> {
  if (filePath.endsWith('.bin')) return decodeMapBin(readFileSync(filePath));
  return decodeMapText(readFileSync(filePath, 'utf8'));
}

function sourceEntitiesForLanes(lanes: readonly LaneEntity[]): GeoSourceEntity[] {
  return lanes.map((lane, sourceIndex) => {
    const raw = curvePoints(lane.centralCurve);
    return {
      sourceIndex,
      entity: lane,
      rawPoints: raw,
      allRawPoints: raw,
      curveCount: 1,
      extraCurvePoints: 0,
    };
  });
}

function sourceEntitiesForPolygons(polygons: readonly PolygonEntity[]): GeoSourceEntity[] {
  return polygons.map((entity, sourceIndex) => {
    const raw = polygonPoints(entity);
    return {
      sourceIndex,
      entity,
      rawPoints: raw,
      allRawPoints: raw,
      curveCount: 1,
      extraCurvePoints: 0,
    };
  });
}

function sourceEntitiesForLines(lines: readonly LineEntity[]): GeoSourceEntity[] {
  return lines.map((entity, sourceIndex) => {
    const curves = lineCurves(entity);
    const first = curves.length > 0 ? curvePoints(curves[0]!) : [];
    const all = curves.flatMap((curve) => curvePoints(curve));
    const extraCurvePoints = curves
      .slice(1)
      .reduce((sum, curve) => sum + curvePoints(curve).length, 0);
    return {
      sourceIndex,
      entity,
      rawPoints: first,
      allRawPoints: all,
      curveCount: curves.length,
      extraCurvePoints,
    };
  });
}

function laneSkipReason(
  lane: LaneEntity,
  toleranceMeters: number,
): { reason: string; rawPointCount: number; simplifiedPointCount: number } {
  const raw = curvePoints(lane.centralCurve);
  const simplified = dropConsecutiveDuplicates(refSimplifyPoints(raw, toleranceMeters));
  const reasons: string[] = [];
  if (raw.length < 2) reasons.push(`centralCurve has ${raw.length} point(s)`);
  else if (simplified.length < 2)
    reasons.push('collapses to fewer than 2 distinct points at 0.25 m RDP');
  else reasons.push('would survive filters (unexpected skip)');
  return {
    reason: reasons.join('; '),
    rawPointCount: raw.length,
    simplifiedPointCount: simplified.length,
  };
}

function polygonSkipReason(
  entity: PolygonEntity,
  toleranceMeters: number,
): { reason: string; rawPointCount: number; simplifiedPointCount: number; minPoints: number } {
  const raw = polygonPoints(entity);
  let simplified = dropConsecutiveDuplicates(refSimplifyPoints(raw, toleranceMeters));
  if (
    simplified.length >= 2 &&
    simplified[0]![0] === simplified[simplified.length - 1]![0] &&
    simplified[0]![1] === simplified[simplified.length - 1]![1]
  ) {
    simplified = simplified.slice(0, -1);
  }
  const minPoints = entity.entityType === 'parkingSpace' ? 4 : 3;
  const reason =
    simplified.length < minPoints
      ? raw.length < minPoints
        ? `only ${raw.length} raw point(s) (${entity.entityType} needs ${minPoints})`
        : `collapses to ${simplified.length} distinct point(s) at 0.25 m RDP; ${entity.entityType} needs ${minPoints}`
      : 'would survive filters (unexpected skip)';
  return {
    reason,
    rawPointCount: raw.length,
    simplifiedPointCount: simplified.length,
    minPoints,
  };
}

function lineSkipReason(
  source: GeoSourceEntity,
  toleranceMeters: number,
): { reason: string; rawPointCount: number; simplifiedPointCount: number } {
  const simplified = dropConsecutiveDuplicates(
    refSimplifyPoints(source.rawPoints, toleranceMeters),
  );
  let reason: string;
  if (source.curveCount === 0) reason = 'has no stopLines and no position curves';
  else if (source.rawPoints.length < 2)
    reason = `first curve has ${source.rawPoints.length} point(s)`;
  else if (simplified.length < 2)
    reason = 'first curve collapses to fewer than 2 distinct points at 0.25 m RDP';
  else reason = 'would survive filters (unexpected skip)';
  return {
    reason,
    rawPointCount: source.rawPoints.length,
    simplifiedPointCount: simplified.length,
  };
}

function pushSample<T>(list: T[], item: T, limit = 50): void {
  if (list.length < limit) list.push(item);
}

function checkRecipeGeometryPoints(recipe: MapDrawRecipe, failures: string[]): void {
  const bad = (label: string, points: readonly LngLatTuple[]) => {
    if (!Array.isArray(points)) {
      failures.push(`${label}: points is not an array`);
      return;
    }
    for (let i = 0; i < points.length; i += 1) {
      const p = points[i];
      if (!Array.isArray(p) || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
        failures.push(`${label}: invalid point at index ${i}`);
        return;
      }
    }
  };
  recipe.lanes.forEach((lane, i) => bad(`lanes[${i}]`, lane.points));
  recipe.polygons.forEach((poly, i) => bad(`polygons[${i}]`, poly.points));
  recipe.lines.forEach((line, i) => bad(`lines[${i}]`, line.points));
}

interface GeometryAggregate {
  entityCount: number;
  pointCount: number;
  maxDeviationMeters: number;
  meanDeviationMeters: number;
  worst: {
    recipeIndex: number;
    sourceIndex: number;
    entityId: string;
    elementType: string;
    maxDeviationMeters: number;
    meanDeviationMeters: number;
    sourcePointCount: number;
  } | null;
  violations: Array<{
    recipeIndex: number;
    sourceIndex: number;
    entityId: string;
    elementType: string;
    maxDeviationMeters: number;
  }>;
  top5Worst: Array<{
    recipeIndex: number;
    sourceIndex: number;
    entityId: string;
    elementType: string;
    maxDeviationMeters: number;
  }>;
}

function emptyAggregate(): GeometryAggregate {
  return {
    entityCount: 0,
    pointCount: 0,
    maxDeviationMeters: 0,
    meanDeviationMeters: 0,
    worst: null,
    violations: [],
    top5Worst: [],
  };
}

function addEntityDeviation(
  agg: GeometryAggregate,
  recipeIndex: number,
  sourceIndex: number,
  entityId: string,
  elementType: string,
  stats: DeviationStats,
  toleranceMeters: number,
  running: { sum: number; count: number; worstList: GeometryAggregate['top5Worst'] },
): void {
  agg.entityCount += 1;
  const effective = stats.pointCount > 0 ? stats : { ...stats, max: 0 };
  running.sum += Number.isFinite(stats.mean) ? stats.mean * stats.pointCount : 0;
  running.count += stats.pointCount;
  agg.pointCount += stats.pointCount;
  if (effective.max > agg.maxDeviationMeters) {
    agg.maxDeviationMeters = effective.max;
    agg.worst = {
      recipeIndex,
      sourceIndex,
      entityId,
      elementType,
      maxDeviationMeters: effective.max,
      meanDeviationMeters: stats.mean,
      sourcePointCount: stats.pointCount,
    };
  }
  const over = stats.max > toleranceMeters + DISTANCE_EPSILON_METERS;
  if (over) {
    pushSample(
      agg.violations,
      {
        recipeIndex,
        sourceIndex,
        entityId,
        elementType,
        maxDeviationMeters: stats.max,
      },
      100,
    );
  }
  pushSample(
    running.worstList,
    {
      recipeIndex,
      sourceIndex,
      entityId,
      elementType,
      maxDeviationMeters: stats.max,
    },
    5,
  );
  running.worstList.sort((a, b) => b.maxDeviationMeters - a.maxDeviationMeters);
  if (running.worstList.length > 5) running.worstList.length = 5;
}

function finalizeAggregate(
  agg: GeometryAggregate,
  running: { sum: number; count: number; totalPointCount: number },
): void {
  if (running.totalPointCount > 0) {
    agg.meanDeviationMeters = running.sum / running.totalPointCount;
  }
  agg.top5Worst = running.worstList;
}

interface MapValidationReport {
  name: string;
  recipeFile: string;
  recipeFound: boolean;
  sourceFile: string;
  sourceFormat: 'bin' | 'txt';
  sourceRelative: string;
  projection: {
    headerProjString: string | null;
    expectedProjection: string;
    recipeProjection: string;
    matches: boolean;
  };
  meta: {
    schemaVersion: number;
    expectedSchemaVersion: number;
    nameMatches: boolean;
    formatMatches: boolean;
    sourceFileMatches: boolean;
    toleranceMeters: number;
    toleranceMatches: boolean;
    issues: string[];
  };
  counts: {
    decoded: Record<string, number>;
    recipe: Record<string, number>;
    matches: boolean;
    differences: Array<{ entityType: string; decoded: number; recipe: number }>;
  };
  entityCounts: {
    lanes: {
      decoded: number;
      recipe: number;
      kept: number;
      skipped: number;
      skippedDegenerate: boolean;
    };
    roads: { decoded: number; recipe: number };
    polygons: { decoded: number; recipe: number; kept: number; skipped: number };
    lines: {
      decoded: number;
      recipe: number;
      kept: number;
      skipped: number;
      partialMultiCurve: number;
    };
  };
  laneGeometry: GeometryAggregate;
  polygonGeometry: GeometryAggregate;
  lineGeometry: GeometryAggregate & {
    multiCurveLines: {
      count: number;
      extraCurves: number;
      extraCurvePoints: number;
      examples: Array<{
        sourceIndex: number;
        entityId: string;
        elementType: string;
        curves: number;
        extraCurves: number;
        firstCurvePoints: number;
        extraCurvePoints: number;
      }>;
    };
  };
  polygonConventions: {
    parkingSpacesChecked: number;
    otherPolygonsChecked: number;
    closingDuplicatesDropped: number;
    closingDuplicatesByElement: Record<string, number>;
  };
  skipped: {
    lanes: Array<{
      sourceIndex: number;
      entityId: string;
      rawPointCount: number;
      simplifiedPointCount: number;
      reason: string;
      confirmedByReferenceRdp: boolean;
    }>;
    polygons: Array<{
      sourceIndex: number;
      entityId: string;
      elementType: string;
      rawPointCount: number;
      simplifiedPointCount: number;
      minPoints: number;
      reason: string;
      confirmedByReferenceRdp: boolean;
    }>;
    lines: Array<{
      sourceIndex: number;
      entityId: string;
      elementType: string;
      curveCount: number;
      rawPointCount: number;
      simplifiedPointCount: number;
      extraCurvePoints: number;
      reason: string;
      confirmedByReferenceRdp: boolean;
    }>;
    excludedEntityTypes: Array<{ entityType: string; count: number; explanation: string }>;
  };
  partial: {
    linesWithExtraCurves: number;
    extraCurvesSkipped: number;
    extraCurvePointsSkipped: number;
    examples: Array<{
      sourceIndex: number;
      entityId: string;
      elementType: string;
      curves: number;
      extraCurvePoints: number;
    }>;
  };
  alignment: {
    lanePairs: number;
    laneUnmatchedRecipes: Array<{ recipeIndex: number; pointCount: number }>;
    laneUnmatchedRecipeCount: number;
    polygonUnmatchedRecipeCount: number;
    lineUnmatchedRecipeCount: number;
    polygonPairs: number;
    linePairs: number;
    elementMismatches: Array<{
      kind: string;
      recipeIndex: number;
      recipeElement: string;
      sourceElement: string;
      entityId: string;
    }>;
  };
  stats: {
    recipe: MapDrawRecipe['stats'];
    computed: MapDrawRecipe['stats'];
    matches: boolean;
    differences: Array<{ key: string; recipe: number; computed: number }>;
  };
  reduction: {
    lanes: { sourcePoints: number; recipePoints: number; ratio: number; reductionPercent: number };
    polygons: {
      sourcePoints: number;
      recipePoints: number;
      ratio: number;
      reductionPercent: number;
    };
    lines: { sourcePoints: number; recipePoints: number; ratio: number; reductionPercent: number };
    total: { sourcePoints: number; recipePoints: number; ratio: number; reductionPercent: number };
  };
  laneAttributes: {
    checked: number;
    mismatches: Array<{
      recipeIndex: number;
      sourceIndex: number;
      entityId: string;
      field: string;
      expected: unknown;
      actual: unknown;
    }>;
    mismatchCount: number;
  };
  roads: {
    decodedRoads: number;
    recipeRoads: number;
    laneRefCount: number;
    emptySectionCount: number;
    roadsWithAllSectionsEmpty: number;
    outOfRangeRefs: Array<{ roadIndex: number; sectionIndex: number; laneIndex: unknown }>;
    outOfRangeRefCount: number;
    sectionMapMismatches: Array<{
      roadIndex: number;
      entityId: string;
      expectedSections: number[][];
      actualSections: unknown;
    }>;
    sectionMapMismatchCount: number;
    junctionIdMismatches: Array<{
      roadIndex: number;
      entityId: string;
      expected: string | null;
      actual: string | null;
    }>;
    junctionIdMismatchCount: number;
    laneRoadIndexMismatches: Array<{
      laneIndex: number;
      declared: unknown;
      expected: number | null;
      occurrenceRoads: number[];
    }>;
    laneRoadIndexMismatchCount: number;
    invalidLaneRoadIndexCount: number;
    multiRoadLanes: Array<{ laneIndex: number; roadIndices: number[] }>;
    multiRoadLaneCount: number;
    lanesInRoads: number;
    lanesWithoutRoad: number;
  };
  bounds: {
    matches: boolean;
    recipeBounds: [[number, number], [number, number]];
    computedBounds: [[number, number], [number, number]] | null;
    maxAbsDiff: number;
  };
  conventions: string[];
  anomalies: string[];
  failures: string[];
  pass: boolean;
  elapsedMs: number;
}

const CONVENTIONS = [
  'Lanes: centralCurve segments are flattened; points are RDP-simplified at 0.25 m in local metres; lanes with <2 retained points are dropped; widthMeters is snapped to [2.5, 2.75, 3, 3.25, 3.5, 3.75] from the average full source width; speedLimit is preserved when present.',
  'Polygons (junction, pncJunction, parkingSpace, crosswalk, clearArea, area): recipe stores distinct simplified vertices only; a closing duplicate is removed and the app re-closes the ring by element convention; parkingSpace requires >=4 vertices, all others >=3; polygons below the minimum are dropped.',
  'Lines (signal, stopSign, yieldSign, speedBump, barrierGate): geometry source is stopLines when non-empty, otherwise position; only the first curve is retained in the recipe (extra stop lines are partially represented and reported); lines with no curve or a curve collapsing below 2 points are dropped.',
  'Roads: emitted for every decoded road; sections keep only lane indices that survived lane filtering; each lane.roadIndex is the last road referencing it; junctionId is omitted when empty.',
  'Overlap, rsu and other non-geometry entities are not drawn; overlaps are regenerated from lane/sign relationships on export. counts records every decoded entity type for reference.',
];

const EXCLUDED_TYPE_EXPLANATIONS: Record<string, string> = {
  overlap:
    'Topology relationship; not a drawn shape. Overlaps are regenerated from lane/sign geometry on export.',
  rsu: 'Reference-point entity with no drawable geometry.',
  parkingLot:
    'Parking lot grouping entity; extract.ts isPolygonEntity only emits parkingSpace polygons, not parkingLot.',
  speedControl: 'Speed-control region; not included in the recipe polygon element list.',
};

function computeBounds(
  recipe: Pick<MapDrawRecipe, 'lanes' | 'polygons' | 'lines'>,
): [[number, number], [number, number]] | null {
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
  for (const lane of recipe.lanes) for (const p of lane.points) extend(p);
  for (const poly of recipe.polygons) for (const p of poly.points) extend(p);
  for (const line of recipe.lines) for (const p of line.points) extend(p);
  if (!Number.isFinite(minLon)) return null;
  return [
    [minLon, minLat],
    [maxLon, maxLat],
  ];
}

function sortedDeepEqualCounts(a: Record<string, number>, b: Record<string, number>): boolean {
  const sa = sortedCounts(a);
  const sb = sortedCounts(b);
  const ka = Object.keys(sa);
  const kb = Object.keys(sb);
  if (ka.length !== kb.length) return false;
  return ka.every((k, i) => k === kb[i] && sa[k] === sb[k]);
}

async function validateMap(
  name: string,
  sourceDir: string,
  recipeDir: string,
  toleranceMeters: number,
): Promise<MapValidationReport> {
  const started = Date.now();
  const failures: string[] = [];
  const anomalies: string[] = [];

  const binPath = path.join(sourceDir, 'base_map.bin');
  const txtPath = path.join(sourceDir, 'base_map.txt');
  const sourceFile = existsSync(binPath) ? binPath : txtPath;
  const sourceFormat: 'bin' | 'txt' = sourceFile.endsWith('.bin') ? 'bin' : 'txt';
  const sourceRelative = path.relative(process.cwd(), sourceFile).replace(/\\/g, '/');
  const recipeFile = path.join(recipeDir, `${name.replace(/[\\/]+/g, '__')}.json`);
  if (!existsSync(sourceFile))
    throw new Error(`missing base_map.bin/txt for ${name} in ${sourceDir}`);
  if (!existsSync(recipeFile)) throw new Error(`missing recipe for ${name}: ${recipeFile}`);
  const recipe = JSON.parse(readFileSync(recipeFile, 'utf8')) as MapDrawRecipe;

  const decoded = await decodeSourceMap(sourceFile);
  const headerProjString = readHeaderProjString(decoded);
  const samplePoints = await sampleMapPointCoordinates(decoded);
  const expectedProjection = headerProjString
    ? resolveImportProjection(headerProjString, samplePoints).projString
    : suggestProjectionForHeaderlessMap(samplePoints).projString;
  const recipeProjection = sanitizeProjString(recipe.projection);
  const projectionMatches = recipeProjection === sanitizeProjString(expectedProjection);
  if (!projectionMatches) {
    failures.push(
      `projection mismatch: recipe="${recipe.projection}" expected="${expectedProjection}" (header="${headerProjString ?? 'none'}")`,
    );
  }

  const metaIssues: string[] = [];
  if (recipe.schemaVersion !== 1) metaIssues.push(`schemaVersion=${recipe.schemaVersion}`);
  if (recipe.name !== name) metaIssues.push(`name="${recipe.name}" expected "${name}"`);
  if (recipe.format !== sourceFormat)
    metaIssues.push(`format=${recipe.format} expected ${sourceFormat}`);
  const recipeSourcePath = path.resolve(process.cwd(), recipe.sourceFile);
  const sourceFileMatches =
    recipeSourcePath === path.resolve(sourceFile) && recipe.sourceFile === sourceRelative;
  if (!sourceFileMatches) {
    metaIssues.push(`sourceFile="${recipe.sourceFile}" expected "${sourceRelative}"`);
  }
  const recipeTolerance = recipe.toleranceMeters;
  const toleranceMatches = recipeTolerance === toleranceMeters;
  if (!toleranceMatches) {
    metaIssues.push(`toleranceMeters=${recipeTolerance} expected ${toleranceMeters}`);
  }
  for (const issue of metaIssues) failures.push(`meta: ${issue}`);

  checkRecipeGeometryPoints(recipe, failures);

  if (!projectionMatches && recipeProjection.length === 0) {
    throw new Error(`cannot proceed without projection for ${name}`);
  }

  const { map: lonLatMap } = await apolloMapToLonLat(decoded, recipe.projection, { inPlace: true });
  const entities = apolloMapToEntities(lonLatMap as Parameters<typeof apolloMapToEntities>[0]);

  const decodedCounts: Record<string, number> = {};
  for (const entity of entities) {
    decodedCounts[entity.entityType] = (decodedCounts[entity.entityType] ?? 0) + 1;
  }
  const countsMatch = sortedDeepEqualCounts(decodedCounts, recipe.counts);
  const countDifferences: Array<{ entityType: string; decoded: number; recipe: number }> = [];
  for (const type of new Set([...Object.keys(decodedCounts), ...Object.keys(recipe.counts)])) {
    if ((decodedCounts[type] ?? 0) !== (recipe.counts[type] ?? 0)) {
      countDifferences.push({
        entityType: type,
        decoded: decodedCounts[type] ?? 0,
        recipe: recipe.counts[type] ?? 0,
      });
    }
  }
  if (!countsMatch) failures.push(`counts mismatch: ${JSON.stringify(countDifferences)}`);

  const laneEntities = entities.filter((e): e is LaneEntity => e.entityType === 'lane');
  const roadEntities = entities.filter((e): e is RoadEntity => e.entityType === 'road');
  const polygonEntities = entities.filter(isPolygonEntity);
  const lineEntities = entities.filter(isLineEntity);

  // ---------- Lanes ----------
  const laneSources = sourceEntitiesForLanes(laneEntities);
  const laneRecipes: RecipeGeom[] = recipe.lanes.map((lane) => ({ points: lane.points }));
  const laneAlign = alignSequences(laneSources, laneRecipes);
  const lanePairs = new Map<number, number>();
  for (const pair of laneAlign.pairs) lanePairs.set(pair.sourceIndex, pair.recipeIndex);

  const laneAgg = emptyAggregate();
  const laneRun = { sum: 0, count: 0, totalPointCount: 0, worstList: laneAgg.top5Worst };
  const oldToNewLaneIndex = new Map<number, number>();
  for (const pair of laneAlign.pairs) oldToNewLaneIndex.set(pair.sourceIndex, pair.recipeIndex);

  for (const pair of laneAlign.pairs) {
    const source = laneSources[pair.sourceIndex]!;
    const recipeLane = recipe.lanes[pair.recipeIndex]!;
    if (recipeLane.points.length < 2) {
      failures.push(
        `lane recipe[${pair.recipeIndex}] has ${recipeLane.points.length} point(s) (<2)`,
      );
    }
    const stats = pointsToPolylineDeviation(source.rawPoints, recipeLane.points);
    if (stats.pointCount > 0) laneRun.totalPointCount += stats.pointCount;
    addEntityDeviation(
      laneAgg,
      pair.recipeIndex,
      pair.sourceIndex,
      source.entity.id,
      'lane',
      stats,
      toleranceMeters,
      laneRun,
    );
  }
  finalizeAggregate(laneAgg, laneRun);
  for (const v of laneAgg.violations) {
    failures.push(
      `lane #${v.recipeIndex} (${v.entityId}) exceeds tolerance: max=${v.maxDeviationMeters.toFixed(4)} m`,
    );
  }
  for (const r of laneAlign.unmatchedRecipes) {
    failures.push(
      `lane recipe[${r}] does not match any source lane centralCurve (points=${recipe.lanes[r]!.points.length})`,
    );
  }

  // Lane attributes + widths + skip reasons.
  const laneAttrMismatches: Array<{
    recipeIndex: number;
    sourceIndex: number;
    entityId: string;
    field: string;
    expected: unknown;
    actual: unknown;
  }> = [];
  let laneAttrMismatchCount = 0;
  const attrSampleLimit = 50;
  const compareAttr = (
    recipeIndex: number,
    sourceIndex: number,
    entityId: string,
    field: string,
    expected: unknown,
    actual: unknown,
    equally: (a: unknown, b: unknown) => boolean = (a, b) => a === b,
  ) => {
    if (equally(expected, actual)) return;
    laneAttrMismatchCount += 1;
    if (laneAttrMismatches.length < attrSampleLimit) {
      laneAttrMismatches.push({ recipeIndex, sourceIndex, entityId, field, expected, actual });
    }
  };

  const laneSkippedDetails: MapValidationReport['skipped']['lanes'] = [];
  const skippedLaneSet = new Set(laneAlign.skippedSources);
  for (const pair of laneAlign.pairs) {
    const source = laneSources[pair.sourceIndex]!;
    const srcLane = source.entity as LaneEntity;
    const recipeLane = recipe.lanes[pair.recipeIndex]!;
    const id = srcLane.id;
    compareAttr(
      pair.recipeIndex,
      pair.sourceIndex,
      id,
      'direction',
      srcLane.direction,
      recipeLane.direction,
    );
    compareAttr(
      pair.recipeIndex,
      pair.sourceIndex,
      id,
      'laneType',
      srcLane.type,
      recipeLane.laneType,
    );
    compareAttr(pair.recipeIndex, pair.sourceIndex, id, 'turn', srcLane.turn, recipeLane.turn);
    compareAttr(
      pair.recipeIndex,
      pair.sourceIndex,
      id,
      'speedLimit',
      srcLane.speedLimit,
      recipeLane.speedLimit,
    );
    const left = averageSampleWidth(srcLane.leftSamples);
    const right = averageSampleWidth(srcLane.rightSamples);
    const halfWidth =
      left !== null && right !== null ? (left + right) / 2 : (left ?? right ?? 1.75);
    const expectedSourceWidth = Math.round(halfWidth * 2 * 1000) / 1000;
    const expectedWidth = snapLaneWidth(halfWidth);
    compareAttr(
      pair.recipeIndex,
      pair.sourceIndex,
      id,
      'sourceWidthMeters',
      expectedSourceWidth,
      recipeLane.sourceWidthMeters,
      (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-6,
    );
    compareAttr(
      pair.recipeIndex,
      pair.sourceIndex,
      id,
      'widthMeters',
      expectedWidth,
      recipeLane.widthMeters,
    );
    if (laneRecipes[pair.recipeIndex]!.element !== undefined) {
      // lanes have no element field
    }
  }
  if (laneAttrMismatchCount > 0) {
    failures.push(`lane attribute/width mismatches: ${laneAttrMismatchCount}`);
  }
  for (const sourceIndex of laneAlign.skippedSources) {
    const source = laneSources[sourceIndex]!;
    const detail = laneSkipReason(source.entity as LaneEntity, recipeTolerance);
    const confirmed = detail.simplifiedPointCount < 2;
    laneSkippedDetails.push({
      sourceIndex,
      entityId: source.entity.id,
      rawPointCount: detail.rawPointCount,
      simplifiedPointCount: detail.simplifiedPointCount,
      reason: detail.reason,
      confirmedByReferenceRdp: confirmed,
    });
    if (!confirmed) {
      failures.push(
        `lane source[${sourceIndex}] (${source.entity.id}) was skipped but reference RDP would keep it`,
      );
    }
  }
  if (laneEntities.length !== recipe.lanes.length + skippedLaneSet.size) {
    failures.push(
      `lane count mismatch: decoded=${laneEntities.length} recipe=${recipe.lanes.length} skipped=${skippedLaneSet.size}`,
    );
  }

  // ---------- Polygons ----------
  const polygonSources = sourceEntitiesForPolygons(polygonEntities);
  const polygonRecipes: RecipeGeom[] = recipe.polygons.map((polygon) => ({
    points: polygon.points,
    element: polygon.element,
  }));
  const polygonAlign = alignSequences(polygonSources, polygonRecipes);
  const polygonAgg = emptyAggregate();
  const polygonRun = { sum: 0, count: 0, totalPointCount: 0, worstList: polygonAgg.top5Worst };
  const polySkippedDetails: MapValidationReport['skipped']['polygons'] = [];
  const elementMismatches: MapValidationReport['alignment']['elementMismatches'] = [];
  let closingDuplicatesDropped = 0;
  const closingDuplicatesByElement: Record<string, number> = {};
  let parkingSpacesChecked = 0;
  let otherPolygonsChecked = 0;

  for (const pair of polygonAlign.pairs) {
    const source = polygonSources[pair.sourceIndex]!;
    const recipePoly = recipe.polygons[pair.recipeIndex]!;
    const srcEntity = source.entity as PolygonEntity;
    if (recipePoly.element !== srcEntity.entityType) {
      elementMismatches.push({
        kind: 'polygon',
        recipeIndex: pair.recipeIndex,
        recipeElement: recipePoly.element,
        sourceElement: srcEntity.entityType,
        entityId: srcEntity.id,
      });
    }
    const minPoints = srcEntity.entityType === 'parkingSpace' ? 4 : 3;
    if (recipePoly.points.length < minPoints) {
      failures.push(
        `polygon recipe[${pair.recipeIndex}] (${recipePoly.element}) has ${recipePoly.points.length} points (<${minPoints})`,
      );
    }
    const raw = source.rawPoints;
    const hadClosingDuplicate =
      raw.length >= 2 &&
      raw[0]![0] === raw[raw.length - 1]![0] &&
      raw[0]![1] === raw[raw.length - 1]![1];
    if (hadClosingDuplicate) {
      closingDuplicatesDropped += 1;
      closingDuplicatesByElement[srcEntity.entityType] =
        (closingDuplicatesByElement[srcEntity.entityType] ?? 0) + 1;
    }
    if (srcEntity.entityType === 'parkingSpace') parkingSpacesChecked += 1;
    else otherPolygonsChecked += 1;
    const ring = recipePoly.points.length > 0 ? [...recipePoly.points, recipePoly.points[0]!] : [];
    const stats = pointsToPolylineDeviation(raw, ring);
    if (stats.pointCount > 0) polygonRun.totalPointCount += stats.pointCount;
    addEntityDeviation(
      polygonAgg,
      pair.recipeIndex,
      pair.sourceIndex,
      srcEntity.id,
      srcEntity.entityType,
      stats,
      toleranceMeters,
      polygonRun,
    );
  }
  finalizeAggregate(polygonAgg, polygonRun);
  for (const v of polygonAgg.violations) {
    failures.push(
      `polygon #${v.recipeIndex} (${v.entityId}, ${v.elementType}) exceeds tolerance: max=${v.maxDeviationMeters.toFixed(4)} m`,
    );
  }
  for (const r of polygonAlign.unmatchedRecipes) {
    failures.push(
      `polygon recipe[${r}] (${recipe.polygons[r]!.element}) does not match any source polygon vertex sequence`,
    );
  }
  for (const sourceIndex of polygonAlign.skippedSources) {
    const source = polygonSources[sourceIndex]!;
    const detail = polygonSkipReason(source.entity as PolygonEntity, recipeTolerance);
    const confirmed = detail.simplifiedPointCount < detail.minPoints;
    polySkippedDetails.push({
      sourceIndex,
      entityId: source.entity.id,
      elementType: source.entity.entityType,
      rawPointCount: detail.rawPointCount,
      simplifiedPointCount: detail.simplifiedPointCount,
      minPoints: detail.minPoints,
      reason: detail.reason,
      confirmedByReferenceRdp: confirmed,
    });
    if (!confirmed) {
      failures.push(
        `polygon source[${sourceIndex}] (${source.entity.id}) was skipped but reference RDP would keep it`,
      );
    }
  }
  if (polygonEntities.length !== recipe.polygons.length + polygonAlign.skippedSources.length) {
    failures.push(
      `polygon count mismatch: decoded=${polygonEntities.length} recipe=${recipe.polygons.length} skipped=${polygonAlign.skippedSources.length}`,
    );
  }

  // ---------- Lines ----------
  const lineSources = sourceEntitiesForLines(lineEntities);
  const lineRecipes: RecipeGeom[] = recipe.lines.map((line) => ({
    points: line.points,
    element: line.element,
  }));
  const lineAlign = alignSequences(lineSources, lineRecipes);
  const lineAgg = emptyAggregate();
  const lineRun = { sum: 0, count: 0, totalPointCount: 0, worstList: lineAgg.top5Worst };
  const lineSkippedDetails: MapValidationReport['skipped']['lines'] = [];
  const multiCurveExamples: MapValidationReport['partial']['examples'] = [];
  let multiCurveLineCount = 0;
  let extraCurvesSkipped = 0;
  let extraCurvePointsSkipped = 0;

  for (const pair of lineAlign.pairs) {
    const source = lineSources[pair.sourceIndex]!;
    const recipeLine = recipe.lines[pair.recipeIndex]!;
    const srcEntity = source.entity as LineEntity;
    if (recipeLine.element !== srcEntity.entityType) {
      elementMismatches.push({
        kind: 'line',
        recipeIndex: pair.recipeIndex,
        recipeElement: recipeLine.element,
        sourceElement: srcEntity.entityType,
        entityId: srcEntity.id,
      });
    }
    if (recipeLine.points.length < 2) {
      failures.push(
        `line recipe[${pair.recipeIndex}] (${recipeLine.element}) has ${recipeLine.points.length} point(s) (<2)`,
      );
    }
    if (source.curveCount > 1) {
      multiCurveLineCount += 1;
      extraCurvesSkipped += source.curveCount - 1;
      extraCurvePointsSkipped += source.extraCurvePoints;
      multiCurveExamples.push({
        sourceIndex: pair.sourceIndex,
        entityId: srcEntity.id,
        elementType: srcEntity.entityType,
        curves: source.curveCount,
        extraCurvePoints: source.extraCurvePoints,
      });
    }
    const stats = pointsToPolylineDeviation(source.rawPoints, recipeLine.points);
    if (stats.pointCount > 0) lineRun.totalPointCount += stats.pointCount;
    addEntityDeviation(
      lineAgg,
      pair.recipeIndex,
      pair.sourceIndex,
      srcEntity.id,
      srcEntity.entityType,
      stats,
      toleranceMeters,
      lineRun,
    );
  }
  finalizeAggregate(lineAgg, lineRun);
  for (const v of lineAgg.violations) {
    failures.push(
      `line #${v.recipeIndex} (${v.entityId}, ${v.elementType}) exceeds tolerance: max=${v.maxDeviationMeters.toFixed(4)} m`,
    );
  }
  for (const r of lineAlign.unmatchedRecipes) {
    failures.push(
      `line recipe[${r}] (${recipe.lines[r]!.element}) does not match any source first-curve vertex sequence`,
    );
  }
  for (const sourceIndex of lineAlign.skippedSources) {
    const source = lineSources[sourceIndex]!;
    const detail = lineSkipReason(source, recipeTolerance);
    const confirmed = !(source.curveCount === 0 || detail.simplifiedPointCount < 2);
    lineSkippedDetails.push({
      sourceIndex,
      entityId: source.entity.id,
      elementType: source.entity.entityType,
      curveCount: source.curveCount,
      rawPointCount: detail.rawPointCount,
      simplifiedPointCount: detail.simplifiedPointCount,
      extraCurvePoints: source.extraCurvePoints,
      reason: detail.reason,
      confirmedByReferenceRdp: confirmed,
    });
    if (!confirmed) {
      failures.push(
        `line source[${sourceIndex}] (${source.entity.id}) was skipped but reference RDP would keep it`,
      );
    }
  }
  if (lineEntities.length !== recipe.lines.length + lineAlign.skippedSources.length) {
    failures.push(
      `line count mismatch: decoded=${lineEntities.length} recipe=${recipe.lines.length} skipped=${lineAlign.skippedSources.length}`,
    );
  }
  if (elementMismatches.length > 0) {
    failures.push(`element type mismatches: ${elementMismatches.length}`);
  }

  // ---------- Excluded entity types ----------
  const representedTypes: Record<string, true> = {
    lane: true,
    road: true,
    junction: true,
    pncJunction: true,
    parkingSpace: true,
    crosswalk: true,
    clearArea: true,
    area: true,
    signal: true,
    stopSign: true,
    yieldSign: true,
    speedBump: true,
    barrierGate: true,
  };
  const excludedEntityTypes = Object.keys(decodedCounts)
    .filter((type) => !representedTypes[type])
    .sort()
    .map((entityType) => ({
      entityType,
      count: decodedCounts[entityType]!,
      explanation:
        EXCLUDED_TYPE_EXPLANATIONS[entityType] ??
        'No recipe geometry support for this entity type.',
    }));

  // ---------- Stats & reductions ----------
  let sourceLanePoints = 0;
  for (const s of laneSources) sourceLanePoints += s.allRawPoints.length;
  let recipeLanePoints = 0;
  for (const lane of recipe.lanes) recipeLanePoints += lane.points.length;

  let sourcePolygonPoints = 0;
  for (const s of polygonSources) sourcePolygonPoints += s.allRawPoints.length;
  let recipePolygonPoints = 0;
  for (const poly of recipe.polygons) recipePolygonPoints += poly.points.length;

  let sourceLinePoints = 0;
  for (const s of lineSources) if (s.curveCount > 0) sourceLinePoints += s.allRawPoints.length;
  let recipeLinePoints = 0;
  for (const line of recipe.lines) recipeLinePoints += line.points.length;

  const computedStats: MapDrawRecipe['stats'] = {
    sourceLanePoints,
    recipeLanePoints,
    sourcePolygonPoints,
    recipePolygonPoints,
    sourceLinePoints,
    recipeLinePoints,
  };
  const statsDifferences: Array<{ key: string; recipe: number; computed: number }> = [];
  for (const key of Object.keys(computedStats) as Array<keyof MapDrawRecipe['stats']>) {
    if (recipe.stats?.[key] !== computedStats[key]) {
      statsDifferences.push({
        key,
        recipe: recipe.stats?.[key] ?? NaN,
        computed: computedStats[key]!,
      });
    }
  }
  const statsMatches = statsDifferences.length === 0;
  if (!statsMatches) failures.push(`stats mismatch: ${JSON.stringify(statsDifferences)}`);

  const ratioObj = (sourcePoints: number, recipePoints: number) => {
    const ratio = sourcePoints > 0 ? recipePoints / sourcePoints : 1;
    return {
      sourcePoints,
      recipePoints,
      ratio: Math.round(ratio * 10000) / 10000,
      reductionPercent: Math.round((1 - ratio) * 10000) / 100,
    };
  };
  const totalSource = sourceLanePoints + sourcePolygonPoints + sourceLinePoints;
  const totalRecipe = recipeLanePoints + recipePolygonPoints + recipeLinePoints;
  const reduction = {
    lanes: ratioObj(sourceLanePoints, recipeLanePoints),
    polygons: ratioObj(sourcePolygonPoints, recipePolygonPoints),
    lines: ratioObj(sourceLinePoints, recipeLinePoints),
    total: ratioObj(totalSource, totalRecipe),
  };

  // ---------- Roads ----------
  const laneIndexById = new Map<string, number>();
  laneEntities.forEach((lane, index) => laneIndexById.set(lane.id, index));

  const roads = recipe.roads ?? [];
  const outOfRangeRefs: MapValidationReport['roads']['outOfRangeRefs'] = [];
  let laneRefCount = 0;
  let emptySectionCount = 0;
  let roadsWithAllSectionsEmpty = 0;
  const sectionMapMismatches: MapValidationReport['roads']['sectionMapMismatches'] = [];
  let sectionMapMismatchCount = 0;
  const junctionIdMismatches: MapValidationReport['roads']['junctionIdMismatches'] = [];
  let junctionIdMismatchCount = 0;
  const occurrences = new Map<number, number[]>();

  for (let r = 0; r < roads.length; r += 1) {
    const road = roads[r]!;
    const sections: unknown = road.sections;
    if (!Array.isArray(sections)) {
      failures.push(`road[${r}] sections is not an array`);
      continue;
    }
    let roadHasRef = false;
    let roadHasEmptySection = false;
    for (let si = 0; si < sections.length; si += 1) {
      const section: unknown = sections[si];
      if (!Array.isArray(section)) {
        failures.push(`road[${r}].sections[${si}] is not an array`);
        continue;
      }
      if (section.length === 0) {
        emptySectionCount += 1;
        roadHasEmptySection = true;
      }
      for (let li = 0; li < section.length; li += 1) {
        const laneIndex: unknown = section[li];
        laneRefCount += 1;
        roadHasRef = true;
        if (
          typeof laneIndex !== 'number' ||
          !Number.isInteger(laneIndex) ||
          laneIndex < 0 ||
          laneIndex >= recipe.lanes.length
        ) {
          pushSample(outOfRangeRefs, { roadIndex: r, sectionIndex: si, laneIndex });
          failures.push(
            `road[${r}].sections[${si}][${li}] lane index ${String(laneIndex)} is out of range (lanes=${recipe.lanes.length})`,
          );
          continue;
        }
        const list = occurrences.get(laneIndex);
        if (list) {
          if (!list.includes(r)) list.push(r);
        } else {
          occurrences.set(laneIndex, [r]);
        }
      }
    }
    if (!roadHasRef) {
      roadsWithAllSectionsEmpty += 1;
      if (roadHasEmptySection) {
        // Counted above; also annotate if all sections empty.
      }
    }

    // Compare expected sections derived from decoded road lane ids -> recipe indices.
    const srcRoad = roadEntities[r];
    if (srcRoad) {
      const expectedSections: number[][] = srcRoad.sections.map((section) =>
        section.laneIds
          .map((laneId) => laneIndexById.get(laneId))
          .filter(
            (oldIndex): oldIndex is number =>
              oldIndex !== undefined && oldToNewLaneIndex.has(oldIndex),
          )
          .map((oldIndex) => oldToNewLaneIndex.get(oldIndex)!),
      );
      if (JSON.stringify(expectedSections) !== JSON.stringify(sections)) {
        sectionMapMismatchCount += 1;
        pushSample(sectionMapMismatches, {
          roadIndex: r,
          entityId: srcRoad.id,
          expectedSections,
          actualSections: sections,
        });
      }
      const expectedJunctionId = srcRoad.junctionId ? srcRoad.junctionId : null;
      const actualJunctionId = road.junctionId ? road.junctionId : null;
      if (expectedJunctionId !== actualJunctionId) {
        junctionIdMismatchCount += 1;
        pushSample(junctionIdMismatches, {
          roadIndex: r,
          entityId: srcRoad.id,
          expected: expectedJunctionId,
          actual: actualJunctionId,
        });
      }
    } else {
      // Road recipe entry beyond decoded roads is a count mismatch (flagged below).
    }
  }
  if (roadEntities.length !== roads.length) {
    failures.push(`road count mismatch: decoded=${roadEntities.length} recipe=${roads.length}`);
  }
  if (outOfRangeRefs.length > 0) {
    failures.push(
      `road lane reference out of range (${laneRefCount} refs checked): ${outOfRangeRefs.length} sample(s) listed`,
    );
  }
  if (sectionMapMismatchCount > 0) {
    failures.push(`road section lane mapping mismatches: ${sectionMapMismatchCount}`);
  }
  if (junctionIdMismatchCount > 0) {
    failures.push(`road junctionId mismatches: ${junctionIdMismatchCount}`);
  }

  // lane.roadIndex vs road sections (last referencing road wins, matching extract.ts semantics).
  const laneRoadIndexMismatches: MapValidationReport['roads']['laneRoadIndexMismatches'] = [];
  let laneRoadIndexMismatchCount = 0;
  let invalidLaneRoadIndexCount = 0;
  const multiRoadLanes: MapValidationReport['roads']['multiRoadLanes'] = [];
  let multiRoadLaneCount = 0;
  let lanesInRoads = 0;
  for (let i = 0; i < recipe.lanes.length; i += 1) {
    const lane = recipe.lanes[i]!;
    const occ = occurrences.get(i) ?? [];
    const expectedRoadIndex = occ.length > 0 ? occ[occ.length - 1]! : null;
    const declared: unknown = lane.roadIndex;
    if (declared !== null) {
      if (
        typeof declared !== 'number' ||
        !Number.isInteger(declared) ||
        declared < 0 ||
        declared >= roads.length
      ) {
        invalidLaneRoadIndexCount += 1;
        failures.push(
          `lane[${i}].roadIndex=${String(declared)} is invalid (roads=${roads.length})`,
        );
      }
    }
    if (declared !== expectedRoadIndex) {
      laneRoadIndexMismatchCount += 1;
      pushSample(laneRoadIndexMismatches, {
        laneIndex: i,
        declared,
        expected: expectedRoadIndex,
        occurrenceRoads: occ,
      });
    }
    if (declared !== null && declared !== undefined) lanesInRoads += 1;
    if (occ.length > 1) {
      multiRoadLaneCount += 1;
      pushSample(multiRoadLanes, { laneIndex: i, roadIndices: occ });
    }
  }
  if (laneRoadIndexMismatchCount > 0) {
    failures.push(`lane.roadIndex vs road sections mismatches: ${laneRoadIndexMismatchCount}`);
  }
  if (multiRoadLaneCount > 0) {
    anomalies.push(
      `${multiRoadLaneCount} lane(s) are referenced by multiple roads; recipe.roadIndex records only the last road (format limitation)`,
    );
  }
  if (roadsWithAllSectionsEmpty > 0) {
    anomalies.push(`${roadsWithAllSectionsEmpty} road(s) have no lane references after filtering`);
  }

  // ---------- Bounds ----------
  const computedBounds = computeBounds(recipe);
  let boundsMatches = false;
  let maxAbsDiff = 0;
  if (computedBounds) {
    maxAbsDiff = Math.max(
      Math.abs(computedBounds[0][0] - recipe.bounds[0][0]),
      Math.abs(computedBounds[0][1] - recipe.bounds[0][1]),
      Math.abs(computedBounds[1][0] - recipe.bounds[1][0]),
      Math.abs(computedBounds[1][1] - recipe.bounds[1][1]),
    );
    boundsMatches = maxAbsDiff <= 1e-12;
  }
  if (!boundsMatches) {
    failures.push(
      `bounds mismatch: recipe=${JSON.stringify(recipe.bounds)} computed=${JSON.stringify(computedBounds)} maxAbsDiff=${maxAbsDiff}`,
    );
  }

  const entityCounts = {
    lanes: {
      decoded: laneEntities.length,
      recipe: recipe.lanes.length,
      kept: laneAlign.pairs.length,
      skipped: laneAlign.skippedSources.length,
      skippedDegenerate: laneAlign.skippedSources.every(
        (s) =>
          laneSkippedDetails.find((d) => d.sourceIndex === s)?.confirmedByReferenceRdp === true,
      ),
    },
    roads: {
      decoded: roadEntities.length,
      recipe: roads.length,
    },
    polygons: {
      decoded: polygonEntities.length,
      recipe: recipe.polygons.length,
      kept: polygonAlign.pairs.length,
      skipped: polygonAlign.skippedSources.length,
    },
    lines: {
      decoded: lineEntities.length,
      recipe: recipe.lines.length,
      kept: lineAlign.pairs.length,
      skipped: lineAlign.skippedSources.length,
      partialMultiCurve: multiCurveLineCount,
    },
  };

  return {
    name,
    recipeFile: path.relative(process.cwd(), recipeFile).replace(/\\/g, '/'),
    recipeFound: true,
    sourceFile: sourceRelative,
    sourceFormat,
    sourceRelative,
    projection: {
      headerProjString,
      expectedProjection,
      recipeProjection: recipe.projection,
      matches: projectionMatches,
    },
    meta: {
      schemaVersion: recipe.schemaVersion,
      expectedSchemaVersion: 1,
      nameMatches: recipe.name === name,
      formatMatches: recipe.format === sourceFormat,
      sourceFileMatches,
      toleranceMeters: recipeTolerance,
      toleranceMatches,
      issues: metaIssues,
    },
    counts: {
      decoded: sortedCounts(decodedCounts),
      recipe: sortedCounts(recipe.counts),
      matches: countsMatch,
      differences: countDifferences,
    },
    entityCounts,
    laneGeometry: laneAgg,
    polygonGeometry: polygonAgg,
    lineGeometry: {
      ...lineAgg,
      multiCurveLines: {
        count: multiCurveLineCount,
        extraCurves: extraCurvesSkipped,
        extraCurvePoints: extraCurvePointsSkipped,
        examples: multiCurveExamples,
      },
    },
    polygonConventions: {
      parkingSpacesChecked,
      otherPolygonsChecked,
      closingDuplicatesDropped,
      closingDuplicatesByElement,
    },
    skipped: {
      lanes: laneSkippedDetails,
      polygons: polySkippedDetails,
      lines: lineSkippedDetails,
      excludedEntityTypes,
    },
    partial: {
      linesWithExtraCurves: multiCurveLineCount,
      extraCurvesSkipped,
      extraCurvePointsSkipped,
      examples: multiCurveExamples,
    },
    alignment: {
      lanePairs: laneAlign.pairs.length,
      laneUnmatchedRecipes: laneAlign.unmatchedRecipes.map((recipeIndex) => ({
        recipeIndex,
        pointCount: recipe.lanes[recipeIndex]!.points.length,
      })),
      laneUnmatchedRecipeCount: laneAlign.unmatchedRecipes.length,
      polygonUnmatchedRecipeCount: polygonAlign.unmatchedRecipes.length,
      lineUnmatchedRecipeCount: lineAlign.unmatchedRecipes.length,
      polygonPairs: polygonAlign.pairs.length,
      linePairs: lineAlign.pairs.length,
      elementMismatches,
    },
    stats: {
      recipe: recipe.stats,
      computed: computedStats,
      matches: statsMatches,
      differences: statsDifferences,
    },
    reduction,
    laneAttributes: {
      checked: laneAlign.pairs.length,
      mismatches: laneAttrMismatches,
      mismatchCount: laneAttrMismatchCount,
    },
    roads: {
      decodedRoads: roadEntities.length,
      recipeRoads: roads.length,
      laneRefCount,
      emptySectionCount,
      roadsWithAllSectionsEmpty,
      outOfRangeRefs,
      outOfRangeRefCount: outOfRangeRefs.length,
      sectionMapMismatches,
      sectionMapMismatchCount,
      junctionIdMismatches,
      junctionIdMismatchCount,
      laneRoadIndexMismatches,
      laneRoadIndexMismatchCount,
      invalidLaneRoadIndexCount,
      multiRoadLanes,
      multiRoadLaneCount,
      lanesInRoads,
      lanesWithoutRoad: recipe.lanes.length - lanesInRoads,
    },
    bounds: {
      matches: boundsMatches,
      recipeBounds: recipe.bounds,
      computedBounds,
      maxAbsDiff,
    },
    conventions: CONVENTIONS,
    anomalies,
    failures,
    pass: failures.length === 0,
    elapsedMs: Date.now() - started,
  };
}

interface DemoExportLaneReport {
  exportedPointCount: number;
  recipePointCount: number;
  densified: boolean;
  segmentCount: number;
  exportedToRecipe: { maxDeviationMeters: number; meanDeviationMeters: number };
  recipeToExported: { maxDeviationMeters: number; meanDeviationMeters: number };
  maxDeviationMeters: number;
  withinTolerance: boolean;
  violations: Array<{ pointIndex: number; distanceMeters: number }>;
}

interface DemoExportReport {
  fixtureRecipePath: string;
  fixtureMatchesGenerated: boolean | null;
  exportPath: string;
  exportExists: boolean;
  headerProjection: string | null;
  expectedProjection: string;
  projectionMatches: boolean;
  counts: {
    entities: Record<string, number>;
    lanes: number;
    stopSigns: number;
    laneCountOk: boolean;
    stopSignCountOk: boolean;
  };
  toleranceMeters: number;
  lane: DemoExportLaneReport | null;
  stopLine: DemoExportLaneReport | null;
  laneAttributes: {
    matches: Record<string, boolean>;
    exported: Record<string, unknown>;
    recipe: Record<string, unknown>;
    widthMetersFromSamples: number | null;
    informationalFields: string[];
    notes: string[];
  };
  notes: string[];
  pass: boolean;
  failures: string[];
}

function deviationReport(
  pointsA: readonly LngLatTuple[],
  polylineB: readonly LngLatTuple[],
  toleranceMeters: number,
): {
  maxDeviationMeters: number;
  meanDeviationMeters: number;
  violations: Array<{ pointIndex: number; distanceMeters: number }>;
} {
  const stats = pointsToPolylineDeviation(pointsA, polylineB);
  const violations: Array<{ pointIndex: number; distanceMeters: number }> = [];
  for (let i = 0; i < pointsA.length; i += 1) {
    let best = Infinity;
    if (polylineB.length === 1) {
      best = pointToSegmentMeters(pointsA[i]!, polylineB[0]!, polylineB[0]!);
    } else {
      for (let j = 0; j < polylineB.length - 1; j += 1) {
        const d = pointToSegmentMeters(pointsA[i]!, polylineB[j]!, polylineB[j + 1]!);
        if (d < best) best = d;
      }
    }
    if (best > toleranceMeters + DISTANCE_EPSILON_METERS) {
      if (violations.length < 50) violations.push({ pointIndex: i, distanceMeters: best });
    }
  }
  return {
    maxDeviationMeters: stats.max,
    meanDeviationMeters: stats.mean,
    violations,
  };
}

async function validateDemoExport(
  fixtureRecipePath: string,
  exportPath: string,
  generatedRecipeDir: string,
): Promise<DemoExportReport> {
  const failures: string[] = [];
  const notes: string[] = [];
  const fixtureRecipe = JSON.parse(readFileSync(fixtureRecipePath, 'utf8')) as MapDrawRecipe;
  let fixtureMatchesGenerated: boolean | null = null;
  const generatedPath = path.join(generatedRecipeDir, 'demo.json');
  if (existsSync(generatedPath)) {
    try {
      const generated = JSON.parse(readFileSync(generatedPath, 'utf8')) as unknown;
      fixtureMatchesGenerated = JSON.stringify(fixtureRecipe) === JSON.stringify(generated);
    } catch {
      fixtureMatchesGenerated = null;
    }
  }
  const exportExists = existsSync(exportPath);
  if (!exportExists) {
    failures.push(`demo export does not exist: ${exportPath}`);
    return {
      fixtureRecipePath,
      fixtureMatchesGenerated,
      exportPath,
      exportExists,
      headerProjection: null,
      expectedProjection: fixtureRecipe.projection,
      projectionMatches: false,
      counts: { entities: {}, lanes: 0, stopSigns: 0, laneCountOk: false, stopSignCountOk: false },
      toleranceMeters: fixtureRecipe.toleranceMeters,
      lane: null,
      stopLine: null,
      laneAttributes: {
        matches: {},
        exported: {},
        recipe: {},
        widthMetersFromSamples: null,
        informationalFields: [],
        notes: [],
      },
      notes,
      pass: false,
      failures,
    };
  }

  const text = readFileSync(exportPath, 'utf8');
  const decoded = await decodeMapText(text);
  const headerProjection = readHeaderProjString(decoded);
  const expectedProjection = sanitizeProjString(fixtureRecipe.projection);
  const projectionMatches =
    headerProjection !== null && sanitizeProjString(headerProjection) === expectedProjection;
  if (!projectionMatches) {
    failures.push(
      `demo export header projection mismatch: header="${headerProjection}" expected="${expectedProjection}"`,
    );
  }

  const { map: lonLatMap } = await apolloMapToLonLat(decoded, fixtureRecipe.projection, {
    inPlace: true,
  });
  const entities = apolloMapToEntities(lonLatMap as Parameters<typeof apolloMapToEntities>[0]);
  const counts: Record<string, number> = {};
  for (const entity of entities) {
    counts[entity.entityType] = (counts[entity.entityType] ?? 0) + 1;
  }
  const laneEntities = entities.filter((e): e is LaneEntity => e.entityType === 'lane');
  const stopSignEntities = entities.filter((e) => e.entityType === 'stopSign');
  const laneCountOk = laneEntities.length === 1;
  const stopSignCountOk = stopSignEntities.length === 1;
  if (!laneCountOk) failures.push(`demo export lane count=${laneEntities.length} expected 1`);
  if (!stopSignCountOk)
    failures.push(`demo export stopSign count=${stopSignEntities.length} expected 1`);

  const tolerance = fixtureRecipe.toleranceMeters;
  let laneReport: DemoExportLaneReport | null = null;
  let stopLineReport: DemoExportLaneReport | null = null;
  let laneAttributes: DemoExportReport['laneAttributes'] = {
    matches: {},
    exported: {},
    recipe: {},
    widthMetersFromSamples: null,
    informationalFields: [],
    notes: [],
  };

  const recipeLane = fixtureRecipe.lanes[0]!;
  if (laneEntities.length >= 1) {
    const exportedLane = laneEntities[0]!;
    const exportedPoints = curvePoints(exportedLane.centralCurve);
    const recipePoints = recipeLane.points;
    const exportedToRecipe = deviationReport(exportedPoints, recipePoints, tolerance);
    const recipeToExported = deviationReport(recipePoints, exportedPoints, tolerance);
    const maxDeviationMeters = Math.max(
      exportedToRecipe.maxDeviationMeters,
      recipeToExported.maxDeviationMeters,
    );
    const withinTolerance =
      exportedToRecipe.maxDeviationMeters <= tolerance + DISTANCE_EPSILON_METERS &&
      recipeToExported.maxDeviationMeters <= tolerance + DISTANCE_EPSILON_METERS;
    laneReport = {
      exportedPointCount: exportedPoints.length,
      recipePointCount: recipePoints.length,
      densified: exportedPoints.length > recipePoints.length,
      segmentCount: Math.max(0, exportedPoints.length - 1),
      exportedToRecipe: {
        maxDeviationMeters: exportedToRecipe.maxDeviationMeters,
        meanDeviationMeters: exportedToRecipe.meanDeviationMeters,
      },
      recipeToExported: {
        maxDeviationMeters: recipeToExported.maxDeviationMeters,
        meanDeviationMeters: recipeToExported.meanDeviationMeters,
      },
      maxDeviationMeters,
      withinTolerance,
      violations: exportedToRecipe.violations,
    };
    if (!withinTolerance) {
      failures.push(
        `demo export lane deviation exceeds ${tolerance} m: exported->recipe max=${exportedToRecipe.maxDeviationMeters.toFixed(4)} m, recipe->exported max=${recipeToExported.maxDeviationMeters.toFixed(4)} m`,
      );
    }

    const left = averageSampleWidth(exportedLane.leftSamples);
    const right = averageSampleWidth(exportedLane.rightSamples);
    const widthFromSamples =
      left !== null && right !== null ? left + right : (left ?? right ?? 0) * 2;
    const exportedAttrs: Record<string, unknown> = {
      direction: exportedLane.direction,
      laneType: exportedLane.type,
      turn: exportedLane.turn,
      speedLimit: exportedLane.speedLimit,
    };
    const recipeAttrs: Record<string, unknown> = {
      direction: recipeLane.direction,
      laneType: recipeLane.laneType,
      turn: recipeLane.turn,
      speedLimit: recipeLane.speedLimit,
    };
    const matches: Record<string, boolean> = {};
    for (const key of Object.keys(recipeAttrs)) {
      matches[key] = exportedAttrs[key] === recipeAttrs[key];
    }
    matches.widthMeters = Math.abs(widthFromSamples - recipeLane.widthMeters) <= 0.01;
    // Direction/laneType/width are set by the E2E draw helper; turn and
    // speedLimit are left at the UI draw defaults, so they are reported as
    // informational rather than treated as a geometry-retrace failure.
    const informationalFields = ['turn', 'speedLimit'];
    const attrNotes: string[] = [];
    for (const field of informationalFields) {
      if (matches[field]) continue;
      attrNotes.push(
        `${field}: exported=${JSON.stringify(exportedAttrs[field])} recipe=${JSON.stringify(recipeAttrs[field])} (E2E draw helper does not set ${field}; UI draw default is used)`,
      );
    }
    for (const field of Object.keys(matches)) {
      if (informationalFields.includes(field) || matches[field]) continue;
      failures.push(
        `demo export lane ${field} mismatch: exported=${JSON.stringify(exportedAttrs[field])} recipe=${JSON.stringify(recipeAttrs[field])}`,
      );
    }
    for (const note of attrNotes) notes.push(note);
    laneAttributes = {
      matches,
      exported: exportedAttrs,
      recipe: recipeAttrs,
      widthMetersFromSamples: widthFromSamples,
      informationalFields,
      notes: attrNotes,
    };
  }

  const recipeLine =
    fixtureRecipe.lines.find((line) => line.element === 'stopSign') ?? fixtureRecipe.lines[0];
  if (stopSignEntities.length >= 1 && recipeLine) {
    const stopSign = stopSignEntities[0] as { stopLines?: Curve[]; position?: Curve[] };
    const curves = lineCurves(stopSign);
    const exportedLinePoints = curves.length > 0 ? curvePoints(curves[0]!) : [];
    const recipeLinePoints = recipeLine.points;
    const exportedToRecipe = deviationReport(exportedLinePoints, recipeLinePoints, tolerance);
    const recipeToExported = deviationReport(recipeLinePoints, exportedLinePoints, tolerance);
    const maxDeviationMeters = Math.max(
      exportedToRecipe.maxDeviationMeters,
      recipeToExported.maxDeviationMeters,
    );
    const withinTolerance =
      exportedLinePoints.length > 0 &&
      exportedToRecipe.maxDeviationMeters <= tolerance + DISTANCE_EPSILON_METERS &&
      recipeToExported.maxDeviationMeters <= tolerance + DISTANCE_EPSILON_METERS;
    stopLineReport = {
      exportedPointCount: exportedLinePoints.length,
      recipePointCount: recipeLinePoints.length,
      densified: exportedLinePoints.length > recipeLinePoints.length,
      segmentCount: Math.max(0, exportedLinePoints.length - 1),
      exportedToRecipe: {
        maxDeviationMeters: exportedToRecipe.maxDeviationMeters,
        meanDeviationMeters: exportedToRecipe.meanDeviationMeters,
      },
      recipeToExported: {
        maxDeviationMeters: recipeToExported.maxDeviationMeters,
        meanDeviationMeters: recipeToExported.meanDeviationMeters,
      },
      maxDeviationMeters,
      withinTolerance,
      violations: exportedToRecipe.violations,
    };
    if (!withinTolerance) {
      failures.push(
        `demo export stop line deviation exceeds ${tolerance} m: exported->recipe max=${exportedToRecipe.maxDeviationMeters.toFixed(4)} m, recipe->exported max=${recipeToExported.maxDeviationMeters.toFixed(4)} m`,
      );
    }
  }

  if (fixtureMatchesGenerated === false) {
    failures.push('fixture demo.json differs from generated .tmp/draw-recipes/maps/demo.json');
  }

  return {
    fixtureRecipePath,
    fixtureMatchesGenerated,
    exportPath,
    exportExists,
    headerProjection,
    expectedProjection,
    projectionMatches,
    counts: {
      entities: sortedCounts(counts),
      lanes: laneEntities.length,
      stopSigns: stopSignEntities.length,
      laneCountOk,
      stopSignCountOk,
    },
    toleranceMeters: tolerance,
    lane: laneReport,
    stopLine: stopLineReport,
    laneAttributes,
    notes,
    pass: failures.length === 0,
    failures,
  };
}

function parseArgs(argv: readonly string[]) {
  let reportPath = DEFAULT_REPORT;
  let mapDataRoot = DEFAULT_MAP_DATA_ROOT;
  let recipeDir = DEFAULT_RECIPE_DIR;
  let demoFixture = DEFAULT_DEMO_FIXTURE;
  let demoExport = DEFAULT_DEMO_EXPORT;
  let only: Set<string> | null = null;
  let skipDemo = false;
  let skipMaps = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => argv[++i] ?? '';
    if (arg === '--out') reportPath = path.resolve(process.cwd(), next());
    else if (arg === '--map-data') mapDataRoot = path.resolve(process.cwd(), next());
    else if (arg === '--maps') recipeDir = path.resolve(process.cwd(), next());
    else if (arg === '--demo-recipe') demoFixture = path.resolve(process.cwd(), next());
    else if (arg === '--demo-export') demoExport = path.resolve(process.cwd(), next());
    else if (arg === '--only') only = new Set(next().split(',').filter(Boolean));
    else if (arg === '--skip-demo') skipDemo = true;
    else if (arg === '--skip-maps') skipMaps = true;
  }
  return { reportPath, mapDataRoot, recipeDir, demoFixture, demoExport, only, skipDemo, skipMaps };
}

function fmtMeters(value: number): string {
  return `${value.toFixed(4)}m`;
}

function printMapRow(report: MapValidationReport): void {
  const { entityCounts: ec, laneGeometry: lg, polygonGeometry: pg, lineGeometry: ln } = report;
  const multi = ln.multiCurveLines.count;
  const skips: string[] = [];
  if (ec.lanes.skipped > 0) skips.push(`lanes:${ec.lanes.skipped}`);
  if (ec.polygons.skipped > 0) skips.push(`polygons:${ec.polygons.skipped}`);
  if (ec.lines.skipped > 0) skips.push(`lines:${ec.lines.skipped}`);
  if (multi > 0) skips.push(`multiCurveLines:${multi}`);
  const lanePart = `lanes ${ec.lanes.recipe}/${ec.lanes.decoded} max=${fmtMeters(lg.maxDeviationMeters)} mean=${fmtMeters(lg.meanDeviationMeters)}`;
  const polyPart = `poly ${ec.polygons.recipe}/${ec.polygons.decoded} max=${fmtMeters(pg.maxDeviationMeters)} mean=${fmtMeters(pg.meanDeviationMeters)}`;
  const linePart = `line ${ec.lines.recipe}/${ec.lines.decoded} max=${fmtMeters(ln.maxDeviationMeters)} mean=${fmtMeters(ln.meanDeviationMeters)}`;
  const reductionPart = `reduce ${report.reduction.total.reductionPercent.toFixed(1)}% (${report.reduction.total.sourcePoints}->${report.reduction.total.recipePoints})`;
  const skipPart = skips.length > 0 ? `partial/skipped ${skips.join(',')}` : 'no skips';
  console.log(
    `${report.pass ? 'PASS' : 'FAIL'}  ${report.name.padEnd(30)} ${lanePart} | ${polyPart} | ${linePart} | ${reductionPart} | ${skipPart}${report.anomalies.length > 0 ? ` | notes=${report.anomalies.length}` : ''}`,
  );
  if (!report.pass) {
    for (const failure of report.failures) console.log(`      ! ${failure}`);
  }
  for (const anomaly of report.anomalies) console.log(`      ~ ${anomaly}`);
}

function printDemoRow(demo: DemoExportReport): void {
  console.log(
    `${demo.pass ? 'PASS' : 'FAIL'}  demo-export                    projection=${demo.projectionMatches ? 'match' : 'MISMATCH'} lanes=${demo.counts.lanes} stopSigns=${demo.counts.stopSigns}`,
  );
  if (demo.lane) {
    console.log(
      `      lane: exportedPoints=${demo.lane.exportedPointCount} recipePoints=${demo.lane.recipePointCount} exported->recipe max=${fmtMeters(demo.lane.exportedToRecipe.maxDeviationMeters)} mean=${fmtMeters(demo.lane.exportedToRecipe.meanDeviationMeters)} | recipe->exported max=${fmtMeters(demo.lane.recipeToExported.maxDeviationMeters)} | withinTolerance=${demo.lane.withinTolerance}`,
    );
  }
  if (demo.stopLine) {
    console.log(
      `      stopLine: exportedPoints=${demo.stopLine.exportedPointCount} recipePoints=${demo.stopLine.recipePointCount} exported->recipe max=${fmtMeters(demo.stopLine.exportedToRecipe.maxDeviationMeters)} mean=${fmtMeters(demo.stopLine.exportedToRecipe.meanDeviationMeters)} | recipe->exported max=${fmtMeters(demo.stopLine.recipeToExported.maxDeviationMeters)} | withinTolerance=${demo.stopLine.withinTolerance}`,
    );
  }
  for (const note of demo.notes) console.log(`      ~ ${note}`);
  for (const failure of demo.failures) console.log(`      ! ${failure}`);
}

export async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dirs = discoverMapDirs(args.mapDataRoot).filter((d) => !args.only || args.only.has(d.name));
  if (dirs.length === 0) {
    console.error(`No map dirs with base_map.bin/txt under ${args.mapDataRoot}`);
    process.exitCode = 1;
    return;
  }

  const mapReports: MapValidationReport[] = [];
  if (!args.skipMaps) {
    for (const { name, dir } of dirs) {
      const report = await validateMap(name, dir, args.recipeDir, EXPECTED_TOLERANCE_METERS);
      mapReports.push(report);
      printMapRow(report);
    }
  }

  let demoReport: DemoExportReport | null = null;
  if (!args.skipDemo) {
    demoReport = await validateDemoExport(args.demoFixture, args.demoExport, args.recipeDir);
    printDemoRow(demoReport);
  }

  const failures: string[] = [];
  for (const m of mapReports) {
    for (const f of m.failures) failures.push(`${m.name}: ${f}`);
  }
  if (demoReport) for (const f of demoReport.failures) failures.push(`demo-export: ${f}`);
  const allPass = failures.length === 0;

  const report = {
    schemaVersion: 1,
    generator: 'scripts/validate-draw-recipes.mjs',
    toleranceMeters: EXPECTED_TOLERANCE_METERS,
    epsilonMeters: DISTANCE_EPSILON_METERS,
    conventions: CONVENTIONS,
    mapCount: mapReports.length,
    allPass,
    summary: {
      mapsPassed: mapReports.filter((m) => m.pass).length,
      mapsFailed: mapReports.filter((m) => !m.pass).length,
      demoPassed: demoReport ? demoReport.pass : null,
      failures,
      totalSourcePoints: mapReports.reduce((sum, m) => sum + m.reduction.total.sourcePoints, 0),
      totalRecipePoints: mapReports.reduce((sum, m) => sum + m.reduction.total.recipePoints, 0),
      maxLaneDeviationMeters: Math.max(...mapReports.map((m) => m.laneGeometry.maxDeviationMeters)),
      maxPolygonDeviationMeters: Math.max(
        ...mapReports.map((m) => m.polygonGeometry.maxDeviationMeters),
      ),
      maxLineDeviationMeters: Math.max(...mapReports.map((m) => m.lineGeometry.maxDeviationMeters)),
      demoLaneMaxDeviationMeters: demoReport?.lane?.maxDeviationMeters ?? null,
      demoStopLineMaxDeviationMeters: demoReport?.stopLine?.maxDeviationMeters ?? null,
    },
    maps: mapReports,
    demoExport: demoReport,
  };
  mkdirSync(path.dirname(args.reportPath), { recursive: true });
  writeFileSync(args.reportPath, JSON.stringify(report, null, 2));
  console.log(`\nReport: ${path.relative(process.cwd(), args.reportPath).replace(/\\/g, '/')}`);
  console.log(
    `Summary: maps ${report.summary.mapsPassed}/${mapReports.length} passed, demo ${demoReport ? (demoReport.pass ? 'PASS' : 'FAIL') : 'skipped'}, failures=${failures.length}`,
  );
  if (!allPass) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
