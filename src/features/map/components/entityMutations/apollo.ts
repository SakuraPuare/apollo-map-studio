import type { DragPointType } from '@/types/editor';
import type {
  ApolloEntity,
  SourceArcInfo,
  SourceBezierInfo,
  SourceCatmullRomInfo,
  SourceDrawInfo,
  SourceRectInfo,
} from '@/types/apollo';
import { getSource, getSourceRect } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import type { LngLat } from '@/core/geometry/interpolate';
import {
  catmullRom,
  closePolygonRing,
  cubicBezier,
  openPolygonRing,
  threePointArc,
} from '@/core/geometry/interpolate';
import { isPolygonClosedElement, type MapElementType } from '@/core/elementDescriptors';
import { anchorToRuntime } from '@/core/geometry/anchorConvert';
import { coordsToPoints, toGeoPoint, toLngLat } from '@/core/geometry/coords';
import {
  deleteVertex as deleteApolloVertex,
  getEditPoints as getApolloEditPoints,
  moveEntity as moveApolloEntity,
  setAllEditPoints as setAllApolloEditPoints,
  setEditPoint as setApolloEditPoint,
} from '@/core/entityOps';
import { rectCenter, rectPolygonPoints, rectRotationFromHandle, resizeRotatedRect } from './rect';
import { draggedBezierAnchor, toggleSmoothAnchors } from './bezierAnchors';

type RectSourceEntity<E> = E extends { polygon: unknown }
  ? '_sourceRect' extends keyof E
    ? E
    : never
  : never;

type ApolloRectSourceEntity = RectSourceEntity<ApolloEntity>;

function hasRectSource(
  entity: ApolloEntity,
): entity is ApolloRectSourceEntity & { _sourceRect: SourceRectInfo } {
  return getSourceRect(entity) !== undefined && 'polygon' in entity;
}

function withSourceRect<TEntity extends ApolloRectSourceEntity>(
  entity: TEntity,
  sourceRect: SourceRectInfo,
): TEntity {
  // rectCorners always returns a closed 5-point ring; re-apply the element's
  // official closure convention so parkingSpace stays a 4-point open ring
  // while closed polygons keep their repeated first point.
  const coords = rectPolygonPoints(sourceRect).map((point) => [point.x, point.y] as LngLat);
  const ring = isPolygonClosedElement(entity.entityType as MapElementType)
    ? closePolygonRing(coords)
    : openPolygonRing(coords);
  return {
    ...entity,
    polygon: { points: ring.map(([x, y]) => ({ x, y })) },
    _sourceRect: sourceRect,
  };
}

export function getApolloDragCenter(entity: ApolloEntity): LngLat | null {
  const sourceRect = getSourceRect(entity);
  if (sourceRect) return rectCenter(sourceRect);

  const pts = getApolloEditPoints(entity);
  if (pts.length === 0) return null;
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  return [cx, cy];
}

export function deleteApolloEntityVertex(entity: ApolloEntity, index: number): MapEntity | null {
  if (getSourceRect(entity)) return entity;
  return deleteApolloVertex(entity, index);
}

interface BezierSourceDragContext {
  entity: ApolloEntity;
  source: SourceBezierInfo;
  index: number;
  pointType: DragPointType;
  newPoint: LngLat;
  altKey: boolean;
}

function withBezierSourceAnchors(
  entity: ApolloEntity,
  source: SourceBezierInfo,
  anchors: SourceBezierInfo['anchors'],
): ApolloEntity {
  const runtimeAnchors = anchors.map(anchorToRuntime);
  const newCurvePoints = coordsToPoints(cubicBezier(runtimeAnchors));
  const newSource: SourceDrawInfo = { ...source, anchors };
  const updated = setAllApolloEditPoints(entity, newCurvePoints);
  return { ...updated, _source: newSource } as ApolloEntity;
}

function applyBezierSourceDrag({
  entity,
  source,
  index,
  pointType,
  newPoint,
  altKey,
}: BezierSourceDragContext): MapEntity {
  const anchors = source.anchors!.map((a) => ({ ...a }));
  anchors[index] = draggedBezierAnchor(anchors[index]!, pointType, newPoint, altKey);
  return withBezierSourceAnchors(entity, source, anchors);
}

function applyArcSourceDrag(
  entity: ApolloEntity,
  source: SourceArcInfo,
  index: number,
  newPoint: LngLat,
): MapEntity {
  const arcPoints = [...source.arcPoints!] as [GeoPoint, GeoPoint, GeoPoint];
  if (index >= 0 && index < 3) arcPoints[index] = toGeoPoint(newPoint);
  const [s, m, e] = arcPoints;
  const newCurvePoints = coordsToPoints(threePointArc(toLngLat(s), toLngLat(m), toLngLat(e)));
  const newSource: SourceDrawInfo = { ...source, arcPoints };
  const updated = setAllApolloEditPoints(entity, newCurvePoints);
  return { ...updated, _source: newSource } as MapEntity;
}

function applyCatmullRomSourceDrag(
  entity: ApolloEntity,
  source: SourceCatmullRomInfo,
  index: number,
  pointType: DragPointType,
  newPoint: LngLat,
): MapEntity {
  if (pointType !== 'vertex' || index < 0 || index >= source.points.length) return entity;
  const points = source.points.map((point) => ({ ...point }));
  points[index] = toGeoPoint(newPoint);
  const newCurvePoints = coordsToPoints(catmullRom(points.map(toLngLat)));
  const newSource: SourceDrawInfo = { ...source, points };
  const updated = setAllApolloEditPoints(entity, newCurvePoints);
  return { ...updated, _source: newSource } as MapEntity;
}

function applyRectSourceDrag(
  entity: ApolloRectSourceEntity,
  sourceRect: SourceRectInfo,
  index: number,
  pointType: DragPointType,
  newPoint: LngLat,
): MapEntity {
  if (pointType === 'rotate') {
    const newRect: SourceRectInfo = {
      ...sourceRect,
      rotation: rectRotationFromHandle(sourceRect, newPoint),
    };
    return withSourceRect(entity, newRect);
  }

  if (pointType === 'vertex') {
    const newRect = resizeRotatedRect(sourceRect, index, newPoint);
    return withSourceRect(entity, newRect);
  }

  if (pointType === 'center') {
    const [cx, cy] = rectCenter(sourceRect);
    const dx = newPoint[0] - cx;
    const dy = newPoint[1] - cy;
    const newRect: SourceRectInfo = {
      p1: { x: sourceRect.p1.x + dx, y: sourceRect.p1.y + dy },
      p2: { x: sourceRect.p2.x + dx, y: sourceRect.p2.y + dy },
      rotation: sourceRect.rotation,
    };
    return withSourceRect(entity, newRect);
  }

  return entity;
}

export function applyApolloDrag(
  entity: ApolloEntity,
  index: number,
  pointType: DragPointType,
  newPoint: LngLat,
  altKey = false,
): MapEntity {
  const source = getSource(entity);

  if (source?.drawTool === 'drawBezier' && source.anchors) {
    return applyBezierSourceDrag({ entity, source, index, pointType, newPoint, altKey });
  }

  if (source?.drawTool === 'drawArc' && source.arcPoints) {
    return applyArcSourceDrag(entity, source, index, newPoint);
  }

  if (source?.drawTool === 'drawCatmullRom' && source.points) {
    return applyCatmullRomSourceDrag(entity, source, index, pointType, newPoint);
  }

  if (hasRectSource(entity)) {
    return applyRectSourceDrag(entity, entity._sourceRect, index, pointType, newPoint);
  }

  if (pointType === 'center') {
    const pts = getApolloEditPoints(entity);
    if (pts.length === 0) return entity;
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    return moveApolloEntity(entity, newPoint[0] - cx, newPoint[1] - cy);
  }

  return setApolloEditPoint(entity, index, toGeoPoint(newPoint));
}

/** Alt+点击 Apollo 贝塞尔源实体的锚点：尖角 ↔ 平滑切换 */
export function toggleSmoothApollo(entity: ApolloEntity, index: number): ApolloEntity {
  const source = getSource(entity);
  if (source?.drawTool !== 'drawBezier') return entity;

  const anchors = toggleSmoothAnchors(source.anchors, index);
  return withBezierSourceAnchors(entity, source, anchors);
}
