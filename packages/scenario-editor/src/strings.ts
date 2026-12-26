export type EditorLocale = 'zh' | 'en';

export interface EditorStrings {
  title: string;
  nameLabel: string;
  namePlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  defaultName: string;
  formatLabel: string;
  formatOpenScenario: string;
  formatClassic: string;
  save: string;
  saving: string;
  saved: string;
  unsaved: string;
  readOnly: string;
  undo: string;
  redo: string;
  loadingMap: string;
  mapLoadFailed: string;
  retry: string;
  scenarioLoadFailed: string;
  saveFailed: string;
  saveUnavailable: string;
  confirmReplace: string;
  confirmFormatChange: string;
  sidebarAria: string;
  mapAria: string;
  inspectorTab: string;
  schemaTab: string;
  jsonTab: string;
  noSelection: string;
  finishTrajectory: string;
  cancelTrajectory: string;
  drawTrajectoryHint: string;
  readOnlyNotice: string;
  toolSelect: string;
  toolPlaceVehicle: string;
  toolPlacePedestrian: string;
  toolPlaceBicycle: string;
  toolPlaceStatic: string;
  toolPlaceTrafficLight: string;
  toolDrawTrajectory: string;
  toolSetEgoStart: string;
  toolSetEgoEnd: string;
  toolAddWaypoint: string;
  rawApply: string;
  rawFormat: string;
  rawReset: string;
  rawDirty: string;
  rawHint: string;
  rawInvalidJson: string;
  rawMustBeObject: string;
  rawUnrecognized: string;
  view3D: string;
  trafficFlowLabel: string;
}

const EN: EditorStrings = {
  title: 'Scenario Editor',
  nameLabel: 'Scenario name',
  namePlaceholder: 'Scenario name',
  descriptionLabel: 'Description',
  descriptionPlaceholder: 'Optional description',
  defaultName: 'Untitled scenario',
  formatLabel: 'Format',
  formatOpenScenario: 'OpenSCENARIO',
  formatClassic: 'Classic',
  save: 'Save',
  saving: 'Saving…',
  saved: 'Saved',
  unsaved: 'Unsaved changes',
  readOnly: 'Read only',
  undo: 'Undo',
  redo: 'Redo',
  loadingMap: 'Loading map…',
  mapLoadFailed: 'Failed to load map',
  retry: 'Retry',
  scenarioLoadFailed: 'The supplied scenario data could not be parsed; started a blank scenario.',
  saveFailed: 'Save failed',
  saveUnavailable: 'Saving is unavailable',
  confirmReplace: 'Discard current changes and start a new scenario?',
  confirmFormatChange: 'Switching format replaces the current scenario. Continue?',
  sidebarAria: 'Scenario browser',
  mapAria: 'Scenario map',
  inspectorTab: 'Inspector',
  schemaTab: 'Schema',
  jsonTab: 'JSON',
  noSelection: 'Select an obstacle, traffic light, or ego on the map or in the scenario browser.',
  finishTrajectory: 'Finish trajectory',
  cancelTrajectory: 'Cancel',
  drawTrajectoryHint: 'Click to add trajectory vertices; double-click or press Enter to finish.',
  readOnlyNotice: 'This scenario is read only.',
  toolSelect: 'Select / move / rotate',
  toolPlaceVehicle: 'Place vehicle',
  toolPlacePedestrian: 'Place pedestrian',
  toolPlaceBicycle: 'Place bicycle',
  toolPlaceStatic: 'Place static obstacle',
  toolPlaceTrafficLight: 'Place traffic light',
  toolDrawTrajectory: 'Draw trajectory',
  toolSetEgoStart: 'Set ego start',
  toolSetEgoEnd: 'Set ego end',
  toolAddWaypoint: 'Add ego waypoint',
  rawApply: 'Apply',
  rawFormat: 'Format',
  rawReset: 'Reset',
  rawDirty: 'Unsaved draft',
  rawHint: 'Edit the full scenario JSON; apply to reload the normalized editor state.',
  rawInvalidJson: 'Invalid JSON',
  rawMustBeObject: 'Scenario JSON must be an object',
  rawUnrecognized:
    'Unrecognized scenario JSON (expected classic agent/start or openscenario storyboard)',
  view3D: '3D view',
  trafficFlowLabel: 'Follow traffic flow (trafficFlow)',
};

const ZH: EditorStrings = {
  title: '场景编辑器',
  nameLabel: '场景名称',
  namePlaceholder: '场景名称',
  descriptionLabel: '描述',
  descriptionPlaceholder: '可选描述',
  defaultName: '未命名场景',
  formatLabel: '格式',
  formatOpenScenario: 'OpenSCENARIO',
  formatClassic: 'Classic',
  save: '保存',
  saving: '保存中…',
  saved: '已保存',
  unsaved: '有未保存修改',
  readOnly: '只读',
  undo: '撤销',
  redo: '重做',
  loadingMap: '正在加载地图…',
  mapLoadFailed: '地图加载失败',
  retry: '重试',
  scenarioLoadFailed: '提供的场景数据无法解析，已新建空白场景。',
  saveFailed: '保存失败',
  saveUnavailable: '当前不可保存',
  confirmReplace: '放弃当前修改并新建场景？',
  confirmFormatChange: '切换格式会替换当前场景，是否继续？',
  sidebarAria: '场景浏览器',
  mapAria: '场景地图',
  inspectorTab: '属性',
  schemaTab: '结构',
  jsonTab: 'JSON',
  noSelection: '在地图或场景浏览器中选择障碍物、红绿灯或主车。',
  finishTrajectory: '完成轨迹',
  cancelTrajectory: '取消',
  drawTrajectoryHint: '单击添加轨迹顶点；双击或按 Enter 完成。',
  readOnlyNotice: '当前场景为只读。',
  toolSelect: '选择/移动/旋转',
  toolPlaceVehicle: '放置车辆',
  toolPlacePedestrian: '放置行人',
  toolPlaceBicycle: '放置自行车',
  toolPlaceStatic: '放置静态障碍物',
  toolPlaceTrafficLight: '放置红绿灯',
  toolDrawTrajectory: '绘制轨迹',
  toolSetEgoStart: '设置主车起点',
  toolSetEgoEnd: '设置主车终点',
  toolAddWaypoint: '添加主车航点',
  rawApply: '应用',
  rawFormat: '格式化',
  rawReset: '重置',
  rawDirty: '草稿未应用',
  rawHint: '直接编辑完整场景 JSON；应用后重建归一化编辑状态。',
  rawInvalidJson: '无效 JSON',
  rawMustBeObject: '场景 JSON 必须是对象',
  rawUnrecognized: '无法识别的场景 JSON（需要 classic agent/start 或 openscenario storyboard）',
  view3D: '3D 视角',
  trafficFlowLabel: '跟随交通流 (trafficFlow)',
};

const DICTIONARIES: Record<EditorLocale, EditorStrings> = { en: EN, zh: ZH };

export function normalizeEditorLocale(
  value: string | null | undefined,
  fallback: string,
): EditorLocale {
  const source = (value ?? fallback).toLowerCase();
  return source.startsWith('zh') ? 'zh' : 'en';
}

export function editorStrings(locale: EditorLocale): EditorStrings {
  return DICTIONARIES[locale];
}
