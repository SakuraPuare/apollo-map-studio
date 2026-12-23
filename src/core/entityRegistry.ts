import type { IconType } from 'react-icons';
import {
  FaBan,
  FaBezierCurve,
  FaCircleNodes,
  FaDrawPolygon,
  FaPersonWalking,
  FaRegCircle,
  FaRegFileLines,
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
import type { MapEntity } from '@/types/entities';
import { elementColor } from './elementColors';

type EntityType = MapEntity['entityType'];

export interface EntityRegistryEntry {
  type: EntityType;
  label: string;
  pluralLabel: string;
  icon: IconType;
  color: string;
  topLevelOrder: number;
}

const ENTITY_CONFIG = [
  {
    type: 'road',
    label: '道路',
    pluralLabel: 'Roads',
    icon: FaRoad,
    topLevelOrder: 10,
  },
  {
    type: 'junction',
    label: '路口',
    pluralLabel: 'Junctions',
    icon: BsFillSignIntersectionFill,
    topLevelOrder: 20,
  },
  {
    type: 'lane',
    label: '车道',
    pluralLabel: 'Lanes',
    icon: FaRoad,
    topLevelOrder: 30,
  },
  {
    type: 'signal',
    label: '信号灯',
    pluralLabel: 'Signals',
    icon: FaTrafficLight,
    topLevelOrder: 40,
  },
  {
    type: 'crosswalk',
    label: '人行横道',
    pluralLabel: 'Crosswalks',
    icon: FaPersonWalking,
    topLevelOrder: 50,
  },
  {
    type: 'stopSign',
    label: '停车标志',
    pluralLabel: 'Stop Signs',
    icon: BsSignStop,
    topLevelOrder: 60,
  },
  {
    type: 'yieldSign',
    label: '让行标志',
    pluralLabel: 'Yield Signs',
    icon: BsSignYieldFill,
    topLevelOrder: 70,
  },
  {
    type: 'speedBump',
    label: '减速带',
    pluralLabel: 'Speed Bumps',
    icon: PiWarningDiamondFill,
    topLevelOrder: 80,
  },
  {
    type: 'clearArea',
    label: '禁停区',
    pluralLabel: 'Clear Areas',
    icon: FaBan,
    topLevelOrder: 90,
  },
  {
    type: 'parkingSpace',
    label: '车位',
    pluralLabel: 'Parking Spaces',
    icon: FaSquareParking,
    topLevelOrder: 100,
  },
  {
    type: 'parkingLot',
    label: '停车场',
    pluralLabel: 'Parking Lots',
    icon: FaSquareParking,
    topLevelOrder: 110,
  },
  {
    type: 'pncJunction',
    label: 'PNC 路口',
    pluralLabel: 'PNC Junctions',
    icon: BsFillSignIntersectionFill,
    topLevelOrder: 120,
  },
  {
    type: 'rsu',
    label: 'RSU',
    pluralLabel: 'RSUs',
    icon: FaSatelliteDish,
    topLevelOrder: 130,
  },
  {
    type: 'area',
    label: '区域',
    pluralLabel: 'Areas',
    icon: BiShapePolygon,
    topLevelOrder: 140,
  },
  {
    type: 'barrierGate',
    label: '道闸',
    pluralLabel: 'Barrier Gates',
    icon: FaRoadBarrier,
    topLevelOrder: 150,
  },
  {
    type: 'overlap',
    label: 'Overlap',
    pluralLabel: 'Overlaps',
    icon: BsIntersect,
    topLevelOrder: 160,
  },
  {
    type: 'speedControl',
    label: '限速',
    pluralLabel: 'Speed Controls',
    icon: FaCircleNodes,
    topLevelOrder: 170,
  },
  {
    type: 'polyline',
    label: '折线',
    pluralLabel: 'Polylines',
    icon: FaVectorSquare,
    topLevelOrder: 180,
  },
  {
    type: 'bezier',
    label: '贝塞尔曲线',
    pluralLabel: 'Bezier Curves',
    icon: FaBezierCurve,
    topLevelOrder: 190,
  },
  {
    type: 'arc',
    label: '圆弧',
    pluralLabel: 'Arcs',
    icon: FaRegCircle,
    topLevelOrder: 200,
  },
  {
    type: 'rect',
    label: '矩形',
    pluralLabel: 'Rectangles',
    icon: FaRegSquare,
    topLevelOrder: 210,
  },
  {
    type: 'polygon',
    label: '多边形',
    pluralLabel: 'Polygons',
    icon: FaDrawPolygon,
    topLevelOrder: 220,
  },
  {
    type: 'catmullRom',
    label: 'CatmullRom 曲线',
    pluralLabel: 'CatmullRom Curves',
    icon: FaBezierCurve,
    topLevelOrder: 230,
  },
] satisfies Omit<EntityRegistryEntry, 'color'>[];

const ENTITY_REGISTRY: EntityRegistryEntry[] = ENTITY_CONFIG.map((entry) => ({
  ...entry,
  color: elementColor(entry.type) ?? '#ffffff',
}));

const ENTITY_MAP = new Map<EntityType, EntityRegistryEntry>(
  ENTITY_REGISTRY.map((entry) => [entry.type, entry]),
);

export const TOP_LEVEL_ENTITY_TYPES = ENTITY_REGISTRY.toSorted(
  (a, b) => a.topLevelOrder - b.topLevelOrder,
).map((entry) => entry.type);

export function getEntityEntry(entityType: string): EntityRegistryEntry | undefined {
  return ENTITY_MAP.get(entityType as EntityType);
}

export function getEntityIcon(entityType: string): IconType {
  return getEntityEntry(entityType)?.icon ?? FaRegFileLines;
}

export function getEntityLabel(entityType: string): string {
  return getEntityEntry(entityType)?.label ?? entityType;
}

export function getEntityPluralLabel(entityType: string): string {
  return getEntityEntry(entityType)?.pluralLabel ?? entityType;
}

export function getEntityColor(entityType: string): string | undefined {
  return elementColor(entityType);
}
