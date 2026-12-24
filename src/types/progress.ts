/**
 * Shared progress vocabulary for long-running map tasks (import, entity
 * bridging, cold-layer rendering, export). Kept in `types/` so the IO worker
 * protocol, application layer, stores, and UI can share it without cycles.
 */

export type ProgressUnit = 'entities' | 'bytes' | 'features';

export type ProgressStage =
  'prepare' | 'decode' | 'project' | 'bridge' | 'receive' | 'apply' | 'render' | 'export';

export interface ProgressDetails {
  stage?: ProgressStage;
  processed?: number;
  total?: number;
  unit?: ProgressUnit;
}
