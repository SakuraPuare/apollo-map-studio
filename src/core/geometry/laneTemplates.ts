/** 道路通行方向：单向全部同向；双向按右侧通行，左侧为对向。 */
export type LaneDirectionMode = 'oneWay' | 'twoWay';

export interface LaneTemplateSlot {
  /**
   * 相对绘制轴线的横向偏移，单位 = 单条车道宽度（2 * laneHalfWidth）。
   * 正值在轴线左侧（沿绘制方向的左手侧），负值在右侧。
   */
  lateral: number;
  /** true = 该车道行驶方向与绘制轴线相反（centerline 点序会反转）。 */
  reverse: boolean;
}

export const DEFAULT_LANE_DIRECTION: LaneDirectionMode = 'oneWay';
export const DEFAULT_LANE_COUNT = 1;
export const MIN_LANE_COUNT = 1;
export const MAX_LANE_COUNT = 6;
export const LANE_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6] as const;

function oneWaySlots(count: number): LaneTemplateSlot[] {
  const slots: LaneTemplateSlot[] = [];
  for (let i = 0; i < count; i += 1) {
    slots.push({ lateral: (count - 1) / 2 - i, reverse: false });
  }
  return slots;
}

/**
 * 右侧通行：沿绘制轴线前进的车道在右侧，对向车道在左侧并反转点序。
 * forward = 顺绘制方向车道数，reverse = 对向车道数。
 */
function twoWaySlots(forward: number, reverse: number): LaneTemplateSlot[] {
  const slots: LaneTemplateSlot[] = [];
  for (let i = 0; i < reverse; i += 1) {
    slots.push({ lateral: reverse - 0.5 - i, reverse: true });
  }
  for (let i = 0; i < forward; i += 1) {
    slots.push({ lateral: -(i + 0.5), reverse: false });
  }
  return slots;
}

export function coerceLaneDirection(value: unknown): LaneDirectionMode {
  return value === 'twoWay' ? 'twoWay' : 'oneWay';
}

/** 车道数 = 整条路的总车道数；双向至少 2 条（1+1）。 */
export function coerceLaneCount(value: unknown, direction: LaneDirectionMode): number {
  const raw =
    typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : DEFAULT_LANE_COUNT;
  const min = direction === 'twoWay' ? 2 : MIN_LANE_COUNT;
  return Math.min(MAX_LANE_COUNT, Math.max(min, raw));
}

/**
 * 生成从道路最左侧到最右侧排列的车道槽位。
 * 双向按总车道数拆分：顺绘制方向 = ceil(n/2)，对向 = floor(n/2)。
 */
export function buildLaneSlots(
  direction: LaneDirectionMode,
  laneCount: number,
): LaneTemplateSlot[] {
  const count = coerceLaneCount(laneCount, direction);
  if (direction === 'twoWay') {
    const forward = Math.ceil(count / 2);
    return twoWaySlots(forward, count - forward);
  }
  return oneWaySlots(count);
}

/** 工具栏「车道宽度」下拉的预设值（单条车道全宽，米）。 */
export const LANE_WIDTH_PRESETS_METERS = [2.5, 2.75, 3.0, 3.25, 3.5, 3.75] as const;

export function laneWidthOptionValue(meters: number): string {
  return meters.toFixed(2);
}

export function formatLaneWidthMeters(meters: number): string {
  return `${Number(meters.toFixed(2))} m`;
}
