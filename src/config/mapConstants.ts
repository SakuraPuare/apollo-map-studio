/**
 * 地图全局常量 — 集中管理最常调整的配置项
 *
 * 分类：
 *   MAP_*      地图初始化（中心点、缩放）
 *   LANE_*     车道几何与渲染
 *   ARROW_*    车道方向箭头样式
 *   HIT_*      交互拾取阈值
 */

// ─── 地图初始化 ────────────────────────────────────────────────────────────────

/** 初始中心点 [lng, lat]（默认北京）*/
export const MAP_DEFAULT_CENTER: [number, number] = [116.4, 39.9];

/** 初始缩放级别 */
export const MAP_DEFAULT_ZOOM = 18;

// ─── 底图 ──────────────────────────────────────────────────────────────────────

/** 可选底图：blank = 纯色编辑背景；其余为在线 XYZ 栅格瓦片预设 */
export const BASEMAP_OPTIONS = [
  'blank',
  'osm',
  'amap',
  'tencent',
  'carto-light',
  'carto-dark',
  'esri-satellite',
  'esri-hybrid',
] as const;
export type BasemapId = (typeof BASEMAP_OPTIONS)[number];
export const DEFAULT_BASEMAP: BasemapId = 'blank';
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION = '© OpenStreetMap contributors';

export type BasemapDatum = 'none' | 'wgs84' | 'gcj02';

export interface BasemapRasterPaint {
  'raster-brightness-max'?: number;
  'raster-saturation'?: number;
  'raster-contrast'?: number;
}

export interface BasemapOverlayConfig {
  tiles: string;
  maxzoom?: number;
  scheme?: 'xyz' | 'tms';
  paint?: BasemapRasterPaint;
  attribution?: string;
}

export interface BasemapPresetConfig {
  /** `null` = no tiles (dark edit canvas). */
  tiles: string | null;
  attribution: string;
  maxzoom: number;
  scheme?: 'xyz' | 'tms';
  /** Tile datum; GCJ-02 services are offset from WGS84 geometry in China. */
  datum: BasemapDatum;
  paint?: BasemapRasterPaint;
  /** Transparent label/road layers stacked above the base imagery. */
  overlays?: readonly BasemapOverlayConfig[];
}

/**
 * Built-in basemap presets. OSM/Carto/Esri use WGS84 tiles; AMap/Tencent use
 * GCJ-02 tiles, which render offset from WGS84 Apollo geometry in mainland
 * China — the settings panel surfaces this datum hint per selection.
 */
export const BASEMAP_PRESETS: Record<BasemapId, BasemapPresetConfig> = {
  blank: {
    tiles: null,
    attribution: '',
    maxzoom: 22,
    datum: 'none',
  },
  osm: {
    tiles: OSM_TILE_URL,
    attribution: OSM_ATTRIBUTION,
    maxzoom: 19,
    datum: 'wgs84',
    paint: {
      'raster-brightness-max': 0.78,
      'raster-saturation': -0.35,
      'raster-contrast': -0.1,
    },
  },
  amap: {
    tiles:
      'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    attribution: '© 高德地图 AutoNavi',
    maxzoom: 18,
    datum: 'gcj02',
    paint: {
      'raster-brightness-max': 0.92,
      'raster-saturation': -0.15,
    },
  },
  tencent: {
    tiles: 'https://rt0.map.gtimg.com/realtimerender?z={z}&x={x}&y={y}&type=vector&style=0',
    attribution: '© 腾讯地图 Tencent Maps',
    maxzoom: 18,
    scheme: 'tms',
    datum: 'gcj02',
    paint: {
      'raster-brightness-max': 0.92,
      'raster-saturation': -0.15,
    },
  },
  'carto-light': {
    tiles: 'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors © CARTO',
    maxzoom: 20,
    datum: 'wgs84',
    paint: {
      'raster-brightness-max': 0.94,
      'raster-saturation': -0.12,
    },
  },
  'carto-dark': {
    tiles: 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors © CARTO',
    maxzoom: 20,
    datum: 'wgs84',
    paint: {
      'raster-brightness-max': 1,
    },
  },
  'esri-satellite': {
    tiles:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics',
    maxzoom: 19,
    datum: 'wgs84',
    paint: {
      'raster-brightness-max': 0.88,
      'raster-saturation': -0.18,
    },
  },
  'esri-hybrid': {
    tiles:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri — World Imagery, World Transportation, World Boundaries and Places',
    maxzoom: 19,
    datum: 'wgs84',
    paint: {
      'raster-brightness-max': 0.92,
      'raster-saturation': -0.08,
    },
    overlays: [
      {
        tiles:
          'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
      },
      {
        tiles:
          'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      },
    ],
  },
};

// ─── 车道几何 ──────────────────────────────────────────────────────────────────

/** 车道中心线到左/右边界的默认半宽（米） */
export const DEFAULT_LANE_HALF_WIDTH = 1.75;

/** 新建车道默认限速（米/秒）— 60 km/h 对齐城市道路常规限值 */
export const DEFAULT_LANE_SPEED_LIMIT_MPS = 60 / 3.6;

/** 新建车道默认边界线型 — 实白线（对齐官方地图绝大多数车道边界） */
export const DEFAULT_LANE_BOUNDARY_TYPE = 'SOLID_WHITE' as const;

/** Turn 自动识别阈值（弧度） */
/** 起终点方向夹角 < 此值 → NO_TURN（约 25°） */
export const TURN_INFER_NO_TURN_RAD = (25 * Math.PI) / 180;
/** 起终点方向夹角 ≥ 此值 → U_TURN（约 150°） */
export const TURN_INFER_U_TURN_RAD = (150 * Math.PI) / 180;

/** 车道填充多边形透明度 */
export const LANE_FILL_OPACITY = 0.3;

/** 车道边界线宽度（像素） */
export const LANE_EDGE_LINE_WIDTH = 2;

/** 车道边界线不透明度 */
export const LANE_EDGE_LINE_OPACITY = 0.9;

/** 车道中心虚线宽度（像素） */
export const LANE_CENTER_LINE_WIDTH = 1;

/** 车道中心虚线不透明度 */
export const LANE_CENTER_LINE_OPACITY = 0.4;

// ─── 方向箭头 ──────────────────────────────────────────────────────────────────

/** 方向箭头字号（像素） */
export const LANE_ARROW_TEXT_SIZE = 10;

/** 方向箭头间距（像素，MapLibre symbol-spacing） */
export const LANE_ARROW_SYMBOL_SPACING = 160;

/** 方向箭头颜色 */
export const LANE_ARROW_COLOR = '#ffffff';

/** 方向箭头不透明度 */
export const LANE_ARROW_OPACITY = 0.85;

// ─── 交互拾取阈值 ──────────────────────────────────────────────────────────────

/** 点击判定最大移动距离（像素），超过则视为拖动而非点击 */
export const CLICK_THRESHOLD_PX = 5;

/** 控制点拾取热区半径（像素），queryRenderedFeatures bbox 的单侧扩展 */
export const HIT_BBOX_PADDING_PX = 8;

/** 实体 hitTest 半径（像素），转换为经纬度后传入 Worker */
export const HIT_TEST_RADIUS_PX = 10;

// ─── 地理换算 ──────────────────────────────────────────────────────────────────

/** 1 纬度 ≈ 多少米（WGS84 子午线长 / 360°）；lng 方向需再乘 cosLat */
export const METERS_PER_DEGREE = 111_319.5;

// ─── Overlap pipeline ──────────────────────────────────────────────────────────

/** Lane×lane 端点重合判定容差（米）—— 用于区分合流/分流/穿越 */
export const OVERLAP_LANE_ENDPOINT_TOL_M = 0.5;

/** stopLine bbox 周围预留半径（lng-deg ≈ 100m / METERS_PER_DEGREE） */
export const OVERLAP_STOPLINE_PROBE_DEG = 100 / METERS_PER_DEGREE;

// ─── Snap (吸附) ───────────────────────────────────────────────────────────────

/** 吸附触发阈值（像素），按当前 zoom 实时换算为米 */
export const SNAP_RADIUS_PX = 12;
