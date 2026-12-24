/**
 * 派生字段影响面分类 —— mutation pipeline 的「这次改动到底脏了哪一层」判据.
 *
 * 背景：GUI 属性编辑（speed_limit / turn / direction / boundary_type …）与几何
 * 编辑共用同一条 updateEntity → applyMapMutation 管线。旧实现按 entityType 粗判
 * （topologyAffectingType = lane | junction），任何 lane 改动都会触发
 * topology → overlap → roadBoundary 全链重算，把官方地图的邻居 / overlap /
 * 道路边界重写掉（Curve_Road 改一条 lane 的 speed 会改 9 条 lane 的邻居并新增
 * overlap；ParkingLot 改任一 lane 属性会丢光它的 parking overlap）。
 *
 * 这里按「各派生阶段真正读取的字段」做结构化 diff：
 *   - topology 只依赖 lane.centralCurve（端点 / 几何）、junction.polygon，以及
 *     拓扑引用数组 / junctionId 的改动与 lane / junction 的增删；
 *   - overlap 只依赖 lane 走廊（centralCurve / boundary.curve / width samples）、
 *     lane.junctionId（sameJunction 规则）、以及其它参与者的几何（polygon /
 *     stopLines / position）与增删；
 *   - roadBoundary 只依赖 lane 走廊几何，以及 lane 在 road.sections 的成员关系。
 * 纯属性字段（speed_limit / turn / direction / type / boundaryType / virtual /
 * heading / subsignals / signInfo …）不产生任何影响面。
 *
 * 只比较几何点的 x/y（与 curvePoints / laneCorridorPolygon / detectPair 的实际
 * 读取一致）；curve segment 元数据（s / heading / length / startPosition）不参与
 * 派生，改了也不应触发重算。
 */
import type {
  ApolloPolygon,
  BarrierGateEntity,
  Curve,
  JunctionEntity,
  LaneEntity,
  LaneSampleAssociation,
  RoadEntity,
  SignalEntity,
  SpeedBumpEntity,
  StopSignEntity,
  YieldSignEntity,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { rewriteEntityIdReferences } from './renameEntityId';

/** 一次实体改动对各派生阶段的影响面. */
export interface EntityChangeImpact {
  /** lane / junction 拓扑重算（pred/succ/neighbors/selfReverse/junctionId）. */
  readonly topology: boolean;
  /** overlap 增量重算（含 lane 走廊 / 参与者几何 / sameJunction）. */
  readonly overlap: boolean;
  /** lane 几何（中心线 / 边界曲线 / 宽度采样）变化 → 道路边界派生. */
  readonly laneGeometry: boolean;
  /** road.sections 的 lane 成员关系变化 → 该 road 的道路边界派生. */
  readonly roadMembership: boolean;
}

export const NO_ENTITY_CHANGE_IMPACT: EntityChangeImpact = {
  topology: false,
  overlap: false,
  laneGeometry: false,
  roadMembership: false,
};

const STRUCTURAL_LANE_IMPACT: EntityChangeImpact = {
  topology: true,
  overlap: true,
  laneGeometry: false,
  roadMembership: false,
};

const STRUCTURAL_OVERLAP_IMPACT: EntityChangeImpact = {
  topology: false,
  overlap: true,
  laneGeometry: false,
  roadMembership: false,
};

function mergeImpacts(a: EntityChangeImpact, b: EntityChangeImpact): EntityChangeImpact {
  return {
    topology: a.topology || b.topology,
    overlap: a.overlap || b.overlap,
    laneGeometry: a.laneGeometry || b.laneGeometry,
    roadMembership: a.roadMembership || b.roadMembership,
  };
}

function pointListsEqual(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const pa = a[i]!;
    const pb = b[i]!;
    if (pa === pb) continue;
    if (pa.x !== pb.x || pa.y !== pb.y) return false;
  }
  return true;
}

function curvePointsEqual(a: Curve, b: Curve): boolean {
  if (a === b) return true;
  const segmentsA = a.segments;
  const segmentsB = b.segments;
  if (segmentsA.length !== segmentsB.length) return false;
  for (let i = 0; i < segmentsA.length; i++) {
    const pointsA = segmentsA[i]!.lineSegment.points;
    const pointsB = segmentsB[i]!.lineSegment.points;
    if (!pointListsEqual(pointsA, pointsB)) return false;
  }
  return true;
}

function curveListsEqual(a: readonly Curve[], b: readonly Curve[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!curvePointsEqual(a[i]!, b[i]!)) return false;
  return true;
}

function polygonPointsEqual(a: ApolloPolygon, b: ApolloPolygon): boolean {
  if (a === b) return true;
  return pointListsEqual(a.points, b.points);
}

function samplesEqual(
  a: readonly LaneSampleAssociation[],
  b: readonly LaneSampleAssociation[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const sa = a[i]!;
    const sb = b[i]!;
    if (sa === sb) continue;
    if (sa.s !== sb.s || sa.width !== sb.width) return false;
  }
  return true;
}

function stringArraysEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function roadSectionsEqual(a: RoadEntity, b: RoadEntity): boolean {
  if (a.sections === b.sections) return true;
  const sectionsA = a.sections;
  const sectionsB = b.sections;
  if (sectionsA.length !== sectionsB.length) return false;
  for (let i = 0; i < sectionsA.length; i++) {
    const sa = sectionsA[i]!;
    const sb = sectionsB[i]!;
    if (sa === sb) continue;
    if (sa.id !== sb.id || !stringArraysEqual(sa.laneIds, sb.laneIds)) return false;
  }
  return true;
}

type ChangeHandler = (previous: MapEntity, next: MapEntity) => EntityChangeImpact;

const laneChange: ChangeHandler = (previous, next) => {
  const prev = previous as LaneEntity;
  const cur = next as LaneEntity;
  const centerlineChanged = !curvePointsEqual(prev.centralCurve, cur.centralCurve);
  const boundaryChanged =
    !curvePointsEqual(prev.leftBoundary.curve, cur.leftBoundary.curve) ||
    !curvePointsEqual(prev.rightBoundary.curve, cur.rightBoundary.curve);
  const widthChanged =
    !samplesEqual(prev.leftSamples, cur.leftSamples) ||
    !samplesEqual(prev.rightSamples, cur.rightSamples);
  const laneGeometry = centerlineChanged || boundaryChanged || widthChanged;
  const junctionChanged = (prev.junctionId ?? null) !== (cur.junctionId ?? null);

  return {
    // Topology arrays (pred/succ/neighbors/selfReverse) and junctionId are
    // authored data now: editing them in the Inspector must not trigger a
    // reconcile that re-derives them away. Only centerline geometry (plus
    // structural add/remove) drives topology recomputation.
    topology: centerlineChanged,
    // pred/succ/neighbors 不参与 overlap 判对；只有 junctionId 决定 sameJunction.
    overlap: laneGeometry || junctionChanged,
    laneGeometry,
    roadMembership: false,
  };
};

const junctionChange: ChangeHandler = (previous, next) => {
  const polygonChanged = !polygonPointsEqual(
    (previous as JunctionEntity).polygon,
    (next as JunctionEntity).polygon,
  );
  return {
    topology: polygonChanged,
    overlap: polygonChanged,
    laneGeometry: false,
    roadMembership: false,
  };
};

const roadChange: ChangeHandler = (previous, next) => {
  const membershipChanged = !roadSectionsEqual(previous as RoadEntity, next as RoadEntity);
  return {
    topology: false,
    overlap: false,
    laneGeometry: false,
    roadMembership: membershipChanged,
  };
};

/** Apollo entity variants carrying a top-level `polygon` geometry. */
type PolygonOwnedEntity = Extract<MapEntity, { polygon: ApolloPolygon }>;

const polygonChange: ChangeHandler = (previous, next) => {
  const prev = previous as PolygonOwnedEntity;
  const cur = next as PolygonOwnedEntity;
  const changed = !polygonPointsEqual(prev.polygon, cur.polygon);
  return { ...NO_ENTITY_CHANGE_IMPACT, overlap: changed };
};

const signalChange: ChangeHandler = (previous, next) => {
  const prev = previous as SignalEntity;
  const cur = next as SignalEntity;
  const changed =
    !polygonPointsEqual(prev.boundary, cur.boundary) ||
    !curveListsEqual(prev.stopLines, cur.stopLines);
  return { ...NO_ENTITY_CHANGE_IMPACT, overlap: changed };
};

const stopLineChange: ChangeHandler = (previous, next) => {
  const prev = previous as StopSignEntity | YieldSignEntity;
  const cur = next as StopSignEntity | YieldSignEntity;
  const changed = !curveListsEqual(prev.stopLines, cur.stopLines);
  return { ...NO_ENTITY_CHANGE_IMPACT, overlap: changed };
};

const barrierGateChange: ChangeHandler = (previous, next) => {
  const prev = previous as BarrierGateEntity;
  const cur = next as BarrierGateEntity;
  const changed =
    !polygonPointsEqual(prev.polygon, cur.polygon) ||
    !curveListsEqual(prev.stopLines, cur.stopLines);
  return { ...NO_ENTITY_CHANGE_IMPACT, overlap: changed };
};

const speedBumpChange: ChangeHandler = (previous, next) => {
  const prev = previous as SpeedBumpEntity;
  const cur = next as SpeedBumpEntity;
  const changed = !curveListsEqual(prev.position, cur.position);
  return { ...NO_ENTITY_CHANGE_IMPACT, overlap: changed };
};

/** 新增 / 删除该类型实体时的固定影响面（未列出的类型不参与任何派生）. */
const STRUCTURAL_CHANGE_BY_TYPE: Partial<Record<MapEntity['entityType'], EntityChangeImpact>> = {
  lane: STRUCTURAL_LANE_IMPACT,
  junction: STRUCTURAL_LANE_IMPACT,
  crosswalk: STRUCTURAL_OVERLAP_IMPACT,
  clearArea: STRUCTURAL_OVERLAP_IMPACT,
  parkingSpace: STRUCTURAL_OVERLAP_IMPACT,
  pncJunction: STRUCTURAL_OVERLAP_IMPACT,
  area: STRUCTURAL_OVERLAP_IMPACT,
  signal: STRUCTURAL_OVERLAP_IMPACT,
  stopSign: STRUCTURAL_OVERLAP_IMPACT,
  yieldSign: STRUCTURAL_OVERLAP_IMPACT,
  barrierGate: STRUCTURAL_OVERLAP_IMPACT,
  speedBump: STRUCTURAL_OVERLAP_IMPACT,
};

/** 同类型 upsert 的字段级比较器；未列出的类型（overlap / rsu / 绘图实体 …）恒无影响. */
const CHANGE_HANDLER_BY_TYPE: Partial<Record<MapEntity['entityType'], ChangeHandler>> = {
  lane: laneChange,
  junction: junctionChange,
  road: roadChange,
  crosswalk: polygonChange,
  clearArea: polygonChange,
  parkingSpace: polygonChange,
  pncJunction: polygonChange,
  area: polygonChange,
  signal: signalChange,
  stopSign: stopLineChange,
  yieldSign: stopLineChange,
  barrierGate: barrierGateChange,
  speedBump: speedBumpChange,
};

/**
 * 计算一次 upsert/removal 对派生阶段的真实影响面.
 *
 * `previous === next` 快速路径返回无影响；entityType 改变按 remove + add 合并。
 */
export function classifyEntityChange(
  previous: MapEntity | undefined,
  next: MapEntity | undefined,
): EntityChangeImpact {
  if (previous === next) return NO_ENTITY_CHANGE_IMPACT;
  if (previous && next && previous.entityType !== next.entityType) {
    return mergeImpacts(
      classifyEntityChange(previous, undefined),
      classifyEntityChange(undefined, next),
    );
  }
  const added = previous === undefined;
  const removed = next === undefined;
  const type = (next ?? previous)?.entityType;
  if (!type) return NO_ENTITY_CHANGE_IMPACT;
  if (added || removed) return STRUCTURAL_CHANGE_BY_TYPE[type] ?? NO_ENTITY_CHANGE_IMPACT;
  let prev = previous!;
  const cur = next!;
  // Identity-only rename: rewrite the old entity's id + references to the new
  // id before comparing, so a rename never looks like a topology/geometry edit.
  if (prev.id !== cur.id) {
    prev = rewriteEntityIdReferences(prev, {
      entityIds: new Map([[prev.id, cur.id]]),
    });
  }
  const handler = CHANGE_HANDLER_BY_TYPE[type];
  return handler ? handler(prev, cur) : NO_ENTITY_CHANGE_IMPACT;
}
