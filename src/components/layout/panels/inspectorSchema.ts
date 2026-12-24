/**
 * Inspector Schema — schema-driven property panel definitions.
 *
 * Background: prior to this module, `InspectorForms.tsx` hardcoded a
 * separate React form per entity type (Lane / Junction / Parking /
 * Signal / StopSign). Adding a new entity type or a new field to an
 * existing one meant patching JSX in five different places.
 *
 * This file defines the data model that lets a single generic
 * `SchemaForm` component render any of those panels. Lane is the
 * pilot — Junction/Parking/Signal/StopSign keep their bespoke forms
 * for now, but each can be migrated by writing one schema constant
 * and flipping a single line in InspectorForms.tsx.
 *
 * Design decisions:
 *
 * 1. Adapter pattern, not field path. Naive schema-driven libraries
 *    assume `entity[fieldName] = value`. That cannot express
 *    `leftWidth` (a uniform width applied to every leftSample) or
 *    `leftBoundaryType` (the head element of a nested types array).
 *    Each FieldDef therefore carries explicit `read`/`write`
 *    adapters that translate between the form value and the
 *    structurally-real entity shape.
 *
 * 2. Double-generic typing. `EntitySchema<TEntity, TFormValues>`
 *    pins both the domain entity (LaneEntity) and the form values
 *    type (LaneFormValues, which is the zod-inferred shape). The
 *    `name` of every FieldDef is constrained to `keyof TFormValues`
 *    so the compiler catches typos against the validation schema.
 *
 * 3. Validation gate preserved. The `validation` field carries the
 *    zod schema that the SchemaForm passes to `useForm`, keeping
 *    the onChange validation gate fix from commit 6a83d9d intact.
 */

import type { ZodType } from 'zod';
import type {
  LaneBoundaryTypeEntry,
  LaneEntity,
  LaneType,
  LaneTurn,
  LaneDirection,
  BoundaryLineType,
  LaneSampleAssociation,
} from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import {
  laneSchema,
  laneTypeOptions,
  laneTurnOptions,
  laneDirectionOptions,
  boundaryTypeOptions,
  virtualFlagOptions,
  type LaneFormValues,
} from '@/lib/schemas';
import type { EnumCategory } from '@/lib/enumLabels';
import type { TranslationKey } from '@/i18n';
import { DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { markUserOverride } from '@/core/elements/derive';
import { deriveLaneBoundaryGeometry } from '@/core/elements/derive/rules/laneGeometry';
import { createElement } from 'react';
import { LaneRef, LaneRefList } from '@/components/layout/panels/LaneRefList';
import { EntityIdField } from '@/components/layout/panels/InspectorForms/entityIdField';

// ─── FieldDef ──────────────────────────────────────────────

/** Numeric input rendered as `<Input type="number">`. */
interface NumberFieldDef<TEntity extends MapEntity, TFormValues, TKey extends keyof TFormValues> {
  kind: 'number';
  name: TKey;
  labelKey: TranslationKey;
  sectionKey: TranslationKey;
  min?: number;
  max?: number;
  step?: number;
  /** Pull the form-side value out of the entity (post-derivation). */
  read: (entity: TEntity) => TFormValues[TKey];
  /** Apply the form-side value back into the entity (with derivations). */
  write: (entity: TEntity, value: TFormValues[TKey]) => TEntity;
  /**
   * Entity field paths this form field "owns". Tagged into
   * `_userOverrides` after a write so derive rules whose `owns`
   * overlap will skip on subsequent geometry edits. Defaults to
   * `[name]` when unset.
   */
  overridesPaths?: readonly string[];
  /**
   * Semantic equality for form↔entity drift detection. Defaults to
   * `Object.is`; text fields backed by parsed lists override this so a
   * trailing separator typed by the user does not get rewritten mid-edit.
   */
  compare?: (formValue: TFormValues[TKey], entityValue: TFormValues[TKey]) => boolean;
}

/** Enumerated select rendered as `<Select>`. */
interface EnumFieldDef<TEntity extends MapEntity, TFormValues, TKey extends keyof TFormValues> {
  kind: 'enum';
  name: TKey;
  labelKey: TranslationKey;
  sectionKey: TranslationKey;
  options: readonly string[];
  /**
   * Display-label dictionary key. The Select shows
   * `getEnumLabel(enumCategory, value)` while keeping the raw enum
   * value on the wire — single hook for future i18n.
   */
  enumCategory?: EnumCategory;
  read: (entity: TEntity) => TFormValues[TKey];
  write: (entity: TEntity, value: TFormValues[TKey]) => TEntity;
  /** See NumberFieldDef.overridesPaths. */
  overridesPaths?: readonly string[];
  /** See NumberFieldDef.compare. */
  compare?: (formValue: TFormValues[TKey], entityValue: TFormValues[TKey]) => boolean;
}

/** Text input rendered as `<Input type="text">`. */
interface TextFieldDef<TEntity extends MapEntity, TFormValues, TKey extends keyof TFormValues> {
  kind: 'text';
  name: TKey;
  labelKey: TranslationKey;
  sectionKey: TranslationKey;
  read: (entity: TEntity) => TFormValues[TKey];
  write: (entity: TEntity, value: TFormValues[TKey]) => TEntity;
  /** See NumberFieldDef.overridesPaths. */
  overridesPaths?: readonly string[];
  /** See NumberFieldDef.compare. */
  compare?: (formValue: TFormValues[TKey], entityValue: TFormValues[TKey]) => boolean;
}

type FieldDef<
  TEntity extends MapEntity,
  TFormValues,
  TKey extends keyof TFormValues = keyof TFormValues,
> =
  | NumberFieldDef<TEntity, TFormValues, TKey>
  | EnumFieldDef<TEntity, TFormValues, TKey>
  | TextFieldDef<TEntity, TFormValues, TKey>;

/**
 * Distributes FieldDef over each key of TFormValues so the resulting
 * union narrows `name` ↔ `read`/`write` together. Without this, an
 * array literal like `[{name:'leftWidth', read:..., write:...}]`
 * widens the value type of `read` to the union of every possible
 * field type, defeating per-field type safety.
 */
export type AnyFieldDef<TEntity extends MapEntity, TFormValues> = {
  [K in keyof TFormValues]-?: FieldDef<TEntity, TFormValues, K>;
}[keyof TFormValues];

/**
 * Read-only display row (no form binding, no validation). Renders as
 * `<Value>`. Used for derived/topology summaries like "Length" or
 * "Predecessors" that LaneForm previously hardcoded.
 */
export interface ReadOnlyDef<TEntity extends MapEntity> {
  kind: 'readonly';
  labelKey: TranslationKey;
  sectionKey: TranslationKey;
  compute: (entity: TEntity) => React.ReactNode;
}

// ─── EntitySchema ──────────────────────────────────────────

/**
 * `EntitySchema<TEntity, TFormValues>` describes one inspector panel.
 *
 * - `fields`: editable rows backed by react-hook-form. Their `name`s
 *   collectively must cover every key of TFormValues so `useForm`
 *   default values are well-formed (enforced by `assertSchemaCovers`).
 * - `readonly`: derived/topology rows displayed but not editable.
 * - `validation`: the zod schema fed to react-hook-form's resolver.
 * - `sectionOrder`: render order for sections; any sections referenced
 *   by fields/readonly that are not listed here render last in the
 *   order they were declared.
 */
export interface EntitySchema<
  TEntity extends MapEntity,
  TFormValues extends Record<string, unknown>,
> {
  /**
   * Stable identifier; useful for keying React re-renders when the
   * panel switches between entity kinds (lane → junction → ...).
   */
  id: string;
  /** Editable form rows. */
  fields: ReadonlyArray<AnyFieldDef<TEntity, TFormValues>>;
  /** Read-only derived rows. */
  readonly: ReadonlyArray<ReadOnlyDef<TEntity>>;
  /** Zod validation schema (must produce TFormValues on parse). */
  validation: ZodType<TFormValues, TFormValues>;
  /** Section render order. */
  sectionOrder: ReadonlyArray<TranslationKey>;
}

/**
 * Curried builder. The naive `defineField<TEntity, TFormValues>(...)`
 * shape forces the caller to also pass `TKey`, which TS cannot infer
 * from a single argument when two earlier generics are explicit. By
 * pinning `TEntity`/`TFormValues` once at the builder level, every
 * subsequent `.field({...})` call infers `TKey` from the `name`
 * literal — so each FieldDef stays per-key narrowed (read/write
 * signatures match the actual key) while the schema's `fields`
 * array stores the distributed-union form for generic iteration.
 *
 * Usage:
 *   const F = fieldBuilder<LaneEntity, LaneFormValues>();
 *   F.field({ kind: 'number', name: 'speedLimit', read, write, ... })
 */
function fieldBuilder<TEntity extends MapEntity, TFormValues extends Record<string, unknown>>() {
  return {
    field<TKey extends keyof TFormValues>(
      def: FieldDef<TEntity, TFormValues, TKey>,
    ): FieldDef<TEntity, TFormValues, TKey> {
      // Keep the return type per-key narrowed; the schema's fields array
      // stores these as the distributed AnyFieldDef union.
      return def;
    },
  };
}

// ─── Lane: read/write adapters ─────────────────────────────

// Re-implement the same derivation rules LaneForm used inline. These
// helpers are private to this module — the public surface is the
// LaneInspectorSchema constant. Pure functions so they are trivially
// testable and safe to call from React effects.

/**
 * Scale the existing per-point width profile uniformly so a width edit
 * preserves variable-width lanes instead of flattening them to a constant.
 * Seeds two anchors when the profile is empty.
 */
function scaleSampleWidth(
  samples: readonly LaneSampleAssociation[],
  width: number,
  totalLength: number,
): LaneSampleAssociation[] {
  if (samples.length === 0) {
    return [
      { s: 0, width },
      { s: Math.max(0, totalLength), width },
    ];
  }
  const baseWidth = samples[0]!.width;
  if (!(baseWidth > 0)) return samples.map((sample) => ({ s: sample.s, width }));
  if (samples.every((sample) => sample.width === baseWidth)) {
    return samples.map((sample) => ({ s: sample.s, width }));
  }
  const ratio = width / baseWidth;
  return samples.map((sample) => ({ s: sample.s, width: sample.width * ratio }));
}

const readLeftWidth = (e: LaneEntity): number => e.leftSamples[0]?.width ?? DEFAULT_LANE_HALF_WIDTH;
const readRightWidth = (e: LaneEntity): number =>
  e.rightSamples[0]?.width ?? DEFAULT_LANE_HALF_WIDTH;

const readLeftBoundary = (e: LaneEntity): BoundaryLineType =>
  e.leftBoundary.boundaryType[0]?.types[0] ?? 'UNKNOWN';
const readRightBoundary = (e: LaneEntity): BoundaryLineType =>
  e.rightBoundary.boundaryType[0]?.types[0] ?? 'UNKNOWN';

const readLeftVirtual = (e: LaneEntity): 'NO' | 'YES' => (e.leftBoundary.virtual ? 'YES' : 'NO');
const readRightVirtual = (e: LaneEntity): 'NO' | 'YES' => (e.rightBoundary.virtual ? 'YES' : 'NO');

const mpsToKmh = (speedLimitMps: number): number => Number((speedLimitMps * 3.6).toFixed(2));
const kmhToMps = (speedLimitKmh: number): number => speedLimitKmh / 3.6;

const writeLeftWidth = (e: LaneEntity, width: number | undefined): LaneEntity => {
  const next = width ?? DEFAULT_LANE_HALF_WIDTH;
  return deriveLaneBoundaryGeometry({
    ...e,
    leftSamples: scaleSampleWidth(e.leftSamples, next, e.length ?? 0),
  });
};
const writeRightWidth = (e: LaneEntity, width: number | undefined): LaneEntity => {
  const next = width ?? DEFAULT_LANE_HALF_WIDTH;
  return deriveLaneBoundaryGeometry({
    ...e,
    rightSamples: scaleSampleWidth(e.rightSamples, next, e.length ?? 0),
  });
};

/**
 * Update the primary boundary type while preserving any multi-entry / per-s
 * `boundaryType` list (only the first entry's types are rewritten).
 */
function withPrimaryBoundaryType(
  entries: readonly LaneBoundaryTypeEntry[],
  type: BoundaryLineType,
): LaneBoundaryTypeEntry[] {
  if (entries.length === 0) return [{ s: 0, types: [type] }];
  const [first, ...rest] = entries;
  return [{ ...first, types: [type] }, ...rest];
}

const writeLeftBoundary = (e: LaneEntity, type: BoundaryLineType): LaneEntity => ({
  ...e,
  leftBoundary: {
    ...e.leftBoundary,
    boundaryType: withPrimaryBoundaryType(e.leftBoundary.boundaryType, type),
  },
});
const writeRightBoundary = (e: LaneEntity, type: BoundaryLineType): LaneEntity => ({
  ...e,
  rightBoundary: {
    ...e.rightBoundary,
    boundaryType: withPrimaryBoundaryType(e.rightBoundary.boundaryType, type),
  },
});

const writeLeftVirtual = (e: LaneEntity, value: 'NO' | 'YES' | undefined): LaneEntity => ({
  ...e,
  leftBoundary: { ...e.leftBoundary, virtual: value === 'YES' },
});
const writeRightVirtual = (e: LaneEntity, value: 'NO' | 'YES' | undefined): LaneEntity => ({
  ...e,
  rightBoundary: { ...e.rightBoundary, virtual: value === 'YES' },
});

const ALLOWED_BOUNDARY_TYPES = new Set<string>(boundaryTypeOptions);

function formatBoundaryEntries(entries: readonly LaneBoundaryTypeEntry[]): string {
  return JSON.stringify(entries);
}

function parseBoundaryEntries(raw: string): LaneBoundaryTypeEntry[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const entries: LaneBoundaryTypeEntry[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') return null;
    const record = item as { s?: unknown; types?: unknown };
    if (!Array.isArray(record.types) || record.types.length === 0) return null;
    const types: BoundaryLineType[] = [];
    for (const candidate of record.types) {
      if (typeof candidate !== 'string' || !ALLOWED_BOUNDARY_TYPES.has(candidate)) return null;
      types.push(candidate as BoundaryLineType);
    }
    if (record.s !== undefined) {
      if (typeof record.s !== 'number' || !Number.isFinite(record.s)) return null;
      entries.push({ s: record.s, types });
    } else {
      entries.push({ types });
    }
  }
  return entries;
}

const writeBoundaryEntries =
  (side: 'left' | 'right') =>
  (e: LaneEntity, raw: string | undefined): LaneEntity => {
    if (raw === undefined) return e;
    const entries = parseBoundaryEntries(raw);
    if (!entries) return e;
    return side === 'left'
      ? { ...e, leftBoundary: { ...e.leftBoundary, boundaryType: entries } }
      : { ...e, rightBoundary: { ...e.rightBoundary, boundaryType: entries } };
  };

// ─── Lane topology refs ────────────────────────────────────

type LaneIdListField =
  | 'predecessorIds'
  | 'successorIds'
  | 'leftNeighborForwardIds'
  | 'rightNeighborForwardIds'
  | 'leftNeighborReverseIds'
  | 'rightNeighborReverseIds'
  | 'selfReverseLaneIds';

/** Comma-separated text so form values stay primitive-comparable for RHF sync. */
function formatIdList(ids: readonly string[]): string {
  return ids.join(', ');
}

function parseIdList(raw: string): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const token of raw.split(/[\s,]+/)) {
    const id = token.trim();
    if (id === '' || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

function writeLaneIdList(
  e: LaneEntity,
  field: LaneIdListField,
  raw: string | undefined,
): LaneEntity {
  if (raw === undefined) return e;
  const ids = parseIdList(raw);
  switch (field) {
    case 'predecessorIds':
      return { ...e, predecessorIds: ids };
    case 'successorIds':
      return { ...e, successorIds: ids };
    case 'leftNeighborForwardIds':
      return { ...e, leftNeighborForwardIds: ids };
    case 'rightNeighborForwardIds':
      return { ...e, rightNeighborForwardIds: ids };
    case 'leftNeighborReverseIds':
      return { ...e, leftNeighborReverseIds: ids };
    case 'rightNeighborReverseIds':
      return { ...e, rightNeighborReverseIds: ids };
    case 'selfReverseLaneIds':
      return { ...e, selfReverseLaneIds: ids };
  }
}

const writeIdList =
  (field: LaneIdListField) =>
  (e: LaneEntity, raw: string | undefined): LaneEntity =>
    writeLaneIdList(e, field, raw);

/** Compare two ID-list form strings by parsed membership, not raw text. */
function sameIdListFormValue(a: unknown, b: unknown): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return Object.is(a, b);
  const idsA = parseIdList(a);
  const idsB = parseIdList(b);
  return idsA.length === idsB.length && idsA.every((id, i) => id === idsB[i]);
}

const writeJunctionId = (e: LaneEntity, raw: string | undefined): LaneEntity => {
  if (raw === undefined) return e;
  const trimmed = raw.trim();
  return { ...e, junctionId: trimmed === '' ? null : trimmed };
};

// ─── LaneInspectorSchema ───────────────────────────────────

/**
 * Bound to LaneEntity + LaneFormValues so each `.field(...)` below
 * infers TKey from the `name` literal.
 */
const LaneField = fieldBuilder<LaneEntity, LaneFormValues>();

/**
 * Schema for the Lane inspector panel. The editable fields mirror
 * exactly what LaneForm rendered before this refactor, plus the
 * km/h alias added for speed-limit readability — the
 * intent is behavior parity, with the JSX-per-entity duplication
 * replaced by data.
 */
export const LaneInspectorSchema: EntitySchema<LaneEntity, LaneFormValues> = {
  id: 'lane',
  validation: laneSchema,
  sectionOrder: ['common.attributes', 'inspector.section.boundaries', 'inspector.section.topology'],
  fields: [
    LaneField.field({
      kind: 'enum',
      name: 'type',
      labelKey: 'common.type',
      sectionKey: 'common.attributes',
      options: laneTypeOptions,
      enumCategory: 'laneType',
      read: (e) => e.type,
      write: (e, v) => ({ ...e, type: v as LaneType }),
    }),
    LaneField.field({
      kind: 'enum',
      name: 'turn',
      labelKey: 'inspector.lane.turn',
      sectionKey: 'common.attributes',
      options: laneTurnOptions,
      enumCategory: 'laneTurn',
      read: (e) => e.turn,
      write: (e, v) => ({ ...e, turn: v as LaneTurn }),
    }),
    LaneField.field({
      kind: 'enum',
      name: 'direction',
      labelKey: 'inspector.lane.direction',
      sectionKey: 'common.attributes',
      options: laneDirectionOptions,
      enumCategory: 'laneDirection',
      read: (e) => e.direction,
      write: (e, v) => ({ ...e, direction: v as LaneDirection }),
    }),
    LaneField.field({
      kind: 'number',
      name: 'speedLimit',
      labelKey: 'inspector.lane.speedLimitMps',
      sectionKey: 'common.attributes',
      min: 0,
      max: 50,
      step: 0.5,
      read: (e) => e.speedLimit ?? 0,
      write: (e, v) => ({ ...e, speedLimit: v ?? 0 }),
    }),
    LaneField.field({
      kind: 'number',
      name: 'speedLimitKmh',
      labelKey: 'inspector.lane.speedLimitKmh',
      sectionKey: 'common.attributes',
      min: 0,
      max: 180,
      step: 1,
      read: (e) => mpsToKmh(e.speedLimit ?? 0),
      write: (e, v) => ({ ...e, speedLimit: kmhToMps(v ?? 0) }),
      overridesPaths: ['speedLimit'],
    }),
    LaneField.field({
      kind: 'number',
      name: 'leftWidth',
      labelKey: 'inspector.lane.leftWidth',
      sectionKey: 'inspector.section.boundaries',
      min: 0.5,
      max: 10,
      step: 0.1,
      read: readLeftWidth,
      write: writeLeftWidth,
    }),
    LaneField.field({
      kind: 'number',
      name: 'rightWidth',
      labelKey: 'inspector.lane.rightWidth',
      sectionKey: 'inspector.section.boundaries',
      min: 0.5,
      max: 10,
      step: 0.1,
      read: readRightWidth,
      write: writeRightWidth,
    }),
    LaneField.field({
      kind: 'enum',
      name: 'leftBoundaryType',
      labelKey: 'inspector.lane.leftBoundary',
      sectionKey: 'inspector.section.boundaries',
      options: boundaryTypeOptions,
      enumCategory: 'boundaryType',
      read: readLeftBoundary,
      write: (e, v) => writeLeftBoundary(e, v as BoundaryLineType),
    }),
    LaneField.field({
      kind: 'text',
      name: 'leftBoundaryEntries',
      labelKey: 'inspector.lane.leftBoundary',
      sectionKey: 'inspector.section.boundaries',
      read: (e) => formatBoundaryEntries(e.leftBoundary.boundaryType),
      write: writeBoundaryEntries('left'),
    }),
    LaneField.field({
      kind: 'enum',
      name: 'rightBoundaryType',
      labelKey: 'inspector.lane.rightBoundary',
      sectionKey: 'inspector.section.boundaries',
      options: boundaryTypeOptions,
      enumCategory: 'boundaryType',
      read: readRightBoundary,
      write: (e, v) => writeRightBoundary(e, v as BoundaryLineType),
    }),
    LaneField.field({
      kind: 'text',
      name: 'rightBoundaryEntries',
      labelKey: 'inspector.lane.rightBoundary',
      sectionKey: 'inspector.section.boundaries',
      read: (e) => formatBoundaryEntries(e.rightBoundary.boundaryType),
      write: writeBoundaryEntries('right'),
    }),
    LaneField.field({
      kind: 'enum',
      name: 'leftVirtual',
      labelKey: 'inspector.lane.leftVirtual',
      sectionKey: 'inspector.section.boundaries',
      options: virtualFlagOptions,
      read: readLeftVirtual,
      write: (e, v) => writeLeftVirtual(e, v),
    }),
    LaneField.field({
      kind: 'enum',
      name: 'rightVirtual',
      labelKey: 'inspector.lane.rightVirtual',
      sectionKey: 'inspector.section.boundaries',
      options: virtualFlagOptions,
      read: readRightVirtual,
      write: (e, v) => writeRightVirtual(e, v),
    }),
    // ── Topology ──
    // Explicitly editable: writes persist to the entity and tag `_userOverrides`
    // so geometry edits / reconcile no longer overwrite the authored refs.
    LaneField.field({
      kind: 'text',
      name: 'junctionId',
      labelKey: 'common.junction',
      sectionKey: 'inspector.section.topology',
      read: (e) => e.junctionId ?? '',
      write: writeJunctionId,
    }),
    LaneField.field({
      kind: 'text',
      name: 'predecessorIds',
      labelKey: 'inspector.lane.predecessors',
      sectionKey: 'inspector.section.topology',
      read: (e) => formatIdList(e.predecessorIds),
      write: writeIdList('predecessorIds'),
      compare: sameIdListFormValue,
    }),
    LaneField.field({
      kind: 'text',
      name: 'successorIds',
      labelKey: 'inspector.lane.successors',
      sectionKey: 'inspector.section.topology',
      read: (e) => formatIdList(e.successorIds),
      write: writeIdList('successorIds'),
      compare: sameIdListFormValue,
    }),
    LaneField.field({
      kind: 'text',
      name: 'leftNeighborForwardIds',
      labelKey: 'inspector.lane.leftNeighborsForward',
      sectionKey: 'inspector.section.topology',
      read: (e) => formatIdList(e.leftNeighborForwardIds),
      write: writeIdList('leftNeighborForwardIds'),
      compare: sameIdListFormValue,
    }),
    LaneField.field({
      kind: 'text',
      name: 'rightNeighborForwardIds',
      labelKey: 'inspector.lane.rightNeighborsForward',
      sectionKey: 'inspector.section.topology',
      read: (e) => formatIdList(e.rightNeighborForwardIds),
      write: writeIdList('rightNeighborForwardIds'),
      compare: sameIdListFormValue,
    }),
    LaneField.field({
      kind: 'text',
      name: 'leftNeighborReverseIds',
      labelKey: 'inspector.lane.leftNeighborsReverse',
      sectionKey: 'inspector.section.topology',
      read: (e) => formatIdList(e.leftNeighborReverseIds),
      write: writeIdList('leftNeighborReverseIds'),
      compare: sameIdListFormValue,
    }),
    LaneField.field({
      kind: 'text',
      name: 'rightNeighborReverseIds',
      labelKey: 'inspector.lane.rightNeighborsReverse',
      sectionKey: 'inspector.section.topology',
      read: (e) => formatIdList(e.rightNeighborReverseIds),
      write: writeIdList('rightNeighborReverseIds'),
      compare: sameIdListFormValue,
    }),
    LaneField.field({
      kind: 'text',
      name: 'selfReverseLaneIds',
      labelKey: 'inspector.lane.selfReverse',
      sectionKey: 'inspector.section.topology',
      read: (e) => formatIdList(e.selfReverseLaneIds),
      write: writeIdList('selfReverseLaneIds'),
      compare: sameIdListFormValue,
    }),
  ],
  readonly: [
    // ── Attributes ──
    {
      kind: 'readonly',
      labelKey: 'common.id',
      sectionKey: 'common.attributes',
      // Interactive identity row: SchemaForm renders readonly `compute` results
      // as ReactNodes, so the editable ID field slots into the Attributes
      // section without a bespoke LaneForm.
      compute: (e) => createElement(EntityIdField, { entityId: e.id }),
    },
    // ── Boundaries ──
    {
      kind: 'readonly',
      labelKey: 'inspector.lane.length',
      sectionKey: 'inspector.section.boundaries',
      compute: (e) => `${(e.length ?? 0).toFixed(2)} m`,
    },
    // ── Topology ──
    // Editable refs live in `fields` above; these compact rows keep the
    // click-to-navigate lane chips (LaneRef / LaneRefList) that the Inspector
    // previously exposed, so users can jump to a referenced lane while the
    // text input remains the authoring surface.
    {
      kind: 'readonly',
      labelKey: 'common.junction',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRef, { id: e.junctionId }),
    },
    {
      kind: 'readonly',
      labelKey: 'inspector.lane.predecessors',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRefList, { ids: e.predecessorIds }),
    },
    {
      kind: 'readonly',
      labelKey: 'inspector.lane.successors',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRefList, { ids: e.successorIds }),
    },
    {
      kind: 'readonly',
      labelKey: 'inspector.lane.leftNeighborsForward',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRefList, { ids: e.leftNeighborForwardIds }),
    },
    {
      kind: 'readonly',
      labelKey: 'inspector.lane.rightNeighborsForward',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRefList, { ids: e.rightNeighborForwardIds }),
    },
    {
      kind: 'readonly',
      labelKey: 'inspector.lane.leftNeighborsReverse',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRefList, { ids: e.leftNeighborReverseIds }),
    },
    {
      kind: 'readonly',
      labelKey: 'inspector.lane.rightNeighborsReverse',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRefList, { ids: e.rightNeighborReverseIds }),
    },
    {
      kind: 'readonly',
      labelKey: 'inspector.lane.selfReverse',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRefList, { ids: e.selfReverseLaneIds }),
    },
    {
      kind: 'readonly',
      labelKey: 'common.overlaps',
      sectionKey: 'inspector.section.topology',
      compute: (e) => createElement(LaneRefList, { ids: e.overlapIds }),
    },
  ],
};

// ─── Schema-generic helpers (used by SchemaForm + tests) ───

/**
 * Project an entity through the schema's `read` adapters into a
 * canonical form-values object. Mirrors the old
 * `laneFormValuesFromEntity` semantics, generalized.
 */
export function formValuesFromEntity<
  TEntity extends MapEntity,
  TFormValues extends Record<string, unknown>,
>(schema: EntitySchema<TEntity, TFormValues>, entity: TEntity): TFormValues {
  const result = {} as Record<string, unknown>;
  for (const field of schema.fields) {
    // `field.read` is the union of per-key readers; calling it with the
    // entity yields the union value type which we slot into the result
    // by string key. Type safety is preserved at the FieldDef site.
    result[field.name as string] = (field.read as (e: TEntity) => unknown)(entity);
  }
  return result as TFormValues;
}

/**
 * Compute the (fieldName, nextValue) pairs where the form-side value
 * has drifted from what the entity would produce. Empty array means
 * the form is already in sync (the dedupe gate that breaks the
 * store→reset→watch→updateEntity loop).
 */
export function diffFormAgainstEntity<
  TEntity extends MapEntity,
  TFormValues extends Record<string, unknown>,
>(
  schema: EntitySchema<TEntity, TFormValues>,
  current: Partial<TFormValues>,
  entity: TEntity,
): Array<[keyof TFormValues, TFormValues[keyof TFormValues]]> {
  const desired = formValuesFromEntity(schema, entity);
  const diffs: Array<[keyof TFormValues, TFormValues[keyof TFormValues]]> = [];
  for (const field of schema.fields) {
    const key = field.name as keyof TFormValues;
    const equal = field.compare
      ? (field.compare as (a: unknown, b: unknown) => boolean)(current[key], desired[key])
      : current[key] === desired[key];
    if (!equal) {
      diffs.push([key, desired[key]]);
    }
  }
  return diffs;
}

/** True iff at least one field differs — gate for `updateEntity`. */
export function shouldPersistForm<
  TEntity extends MapEntity,
  TFormValues extends Record<string, unknown>,
>(
  schema: EntitySchema<TEntity, TFormValues>,
  formValues: Partial<TFormValues>,
  entity: TEntity,
): boolean {
  return diffFormAgainstEntity(schema, formValues, entity).length > 0;
}

/**
 * Apply every form value through the schema's `write` adapters,
 * folding them into a single updated entity. For each field whose
 * value differs from the previous entity reading, the field's
 * `overridesPaths` (default: `[name]`) are tagged into
 * `_userOverrides` — derive rules whose `owns` intersect that set
 * are skipped on subsequent geometry edits, so manual values are
 * not clobbered by auto-recomputation.
 *
 * Order: writes apply left-to-right; override tagging is appended
 * after each write so the next field sees the updated entity.
 */
export function applyFormValuesToEntity<
  TEntity extends MapEntity,
  TFormValues extends Record<string, unknown>,
>(
  schema: EntitySchema<TEntity, TFormValues>,
  entity: TEntity,
  values: Partial<TFormValues>,
): TEntity {
  let next = entity;
  for (const field of schema.fields) {
    const key = field.name as keyof TFormValues;
    if (key in values) {
      const v = values[key];
      const prevValue = (field.read as (e: TEntity) => unknown)(entity);
      if (Object.is(prevValue, v)) continue;

      // The write adapter is the per-key union; we have already
      // checked `key in values`, so call through after a cast that
      // matches the union's call signature shape.
      const writer = field.write as (e: TEntity, value: unknown) => TEntity;
      next = writer(next, v);

      // Tag override only if the value actually changed; redundant
      // writes (e.g. re-seeding from formValuesFromEntity) must not
      // promote auto-derived values into manual overrides.
      const newValue = (field.read as (e: TEntity) => unknown)(next);
      if (!Object.is(prevValue, newValue)) {
        const paths = field.overridesPaths ?? [String(field.name)];
        for (const path of paths) {
          next = markUserOverride(next, path);
        }
      }
    }
  }
  return next;
}
