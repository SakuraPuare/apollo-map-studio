/**
 * Bulk non-geometry attribute sheet: supported entity types, TSV columns and
 * per-type column applicability.
 *
 * Every dialog application edits ONE entity type at a time (selected in the
 * type dropdown). Column sets are declared here so the parser, the dialog hint
 * and the apply layer agree on what each type actually supports.
 */
import {
  areaTypeOptions,
  barrierGateTypeOptions,
  junctionTypeOptions,
  stopSignTypeOptions,
} from '@/utils/schemas';
import type { BoundaryEdge, ObjectOverlapInfo } from '@/types/apollo';

export type BoundaryEdgeType = BoundaryEdge['type'];

export const MAP_ATTRIBUTES_TYPES = [
  'lane',
  'road',
  'overlap',
  'signal',
  'stopSign',
  'yieldSign',
  'speedBump',
  'barrierGate',
  'junction',
  'parkingSpace',
  'crosswalk',
  'clearArea',
  'pncJunction',
  'area',
  'parkingLot',
  'rsu',
  'polygon',
  'polyline',
  'bezier',
  'arc',
  'rect',
  'catmullRom',
  'speedControl',
] as const;

export type MapAttributesType = (typeof MAP_ATTRIBUTES_TYPES)[number];

export type OtherAttributeEntityType = Exclude<
  MapAttributesType,
  'lane' | 'road' | 'overlap' | 'signal'
>;

export const LANE_COLUMNS = [
  'id',
  'type',
  'turn',
  'direction',
  'speedLimit',
  'junctionId',
  'predecessorIds',
  'successorIds',
  'leftNeighborForwardIds',
  'rightNeighborForwardIds',
  'leftNeighborReverseIds',
  'rightNeighborReverseIds',
  'selfReverseLaneIds',
  'overlapIds',
] as const;

/**
 * Optional trailing lane columns for boundary metadata. When the header omits
 * any of these columns the corresponding existing lane boundary metadata is
 * preserved untouched.
 * @public
 */
export const LANE_BOUNDARY_COLUMNS = [
  'leftBoundaryTypes',
  'rightBoundaryTypes',
  'leftVirtual',
  'rightVirtual',
] as const;

export const LANE_FULL_COLUMNS = [...LANE_COLUMNS, ...LANE_BOUNDARY_COLUMNS] as const;

export const ROAD_COLUMNS = ['id', 'type', 'junctionId', 'sections'] as const;
/**
 * Optional trailing road column; omitted = keep derived edge types.
 * @public
 */
export const ROAD_BOUNDARY_COLUMNS = ['boundaryEdgeTypes'] as const;
export const ROAD_FULL_COLUMNS = [...ROAD_COLUMNS, ...ROAD_BOUNDARY_COLUMNS] as const;
export const OVERLAP_COLUMNS = ['id', 'objects', 'regionIds'] as const;
/**
 * Optional trailing overlap column; empty cell = preserve existing polygons.
 * @public
 */
export const OVERLAP_POLYGON_COLUMNS = ['regionPolygons'] as const;
export const OVERLAP_FULL_COLUMNS = [...OVERLAP_COLUMNS, ...OVERLAP_POLYGON_COLUMNS] as const;
export const SIGNAL_COLUMNS = ['id', 'type', 'signInfo', 'subsignals'] as const;
/**
 * Optional trailing signal column; omitted = preserve existing overlapIds.
 * @public
 */
export const SIGNAL_OVERLAP_COLUMNS = ['overlapIds'] as const;
/**
 * Optional trailing signal geometry column; empty cell = preserve stopLines.
 * @public
 */
export const SIGNAL_STOP_LINE_COLUMNS = ['stopLines'] as const;
export const SIGNAL_FULL_COLUMNS = [
  ...SIGNAL_COLUMNS,
  ...SIGNAL_OVERLAP_COLUMNS,
  ...SIGNAL_STOP_LINE_COLUMNS,
] as const;
/** All scalar columns ever used by the "other" entity types. */
export const OTHER_COLUMNS = ['id', 'type', 'heading', 'junctionId', 'name', 'overlapIds'] as const;

export type OtherFieldSpec =
  | { readonly column: 'type'; readonly enumValues: readonly string[]; readonly required: boolean }
  | { readonly column: 'heading' }
  | { readonly column: 'junctionId' }
  | { readonly column: 'name' }
  | { readonly column: 'overlapIds' };

export interface OtherTypeSpec {
  readonly fields: readonly OtherFieldSpec[];
}

const OVERLAP_IDS_FIELD: OtherFieldSpec = { column: 'overlapIds' };
const TYPE_FIELD = (
  enumValues: readonly string[],
  required = false,
): Extract<OtherFieldSpec, { column: 'type' }> => ({
  column: 'type',
  enumValues,
  required,
});

/**
 * Column applicability per "other" entity type. A type with an empty field
 * list is supported for identity-only (rename) edits; any scalar column is
 * rejected by the parser instead of validating and silently doing nothing.
 */
export const OTHER_TYPE_SPECS: Record<OtherAttributeEntityType, OtherTypeSpec> = {
  stopSign: { fields: [TYPE_FIELD(stopSignTypeOptions), OVERLAP_IDS_FIELD] },
  junction: { fields: [TYPE_FIELD(junctionTypeOptions), OVERLAP_IDS_FIELD] },
  barrierGate: { fields: [TYPE_FIELD(barrierGateTypeOptions, true), OVERLAP_IDS_FIELD] },
  parkingSpace: { fields: [{ column: 'heading' }, OVERLAP_IDS_FIELD] },
  area: { fields: [TYPE_FIELD(areaTypeOptions, true), { column: 'name' }, OVERLAP_IDS_FIELD] },
  rsu: { fields: [{ column: 'junctionId' }, OVERLAP_IDS_FIELD] },
  yieldSign: { fields: [OVERLAP_IDS_FIELD] },
  speedBump: { fields: [OVERLAP_IDS_FIELD] },
  crosswalk: { fields: [OVERLAP_IDS_FIELD] },
  clearArea: { fields: [OVERLAP_IDS_FIELD] },
  pncJunction: { fields: [OVERLAP_IDS_FIELD] },
  parkingLot: { fields: [OVERLAP_IDS_FIELD] },
  // Rename-only: drawing primitives carry no scalar attributes; speedControl
  // name/speedLimit are managed by its geometry form, not this bulk sheet.
  polygon: { fields: [] },
  polyline: { fields: [] },
  bezier: { fields: [] },
  arc: { fields: [] },
  rect: { fields: [] },
  catmullRom: { fields: [] },
  speedControl: { fields: [] },
};

export type SimpleOverlapObjectType = Exclude<
  ObjectOverlapInfo['objectType'],
  'lane' | 'crosswalk' | 'unknown'
>;

export const SIMPLE_OVERLAP_OBJECT_TYPES: readonly SimpleOverlapObjectType[] = [
  'signal',
  'stopSign',
  'junction',
  'yieldSign',
  'clearArea',
  'speedBump',
  'parkingSpace',
  'pncJunction',
  'rsu',
  'area',
  'barrierGate',
];

export const ROAD_EDGE_TYPES: readonly BoundaryEdgeType[] = [
  'UNKNOWN',
  'NORMAL',
  'LEFT_BOUNDARY',
  'RIGHT_BOUNDARY',
];

export function isMapAttributesType(value: string): value is MapAttributesType {
  return (MAP_ATTRIBUTES_TYPES as readonly string[]).includes(value);
}

/** Exact header shown as the textarea hint for the selected type. */
export function headerHintForType(type: MapAttributesType): string {
  switch (type) {
    case 'lane':
      return LANE_FULL_COLUMNS.join('\t');
    case 'road':
      return ROAD_FULL_COLUMNS.join('\t');
    case 'overlap':
      return OVERLAP_FULL_COLUMNS.join('\t');
    case 'signal':
      return SIGNAL_FULL_COLUMNS.join('\t');
    default: {
      const spec = OTHER_TYPE_SPECS[type];
      return ['id', ...spec.fields.map((field) => field.column)].join('\t');
    }
  }
}
