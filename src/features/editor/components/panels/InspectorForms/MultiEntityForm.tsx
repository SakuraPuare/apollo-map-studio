import { useMemo, useState } from 'react';
import { Section } from '@/components/ui/form-fields';
import { getEnumLabel } from '@/utils/enumLabels';
import { useTranslation } from '@/i18n';
import { useMapStore } from '@/stores/mapStore';
import type { MapEntity } from '@/types/entities';
import {
  applyMultiFieldValue,
  buildMultiSelectionModel,
  type MultiFieldRow,
} from './multiSelectionModel';

function formatValue(value: unknown): string {
  if (value === undefined || value === null) return '—';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function applyToSelection(
  row: MultiFieldRow,
  entities: readonly MapEntity[],
  value: unknown,
): void {
  const store = useMapStore.getState();
  const live = entities.map((entity) => store.entities.get(entity.id) ?? entity);
  const changes = applyMultiFieldValue(row.descriptor, live, value);
  if (changes.length > 0) store.updateEntities(changes);
}

function MultiFieldRowView({
  row,
  entities,
}: {
  row: MultiFieldRow;
  entities: readonly MapEntity[];
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const { descriptor } = row;
  const mixed = !row.same;
  const displayValue = mixed ? '' : formatValue(row.representative);

  if (!descriptor.write) {
    const readOnly = row.same
      ? formatValue(row.representative)
      : t('inspector.multi.differentValues', { count: row.distinctCount });
    return (
      <div
        className="flex flex-col gap-0.5 py-1 @min-[200px]:flex-row @min-[200px]:items-center @min-[200px]:gap-2"
        data-testid={`multi-field-${descriptor.id}`}
        data-mixed={mixed ? 'true' : 'false'}
      >
        <label className="min-w-0 shrink-0 text-[11px] text-zinc-500 @min-[200px]:w-20 @min-[240px]:w-24">
          {descriptor.label}
        </label>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-zinc-300">
          {readOnly}
        </span>
      </div>
    );
  }

  if (descriptor.kind === 'json') {
    return null;
  }

  if (descriptor.kind === 'boolean') {
    return (
      <div
        className="flex flex-col gap-0.5 py-1 @min-[200px]:flex-row @min-[200px]:items-center @min-[200px]:gap-2"
        data-testid={`multi-field-${descriptor.id}`}
        data-mixed={mixed ? 'true' : 'false'}
      >
        <label className="min-w-0 shrink-0 text-[11px] text-zinc-500 @min-[200px]:w-20 @min-[240px]:w-24">
          {descriptor.label}
        </label>
        <label className="flex min-w-0 flex-1 items-center gap-2 text-[11px] text-zinc-300">
          <input
            type="checkbox"
            checked={!mixed && Boolean(row.representative)}
            onChange={(event) => applyToSelection(row, entities, event.target.checked)}
          />
          {mixed && <span className="text-zinc-500">{t('inspector.multi.mixed')}</span>}
        </label>
      </div>
    );
  }

  if (descriptor.kind === 'enum') {
    const current = mixed ? '' : formatValue(row.representative);
    const options = descriptor.options ?? [];
    const enumCategory = descriptor.enumCategory;
    return (
      <div
        className="flex flex-col gap-0.5 py-1 @min-[200px]:flex-row @min-[200px]:items-center @min-[200px]:gap-2"
        data-testid={`multi-field-${descriptor.id}`}
        data-mixed={mixed ? 'true' : 'false'}
      >
        <label className="min-w-0 shrink-0 text-[11px] text-zinc-500 @min-[200px]:w-20 @min-[240px]:w-24">
          {descriptor.label}
        </label>
        <select
          value={current}
          onChange={(event) => {
            const next = event.target.value;
            if (next === '') return;
            setDraft(undefined);
            applyToSelection(row, entities, next);
          }}
          className="min-w-0 flex-1 cursor-pointer rounded border border-white/10 bg-zinc-800/50 px-2 py-1 text-xs text-zinc-200 outline-none transition-colors focus:border-cyan-500/50"
        >
          {mixed && (
            <option value="" disabled className="bg-zinc-900">
              {t('inspector.multi.mixed')}
            </option>
          )}
          {options.map((option) => (
            <option key={option} value={option} className="bg-zinc-900">
              {enumCategory ? getEnumLabel(enumCategory, option) : option}
            </option>
          ))}
        </select>
      </div>
    );
  }

  const commitDraft = () => {
    if (draft === undefined) return;
    const raw = draft.trim();
    setDraft(undefined);
    if (raw.length === 0 && mixed) return;
    if (descriptor.kind === 'number') {
      if (raw.length === 0) return;
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) applyToSelection(row, entities, parsed);
      return;
    }
    applyToSelection(row, entities, draft);
  };

  return (
    <div
      className="flex flex-col gap-0.5 py-1 @min-[200px]:flex-row @min-[200px]:items-center @min-[200px]:gap-2"
      data-testid={`multi-field-${descriptor.id}`}
      data-mixed={mixed ? 'true' : 'false'}
    >
      <label className="min-w-0 shrink-0 text-[11px] text-zinc-500 @min-[200px]:w-20 @min-[240px]:w-24">
        {descriptor.label}
      </label>
      <input
        type={descriptor.kind === 'number' ? 'number' : 'text'}
        value={draft ?? displayValue}
        placeholder={mixed ? t('inspector.multi.mixed') : undefined}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commitDraft();
          } else if (event.key === 'Escape') {
            setDraft(undefined);
          }
        }}
        className="min-w-0 flex-1 rounded border border-white/10 bg-zinc-800/50 px-2 py-1 text-xs text-zinc-200 placeholder-zinc-600 outline-none transition-colors focus:border-cyan-500/50"
      />
    </div>
  );
}

export function MultiEntityForm({ entities }: { entities: MapEntity[] }) {
  const { t, locale } = useTranslation();
  const model = useMemo(() => {
    // locale is the memo invalidation key for translated field labels.
    // oxlint-disable-next-line typescript/no-meaningless-void-operator
    void locale;
    return buildMultiSelectionModel(entities);
  }, [entities, locale]);

  if (!model) {
    return (
      <div className="py-6 text-center text-xs text-zinc-500" data-testid="multi-inspector-mixed">
        {t('inspector.multi.mixedTypesUnsupported')}
      </div>
    );
  }

  return (
    <form className="min-w-0" data-testid="multi-inspector" data-entity-type={model.entityType}>
      <Section title={t('inspector.multi.common', { count: model.common.length })}>
        {model.common.length === 0 ? (
          <div className="py-1 text-[11px] text-zinc-600">{t('inspector.multi.none')}</div>
        ) : (
          model.common.map((row) => (
            <MultiFieldRowView key={row.descriptor.id} row={row} entities={entities} />
          ))
        )}
      </Section>
      <Section title={t('inspector.multi.different', { count: model.differing.length })}>
        {model.differing.length === 0 ? (
          <div className="py-1 text-[11px] text-zinc-600">{t('inspector.multi.none')}</div>
        ) : (
          model.differing.map((row) => (
            <MultiFieldRowView key={row.descriptor.id} row={row} entities={entities} />
          ))
        )}
      </Section>
    </form>
  );
}
