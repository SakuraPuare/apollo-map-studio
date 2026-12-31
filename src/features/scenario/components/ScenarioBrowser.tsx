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
      <span className="shrink-0 text-fg-muted">
        {t('panels.scenarioBrowser.referenceMap.declared')}
      </span>
      <span
        className="min-w-0 flex-1 truncate text-fg"
        title={declaredTitle}
        data-testid="scenario-reference-map-declared"
      >
        {declaredText}
      </span>
      {statusText && (
        <span
          className={clsx(
            'shrink-0 rounded px-1 text-[9px]',
            status === 'match' ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning',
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
      className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-border-subtle px-3 py-1.5 text-[10px] text-fg-secondary"
      data-testid="scenario-reference-map"
      data-reference-map-status={status}
    >
      <div className="flex min-w-0 flex-1 items-center gap-x-1.5">
        <FaMap className="size-3 shrink-0 text-primary/80" aria-hidden="true" />
        {mapName ? (
          <>
            <span className="shrink-0 text-fg-muted">
              {t('panels.scenarioBrowser.referenceMap.label')}
            </span>
            <span
              className="min-w-0 flex-1 truncate text-fg"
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
              <span className="shrink-0 rounded bg-primary/10 px-1 text-[9px] text-primary">
                PROJ
              </span>
            )}
          </>
        ) : (
          <span className="min-w-0 flex-1 truncate text-fg-muted">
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
    <div className="flex h-full min-w-0 flex-col bg-bg/60 text-xs text-fg @container">
      <ReferenceMapBar />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          data-testid="scenario-notice"
          className="min-w-0 break-words border-b border-border-subtle px-3 py-1.5 text-[10px] text-fg-secondary"
        >
          {notice}
        </div>
      )}

      {current ? (
        <ScrollArea className="min-w-0 flex-1">
          <ScenarioSummary entry={current} onClose={handleClose} />
          {current.diagnostics && current.diagnostics.length > 0 && (
            <div className="min-w-0 border-b border-border-subtle p-2">
              <div className="mb-1 break-words text-[10px] font-medium uppercase tracking-wider text-fg-muted">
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
        <div className="min-w-0 flex-1 break-words px-3 py-8 text-center text-[11px] text-fg-disabled">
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
      className="min-w-0 border-b border-border-subtle p-3"
    >
      <div className="flex min-w-0 items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            {entry.dirty && (
              <span
                aria-hidden="true"
                title={t('panels.scenarioBrowser.dirty.title')}
                data-testid="scenario-dirty-dot"
                className="size-1.5 shrink-0 rounded-full bg-warning"
              />
            )}
            <span
              data-testid="scenario-title"
              className="min-w-0 truncate text-[12px] font-medium text-fg"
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
            className="mt-0.5 min-w-0 truncate text-[10px] text-fg-muted"
            title={entry.filename}
          >
            {entry.filename}
          </div>
          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-fg-secondary">
            <span className="flex items-center gap-1">
              <FaCarSide className="size-2.5" aria-hidden="true" />
              {t('panels.scenarioBrowser.summary.obstacles')} {entry.doc.obstacles.length}
            </span>
            <span className="flex items-center gap-1">
              <FaTrafficLight className="size-2.5" aria-hidden="true" />
              {t('panels.scenarioBrowser.summary.trafficLights')} {entry.doc.trafficLights.length}
            </span>
            {entry.dirty && (
              <span className="text-warning">{t('panels.scenarioBrowser.summary.unsaved')}</span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('panels.scenarioBrowser.summary.closeScenario')}
          title={t('panels.scenarioBrowser.summary.closeScenario')}
          className="shrink-0 rounded p-1 text-fg-muted hover:bg-danger/15 hover:text-danger"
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
    <div className="min-w-0 border-b border-border-subtle">
      <div className="break-words px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-fg-muted">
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
                'flex w-full min-w-0 items-center gap-2 px-3 py-1 text-left hover:bg-surface-hover',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/60',
                ob.uid === selectedUid && 'bg-primary/10',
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
                <span className="ml-auto shrink-0 text-[9px] text-fg-disabled">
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
    <div className="min-w-0 border-b border-border-subtle">
      <div className="break-words px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-fg-muted">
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
                'flex w-full min-w-0 items-center gap-2 px-3 py-1 text-left hover:bg-surface-hover',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/60',
                tl.uid === selectedUid && 'bg-primary/10',
              )}
            >
              <span
                className={clsx('size-2 shrink-0 rounded-full', LIGHT_COLOR_CLASS[tl.initialColor])}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate text-[11px]">{tl.signalId || tl.uid}</span>
              <span className="ml-auto min-w-0 shrink truncate text-[9px] text-fg-disabled">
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
