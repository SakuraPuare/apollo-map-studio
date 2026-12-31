import { useCallback, useRef, useSyncExternalStore } from 'react';
import { estimateEtaSeconds, useTaskProgressStore } from '@/stores/taskProgressStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { formatNumber, useTranslation, type TranslationKey } from '@/i18n';
import type { ProgressStage, ProgressUnit } from '@/types/progress';

const STAGE_KEYS: Record<ProgressStage, TranslationKey> = {
  prepare: 'editor.progress.stage.prepare',
  decode: 'editor.progress.stage.decode',
  project: 'editor.progress.stage.project',
  bridge: 'editor.progress.stage.bridge',
  receive: 'editor.progress.stage.receive',
  apply: 'editor.progress.stage.apply',
  render: 'editor.progress.stage.render',
  export: 'editor.progress.stage.export',
};

const UNIT_KEYS: Record<ProgressUnit, TranslationKey> = {
  entities: 'editor.progress.unit.entities',
  bytes: 'editor.progress.unit.bytes',
  features: 'editor.progress.unit.features',
};

/**
 * Wall clock ticking every 100 ms while a task is active. Modeled as an
 * external store keyed only on the task boundary (`startedAt`): progress ticks
 * replace `activeTask` identity, and resubscribing on each of those would pile
 * up passive updates into React's nested-update limit (#185).
 */
function useTaskClock(startedAt: number | null): number {
  const nowRef = useRef(Date.now());
  const getSnapshot = useCallback(() => nowRef.current, []);
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (startedAt === null) return () => undefined;
      const tick = () => {
        const next = Date.now();
        if (next === nowRef.current) return;
        nowRef.current = next;
        onStoreChange();
      };
      tick();
      const timer = window.setInterval(tick, 100);
      return () => window.clearInterval(timer);
    },
    [startedAt],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Floating, pointer-transparent progress card. It deliberately has no
 * backdrop and no pointer-events so the map stays pannable/zoomable while a
 * load or render task runs; edit blocking is enforced separately.
 */
export function TaskProgressOverlay() {
  const activeTask = useTaskProgressStore((s) => s.activeTask);
  const projectionDialogPending = useProjDialogStore((s) => s.pending);
  const { t } = useTranslation();
  const taskStartedAt = activeTask?.startedAt ?? null;
  const now = useTaskClock(taskStartedAt);

  if (!activeTask || projectionDialogPending) return null;

  const elapsedMs = now - activeTask.startedAt;
  if (elapsedMs < activeTask.visibleAfterMs) return null;

  const progress = activeTask.progress;
  const pct = progress === null ? null : Math.round(Math.min(1, progress) * 100);
  const eta = estimateEtaSeconds(activeTask.startedAt, now, progress) ?? activeTask.etaSeconds;
  const stageLabel = activeTask.stage ? t(STAGE_KEYS[activeTask.stage]) : null;
  const hasCounts =
    activeTask.processed !== undefined && activeTask.total !== undefined && activeTask.total > 0;
  const unitLabel = activeTask.unit ? t(UNIT_KEYS[activeTask.unit]) : '';

  return (
    <div
      className="pointer-events-none fixed right-2 bottom-8 sm:right-4 sm:bottom-10 z-[100] w-[min(380px,calc(100vw-16px))] sm:w-[min(380px,calc(100vw-32px))]"
      data-testid="task-progress-overlay"
      role="status"
      aria-live="polite"
    >
      <div
        className="pointer-events-none rounded-lg border border-border bg-bg/95 p-2.5 sm:p-3 shadow-2xl backdrop-blur-sm"
        data-testid="task-progress-card"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-fg">{activeTask.label}</div>
            {stageLabel && (
              <div
                className="mt-0.5 truncate text-[11px] text-primary/90"
                data-testid="task-progress-stage"
              >
                {stageLabel}
              </div>
            )}
            {activeTask.detail && (
              <div
                className="mt-0.5 truncate text-[11px] text-fg-muted"
                data-testid="task-progress-detail"
              >
                {activeTask.detail}
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-0.5">
            {pct !== null && (
              <div className="font-mono text-xs text-primary" data-testid="task-progress-percent">
                {pct}%
              </div>
            )}
            {eta !== undefined && eta > 0 && progress !== null && progress < 1 && (
              <div
                className="font-mono text-[10px] text-fg-secondary"
                data-testid="task-progress-eta"
              >
                {t('editor.progress.eta', { seconds: eta })}
              </div>
            )}
          </div>
        </div>

        {hasCounts && (
          <div
            className="mt-1 font-mono text-[10px] text-fg-secondary"
            data-testid="task-progress-counts"
          >
            {t('editor.progress.counts', {
              processed: formatNumber(activeTask.processed!),
              total: formatNumber(activeTask.total!),
              unit: unitLabel,
            })}
          </div>
        )}

        <div className="mt-2 h-1.5 overflow-hidden rounded bg-surface-hover">
          {pct === null ? (
            <div className="h-full w-1/3 animate-[ams-indeterminate_1.1s_ease-in-out_infinite] rounded bg-primary" />
          ) : (
            <div
              className="h-full rounded bg-primary transition-[width] duration-200"
              style={{ width: `${pct}%` }}
            />
          )}
        </div>

        {activeTask.blocksEditing && (
          <div className="mt-1.5 text-[10px] text-fg-muted">{t('editor.progress.viewOnly')}</div>
        )}
      </div>
    </div>
  );
}
