import type * as maplibregl from 'maplibre-gl';
import { HANDLE_STYLE } from './handleStyle';

/** Scenario 覆盖层的 GeoJSON source id。 */
export const SCENARIO_SOURCE = {
  obstacleBoxes: 'scenario-obstacle-boxes',
  obstacleHeading: 'scenario-obstacle-heading',
  obstacleLabels: 'scenario-obstacle-labels',
  trajectories: 'scenario-trajectories',
  trajectoryVertices: 'scenario-trajectory-vertices',
  ego: 'scenario-ego',
  egoCurrent: 'scenario-ego-current',
  trafficLights: 'scenario-traffic-lights',
  perception: 'scenario-perception',
} as const;

export type ScenarioSourceId = (typeof SCENARIO_SOURCE)[keyof typeof SCENARIO_SOURCE];

/**
 * 场景模式下可点击选中的图层（按优先级从高到低）。选择路由与手柄交互共用，
 * 避免两边各写一份图层 id 而漂移。
 */
export const SCENARIO_SELECTABLE_LAYERS = {
  trafficLight: 'scenario-traffic-light',
  egoPoints: 'scenario-ego-points',
  obstacleFill: 'scenario-obstacle-fill',
} as const;

/** 选择命中时必须忽略的编辑手柄图层（避免点击手柄误改选中态）。 */
export const SCENARIO_HANDLE_IGNORE_LAYERS = [
  'scenario-obstacle-handle-points',
  'scenario-obstacle-handle-line',
] as const;

/** 选中障碍物的编辑手柄 source（旋转手柄 + 虚线连接线）。 */
export const SCENARIO_HANDLE_SOURCE = 'scenario-obstacle-handles';

/** 选中障碍物的编辑手柄图层：与地图 hot 手柄同款（白圆点 + 白色虚线连接线）。 */
export const SCENARIO_HANDLE_LAYERS: maplibregl.LayerSpecification[] = [
  {
    id: 'scenario-obstacle-handle-line',
    type: 'line',
    source: SCENARIO_HANDLE_SOURCE,
    filter: ['==', ['get', 'role'], 'handleLine'],
    paint: {
      'line-color': HANDLE_STYLE.connectorColor,
      'line-width': HANDLE_STYLE.connectorWidth,
      'line-dasharray': [...HANDLE_STYLE.connectorDash],
    },
  },
  {
    id: 'scenario-obstacle-handle-points',
    type: 'circle',
    source: SCENARIO_HANDLE_SOURCE,
    filter: ['==', ['get', 'role'], 'handle'],
    paint: {
      'circle-radius': HANDLE_STYLE.radius,
      'circle-color': HANDLE_STYLE.fill,
      'circle-stroke-color': HANDLE_STYLE.stroke,
      'circle-stroke-width': HANDLE_STYLE.strokeWidth,
    },
  },
];

/** 拖拽障碍物时的实时预览 source（不改 store，松手才提交）。 */
export const SCENARIO_PREVIEW_SOURCE = 'scenario-obstacle-preview';

/** 拖拽预览图层：选中障碍物同款盒体 + 朝向箭头 + 手柄，叠在场景图层之上。 */
export const SCENARIO_PREVIEW_LAYERS: maplibregl.LayerSpecification[] = [
  {
    id: 'scenario-obstacle-preview-fill',
    type: 'fill',
    source: SCENARIO_PREVIEW_SOURCE,
    filter: ['==', ['get', 'role'], 'previewBox'],
    paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.55 },
  },
  {
    id: 'scenario-obstacle-preview-outline',
    type: 'line',
    source: SCENARIO_PREVIEW_SOURCE,
    filter: ['==', ['get', 'role'], 'previewBox'],
    paint: { 'line-color': ['get', 'color'], 'line-width': 2.5 },
  },
  {
    id: 'scenario-obstacle-preview-heading',
    type: 'line',
    source: SCENARIO_PREVIEW_SOURCE,
    filter: ['==', ['get', 'role'], 'previewHeading'],
    paint: { 'line-color': '#fafafa', 'line-width': 1.5, 'line-opacity': 0.9 },
  },
  {
    id: 'scenario-obstacle-preview-heading-arrow',
    type: 'fill',
    source: SCENARIO_PREVIEW_SOURCE,
    filter: ['==', ['get', 'role'], 'previewHeadingArrow'],
    paint: { 'fill-color': '#fafafa', 'fill-opacity': 0.9 },
  },
  {
    id: 'scenario-obstacle-preview-handle-line',
    type: 'line',
    source: SCENARIO_PREVIEW_SOURCE,
    filter: ['==', ['get', 'role'], 'handleLine'],
    paint: {
      'line-color': HANDLE_STYLE.connectorColor,
      'line-width': HANDLE_STYLE.connectorWidth,
      'line-dasharray': [...HANDLE_STYLE.connectorDash],
    },
  },
  {
    id: 'scenario-obstacle-preview-handle-points',
    type: 'circle',
    source: SCENARIO_PREVIEW_SOURCE,
    filter: ['==', ['get', 'role'], 'handle'],
    paint: {
      'circle-radius': HANDLE_STYLE.radius,
      'circle-color': HANDLE_STYLE.fill,
      'circle-stroke-color': HANDLE_STYLE.stroke,
      'circle-stroke-width': HANDLE_STYLE.strokeWidth,
    },
  },
];

/** 拖拽 ego 起点/终点/途经点时的实时预览 source。 */
export const SCENARIO_EGO_PREVIEW_SOURCE = 'scenario-ego-preview';

/** ego 拖拽预览图层：虚线路线 + 起点/终点/途经点（被拖动点高亮放大）。 */
export const SCENARIO_EGO_PREVIEW_LAYERS: maplibregl.LayerSpecification[] = [
  {
    id: 'scenario-ego-preview-route',
    type: 'line',
    source: SCENARIO_EGO_PREVIEW_SOURCE,
    filter: ['==', ['get', 'role'], 'egoPreviewRoute'],
    paint: {
      'line-color': '#38bdf8',
      'line-width': 2.5,
      'line-opacity': 0.95,
      'line-dasharray': [3, 2],
    },
  },
  {
    id: 'scenario-ego-preview-points',
    type: 'circle',
    source: SCENARIO_EGO_PREVIEW_SOURCE,
    filter: ['in', ['get', 'role'], ['literal', ['egoStart', 'egoEnd', 'egoWaypoint']]],
    paint: {
      'circle-radius': [
        'case',
        ['boolean', ['get', 'active'], false],
        8,
        ['match', ['get', 'role'], 'egoWaypoint', 4, 6.5],
      ],
      'circle-color': [
        'match',
        ['get', 'role'],
        'egoStart',
        '#22c55e',
        'egoEnd',
        '#ef4444',
        '#38bdf8',
      ],
      'circle-stroke-color': ['case', ['boolean', ['get', 'active'], false], '#fafafa', '#0a0a0a'],
      'circle-stroke-width': ['case', ['boolean', ['get', 'active'], false], 2.5, 1.5],
    },
  },
];

/** 画轨迹时的草稿预览 source（独立于已提交的 scenario 数据）。 */
export const SCENARIO_DRAFT_SOURCE = 'scenario-draft-trajectory';

export const EMPTY_FC: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

interface LayerSpec {
  source: ScenarioSourceId;
  layer: maplibregl.LayerSpecification;
}

/** 自下而上：轨迹 → ego 路线 → 感知覆盖层 → 障碍框 → 朝向 → 顶点/端点 → 红绿灯 → 标签。 */
export const SCENARIO_LAYERS: LayerSpec[] = [
  {
    source: SCENARIO_SOURCE.trajectories,
    layer: {
      id: 'scenario-trajectory-line',
      type: 'line',
      source: SCENARIO_SOURCE.trajectories,
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 1.5,
        'line-opacity': 0.7,
        'line-dasharray': [2, 1.5],
      },
    },
  },
  {
    source: SCENARIO_SOURCE.ego,
    layer: {
      id: 'scenario-ego-route',
      type: 'line',
      source: SCENARIO_SOURCE.ego,
      filter: ['==', ['get', 'role'], 'egoRoute'],
      paint: { 'line-color': '#38bdf8', 'line-width': 2, 'line-opacity': 0.85 },
    },
  },
  // 感知覆盖层（realisticPerceptionConfig 预览）：FOV 楔形 + 探测距离环，置于障碍框之下。
  {
    source: SCENARIO_SOURCE.perception,
    layer: {
      id: 'scenario-perception-fov-fill',
      type: 'fill',
      source: SCENARIO_SOURCE.perception,
      filter: ['==', ['get', 'role'], 'fov'],
      paint: {
        'fill-color': ['get', 'color'],
        'fill-opacity': 0.08,
      },
    },
  },
  {
    source: SCENARIO_SOURCE.perception,
    layer: {
      id: 'scenario-perception-fov-outline',
      type: 'line',
      source: SCENARIO_SOURCE.perception,
      filter: ['==', ['get', 'role'], 'fov'],
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 1,
        'line-opacity': 0.6,
        'line-dasharray': [2, 2],
      },
    },
  },
  {
    source: SCENARIO_SOURCE.perception,
    layer: {
      id: 'scenario-perception-range-ring',
      type: 'line',
      source: SCENARIO_SOURCE.perception,
      filter: ['==', ['get', 'role'], 'rangeRing'],
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 1,
        'line-opacity': 0.45,
      },
    },
  },
  {
    source: SCENARIO_SOURCE.obstacleBoxes,
    layer: {
      id: 'scenario-obstacle-fill',
      type: 'fill',
      source: SCENARIO_SOURCE.obstacleBoxes,
      paint: {
        'fill-color': ['get', 'color'],
        // 选中 0.55 > 虚拟流车 0.38 > 普通 0.3 > 未探测到 0.08。
        'fill-opacity': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          0.55,
          ['==', ['get', 'detected'], false],
          0.08,
          ['==', ['get', 'virtual'], true],
          0.38,
          0.3,
        ],
      },
    },
  },
  {
    source: SCENARIO_SOURCE.obstacleBoxes,
    layer: {
      id: 'scenario-obstacle-outline',
      type: 'line',
      source: SCENARIO_SOURCE.obstacleBoxes,
      paint: {
        'line-color': ['get', 'color'],
        'line-width': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          2.5,
          ['==', ['get', 'detected'], false],
          0.8,
          ['==', ['get', 'virtual'], true],
          1,
          1.2,
        ],
        'line-opacity': ['case', ['==', ['get', 'detected'], false], 0.35, 1],
      },
    },
  },
  {
    source: SCENARIO_SOURCE.obstacleHeading,
    layer: {
      id: 'scenario-obstacle-heading-line',
      type: 'line',
      source: SCENARIO_SOURCE.obstacleHeading,
      paint: { 'line-color': '#fafafa', 'line-width': 1.5, 'line-opacity': 0.9 },
    },
  },
  {
    source: SCENARIO_SOURCE.obstacleHeading,
    layer: {
      id: 'scenario-obstacle-heading-arrow',
      type: 'fill',
      source: SCENARIO_SOURCE.obstacleHeading,
      filter: ['==', ['get', 'role'], 'headingArrow'],
      paint: { 'fill-color': '#fafafa', 'fill-opacity': 0.9 },
    },
  },
  {
    source: SCENARIO_SOURCE.trajectoryVertices,
    layer: {
      id: 'scenario-trajectory-vertex',
      type: 'circle',
      source: SCENARIO_SOURCE.trajectoryVertices,
      paint: {
        'circle-radius': 3,
        'circle-color': ['get', 'color'],
        'circle-stroke-color': '#0a0a0a',
        'circle-stroke-width': 1,
      },
    },
  },
  {
    source: SCENARIO_SOURCE.ego,
    layer: {
      id: 'scenario-ego-points',
      type: 'circle',
      source: SCENARIO_SOURCE.ego,
      filter: ['in', ['get', 'role'], ['literal', ['egoStart', 'egoEnd', 'egoWaypoint']]],
      paint: {
        'circle-radius': ['match', ['get', 'role'], 'egoWaypoint', 3, 6],
        'circle-color': [
          'match',
          ['get', 'role'],
          'egoStart',
          '#22c55e',
          'egoEnd',
          '#ef4444',
          '#38bdf8',
        ],
        'circle-stroke-color': '#0a0a0a',
        'circle-stroke-width': 1.5,
      },
    },
  },
  {
    source: SCENARIO_SOURCE.trafficLights,
    layer: {
      id: 'scenario-traffic-light',
      type: 'circle',
      source: SCENARIO_SOURCE.trafficLights,
      paint: {
        'circle-radius': 5,
        'circle-color': ['get', 'color'],
        'circle-opacity': ['case', ['==', ['get', 'detected'], false], 0.25, 1],
        'circle-stroke-color': ['case', ['boolean', ['get', 'blink'], false], '#fde047', '#0a0a0a'],
        'circle-stroke-width': ['case', ['boolean', ['get', 'blink'], false], 2.5, 1.5],
      },
    },
  },
  {
    // 播放时 ego 的实时位置（静态时该 source 为空，图层不可见）。
    source: SCENARIO_SOURCE.egoCurrent,
    layer: {
      id: 'scenario-ego-current',
      type: 'circle',
      source: SCENARIO_SOURCE.egoCurrent,
      paint: {
        'circle-radius': 7,
        'circle-color': '#38bdf8',
        'circle-stroke-color': '#fafafa',
        'circle-stroke-width': 2,
      },
    },
  },
  {
    source: SCENARIO_SOURCE.obstacleLabels,
    layer: {
      id: 'scenario-obstacle-label',
      type: 'symbol',
      source: SCENARIO_SOURCE.obstacleLabels,
      // 未探测到的目标不显示标签；虚拟流车用青色标签区分。
      filter: ['!=', ['get', 'detected'], false],
      layout: {
        'text-field': ['get', 'label'],
        'text-size': 10,
        'text-offset': [0, -1.4],
        'text-anchor': 'bottom',
        'text-optional': true,
        'text-allow-overlap': false,
      },
      paint: {
        'text-color': ['case', ['==', ['get', 'virtual'], true], '#67e8f9', '#e5e7eb'],
        'text-halo-color': '#0a0a0a',
        'text-halo-width': 1.2,
      },
    },
  },
];

/** 草稿轨迹预览图层（虚线 + 顶点），叠在最上层。 */
export const SCENARIO_DRAFT_LAYERS: maplibregl.LayerSpecification[] = [
  {
    id: 'scenario-draft-line',
    type: 'line',
    source: SCENARIO_DRAFT_SOURCE,
    filter: ['==', ['geometry-type'], 'LineString'],
    paint: {
      'line-color': '#fbbf24',
      'line-width': 2,
      'line-dasharray': [1.5, 1],
    },
  },
  {
    id: 'scenario-draft-vertex',
    type: 'circle',
    source: SCENARIO_DRAFT_SOURCE,
    filter: ['==', ['geometry-type'], 'Point'],
    paint: {
      'circle-radius': 4,
      'circle-color': '#fbbf24',
      'circle-stroke-color': '#0a0a0a',
      'circle-stroke-width': 1.5,
    },
  },
];
