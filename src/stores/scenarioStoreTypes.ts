import type {
  ScenarioDiagnostic,
  ScenarioDoc,
  ScenarioEgo,
  ScenarioEvent,
  ScenarioFormat,
  ScenarioObstacle,
  ScenarioTrafficLight,
  TrajectoryVertex,
  WorldPoint,
} from '@/types/scenario';
import type { BlankScenarioOptions } from '@/io/scenario/factory';

/** 当前打开的唯一场景会话（一次只编辑一个场景）。 */
export interface ScenarioSession {
  /** 编辑器内部稳定 key（换文档时变化，用于地图 fitBounds 复位）。 */
  key: string;
  /** 来源文件名（展示/导出用）。 */
  filename: string;
  doc: ScenarioDoc;
  /** 加载/导入阶段产生的诊断（xosc 导入、schema 校验等）。 */
  diagnostics?: ScenarioDiagnostic[];
  /** 来源类型（JSON 场景文件或 .xosc 导入）。 */
  sourceKind?: 'json' | 'xosc';
  /** 自加载/上次导出以来是否有未保存编辑。 */
  dirty?: boolean;
}

/** 当前选中实体的类别（驱动 Inspector 分发）。 */
type SelectedKind = 'obstacle' | 'trafficLight' | 'ego' | null;

export interface ScenarioState {
  /** 当前打开的场景；同一时间只允许一个。 */
  current: ScenarioSession | null;
  /** 渲染所用投影字符串（来自所加载地图，或用户选择）。 */
  projString: string | null;
  /** 当前选中的障碍物 uid（驱动 Inspector）。 */
  selectedObstacleUid: string | null;
  /** 当前选中的红绿灯 uid。 */
  selectedTrafficLightUid: string | null;
  /** 当前选中实体类别。 */
  selectedKind: SelectedKind;
  /** 最近一次文件级操作的结果提示（菜单/命令面板触发时展示）。 */
  notice: string | null;
}

export interface ScenarioActions {
  setProjString: (proj: string | null) => void;
  /** 打开场景并替换当前场景（新场景恒为未修改状态）。 */
  openScenario: (entry: ScenarioSession) => void;
  /** 关闭当前场景并清空选中态。 */
  closeScenario: () => void;
  selectObstacle: (uid: string | null) => void;
  selectTrafficLight: (uid: string | null) => void;
  selectEgo: () => void;
  /** 清空全部选中态（点空白/Escape）。幂等。 */
  clearSelection: () => void;
  /** 标记当前场景已保存（导出后清除未保存标记）。 */
  markCurrentSaved: () => void;
  /** 写入/清除文件级操作提示。 */
  setNotice: (message: string | null) => void;
  /** Re-project the current scenario's world coordinates from one CRS to another. */
  reprojectCurrentScenario: (fromProjString: string, toProjString: string) => boolean;
  // 新建
  newScenario: (
    format: ScenarioFormat,
    opts?: BlankScenarioOptions & { filename?: string },
  ) => void;
  // editing — all operate on the active doc
  updateObstacle: (uid: string, patch: Partial<ScenarioObstacle>) => void;
  updateObstaclePosition: (uid: string, position: WorldPoint) => void;
  addObstacle: (ob: ScenarioObstacle) => void;
  removeObstacle: (uid: string) => void;
  updateEgo: (patch: Partial<ScenarioEgo>) => void;
  setEgoPoint: (role: 'start' | 'end', p: WorldPoint) => void;
  addEgoWaypoint: (p: WorldPoint) => void;
  updateEgoWaypoint: (index: number, p: WorldPoint) => void;
  removeEgoWaypoint: (index: number) => void;
  /** Replace all ego waypoints (e.g. after planning a route along lanes). */
  setEgoWaypoints: (waypoints: WorldPoint[]) => void;
  addTrafficLight: (tl: ScenarioTrafficLight) => void;
  updateTrafficLight: (uid: string, patch: Partial<ScenarioTrafficLight>) => void;
  removeTrafficLight: (uid: string) => void;
  // 轨迹顶点
  addTrajectoryVertex: (uid: string, v: TrajectoryVertex) => void;
  updateTrajectoryVertex: (uid: string, index: number, v: TrajectoryVertex) => void;
  removeTrajectoryVertex: (uid: string, index: number) => void;
  // 动态事件
  addEvent: (uid: string, ev: ScenarioEvent) => void;
  updateEvent: (uid: string, index: number, patch: Partial<ScenarioEvent>) => void;
  removeEvent: (uid: string, index: number) => void;
  // raw/schema 路径编辑（相对文档根）
  /** 设置/移除 raw 中的 scenario.trafficFlow，并标记当前场景未保存。 */
  setTrafficFlow: (enabled: boolean) => void;
  setDocumentValue: (path: readonly (string | number)[], value: unknown) => void;
  deleteDocumentValue: (path: readonly (string | number)[]) => void;
  /** 用整份 JSON 替换当前文档（原始 JSON 编辑器“应用”）。 */
  replaceDocumentRaw: (raw: Record<string, unknown>, format: ScenarioFormat) => void;
}

export type ScenarioStore = ScenarioState & ScenarioActions;
