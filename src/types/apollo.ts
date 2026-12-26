/**
 * Apollo HD Map TypeScript Type Definitions
 *
 * Generated from Apollo proto definitions at:
 *   modules/common_msgs/map_msgs/*.proto
 *   modules/common_msgs/basic_msgs/geometry.proto
 *
 * Proto source files are copied to: src/proto/
 */

import type { GeoPoint, BezierAnchorData } from './geometry';

// ─── Apollo map import/export wire types ─────────────────────────────
//
// Shared by the IO worker protocol, the main-thread bridge and the UI stores.
// These live here (instead of the store) so the worker/protocol layer never
// depends on a UI store module.

export interface ApolloMapImportInfo {
  /** imported = Apollo map file, opendrive = .xodr conversion, created = drawn map. */
  source?: 'imported' | 'created' | 'opendrive';
  /** Source filename, used as the suggested name for re-export. */
  filename: string;
  /** Per-entity counts surfaced for the status bar / toast. */
  counts: Record<string, number>;
  /** PROJ.4 string actually used to project ENU → lon/lat. */
  projString: string;
  /** Imported-at timestamp (ms epoch). */
  importedAt: number;
}

/** WGS84 bounds as `[[minLon, minLat], [maxLon, maxLat]]`. */
export type ApolloMapBounds = [[number, number], [number, number]];

/** Shallow-cloned Apollo `Map.header` metadata surfaced to the UI. */
export type ApolloMapHeader = Record<string, unknown>;

// Re-export for Apollo context
export type PointENU = GeoPoint;

/** 编辑器扩展字段：保存原始绘制工具参数，使曲线元素可恢复原始控制柄。 */
export type SourceDrawInfo = SourceBezierInfo | SourceArcInfo | SourceCatmullRomInfo;

export interface SourceBezierInfo {
  drawTool: 'drawBezier';
  anchors: BezierAnchorData[];
  arcPoints?: never;
  points?: never;
}

export interface SourceArcInfo {
  drawTool: 'drawArc';
  arcPoints: [GeoPoint, GeoPoint, GeoPoint];
  anchors?: never;
  points?: never;
}

export interface SourceCatmullRomInfo {
  drawTool: 'drawCatmullRom';
  points: GeoPoint[];
  anchors?: never;
  arcPoints?: never;
}

/** 编辑器扩展：保存矩形绘制参数以支持旋转编辑 */
export interface SourceRectInfo {
  p1: GeoPoint;
  p2: GeoPoint;
  rotation: number;
}

// ─── map_geometry.proto ──────────────────────────────────────────────

/** Polygon, not necessarily convex */
export interface ApolloPolygon {
  points: PointENU[];
}

/** Straight line segment */
export interface LineSegment {
  points: PointENU[];
}

/** Generalization of a line segment (oneof curve_type) */
export interface CurveSegment {
  lineSegment: LineSegment;
  /**
   * start position (s-coordinate). Optional in proto2 — real Apollo maps
   * omit it on `stop_line`, `road.section.boundary`, and many `lane.*`
   * curves. Bridge must not synthesise `0` when the source had no value,
   * otherwise re-encode produces spurious wire bytes.
   */
  s?: number;
  /**
   * Optional in proto2; many real Apollo maps omit it on `stop_line` and
   * `road.section.boundary` segments. Bridge must not emit `{0,0}` when
   * the source had no value — that turns wire bytes into spurious data.
   */
  startPosition?: PointENU;
  /** start orientation (radians) — optional in proto2; preserve absence */
  heading?: number;
  /** segment length (meters) — optional in proto2; preserve absence */
  length?: number;
}

/** An object similar to a line but that need not be straight */
export interface Curve {
  segments: CurveSegment[];
}

// ─── map_lane.proto ──────────────────────────────────────────────────

export type BoundaryLineType =
  | 'UNKNOWN'
  | 'DOTTED_YELLOW'
  | 'DOTTED_WHITE'
  | 'SOLID_YELLOW'
  | 'SOLID_WHITE'
  | 'DOUBLE_YELLOW'
  | 'CURB';

export interface LaneBoundaryTypeEntry {
  /** Optional offset relative to the starting point of boundary. */
  s?: number;
  types: BoundaryLineType[];
}

export interface LaneBoundary {
  curve: Curve;
  /** Optional in proto2; bridge must not synthesise `0` on absent source. */
  length?: number;
  /** indicate whether the lane boundary exists in real world */
  virtual?: boolean;
  /** in ascending order of s */
  boundaryType: LaneBoundaryTypeEntry[];
}

/** Association between central point to closest boundary */
export interface LaneSampleAssociation {
  s: number;
  width: number;
}

export type LaneType =
  'NONE' | 'CITY_DRIVING' | 'BIKING' | 'SIDEWALK' | 'PARKING' | 'SHOULDER' | 'SHARED';

export type LaneTurn = 'NO_TURN' | 'LEFT_TURN' | 'RIGHT_TURN' | 'U_TURN';

export type LaneDirection = 'FORWARD' | 'BACKWARD' | 'BIDIRECTION';

export interface LaneEntity {
  id: string;
  entityType: 'lane';

  // geometry
  centralCurve: Curve;
  leftBoundary: LaneBoundary;
  rightBoundary: LaneBoundary;
  /** Optional in proto2; absent on import means absent on export. */
  length?: number;

  // attributes
  type: LaneType;
  turn: LaneTurn;
  direction: LaneDirection;
  /** speed limit in m/s — optional in proto2; preserve absence */
  speedLimit?: number;

  // topology (flat ID references)
  predecessorIds: string[];
  successorIds: string[];
  leftNeighborForwardIds: string[];
  rightNeighborForwardIds: string[];
  leftNeighborReverseIds: string[];
  rightNeighborReverseIds: string[];
  selfReverseLaneIds: string[];
  junctionId: string | null;
  overlapIds: string[];

  // width samples
  leftSamples: LaneSampleAssociation[];
  rightSamples: LaneSampleAssociation[];
  leftRoadSamples: LaneSampleAssociation[];
  rightRoadSamples: LaneSampleAssociation[];

  /** 编辑器扩展：保存原始绘制信息以支持曲线编辑 */
  _source?: SourceDrawInfo;
  /**
   * Field paths the user has manually overridden — derive rules whose
   * `owns` overlap this list will skip on geometry edits, so manual
   * inspector values are not clobbered by auto-recomputation. Treat
   * as immutable at the application level (the engine clones rather
   * than mutating); the array is typed as mutable only because immer
   * draft types reject `readonly`.
   */
  _userOverrides?: string[];
}

// ─── map_junction.proto ──────────────────────────────────────────────

export type JunctionType =
  'UNKNOWN' | 'IN_ROAD' | 'CROSS_ROAD' | 'FORK_ROAD' | 'MAIN_SIDE' | 'DEAD_END';

export interface JunctionEntity {
  id: string;
  entityType: 'junction';
  polygon: ApolloPolygon;
  /** Optional in proto2; absent on import means absent on export. */
  type?: JunctionType;
  overlapIds: string[];
  _sourceRect?: SourceRectInfo;
}

// ─── map_parking_space.proto ─────────────────────────────────────────

export interface ParkingSpaceEntity {
  id: string;
  entityType: 'parkingSpace';
  polygon: ApolloPolygon;
  heading: number;
  overlapIds: string[];
  _sourceRect?: SourceRectInfo;
  /** see LaneEntity._userOverrides */
  _userOverrides?: string[];
}

export interface ParkingLotEntity {
  id: string;
  entityType: 'parkingLot';
  polygon: ApolloPolygon;
  overlapIds: string[];
}

// ─── map_signal.proto ────────────────────────────────────────────────

export type SubsignalType =
  | 'UNKNOWN_SUBSIGNAL'
  | 'CIRCLE'
  | 'ARROW_LEFT'
  | 'ARROW_FORWARD'
  | 'ARROW_RIGHT'
  | 'ARROW_LEFT_AND_FORWARD'
  | 'ARROW_RIGHT_AND_FORWARD'
  | 'ARROW_U_TURN';

export interface Subsignal {
  id: string;
  type: SubsignalType;
  /**
   * Optional in proto2 — Apollo's own comment is "now no data support".
   * Real maps almost never write it; bridge must not synthesise `{0,0}`
   * when the source had no value.
   */
  location?: PointENU;
}

export type SignInfoType = 'None' | 'NO_RIGHT_TURN_ON_RED';

export interface SignInfo {
  type: SignInfoType;
}

export type SignalType =
  | 'UNKNOWN_SIGNAL'
  | 'MIX_2_HORIZONTAL'
  | 'MIX_2_VERTICAL'
  | 'MIX_3_HORIZONTAL'
  | 'MIX_3_VERTICAL'
  | 'SINGLE';

export interface SignalEntity {
  id: string;
  entityType: 'signal';
  boundary: ApolloPolygon;
  subsignals: Subsignal[];
  type: SignalType;
  overlapIds: string[];
  stopLines: Curve[];
  signInfo: SignInfo[];
  _source?: SourceDrawInfo;
}

// ─── map_crosswalk.proto ─────────────────────────────────────────────

export interface CrosswalkEntity {
  id: string;
  entityType: 'crosswalk';
  polygon: ApolloPolygon;
  overlapIds: string[];
  _sourceRect?: SourceRectInfo;
}

// ─── map_stop_sign.proto ─────────────────────────────────────────────

export type StopSignType =
  'UNKNOWN_STOP_SIGN' | 'ONE_WAY' | 'TWO_WAY' | 'THREE_WAY' | 'FOUR_WAY' | 'ALL_WAY';

export interface StopSignEntity {
  id: string;
  entityType: 'stopSign';
  stopLines: Curve[];
  /** Optional in proto2; absent on import means absent on export. */
  type?: StopSignType;
  overlapIds: string[];
  _source?: SourceDrawInfo;
}

// ─── map_speed_bump.proto ────────────────────────────────────────────

export interface SpeedBumpEntity {
  id: string;
  entityType: 'speedBump';
  position: Curve[];
  overlapIds: string[];
  _source?: SourceDrawInfo;
}

// ─── map_yield_sign.proto ────────────────────────────────────────────

export interface YieldSignEntity {
  id: string;
  entityType: 'yieldSign';
  stopLines: Curve[];
  overlapIds: string[];
  _source?: SourceDrawInfo;
}

// ─── map_clear_area.proto ────────────────────────────────────────────

export interface ClearAreaEntity {
  id: string;
  entityType: 'clearArea';
  polygon: ApolloPolygon;
  overlapIds: string[];
  _sourceRect?: SourceRectInfo;
}

// ─── map_road.proto ──────────────────────────────────────────────────

export interface BoundaryEdge {
  curve: Curve;
  type: 'UNKNOWN' | 'NORMAL' | 'LEFT_BOUNDARY' | 'RIGHT_BOUNDARY';
}

export interface BoundaryPolygon {
  edges: BoundaryEdge[];
}

export interface RoadBoundary {
  outerPolygon: BoundaryPolygon;
  holes: BoundaryPolygon[];
}

export interface RoadSection {
  id: string;
  laneIds: string[];
  boundary?: RoadBoundary;
}

export type RoadType = 'UNKNOWN_ROAD' | 'HIGHWAY' | 'CITY_ROAD' | 'PARK';

export interface RoadEntity {
  id: string;
  entityType: 'road';
  sections: RoadSection[];
  junctionId: string | null;
  /** Optional in proto2; absent on import means absent on export. */
  type?: RoadType;
  /**
   * Original Apollo id when the source map reuses an id across entity types
   * (e.g. sunnyvale_loop has both a road and a clear_area named "1"). The
   * editor keys entities by id, so the road gets an internal id while this
   * field preserves the wire id for export.
   */
  _apolloId?: string;
}

// ─── map_overlap.proto ───────────────────────────────────────────────

interface LaneOverlapInfo {
  /** Optional in proto2; preserve absence to avoid spurious `0` on wire. */
  startS?: number;
  /** Optional in proto2; preserve absence to avoid spurious `0` on wire. */
  endS?: number;
  isMerge?: boolean;
  regionOverlapId?: string;
}

export interface RegionOverlapInfo {
  id: string;
  polygons: ApolloPolygon[];
}

export type ObjectOverlapInfo =
  | { objectType: 'lane'; objectId: string; laneOverlapInfo: LaneOverlapInfo }
  | { objectType: 'signal'; objectId: string }
  | { objectType: 'stopSign'; objectId: string }
  | { objectType: 'crosswalk'; objectId: string; regionOverlapId?: string }
  | { objectType: 'junction'; objectId: string }
  | { objectType: 'yieldSign'; objectId: string }
  | { objectType: 'clearArea'; objectId: string }
  | { objectType: 'speedBump'; objectId: string }
  | { objectType: 'parkingSpace'; objectId: string }
  | { objectType: 'pncJunction'; objectId: string }
  | { objectType: 'rsu'; objectId: string }
  | { objectType: 'area'; objectId: string }
  | { objectType: 'barrierGate'; objectId: string }
  /**
   * Pass-through for source-data overlap entries whose `overlap_info`
   * oneof is unset (legal proto2 — Apollo maps in the wild omit it for
   * lane↔crosswalk pairs). Without this variant the bridge dropped them
   * entirely, losing data on round-trip.
   */
  | { objectType: 'unknown'; objectId: string };

export interface OverlapEntity {
  id: string;
  entityType: 'overlap';
  objects: ObjectOverlapInfo[];
  regionOverlaps: RegionOverlapInfo[];
  /**
   * Inspector-pinned semantic overrides; reconcile must not clobber these
   * paths when re-deriving from geometry. Path conventions:
   *   - `objects.<i>.laneOverlapInfo.isMerge` — user-fixed merge flag
   *   - `regionOverlaps`                       — user-curated region polygons
   * Same shape & semantics as LaneEntity._userOverrides.
   */
  _userOverrides?: string[];
}

// ─── map_pnc_junction.proto ──────────────────────────────────────────

export type PassageType = 'UNKNOWN_PASSAGE' | 'ENTRANCE' | 'EXIT';

export interface Passage {
  id: string;
  signalIds: string[];
  yieldIds: string[];
  stopSignIds: string[];
  laneIds: string[];
  type: PassageType;
}

export interface PassageGroup {
  id: string;
  passages: Passage[];
}

export interface PNCJunctionEntity {
  id: string;
  entityType: 'pncJunction';
  polygon: ApolloPolygon;
  overlapIds: string[];
  passageGroups: PassageGroup[];
  _sourceRect?: SourceRectInfo;
}

// ─── map_barrier_gate.proto ──────────────────────────────────────────

export type BarrierGateType = 'ROD' | 'FENCE' | 'ADVERTISING' | 'TELESCOPIC' | 'OTHER';

export interface BarrierGateEntity {
  id: string;
  entityType: 'barrierGate';
  type: BarrierGateType;
  polygon: ApolloPolygon;
  stopLines: Curve[];
  overlapIds: string[];
  _source?: SourceDrawInfo;
}

// ─── map_rsu.proto ───────────────────────────────────────────────────

export interface RSUEntity {
  id: string;
  entityType: 'rsu';
  junctionId: string | null;
  overlapIds: string[];
}

// ─── map_area.proto ──────────────────────────────────────────────────

export type AreaType = 'Driveable' | 'UnDriveable' | 'Custom1' | 'Custom2' | 'Custom3';

export interface AreaEntity {
  id: string;
  entityType: 'area';
  type: AreaType;
  polygon: ApolloPolygon;
  overlapIds: string[];
  name?: string;
  _sourceRect?: SourceRectInfo;
}

// ─── map_speed_control.proto ─────────────────────────────────────────

export interface SpeedControlEntity {
  id: string;
  entityType: 'speedControl';
  name: string;
  polygon: ApolloPolygon;
  /** speed limit in m/s */
  speedLimit: number;
}

// ─── Apollo entity union & map ───────────────────────────────────────

/** All Apollo HD Map entity types */
export type ApolloEntity =
  | LaneEntity
  | JunctionEntity
  | ParkingSpaceEntity
  | ParkingLotEntity
  | SignalEntity
  | CrosswalkEntity
  | StopSignEntity
  | SpeedBumpEntity
  | YieldSignEntity
  | ClearAreaEntity
  | RoadEntity
  | OverlapEntity
  | PNCJunctionEntity
  | BarrierGateEntity
  | RSUEntity
  | AreaEntity
  | SpeedControlEntity;

// ─── Editor source-info accessors ────────────────────────────────────
//
// `_source` / `_sourceRect` are optional editor-only fields that live on
// a subset of ApolloEntity variants (see LaneEntity/SignalEntity/...
// definitions above). Because these fields don't appear on every union
// variant, these helpers centralise the boundary cast at the accessor.

/** Read `_source` off any MapEntity-like value; returns `undefined` when absent. */
export function getSource(entity: { entityType: string }): SourceDrawInfo | undefined {
  return (entity as { _source?: SourceDrawInfo })._source;
}

/** Read `_sourceRect` off any MapEntity-like value; returns `undefined` when absent. */
export function getSourceRect(entity: { entityType: string }): SourceRectInfo | undefined {
  return (entity as { _sourceRect?: SourceRectInfo })._sourceRect;
}
