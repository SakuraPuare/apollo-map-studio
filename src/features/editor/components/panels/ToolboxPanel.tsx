import { useMemo, useState } from 'react';
import {
  FaArrowsRotate,
  FaChartSimple,
  FaCompress,
  FaLayerGroup,
  FaRotate,
  FaSliders,
  FaTriangleExclamation,
} from 'react-icons/fa6';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatNumber, t, useTranslation } from '@/i18n';
import {
  collectGeometryStats,
  rederiveEditableGeometryAsync,
  simplifyRoadGeometryAsync,
  type GeometryToolResult,
} from '@/core/toolbox';
import { useLicenseStore } from '@/stores/licenseStore';
import { useMapStore } from '@/stores/mapStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { MapAttributesDialog, useMapAttributesDialogStore } from './MapAttributesDialog';
import { MapMergeDialog, useMapMergeDialogStore } from './MapMergeDialog';

export type BusyTool = 'simplify' | 'derive' | 'overlap';
type ResultTone = 'ok' | 'warn' | 'error';

export interface ToolResultMessage {
  tone: ResultTone;
  title: string;
  detail: string;
}

const DEFAULT_TOLERANCE_METERS = '0.25';

type EditLock = 'rendering' | 'readOnly' | null;

interface ToolboxPanelViewProps {
  stats: ReturnType<typeof collectGeometryStats>;
  toleranceMeters: string;
  busyTool: BusyTool | null;
  result: ToolResultMessage | null;
  editLock?: EditLock;
  onToleranceMetersChange: (value: string) => void;
  onSimplify: (toleranceMeters: number) => void;
  onRederive: () => void;
  onOverlap: () => void;
  onOpenAttributes: () => void;
  onOpenMerge?: () => void;
}

export function ToolboxPanel() {
  const entities = useMapStore((s) => s.entities);
  const stats = useMemo(() => collectGeometryStats(entities), [entities]);
  const [toleranceMeters, setToleranceMeters] = useState(DEFAULT_TOLERANCE_METERS);
  const [busyTool, setBusyTool] = useState<BusyTool | null>(null);
  const [result, setResult] = useState<ToolResultMessage | null>(null);
  const editBlocked = useTaskProgressStore((s) => s.activeTask?.blocksEditing === true);
  const licenseInitialized = useLicenseStore((s) => s.initialized);
  const canEdit = useLicenseStore((s) => s.state.canEdit);
  const editLock: EditLock = editBlocked
    ? 'rendering'
    : licenseInitialized && !canEdit
      ? 'readOnly'
      : null;

  return (
    <>
      <ToolboxPanelView
        stats={stats}
        toleranceMeters={toleranceMeters}
        busyTool={busyTool}
        result={result}
        editLock={editLock}
        onToleranceMetersChange={setToleranceMeters}
        onSimplify={(tolerance) => void runSimplify(tolerance, setBusyTool, setResult)}
        onRederive={() => void runRederive(setBusyTool, setResult)}
        onOverlap={() => void runOverlap(setBusyTool, setResult)}
        onOpenAttributes={() => useMapAttributesDialogStore.getState().openDialog()}
        onOpenMerge={() => useMapMergeDialogStore.getState().openDialog()}
      />
      <MapAttributesDialog />
      <MapMergeDialog />
    </>
  );
}

export function ToolboxPanelView({
  stats,
  toleranceMeters,
  busyTool,
  result,
  editLock = null,
  onToleranceMetersChange,
  onSimplify,
  onRederive,
  onOverlap,
  onOpenAttributes,
  onOpenMerge,
}: ToolboxPanelViewProps) {
  const { t } = useTranslation();
  const parsedTolerance = Number(toleranceMeters);
  const toleranceValid = Number.isFinite(parsedTolerance) && parsedTolerance > 0;
  const disabled = busyTool !== null || editLock !== null;

  return (
    <ScrollArea className="h-full min-w-0 bg-zinc-950/60 text-xs text-zinc-300 @container">
      <ToolboxStatsHeader stats={stats} />
      {editLock && <ToolboxEditLockNotice editLock={editLock} />}

      <ToolSection title={t('panels.toolbox.section.simplify')}>
        <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-end gap-2 @max-[260px]:grid-cols-1">
          <label className="min-w-0">
            <span className="mb-1 block text-[10px] text-zinc-500">
              {t('panels.toolbox.tolerance.label')}
            </span>
            <input
              type="range"
              min="0.01"
              max="5"
              step="0.01"
              value={toleranceValid ? parsedTolerance : 0.25}
              disabled={disabled}
              onChange={(event) => onToleranceMetersChange(event.target.value)}
              className="w-full min-w-0 accent-cyan-400"
            />
          </label>
          <input
            type="number"
            aria-label={t('panels.toolbox.tolerance.aria')}
            min="0.01"
            max="100"
            step="0.05"
            value={toleranceMeters}
            disabled={disabled}
            onChange={(event) => onToleranceMetersChange(event.target.value)}
            className="h-7 w-full min-w-0 rounded border border-white/10 bg-zinc-900 px-2 text-right font-mono text-[11px] text-zinc-200 outline-none focus:border-cyan-400/60"
          />
        </div>
        <ToolButton
          icon={<FaCompress className="size-3.5" />}
          label={
            busyTool === 'simplify'
              ? t('panels.toolbox.action.processing')
              : t('panels.toolbox.action.applySimplify')
          }
          disabled={disabled || !toleranceValid}
          onClick={() => onSimplify(parsedTolerance)}
        />
      </ToolSection>

      <ToolSection title={t('panels.toolbox.section.geometry')}>
        <div className="grid grid-cols-1 gap-2">
          <ToolButton
            icon={<FaRotate className="size-3.5" />}
            label={
              busyTool === 'derive'
                ? t('panels.toolbox.action.processing')
                : t('panels.toolbox.action.rederive')
            }
            disabled={disabled}
            onClick={onRederive}
          />
          <ToolButton
            icon={<FaArrowsRotate className="size-3.5" />}
            label={
              busyTool === 'overlap'
                ? t('panels.toolbox.action.processing')
                : t('panels.toolbox.action.overlap')
            }
            disabled={disabled}
            onClick={onOverlap}
          />
        </div>
      </ToolSection>

      <ToolSection title={t('panels.toolbox.section.attributes')}>
        <ToolButton
          icon={<FaSliders className="size-3.5" />}
          label={t('panels.toolbox.attributes.open')}
          testId="toolbox-map-attributes"
          disabled={disabled}
          onClick={onOpenAttributes}
        />
      </ToolSection>

      <ToolSection title={t('panels.toolbox.section.merge')}>
        <ToolButton
          icon={<FaLayerGroup className="size-3.5" />}
          label={t('panels.toolbox.merge.open')}
          testId="toolbox-map-merge"
          disabled={disabled}
          onClick={() => onOpenMerge?.()}
        />
      </ToolSection>

      {result && (
        <div className="p-3">
          <ResultStrip message={result} />
        </div>
      )}
    </ScrollArea>
  );
}

function ToolboxEditLockNotice({ editLock }: { editLock: Exclude<EditLock, null> }) {
  const { t } = useTranslation();
  return (
    <div className="mx-3 mb-2 min-w-0 break-words rounded border border-amber-400/20 bg-amber-400/10 px-2.5 py-1.5 text-[10px] leading-4 text-amber-200/90">
      {t(
        editLock === 'rendering'
          ? 'panels.toolbox.notice.rendering'
          : 'panels.toolbox.notice.readOnly',
      )}
    </div>
  );
}

function ToolboxStatsHeader({ stats }: { stats: ToolboxPanelViewProps['stats'] }) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0 border-b border-white/[0.07] p-3">
      <div className="mb-2 flex min-w-0 items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        <FaChartSimple className="size-3.5 shrink-0" />
        <span className="min-w-0 truncate">{t('panels.toolbox.title')}</span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-1.5">
        <Metric label={t('panels.toolbox.metric.entities')} value={stats.entityCount} />
        <Metric label={t('panels.toolbox.metric.curves')} value={stats.curveCount} />
        <Metric label={t('panels.toolbox.metric.points')} value={stats.pointCount} />
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  useTranslation();
  return (
    <div className="min-w-0 rounded border border-white/[0.07] bg-white/[0.03] px-2 py-1.5">
      <div className="mb-1 truncate text-[10px] leading-none text-zinc-500">{label}</div>
      <div className="truncate font-mono text-sm leading-none text-cyan-300">
        {formatNumber(value)}
      </div>
    </div>
  );
}

function ToolSection({ title, children }: { title: string; children: React.ReactNode }) {
  useTranslation();
  return (
    <section className="min-w-0 border-b border-white/[0.07] p-3">
      <div className="mb-2 break-words text-[10px] font-mono uppercase tracking-widest text-zinc-500">
        {title}
      </div>
      <div className="min-w-0 space-y-2">{children}</div>
    </section>
  );
}

function ToolButton({
  icon,
  label,
  disabled,
  onClick,
  testId,
}: {
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  onClick: () => void;
  testId?: string;
}) {
  useTranslation();
  return (
    // text-zinc-600 only applies in the disabled state, where the background
    // is also overridden to bg-white/[0.03] — the gray text never sits on the
    // cyan background. The rule can't reason about the disabled: class pair.
    // react-doctor-disable-next-line react-doctor/no-gray-on-colored-background
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
      className="flex h-8 w-full min-w-0 items-center justify-center gap-2 rounded border border-cyan-400/20 bg-cyan-400/10 px-2 text-[11px] font-medium text-cyan-200 transition-colors hover:border-cyan-300/40 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/[0.03] disabled:text-zinc-600"
    >
      {icon}
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

function ResultStrip({ message }: { message: ToolResultMessage }) {
  useTranslation();
  const toneClass =
    message.tone === 'error'
      ? 'border-red-400/20 bg-red-400/10 text-red-200'
      : message.tone === 'warn'
        ? 'border-amber-400/20 bg-amber-400/10 text-amber-200'
        : 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200';

  return (
    <div className={`min-w-0 break-words rounded border px-3 py-2 ${toneClass}`}>
      <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium">
        {message.tone !== 'ok' && <FaTriangleExclamation className="size-3.5 shrink-0" />}
        <span className="min-w-0 break-words">{message.title}</span>
      </div>
      <div className="mt-1 break-words text-[11px] leading-4 text-zinc-400">{message.detail}</div>
    </div>
  );
}

interface ToolProgressUpdate {
  progress: number;
  processed?: number;
  total?: number;
}

type ToolProgressReporter = (update: ToolProgressUpdate) => void;

function reportPhaseProgress(
  start: number,
  span: number,
  processed: number,
  total: number,
  report: ToolProgressReporter,
): void {
  const ratio = total > 0 ? processed / total : 1;
  report({ progress: start + span * ratio, processed, total });
}

function lockedResult(lock: 'rendering' | 'readOnly'): ToolResultMessage {
  return {
    tone: 'warn',
    title: t('panels.toolbox.result.lockedTitle'),
    detail: t(
      lock === 'rendering' ? 'panels.toolbox.notice.rendering' : 'panels.toolbox.notice.readOnly',
    ),
  };
}

function staleResult(): ToolResultMessage {
  return {
    tone: 'warn',
    title: t('panels.toolbox.result.staleTitle'),
    detail: t('panels.toolbox.result.staleDetail'),
  };
}

async function runSimplify(
  toleranceMeters: number,
  setBusyTool: (tool: BusyTool | null) => void,
  setResult: (message: ToolResultMessage) => void,
) {
  await runTool('simplify', setBusyTool, setResult, async (report) => {
    const title = t('panels.toolbox.result.simplifyTitle');
    const entities = useMapStore.getState().entities;
    const result = await simplifyRoadGeometryAsync(entities, {
      toleranceMeters,
      onProgress: ({ processed, total }) =>
        reportPhaseProgress(0.05, 0.55, processed, total, report),
    });
    const totalEntities = result.before.entityCount;
    if (result.changes.size === 0) {
      report({ progress: 1, processed: totalEntities, total: totalEntities });
      return formatGeometryResult(title, result, 0);
    }
    const changed = await useMapStore.getState().applyEntitiesAsync(result.changes, {
      preserveDerived: true,
      onProgress: (fraction) =>
        report({
          progress: 0.6 + 0.4 * fraction,
          processed: totalEntities,
          total: totalEntities,
        }),
    });
    report({ progress: 1, processed: totalEntities, total: totalEntities });
    if (changed === 'stale') return staleResult();
    if (changed === 'blocked') return lockedResult('readOnly');
    return formatGeometryResult(title, result, changed);
  });
}

async function runRederive(
  setBusyTool: (tool: BusyTool | null) => void,
  setResult: (message: ToolResultMessage) => void,
) {
  await runTool('derive', setBusyTool, setResult, async (report) => {
    const entities = useMapStore.getState().entities;
    let totalEntities = 0;
    const result = await rederiveEditableGeometryAsync(entities, {
      onProgress: ({ processed, total }) => {
        totalEntities = total;
        reportPhaseProgress(0.05, 0.5, processed, total, report);
      },
    });
    if (result.changes.size === 0) {
      report({ progress: 1, processed: totalEntities, total: totalEntities });
      return {
        tone: 'warn',
        title: t('panels.toolbox.result.deriveTitle'),
        detail: t('panels.toolbox.result.deriveNoChanges'),
      };
    }
    const changed = await useMapStore.getState().applyEntitiesAsync(result.changes, {
      onProgress: (fraction) =>
        report({
          progress: 0.55 + 0.45 * fraction,
          processed: totalEntities,
          total: totalEntities,
        }),
    });
    report({ progress: 1, processed: totalEntities, total: totalEntities });
    if (changed === 'stale') return staleResult();
    if (changed === 'blocked') return lockedResult('readOnly');
    return {
      tone: changed > 0 ? 'ok' : 'warn',
      title: t('panels.toolbox.result.deriveTitle'),
      detail:
        changed > 0
          ? t('panels.toolbox.result.deriveUpdated', { entities: formatNumber(changed) })
          : t('panels.toolbox.result.deriveNoChanges'),
    };
  });
}

async function runOverlap(
  setBusyTool: (tool: BusyTool | null) => void,
  setResult: (message: ToolResultMessage) => void,
) {
  await runTool('overlap', setBusyTool, setResult, async (report) => {
    const entities = useMapStore.getState().entities;
    if (entities.size === 0) {
      report({ progress: 1 });
      return {
        tone: 'warn',
        title: t('panels.toolbox.result.overlapTitle'),
        detail: t('panels.toolbox.result.overlapNoEntities'),
      };
    }
    const stats = await useMapStore.getState().recomputeOverlapsAsync({
      onProgress: ({ processed, total }) =>
        reportPhaseProgress(0.05, 0.9, processed, total, report),
    });
    report({ progress: 1 });
    if (!stats) return staleResult();
    return {
      tone: 'ok',
      title: t('panels.toolbox.result.overlapTitle'),
      detail: t('panels.toolbox.result.overlapStats', {
        tested: formatNumber(stats.pairsTested),
        matched: formatNumber(stats.pairsMatched),
        created: formatNumber(stats.overlapsCreated),
        removed: formatNumber(stats.overlapsRemoved),
      }),
    };
  });
}

async function runTool(
  tool: BusyTool,
  setBusyTool: (tool: BusyTool | null) => void,
  setResult: (message: ToolResultMessage) => void,
  operation: (report: ToolProgressReporter) => Promise<ToolResultMessage> | ToolResultMessage,
) {
  const lock = currentEditLock();
  if (lock) {
    setResult(lockedResult(lock));
    return;
  }
  const taskId = `toolbox:${tool}`;
  setBusyTool(tool);
  useTaskProgressStore.getState().beginTask({
    id: taskId,
    label: t('panels.toolbox.task.progressLabel'),
    progress: 0,
    visibleAfterMs: 150,
  });
  let lastReportAt = 0;
  const report: ToolProgressReporter = (update) => {
    const now = performance.now();
    if (update.progress < 1 && now - lastReportAt < 50) return;
    lastReportAt = now;
    useTaskProgressStore.getState().updateTask(taskId, {
      progress: update.progress,
      ...(update.processed !== undefined ? { processed: update.processed } : {}),
      ...(update.total !== undefined ? { total: update.total } : {}),
      ...(update.processed !== undefined && update.total !== undefined
        ? { unit: 'entities' as const }
        : {}),
    });
  };
  await nextFrame();
  try {
    setResult(await operation(report));
  } catch (error) {
    setResult({
      tone: 'error',
      title: t('panels.toolbox.result.errorTitle'),
      detail: error instanceof Error ? error.message : String(error),
    });
  } finally {
    useTaskProgressStore.getState().endTask(taskId);
    setBusyTool(null);
  }
}

function currentEditLock(): EditLock {
  if (useTaskProgressStore.getState().activeTask?.blocksEditing) return 'rendering';
  const license = useLicenseStore.getState();
  if (license.initialized && !license.state.canEdit) return 'readOnly';
  return null;
}

function formatGeometryResult(
  title: string,
  result: GeometryToolResult,
  changedEntities: number,
): ToolResultMessage {
  const removedPoints = result.before.pointCount - result.after.pointCount;
  if (changedEntities === 0 || removedPoints <= 0) {
    return { tone: 'warn', title, detail: t('panels.toolbox.result.noPointsToSimplify') };
  }
  return {
    tone: 'ok',
    title,
    detail: t('panels.toolbox.result.simplifyUpdated', {
      entities: formatNumber(changedEntities),
      before: formatNumber(result.before.pointCount),
      after: formatNumber(result.after.pointCount),
    }),
  };
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
