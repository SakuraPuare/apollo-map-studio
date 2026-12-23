import { useMemo } from 'react';
import { Section, Value } from '@/components/ui/form-fields';
import { useApolloMapStore, type ApolloMapHeaderField } from '@/store/apolloMapStore';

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

function fmt(s: string | null): string {
  return s == null ? '—' : s;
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

function headerRows(header: CanonicalHeader): MetadataRow[] {
  return [
    { label: '版本', value: fmt(header.version) },
    { label: '日期', value: fmt(header.date) },
    { label: '区域', value: fmt(header.district) },
    { label: '生成方式', value: fmt(header.generation) },
    { label: '主版本', value: fmt(header.revMajor) },
    { label: '次版本', value: fmt(header.revMinor) },
    { label: '供应方', value: fmt(header.vendor) },
    { label: '投影', value: fmt(header.projection) },
  ];
}

function boundsRows(header: CanonicalHeader): MetadataRow[] {
  return [
    { label: '左边界', value: fmtNum(header.left) },
    { label: '上边界', value: fmtNum(header.top) },
    { label: '右边界', value: fmtNum(header.right) },
    { label: '下边界', value: fmtNum(header.bottom) },
  ];
}

function MetadataSection({ title, rows }: { title: string; rows: MetadataRow[] }) {
  return (
    <Section title={title}>
      {rows.map((row) => (
        <Value key={row.label} label={row.label} value={row.value} />
      ))}
    </Section>
  );
}

interface HeaderEditField {
  field: ApolloMapHeaderField;
  label: string;
  valueKey: keyof CanonicalHeader;
}

const HEADER_EDIT_FIELDS: readonly HeaderEditField[] = [
  { field: 'version', label: '版本', valueKey: 'version' },
  { field: 'date', label: '日期', valueKey: 'date' },
  { field: 'district', label: '区域', valueKey: 'district' },
  { field: 'generation', label: '生成方式', valueKey: 'generation' },
  { field: 'rev_major', label: '主版本', valueKey: 'revMajor' },
  { field: 'rev_minor', label: '次版本', valueKey: 'revMinor' },
  { field: 'vendor', label: '供应方', valueKey: 'vendor' },
];

function HeaderEditSection({
  header,
  onUpdate,
}: {
  header: CanonicalHeader;
  onUpdate: (field: ApolloMapHeaderField, value: string) => void;
}) {
  return (
    <Section title="编辑头部信息">
      {HEADER_EDIT_FIELDS.map(({ field, label, valueKey }) => (
        <label key={field} className="mb-1 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-zinc-500">{label}</span>
          <input
            aria-label={label}
            value={header[valueKey] ?? ''}
            onChange={(event) => onUpdate(field, event.target.value)}
            className="w-40 rounded border border-zinc-700 bg-zinc-900 px-1 py-0.5 text-right text-[11px] text-zinc-200"
          />
        </label>
      ))}
    </Section>
  );
}

function NoMetadataNotice() {
  return (
    <div className="px-3 py-4 text-[11px] text-zinc-500 italic">
      导入 Apollo 地图后，这里会显示源文件和地图头部信息。
    </div>
  );
}

export function MapMetadataForm() {
  const storedHeader = useApolloMapStore((s) => s.header);
  const info = useApolloMapStore((s) => s.info);
  const updateHeaderField = useApolloMapStore((s) => s.updateHeaderField);
  const header = useMemo(
    () => parseHeader(storedHeader ? (storedHeader as RawHeader) : null),
    [storedHeader],
  );

  if (!info) return <NoMetadataNotice />;

  return (
    <div className="p-3">
      <Section title="来源信息">
        <Value label="文件" value={info.filename} />
        <Value
          label="导入时间"
          value={<span suppressHydrationWarning>{new Date(info.importedAt).toLocaleString()}</span>}
        />
        <Value label="坐标投影" value={info.projString} />
      </Section>
      <MetadataSection title="头部信息" rows={headerRows(header)} />
      <HeaderEditSection header={header} onUpdate={updateHeaderField} />
      <MetadataSection title="地图边界" rows={boundsRows(header)} />
    </div>
  );
}
