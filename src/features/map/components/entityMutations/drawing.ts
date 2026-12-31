import type { DragPointType } from '@/types/editor';
import type {
  ArcEntity,
  BezierEntity,
  DrawingEntity,
  PolygonEntity,
  PolylineEntity,
  RectEntity,
} from '@/types/entities';
import type { LngLat } from '@/core/geometry/interpolate';
import { polygonSelfIntersects } from '@/core/geometry/validation';
import { pointsToCoords, toGeoPoint } from '@/core/geometry/coords';
import { rectCenter, rectRotationFromHandle, resizeRotatedRect } from './rect';
import { draggedBezierAnchor, toggleSmoothAnchors } from './bezierAnchors';

const DRAWING_TYPES = new Set(['polyline', 'catmullRom', 'bezier', 'arc', 'rect', 'polygon']);

export function isDrawingEntity(entity: { entityType: string }): entity is DrawingEntity {
  return DRAWING_TYPES.has(entity.entityType);
}

export function getDrawingDragCenter(entity: DrawingEntity): LngLat | null {
  if (entity.entityType === 'rect') return rectCenter(entity);

  if (
    entity.entityType === 'polyline' ||
    entity.entityType === 'catmullRom' ||
    entity.entityType === 'polygon'
  ) {
    if (entity.points.length === 0) return null;
    const cx = entity.points.reduce((s, p) => s + p.x, 0) / entity.points.length;
    const cy = entity.points.reduce((s, p) => s + p.y, 0) / entity.points.length;
    return [cx, cy];
  }

  return null;
}

export function deleteDrawingVertex(entity: DrawingEntity, index: number): DrawingEntity | null {
  if (entity.entityType === 'polyline' || entity.entityType === 'catmullRom') {
    if (entity.points.length <= 2) return null;
    return { ...entity, points: entity.points.filter((_, i) => i !== index) };
  }

  if (entity.entityType === 'bezier') {
    if (entity.anchors.length <= 2) return null;
    return { ...entity, anchors: entity.anchors.filter((_, i) => i !== index) };
  }

  if (entity.entityType === 'polygon') {
    if (entity.points.length <= 3) return null;
    return { ...entity, points: entity.points.filter((_, i) => i !== index) };
  }

  return entity;
}

/** Alt+点击锚点：尖角↔平滑切换 */
export function toggleSmooth(entity: BezierEntity, index: number): BezierEntity {
  return { ...entity, anchors: toggleSmoothAnchors(entity.anchors, index) };
}

export function applyDrawingDrag(
  entity: DrawingEntity,
  index: number,
  pointType: DragPointType,
  newPoint: LngLat,
  altKey = false,
): DrawingEntity {
  if (entity.entityType === 'polyline' || entity.entityType === 'catmullRom') {
    return dragPolylinePoint(entity, index, pointType, newPoint);
  }

  if (entity.entityType === 'bezier') {
    return dragBezierPoint(entity, index, pointType, newPoint, altKey);
  }

  if (entity.entityType === 'arc') {
    return dragArcPoint(entity, index, newPoint);
  }

  if (entity.entityType === 'rect') {
    return dragRectPoint(entity, index, pointType, newPoint);
  }

  if (entity.entityType === 'polygon') {
    return dragPolygonPoint(entity, index, pointType, newPoint);
  }

  return entity;
}

function dragPolylinePoint(
  entity: PolylineEntity | Extract<DrawingEntity, { entityType: 'catmullRom' }>,
  index: number,
  pointType: DragPointType,
  newPoint: LngLat,
) {
  if (pointType === 'center') {
    const center = getDrawingDragCenter(entity);
    if (!center) return entity;
    const dx = newPoint[0] - center[0];
    const dy = newPoint[1] - center[1];
    return { ...entity, points: entity.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
  }

  const points = [...entity.points];
  points[index] = { ...points[index]!, ...toGeoPoint(newPoint) };
  return { ...entity, points };
}

function dragBezierPoint(
  entity: BezierEntity,
  index: number,
  pointType: DragPointType,
  newPoint: LngLat,
  altKey: boolean,
): BezierEntity {
  const anchors = entity.anchors.map((a) => ({ ...a }));
  anchors[index] = draggedBezierAnchor(anchors[index]!, pointType, newPoint, altKey);
  return { ...entity, anchors };
}

function dragArcPoint(entity: ArcEntity, index: number, newPoint: LngLat): ArcEntity {
  const e = { ...entity };
  if (index === 0) e.start = toGeoPoint(newPoint);
  else if (index === 1) e.mid = toGeoPoint(newPoint);
  else if (index === 2) e.end = toGeoPoint(newPoint);
  return e;
}

function dragRectPoint(
  entity: RectEntity,
  index: number,
  pointType: DragPointType,
  newPoint: LngLat,
): RectEntity {
  if (pointType === 'center') {
    const [cx, cy] = rectCenter(entity);
    const dx = newPoint[0] - cx;
    const dy = newPoint[1] - cy;
    return {
      ...entity,
      p1: { x: entity.p1.x + dx, y: entity.p1.y + dy },
      p2: { x: entity.p2.x + dx, y: entity.p2.y + dy },
    };
  }
  if (pointType === 'rotate')
    return { ...entity, rotation: rectRotationFromHandle(entity, newPoint) };

  const next = resizeRotatedRect(entity, index, newPoint);
  return { ...entity, p1: next.p1, p2: next.p2 };
}

function dragPolygonPoint(
  entity: PolygonEntity,
  index: number,
  pointType: DragPointType,
  newPoint: LngLat,
): PolygonEntity {
  if (pointType === 'center') {
    const cx = entity.points.reduce((s, p) => s + p.x, 0) / entity.points.length;
    const cy = entity.points.reduce((s, p) => s + p.y, 0) / entity.points.length;
    const dx = newPoint[0] - cx;
    const dy = newPoint[1] - cy;
    const points = entity.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    return { ...entity, points };
  }

  const points = [...entity.points];
  points[index] = { ...points[index]!, ...toGeoPoint(newPoint) };
  if (polygonSelfIntersects(pointsToCoords(points))) return entity;
  return { ...entity, points };
}
