import type { MapEntity } from '@/types/entities';
import type { ApolloEntity, Curve, RoadEntity } from '@/types/apollo';
import { rectCorners } from './interpolate';
import { BoundsAccumulator, type Bounds } from './primitives';

export type EntityBounds = Bounds;

export function boundsForEntity(entity: MapEntity): EntityBounds | null {
  const accumulator = new BoundsAccumulator();
  addEntityBounds(entity, accumulator);
  return accumulator.result();
}

export function boundsCenter(bounds: EntityBounds): [number, number] {
  return [(bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2];
}

export function isTinyBounds(bounds: EntityBounds): boolean {
  return Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) < 1e-7;
}

function addEntityBounds(entity: MapEntity, accumulator: BoundsAccumulator): void {
  switch (entity.entityType) {
    case 'polyline':
    case 'catmullRom':
    case 'polygon':
      accumulator.addPoints(entity.points);
      return;
    case 'bezier':
      for (const anchor of entity.anchors) {
        accumulator.addPoint(anchor.point);
        if (anchor.handleIn) accumulator.addPoint(anchor.handleIn);
        if (anchor.handleOut) accumulator.addPoint(anchor.handleOut);
      }
      return;
    case 'arc':
      accumulator.addPoint(entity.start);
      accumulator.addPoint(entity.mid);
      accumulator.addPoint(entity.end);
      return;
    case 'rect':
      accumulator.addCoords(
        rectCorners([entity.p1.x, entity.p1.y], [entity.p2.x, entity.p2.y], entity.rotation),
      );
      return;
    default:
      addApolloBounds(entity, accumulator);
  }
}

function addApolloBounds(entity: ApolloEntity, accumulator: BoundsAccumulator): void {
  if (addPolygonBounds(entity, accumulator)) return;

  switch (entity.entityType) {
    case 'lane':
      accumulator.addCurve(entity.leftBoundary.curve);
      accumulator.addCurve(entity.rightBoundary.curve);
      accumulator.addCurve(entity.centralCurve);
      return;
    case 'signal':
      accumulator.addPoints(entity.boundary.points);
      addCurveListBounds(entity.stopLines, accumulator);
      for (const subsignal of entity.subsignals) {
        if (subsignal.location) accumulator.addPoint(subsignal.location);
      }
      return;
    case 'stopSign':
    case 'yieldSign':
      addCurveListBounds(entity.stopLines, accumulator);
      return;
    case 'speedBump':
      addCurveListBounds(entity.position, accumulator);
      return;
    case 'road':
      addRoadBounds(entity, accumulator);
      return;
    default:
      return;
  }
}

function addPolygonBounds(entity: ApolloEntity, accumulator: BoundsAccumulator): boolean {
  switch (entity.entityType) {
    case 'junction':
    case 'parkingSpace':
    case 'parkingLot':
    case 'crosswalk':
    case 'clearArea':
    case 'pncJunction':
    case 'barrierGate':
    case 'area':
    case 'speedControl':
      accumulator.addPoints(entity.polygon.points);
      return true;
    default:
      return false;
  }
}

function addCurveListBounds(curves: readonly Curve[], accumulator: BoundsAccumulator): void {
  for (const curve of curves) accumulator.addCurve(curve);
}

function addRoadBounds(road: RoadEntity, accumulator: BoundsAccumulator): void {
  for (const section of road.sections) {
    const boundary = section.boundary;
    if (!boundary) continue;
    for (const edge of boundary.outerPolygon.edges) accumulator.addCurve(edge.curve);
    for (const hole of boundary.holes) {
      for (const edge of hole.edges) accumulator.addCurve(edge.curve);
    }
  }
}
