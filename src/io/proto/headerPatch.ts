const BYTES_FIELDS = [
  'version',
  'date',
  'district',
  'generation',
  'rev_major',
  'rev_minor',
  'vendor',
] as const;

function encodeBytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

/** Keep only fields the metadata editor is allowed to change. */
export function pickEditableHeaderPatch(
  header: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!header) return null;
  const patch: Record<string, unknown> = {};
  for (const field of BYTES_FIELDS) {
    if (header[field] !== undefined) patch[field] = header[field];
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

/**
 * Apply user-edited textual metadata fields onto the raw Apollo map header.
 * Projection and geometric bounds stay owned by the map/projection pipeline.
 */
export function applyHeaderPatch(
  map: Record<string, unknown>,
  patch: Record<string, unknown> | null | undefined,
): void {
  if (!patch) return;
  const header =
    map.header && typeof map.header === 'object' && !Array.isArray(map.header)
      ? (map.header as Record<string, unknown>)
      : {};
  map.header = header;

  for (const field of BYTES_FIELDS) {
    const value = patch[field];
    if (value === undefined) continue;
    if (value === null || value === '') {
      delete header[field];
      continue;
    }
    header[field] = value instanceof Uint8Array ? value : encodeBytes(String(value));
  }
}
