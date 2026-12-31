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
import { useTranslation, type TranslationKey } from '@/i18n';
import { useEntityForm } from './InspectorForms/formSync';

interface SchemaFormProps<TEntity extends MapEntity, TFormValues extends FieldValues> {
  schema: EntitySchema<TEntity, TFormValues>;
  entity: TEntity;
}

export function SchemaForm<TEntity extends MapEntity, TFormValues extends FieldValues>({
  schema,
  entity,
}: SchemaFormProps<TEntity, TFormValues>) {
  const { t } = useTranslation();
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
      <form className="min-w-0">
        {sections.map(({ titleKey, fields, readonly }) => (
          <Section key={titleKey} title={t(titleKey)}>
            {fields.map((f) => renderField(f as AnyFieldDef<TEntity, TFormValues>, t))}
            {readonly.map((r) => (
              <Value
                key={`${titleKey}:${r.labelKey}`}
                label={t(r.labelKey)}
                value={r.compute(entity)}
              />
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
  t: (key: TranslationKey) => string,
): React.ReactElement {
  if (field.kind === 'number') {
    return (
      <Input
        key={field.name as string}
        name={field.name as string}
        label={t(field.labelKey)}
        type="number"
        min={field.min}
        max={field.max}
        step={field.step}
      />
    );
  }
  if (field.kind === 'text') {
    return (
      <Input
        key={field.name as string}
        name={field.name as string}
        label={t(field.labelKey)}
        type="text"
      />
    );
  }
  // kind === 'enum'
  return (
    <Select
      key={field.name as string}
      name={field.name as string}
      label={t(field.labelKey)}
      options={field.options}
      enumCategory={field.enumCategory}
    />
  );
}

interface SectionGroup<TEntity extends MapEntity, TFormValues extends Record<string, unknown>> {
  titleKey: TranslationKey;
  fields: ReadonlyArray<AnyFieldDef<TEntity, TFormValues>>;
  readonly: ReadonlyArray<ReadOnlyDef<TEntity>>;
}

function groupBySections<TEntity extends MapEntity, TFormValues extends Record<string, unknown>>(
  schema: EntitySchema<TEntity, TFormValues>,
): Array<SectionGroup<TEntity, TFormValues>> {
  // Bucket by section key, preserving declaration order for any sections
  // not listed in schema.sectionOrder.
  const buckets = new Map<TranslationKey, SectionGroup<TEntity, TFormValues>>();
  const ensure = (titleKey: TranslationKey) => {
    let g = buckets.get(titleKey);
    if (!g) {
      g = { titleKey, fields: [], readonly: [] };
      buckets.set(titleKey, g);
    }
    return g;
  };
  for (const f of schema.fields) {
    const g = ensure(f.sectionKey);
    (g.fields as AnyFieldDef<TEntity, TFormValues>[]).push(f);
  }
  for (const r of schema.readonly) {
    const g = ensure(r.sectionKey);
    (g.readonly as ReadOnlyDef<TEntity>[]).push(r);
  }
  // Order: explicit sectionOrder first, then any leftovers.
  const ordered: Array<SectionGroup<TEntity, TFormValues>> = [];
  const seen = new Set<TranslationKey>();
  for (const titleKey of schema.sectionOrder) {
    const g = buckets.get(titleKey);
    if (g) {
      ordered.push(g);
      seen.add(titleKey);
    }
  }
  for (const [titleKey, g] of buckets) {
    if (!seen.has(titleKey)) ordered.push(g);
  }
  return ordered;
}
