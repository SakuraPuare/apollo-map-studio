/**
 * Parsed row shapes for the bulk non-geometry attribute TSV sheet.
 */
import type {
  ApolloPolygon,
  LaneBoundaryTypeEntry,
  LaneDirection,
  LaneTurn,
  LaneType,
  ObjectOverlapInfo,
  RoadType,
  SignInfoType,
  SignalType,
  SubsignalType,
  StopSignType,
} from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import type { BoundaryEdgeType, OtherAttributeEntityType } from './spec';

export interface LaneAttributeRow {
  kind: 'lane';
  line: number;
  id: string;
  type: LaneType;
  turn: LaneTurn;
  direction: LaneDirection;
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
  /** Absent = column omitted (preserve existing); empty cell = `[]`. */
  leftBoundaryTypes?: LaneBoundaryTypeEntry[];
  rightBoundaryTypes?: LaneBoundaryTypeEntry[];
  /** Absent = column omitted (preserve); null = empty cell (clear optional flag). */
  leftVirtual?: boolean | null;
  rightVirtual?: boolean | null;
}

export interface RoadSectionRow {
  id: string;
  laneIds: string[];
}

/**
 * Per-section boundary edge-type overrides. `outer` / `holes[h]` map 1:1 onto
 * the derived polygon's edges; an empty type list (or an omitted target) keeps
 * the derived types for that polygon.
 */
export interface RoadBoundaryEdgeTypesRow {
  sectionId: string;
  outer?: BoundaryEdgeType[];
  holes: Record<number, BoundaryEdgeType[]>;
}

export interface RoadAttributeRow {
  kind: 'road';
  line: number;
  id: string;
  type?: RoadType;
  junctionId: string | null;
  sections: RoadSectionRow[];
  /** Absent = column omitted; present overrides edge types after boundary derive. */
  boundaryEdgeTypes?: RoadBoundaryEdgeTypesRow[];
}

export interface OverlapAttributeRow {
  kind: 'overlap';
  line: number;
  id: string;
  objects: ObjectOverlapInfo[];
  regionIds: string[];
  /**
   * Aligned with `regionIds`; absent = column omitted or empty cell (preserve
   * existing polygons by region id). Non-empty replaces each region's polygons.
   */
  regionPolygons?: ApolloPolygon[][];
}

export interface SignalSubsignalRow {
  id: string;
  type: SubsignalType;
  /** Explicit `x:y[:z]` from the TSV; absent = fall back to existing mapping. */
  location?: GeoPoint;
}

export interface SignalStopLineRow {
  points: GeoPoint[];
}

export interface SignalAttributeRow {
  kind: 'signal';
  line: number;
  id: string;
  type: SignalType;
  signInfo: SignInfoType[];
  subsignals: SignalSubsignalRow[];
  /** Absent = column omitted (preserve existing); present replaces (empty = `[]`). */
  overlapIds?: string[];
  /** Absent/empty cell = preserve existing stop-line curves. */
  stopLines?: SignalStopLineRow[];
}

/** `null` means the column was present with an empty cell (clear optional value). */
export interface OtherAttributeFields {
  type?: string | null;
  heading?: number;
  junctionId?: string | null;
  name?: string | null;
  /** Absent = column omitted (preserve existing); present replaces (empty = `[]`). */
  overlapIds?: string[];
}

export interface OtherAttributeRow {
  kind: 'other';
  line: number;
  entityType: OtherAttributeEntityType;
  id: string;
  fields: OtherAttributeFields;
}

export type AttributeRow =
  | LaneAttributeRow
  | RoadAttributeRow
  | OverlapAttributeRow
  | SignalAttributeRow
  | OtherAttributeRow;

/** @public */
export interface ParsedAttributes {
  ok: true;
  rows: AttributeRow[];
}

/** @public */
export interface AttributesParseError {
  ok: false;
  error: string;
}

export type ParseAttributesResult = ParsedAttributes | AttributesParseError;
