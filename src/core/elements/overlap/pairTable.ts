/**
 * Overlap pipeline — 配对规则与 ObjectOverlapInfo 工厂.
 *
 * 数据驱动：把"什么实体配什么实体、用什么几何方式相交、怎么生成
 * ObjectOverlapInfo" 集中收口。新加 Apollo 实体类型 = 加一行表。
 *
 * 全部 overlap 都以 lane 为主体（primary）：proto 里 LaneOverlapInfo 是唯一
 * 携带 start_s/end_s 的 oneof 分支，其它实体类型都是空 message。所以
 * 配对扫描的循环抓手是「per lane × neighbors」，O(L × k_avg) 不是 O(N²)。
 */
import type { GeoPoint } from '@/types/entities';
import type { LaneEntity, ObjectOverlapInfo } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { METERS_PER_DEGREE, OVERLAP_LANE_ENDPOINT_TOL_M } from '@/config/mapConstants';
import { getPolygon, getPolylines, getStopLines } from './geometryAdapters';
import {
  pointInPolygon,
  polylineIntersectsPolygon,
  polylinePolygonCrossings,
  polylinePolylineCrossingPairs,
  polylinePolylineCrossings,
  polylinesIntersect,
  endpointsCoincide,
  type SegmentParam,
} from './intersect';
import {
  getLaneArcTrack,
  laneArcLength,
  projectTrackParam,
  type LaneArcTrack,
} from './computeLaneS';
import { intersectPolygons, largestRing } from './polyClip';
import { laneCorridorPolygon } from './laneCorridor';

/**
 * Corridor-vs-polygon contact tolerance (metres). Official parking spaces are
 * frequently tangent to (or a few centimetres off) the lane corridor; official
 * map data has gaps up to ~0.41 m while remaining a derived overlap.
 */
export const OVERLAP_POLYGON_TOUCH_TOL_M = 0.5;
/**
 * Existing parking overlaps may have been authored with a looser tolerance
 * (apollo_virtual_map lane↔parking spans 3.3–3.5 m of shoulder). Only used to
 * keep an already-existing pair alive, never to derive new pairs.
 */
export const OVERLAP_EXISTING_PARKING_TOL_M = 4;
/** Existing lane↔lane pairs can survive slight corridor-only proximity. */
export const OVERLAP_EXISTING_LANE_CORRIDOR_TOL_M = 5;

/** 几何相交检测的结果（带可选的 lane 上的弧长区间） */
export interface PairGeoHit {
  intersects: boolean;
  /** 在 lane centerline 上的米空间区间（穿越多边形 / 与 stopLine 交点） */
  laneInterval?: { startS: number; endS: number };
  /** lane×lane 时的端点重合标记（合流 / 分流） */
  isMerge?: boolean;
  /**
   * GAP-5: lane corridor 与对手多边形的精确相交区域（lng/lat 闭合环，最大块）.
   * 仅在 PairRule.computeRegion 标记的对子上生成（当前 = crosswalk）.
   * 由 reconcile 主流程消费 → 派生 RegionOverlapInfo + 双向 regionOverlapId.
   */
  regionPolygon?: GeoPoint[];
}

/**
 * 与 lane 配对的次实体类型 → 几何检测策略.
 * geometry 决定走哪个相交分支；emitObjects 输出 ObjectOverlapInfo[].
 *
 * emitObjects 的 opts.regionId（GAP-5 Sprint 2）：当 hit.regionPolygon 存在时
 * reconcile 会基于 overlap 派生 id 算出稳定的 region id 传入；emitter 把它
 * 嵌到 lane.laneOverlapInfo.regionOverlapId（任何对子）和 crosswalk
 * 一侧的 ObjectOverlapInfo.regionOverlapId（仅 crosswalk 对子）。
 */
export interface PairRule {
  secondaryType: MapEntity['entityType'];
  /** 'polygon' | 'stopLines' | 'polylines' | 'lane' */
  geometry: 'polygon' | 'stopLines' | 'polylines' | 'lane';
  /** 是否为该对子计算 lane corridor × secondary.polygon 的精确相交区域 */
  computeRegion?: boolean;
  emitObjects(
    lane: LaneEntity,
    other: MapEntity,
    hit: PairGeoHit,
    opts?: { regionId?: string },
  ): ObjectOverlapInfo[];
}

function laneOverlapInfo(
  lane: LaneEntity,
  hit: PairGeoHit,
  opts?: { regionId?: string },
): ObjectOverlapInfo {
  const interval = hit.laneInterval ?? { startS: 0, endS: laneArcLength(lane) };
  const info: ObjectOverlapInfo = {
    objectType: 'lane',
    objectId: lane.id,
    laneOverlapInfo: {
      startS: interval.startS,
      endS: interval.endS,
      isMerge: hit.isMerge,
    },
  };
  if (opts?.regionId) info.laneOverlapInfo.regionOverlapId = opts.regionId;
  return info;
}

/**
 * 工厂：lane × secondary 的标准 PairRule. emitSecondary 是各类型唯一变量
 * （TS literal 类型必须在调用点写死，所以工厂传 builder 而不是 string 反查）.
 */
function makeRule<T extends MapEntity['entityType']>(
  secondaryType: T,
  geometry: PairRule['geometry'],
  emitSecondary: (other: MapEntity, opts?: { regionId?: string }) => ObjectOverlapInfo,
  computeRegion: boolean = false,
): PairRule {
  return {
    secondaryType,
    geometry,
    computeRegion,
    emitObjects: (lane, other, hit, opts) => [
      laneOverlapInfo(lane, hit, opts),
      emitSecondary(other, opts),
    ],
  };
}

const PAIR_RULES: readonly PairRule[] = [
  makeRule('junction', 'polygon', (o) => ({ objectType: 'junction', objectId: o.id })),
  makeRule(
    'crosswalk',
    'polygon',
    (o, opts) => {
      const cw: ObjectOverlapInfo = { objectType: 'crosswalk', objectId: o.id };
      if (opts?.regionId) cw.regionOverlapId = opts.regionId;
      return cw;
    },
    true,
  ),
  makeRule('clearArea', 'polygon', (o) => ({ objectType: 'clearArea', objectId: o.id })),
  makeRule('parkingSpace', 'polygon', (o) => ({ objectType: 'parkingSpace', objectId: o.id })),
  makeRule('pncJunction', 'polygon', (o) => ({ objectType: 'pncJunction', objectId: o.id })),
  makeRule('area', 'polygon', (o) => ({ objectType: 'area', objectId: o.id })),
  makeRule('signal', 'stopLines', (o) => ({ objectType: 'signal', objectId: o.id })),
  makeRule('stopSign', 'stopLines', (o) => ({ objectType: 'stopSign', objectId: o.id })),
  makeRule('yieldSign', 'stopLines', (o) => ({ objectType: 'yieldSign', objectId: o.id })),
  makeRule('barrierGate', 'stopLines', (o) => ({ objectType: 'barrierGate', objectId: o.id })),
  makeRule('speedBump', 'polylines', (o) => ({ objectType: 'speedBump', objectId: o.id })),
];

const RULE_BY_TYPE = new Map<string, PairRule>(
  PAIR_RULES.map((r) => [r.secondaryType, r] as const),
);

export function findPairRule(secondaryType: string): PairRule | null {
  return RULE_BY_TYPE.get(secondaryType) ?? null;
}

type Interval = { startS: number; endS: number };

function mergeInterval(acc: Interval | undefined, next: Interval): Interval {
  if (!acc) return next;
  return {
    startS: Math.min(acc.startS, next.startS),
    endS: Math.max(acc.endS, next.endS),
  };
}

export interface DetectPairOptions {
  /** Override corridor polygon contact tolerance (metres). Default 0.5 m. */
  polygonTouchToleranceM?: number;
  /**
   * Allow the lane-corridor vs polygon fallback when the centerline misses
   * the polygon. Enabled for parkingSpace (spaces sit beside the lane
   * corridor); other polygon secondary types keep centerline semantics so
   * official crosswalk/junction/area relations are not inflated.
   */
  useCorridorFallback?: boolean;
}

function ringEdgesIntersect(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a.length < 3 || b.length < 3) return false;
  const closedA = [...a, a[0]!];
  const closedB = [...b, b[0]!];
  return polylinesIntersect(closedA, closedB);
}

function pointSegmentDistanceM(p: GeoPoint, a: GeoPoint, b: GeoPoint, cosLat: number): number {
  const px = p.x * cosLat * METERS_PER_DEGREE;
  const py = p.y * METERS_PER_DEGREE;
  const ax = a.x * cosLat * METERS_PER_DEGREE;
  const ay = a.y * METERS_PER_DEGREE;
  const bx = b.x * cosLat * METERS_PER_DEGREE;
  const by = b.y * METERS_PER_DEGREE;
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy;
  const t = len2 <= 1e-12 ? 0 : Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / len2));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

/** Minimum edge-to-edge distance between two rings in metres (0 when touching/crossing). */
export function polygonGapMeters(a: readonly GeoPoint[], b: readonly GeoPoint[]): number {
  if (a.length < 3 || b.length < 3) return Infinity;
  const cosLat = Math.cos(((a[0]!.y + b[0]!.y) / 2) * (Math.PI / 180)) || 1;
  let best = Infinity;
  const scan = (from: readonly GeoPoint[], to: readonly GeoPoint[]) => {
    for (const p of from) {
      for (let i = 0; i < to.length; i++) {
        const d = pointSegmentDistanceM(p, to[i]!, to[(i + 1) % to.length]!, cosLat);
        if (d < best) best = d;
      }
    }
  };
  scan(a, b);
  scan(b, a);
  return best;
}

/** Do two polygons overlap, contain one another, or sit within tolM of each other? */
export function polygonsTouchOrOverlap(
  a: readonly GeoPoint[],
  b: readonly GeoPoint[],
  toleranceM: number,
): boolean {
  if (a.length < 3 || b.length < 3) return false;
  if (a.some((p) => pointInPolygon(p, b))) return true;
  if (b.some((p) => pointInPolygon(p, a))) return true;
  if (ringEdgesIntersect(a, b)) return true;
  if (toleranceM <= 0) return false;
  return polygonGapMeters(a, b) <= toleranceM;
}

/** Project a point onto the lane centerline returning its arc-length s (metres). */
function projectPointToTrackS(track: LaneArcTrack, point: GeoPoint): number {
  const centerline = track.centerline;
  const cosLat = Math.cos((point.y * Math.PI) / 180) || 1;
  let bestDist = Infinity;
  let bestS = 0;
  for (let i = 0; i < centerline.length - 1; i++) {
    const a = centerline[i]!;
    const b = centerline[i + 1]!;
    const px = point.x * cosLat * METERS_PER_DEGREE;
    const py = point.y * METERS_PER_DEGREE;
    const ax = a.x * cosLat * METERS_PER_DEGREE;
    const ay = a.y * METERS_PER_DEGREE;
    const bx = b.x * cosLat * METERS_PER_DEGREE;
    const by = b.y * METERS_PER_DEGREE;
    const vx = bx - ax;
    const vy = by - ay;
    const len2 = vx * vx + vy * vy;
    const t =
      len2 <= 1e-12 ? 0 : Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / len2));
    const d2 = (px - (ax + t * vx)) ** 2 + (py - (ay + t * vy)) ** 2;
    if (d2 < bestDist) {
      bestDist = d2;
      bestS = projectTrackParam(track, i, t);
    }
  }
  return Math.max(0, Math.min(track.totalLength, bestS));
}

function corridorIntervalFromPolygons(
  track: LaneArcTrack,
  corridor: readonly GeoPoint[],
  poly: readonly GeoPoint[],
): { startS: number; endS: number } {
  const probes: GeoPoint[] = [...poly];
  for (const point of corridor) {
    if (pointInPolygon(point, poly)) probes.push(point);
  }
  if (probes.length === 0) return { startS: 0, endS: track.totalLength };
  let startS = Infinity;
  let endS = -Infinity;
  for (const point of probes) {
    const s = projectPointToTrackS(track, point);
    if (s < startS) startS = s;
    if (s > endS) endS = s;
  }
  if (!Number.isFinite(startS) || !Number.isFinite(endS)) {
    return { startS: 0, endS: track.totalLength };
  }
  return { startS, endS };
}

function detectPolygonHit(
  lane: LaneEntity,
  track: LaneArcTrack,
  other: MapEntity,
  opts?: DetectPairOptions,
): PairGeoHit {
  const poly = getPolygon(other);
  if (!poly || poly.length < 3) return { intersects: false };
  const centerline = track.centerline;
  // 只做一次边-边求交：crossings 非空即相交；否则检查起/终点是否落在多边形内。
  const crossings = polylinePolygonCrossings(centerline, poly);
  if (
    crossings.length > 0 ||
    pointInPolygon(centerline[0]!, poly) ||
    pointInPolygon(centerline[centerline.length - 1]!, poly)
  ) {
    return { intersects: true, laneInterval: laneIntervalFromCrossings(track, crossings) };
  }

  if (!opts?.useCorridorFallback) return { intersects: false };
  // Centerline misses the polygon, but an adjacent parking space can still sit
  // inside (or tangent to) the lane corridor.
  const corridor = laneCorridorPolygon(lane);
  if (corridor.length < 3) return { intersects: false };
  const tol = opts?.polygonTouchToleranceM ?? OVERLAP_POLYGON_TOUCH_TOL_M;
  if (!polygonsTouchOrOverlap(corridor, poly, tol)) return { intersects: false };
  return { intersects: true, laneInterval: corridorIntervalFromPolygons(track, corridor, poly) };
}

/**
 * GAP-5 Sprint 2: lane corridor × secondary.polygon → 精确相交区域.
 *
 * 取面积最大的那一块（多块时；对正常 crosswalk × lane 几乎都是单块）。
 * 任一退化输入或求交失败 → 返回 undefined（hit.regionPolygon 不写）。
 */
function computeRegionPolygon(lane: LaneEntity, other: MapEntity): GeoPoint[] | undefined {
  const poly = getPolygon(other);
  if (!poly || poly.length < 3) return undefined;
  const corridor = laneCorridorPolygon(lane);
  if (corridor.length < 3) return undefined;
  const pieces = intersectPolygons(corridor, poly);
  const ring = largestRing(pieces);
  return ring ?? undefined;
}

function detectLineGroupHit(track: LaneArcTrack, groups: GeoPoint[][]): PairGeoHit {
  let hit: Interval | undefined;
  for (const line of groups) {
    const crossings = polylinePolylineCrossings(track.centerline, line);
    if (crossings.length === 0) continue;
    let startS = Infinity;
    let endS = -Infinity;
    for (const crossing of crossings) {
      const s = projectTrackParam(track, crossing.segmentIndex, crossing.t);
      if (s < startS) startS = s;
      if (s > endS) endS = s;
    }
    hit = mergeInterval(hit, { startS, endS });
  }
  return hit ? { intersects: true, laneInterval: hit } : { intersects: false };
}

/** 几何检测分发器（pairTable 的"算"函数；emit 在 reconcile 主流程里走） */
export function detectPair(
  lane: LaneEntity,
  other: MapEntity,
  rule: PairRule,
  opts?: DetectPairOptions,
): PairGeoHit {
  const track = getLaneArcTrack(lane);
  if (!track) return { intersects: false };
  if (rule.geometry === 'polygon') {
    const polygonOpts: DetectPairOptions = {
      ...opts,
      useCorridorFallback: opts?.useCorridorFallback ?? rule.secondaryType === 'parkingSpace',
    };
    const hit = detectPolygonHit(lane, track, other, polygonOpts);
    if (hit.intersects && rule.computeRegion) {
      const region = computeRegionPolygon(lane, other);
      if (region) return { ...hit, regionPolygon: region };
    }
    return hit;
  }
  if (rule.geometry === 'stopLines') return detectLineGroupHit(track, getStopLines(other));
  return detectLineGroupHit(track, getPolylines(other));
}

function laneIntervalFromCrossings(
  track: LaneArcTrack,
  crossings: readonly SegmentParam[],
): { startS: number; endS: number } {
  if (crossings.length === 0) return { startS: 0, endS: track.totalLength };
  const first = crossings[0]!;
  const last = crossings[crossings.length - 1]!;
  const s0 = projectTrackParam(track, first.segmentIndex, first.t);
  const s1 = projectTrackParam(track, last.segmentIndex, last.t);
  return { startS: Math.min(s0, s1), endS: Math.max(s0, s1) };
}

/**
 * lane × lane — 单独走，不走通用 PAIR_RULES.
 *
 * 触发分支（GAP-2 修订，2026-12-25 对齐官方 apollo_virtual_map）：
 *   1. 同一 junction 内：**内部穿越** / 端点合流（end-end）/ 端点分流
 *      （start-start）才计 overlap。
 *   2. junction 外：仅当中心线**严格内部穿越**才计 overlap；端点共享（4 种
 *      组合）都是 pred/succ 或 selfReverse 拓扑，不进 overlap 表。
 *   3. 端点-only 穿越（end-start / start-end）无论是否同 junction 都不计：
 *      官方 avm 524 个 lane×lane overlay 里这类组合为 0，旧规则把它们
 *      算进 `crosses` 导致同 junction 内多出 194 个假 overlap。
 *
 * `sameJunction` 除显式 lane.junctionId 相等外，还接受 context 基于 junction
 * 多边形判定（官方 avm lane.junction_id 全空，但合流/分流点仍在路口内）。
 *
 * cosLat：使用 laneA 起点纬度的局部 cosLat，避免大范围跨纬度地图用全图
 * 均值导致的米空间偏差。
 */
export interface LaneLaneContext {
  /**
   * True when the point lies inside any junction polygon. Used to suppress
   * centerline crossings that occur inside a junction when the lanes are not
   * explicitly bound to the same junction — official xh/borregas maps carry
   * zero lane×lane overlaps despite geometrically crossing internal lanes.
   */
  pointInJunction?: (point: GeoPoint) => boolean;
}

export interface LaneLaneHits {
  hitA: PairGeoHit;
  hitB: PairGeoHit;
}

const LANE_CROSSING_ENDPOINT_EPS = 1e-6;

function detectLaneLanePairHitsInternal(
  laneA: LaneEntity,
  laneB: LaneEntity,
  context?: LaneLaneContext,
): LaneLaneHits {
  const trackA = getLaneArcTrack(laneA);
  const trackB = getLaneArcTrack(laneB);
  if (!trackA || !trackB) {
    return { hitA: { intersects: false }, hitB: { intersects: false } };
  }
  const centerA = trackA.centerline;
  const centerB = trackB.centerline;

  const aStart = centerA[0]!;
  const aEnd = centerA[centerA.length - 1]!;
  const bStart = centerB[0]!;
  const bEnd = centerB[centerB.length - 1]!;
  const localCosLat = Math.cos((aStart.y * Math.PI) / 180) || 1;
  const TOL_M = OVERLAP_LANE_ENDPOINT_TOL_M;
  const mergeAtEnd = endpointsCoincide(aEnd, bEnd, localCosLat, TOL_M);
  const mergeAtStart = endpointsCoincide(aStart, bStart, localCosLat, TOL_M);
  const aEndBStart = endpointsCoincide(aEnd, bStart, localCosLat, TOL_M);
  const aStartBEnd = endpointsCoincide(aStart, bEnd, localCosLat, TOL_M);
  const anyEndpointTouch = mergeAtEnd || mergeAtStart || aEndBStart || aStartBEnd;
  // GAP-7: Apollo `LaneOverlapInfo.is_merge` 语义是「车道汇入冲突区域」。
  // 端点尾部重合 → 真合流；端点头部重合 → 分流（split），不是 merge。
  const isMerge = mergeAtEnd;

  const sameJunction = laneA.junctionId !== null && laneA.junctionId === laneB.junctionId;
  const pairs = polylinePolylineCrossingPairs(centerA, centerB);
  let interiorCross = false;
  let crossingInJunction = false;
  const insideJunction = context?.pointInJunction;
  for (const p of pairs) {
    const aInterior = p.a.t > LANE_CROSSING_ENDPOINT_EPS && p.a.t < 1 - LANE_CROSSING_ENDPOINT_EPS;
    const bInterior = p.b.t > LANE_CROSSING_ENDPOINT_EPS && p.b.t < 1 - LANE_CROSSING_ENDPOINT_EPS;
    if (!aInterior || !bInterior) continue;
    interiorCross = true;
    if (!sameJunction && insideJunction) {
      const segA = centerA[p.a.segmentIndex]!;
      const segA2 = centerA[p.a.segmentIndex + 1]!;
      const point = {
        x: segA.x + p.a.t * (segA2.x - segA.x),
        y: segA.y + p.a.t * (segA2.y - segA.y),
      };
      if (insideJunction(point)) crossingInJunction = true;
    }
    if (crossingInJunction) break;
  }

  const hits = sameJunction
    ? // junction 内：内部穿越 / 端点合流（merge）/ 端点分流（split）都算。
      // 端点-only 的 succ/pred 几何接触不计（官方 avm 中为零）。
      interiorCross || mergeAtEnd || mergeAtStart
    : // junction 外：要求严格内部穿越、不是单纯端点共享，且不落在任何
      // junction 多边形内部（无显式 junction_id 的路口内穿越不派生）。
      interiorCross && !anyEndpointTouch && !crossingInJunction;
  if (!hits) {
    return { hitA: { intersects: false }, hitB: { intersects: false } };
  }

  // a 侧 crossings 已按 a segmentIndex 升序；b 侧按 b segmentIndex 稳定排序，
  // 与旧的「反向再算一次 crossings」顺序一致（first/last 端点语义保持）。
  const crossingsA: SegmentParam[] = new Array<SegmentParam>(pairs.length);
  const crossingsB: SegmentParam[] = new Array<SegmentParam>(pairs.length);
  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i]!;
    crossingsA[i] = pair.a;
    crossingsB[i] = pair.b;
  }
  if (pairs.length > 1) crossingsB.sort((x, y) => x.segmentIndex - y.segmentIndex);

  return {
    hitA: {
      intersects: true,
      laneInterval: laneIntervalFromCrossings(trackA, crossingsA),
      isMerge,
    },
    hitB: {
      intersects: true,
      laneInterval: laneIntervalFromCrossings(trackB, crossingsB),
      isMerge,
    },
  };
}

export function detectLaneLanePairHits(
  laneA: LaneEntity,
  laneB: LaneEntity,
  context?: LaneLaneContext,
): LaneLaneHits {
  return detectLaneLanePairHitsInternal(laneA, laneB, context);
}

export function detectLaneLanePair(
  laneA: LaneEntity,
  laneB: LaneEntity,
  context?: LaneLaneContext,
): PairGeoHit {
  return detectLaneLanePairHitsInternal(laneA, laneB, context).hitA;
}

/**
 * Existing-pair rescue: official lane×lane overlaps occasionally have only
 * corridor contact (near-tangent curved lanes whose centerlines miss each
 * other by millimetres). Used exclusively to re-validate an already-existing
 * pair; never used to derive new lane×lane overlaps.
 */
export function lanesCorridorsTouch(
  laneA: LaneEntity,
  laneB: LaneEntity,
  toleranceM: number,
): boolean {
  const corridorA = laneCorridorPolygon(laneA);
  if (corridorA.length < 3) return false;
  const corridorB = laneCorridorPolygon(laneB);
  if (corridorB.length < 3) return false;
  return polygonsTouchOrOverlap(corridorA, corridorB, toleranceM);
}

export function emitLaneLaneObjects(
  laneA: LaneEntity,
  laneB: LaneEntity,
  hitForA: PairGeoHit,
  hitForB: PairGeoHit,
): ObjectOverlapInfo[] {
  return [laneOverlapInfo(laneA, hitForA), laneOverlapInfo(laneB, hitForB)];
}

// ─── non-lane pair rules (junction×signal / crosswalk×junction / junction×stopSign) ───

/**
 * Official Apollo maps also carry overlaps whose participants are both
 * non-lane entities (apollo_virtual_map: junction×signal 6, crosswalk×junction
 * 14; borregas_ave: junction×signal 15, junction×stopSign 2). Those have no
 * LaneOverlapInfo — just two simple ObjectOverlapInfo entries.
 */
export interface NonLanePairRule {
  /** Emit order for newly-created objects (also used for matching either order). */
  types: readonly [MapEntity['entityType'], MapEntity['entityType']];
}

const NON_LANE_PAIR_RULES: readonly NonLanePairRule[] = [
  { types: ['junction', 'signal'] },
  { types: ['junction', 'crosswalk'] },
  { types: ['junction', 'stopSign'] },
  { types: ['junction', 'yieldSign'] },
  { types: ['junction', 'barrierGate'] },
];

function nonLaneRuleKey(a: string, b: string): string {
  return a <= b ? `${a}|${b}` : `${b}|${a}`;
}

const NON_LANE_RULE_BY_KEY = new Map<string, NonLanePairRule>(
  NON_LANE_PAIR_RULES.map((r) => [nonLaneRuleKey(r.types[0], r.types[1]), r] as const),
);

export function findNonLanePairRule(
  typeA: MapEntity['entityType'],
  typeB: MapEntity['entityType'],
): NonLanePairRule | null {
  return NON_LANE_RULE_BY_KEY.get(nonLaneRuleKey(typeA, typeB)) ?? null;
}

function junctionContainsEntityGeometry(junction: MapEntity, other: MapEntity): boolean {
  const junctionPoly = getPolygon(junction);
  if (!junctionPoly || junctionPoly.length < 3) return false;
  const otherPoly = getPolygon(other);
  if (otherPoly && otherPoly.length >= 3) {
    if (polygonsTouchOrOverlap(junctionPoly, otherPoly, 0)) return true;
  }
  for (const line of getStopLines(other)) {
    if (polylineIntersectsPolygon(line, junctionPoly)) return true;
  }
  return false;
}

export function detectNonLanePair(entityA: MapEntity, entityB: MapEntity): boolean {
  const rule = findNonLanePairRule(entityA.entityType, entityB.entityType);
  if (!rule) return false;
  const junction =
    entityA.entityType === 'junction'
      ? entityA
      : entityB.entityType === 'junction'
        ? entityB
        : null;
  if (!junction) return false;
  const other = junction === entityA ? entityB : entityA;
  if (other.entityType === 'crosswalk') {
    const a = getPolygon(junction);
    const b = getPolygon(other);
    if (!a || !b || a.length < 3 || b.length < 3) return false;
    return polygonsTouchOrOverlap(a, b, 0);
  }
  return junctionContainsEntityGeometry(junction, other);
}

function simpleOverlapObject(entity: MapEntity): ObjectOverlapInfo {
  switch (entity.entityType) {
    case 'junction':
      return { objectType: 'junction', objectId: entity.id };
    case 'signal':
      return { objectType: 'signal', objectId: entity.id };
    case 'crosswalk':
      return { objectType: 'crosswalk', objectId: entity.id };
    case 'stopSign':
      return { objectType: 'stopSign', objectId: entity.id };
    case 'yieldSign':
      return { objectType: 'yieldSign', objectId: entity.id };
    case 'barrierGate':
      return { objectType: 'barrierGate', objectId: entity.id };
    default:
      return { objectType: 'unknown', objectId: entity.id };
  }
}

export function emitNonLaneObjects(entityA: MapEntity, entityB: MapEntity): ObjectOverlapInfo[] {
  const rule = findNonLanePairRule(entityA.entityType, entityB.entityType);
  if (!rule) return [simpleOverlapObject(entityA), simpleOverlapObject(entityB)];
  const first =
    entityA.entityType === rule.types[0]
      ? entityA
      : entityB.entityType === rule.types[0]
        ? entityB
        : entityA;
  const second = first === entityA ? entityB : entityA;
  return [simpleOverlapObject(first), simpleOverlapObject(second)];
}
