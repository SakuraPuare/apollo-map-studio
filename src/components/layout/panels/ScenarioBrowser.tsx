import { useState, useCallback, useEffect } from 'react';
import {
  FaCarSide,
  FaFolderOpen,
  FaFloppyDisk,
  FaTrash,
  FaTrafficLight,
  FaFileCirclePlus,
  FaMap,
} from 'react-icons/fa6';
import { clsx } from 'clsx';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTranslation } from '@/i18n';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useOpenDriveStore } from '@/store/openDriveStore';
import { useScenarioStore } from '@/store/scenarioStore';
import { pickAndImportApollo } from '@/application/mapIO';
import {
  loadScenariosFromPicker,
  saveActiveScenario,
  newScenarioFromUI,
} from '@/io/scenario/scenarioController';
import { obstacleColor } from '@/io/scenario/scenarioFeatures';
import { ScenarioDocumentEditor } from './scenarioDocumentEditor/ScenarioDocumentEditor';
import { ScenarioDiagnosticsList } from './scenarioDocumentEditor/ScenarioDiagnosticsList';
import type { ScenarioFormat } from '@/types/scenario';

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
  const loaded = useScenarioStore((s) => s.loaded);
  const activeKey = useScenarioStore((s) => s.activeKey);
  const setActive = useScenarioStore((s) => s.setActive);
  const removeLoaded = useScenarioStore((s) => s.removeLoaded);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [newFormat, setNewFormat] = useState<ScenarioFormat>('openscenario');
  const [view, setView] = useState<'list' | 'document'>('list');
  const notice = useScenarioStore((s) => s.notice);
  const setNotice = useScenarioStore((s) => s.setNotice);
  const setDocumentValue = useScenarioStore((s) => s.setDocumentValue);
  const deleteDocumentValue = useScenarioStore((s) => s.deleteDocumentValue);
  const activeEntry = loaded.find((l) => l.key === activeKey);

  const handleLoad = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    setNotice(null);
    try {
      const result = await loadScenariosFromPicker();
      if (!result) return;
      const parts = [
        t(
          result.loaded === 1
            ? 'panels.scenarioBrowser.message.loadedOne'
            : 'panels.scenarioBrowser.message.loadedMany',
          { loaded: result.loaded },
        ),
      ];
      if (result.failed.length > 0) {
        parts.push(
          t(
            result.failed.length === 1
              ? 'panels.scenarioBrowser.message.failedOne'
              : 'panels.scenarioBrowser.message.failedMany',
            { failed: result.failed.length },
          ),
        );
      }
      if (result.diagnostics > 0) {
        parts.push(
          t(
            result.diagnostics === 1
              ? 'panels.scenarioBrowser.message.diagnosticsOne'
              : 'panels.scenarioBrowser.message.diagnosticsMany',
            { diagnostics: result.diagnostics },
          ),
        );
      }
      setMessage(parts.join(t('panels.scenarioBrowser.message.separator')));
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
    if (saveActiveScenario()) setMessage(t('panels.scenarioBrowser.message.exported'));
    else setMessage(t('panels.scenarioBrowser.message.nothingToExport'));
  }, [setNotice, t]);

  const displayedMessage = message ?? notice;

  return (
    <div className="flex h-full flex-col bg-zinc-950/60 text-xs text-zinc-300">
      <ReferenceMapBar />
      <Toolbar
        busy={busy}
        hasActive={!!activeKey}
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

      <div
        className="flex border-b border-white/[0.07] text-[10px]"
        role="tablist"
        aria-label={t('panels.scenarioBrowser.tabs.aria')}
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === 'list'}
          onClick={() => setView('list')}
          className={clsx(
            'flex-1 px-2 py-1.5 text-center',
            view === 'list'
              ? 'bg-cyan-500/10 text-cyan-300'
              : 'text-zinc-400 hover:bg-white/[0.04]',
          )}
        >
          {t('panels.scenarioBrowser.tabs.list')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'document'}
          disabled={!activeEntry}
          onClick={() => setView('document')}
          className={clsx(
            'flex-1 px-2 py-1.5 text-center disabled:opacity-40',
            view === 'document'
              ? 'bg-cyan-500/10 text-cyan-300'
              : 'text-zinc-400 hover:bg-white/[0.04]',
          )}
        >
          {t('panels.scenarioBrowser.tabs.document')}
        </button>
      </div>

      {view === 'document' && activeEntry ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {activeEntry.diagnostics && activeEntry.diagnostics.length > 0 && (
            <div className="max-h-40 overflow-auto border-b border-white/[0.07] p-2">
              <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                {t('panels.scenarioBrowser.diagnostics.heading', {
                  count: activeEntry.diagnostics.length,
                })}
              </div>
              <ScenarioDiagnosticsList diagnostics={activeEntry.diagnostics} />
            </div>
          )}
          <div className="min-h-0 flex-1">
            <ScenarioDocumentEditor
              raw={activeEntry.doc.raw}
              onSetValue={setDocumentValue}
              onDeleteValue={deleteDocumentValue}
            />
          </div>
        </div>
      ) : (
        <ScrollArea className="flex-1">
          {loaded.length === 0 ? (
            <div className="px-3 py-8 text-center text-[11px] text-zinc-600">
              <div>{t('panels.scenarioBrowser.emptyHint')}</div>
              <div className="mt-2 text-[10px] text-zinc-700">
                {t('panels.scenarioBrowser.emptyHintSecondary')}
              </div>
            </div>
          ) : (
            <ul className="py-1">
              {loaded.map((entry) => (
                <ScenarioRow
                  key={entry.key}
                  entryKey={entry.key}
                  filename={entry.filename}
                  active={entry.key === activeKey}
                  obstacleCount={entry.doc.obstacles.length}
                  trafficLightCount={entry.doc.trafficLights.length}
                  diagnosticCount={entry.diagnostics?.length ?? 0}
                  sourceKind={entry.sourceKind}
                  dirty={entry.dirty}
                  onSelect={setActive}
                  onRemove={removeLoaded}
                />
              ))}
            </ul>
          )}
          <ObstacleList />
        </ScrollArea>
      )}
    </div>
  );
}

interface ScenarioRowProps {
  entryKey: string;
  filename: string;
  active: boolean;
  obstacleCount: number;
  trafficLightCount: number;
  diagnosticCount: number;
  sourceKind?: 'json' | 'xosc';
  dirty?: boolean;
  onSelect: (key: string) => void;
  onRemove: (key: string) => void;
}

function ScenarioRow({
  entryKey,
  filename,
  active,
  obstacleCount,
  trafficLightCount,
  diagnosticCount,
  sourceKind,
  dirty,
  onSelect,
  onRemove,
}: ScenarioRowProps) {
  const { t } = useTranslation();
  return (
    <li
      className={clsx(
        'group flex items-center gap-2 pr-2 hover:bg-white/[0.04]',
        active && 'bg-cyan-500/10',
      )}
    >
      <button
        type="button"
        aria-current={active}
        data-dirty={dirty ? 'true' : 'false'}
        onClick={() => onSelect(entryKey)}
        className="flex min-w-0 flex-1 items-center gap-2 px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60"
      >
        {dirty && (
          <span
            aria-hidden="true"
            title={t('panels.scenarioBrowser.dirty.title')}
            data-testid="scenario-dirty-dot"
            className="size-1.5 shrink-0 rounded-full bg-amber-400"
          />
        )}
        <span
          className={clsx('truncate text-[11px]', active ? 'text-cyan-300' : 'text-zinc-300')}
          title={filename}
        >
          {filename}
        </span>
        <span className="ml-auto flex items-center gap-1.5 text-[10px] text-zinc-500">
          {sourceKind === 'xosc' && (
            <span className="rounded bg-violet-500/20 px-1 text-[9px] text-violet-300">xosc</span>
          )}
          {diagnosticCount > 0 && (
            <span
              className="rounded bg-amber-500/20 px-1 text-[9px] text-amber-300"
              title={t('panels.scenarioBrowser.diagnostics.badgeTitle')}
            >
              {diagnosticCount}
            </span>
          )}
          <FaCarSide className="size-2.5" />
          {obstacleCount}
          <FaTrafficLight className="size-2.5" />
          {trafficLightCount}
        </span>
      </button>
      <button
        type="button"
        onClick={() => onRemove(entryKey)}
        className="opacity-0 transition-opacity focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-400/60 group-hover:opacity-100"
        title={t('panels.scenarioBrowser.remove.title')}
        aria-label={t('panels.scenarioBrowser.remove.aria', { filename })}
      >
        <FaTrash className="size-2.5 text-zinc-500 hover:text-red-400" />
      </button>
    </li>
  );
}

function ObstacleList() {
  const { t } = useTranslation();
  const activeKey = useScenarioStore((s) => s.activeKey);
  const loaded = useScenarioStore((s) => s.loaded);
  const selectedUid = useScenarioStore((s) => s.selectedObstacleUid);
  const selectObstacle = useScenarioStore((s) => s.selectObstacle);
  const doc = loaded.find((l) => l.key === activeKey)?.doc;
  if (!doc || doc.obstacles.length === 0) return null;

  return (
    <div className="border-t border-white/[0.07]">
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
