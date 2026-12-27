import { create } from 'zustand';
import type { ProgressStage, ProgressUnit } from '@/types/progress';

export interface TaskProgress {
  id: string;
  label: string;
  detail?: string;
  progress: number | null;
  stage?: ProgressStage;
  processed?: number;
  total?: number;
  unit?: ProgressUnit;
  /** Estimated seconds remaining, derived from elapsed time and completion ratio. */
  etaSeconds?: number;
  startedAt: number;
  visibleAfterMs: number;
  /** While true, map/scenario edit operations are rejected (view-only mode). */
  blocksEditing?: boolean;
}

export interface TaskProgressPatch {
  label?: string;
  detail?: string;
  progress?: number | null;
  stage?: ProgressStage | null;
  processed?: number | null;
  total?: number | null;
  unit?: ProgressUnit | null;
  etaSeconds?: number | null;
}

interface TaskProgressState {
  activeTask: TaskProgress | null;
}

interface TaskProgressActions {
  beginTask: (task: {
    id: string;
    label: string;
    detail?: string;
    progress?: number | null;
    stage?: ProgressStage;
    processed?: number;
    total?: number;
    unit?: ProgressUnit;
    visibleAfterMs?: number;
    blocksEditing?: boolean;
  }) => void;
  updateTask: (id: string, patch: TaskProgressPatch) => void;
  endTask: (id: string) => void;
}

function setOptional<K extends keyof TaskProgress>(
  target: TaskProgress,
  key: K,
  value: TaskProgress[K] | null | undefined,
): void {
  if (value === null || value === undefined) delete target[key];
  else target[key] = value;
}

/** Estimate remaining seconds from elapsed time and progress in (0, 1). */
export function estimateEtaSeconds(
  startedAt: number,
  now: number,
  progress: number | null,
): number | undefined {
  if (progress === null || !Number.isFinite(progress) || progress <= 0) return undefined;
  if (progress >= 1) return 0;
  const elapsedMs = Math.max(0, now - startedAt);
  if (elapsedMs <= 0) return undefined;
  return Math.max(1, Math.round((elapsedMs * (1 - progress)) / progress / 1000));
}

export const useTaskProgressStore = create<TaskProgressState & TaskProgressActions>((set, get) => ({
  activeTask: null,

  beginTask(task) {
    const startedAt = Date.now();
    const activeTask: TaskProgress = {
      id: task.id,
      label: task.label,
      detail: task.detail,
      progress: clampProgress(task.progress ?? null),
      startedAt,
      visibleAfterMs: task.visibleAfterMs ?? 1000,
    };
    setOptional(activeTask, 'stage', task.stage);
    setOptional(activeTask, 'processed', task.processed);
    setOptional(activeTask, 'total', task.total);
    setOptional(activeTask, 'unit', task.unit);
    setOptional(activeTask, 'blocksEditing', task.blocksEditing);
    set({ activeTask });
  },

  updateTask(id, patch) {
    const active = get().activeTask;
    if (!active || active.id !== id) return;
    const next: TaskProgress = { ...active };
    if (patch.label !== undefined) next.label = patch.label;
    if ('detail' in patch) setOptional(next, 'detail', patch.detail);
    if (patch.progress !== undefined) next.progress = clampProgress(patch.progress);
    if ('stage' in patch) setOptional(next, 'stage', patch.stage);
    if ('processed' in patch) setOptional(next, 'processed', patch.processed);
    if ('total' in patch) setOptional(next, 'total', patch.total);
    if ('unit' in patch) setOptional(next, 'unit', patch.unit);
    if ('etaSeconds' in patch) {
      setOptional(next, 'etaSeconds', patch.etaSeconds);
    } else {
      setOptional(
        next,
        'etaSeconds',
        estimateEtaSeconds(next.startedAt, Date.now(), next.progress),
      );
    }
    set({ activeTask: next });
  },

  endTask(id) {
    const active = get().activeTask;
    if (active?.id === id) set({ activeTask: null });
  },
}));

function clampProgress(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  return Math.min(1, Math.max(0, value));
}
