import { useMemo, useState } from 'react';
import { Section } from '@/components/ui/form-fields';
import { formatDateTime, t, useTranslation, type TranslationKey } from '@/i18n';
import {
  useApolloMapStore,
  type ApolloMapHeaderField,
  type ApolloMapHeaderValue,
} from '@/stores/apolloMapStore';
import { switchMapProjection } from '@/application/mapProjection';

// Displays the imported `apollo.hdmap.Map.header` and lets users edit the
// textual metadata fields that are safe to change without re-projecting geometry.

interface RawHeader {
  version?: unknown;
  date?: unknown;
  projection?: { proj?: unknown } | null;
  district?: unknown;
  generation?: unknown;
  rev_major?: unknown;
  rev_minor?: unknown;
  revMajor?: unknown;
  revMinor?: unknown;
  left?: unknown;
  top?: unknown;
  right?: unknown;
  bottom?: unknown;
  vendor?: unknown;
}

interface CanonicalHeader {
  version: string | null;
  date: string | null;
  district: string | null;
  generation: string | null;
  revMajor: string | null;
  revMinor: string | null;
  vendor: string | null;
  projection: string | null;
  left: number | null;
  top: number | null;
  right: number | null;
  bottom: number | null;
}

/** Normalize the wire header once: proto snake_case with camelCase fallback. */
function parseHeader(header: RawHeader | null): CanonicalHeader {
  const source: RawHeader = header ?? {};
  return {
    version: asString(source.version),
    date: asString(source.date),
    district: asString(source.district),
    generation: asString(source.generation),
    revMajor: asString(source.rev_major) ?? asString(source.revMajor),
    revMinor: asString(source.rev_minor) ?? asString(source.revMinor),
    vendor: asString(source.vendor),
    projection: asString(source.projection?.proj),
    left: asNumber(source.left),
    top: asNumber(source.top),
    right: asNumber(source.right),
    bottom: asNumber(source.bottom),
  };
}

function asString(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === 'string') return value.length > 0 ? value : null;
  if (value instanceof Uint8Array) {
    try {
      const text = new TextDecoder().decode(value);
      return text.length > 0 ? text : null;
    } catch {
      return null;
    }
  }
  return String(value);
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.length > 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function fmtNum(n: number | null, digits = 6): string {
  if (n == null) return '—';
  // Lat/lon corners are typically ~degrees; UTM bounds are ~meters.
  // Keep precision generous — the user is auditing, not displaying.
  return n.toFixed(digits);
}

interface MetadataRow {
  label: string;
  value: string;
}

function boundsRows(header: CanonicalHeader): MetadataRow[] {
  return [
    { label: t('panels.metadata.field.leftBounds'), value: fmtNum(header.left) },
    { label: t('panels.metadata.field.topBounds'), value: fmtNum(header.top) },
    { label: t('panels.metadata.field.rightBounds'), value: fmtNum(header.right) },
    { label: t('panels.metadata.field.bottomBounds'), value: fmtNum(header.bottom) },
  ];
}

function MetadataValue({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 py-1 @min-[200px]:flex-row @min-[200px]:items-center @min-[200px]:gap-2">
      <span className="min-w-0 break-words text-[11px] text-zinc-500 @min-[200px]:w-24 @min-[200px]:shrink-0">
        {label}
      </span>
      <span className="min-w-0 flex-1 break-all font-mono text-[11px] text-zinc-400 select-text">
        {value}
      </span>
    </div>
  );
}

function MetadataSection({ title, rows }: { title: string; rows: MetadataRow[] }) {
  useTranslation();
  return (
    <Section title={title}>
      {rows.map((row) => (
        <MetadataValue key={row.label} label={row.label} value={row.value} />
      ))}
    </Section>
  );
}

interface HeaderEditField {
  field: ApolloMapHeaderField;
  labelKey: TranslationKey;
  valueKey: keyof CanonicalHeader;
}

const HEADER_TEXT_EDIT_FIELDS: readonly HeaderEditField[] = [
  { field: 'version', labelKey: 'panels.metadata.field.version', valueKey: 'version' },
  { field: 'date', labelKey: 'panels.metadata.field.date', valueKey: 'date' },
  { field: 'district', labelKey: 'panels.metadata.field.district', valueKey: 'district' },
  { field: 'generation', labelKey: 'panels.metadata.field.generation', valueKey: 'generation' },
  { field: 'rev_major', labelKey: 'panels.metadata.field.major', valueKey: 'revMajor' },
  { field: 'rev_minor', labelKey: 'panels.metadata.field.minor', valueKey: 'revMinor' },
  { field: 'vendor', labelKey: 'panels.metadata.field.vendor', valueKey: 'vendor' },
];

const HEADER_EDIT_FIELDS: readonly HeaderEditField[] = [
  ...HEADER_TEXT_EDIT_FIELDS,
  { field: 'projection', labelKey: 'panels.metadata.field.projection', valueKey: 'projection' },
];

const BOUNDS_EDIT_FIELDS: ReadonlyArray<{
  field: ApolloMapHeaderField;
  labelKey: TranslationKey;
  valueKey: 'left' | 'top' | 'right' | 'bottom';
}> = [
  { field: 'left', labelKey: 'panels.metadata.field.leftBounds', valueKey: 'left' },
  { field: 'top', labelKey: 'panels.metadata.field.topBounds', valueKey: 'top' },
  { field: 'right', labelKey: 'panels.metadata.field.rightBounds', valueKey: 'right' },
  { field: 'bottom', labelKey: 'panels.metadata.field.bottomBounds', valueKey: 'bottom' },
];

/**
 * Numeric header field with a string draft so partial input like `-` or
 * `116.` stays editable while valid numbers commit immediately to the store.
 */
function HeaderNumberInput({
  field,
  label,
  value,
  onUpdate,
}: {
  field: ApolloMapHeaderField;
  label: string;
  value: number | null;
  onUpdate: (field: ApolloMapHeaderField, value: ApolloMapHeaderValue) => void;
}) {
  const [draft, setDraft] = useState(value == null ? '' : String(value));
  const [prevValue, setPrevValue] = useState(value);

  if (prevValue !== value) {
    setPrevValue(value);
    const trimmed = draft.trim();
    const parsed = trimmed === '' ? null : Number(trimmed);
    if (parsed !== value) setDraft(value == null ? '' : String(value));
  }

  return (
    <label className="mb-1 flex min-w-0 flex-col gap-1 text-[11px] @min-[200px]:flex-row @min-[200px]:items-center @min-[200px]:justify-between @min-[200px]:gap-2">
      <span className="min-w-0 break-words text-zinc-500">{label}</span>
      <input
        type="number"
        step="any"
        aria-label={label}
        data-testid={`metadata-bounds-${field}`}
        value={draft}
        onChange={(event) => {
          const raw = event.target.value;
          setDraft(raw);
          const trimmed = raw.trim();
          if (trimmed === '') {
            onUpdate(field, null);
            return;
          }
          const next = Number(trimmed);
          if (Number.isFinite(next)) onUpdate(field, next);
        }}
        onBlur={() => {
          const trimmed = draft.trim();
          if (trimmed === '') return;
          if (!Number.isFinite(Number(trimmed))) setDraft(value == null ? '' : String(value));
        }}
        className="w-full min-w-0 max-w-40 rounded border border-zinc-700 bg-zinc-900 px-1 py-0.5 text-right text-[11px] text-zinc-200 @min-[200px]:w-40"
      />
    </label>
  );
}

function IncludeEditorMetaToggle() {
  const { t } = useTranslation();
  const includeEditorMeta = useApolloMapStore((s) => s.includeEditorMeta);
  const setIncludeEditorMeta = useApolloMapStore((s) => s.setIncludeEditorMeta);
  return (
    <label className="mt-1 flex cursor-pointer items-center gap-2 py-1 text-[11px] text-zinc-300">
      <input
        type="checkbox"
        data-testid="metadata-include-editor-meta"
        aria-label={t('inspector.metadata.includeEditorMeta')}
        checked={includeEditorMeta}
        onChange={(event) => setIncludeEditorMeta(event.target.checked)}
        className="accent-cyan-500"
      />
      <span>{t('inspector.metadata.includeEditorMeta')}</span>
    </label>
  );
}

function HeaderEditSection({
  header,
  onUpdate,
  showProjection,
}: {
  header: CanonicalHeader;
  onUpdate: (field: ApolloMapHeaderField, value: ApolloMapHeaderValue) => void;
  showProjection: boolean;
}) {
  const { t } = useTranslation();
  const fields = showProjection ? HEADER_EDIT_FIELDS : HEADER_TEXT_EDIT_FIELDS;
  return (
    <Section title={t('panels.metadata.section.editHeader')}>
      {fields.map(({ field, labelKey, valueKey }) => (
        <label
          key={field}
          className="mb-1 flex min-w-0 flex-col gap-1 text-[11px] @min-[200px]:flex-row @min-[200px]:items-center @min-[200px]:justify-between @min-[200px]:gap-2"
        >
          <span className="min-w-0 break-words text-zinc-500">{t(labelKey)}</span>
          <input
            aria-label={t(labelKey)}
            data-testid={`metadata-header-${field}`}
            value={header[valueKey] ?? ''}
            onChange={(event) => onUpdate(field, event.target.value)}
            className="w-full min-w-0 max-w-40 rounded border border-zinc-700 bg-zinc-900 px-1 py-0.5 text-right text-[11px] text-zinc-200 @min-[200px]:w-40"
          />
        </label>
      ))}
      <IncludeEditorMetaToggle />
    </Section>
  );
}

function BoundsEditSection({
  header,
  onUpdate,
}: {
  header: CanonicalHeader;
  onUpdate: (field: ApolloMapHeaderField, value: ApolloMapHeaderValue) => void;
}) {
  const { t } = useTranslation();
  return (
    <Section title={t('inspector.metadata.editBounds')}>
      {BOUNDS_EDIT_FIELDS.map(({ field, labelKey, valueKey }) => (
        <HeaderNumberInput
          key={field}
          field={field}
          label={t(labelKey)}
          value={header[valueKey]}
          onUpdate={onUpdate}
        />
      ))}
    </Section>
  );
}

function NoMetadataNotice() {
  const { t } = useTranslation();
  return (
    <div className="min-w-0 break-words px-3 py-4 text-[11px] text-zinc-500 italic">
      {t('panels.metadata.noMetadata')}
    </div>
  );
}

export function MapMetadataForm() {
  useTranslation();
  const storedHeader = useApolloMapStore((s) => s.header);
  const info = useApolloMapStore((s) => s.info);
  const updateHeaderField = useApolloMapStore((s) => s.updateHeaderField);
  const header = useMemo(
    () => parseHeader(storedHeader ? (storedHeader as RawHeader) : null),
    [storedHeader],
  );

  if (!info) {
    return (
      <div className="min-w-0 p-3 @container">
        <NoMetadataNotice />
        <HeaderEditSection header={header} onUpdate={updateHeaderField} showProjection />
        <BoundsEditSection header={header} onUpdate={updateHeaderField} />
      </div>
    );
  }

  // Imported/OpenDRIVE maps own projection + bounds through the import and
  // projection pipeline, so those inputs are hidden (the Source Info section
  // keeps the projection summary + switch control and bounds stay read-only).
  const geometryEditable = info.source === 'created';

  return (
    <div className="min-w-0 p-3 @container">
      <Section title={t('panels.metadata.section.source')}>
        <MetadataValue
          label={t('panels.metadata.field.file')}
          value={<span className="break-all">{info.filename}</span>}
        />
        <MetadataValue
          label={t('panels.metadata.field.importedAt')}
          value={<span suppressHydrationWarning>{formatDateTime(new Date(info.importedAt))}</span>}
        />
        <MetadataValue
          label={t('panels.metadata.field.coordinateProjection')}
          value={
            <span className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="break-all">{info.projString}</span>
              <button
                type="button"
                onClick={() => void switchMapProjection()}
                data-testid="metadata-edit-projection"
                className="shrink-0 rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-sans text-[10px] text-cyan-300 hover:bg-cyan-500/20"
              >
                {t('panels.metadata.editProjection')}
              </button>
            </span>
          }
        />
        <p className="mt-1 text-[10px] leading-snug text-zinc-600">
          {t('panels.metadata.reimportHint')}
        </p>
      </Section>
      <HeaderEditSection
        header={header}
        onUpdate={updateHeaderField}
        showProjection={geometryEditable}
      />
      {geometryEditable ? (
        <BoundsEditSection header={header} onUpdate={updateHeaderField} />
      ) : (
        <MetadataSection title={t('panels.metadata.section.bounds')} rows={boundsRows(header)} />
      )}
    </div>
  );
}
