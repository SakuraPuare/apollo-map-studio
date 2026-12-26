const TEXT_FIELDS = [
  'version',
  'date',
  'district',
  'generation',
  'rev_major',
  'rev_minor',
  'vendor',
] as const;

const BOUNDS_FIELDS = ['left', 'top', 'right', 'bottom'] as const;

type TextField = (typeof TEXT_FIELDS)[number];
type BoundsField = (typeof BOUNDS_FIELDS)[number];
type EditableHeaderField = TextField | 'projection' | BoundsField;

function encodeBytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * The single list of header fields the metadata editor is allowed to write.
 * Pick and apply both consume it so editable-field selection cannot drift.
 */
function editableHeaderFields(
  source: Record<string, unknown> | null | undefined,
  options: { includeProjectionAndBounds?: boolean } = {},
): Array<[EditableHeaderField, unknown]> {
  if (!source) return [];
  const fields: Array<[EditableHeaderField, unknown]> = [];
  for (const field of TEXT_FIELDS) {
    if (source[field] !== undefined) fields.push([field, source[field]]);
  }
  if (options.includeProjectionAndBounds !== false) {
    const projection = source.projection;
    if (isRecord(projection)) fields.push(['projection', projection]);
    for (const field of BOUNDS_FIELDS) {
      const value = source[field];
      if (typeof value === 'number' && Number.isFinite(value)) fields.push([field, value]);
    }
  }
  return fields;
}

function writeHeaderField(
  header: Record<string, unknown>,
  field: EditableHeaderField,
  value: unknown,
): void {
  switch (field) {
    case 'projection':
      if (isRecord(value)) header.projection = { ...value };
      return;
    case 'left':
    case 'top':
    case 'right':
    case 'bottom':
      if (typeof value === 'number' && Number.isFinite(value)) header[field] = value;
      return;
    default:
      if (value === undefined) return;
      if (value === null || value === '') {
        delete header[field];
        return;
      }
      header[field] = value instanceof Uint8Array ? value : encodeBytes(String(value));
  }
}

/**
 * Keep only fields the metadata editor is allowed to change. Blank-map and
 * created-map export also honors explicit projection/bounds (pass
 * `includeProjectionAndBounds: false` for imported maps, whose header
 * projection/bounds are owned by the import pipeline).
 */
export function pickEditableHeaderPatch(
  header: Record<string, unknown> | null | undefined,
  options: { includeProjectionAndBounds?: boolean } = {},
): Record<string, unknown> | null {
  const fields = editableHeaderFields(header, options);
  if (fields.length === 0) return null;
  const patch: Record<string, unknown> = {};
  for (const [field, value] of fields) {
    patch[field] = field === 'projection' && isRecord(value) ? { ...value } : value;
  }
  return patch;
}

/**
 * Apply user-edited metadata fields onto the raw Apollo map header. Text fields
 * are encoded as proto bytes; projection and finite bounds are copied when the
 * patch carries them (created/blank exports). Imported-map export patches omit
 * projection and bounds so the import/projection pipeline keeps ownership.
 */
export function applyHeaderPatch(
  map: Record<string, unknown>,
  patch: Record<string, unknown> | null | undefined,
): void {
  const fields = editableHeaderFields(patch);
  if (fields.length === 0) return;
  const header = isRecord(map.header) ? (map.header as Record<string, unknown>) : {};
  map.header = header;
  for (const [field, value] of fields) writeHeaderField(header, field, value);
}

/**
 * Replace `map.header` with exactly the fields present in an editable header
 * patch (blank-map export). Absent projection/bounds/text fields stay absent:
 * blank exports must not fabricate a projection or recompute bounds that the
 * author did not set in the metadata form.
 */
export function applyBlankHeaderPatch(
  map: Record<string, unknown>,
  patch: Record<string, unknown> | null | undefined,
): void {
  const fields = editableHeaderFields(patch);
  const header: Record<string, unknown> = {};
  for (const [field, value] of fields) writeHeaderField(header, field, value);
  if (Object.keys(header).length > 0) map.header = header;
  else delete map.header;
}
