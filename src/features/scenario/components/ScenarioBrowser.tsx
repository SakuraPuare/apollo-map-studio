import { useCallback, useMemo } from 'react';
import { FaCarSide, FaTrafficLight, FaMap, FaXmark } from 'react-icons/fa6';
import { clsx } from 'clsx';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTranslation } from '@/i18n';
import { makeProjection } from '@/io/proto/projection';
import { scenarioBoundsLngLat } from '@/io/scenario/scenarioProjection';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { useScenarioStore, type ScenarioSession } from '@/stores/scenarioStore';
import {
  closeCurrentScenario,
  describeLoadedMap,
  describeScenarioMapDeclaration,
  referenceMapStatus,
} from '@/io/scenario/scenarioController';
import type { ReferenceMapStatus, ScenarioMapDeclaration } from '@/io/scenario/scenarioController';
import { obstacleColor } from '@/io/scenario/scenarioFeatures';
import { scenarioDisplayTitle } from '@/io/scenario/display';
import { ScenarioPropertiesEditor } from './scenarioDocumentEditor/ScenarioPropertiesEditor';
import { ScenarioDiagnosticsList } from './scenarioDocumentEditor/ScenarioDiagnosticsList';
import type { TrafficLightColor } from '@/types/scenario';

const REFERENCE_MAP_STATUS_LABEL = {
  match: 'panels.scenarioBrowser.referenceMap.match',
  mismatch: 'panels.scenarioBrowser.referenceMap.mismatch',
  unloaded: 'panels.scenarioBrowser.referenceMap.notLoaded',
  unknown: 'panels.scenarioBrowser.referenceMap.unknown',
} as const;

function ReferenceMapDeclaration({
  declared,
  status,
}: {
  declared: ScenarioMapDeclaration;
  status: ReferenceMapStatus;
}) {
  const { t } = useTranslation();
  const declaredText = declared.mapDir ?? declared.mapId;
  if (!declaredText) return null;
  const declaredTitle = [declared.mapDir, declared.mapId ? `mapId: ${declared.mapId}` : null]
    .filter((part): part is string => Boolean(part))
    .join(' · ');
  const statusText = status === 'undeclared' ? null : t(REFERENCE_MAP_STATUS_LABEL[status]);

  return (
    <div className="flex min-w-0 basis-full items-center gap-x-1.5">
      <span className="shrink-0 text-zinc-500">
        {t('panels.scenarioBrowser.referenceMap.declared')}
      </span>
      <span
        className="min-w-0 flex-1 truncate text-zinc-300"
        title={declaredTitle}
        data-testid="scenario-reference-map-declared"
      >
        {declaredText}
      </span>
      {statusText && (
        <span
          className={clsx(
            'shrink-0 rounded px-1 text-[9px]',
            status === 'match'
              ? 'bg-emerald-500/15 text-emerald-300'
              : 'bg-amber-500/15 text-amber-300',
          )}
          data-testid="scenario-reference-map-status"
          data-status={status}
        >
          {statusText}
        </span>
      )}
    </div>
  );
}

function ReferenceMapBar() {
  const { t } = useTranslation();
  const apolloInfo = useApolloMapStore((s) => s.info);
  const apolloHeader = useApolloMapStore((s) => s.header);
  const apolloBounds = useApolloMapStore((s) => s.bounds);
  const openDriveFilename = useOpenDriveStore((s) => s.filename);
  const openDriveProj = useOpenDriveStore((s) => s.projString);
  const projString = useScenarioStore((s) => s.projString);
  const current = useScenarioStore((s) => s.current);
  const loaded = describeLoadedMap(apolloInfo, apolloHeader, openDriveFilename);
  const declared = describeScenarioMapDeclaration(current?.doc);
  const scenarioBounds = useMemo(() => {
    if (!current?.doc || !projString) return null;
    try {
      return scenarioBoundsLngLat(makeProjection(projString), current.doc);
    } catch {
      return null;
    }
  }, [current?.doc, projString]);
  const status = referenceMapStatus(loaded, declared, {
    scenarioProjString: projString,
    loadedProjString: apolloInfo?.projString ?? openDriveProj,
    scenarioBounds,
    mapBounds: apolloBounds,
  });
  const mapName = loaded?.filename ?? null;

  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-white/[0.07] px-3 py-1.5 text-[10px] text-zinc-400"
      data-testid="scenario-reference-map"
      data-reference-map-status={status}
    >
      <div className="flex min-w-0 flex-1 items-center gap-x-1.5">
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
          <span className="min-w-0 flex-1 truncate text-zinc-500">
            {t('panels.scenarioBrowser.referenceMap.none')}
            {projString && ` · ${t('panels.scenarioBrowser.referenceMap.manualProj')}`}
          </span>
        )}
      </div>
      {declared && <ReferenceMapDeclaration declared={declared} status={status} />}
    </div>
  );
}

export function ScenarioBrowser() {
  const { t } = useTranslation();
  const current = useScenarioStore((s) => s.current);
  const notice = useScenarioStore((s) => s.notice);
  const setNotice = useScenarioStore((s) => s.setNotice);

  const handleClose = useCallback(() => {
    if (!closeCurrentScenario()) return;
    setNotice(null);
  }, [setNotice]);

  return (
    <div className="flex h-full min-w-0 flex-col bg-zinc-950/60 text-xs text-zinc-300 @container">
      <ReferenceMapBar />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          data-testid="scenario-notice"
          className="min-w-0 break-words border-b border-white/[0.07] px-3 py-1.5 text-[10px] text-zinc-400"
        >
          {notice}
        </div>
      )}

      {current ? (
        <ScrollArea className="min-w-0 flex-1">
          <ScenarioSummary entry={current} onClose={handleClose} />
          {current.diagnostics && current.diagnostics.length > 0 && (
            <div className="min-w-0 border-b border-white/[0.07] p-2">
              <div className="mb-1 break-words text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                {t('panels.scenarioBrowser.diagnostics.heading', {
                  count: current.diagnostics.length,
                })}
              </div>
              <ScenarioDiagnosticsList diagnostics={current.diagnostics} />
            </div>
          )}
          <ScenarioPropertiesEditor />
          <ObstacleList />
          <TrafficLightList />
        </ScrollArea>
      ) : (
        <div className="min-w-0 flex-1 break-words px-3 py-8 text-center text-[11px] text-zinc-600">
          {t('panels.scenarioBrowser.emptyHint')}
        </div>
      )}
    </div>
  );
}

function ScenarioSummary({ entry, onClose }: { entry: ScenarioSession; onClose: () => void }) {
  const { t } = useTranslation();
  const title = scenarioDisplayTitle(entry.doc.raw, entry.filename);
  return (
    <section
      data-testid="scenario-summary"
      data-dirty={entry.dirty ? 'true' : 'false'}
      className="min-w-0 border-b border-white/[0.07] p-3"
    >
      <div className="flex min-w-0 items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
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
              className="min-w-0 truncate text-[12px] font-medium text-zinc-100"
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
            className="mt-0.5 min-w-0 truncate text-[10px] text-zinc-500"
            title={entry.filename}
          >
            {entry.filename}
          </div>
          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-400">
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
    <div className="min-w-0 border-b border-white/[0.07]">
      <div className="break-words px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        {t('panels.scenarioBrowser.obstacles.heading', { count: doc.obstacles.length })}
      </div>
      <ul className="min-w-0 pb-2">
        {doc.obstacles.map((ob) => (
          <li key={ob.uid} className="min-w-0">
            <button
              type="button"
              aria-current={ob.uid === selectedUid}
              onClick={() => selectObstacle(ob.uid === selectedUid ? null : ob.uid)}
              className={clsx(
                'flex w-full min-w-0 items-center gap-2 px-3 py-1 text-left hover:bg-white/[0.04]',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60',
                ob.uid === selectedUid && 'bg-cyan-500/10',
              )}
            >
              <span
                className="size-2 shrink-0 rounded-sm"
                style={{ backgroundColor: obstacleColor(ob.kind) }}
              />
              <span className="min-w-0 flex-1 truncate text-[11px]">
                {ob.name} · {ob.kind}
              </span>
              {ob.moving && (
                <span className="ml-auto shrink-0 text-[9px] text-zinc-600">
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
    <div className="min-w-0 border-b border-white/[0.07]">
      <div className="break-words px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        {t('panels.scenarioBrowser.trafficLights.heading', {
          count: doc.trafficLights.length,
        })}
      </div>
      <ul className="min-w-0 pb-2">
        {doc.trafficLights.map((tl) => (
          <li key={tl.uid} className="min-w-0">
            <button
              type="button"
              aria-current={tl.uid === selectedUid}
              onClick={() => selectTrafficLight(tl.uid === selectedUid ? null : tl.uid)}
              className={clsx(
                'flex w-full min-w-0 items-center gap-2 px-3 py-1 text-left hover:bg-white/[0.04]',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60',
                tl.uid === selectedUid && 'bg-cyan-500/10',
              )}
            >
              <span
                className={clsx('size-2 shrink-0 rounded-full', LIGHT_COLOR_CLASS[tl.initialColor])}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate text-[11px]">{tl.signalId || tl.uid}</span>
              <span className="ml-auto min-w-0 shrink truncate text-[9px] text-zinc-600">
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
