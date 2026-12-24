import { useState, useCallback, useEffect } from 'react';
import {
  FaCarSide,
  FaFolderOpen,
  FaFloppyDisk,
  FaTrafficLight,
  FaFileCirclePlus,
  FaFilePen,
  FaMap,
  FaXmark,
} from 'react-icons/fa6';
import { clsx } from 'clsx';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTranslation } from '@/i18n';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useOpenDriveStore } from '@/store/openDriveStore';
import { useScenarioStore, type ScenarioSession } from '@/store/scenarioStore';
import { pickAndImportApollo } from '@/application/mapIO';
import {
  closeCurrentScenario,
  formatScenarioLoadMessage,
  loadScenarioFromPicker,
  saveCurrentScenario,
  newScenarioFromUI,
} from '@/io/scenario/scenarioController';
import { obstacleColor } from '@/io/scenario/scenarioFeatures';
import { scenarioDisplayTitle } from '@/io/scenario/display';
import { ScenarioDocumentDialog } from './scenarioDocumentEditor/ScenarioDocumentDialog';
import { ScenarioDiagnosticsList } from './scenarioDocumentEditor/ScenarioDiagnosticsList';
import type { ScenarioFormat, TrafficLightColor } from '@/types/scenario';

function ReferenceMapBar() {
  const { t } = useTranslation();
  const apolloInfo = useApolloMapStore((s) => s.info);
  const openDriveFilename = useOpenDriveStore((s) => s.filename);
  const openDriveProj = useOpenDriveStore((s) => s.projString);
  const projString = useScenarioStore((s) => s.projString);
  const setProjString = useScenarioStore((s) => s.setProjString);
  const [importing, setImporting] = useState(false);
  const mapName = apolloInfo?.filename ?? openDriveFilename;
  const mapProj = apolloInfo?.projString ?? openDriveProj;

  // Keep scenario rendering aligned when a reference map arrives after a manual projection pick.
  useEffect(() => {
    if (!projString && mapProj) setProjString(mapProj);
  }, [projString, mapProj, setProjString]);

  const handleImport = useCallback(async () => {
    setImporting(true);
    try {
      await pickAndImportApollo();
    } finally {
      setImporting(false);
    }
  }, []);

  return (
    <div
      className="flex items-center gap-1.5 border-b border-white/[0.07] px-3 py-1.5 text-[10px] text-zinc-400"
      data-testid="scenario-reference-map"
    >
      <FaMap className="size-3 shrink-0 text-cyan-400/80" aria-hidden="true" />
      {mapName ? (
        <>
          <span className="shrink-0 text-zinc-500">
            {t('panels.scenarioBrowser.referenceMap.label')}
          </span>
          <span
            className="min-w-0 flex-1 truncate text-zinc-300"
            title={
              projString
                ? t('panels.scenarioBrowser.referenceMap.projTitle', { proj: projString })
                : mapName
            }
            data-testid="scenario-reference-map-name"
          >
            {mapName}
          </span>
          {projString && (
            <span className="shrink-0 rounded bg-cyan-500/10 px-1 text-[9px] text-cyan-300">
              PROJ
            </span>
          )}
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1 truncate text-zinc-500">
            {t('panels.scenarioBrowser.referenceMap.none')}
            {projString && ` · ${t('panels.scenarioBrowser.referenceMap.manualProj')}`}
          </span>
          <button
            type="button"
            onClick={() => void handleImport()}
            disabled={importing}
            title={t('panels.scenarioBrowser.referenceMap.importTitle')}
            className="shrink-0 rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-white/10 disabled:opacity-40"
          >
            {t('panels.scenarioBrowser.referenceMap.import')}
          </button>
        </>
      )}
    </div>
  );
}

function Toolbar({
  busy,
  hasActive,
  newFormat,
  onNewFormat,
  onNew,
  onLoad,
  onSave,
}: {
  busy: boolean;
  hasActive: boolean;
  newFormat: ScenarioFormat;
  onNewFormat: (f: ScenarioFormat) => void;
  onNew: () => void;
  onLoad: () => void;
  onSave: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1.5 border-b border-white/[0.07] p-2">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onLoad}
          disabled={busy}
          className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded bg-cyan-600/80 px-2 py-1 text-[11px] font-medium text-white hover:bg-cyan-600 disabled:opacity-50"
        >
          <FaFolderOpen className="size-3 shrink-0" />
          <span className="truncate">
            {busy
              ? t('panels.scenarioBrowser.toolbar.loading')
              : t('panels.scenarioBrowser.toolbar.openScenario')}
          </span>
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!hasActive}
          className="flex shrink-0 items-center gap-1.5 rounded bg-white/10 px-2 py-1 text-[11px] hover:bg-white/15 disabled:opacity-40"
        >
          <FaFloppyDisk className="size-3" />
          {t('panels.scenarioBrowser.toolbar.export')}
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onNew}
          className="flex shrink-0 items-center gap-1.5 rounded bg-white/10 px-2 py-1 text-[11px] hover:bg-white/15"
          title={t('panels.scenarioBrowser.toolbar.newTitle')}
        >
          <FaFileCirclePlus className="size-3" />
          {t('panels.scenarioBrowser.toolbar.new')}
        </button>
        <select
          aria-label={t('panels.scenarioBrowser.toolbar.formatLabel')}
          value={newFormat}
          onChange={(e) => onNewFormat(e.target.value as ScenarioFormat)}
          className="min-w-0 flex-1 rounded border border-white/10 bg-zinc-800/50 p-1 text-[10px] text-zinc-300 focus:border-cyan-500/50 focus:outline-none"
          title={t('panels.scenarioBrowser.toolbar.formatLabel')}
        >
          <option value="openscenario">openscenario</option>
          <option value="classic">classic</option>
        </select>
      </div>
    </div>
  );
}

export function ScenarioBrowser() {
  const { t } = useTranslation();
  const current = useScenarioStore((s) => s.current);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [newFormat, setNewFormat] = useState<ScenarioFormat>('openscenario');
  const [documentOpen, setDocumentOpen] = useState(false);
  const notice = useScenarioStore((s) => s.notice);
  const setNotice = useScenarioStore((s) => s.setNotice);

  const handleLoad = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    setNotice(null);
    try {
      const result = await loadScenarioFromPicker();
      if (!result) return;
      setMessage(formatScenarioLoadMessage(result, t));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('panels.scenarioBrowser.error.loadFailed'));
    } finally {
      setBusy(false);
    }
  }, [setNotice, t]);

  const handleNew = useCallback(async () => {
    setMessage(null);
    setNotice(null);
    try {
      if (await newScenarioFromUI(newFormat)) {
        setMessage(t('panels.scenarioBrowser.message.created', { format: newFormat }));
      }
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : t('panels.scenarioBrowser.error.createFailed'),
      );
    }
  }, [newFormat, setNotice, t]);

  const handleSave = useCallback(() => {
    setNotice(null);
    if (saveCurrentScenario()) setMessage(t('panels.scenarioBrowser.message.exported'));
    else setMessage(t('panels.scenarioBrowser.message.nothingToExport'));
  }, [setNotice, t]);

  const handleClose = useCallback(() => {
    if (!closeCurrentScenario()) return;
    setMessage(null);
    setNotice(null);
    setDocumentOpen(false);
  }, [setNotice]);

  const displayedMessage = message ?? notice;

  return (
    <div className="flex h-full flex-col bg-zinc-950/60 text-xs text-zinc-300">
      <ReferenceMapBar />
      <Toolbar
        busy={busy}
        hasActive={!!current}
        newFormat={newFormat}
        onNewFormat={setNewFormat}
        onNew={handleNew}
        onLoad={handleLoad}
        onSave={handleSave}
      />

      {displayedMessage && (
        <div
          role="status"
          aria-live="polite"
          data-testid="scenario-notice"
          className="border-b border-white/[0.07] px-3 py-1.5 text-[10px] text-zinc-400"
        >
          {displayedMessage}
        </div>
      )}

      {current ? (
        <ScrollArea className="flex-1">
          <ScenarioSummary
            entry={current}
            onEditDocument={() => setDocumentOpen(true)}
            onClose={handleClose}
          />
          {current.diagnostics && current.diagnostics.length > 0 && (
            <div className="border-b border-white/[0.07] p-2">
              <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                {t('panels.scenarioBrowser.diagnostics.heading', {
                  count: current.diagnostics.length,
                })}
              </div>
              <ScenarioDiagnosticsList diagnostics={current.diagnostics} />
            </div>
          )}
          <ObstacleList />
          <TrafficLightList />
        </ScrollArea>
      ) : (
        <div className="flex-1 px-3 py-8 text-center text-[11px] text-zinc-600">
          <div>{t('panels.scenarioBrowser.emptyHint')}</div>
          <div className="mt-2 text-[10px] text-zinc-700">
            {t('panels.scenarioBrowser.emptyHintSecondary')}
          </div>
        </div>
      )}

      {documentOpen && current && (
        <ScenarioDocumentDialog open onClose={() => setDocumentOpen(false)} />
      )}
    </div>
  );
}

function ScenarioSummary({
  entry,
  onEditDocument,
  onClose,
}: {
  entry: ScenarioSession;
  onEditDocument: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const title = scenarioDisplayTitle(entry.doc.raw, entry.filename);
  return (
    <section
      data-testid="scenario-summary"
      data-dirty={entry.dirty ? 'true' : 'false'}
      className="border-b border-white/[0.07] p-3"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {entry.dirty && (
              <span
                aria-hidden="true"
                title={t('panels.scenarioBrowser.dirty.title')}
                data-testid="scenario-dirty-dot"
                className="size-1.5 shrink-0 rounded-full bg-amber-400"
              />
            )}
            <span
              data-testid="scenario-title"
              className="truncate text-[12px] font-medium text-zinc-100"
              title={title}
            >
              {title}
            </span>
            {entry.sourceKind === 'xosc' && (
              <span className="shrink-0 rounded bg-violet-500/20 px-1 text-[9px] text-violet-300">
                xosc
              </span>
            )}
          </div>
          <div
            data-testid="scenario-filename"
            className="mt-0.5 truncate text-[10px] text-zinc-500"
            title={entry.filename}
          >
            {entry.filename}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-400">
            <span className="flex items-center gap-1">
              <FaCarSide className="size-2.5" aria-hidden="true" />
              {t('panels.scenarioBrowser.summary.obstacles')} {entry.doc.obstacles.length}
            </span>
            <span className="flex items-center gap-1">
              <FaTrafficLight className="size-2.5" aria-hidden="true" />
              {t('panels.scenarioBrowser.summary.trafficLights')} {entry.doc.trafficLights.length}
            </span>
            {entry.dirty && (
              <span className="text-amber-300">{t('panels.scenarioBrowser.summary.unsaved')}</span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('panels.scenarioBrowser.summary.closeScenario')}
          title={t('panels.scenarioBrowser.summary.closeScenario')}
          className="shrink-0 rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-300"
        >
          <FaXmark className="size-3" />
        </button>
      </div>
      <button
        type="button"
        data-testid="scenario-edit-document"
        onClick={onEditDocument}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded bg-cyan-600/80 px-2 py-1 text-[11px] font-medium text-white hover:bg-cyan-600"
      >
        <FaFilePen className="size-3" aria-hidden="true" />
        {t('panels.scenarioBrowser.summary.editDocument')}
      </button>
    </section>
  );
}

function ObstacleList() {
  const { t } = useTranslation();
  const doc = useScenarioStore((s) => s.current?.doc);
  const selectedUid = useScenarioStore((s) => s.selectedObstacleUid);
  const selectObstacle = useScenarioStore((s) => s.selectObstacle);
  if (!doc || doc.obstacles.length === 0) return null;

  return (
    <div className="border-b border-white/[0.07]">
      <div className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        {t('panels.scenarioBrowser.obstacles.heading', { count: doc.obstacles.length })}
      </div>
      <ul className="pb-2">
        {doc.obstacles.map((ob) => (
          <li key={ob.uid}>
            <button
              type="button"
              aria-current={ob.uid === selectedUid}
              onClick={() => selectObstacle(ob.uid === selectedUid ? null : ob.uid)}
              className={clsx(
                'flex w-full items-center gap-2 px-3 py-1 text-left hover:bg-white/[0.04]',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60',
                ob.uid === selectedUid && 'bg-cyan-500/10',
              )}
            >
              <span
                className="size-2 shrink-0 rounded-sm"
                style={{ backgroundColor: obstacleColor(ob.kind) }}
              />
              <span className="truncate text-[11px]">
                {ob.name} · {ob.kind}
              </span>
              {ob.moving && (
                <span className="ml-auto text-[9px] text-zinc-600">
                  {t('panels.scenarioBrowser.movingBadge')}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const LIGHT_COLOR_CLASS: Record<TrafficLightColor, string> = {
  RED: 'bg-red-500',
  GREEN: 'bg-emerald-400',
  YELLOW: 'bg-amber-400',
};

function TrafficLightList() {
  const { t } = useTranslation();
  const doc = useScenarioStore((s) => s.current?.doc);
  const selectedUid = useScenarioStore((s) => s.selectedTrafficLightUid);
  const selectTrafficLight = useScenarioStore((s) => s.selectTrafficLight);
  if (!doc || doc.trafficLights.length === 0) return null;

  return (
    <div className="border-b border-white/[0.07]">
      <div className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        {t('panels.scenarioBrowser.trafficLights.heading', {
          count: doc.trafficLights.length,
        })}
      </div>
      <ul className="pb-2">
        {doc.trafficLights.map((tl) => (
          <li key={tl.uid}>
            <button
              type="button"
              aria-current={tl.uid === selectedUid}
              onClick={() => selectTrafficLight(tl.uid === selectedUid ? null : tl.uid)}
              className={clsx(
                'flex w-full items-center gap-2 px-3 py-1 text-left hover:bg-white/[0.04]',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60',
                tl.uid === selectedUid && 'bg-cyan-500/10',
              )}
            >
              <span
                className={clsx('size-2 shrink-0 rounded-full', LIGHT_COLOR_CLASS[tl.initialColor])}
                aria-hidden="true"
              />
              <span className="truncate text-[11px]">{tl.signalId || tl.uid}</span>
              <span className="ml-auto text-[9px] text-zinc-600">
                {tl.triggerType}
                {tl.triggerValue !== undefined ? ` ${tl.triggerValue}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
