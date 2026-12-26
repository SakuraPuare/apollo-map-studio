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
import type { TranslationKey } from '@/i18n';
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
  labelKey: TranslationKey;
  pluralLabelKey: TranslationKey;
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
  /**
   * 多边形点列闭合约定（仅 geometry === 'polygon'）：
   * true = 首尾同点闭合环（官方 junction/crosswalk/area/clearArea/pncJunction），
   * false = 开放环（官方 parkingSpace 4 点、首≠尾）。
   */
  polygonClosed?: boolean;
  /** ToolStrip / MAP_ELEMENTS 中的绘制顺序 */
  drawOrder: number;
}

export type ElementDescriptor = DrawableElementDescriptor | NonDrawableElementDescriptor;

type ElementDescriptorConfig =
  Omit<NonDrawableElementDescriptor, 'color'> | Omit<DrawableElementDescriptor, 'color'>;

const ELEMENT_DESCRIPTOR_CONFIG = [
  {
    type: 'road',
    labelKey: 'elements.road.label',
    pluralLabelKey: 'elements.road.plural',
    icon: FaRoad,
    topLevelOrder: 10,
    drawable: false,
  },
  {
    type: 'junction',
    labelKey: 'elements.junction.label',
    pluralLabelKey: 'elements.junction.plural',
    icon: BsFillSignIntersectionFill,
    topLevelOrder: 20,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawPolygon',
    geometry: 'polygon',
    polygonClosed: true,
    drawOrder: 20,
  },
  {
    type: 'lane',
    labelKey: 'elements.lane.label',
    pluralLabelKey: 'elements.lane.plural',
    icon: FaRoad,
    topLevelOrder: 30,
    drawable: true,
    tools: ['drawPolyline', 'drawBezier', 'drawArc'],
    defaultTool: 'drawBezier',
    geometry: 'line',
    drawOrder: 10,
  },
  {
    type: 'signal',
    labelKey: 'elements.signal.label',
    pluralLabelKey: 'elements.signal.plural',
    icon: FaTrafficLight,
    topLevelOrder: 40,
    drawable: true,
    // Official stop_line is always a 2-point straight segment; polyline is
    // the default, Bezier stays available for curved stop lines.
    tools: ['drawPolyline', 'drawBezier'],
    defaultTool: 'drawPolyline',
    geometry: 'line',
    drawOrder: 60,
  },
  {
    type: 'crosswalk',
    labelKey: 'elements.crosswalk.label',
    pluralLabelKey: 'elements.crosswalk.plural',
    icon: FaPersonWalking,
    topLevelOrder: 50,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawRotatedRect',
    geometry: 'polygon',
    polygonClosed: true,
    drawOrder: 50,
  },
  {
    type: 'stopSign',
    labelKey: 'elements.stopSign.label',
    pluralLabelKey: 'elements.stopSign.plural',
    icon: BsSignStop,
    topLevelOrder: 60,
    drawable: true,
    // Official stop lines are 2-point straight polylines; Bezier stays
    // available for curved stop lines.
    tools: ['drawPolyline', 'drawBezier'],
    defaultTool: 'drawPolyline',
    geometry: 'line',
    drawOrder: 70,
  },
  {
    type: 'yieldSign',
    labelKey: 'elements.yieldSign.label',
    pluralLabelKey: 'elements.yieldSign.plural',
    icon: BsSignYieldFill,
    topLevelOrder: 70,
    drawable: true,
    tools: ['drawPolyline', 'drawBezier'],
    defaultTool: 'drawPolyline',
    geometry: 'line',
    drawOrder: 90,
  },
  {
    type: 'speedBump',
    labelKey: 'elements.speedBump.label',
    pluralLabelKey: 'elements.speedBump.plural',
    icon: PiWarningDiamondFill,
    topLevelOrder: 80,
    drawable: true,
    tools: ['drawPolyline', 'drawBezier'],
    defaultTool: 'drawPolyline',
    geometry: 'line',
    drawOrder: 80,
  },
  {
    type: 'clearArea',
    labelKey: 'elements.clearArea.label',
    pluralLabelKey: 'elements.clearArea.plural',
    icon: FaBan,
    topLevelOrder: 90,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawRotatedRect',
    geometry: 'polygon',
    polygonClosed: true,
    drawOrder: 100,
  },
  {
    type: 'parkingSpace',
    labelKey: 'elements.parkingSpace.label',
    pluralLabelKey: 'elements.parkingSpace.plural',
    icon: FaSquareParking,
    topLevelOrder: 100,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawRotatedRect',
    geometry: 'polygon',
    polygonClosed: false,
    drawOrder: 40,
  },
  {
    type: 'parkingLot',
    labelKey: 'elements.parkingLot.label',
    pluralLabelKey: 'elements.parkingLot.plural',
    icon: FaSquareParking,
    topLevelOrder: 110,
    drawable: false,
  },
  {
    type: 'pncJunction',
    labelKey: 'elements.pncJunction.label',
    pluralLabelKey: 'elements.pncJunction.plural',
    icon: BsFillSignIntersectionFill,
    topLevelOrder: 120,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawPolygon',
    geometry: 'polygon',
    polygonClosed: true,
    drawOrder: 30,
  },
  {
    type: 'rsu',
    labelKey: 'elements.rsu.label',
    pluralLabelKey: 'elements.rsu.plural',
    icon: FaSatelliteDish,
    topLevelOrder: 130,
    drawable: false,
  },
  {
    type: 'area',
    labelKey: 'elements.area.label',
    pluralLabelKey: 'elements.area.plural',
    icon: BiShapePolygon,
    topLevelOrder: 140,
    drawable: true,
    tools: ['drawRotatedRect', 'drawPolygon'],
    defaultTool: 'drawPolygon',
    geometry: 'polygon',
    polygonClosed: true,
    drawOrder: 120,
  },
  {
    type: 'barrierGate',
    labelKey: 'elements.barrierGate.label',
    pluralLabelKey: 'elements.barrierGate.plural',
    icon: FaRoadBarrier,
    topLevelOrder: 150,
    drawable: true,
    tools: ['drawPolyline', 'drawBezier'],
    defaultTool: 'drawPolyline',
    geometry: 'line',
    drawOrder: 110,
  },
  {
    type: 'overlap',
    labelKey: 'elements.overlap.label',
    pluralLabelKey: 'elements.overlap.plural',
    icon: BsIntersect,
    topLevelOrder: 160,
    drawable: false,
  },
  {
    type: 'speedControl',
    labelKey: 'elements.speedControl.label',
    pluralLabelKey: 'elements.speedControl.plural',
    icon: FaCircleNodes,
    topLevelOrder: 170,
    drawable: false,
  },
  {
    type: 'polyline',
    labelKey: 'elements.polyline.label',
    pluralLabelKey: 'elements.polyline.plural',
    icon: FaVectorSquare,
    topLevelOrder: 180,
    drawable: false,
  },
  {
    type: 'bezier',
    labelKey: 'elements.bezier.label',
    pluralLabelKey: 'elements.bezier.plural',
    icon: FaBezierCurve,
    topLevelOrder: 190,
    drawable: false,
  },
  {
    type: 'arc',
    labelKey: 'elements.arc.label',
    pluralLabelKey: 'elements.arc.plural',
    icon: FaRegCircle,
    topLevelOrder: 200,
    drawable: false,
  },
  {
    type: 'rect',
    labelKey: 'elements.rect.label',
    pluralLabelKey: 'elements.rect.plural',
    icon: FaRegSquare,
    topLevelOrder: 210,
    drawable: false,
  },
  {
    type: 'polygon',
    labelKey: 'elements.polygon.label',
    pluralLabelKey: 'elements.polygon.plural',
    icon: FaDrawPolygon,
    topLevelOrder: 220,
    drawable: false,
  },
  {
    type: 'catmullRom',
    labelKey: 'elements.catmullRom.label',
    pluralLabelKey: 'elements.catmullRom.plural',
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

/**
 * Official polygon ring closure convention for a drawable polygon element:
 * closed rings repeat the first point at the end (junction/crosswalk/area/...),
 * parking spaces stay open.
 */
export function isPolygonClosedElement(entityType: MapElementType): boolean {
  const descriptor = getElementDescriptor(entityType);
  return descriptor?.drawable === true && descriptor.polygonClosed === true;
}
