/**
 * Convert a parsed OpenDRIVE document into Apollo HD map editor entities.
 *
 * OpenDRIVE local (x, y) coordinates are Apollo ENU meters. Every editor
 * MapEntity point is a WGS84 lon/lat GeoPoint, so all geometry is projected
 * with `makeProjection()` from the document's `header.geoReference` (or the
 * caller-supplied `options.projString`). If neither yields a usable PROJ
 * string, conversion falls back to an identity projection (ENU numbers are
 * left unconverted) and emits a `projection-missing` warning.
 *
 * IDs are namespaced to stay unique in the editor's global entity map:
 *   road: <road id>
 *   lane: <road id>:<lane id> (multi-section: <road id>:<section>:<lane id>)
 *   signal: signal:<road id>:<signal id>
 *   object: <type>:<road id>:<object id>
 *   junction / pncJunction: junction:<id> / pncJunction:<id>
 */

import type { MapEntity } from '@/types/entities';
import type {
  ApolloPolygon,
  LaneEntity,
  Passage,
  PassageGroup,
  RoadEntity,
  RoadSection,
} from '@/types/apollo';
import type {
  Junction,
  JunctionConnection,
  LaneSection,
  OpenDriveDocument,
  OpenDriveLane,
  OpenDriveRoad,
  RoadLinkEnd,
} from '@/io/opendrive/types';
import { effectiveRoadLength, evaluateRoadPose, roadPointToWorld } from '@/io/opendrive/geometry';
import { makeProjection, type PointXY, type Projection } from '@/io/proto/projection';
import {
  WGS84_IDENTITY_PROJ,
  addDiagnostic,
  buildLaneGeometry,
  buildObjectEntities,
  buildSignalEntities,
  convexHullEnu,
  createConversionContext,
  laneBoundsInSection,
  laneDirectionFor,
  mapLaneType,
  projectPolygon,
  sectionLanes,
  speedLimitMps,
  type ConversionContext,
  type EnuPoint,
  type OpenDriveConversionDiagnostic,
} from '@/io/opendrive/toApolloHelpers';

export type { OpenDriveConversionDiagnostic } from '@/io/opendrive/toApolloHelpers';

export interface OpenDriveApolloConversionOptions {
  /** Fallback PROJ.4 string when the XODR header has no geoReference. */
  projString?: string;
}

export interface OpenDriveApolloConversion {
  entities: MapEntity[];
  /** Sanitized PROJ.4 string used for ENU → lon/lat conversion. */
  projString: string;
  bounds?: [[number, number], [number, number]];
  diagnostics: OpenDriveConversionDiagnostic[];
}

const EPSILON = 1e-9;

interface LaneSectionInfo {
  section: LaneSection;
  index: number;
  start: number;
  end: number;
  laneEntityIds: Map<number, string>;
}

interface RoadInfo {
  road: OpenDriveRoad;
  entityId: string;
  sections: LaneSectionInfo[];
}

interface ConversionEnv {
  ctx: ConversionContext;
  roadInfosById: Map<string, RoadInfo>;
  junctionById: Map<string, Junction>;
}

interface LaneContext {
  roadInfo: RoadInfo;
  sectionInfo: LaneSectionInfo;
  lane: OpenDriveLane;
}

function identityProjection(): Projection {
  const copy = (point: PointXY): PointXY =>
    point.z === undefined ? { x: point.x, y: point.y } : { x: point.x, y: point.y, z: point.z };
  return { projString: WGS84_IDENTITY_PROJ, toLonLat: copy, fromLonLat: copy };
}

function resolveProjection(
  geoReference: string | undefined,
  optionProjString: string | undefined,
  hasGeometry: boolean,
  diagnostics: OpenDriveConversionDiagnostic[],
): Projection {
  const candidates: { source: string; value: string }[] = [];
  const headerText = geoReference?.trim();
  if (headerText) candidates.push({ source: 'header.geoReference', value: headerText });
  const optionText = optionProjString?.trim();
  if (optionText) candidates.push({ source: 'options.projString', value: optionText });

  for (const candidate of candidates) {
    if (!candidate.value.includes('+proj=')) {
      diagnostics.push({
        severity: 'warning',
        code: 'invalid-projection',
        message: `Invalid PROJ string from ${candidate.source}: missing +proj=; ignored`,
      });
      continue;
    }
    try {
      return makeProjection(candidate.value);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      diagnostics.push({
        severity: 'warning',
        code: 'invalid-projection',
        message: `Invalid PROJ string from ${candidate.source}: ${detail}; ignored`,
      });
    }
  }

  if (hasGeometry) {
    diagnostics.push({
      severity: 'warning',
      code: 'projection-missing',
      message:
        candidates.length === 0
          ? 'No geoReference or options.projString provided; using identity projection (OpenDRIVE ENU meters are NOT converted to lon/lat)'
          : 'No usable PROJ string provided; using identity projection (OpenDRIVE ENU meters are NOT converted to lon/lat)',
    });
  }
  return identityProjection();
}

function laneEntityId(
  roadEntityId: string,
  sectionIndex: number,
  sectionCount: number,
  laneId: number,
): string {
  return sectionCount <= 1
    ? `${roadEntityId}:${laneId}`
    : `${roadEntityId}:${sectionIndex}:${laneId}`;
}

function hasPlanViewOverlap(road: OpenDriveRoad, start: number, end: number): boolean {
  return road.planView.some(
    (geometry) => geometry.s < end - EPSILON && geometry.s + geometry.length > start + EPSILON,
  );
}

function buildRoadInfos(doc: OpenDriveDocument, ctx: ConversionContext): RoadInfo[] {
  const usedRoadIds = new Set<string>();
  const roadInfos: RoadInfo[] = [];

  for (const road of doc.roads) {
    let baseId = road.id;
    if (!baseId) {
      baseId = `road-${roadInfos.length}`;
      addDiagnostic(
        ctx,
        'warning',
        'road-missing-id',
        `Road at index ${roadInfos.length} has no id; using "${baseId}"`,
      );
    }
    let entityId = baseId;
    if (usedRoadIds.has(entityId)) {
      let suffix = 2;
      while (usedRoadIds.has(`${baseId}#${suffix}`)) suffix += 1;
      entityId = `${baseId}#${suffix}`;
      addDiagnostic(
        ctx,
        'warning',
        'duplicate-road-id',
        `Duplicate OpenDRIVE road id "${baseId}"; entity id changed to "${entityId}"`,
      );
    }
    usedRoadIds.add(entityId);

    const sections = [...road.laneSections].sort((a, b) => a.s - b.s);
    const roadLength = effectiveRoadLength(road);
    if (sections.length === 0) {
      addDiagnostic(
        ctx,
        'warning',
        'road-no-lane-sections',
        `Road "${road.id}" has no laneSection; no lanes created`,
      );
    }
    if (road.planView.length === 0) {
      addDiagnostic(
        ctx,
        'warning',
        'road-no-geometry',
        `Road "${road.id}" has no planView geometry; no lanes created`,
      );
    }

    const sectionInfos: LaneSectionInfo[] = sections.map((section, index) => {
      const start = section.s;
      const end = index + 1 < sections.length ? sections[index + 1]!.s : roadLength;
      const laneEntityIds = new Map<number, string>();
      if (end <= start + EPSILON) {
        addDiagnostic(
          ctx,
          'warning',
          'lane-section-degenerate',
          `Road "${road.id}" laneSection ${index} has non-positive extent (${start}..${end}); skipped`,
        );
        return { section, index, start, end, laneEntityIds };
      }
      if (road.planView.length === 0) {
        return { section, index, start, end, laneEntityIds };
      }
      if (!hasPlanViewOverlap(road, start, end)) {
        addDiagnostic(
          ctx,
          'warning',
          'lane-section-no-geometry',
          `Road "${road.id}" laneSection ${index} (s ${start}..${end}) has no planView geometry overlap; skipped`,
        );
        return { section, index, start, end, laneEntityIds };
      }
      for (const lane of sectionLanes(section)) {
        if (laneEntityIds.has(lane.id)) {
          addDiagnostic(
            ctx,
            'warning',
            'duplicate-lane-id',
            `Road "${road.id}" laneSection ${index} repeats lane id ${lane.id}; duplicate ignored`,
          );
          continue;
        }
        laneEntityIds.set(lane.id, laneEntityId(entityId, index, sections.length, lane.id));
      }
      return { section, index, start, end, laneEntityIds };
    });

    roadInfos.push({ road, entityId, sections: sectionInfos });
  }
  return roadInfos;
}

function sectionForContactPoint(
  roadInfo: RoadInfo | undefined,
  contactPoint: string | undefined,
): LaneSectionInfo | undefined {
  if (!roadInfo) return undefined;
  const withLanes = roadInfo.sections.filter((section) => section.laneEntityIds.size > 0);
  const candidates = withLanes.length > 0 ? withLanes : roadInfo.sections;
  if (candidates.length === 0) return undefined;
  return contactPoint === 'end' ? candidates[candidates.length - 1] : candidates[0];
}

function findLaneIdAnySection(roadInfo: RoadInfo | undefined, laneId: number): string | null {
  if (!roadInfo) return null;
  for (const section of roadInfo.sections) {
    const id = section.laneEntityIds.get(laneId);
    if (id) return id;
  }
  return null;
}

function resolveViaJunction(
  env: ConversionEnv,
  sourceRoadId: string,
  laneId: number,
  junctionId: string,
  direction: 'predecessor' | 'successor',
): string[] {
  const junction = env.junctionById.get(junctionId);
  if (!junction) return [];
  const results = new Set<string>();
  for (const connection of junction.connections) {
    for (const link of connection.laneLinks) {
      if (direction === 'successor') {
        if (connection.incomingRoad !== sourceRoadId || link.from !== laneId) continue;
        const connecting = env.roadInfosById.get(connection.connectingRoad);
        const targetSection = sectionForContactPoint(connecting, connection.contactPoint);
        const targetId =
          targetSection?.laneEntityIds.get(link.to) ?? findLaneIdAnySection(connecting, link.to);
        if (targetId) results.add(targetId);
      } else {
        if (connection.connectingRoad !== sourceRoadId || link.to !== laneId) continue;
        const incoming = env.roadInfosById.get(connection.incomingRoad);
        const sourceId = findLaneIdAnySection(incoming, link.from);
        if (sourceId) results.add(sourceId);
      }
    }
  }
  return Array.from(results);
}

function resolveRoadLinkLane(
  env: ConversionEnv,
  laneContext: LaneContext,
  linkEnd: RoadLinkEnd,
  laneId: number,
  direction: 'predecessor' | 'successor',
): string[] {
  const { roadInfo, sectionInfo } = laneContext;
  if (linkEnd.elementType === 'junction' && linkEnd.elementId) {
    const ids = resolveViaJunction(env, roadInfo.road.id, laneId, linkEnd.elementId, direction);
    if (ids.length === 0) {
      addDiagnostic(
        env.ctx,
        'warning',
        'lane-link-unresolved',
        `Lane ${laneId} on road ${roadInfo.road.id} section ${sectionInfo.index}: ${direction} through junction ${linkEnd.elementId} not resolved`,
      );
    }
    return ids;
  }
  if ((linkEnd.elementType === 'road' || linkEnd.elementType === undefined) && linkEnd.elementId) {
    const target = env.roadInfosById.get(linkEnd.elementId);
    const targetSection = sectionForContactPoint(target, linkEnd.contactPoint);
    const id = targetSection?.laneEntityIds.get(laneId) ?? findLaneIdAnySection(target, laneId);
    if (!id) {
      addDiagnostic(
        env.ctx,
        'warning',
        'lane-link-unresolved',
        `Lane ${laneId} on road ${roadInfo.road.id} section ${sectionInfo.index}: ${direction} lane ${laneId} not found on road ${linkEnd.elementId}`,
      );
      return [];
    }
    return [id];
  }
  return [];
}

function resolveLaneLinks(
  env: ConversionEnv,
  laneContext: LaneContext,
  direction: 'predecessor' | 'successor',
): string[] {
  const { roadInfo, sectionInfo, lane } = laneContext;
  const laneLinkId = direction === 'predecessor' ? lane.link?.predecessor : lane.link?.successor;
  if (laneLinkId === undefined) return [];
  const atEdge =
    direction === 'predecessor'
      ? sectionInfo.index === 0
      : sectionInfo.index === roadInfo.sections.length - 1;
  const roadLinkEnd =
    direction === 'predecessor' ? roadInfo.road.link?.predecessor : roadInfo.road.link?.successor;
  if (atEdge && roadLinkEnd) {
    return resolveRoadLinkLane(env, laneContext, roadLinkEnd, laneLinkId, direction);
  }
  const targetSection =
    roadInfo.sections[direction === 'predecessor' ? sectionInfo.index - 1 : sectionInfo.index + 1];
  const id = targetSection?.laneEntityIds.get(laneLinkId) ?? null;
  if (!id) {
    addDiagnostic(
      env.ctx,
      'warning',
      'lane-link-unresolved',
      `Lane ${lane.id} on road ${roadInfo.road.id} section ${sectionInfo.index}: ${direction} lane ${laneLinkId} not found`,
    );
    return [];
  }
  return [id];
}

interface NeighborIds {
  leftNeighborForwardIds: string[];
  leftNeighborReverseIds: string[];
  rightNeighborForwardIds: string[];
  rightNeighborReverseIds: string[];
}

function computeNeighbors(laneContext: LaneContext, rule: string): NeighborIds {
  const { sectionInfo, lane } = laneContext;
  const result: NeighborIds = {
    leftNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborForwardIds: [],
    rightNeighborReverseIds: [],
  };
  const myDirection = laneDirectionFor(rule, lane.id);
  const assign = (side: 'left' | 'right', neighborId: number) => {
    const id = sectionInfo.laneEntityIds.get(neighborId);
    if (!id) return;
    const neighbor = sectionLanes(sectionInfo.section).find(
      (candidate) => candidate.id === neighborId,
    );
    if (!neighbor) return;
    const sameDirection = laneDirectionFor(rule, neighbor.id) === myDirection;
    const bucket =
      side === 'left'
        ? sameDirection
          ? result.leftNeighborForwardIds
          : result.leftNeighborReverseIds
        : sameDirection
          ? result.rightNeighborForwardIds
          : result.rightNeighborReverseIds;
    bucket.push(id);
  };
  const sign = lane.id > 0 ? 1 : -1;
  const leftCandidate = lane.id + 1;
  if (leftCandidate * sign > 0) assign('left', leftCandidate);
  else if (leftCandidate === 0) assign('left', -sign);
  const rightCandidate = lane.id - 1;
  if (rightCandidate * sign > 0) assign('right', rightCandidate);
  else if (rightCandidate === 0) assign('right', -sign);
  return result;
}

function resolveRoadJunctionId(road: OpenDriveRoad, env: ConversionEnv): string | null {
  if (!road.junction || road.junction === '-1') return null;
  if (!env.junctionById.has(road.junction)) {
    addDiagnostic(
      env.ctx,
      'warning',
      'unknown-junction',
      `Road "${road.id}" references undefined junction "${road.junction}"`,
    );
    return null;
  }
  return `junction:${road.junction}`;
}

function buildLaneEntity(
  env: ConversionEnv,
  laneContext: LaneContext,
  laneId: string,
  junctionId: string | null,
): LaneEntity | null {
  const { roadInfo, sectionInfo, lane } = laneContext;
  const geometry = buildLaneGeometry(env.ctx, roadInfo.road, sectionInfo.section, lane, {
    start: sectionInfo.start,
    end: sectionInfo.end,
  });
  if (!geometry) {
    addDiagnostic(
      env.ctx,
      'warning',
      'lane-geometry-unavailable',
      `Lane ${lane.id} on road ${roadInfo.road.id} section ${sectionInfo.index}: no sampled geometry`,
    );
    return null;
  }
  const entity: LaneEntity = {
    id: laneId,
    entityType: 'lane',
    centralCurve: geometry.centralCurve,
    leftBoundary: geometry.leftBoundary,
    rightBoundary: geometry.rightBoundary,
    length: geometry.length,
    type: mapLaneType(lane.type, env.ctx),
    turn: 'NO_TURN',
    direction: laneDirectionFor(roadInfo.road.rule, lane.id),
    predecessorIds: resolveLaneLinks(env, laneContext, 'predecessor'),
    successorIds: resolveLaneLinks(env, laneContext, 'successor'),
    ...computeNeighbors(laneContext, roadInfo.road.rule),
    selfReverseLaneIds: [],
    junctionId,
    overlapIds: [],
    leftSamples: geometry.leftSamples,
    rightSamples: geometry.rightSamples,
    leftRoadSamples: [],
    rightRoadSamples: [],
  };
  const speedLimit = speedLimitMps(lane, env.ctx);
  if (speedLimit !== undefined) entity.speedLimit = speedLimit;
  return entity;
}

function buildRoadEntities(env: ConversionEnv, roadInfos: RoadInfo[]): MapEntity[] {
  const out: MapEntity[] = [];
  for (const roadInfo of roadInfos) {
    const road = roadInfo.road;
    const junctionId = resolveRoadJunctionId(road, env);
    const sections: RoadSection[] = [];
    const laneEntities: LaneEntity[] = [];
    for (const sectionInfo of roadInfo.sections) {
      const laneIds: string[] = [];
      for (const lane of sectionLanes(sectionInfo.section)) {
        const laneId = sectionInfo.laneEntityIds.get(lane.id);
        if (!laneId) continue;
        const entity = buildLaneEntity(env, { roadInfo, sectionInfo, lane }, laneId, junctionId);
        if (!entity) continue;
        laneEntities.push(entity);
        laneIds.push(laneId);
      }
      sections.push({ id: `${roadInfo.entityId}:section:${sectionInfo.index}`, laneIds });
    }
    const roadEntity: RoadEntity = {
      id: roadInfo.entityId,
      entityType: 'road',
      sections,
      junctionId,
    };
    out.push(roadEntity, ...laneEntities);
    out.push(...buildSignalEntities(env.ctx, road, roadInfo.entityId));
    out.push(...buildObjectEntities(env.ctx, road, roadInfo.entityId));
  }
  return out;
}

function addRoadFootprintPoints(roadInfo: RoadInfo, points: EnuPoint[]): void {
  const road = roadInfo.road;
  for (const geometry of road.planView) {
    points.push({ x: geometry.x, y: geometry.y });
    const end = evaluateRoadPose(road, geometry.s + geometry.length);
    points.push(end.z === undefined ? { x: end.x, y: end.y } : { x: end.x, y: end.y, z: end.z });
  }
  for (const sectionInfo of roadInfo.sections) {
    for (const lane of sectionLanes(sectionInfo.section)) {
      for (const s of [sectionInfo.start, sectionInfo.end]) {
        const bounds = laneBoundsInSection(road, sectionInfo.section, lane.id, s);
        if (!bounds) continue;
        const leftT = Math.max(bounds.innerT, bounds.outerT);
        const rightT = Math.min(bounds.innerT, bounds.outerT);
        for (const t of [leftT, rightT]) {
          const pose = roadPointToWorld(road, s, t);
          points.push(
            pose.z === undefined ? { x: pose.x, y: pose.y } : { x: pose.x, y: pose.y, z: pose.z },
          );
        }
      }
    }
  }
}

function collectJunctionPoints(env: ConversionEnv, junction: Junction): EnuPoint[] {
  const points: EnuPoint[] = [];
  for (const connection of junction.connections) {
    const connecting = env.roadInfosById.get(connection.connectingRoad);
    if (!connecting) {
      addDiagnostic(
        env.ctx,
        'warning',
        'junction-missing-road',
        `Junction "${junction.id}" connection "${connection.id}" references missing connecting road "${connection.connectingRoad}"`,
      );
    } else {
      addRoadFootprintPoints(connecting, points);
    }
    if (connection.incomingRoad && !env.roadInfosById.has(connection.incomingRoad)) {
      addDiagnostic(
        env.ctx,
        'warning',
        'junction-missing-road',
        `Junction "${junction.id}" connection "${connection.id}" references missing incoming road "${connection.incomingRoad}"`,
      );
    }
  }
  return points;
}

function buildPassageGroups(junction: Junction, env: ConversionEnv): PassageGroup[] {
  const byIncoming = new Map<string, JunctionConnection[]>();
  for (const connection of junction.connections) {
    const existing = byIncoming.get(connection.incomingRoad);
    if (existing) existing.push(connection);
    else byIncoming.set(connection.incomingRoad, [connection]);
  }
  const groups: PassageGroup[] = [];
  for (const [incomingRoad, connections] of byIncoming) {
    const passages: Passage[] = connections.map((connection) => {
      const laneIds = new Set<string>();
      const incoming = env.roadInfosById.get(connection.incomingRoad);
      const connecting = env.roadInfosById.get(connection.connectingRoad);
      const targetSection = sectionForContactPoint(connecting, connection.contactPoint);
      for (const link of connection.laneLinks) {
        const fromId = findLaneIdAnySection(incoming, link.from);
        if (fromId) laneIds.add(fromId);
        const toId =
          targetSection?.laneEntityIds.get(link.to) ?? findLaneIdAnySection(connecting, link.to);
        if (toId) laneIds.add(toId);
      }
      return {
        id: `${junction.id}:${connection.id}`,
        signalIds: [],
        yieldIds: [],
        stopSignIds: [],
        laneIds: Array.from(laneIds),
        type: 'UNKNOWN_PASSAGE',
      };
    });
    groups.push({ id: `${junction.id}:group:${incomingRoad}`, passages });
  }
  return groups;
}

function buildJunctionEntities(env: ConversionEnv, junctions: Junction[]): MapEntity[] {
  const out: MapEntity[] = [];
  for (const junction of junctions) {
    const hull = convexHullEnu(collectJunctionPoints(env, junction));
    const polygon: ApolloPolygon =
      hull.length >= 3 ? projectPolygon(env.ctx, hull) : { points: [] };
    if (hull.length < 3) {
      addDiagnostic(
        env.ctx,
        'warning',
        'junction-degenerate-polygon',
        `Junction "${junction.id}" has fewer than 3 boundary points; polygon left empty`,
      );
    }
    out.push({ id: `junction:${junction.id}`, entityType: 'junction', polygon, overlapIds: [] });
    out.push({
      id: `pncJunction:${junction.id}`,
      entityType: 'pncJunction',
      polygon: { points: polygon.points.map((point) => ({ ...point })) },
      overlapIds: [],
      passageGroups: buildPassageGroups(junction, env),
    });
  }
  return out;
}

/** Convert a parsed OpenDRIVE document into Apollo editor entities. */
export function convertOpenDriveToApolloEntities(
  doc: OpenDriveDocument,
  options: OpenDriveApolloConversionOptions = {},
): OpenDriveApolloConversion {
  if (!doc || !Array.isArray(doc.roads)) {
    return {
      entities: [],
      projString: WGS84_IDENTITY_PROJ,
      diagnostics: [
        {
          severity: 'warning',
          code: 'invalid-document',
          message: 'OpenDRIVE document has no roads array',
        },
      ],
    };
  }
  const junctions: Junction[] = Array.isArray(doc.junctions) ? doc.junctions : [];
  const diagnostics: OpenDriveConversionDiagnostic[] = [];
  const geoReference =
    typeof doc.header?.geoReference === 'string' ? doc.header.geoReference : undefined;
  const hasGeometry = doc.roads.length > 0 || junctions.length > 0;
  const projection = resolveProjection(geoReference, options.projString, hasGeometry, diagnostics);
  const ctx = createConversionContext(projection, diagnostics);
  const roadInfos = buildRoadInfos(doc, ctx);
  const roadInfosById = new Map<string, RoadInfo>();
  for (const info of roadInfos) {
    if (!roadInfosById.has(info.road.id)) roadInfosById.set(info.road.id, info);
  }
  const junctionById = new Map<string, Junction>();
  for (const junction of junctions) {
    if (!junctionById.has(junction.id)) junctionById.set(junction.id, junction);
  }
  const env: ConversionEnv = { ctx, roadInfosById, junctionById };
  const entities: MapEntity[] = [
    ...buildRoadEntities(env, roadInfos),
    ...buildJunctionEntities(env, junctions),
  ];
  const bounds: [[number, number], [number, number]] | undefined = ctx.bounds
    ? [
        [ctx.bounds.minX, ctx.bounds.minY],
        [ctx.bounds.maxX, ctx.bounds.maxY],
      ]
    : undefined;
  const result: OpenDriveApolloConversion = {
    entities,
    projString: projection.projString,
    diagnostics: ctx.diagnostics,
  };
  if (bounds) result.bounds = bounds;
  return result;
}
