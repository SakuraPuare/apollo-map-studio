import type { LaneEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import type { EnumCategory } from '@/lib/enumLabels';
import type { TranslationKey } from '@/i18n';
import { t } from '@/i18n';
import {
  areaTypeOptions,
  barrierGateTypeOptions,
  junctionTypeOptions,
  roadTypeOptions,
  signalTypeOptions,
  stopSignTypeOptions,
  type LaneFormValues,
} from '@/lib/schemas';
import { LaneInspectorSchema, applyFormValuesToEntity } from '../inspectorSchema';

export type MultiFieldKind = 'number' | 'text' | 'boolean' | 'enum' | 'json';

export interface MultiFieldDescriptor {
  id: string;
  label: string;
  kind: MultiFieldKind;
  options?: readonly string[];
  enumCategory?: EnumCategory;
  read: (entity: MapEntity) => unknown;
  /** Missing for read-only/derived properties. */
  write?: (entity: MapEntity, value: unknown) => MapEntity;
}

export interface MultiFieldRow {
  descriptor: MultiFieldDescriptor;
  values: unknown[];
  same: boolean;
  representative: unknown;
  distinctCount: number;
}

export interface MultiSelectionModel {
  entityType: string;
  count: number;
  common: MultiFieldRow[];
  differing: MultiFieldRow[];
}

interface FieldSpec {
  key: string;
  id?: string;
  labelKey?: TranslationKey;
  label?: string;
  kind: MultiFieldKind;
  options?: readonly string[];
  enumCategory?: EnumCategory;
  read: (entity: MapEntity) => unknown;
  write?: (entity: MapEntity, value: unknown) => MapEntity;
}

const TYPE_ENUM_SPECS: Partial<
  Record<MapEntity['entityType'], { options: readonly string[]; enumCategory: EnumCategory }>
> = {
  road: { options: roadTypeOptions, enumCategory: 'roadType' },
  junction: { options: junctionTypeOptions, enumCategory: 'junctionType' },
  area: { options: areaTypeOptions, enumCategory: 'areaType' },
  stopSign: { options: stopSignTypeOptions, enumCategory: 'stopSignType' },
  barrierGate: { options: barrierGateTypeOptions, enumCategory: 'barrierGateType' },
  signal: { options: signalTypeOptions, enumCategory: 'signalType' },
};

/**
 * Keys that are identity/meta/FK references or large geometry containers.
 * Geometry is compared implicitly through the per-entity visualization and
 * does not make sense as a bulk-editable scalar property.
 */
const NON_PROPERTY_KEYS = new Set([
  'id',
  'entityType',
  'junctionId',
  'overlapIds',
  'predecessorIds',
  'successorIds',
  'leftNeighborForwardIds',
  'rightNeighborForwardIds',
  'leftNeighborReverseIds',
  'rightNeighborReverseIds',
  'selfReverseLaneIds',
  'points',
  'polygon',
  'curves',
  'stopLines',
  'position',
  'boundary',
  'sections',
  'subsignals',
  'objects',
  'regionOverlaps',
  'leftSamples',
  'rightSamples',
  'leftRoadSamples',
  'rightRoadSamples',
  'centralCurve',
  'leftBoundary',
  'rightBoundary',
  'passageGroups',
  'passages',
]);

const FIELD_LABEL_KEYS: Record<string, TranslationKey> = {
  type: 'common.type',
  name: 'common.name',
  junctionId: 'common.junction',
  signInfo: 'inspector.signal.signInfo',
};

function laneFieldDescriptors(): MultiFieldDescriptor[] {
  return LaneInspectorSchema.fields.map((field) => ({
    id: `lane.${String(field.name)}`,
    label: t(field.labelKey),
    kind: field.kind === 'number' ? 'number' : 'enum',
    options: field.kind === 'enum' ? field.options : undefined,
    enumCategory: field.kind === 'enum' ? field.enumCategory : undefined,
    read: (entity) => (field.read as (lane: LaneEntity) => unknown)(entity as LaneEntity),
    write: (entity, value) =>
      applyFormValuesToEntity(
        LaneInspectorSchema,
        entity as LaneEntity,
        {
          [field.name]: value,
        } as Partial<LaneFormValues>,
      ) as MapEntity,
  }));
}

function readObjectField(entity: MapEntity, key: string): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(entity, key);
  return descriptor ? descriptor.value : undefined;
}

function knownFieldSpecs(entityType: string): FieldSpec[] {
  const specs: FieldSpec[] = [];
  const typeEnum = TYPE_ENUM_SPECS[entityType as MapEntity['entityType']];
  if (typeEnum) {
    specs.push({
      key: 'type',
      labelKey: 'common.type',
      kind: 'enum',
      options: typeEnum.options,
      enumCategory: typeEnum.enumCategory,
      read: (entity) => readObjectField(entity, 'type'),
      write: (entity, value) => ({ ...entity, type: value }) as MapEntity,
    });
  }
  if (entityType === 'area') {
    specs.push({
      key: 'name',
      labelKey: 'common.name',
      kind: 'text',
      read: (entity) => (entity.entityType === 'area' ? (entity.name ?? '') : ''),
      write: (entity, value) => {
        if (entity.entityType !== 'area') return entity;
        const name = String(value ?? '').trim();
        return { ...entity, name: name.length > 0 ? name : undefined };
      },
    });
  }
  if (entityType === 'parkingSpace') {
    specs.push({
      key: 'heading',
      labelKey: 'inspector.parkingSpace.heading',
      kind: 'number',
      read: (entity) => {
        if (entity.entityType !== 'parkingSpace') return 0;
        return parseFloat(((entity.heading * 180) / Math.PI).toFixed(2));
      },
      write: (entity, value) => {
        if (entity.entityType !== 'parkingSpace') return entity;
        return { ...entity, heading: (Number(value) * Math.PI) / 180 };
      },
    });
  }
  if (entityType === 'road' || entityType === 'rsu') {
    specs.push({
      key: 'junctionId',
      labelKey: 'common.junction',
      kind: 'text',
      read: (entity) =>
        entity.entityType === 'road' || entity.entityType === 'rsu'
          ? (entity.junctionId ?? '')
          : '',
    });
  }
  return specs;
}

function isPrimitive(value: unknown): boolean {
  return (
    value == null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

function isPrimitiveArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value) && value.every(isPrimitive);
}

function humanizeKey(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
}

function autoFieldSpecs(
  entities: readonly MapEntity[],
  handledKeys: ReadonlySet<string>,
): FieldSpec[] {
  const keys = new Set<string>();
  for (const entity of entities) {
    for (const key of Object.keys(entity as object)) {
      if (handledKeys.has(key) || NON_PROPERTY_KEYS.has(key) || key.startsWith('_')) continue;
      keys.add(key);
    }
  }
  const specs: FieldSpec[] = [];
  for (const key of keys) {
    const values = entities.map((entity) => readObjectField(entity, key));
    const allPrimitive = values.every(isPrimitive);
    const allPrimitiveArray = values.every(isPrimitiveArray);
    if (!allPrimitive && !allPrimitiveArray) continue;
    const first = values.find((value) => value != null);
    const kind: MultiFieldKind = allPrimitiveArray
      ? 'json'
      : typeof first === 'number'
        ? 'number'
        : typeof first === 'boolean'
          ? 'boolean'
          : 'text';
    const labelKey = FIELD_LABEL_KEYS[key];
    specs.push({
      key,
      labelKey,
      label: labelKey ? undefined : humanizeKey(key),
      kind,
      read: (entity) => readObjectField(entity, key),
      write:
        kind === 'json' ? undefined : (entity, value) => ({ ...entity, [key]: value }) as MapEntity,
    });
  }
  return specs;
}

function descriptorFromSpec(spec: FieldSpec): MultiFieldDescriptor {
  return {
    id: `field.${spec.key}`,
    label: spec.labelKey ? t(spec.labelKey) : (spec.label ?? humanizeKey(spec.key)),
    kind: spec.kind,
    options: spec.options,
    enumCategory: spec.enumCategory,
    read: spec.read,
    write: spec.write,
  };
}

function genericFieldDescriptors(
  entities: readonly MapEntity[],
  entityType: string,
): MultiFieldDescriptor[] {
  const specs = knownFieldSpecs(entityType);
  const handled = new Set(specs.map((spec) => spec.key));
  specs.push(...autoFieldSpecs(entities, handled));
  return specs.map(descriptorFromSpec);
}

function valueKey(value: unknown): string {
  if (value === undefined) return 'undefined';
  if (typeof value === 'number' && Number.isNaN(value)) return 'NaN';
  if (typeof value === 'object' && value !== null) {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return `${typeof value}:${String(value)}`;
}

/**
 * Compare same-type entities and split properties into common values and
 * differing values. Returns null when selection mixes entity types.
 */
export function buildMultiSelectionModel(
  entities: readonly MapEntity[],
): MultiSelectionModel | null {
  if (entities.length === 0) return null;
  const entityType = entities[0]!.entityType;
  if (entities.some((entity) => entity.entityType !== entityType)) return null;

  const descriptors =
    entityType === 'lane' ? laneFieldDescriptors() : genericFieldDescriptors(entities, entityType);

  const common: MultiFieldRow[] = [];
  const differing: MultiFieldRow[] = [];
  for (const descriptor of descriptors) {
    const values = entities.map((entity) => descriptor.read(entity));
    const distinctKeys = new Set(values.map(valueKey));
    const row: MultiFieldRow = {
      descriptor,
      values,
      same: distinctKeys.size === 1,
      representative: values[0],
      distinctCount: distinctKeys.size,
    };
    (row.same ? common : differing).push(row);
  }
  return { entityType, count: entities.length, common, differing };
}

/** Compute one bulk-update entry per entity whose value actually changes. */
export function applyMultiFieldValue(
  descriptor: MultiFieldDescriptor,
  entities: readonly MapEntity[],
  value: unknown,
): Array<readonly [string, MapEntity]> {
  if (!descriptor.write) return [];
  const changes: Array<readonly [string, MapEntity]> = [];
  for (const entity of entities) {
    const next = descriptor.write(entity, value);
    if (next !== entity) changes.push([entity.id, next]);
  }
  return changes;
}
