import {
  FaMapPin,
  FaMagnifyingGlassPlus,
  FaTableCells,
  FaMagnet,
  FaMap,
  FaShield,
  FaTriangleExclamation,
  FaDesktop,
} from 'react-icons/fa6';
import { useDesktopWindowState } from '@/hooks/useDesktopWindowState';
import { isDesktopRuntime } from '@/lib/app-bridge';
import { useUIStore } from '@/store/uiStore';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useLicenseStore } from '@/store/licenseStore';
import type { ApolloMapImportInfo } from '@/store/apolloMapStore';
import type { LicenseState } from '@/lib/license-bridge';
import type { LngLat } from '@/core/geometry/interpolate';

interface StatusBarProps {
  mode?: string;
  entityCount?: number;
}

const MODE_LABELS: Record<string, string> = {
  idle: 'Idle',
  selected: 'Selected',
  editingPoint: 'Dragging',
  drawPolyline: 'Draw: Polyline',
  drawCatmullRom: 'Draw: CatmullRom',
  drawBezier: 'Draw: Bezier',
  drawArc: 'Draw: Arc',
  drawRotatedRect: 'Draw: Rectangle',
  drawPolygon: 'Draw: Polygon',
};

export function StatusBar({ mode = 'idle', entityCount = 0 }: StatusBarProps) {
  const cursorLngLat = useUIStore((s) => s.cursorLngLat);
  const currentZoom = useUIStore((s) => s.currentZoom);
  const gridEnabled = useUIStore((s) => s.gridEnabled);
  const snapEnabled = useUIStore((s) => s.snapEnabled);
  const appMode = useUIStore((s) => s.appMode);
  const apolloInfo = useApolloMapStore((s) => s.info);
  const licenseState = useLicenseStore((s) => s.state);
  const windowState = useDesktopWindowState();

  const modeLabel = appMode === 'scene' ? 'Scene' : (MODE_LABELS[mode] ?? mode);
  const isDrawing = appMode === 'drawing' && mode.startsWith('draw');

  return (
    <fieldset
      className="m-0 min-w-0 h-6 bg-ams-bg-base border-x-0 border-b-0 border-t border-ams-border-subtle p-0 flex items-center px-2 text-[10px] text-ams-text-muted shrink-0"
      data-testid="status-bar"
      aria-label="Application status"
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
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="flex items-center gap-1">
        <span className="text-ams-text-disabled">Mode:</span>
        <span
          className="text-ams-accent font-medium"
          data-testid="status-app-mode"
          data-status-field="app-mode"
        >
          {appMode === 'drawing' ? '绘图' : '场景'}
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
        <span className="text-ams-text-disabled">Entities:</span>
        <span
          className="font-mono text-ams-text-secondary"
          data-testid="status-entity-count"
          data-status-field="entity-count"
        >
          {entityCount}
        </span>
      </div>

      {apolloInfo && <ApolloMapStatus info={apolloInfo} />}

      <LicenseStatusPill state={licenseState} />
    </div>
  );
}

function ApolloMapStatus({ info }: { info: ApolloMapImportInfo }) {
  return (
    <>
      <div className="w-px h-3 bg-ams-border-strong" />
      <div
        className="flex items-center gap-1.5"
        data-testid="status-apollo-map"
        title={`PROJ: ${info.projString}`}
      >
        <FaMap className="size-3 text-ams-accent" />
        <span className="text-ams-text-secondary" data-testid="status-apollo-filename">
          {info.filename}
        </span>
        <span className="text-ams-text-disabled font-mono">
          lane={info.counts.lane ?? 0} road={info.counts.road ?? 0}
        </span>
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
  return (
    <div className="flex items-center gap-4">
      {isDesktopRuntime() && windowState ? (
        <div className="flex items-center gap-1 text-ams-text-secondary">
          <FaDesktop className="size-3" />
          <span className="font-mono">{windowState.platform}</span>
          {windowState.isMaximized ? <span className="text-ams-text-disabled">max</span> : null}
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <StatusToggle enabled={gridEnabled} icon={FaTableCells} label="Grid" />
        <StatusToggle enabled={snapEnabled} icon={FaMagnet} label="Snap" />
      </div>

      {cursorLngLat && (
        <div className="flex items-center gap-1">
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
  const ok = state.canEdit;
  const Icon = ok ? FaShield : FaTriangleExclamation;
  return (
    <div
      className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] ${
        ok ? 'border-emerald-500/20 text-emerald-300' : 'border-amber-500/30 text-amber-200'
      }`}
      data-testid="license-status"
      title={state.reason}
    >
      <Icon className="size-3" />
      <span>{state.status}</span>
    </div>
  );
}

function StatusToggle({
  enabled,
  icon: Icon,
  label,
}: {
  enabled: boolean;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <div
      aria-label={`${label} ${enabled ? 'enabled' : 'disabled'}`}
      data-testid={`status-toggle-${label.toLowerCase()}`}
      data-status-toggle={label.toLowerCase()}
      data-enabled={enabled}
      className={`flex items-center gap-1 ${enabled ? 'text-ams-accent' : 'text-ams-text-disabled'}`}
    >
      <Icon className="size-3" />
      <span>{label}</span>
    </div>
  );
}
