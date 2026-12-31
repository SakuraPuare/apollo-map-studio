import { FaExpand, FaTerminal, FaMagnifyingGlass, FaThumbtack } from 'react-icons/fa6';
import {
  FaArrowPointer,
  FaCar,
  FaPersonWalking,
  FaBicycle,
  FaCube,
  FaTrafficLight,
  FaRoute,
  FaFlag,
  FaFlagCheckered,
  FaLocationDot,
} from 'react-icons/fa6';
import { clsx } from 'clsx';
import type { DrawTool } from '@/core/fsm/editorMachine';
import type { MapElementType } from '@/core/elements';
import { MAP_ELEMENTS, ALL_DRAW_TOOLS, ELEMENT_MAP } from '@/core/elements';
import type { BoundaryLineType } from '@/types/apollo';
import { useUIStore } from '@/stores/uiStore';
import { useSceneToolStore, type SceneTool } from '@/stores/sceneToolStore';
import { useSettingsStore } from '@/stores/settingsStore';
import {
  LANE_COUNT_OPTIONS,
  LANE_WIDTH_PRESETS_METERS,
  coerceLaneCount,
  coerceLaneDirection,
  formatLaneWidthMeters,
  laneWidthOptionValue,
} from '@/core/geometry/laneTemplates';
import { boundaryTypeOptions } from '@/utils/schemas';
import { getEnumLabel } from '@/utils/enumLabels';
import { useTranslation, type TranslationKey } from '@/i18n';
import {
  formatShortcut,
  getToolAction,
  getToolStripSlotActions,
  type ActionId,
} from '@/core/actions/registry';

// ─── Types ─────────────────────────────────────────────────

interface ToolStripProps {
  currentTool: string;
  currentElement: MapElementType | null;
  onSelectTool: (tool: DrawTool, element?: MapElementType) => void;
  onOpenCommandPalette?: () => void;
  /** Action Registry dispatcher — required for view slot (grid/snap). */
  onExecuteAction: (actionId: ActionId) => void;
  /** Action Registry toggle state reader — required for view slot. */
  getToggleState: (actionId: ActionId) => boolean;
}

// ─── Tool Button ───────────────────────────────────────────

interface ToolButtonProps {
  icon: React.ElementType;
  label: string;
  shortcut?: string;
  active?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  disabledHint?: string;
  hint?: string;
  testId?: string;
}

function ToolButton({
  icon: Icon,
  label,
  shortcut,
  active,
  onClick,
  disabled,
  disabledHint,
  hint,
  testId,
}: ToolButtonProps) {
  const display = formatShortcut(shortcut);
  const tooltip =
    disabled && disabledHint
      ? `${label} — ${disabledHint}`
      : (hint ?? (display ? `${label} (${display})` : label));
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      data-testid={testId}
      title={tooltip}
      className={clsx(
        'relative h-7 px-1.5 sm:px-2 flex items-center gap-1 rounded text-xs transition-all shrink-0',
        disabled && 'opacity-40 cursor-not-allowed',
        active
          ? 'bg-ams-accent/20 text-ams-accent shadow-[inset_0_-2px_0_0_var(--color-ams-accent)]'
          : 'text-ams-text-secondary hover:text-ams-text-primary hover:bg-ams-surface-hover',
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

// ─── Divider ───────────────────────────────────────────────

function Divider() {
  return <div className="w-px h-5 bg-ams-border-strong mx-1 shrink-0" />;
}

function boundarySwatchClass(type: BoundaryLineType): string {
  if (type.includes('YELLOW')) return 'border-amber-300';
  if (type === 'CURB') return 'border-zinc-400';
  if (type === 'UNKNOWN') return 'border-zinc-500';
  return 'border-white';
}

function boundarySwatchStyle(type: BoundaryLineType): React.CSSProperties {
  if (type.startsWith('DOTTED')) return { borderTopStyle: 'dotted' };
  if (type === 'DOUBLE_YELLOW') return { boxShadow: '0 4px 0 rgb(252 211 77)' };
  return {};
}

function BoundaryBrushPalette() {
  const selectedType = useUIStore((s) => s.boundaryBrush.type);
  const setType = useUIStore((s) => s.setBoundaryBrushType);
  useTranslation();

  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {boundaryTypeOptions.map((type) => {
        const label = getEnumLabel('boundaryType', type);
        return (
          <button
            key={type}
            type="button"
            title={label}
            aria-label={label}
            onClick={() => setType(type)}
            className={clsx(
              'size-7 rounded flex items-center justify-center transition-all',
              selectedType === type
                ? 'bg-ams-surface-active text-ams-text-primary'
                : 'text-ams-text-secondary hover:text-ams-text-primary hover:bg-ams-surface-hover',
            )}
          >
            <span
              className={clsx('block w-4 border-t-2', boundarySwatchClass(type))}
              style={boundarySwatchStyle(type)}
            />
          </button>
        );
      })}
    </div>
  );
}

// ─── Lane Road Options (direction / lane count / width) ────

const TOOLBAR_SELECT_CLASS =
  'h-7 max-w-[8.5rem] sm:max-w-[11.5rem] rounded border border-ams-border-strong bg-ams-bg-base px-1.5 ' +
  'text-[11px] text-ams-text-primary cursor-pointer ' +
  'hover:border-ams-text-disabled focus:border-ams-accent focus:outline-none';

function LaneWidthSelect() {
  const { t } = useTranslation();
  const laneHalfWidth = useSettingsStore((s) => s.laneHalfWidth);
  const setLaneHalfWidth = useSettingsStore((s) => s.setLaneHalfWidth);

  const widthMeters = Math.round(laneHalfWidth * 200) / 100;
  const widthOptions = LANE_WIDTH_PRESETS_METERS.some(
    (preset) => Math.abs(preset - widthMeters) < 0.005,
  )
    ? LANE_WIDTH_PRESETS_METERS
    : [...LANE_WIDTH_PRESETS_METERS, widthMeters];

  return (
    <label className="flex items-center gap-1">
      <span className="text-[10px] text-ams-text-disabled">{t('layout.toolbar.laneWidth')}</span>
      <select
        value={laneWidthOptionValue(widthMeters)}
        onChange={(e) => setLaneHalfWidth(Number(e.target.value) / 2)}
        aria-label={t('layout.toolbar.laneWidth')}
        title={t('layout.toolbar.laneWidthTooltip')}
        data-testid="lane-width-select"
        className={TOOLBAR_SELECT_CLASS}
      >
        {widthOptions.map((meters) => (
          <option key={meters} value={laneWidthOptionValue(meters)}>
            {formatLaneWidthMeters(meters)}
          </option>
        ))}
      </select>
    </label>
  );
}

function LaneOptionControls() {
  const { t } = useTranslation();
  const laneDirection = useUIStore((s) => s.laneDirection);
  const setLaneDirection = useUIStore((s) => s.setLaneDirection);
  const laneCount = useUIStore((s) => s.laneCount);
  const setLaneCount = useUIStore((s) => s.setLaneCount);
  const effectiveCount = coerceLaneCount(laneCount, laneDirection);
  const countOptions = LANE_COUNT_OPTIONS.filter(
    (count) => laneDirection === 'oneWay' || count >= 2,
  );

  return (
    <div className="flex items-center gap-2 shrink-0" data-testid="lane-option-controls">
      <Divider />
      <label className="flex items-center gap-1">
        <span className="text-[10px] text-ams-text-disabled">
          {t('layout.toolbar.laneDirection')}
        </span>
        <select
          value={laneDirection}
          onChange={(e) => setLaneDirection(coerceLaneDirection(e.target.value))}
          aria-label={t('layout.toolbar.laneDirection')}
          title={t('layout.toolbar.laneDirectionTooltip')}
          data-testid="lane-direction-select"
          className={TOOLBAR_SELECT_CLASS}
        >
          <option value="oneWay">{t('elements.laneDirection.oneWay')}</option>
          <option value="twoWay">{t('elements.laneDirection.twoWay')}</option>
        </select>
      </label>
      <label className="flex items-center gap-1">
        <span className="text-[10px] text-ams-text-disabled">{t('layout.toolbar.laneCount')}</span>
        <select
          value={String(effectiveCount)}
          onChange={(e) => setLaneCount(Number(e.target.value))}
          aria-label={t('layout.toolbar.laneCount')}
          title={t('layout.toolbar.laneCountTooltip')}
          data-testid="lane-count-select"
          className={TOOLBAR_SELECT_CLASS}
        >
          {countOptions.map((count) => {
            const forward = Math.ceil(count / 2);
            const reverse = count - forward;
            const label =
              laneDirection === 'twoWay' ? `${count} (${forward}+${reverse})` : String(count);
            return (
              <option key={count} value={count}>
                {label}
              </option>
            );
          })}
        </select>
      </label>
      <LaneWidthSelect />
    </div>
  );
}

// ─── Element Bar (flat, icon-only) ─────────────────────────

interface ElementBarProps {
  currentElement: MapElementType | null;
  onSelect: (type: MapElementType) => void;
}

function ElementBar({ currentElement, onSelect }: ElementBarProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {MAP_ELEMENTS.map((el) => {
        const Icon = el.icon;
        const active = currentElement === el.type;
        const label = t(el.labelKey);
        return (
          <button
            key={el.type}
            type="button"
            onClick={() => onSelect(el.type)}
            aria-label={label}
            aria-pressed={active}
            data-testid={`element-${el.type}`}
            title={label}
            className={clsx(
              'size-7 flex items-center justify-center rounded text-xs transition-all shrink-0',
              active
                ? 'bg-ams-surface-active'
                : 'text-ams-text-secondary hover:text-ams-text-primary hover:bg-ams-surface-hover',
            )}
            style={active ? { color: el.color } : undefined}
          >
            <Icon className="size-4" />
          </button>
        );
      })}
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────

export function ToolStrip({
  currentTool,
  currentElement,
  onSelectTool,
  onOpenCommandPalette,
  onExecuteAction,
  getToggleState,
}: ToolStripProps) {
  const { t } = useTranslation();
  const elementDef = currentElement ? ELEMENT_MAP.get(currentElement) : null;
  const appMode = useUIStore((s) => s.appMode);
  const connectModeActive = useUIStore((s) => s.connectMode.active);
  const boundaryBrushActive = useUIStore((s) => s.boundaryBrush.active);
  const elementSubtoolsVisible = !connectModeActive && !boundaryBrushActive;
  const drawingMode = appMode === 'drawing';

  return (
    <div
      className="h-9 min-w-0 bg-ams-bg-base border-b border-ams-border-subtle shrink-0 overflow-x-auto ams-scrollbar"
      data-testid="tool-strip"
    >
      <div className="flex h-full w-full min-w-max items-center px-1.5 sm:px-2 gap-1">
        {drawingMode && (
          <>
            <ModeActionButtons getToggleState={getToggleState} onExecuteAction={onExecuteAction} />
            <Divider />
          </>
        )}

        {!drawingMode ? (
          <SceneToolButtons />
        ) : (
          <>
            {elementSubtoolsVisible && (
              <>
                <MapElementSubtools
                  currentTool={currentTool}
                  currentElement={currentElement}
                  elementLabel={elementDef ? t(elementDef.labelKey) : ''}
                  tools={
                    elementDef
                      ? ALL_DRAW_TOOLS.filter((t) => elementDef.tools.includes(t.tool))
                      : []
                  }
                  onSelectTool={onSelectTool}
                />
                <Divider />
                <DrawKeepToolToggle />
              </>
            )}

            {boundaryBrushActive && <BoundaryBrushPalette />}
          </>
        )}

        <div className="flex-1" />

        {drawingMode && <FitMapButton />}
        <CommandPaletteButton onOpen={onOpenCommandPalette} />
        <Divider />
        <ViewActionButtons getToggleState={getToggleState} onExecuteAction={onExecuteAction} />
      </div>
    </div>
  );
}

// ─── Scene authoring tools ─────────────────────────────────

interface SceneToolDef {
  tool: SceneTool;
  icon: React.ElementType;
  labelKey: TranslationKey;
  shortcut?: string;
}

/** scene 模式工具：选择 / 放置障碍物 / 红绿灯 / 画轨迹 / 设 ego。 */
const SCENE_TOOLS: SceneToolDef[][] = [
  [{ tool: 'select', icon: FaArrowPointer, labelKey: 'layout.sceneTool.select', shortcut: 'v' }],
  [
    { tool: 'placeVehicle', icon: FaCar, labelKey: 'layout.sceneTool.placeVehicle', shortcut: '1' },
    {
      tool: 'placePedestrian',
      icon: FaPersonWalking,
      labelKey: 'layout.sceneTool.placePedestrian',
      shortcut: '2',
    },
    {
      tool: 'placeBicycle',
      icon: FaBicycle,
      labelKey: 'layout.sceneTool.placeBicycle',
      shortcut: '3',
    },
    { tool: 'placeStatic', icon: FaCube, labelKey: 'layout.sceneTool.placeStatic', shortcut: '4' },
    {
      tool: 'placeTrafficLight',
      icon: FaTrafficLight,
      labelKey: 'layout.sceneTool.placeTrafficLight',
      shortcut: '5',
    },
  ],
  [
    {
      tool: 'drawTrajectory',
      icon: FaRoute,
      labelKey: 'layout.sceneTool.drawTrajectory',
      shortcut: 't',
    },
  ],
  [
    {
      tool: 'setEgoStart',
      icon: FaFlag,
      labelKey: 'layout.sceneTool.setEgoStart',
      shortcut: 's',
    },
    {
      tool: 'setEgoEnd',
      icon: FaFlagCheckered,
      labelKey: 'layout.sceneTool.setEgoEnd',
      shortcut: 'e',
    },
    {
      tool: 'addWaypoint',
      icon: FaLocationDot,
      labelKey: 'layout.sceneTool.addWaypoint',
      shortcut: 'w',
    },
  ],
];

function SceneToolButtons() {
  const tool = useSceneToolStore((s) => s.tool);
  const setTool = useSceneToolStore((s) => s.setTool);
  const { t } = useTranslation();
  return (
    <>
      {SCENE_TOOLS.map((group, gi) => (
        <div key={group[0]!.tool} className="flex items-center gap-0.5">
          {gi > 0 && <Divider />}
          {group.map((def) => (
            <ToolButton
              key={def.tool}
              icon={def.icon}
              label={t(def.labelKey)}
              shortcut={def.shortcut}
              active={tool === def.tool}
              testId={`scene-tool-${def.tool}`}
              onClick={() => setTool(def.tool)}
            />
          ))}
        </div>
      ))}
    </>
  );
}

interface ActionButtonGroupProps {
  onExecuteAction: (actionId: ActionId) => void;
  getToggleState: (actionId: ActionId) => boolean;
}

function ModeActionButtons({ getToggleState, onExecuteAction }: ActionButtonGroupProps) {
  const actions = getToolStripSlotActions('selection');
  const { t } = useTranslation();
  if (actions.length === 0) return null;

  return (
    <>
      {actions.map((action) => (
        <ToolButton
          key={action.id}
          icon={action.icon ?? FaMagnifyingGlass}
          label={t(action.labelKey)}
          shortcut={action.shortcut}
          active={getToggleState(action.id)}
          testId={`action-${action.id}`}
          onClick={() => onExecuteAction(action.id)}
        />
      ))}
    </>
  );
}

interface MapElementSubtoolsProps {
  currentTool: string;
  currentElement: MapElementType | null;
  elementLabel: string;
  tools: typeof ALL_DRAW_TOOLS;
  onSelectTool: (tool: DrawTool, element?: MapElementType) => void;
}

function MapElementSubtools({
  currentTool,
  currentElement,
  elementLabel,
  tools,
  onSelectTool,
}: MapElementSubtoolsProps) {
  return (
    <>
      <ElementBar
        currentElement={currentElement}
        onSelect={(type) => onSelectTool(ELEMENT_MAP.get(type)!.defaultTool, type)}
      />

      <DrawToolButtons
        currentTool={currentTool}
        currentElement={currentElement}
        elementLabel={elementLabel}
        tools={tools}
        onSelectTool={onSelectTool}
      />

      {currentElement === 'lane' && <LaneOptionControls />}
    </>
  );
}

interface DrawToolButtonsProps {
  currentTool: string;
  currentElement: MapElementType | null;
  elementLabel: string;
  tools: typeof ALL_DRAW_TOOLS;
  onSelectTool: (tool: DrawTool, element?: MapElementType) => void;
}

function DrawToolButtons({
  currentTool,
  currentElement,
  elementLabel,
  tools,
  onSelectTool,
}: DrawToolButtonsProps) {
  const { t } = useTranslation();
  if (tools.length === 0 || !currentElement) return null;

  return (
    <>
      <Divider />
      <div className="flex items-center gap-0.5">
        {tools.map(({ tool }) => {
          const action = getToolAction(tool);
          const Icon = action?.icon ?? FaMagnifyingGlass;
          return (
            <ToolButton
              key={tool}
              icon={Icon}
              label={`${elementLabel} · ${action ? t(action.labelKey) : tool}`}
              shortcut={action?.shortcut}
              active={currentTool === tool}
              testId={`draw-tool-${currentElement}-${tool}`}
              onClick={() => onSelectTool(tool, currentElement)}
            />
          );
        })}
      </div>
    </>
  );
}

function DrawKeepToolToggle() {
  const { t } = useTranslation();
  const drawKeepTool = useUIStore((s) => s.drawKeepTool);
  const setDrawKeepTool = useUIStore((s) => s.setDrawKeepTool);
  return (
    <ToolButton
      icon={FaThumbtack}
      label={t('layout.toolbar.drawKeepTool')}
      hint={t('layout.toolbar.drawKeepToolTooltip')}
      active={drawKeepTool}
      testId="draw-keep-tool-toggle"
      onClick={() => setDrawKeepTool(!drawKeepTool)}
    />
  );
}

function FitMapButton() {
  const { t } = useTranslation();
  const requestFitMapContent = useUIStore((s) => s.requestFitMapContent);
  return (
    <ToolButton
      icon={FaExpand}
      label={t('layout.toolbar.fitMap')}
      testId="fit-map-content"
      onClick={requestFitMapContent}
    />
  );
}

function CommandPaletteButton({ onOpen }: { onOpen?: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t('layout.toolbar.commandPalette')}
      aria-haspopup="dialog"
      aria-keyshortcuts="Meta+K Control+K"
      title={t('layout.toolbar.commandPaletteTooltip')}
      className="h-7 px-1.5 sm:px-2 flex items-center gap-1.5 rounded text-xs text-ams-text-secondary hover:text-ams-text-primary hover:bg-ams-surface-hover shrink-0"
    >
      <FaTerminal className="size-3.5" />
      <kbd className="hidden sm:inline text-[10px] font-mono text-ams-text-disabled">⌘K</kbd>
    </button>
  );
}

function ViewActionButtons({ getToggleState, onExecuteAction }: ActionButtonGroupProps) {
  const { t } = useTranslation();
  return getToolStripSlotActions('view').map((action) => {
    const Icon = action.icon ?? FaMagnifyingGlass;
    return (
      <ToolButton
        key={action.id}
        icon={Icon}
        label={t(action.labelKey)}
        shortcut={action.shortcut}
        active={action.isToggle ? getToggleState(action.id) : undefined}
        onClick={() => onExecuteAction(action.id)}
      />
    );
  });
}
