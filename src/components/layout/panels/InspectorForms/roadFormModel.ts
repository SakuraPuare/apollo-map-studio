import type { RoadFormValues } from '@/lib/schemas';
import type { BoundaryEdge, RoadBoundary, RoadEntity, RoadSection } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { nextSubId, SUB_PREFIX } from '@/lib/idGenerator';
import { curvePoints } from '@/core/geometry/primitives';
import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import { shouldSkipOptionalEnumWrite } from './formSync';

const ROAD_TYPE_FALLBACK: RoadFormValues['type'] = 'UNKNOWN_ROAD';

export const roadEdgeTypeOptions = [
  'UNKNOWN',
  'NORMAL',
  'LEFT_BOUNDARY',
  'RIGHT_BOUNDARY',
] as const;

export type RoadEdgeType = BoundaryEdge['type'];

export function roadFormValuesFromEntity(entity: RoadEntity): RoadFormValues {
  return { type: entity.type ?? ROAD_TYPE_FALLBACK };
}

export function applyRoadFormValuesToEntity(
  entity: RoadEntity,
  value: Partial<RoadFormValues>,
): RoadEntity | null {
  if (shouldSkipOptionalEnumWrite(value.type, entity.type, ROAD_TYPE_FALLBACK)) return null;
  return { ...entity, type: value.type };
}

function samePoints(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.x !== b[i]!.x || a[i]!.y !== b[i]!.y) return false;
  }
  return true;
}

function defaultEdge(): BoundaryEdge {
  return {
    curve: pointsToCurve([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ]),
    type: 'NORMAL',
  };
}

function mapSection(
  road: RoadEntity,
  sectionIndex: number,
  mapper: (section: RoadSection) => RoadSection,
): RoadEntity {
  const section = road.sections[sectionIndex];
  if (!section) return road;
  const next = mapper(section);
  if (next === section) return road;
  return {
    ...road,
    sections: road.sections.map((current, index) => (index === sectionIndex ? next : current)),
  };
}

function mapBoundary(
  road: RoadEntity,
  sectionIndex: number,
  mapper: (boundary: RoadBoundary) => RoadBoundary,
): RoadEntity {
  return mapSection(road, sectionIndex, (section) => {
    if (!section.boundary) return section;
    const next = mapper(section.boundary);
    if (next === section.boundary) return section;
    return { ...section, boundary: next };
  });
}

function updateEdgePoints(edge: BoundaryEdge, points: readonly GeoPoint[]): BoundaryEdge {
  if (samePoints(curvePoints(edge.curve), points)) return edge;
  return { ...edge, curve: pointsToCurve([...points]) };
}

function withEdges(
  polygon: RoadBoundary['outerPolygon'],
  edges: BoundaryEdge[],
): RoadBoundary['outerPolygon'] {
  return edges === polygon.edges ? polygon : { ...polygon, edges };
}

export function updateRoadSectionId(
  road: RoadEntity,
  sectionIndex: number,
  id: string,
): RoadEntity {
  return mapSection(road, sectionIndex, (section) =>
    section.id === id ? section : { ...section, id },
  );
}

export function addRoadSection(road: RoadEntity): RoadEntity {
  const existingIds = road.sections.map((section) => section.id);
  const sectionId = nextSubId(SUB_PREFIX.section, existingIds);
  return { ...road, sections: [...road.sections, { id: sectionId, laneIds: [] }] };
}

export function removeRoadSection(road: RoadEntity, sectionIndex: number): RoadEntity {
  if (sectionIndex < 0 || sectionIndex >= road.sections.length) return road;
  return { ...road, sections: road.sections.filter((_, index) => index !== sectionIndex) };
}

export function updateRoadSectionLaneId(
  road: RoadEntity,
  sectionIndex: number,
  laneIndex: number,
  laneId: string,
): RoadEntity {
  return mapSection(road, sectionIndex, (section) => {
    if (laneIndex < 0 || laneIndex >= section.laneIds.length) return section;
    if (section.laneIds[laneIndex] === laneId) return section;
    return {
      ...section,
      laneIds: section.laneIds.map((current, index) => (index === laneIndex ? laneId : current)),
    };
  });
}

export function addRoadSectionLane(road: RoadEntity, sectionIndex: number): RoadEntity {
  return mapSection(road, sectionIndex, (section) => ({
    ...section,
    laneIds: [...section.laneIds, ''],
  }));
}

export function removeRoadSectionLane(
  road: RoadEntity,
  sectionIndex: number,
  laneIndex: number,
): RoadEntity {
  return mapSection(road, sectionIndex, (section) => {
    if (laneIndex < 0 || laneIndex >= section.laneIds.length) return section;
    return { ...section, laneIds: section.laneIds.filter((_, index) => index !== laneIndex) };
  });
}

export function updateRoadJunctionId(road: RoadEntity, raw: string): RoadEntity {
  const trimmed = raw.trim();
  const next = trimmed === '' ? null : trimmed;
  if (road.junctionId === next) return road;
  return { ...road, junctionId: next };
}

/** @public */
export function ensureRoadSectionBoundary(road: RoadEntity, sectionIndex: number): RoadEntity {
  return mapSection(road, sectionIndex, (section) =>
    section.boundary
      ? section
      : { ...section, boundary: { outerPolygon: { edges: [] }, holes: [] } },
  );
}

export function removeRoadSectionBoundary(road: RoadEntity, sectionIndex: number): RoadEntity {
  return mapSection(road, sectionIndex, (section) => {
    if (!section.boundary) return section;
    const { boundary: _boundary, ...rest } = section;
    void _boundary;
    return rest;
  });
}

export function addRoadOuterEdge(road: RoadEntity, sectionIndex: number): RoadEntity {
  const ensured = ensureRoadSectionBoundary(road, sectionIndex);
  return mapBoundary(ensured, sectionIndex, (boundary) => ({
    ...boundary,
    outerPolygon: withEdges(boundary.outerPolygon, [...boundary.outerPolygon.edges, defaultEdge()]),
  }));
}

export function removeRoadOuterEdge(
  road: RoadEntity,
  sectionIndex: number,
  edgeIndex: number,
): RoadEntity {
  return mapBoundary(road, sectionIndex, (boundary) => {
    if (edgeIndex < 0 || edgeIndex >= boundary.outerPolygon.edges.length) return boundary;
    return {
      ...boundary,
      outerPolygon: withEdges(
        boundary.outerPolygon,
        boundary.outerPolygon.edges.filter((_, index) => index !== edgeIndex),
      ),
    };
  });
}

export function updateRoadOuterEdgeType(
  road: RoadEntity,
  sectionIndex: number,
  edgeIndex: number,
  type: RoadEdgeType,
): RoadEntity {
  return mapBoundary(road, sectionIndex, (boundary) => {
    const edge = boundary.outerPolygon.edges[edgeIndex];
    if (!edge || edge.type === type) return boundary;
    const edges = boundary.outerPolygon.edges.map((current, index) =>
      index === edgeIndex ? { ...current, type } : current,
    );
    return {
      ...boundary,
      outerPolygon: withEdges(boundary.outerPolygon, edges),
    };
  });
}

export function updateRoadOuterEdgePoints(
  road: RoadEntity,
  sectionIndex: number,
  edgeIndex: number,
  points: readonly GeoPoint[],
): RoadEntity {
  return mapBoundary(road, sectionIndex, (boundary) => {
    const edge = boundary.outerPolygon.edges[edgeIndex];
    if (!edge) return boundary;
    const nextEdge = updateEdgePoints(edge, points);
    if (nextEdge === edge) return boundary;
    return {
      ...boundary,
      outerPolygon: withEdges(
        boundary.outerPolygon,
        boundary.outerPolygon.edges.map((current, index) =>
          index === edgeIndex ? nextEdge : current,
        ),
      ),
    };
  });
}

export function addRoadHole(road: RoadEntity, sectionIndex: number): RoadEntity {
  const ensured = ensureRoadSectionBoundary(road, sectionIndex);
  return mapBoundary(ensured, sectionIndex, (boundary) => ({
    ...boundary,
    holes: [...boundary.holes, { edges: [] }],
  }));
}

export function removeRoadHole(
  road: RoadEntity,
  sectionIndex: number,
  holeIndex: number,
): RoadEntity {
  return mapBoundary(road, sectionIndex, (boundary) => {
    if (holeIndex < 0 || holeIndex >= boundary.holes.length) return boundary;
    return { ...boundary, holes: boundary.holes.filter((_, index) => index !== holeIndex) };
  });
}

export function addRoadHoleEdge(
  road: RoadEntity,
  sectionIndex: number,
  holeIndex: number,
): RoadEntity {
  return mapBoundary(road, sectionIndex, (boundary) => {
    const hole = boundary.holes[holeIndex];
    if (!hole) return boundary;
    return {
      ...boundary,
      holes: boundary.holes.map((current, index) =>
        index === holeIndex ? { ...current, edges: [...current.edges, defaultEdge()] } : current,
      ),
    };
  });
}

export function removeRoadHoleEdge(
  road: RoadEntity,
  sectionIndex: number,
  holeIndex: number,
  edgeIndex: number,
): RoadEntity {
  return mapBoundary(road, sectionIndex, (boundary) => {
    const hole = boundary.holes[holeIndex];
    if (!hole || edgeIndex < 0 || edgeIndex >= hole.edges.length) return boundary;
    return {
      ...boundary,
      holes: boundary.holes.map((current, index) =>
        index === holeIndex
          ? { ...current, edges: current.edges.filter((_, i) => i !== edgeIndex) }
          : current,
      ),
    };
  });
}

export function updateRoadHoleEdgeType(
  road: RoadEntity,
  sectionIndex: number,
  holeIndex: number,
  edgeIndex: number,
  type: RoadEdgeType,
): RoadEntity {
  return mapBoundary(road, sectionIndex, (boundary) => {
    const hole = boundary.holes[holeIndex];
    const edge = hole?.edges[edgeIndex];
    if (!hole || !edge || edge.type === type) return boundary;
    return {
      ...boundary,
      holes: boundary.holes.map((current, index) =>
        index === holeIndex
          ? {
              ...current,
              edges: current.edges.map((candidate, i) =>
                i === edgeIndex ? { ...candidate, type } : candidate,
              ),
            }
          : current,
      ),
    };
  });
}

export function updateRoadHoleEdgePoints(
  road: RoadEntity,
  sectionIndex: number,
  holeIndex: number,
  edgeIndex: number,
  points: readonly GeoPoint[],
): RoadEntity {
  return mapBoundary(road, sectionIndex, (boundary) => {
    const hole = boundary.holes[holeIndex];
    const edge = hole?.edges[edgeIndex];
    if (!hole || !edge) return boundary;
    const nextEdge = updateEdgePoints(edge, points);
    if (nextEdge === edge) return boundary;
    return {
      ...boundary,
      holes: boundary.holes.map((current, index) =>
        index === holeIndex
          ? {
              ...current,
              edges: current.edges.map((candidate, i) => (i === edgeIndex ? nextEdge : candidate)),
            }
          : current,
      ),
    };
  });
}
