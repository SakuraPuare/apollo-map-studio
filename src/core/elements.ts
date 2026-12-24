/**
 * Apollo 地图元素定义
 * 每个元素映射到一个或多个基础绘制工具
 */
import type { IconType } from 'react-icons';
import type { DrawTool } from '@/core/fsm/editorMachine';
import type { TranslationKey } from '@/i18n';
import {
  DRAWABLE_ELEMENT_DESCRIPTORS,
  type DrawableElementDescriptor,
  type MapElementType,
} from './elementDescriptors';

export type { MapElementType } from './elementDescriptors';

export interface MapElementDef {
  type: MapElementType;
  labelKey: TranslationKey;
  /** 允许的绘制工具列表 */
  tools: DrawTool[];
  /** 默认绘制工具 */
  defaultTool: DrawTool;
  /** 渲染颜色 */
  color: string;
  /** 几何类型：线还是面 */
  geometry: 'line' | 'polygon';
  /** react-icons 图标组件（直接引用，不走字符串注册表） */
  icon: IconType;
}

function toMapElementDef(descriptor: DrawableElementDescriptor): MapElementDef {
  return {
    type: descriptor.type,
    labelKey: descriptor.labelKey,
    tools: descriptor.tools,
    defaultTool: descriptor.defaultTool,
    color: descriptor.color,
    geometry: descriptor.geometry,
    icon: descriptor.icon,
  };
}

export const MAP_ELEMENTS: MapElementDef[] = DRAWABLE_ELEMENT_DESCRIPTORS.map(toMapElementDef);

/** 全部绘制工具定义（drawRect 已统一为 drawRotatedRect，旧项目原本就只有一种矩形） */
export const ALL_DRAW_TOOLS: { tool: DrawTool; labelKey: TranslationKey; color: string }[] = [
  { tool: 'drawPolyline', labelKey: 'elements.drawTool.drawPolyline', color: 'bg-sky-500' },
  { tool: 'drawBezier', labelKey: 'elements.drawTool.drawBezier', color: 'bg-pink-500' },
  { tool: 'drawArc', labelKey: 'elements.drawTool.drawArc', color: 'bg-amber-500' },
  { tool: 'drawRotatedRect', labelKey: 'elements.drawTool.drawRotatedRect', color: 'bg-red-500' },
  { tool: 'drawPolygon', labelKey: 'elements.drawTool.drawPolygon', color: 'bg-purple-500' },
];

export const ELEMENT_MAP = new Map(MAP_ELEMENTS.map((e) => [e.type, e]));

export { elementColor, laneTypeColor } from './elementColors';
