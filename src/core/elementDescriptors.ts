import type { IconType } from 'react-icons';
import {
  FaBan,
  FaBezierCurve,
  FaCircleNodes,
  FaDrawPolygon,
  FaPersonWalking,
  FaRegCircle,
  FaRegSquare,
  FaRoad,
  FaRoadBarrier,
  FaSatelliteDish,
  FaSquareParking,
  FaTrafficLight,
  FaVectorSquare,
} from 'react-icons/fa6';
import {
  BsFillSignIntersectionFill,
  BsIntersect,
  BsSignStop,
  BsSignYieldFill,
} from 'react-icons/bs';
import { BiShapePolygon } from 'react-icons/bi';
import { PiWarningDiamondFill } from 'react-icons/pi';
import type { DrawTool } from '@/core/fsm/editorMachine';
import type { MapEntity } from '@/types/entities';
import { elementColor } from './elementColors';

type EntityType = MapEntity['entityType'];

/** 可绘制地图元素类型的 entityType 判别器 */
export type MapElementType =
  | 'lane'
  | 'junction'
  | 'pncJunction'
  | 'parkingSpace'
  | 'crosswalk'
  | 'signal'
  | 'stopSign'
  | 'speedBump'
  | 'yieldSign'
  | 'clearArea'
  | 'barrierGate'
  | 'area';

interface ElementDescriptorBase {
  type: EntityType;
  label: string;
  pluralLabel: string;
  icon: IconType;
  color: string;
  topLevelOrder: number;
}

export interface NonDrawableElementDescriptor extends ElementDescriptorBase {
  drawable: false;
}

export interface DrawableElementDescriptor extends Omit<ElementDescriptorBase, 'type'> {
  type: MapElementType;
  drawable: true;
  /** 允许的绘制工具列表 */
  tools: DrawTool[];
  /** 默认绘制工具 */
  defaultTool: DrawTool;
  /** 几何类型：线还是面 */
  geometry: 'line' | 'polygon';
  /** ToolStrip / MAP_ELEMENTS 中的绘制顺序 */
  drawOrder: number;
}

export type ElementDescriptor = DrawableElementDescriptor | NonDrawableElementDescriptor;

type ElementDescriptorConfig =
  Omit<NonDrawableElementDescriptor, 'color'> | Omit<DrawableElementDescriptor, 'color'>;

const ELEMENT_DESCRIPTOR_CONFIG = [
  {
    type: 'road',
    label: '道路',
    pluralLabel: 'Roads',
    icon: FaRoad,
    topLevelOrder: 10,
    drawable: false,
  },
  {
    type: 'junction',
    label: '路口',
    pluralLabel: 'Junctions',
    icon: BsFillSignIntersectionFill,
    topLevelOrder: 20,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawPolygon',
    geometry: 'polygon',
    drawOrder: 20,
  },
  {
    type: 'lane',
    label: '车道',
    pluralLabel: 'Lanes',
    icon: FaRoad,
    topLevelOrder: 30,
    drawable: true,
    tools: ['drawBezier', 'drawArc'],
    defaultTool: 'drawBezier',
    geometry: 'line',
    drawOrder: 10,
  },
  {
    type: 'signal',
    label: '信号灯',
    pluralLabel: 'Signals',
    icon: FaTrafficLight,
    topLevelOrder: 40,
    drawable: true,
    tools: ['drawBezier'],
    defaultTool: 'drawBezier',
    geometry: 'line',
    drawOrder: 60,
  },
  {
    type: 'crosswalk',
    label: '人行横道',
    pluralLabel: 'Crosswalks',
    icon: FaPersonWalking,
    topLevelOrder: 50,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawRotatedRect',
    geometry: 'polygon',
    drawOrder: 50,
  },
  {
    type: 'stopSign',
    label: '停车标志',
    pluralLabel: 'Stop Signs',
    icon: BsSignStop,
    topLevelOrder: 60,
    drawable: true,
    tools: ['drawBezier'],
    defaultTool: 'drawBezier',
    geometry: 'line',
    drawOrder: 70,
  },
  {
    type: 'yieldSign',
    label: '让行标志',
    pluralLabel: 'Yield Signs',
    icon: BsSignYieldFill,
    topLevelOrder: 70,
    drawable: true,
    tools: ['drawBezier'],
    defaultTool: 'drawBezier',
    geometry: 'line',
    drawOrder: 90,
  },
  {
    type: 'speedBump',
    label: '减速带',
    pluralLabel: 'Speed Bumps',
    icon: PiWarningDiamondFill,
    topLevelOrder: 80,
    drawable: true,
    tools: ['drawBezier'],
    defaultTool: 'drawBezier',
    geometry: 'line',
    drawOrder: 80,
  },
  {
    type: 'clearArea',
    label: '禁停区',
    pluralLabel: 'Clear Areas',
    icon: FaBan,
    topLevelOrder: 90,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawRotatedRect',
    geometry: 'polygon',
    drawOrder: 100,
  },
  {
    type: 'parkingSpace',
    label: '车位',
    pluralLabel: 'Parking Spaces',
    icon: FaSquareParking,
    topLevelOrder: 100,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawRotatedRect',
    geometry: 'polygon',
    drawOrder: 40,
  },
  {
    type: 'parkingLot',
    label: '停车场',
    pluralLabel: 'Parking Lots',
    icon: FaSquareParking,
    topLevelOrder: 110,
    drawable: false,
  },
  {
    type: 'pncJunction',
    label: 'PNC 路口',
    pluralLabel: 'PNC Junctions',
    icon: BsFillSignIntersectionFill,
    topLevelOrder: 120,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawPolygon',
    geometry: 'polygon',
    drawOrder: 30,
  },
  {
    type: 'rsu',
    label: 'RSU',
    pluralLabel: 'RSUs',
    icon: FaSatelliteDish,
    topLevelOrder: 130,
    drawable: false,
  },
  {
    type: 'area',
    label: '区域',
    pluralLabel: 'Areas',
    icon: BiShapePolygon,
    topLevelOrder: 140,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawPolygon',
    geometry: 'polygon',
    drawOrder: 120,
  },
  {
    type: 'barrierGate',
    label: '道闸',
    pluralLabel: 'Barrier Gates',
    icon: FaRoadBarrier,
    topLevelOrder: 150,
    drawable: true,
    tools: ['drawBezier'],
    defaultTool: 'drawBezier',
    geometry: 'line',
    drawOrder: 110,
  },
  {
    type: 'overlap',
    label: 'Overlap',
    pluralLabel: 'Overlaps',
    icon: BsIntersect,
    topLevelOrder: 160,
    drawable: false,
  },
  {
    type: 'speedControl',
    label: '限速',
    pluralLabel: 'Speed Controls',
    icon: FaCircleNodes,
    topLevelOrder: 170,
    drawable: false,
  },
  {
    type: 'polyline',
    label: '折线',
    pluralLabel: 'Polylines',
    icon: FaVectorSquare,
    topLevelOrder: 180,
    drawable: false,
  },
  {
    type: 'bezier',
    label: '贝塞尔曲线',
    pluralLabel: 'Bezier Curves',
    icon: FaBezierCurve,
    topLevelOrder: 190,
    drawable: false,
  },
  {
    type: 'arc',
    label: '圆弧',
    pluralLabel: 'Arcs',
    icon: FaRegCircle,
    topLevelOrder: 200,
    drawable: false,
  },
  {
    type: 'rect',
    label: '矩形',
    pluralLabel: 'Rectangles',
    icon: FaRegSquare,
    topLevelOrder: 210,
    drawable: false,
  },
  {
    type: 'polygon',
    label: '多边形',
    pluralLabel: 'Polygons',
    icon: FaDrawPolygon,
    topLevelOrder: 220,
    drawable: false,
  },
  {
    type: 'catmullRom',
    label: 'CatmullRom 曲线',
    pluralLabel: 'CatmullRom Curves',
    icon: FaBezierCurve,
    topLevelOrder: 230,
    drawable: false,
  },
] satisfies ElementDescriptorConfig[];

function withColor(config: ElementDescriptorConfig): ElementDescriptor {
  const color = elementColor(config.type) ?? '#ffffff';
  return { ...config, color };
}

export const ELEMENT_DESCRIPTORS: readonly ElementDescriptor[] =
  ELEMENT_DESCRIPTOR_CONFIG.map(withColor);

const ELEMENT_DESCRIPTOR_MAP = new Map<EntityType, ElementDescriptor>(
  ELEMENT_DESCRIPTORS.map((descriptor) => [descriptor.type, descriptor]),
);

export const DRAWABLE_ELEMENT_DESCRIPTORS: DrawableElementDescriptor[] = ELEMENT_DESCRIPTORS.filter(
  (descriptor): descriptor is DrawableElementDescriptor => descriptor.drawable,
).toSorted((a, b) => a.drawOrder - b.drawOrder);

export function getElementDescriptor(entityType: string): ElementDescriptor | undefined {
  return ELEMENT_DESCRIPTOR_MAP.get(entityType as EntityType);
}
