/**
 * Centralised path resolution for the Apollo `assets/map_data/` reference
 * corpus (tracked through Git LFS).
 *
 * On machines where LFS objects have not been fetched, `base_map.bin` is a
 * small pointer file; fidelity tests must still skip gracefully rather than
 * decode the pointer as protobuf.
 *
 * Usage in a fidelity test:
 *
 *   import { resolveMapBin } from './mapDataPaths';
 *   const APOLLO_BIN = resolveMapBin('sunnyvale_loop');
 *   it.runIf(hasMapBin('sunnyvale_loop'))('...', () => { ... });
 */
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

/** Root of the Apollo reference corpus, resolved from this file's location. */
export const MAP_DATA_ROOT = path.resolve(import.meta.dirname, '../../../../assets/map_data');

/**
 * Resolve `<MAP_DATA_ROOT>/<sample>/base_map.bin`. Does not check existence —
 * pair with `existsSync` in `it.runIf` so missing fixtures skip, not fail.
 */
export function resolveMapBin(sample: string, file = 'base_map.bin'): string {
  return path.join(MAP_DATA_ROOT, sample, file);
}

/** True when the corpus root and the given sample's base_map.bin both exist. */
export function hasMapBin(sample: string, file = 'base_map.bin'): boolean {
  const binPath = resolveMapBin(sample, file);
  if (!existsSync(binPath)) return false;
  // Git LFS pointer files are ~130 bytes; real base maps are megabytes.
  return statSync(binPath).size > 1024;
}
