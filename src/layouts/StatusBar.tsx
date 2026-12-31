import { useEffect, useState } from 'react';
import {
  FaMapPin,
  FaMagnifyingGlassPlus,
  FaTableCells,
  FaMagnet,
  FaMap,
  FaShield,
  FaTriangleExclamation,
  FaDesktop,
  FaCarTunnel,
  FaXmark,
} from 'react-icons/fa6';
import { useDesktopWindowState } from '@/hooks/useDesktopWindowState';
import { isDesktopRuntime } from '@/api/app-bridge';
import { useUIStore } from '@/stores/uiStore';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useLicenseStore } from '@/stores/licenseStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import type { ApolloMapImportInfo } from '@/types/apollo';
import type { LicenseState } from '@/api/license-bridge';
import { getLicenseStatusLabel } from '@/features/license/lib/licenseDisplay';
import type { LngLat } from '@/core/geometry/interpolate';
import { useTranslation, type TranslationKey } from '@/i18n';
import { describeProjection } from '@/io/proto/projection';
import { switchMapProjection } from '@/application/mapProjection';

interface StatusBarProps {
  mode?: string;
  entityCount?: number;
}

const MODE_LABEL_KEYS: Record<string, TranslationKey> = {
  idle: 'layout.status.mode.idle',
  selected: 'layout.status.mode.selected',
  editingPoint: 'layout.status.mode.editingPoint',
  drawPolyline: 'layout.status.mode.drawPolyline',
  drawCatmullRom: 'layout.status.mode.drawCatmullRom',
  drawBezier: 'layout.status.mode.drawBezier',
  drawArc: 'layout.status.mode.drawArc',
  drawRotatedRect: 'layout.status.mode.drawRotatedRect',
  drawPolygon: 'layout.status.mode.drawPolygon',
};

export function StatusBar({ mode = 'idle', entityCount = 0 }: StatusBarProps) {
  const { t } = useTranslation();
  const cursorLngLat = useUIStore((s) => s.cursorLngLat);
  const currentZoom = useUIStore((s) => s.currentZoom);
  const gridEnabled = useUIStore((s) => s.gridEnabled);
  const snapEnabled = useUIStore((s) => s.snapEnabled);
  const appMode = useUIStore((s) => s.appMode);
  const apolloInfo = useApolloMapStore((s) => s.info);
  const licenseState = useLicenseStore((s) => s.state);
  const windowState = useDesktopWindowState();

  const modeKey = MODE_LABEL_KEYS[mode];
  const modeLabel = appMode === 'scene' ? t('layout.mode.scene') : modeKey ? t(modeKey) : mode;
  const isDrawing = appMode === 'drawing' && mode.startsWith('draw');

  return (
    <fieldset
      className="m-0 min-w-0 h-6 bg-ams-bg-base border-x-0 border-b-0 border-t border-ams-border-subtle p-0 flex items-center px-1.5 sm:px-2 text-[10px] text-ams-text-muted shrink-0 overflow-hidden"
      data-testid="status-bar"
      aria-label={t('layout.status.aria')}
    >
      <StatusLeft
        appMode={appMode}
        modeLabel={modeLabel}
        isDrawing={isDrawing}
        entityCount={entityCount}
        apolloInfo={apolloInfo}
        licenseState={licenseState}
      />

      <div className="flex-1" />

      <StatusRight
        gridEnabled={gridEnabled}
        snapEnabled={snapEnabled}
        cursorLngLat={cursorLngLat}
        currentZoom={currentZoom}
        windowState={windowState}
      />
    </fieldset>
  );
}

interface StatusLeftProps {
  appMode: 'drawing' | 'scene';
  modeLabel: string;
  isDrawing: boolean;
  entityCount: number;
  apolloInfo: ApolloMapImportInfo | null;
  licenseState: LicenseState;
}

function StatusLeft({
  appMode,
  modeLabel,
  isDrawing,
  entityCount,
  apolloInfo,
  licenseState,
}: StatusLeftProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 sm:gap-3 min-w-0 overflow-hidden">
      <div className="flex items-center gap-1">
        <span className="text-ams-text-disabled">{t('layout.status.modePrefix')}</span>
        <span
          className="text-ams-accent font-medium"
          data-testid="status-app-mode"
          data-status-field="app-mode"
        >
          {appMode === 'drawing' ? t('layout.mode.drawing') : t('layout.mode.scene')}
        </span>
      </div>

      <div className="w-px h-3 bg-ams-border-strong" />
      <div className="flex items-center gap-1.5">
        <div
          className={`size-1.5 rounded-full ${
            isDrawing ? 'bg-ams-accent animate-pulse' : 'bg-ams-text-disabled'
          }`}
        />
        <span
          className={isDrawing ? 'text-ams-accent' : 'text-ams-text-secondary'}
          data-testid="status-editor-mode"
          data-status-field="editor-mode"
        >
          {modeLabel}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <span className="text-ams-text-disabled">{t('layout.status.entitiesPrefix')}</span>
        <span
          className="font-mono text-ams-text-secondary"
          data-testid="status-entity-count"
          data-status-field="entity-count"
        >
          {entityCount}
        </span>
      </div>

      {apolloInfo && <ApolloMapStatus info={apolloInfo} />}

      {appMode === 'scene' && <ScenarioStatus />}

      <LicenseStatusPill state={licenseState} />
      <ApolloErrorNotice />
      <StatusNoticePill />
    </div>
  );
}

const STATUS_NOTICE_AUTO_DISMISS_MS = 5000;

function StatusNoticePill() {
  const { t } = useTranslation();
  const notice = useUIStore((s) => s.statusNotice);
  const clearStatusNotice = useUIStore((s) => s.clearStatusNotice);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => clearStatusNotice(notice.id), STATUS_NOTICE_AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [clearStatusNotice, notice]);

  if (!notice) return null;

  const toneClass =
    notice.tone === 'warn'
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
      : 'border-sky-500/40 bg-sky-500/10 text-sky-200';

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="status-notice"
      data-tone={notice.tone}
      title={notice.message}
      className={`flex min-w-0 shrink items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] ${toneClass}`}
    >
      <span className="max-w-[180px] truncate sm:max-w-[360px]">{notice.message}</span>
      <button
        type="button"
        onClick={() => clearStatusNotice(notice.id)}
        aria-label={t('layout.status.dismissNotice')}
        data-testid="status-notice-dismiss"
        className="shrink-0 rounded p-0.5 opacity-80 hover:bg-white/10 hover:opacity-100"
      >
        <FaXmark className="size-2.5" />
      </button>
    </div>
  );
}

function ApolloErrorNotice() {
  const { t } = useTranslation();
  const lastError = useApolloMapStore((s) => s.lastError);
  const setError = useApolloMapStore((s) => s.setError);
  if (!lastError) return null;

  return (
    <div
      role="alert"
      data-testid="status-last-error"
      title={lastError}
      className="flex min-w-0 shrink items-center gap-1 rounded border border-red-500/40 bg-red-500/10 px-1.5 py-0.5 text-[10px] text-red-200"
    >
      <FaTriangleExclamation className="size-3 shrink-0" />
      <span className="max-w-[160px] truncate sm:max-w-[320px]">{lastError}</span>
      <button
        type="button"
        onClick={() => setError(null)}
        aria-label={t('layout.status.dismissError')}
        data-testid="status-last-error-dismiss"
        className="shrink-0 rounded p-0.5 text-red-200/80 hover:bg-white/10 hover:text-red-100"
      >
        <FaXmark className="size-2.5" />
      </button>
    </div>
  );
}

function ScenarioStatus() {
  const { t } = useTranslation();
  const entry = useScenarioStore((s) => s.current);

  if (!entry) {
    return (
      <>
        <div className="w-px h-3 bg-ams-border-strong" />
        <div className="flex items-center gap-1.5" data-testid="status-active-scenario">
          <FaCarTunnel className="size-3 text-ams-text-disabled" />
          <span className="text-ams-text-disabled">{t('layout.status.noScenario')}</span>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="w-px h-3 bg-ams-border-strong" />
      <div
        className="flex min-w-0 items-center gap-1.5"
        data-testid="status-active-scenario"
        title={entry.filename}
      >
        <FaCarTunnel className="size-3 shrink-0 text-cyan-300" />
        <span
          className="max-w-[120px] sm:max-w-[220px] truncate text-ams-text-secondary"
          data-testid="status-scenario-filename"
        >
          {entry.filename}
        </span>
        <span className="hidden md:inline shrink-0 font-mono text-ams-text-disabled">
          {t('layout.status.scenarioCounts', {
            obstacles: entry.doc.obstacles.length,
            lights: entry.doc.trafficLights.length,
          })}
        </span>
        {entry.dirty && (
          <span
            className="shrink-0 rounded bg-amber-500/15 px-1 text-amber-300"
            data-testid="status-scenario-dirty"
            title={t('layout.status.unsaved')}
          >
            {t('layout.status.unsaved')}
          </span>
        )}
      </div>
    </>
  );
}

function ApolloMapStatus({ info }: { info: ApolloMapImportInfo }) {
  const { t } = useTranslation();
  const [switching, setSwitching] = useState(false);

  const handleSwitch = async () => {
    if (switching) return;
    setSwitching(true);
    try {
      await switchMapProjection();
    } finally {
      setSwitching(false);
    }
  };

  return (
    <>
      <div className="w-px h-3 bg-ams-border-strong" />
      <div
        className="flex min-w-0 items-center gap-1.5"
        data-testid="status-apollo-map"
        title={t('layout.status.projTooltip', { proj: info.projString })}
      >
        <FaMap className="size-3 shrink-0 text-ams-accent" />
        <span
          className="max-w-[100px] sm:max-w-[180px] lg:max-w-[260px] truncate text-ams-text-secondary"
          data-testid="status-apollo-filename"
        >
          {info.filename}
        </span>
        <span className="hidden md:inline text-ams-text-disabled font-mono">
          {t('layout.status.laneRoadCounts', {
            lane: info.counts.lane ?? 0,
            road: info.counts.road ?? 0,
          })}
        </span>
        <button
          type="button"
          onClick={() => void handleSwitch()}
          disabled={switching}
          title={t('layout.status.projSwitch', { proj: info.projString })}
          data-testid="status-switch-projection"
          className="shrink-0 rounded border border-white/10 px-1 py-0 font-mono text-[9px] text-cyan-300 hover:bg-white/10 disabled:opacity-40"
        >
          {describeProjection(info.projString)}
        </button>
      </div>
    </>
  );
}

interface StatusRightProps {
  gridEnabled: boolean;
  snapEnabled: boolean;
  cursorLngLat: LngLat | null;
  currentZoom: number;
  windowState: ReturnType<typeof useDesktopWindowState>;
}

function StatusRight({
  gridEnabled,
  snapEnabled,
  cursorLngLat,
  currentZoom,
  windowState,
}: StatusRightProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 sm:gap-4 min-w-0 shrink-0">
      {isDesktopRuntime() && windowState ? (
        <div className="hidden lg:flex items-center gap-1 text-ams-text-secondary">
          <FaDesktop className="size-3" />
          <span className="font-mono">{windowState.platform}</span>
          {windowState.isMaximized ? (
            <span className="text-ams-text-disabled">{t('layout.status.maximizedShort')}</span>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <StatusToggle
          id="grid"
          enabled={gridEnabled}
          icon={FaTableCells}
          label={t('layout.status.grid')}
        />
        <StatusToggle
          id="snap"
          enabled={snapEnabled}
          icon={FaMagnet}
          label={t('layout.status.snap')}
        />
      </div>

      {cursorLngLat && (
        <div className="hidden md:flex items-center gap-1">
          <FaMapPin className="size-3 text-ams-text-disabled" />
          <span className="font-mono">
            {cursorLngLat[0].toFixed(6)}, {cursorLngLat[1].toFixed(6)}
          </span>
        </div>
      )}

      <div className="flex items-center gap-1">
        <FaMagnifyingGlassPlus className="size-3 text-ams-text-disabled" />
        <span className="font-mono text-ams-text-secondary">{currentZoom.toFixed(1)}x</span>
      </div>
    </div>
  );
}

function LicenseStatusPill({ state }: { state: LicenseState }) {
  useTranslation();
  const ok = state.canEdit;
  const Icon = ok ? FaShield : FaTriangleExclamation;
  return (
    <div
      className={`flex shrink-0 items-center gap-1 rounded border px-1.5 sm:px-2 py-0.5 text-[10px] ${
        ok ? 'border-emerald-500/20 text-emerald-300' : 'border-amber-500/30 text-amber-200'
      }`}
      data-testid="license-status"
      aria-label={getLicenseStatusLabel(state)}
      title={state.reason}
    >
      <Icon className="size-3" />
      <span className="hidden sm:inline">{getLicenseStatusLabel(state)}</span>
    </div>
  );
}

function StatusToggle({
  id,
  enabled,
  icon: Icon,
  label,
}: {
  id: string;
  enabled: boolean;
  icon: React.ElementType;
  label: string;
}) {
  const { t } = useTranslation();
  return (
    <div
      aria-label={t('layout.status.toggleAria', {
        label,
        state: enabled ? t('layout.status.enabled') : t('layout.status.disabled'),
      })}
      data-testid={`status-toggle-${id}`}
      data-status-toggle={id}
      data-enabled={enabled}
      className={`flex items-center gap-1 ${enabled ? 'text-ams-accent' : 'text-ams-text-disabled'}`}
    >
      <Icon className="size-3" />
      <span className="hidden sm:inline">{label}</span>
    </div>
  );
}
