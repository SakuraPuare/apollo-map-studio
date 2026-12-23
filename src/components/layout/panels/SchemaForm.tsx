/**
 * SchemaForm — generic, schema-driven inspector panel.
 *
 * Replaces the hardcoded `LaneForm` body. Given an `EntitySchema` and
 * the current entity, it:
 *
 *  1. Seeds react-hook-form's default values from the schema's `read`
 *     adapters.
 *  2. Re-seeds (`reset`) only when the entity ID changes, so mid-edit
 *     external store updates do not clobber the field the user is in.
 *  3. Cherry-picks same-id drift via `setValue` per field, mirroring
 *     what LaneForm did inline.
 *  4. Persists changes through the schema's `write` adapters,
 *     short-circuiting via `shouldPersistForm` to break the
 *     store→sync→watch→updateEntity cycle.
 *  5. Renders sections in `schema.sectionOrder`, with editable fields
 *     before read-only rows inside each section.
 *
 * Behavior contract: this component MUST preserve the validation
 * gate fix from commit 6a83d9d — `mode: 'onChange'` is the gate that
 * makes `formState.isValid` reflect the live keystroke status, which
 * the Lane regression test pins.
 */

import { useCallback, useMemo } from 'react';
import { FormProvider, type FieldValues } from 'react-hook-form';
import { Input, Select, Section, Value } from '@/components/ui/form-fields';
import {
  type EntitySchema,
  type AnyFieldDef,
  type ReadOnlyDef,
  formValuesFromEntity,
  diffFormAgainstEntity,
  shouldPersistForm,
  applyFormValuesToEntity,
} from './inspectorSchema';
import type { MapEntity } from '@/types/entities';
import { useEntityForm } from './InspectorForms/formSync';

interface SchemaFormProps<TEntity extends MapEntity, TFormValues extends FieldValues> {
  schema: EntitySchema<TEntity, TFormValues>;
  entity: TEntity;
}

export function SchemaForm<TEntity extends MapEntity, TFormValues extends FieldValues>({
  schema,
  entity,
}: SchemaFormProps<TEntity, TFormValues>) {
  const valuesFromEntity = useCallback(
    (liveEntity: TEntity) => formValuesFromEntity(schema, liveEntity),
    [schema],
  );
  const diffValuesFromEntity = useCallback(
    (current: TFormValues, liveEntity: TEntity) =>
      diffFormAgainstEntity(schema, current, liveEntity),
    [schema],
  );
  const applyToEntity = useCallback(
    (liveEntity: TEntity, values: Partial<TFormValues>) =>
      shouldPersistForm(schema, values, liveEntity)
        ? applyFormValuesToEntity(schema, liveEntity, values)
        : null,
    [schema],
  );
  const { methods } = useEntityForm<TEntity, TFormValues>({
    entity,
    validation: schema.validation,
    valuesFromEntity,
    diffValuesFromEntity,
    applyToEntity,
  });

  // Group fields + readonly rows by section, then render in
  // schema.sectionOrder. Sections referenced but not in sectionOrder
  // render last in declaration order (defensive — the Lane schema
  // already lists every section explicitly).
  const sections = useMemo(() => groupBySections(schema), [schema]);

  return (
    <FormProvider {...methods}>
      <form>
        {sections.map(({ title, fields, readonly }) => (
          <Section key={title} title={title}>
            {fields.map((f) => renderField(f as AnyFieldDef<TEntity, TFormValues>))}
            {readonly.map((r) => (
              <Value key={`${title}:${r.label}`} label={r.label} value={r.compute(entity)} />
            ))}
          </Section>
        ))}
      </form>
    </FormProvider>
  );
}

// ─── Render helpers ────────────────────────────────────────

function renderField<TEntity extends MapEntity, TFormValues extends Record<string, unknown>>(
  field: AnyFieldDef<TEntity, TFormValues>,
): React.ReactElement {
  if (field.kind === 'number') {
    return (
      <Input
        key={field.name as string}
        name={field.name as string}
        label={field.label}
        type="number"
        min={field.min}
        max={field.max}
        step={field.step}
      />
    );
  }
  // kind === 'enum'
  return (
    <Select
      key={field.name as string}
      name={field.name as string}
      label={field.label}
      options={field.options}
      enumCategory={field.enumCategory}
    />
  );
}

interface SectionGroup<TEntity extends MapEntity, TFormValues extends Record<string, unknown>> {
  title: string;
  fields: ReadonlyArray<AnyFieldDef<TEntity, TFormValues>>;
  readonly: ReadonlyArray<ReadOnlyDef<TEntity>>;
}

function groupBySections<TEntity extends MapEntity, TFormValues extends Record<string, unknown>>(
  schema: EntitySchema<TEntity, TFormValues>,
): Array<SectionGroup<TEntity, TFormValues>> {
  // Bucket by title, preserving declaration order for any sections
  // not listed in schema.sectionOrder.
  const buckets = new Map<string, SectionGroup<TEntity, TFormValues>>();
  const ensure = (title: string) => {
    let g = buckets.get(title);
    if (!g) {
      g = { title, fields: [], readonly: [] };
      buckets.set(title, g);
    }
    return g;
  };
  for (const f of schema.fields) {
    const g = ensure(f.section);
    (g.fields as AnyFieldDef<TEntity, TFormValues>[]).push(f);
  }
  for (const r of schema.readonly) {
    const g = ensure(r.section);
    (g.readonly as ReadOnlyDef<TEntity>[]).push(r);
  }
  // Order: explicit sectionOrder first, then any leftovers.
  const ordered: Array<SectionGroup<TEntity, TFormValues>> = [];
  const seen = new Set<string>();
  for (const title of schema.sectionOrder) {
    const g = buckets.get(title);
    if (g) {
      ordered.push(g);
      seen.add(title);
    }
  }
  for (const [title, g] of buckets) {
    if (!seen.has(title)) ordered.push(g);
  }
  return ordered;
}
