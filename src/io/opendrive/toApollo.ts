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
  LaneTurn,
  Passage,
  PassageGroup,
  PassageType,
  RoadEntity,
  RoadSection,
  RoadType,
} from '@/types/apollo';
import type {
  Junction,
  JunctionConnection,
  LaneSection,
  OpenDriveControl,
  OpenDriveController,
  OpenDriveDocument,
  OpenDriveLane,
  OpenDriveRoad,
  RoadLinkEnd,
  RoadSignal,
} from '@/io/opendrive/types';
import { effectiveRoadLength, evaluateRoadPose, normalizeAngle } from '@/io/opendrive/geometry';
import { makeProjection, type PointXY, type Projection } from '@/io/proto/projection';
import {
  WGS84_IDENTITY_PROJ,
  addDiagnostic,
  allocateEntityId,
  buildLaneGeometry,
  buildObjectEntities,
  buildRoadCorridorPolygon,
  buildRoadSectionBoundary,
  buildSignalEntities,
  convexHullEnu,
  createConversionContext,
  laneDirectionFor,
  mapLaneType,
  projectPolygon,
  sectionLanes,
  speedLimitMps,
  unionEnuPolygons,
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

interface SignalRecord {
  id: string;
  roadId: string;
  signal: RoadSignal;
}

interface SignRecord {
  id: string;
  roadId: string;
  kind: 'stopSign' | 'yieldSign';
}

interface ConversionEnv {
  ctx: ConversionContext;
  roadInfosById: Map<string, RoadInfo>;
  junctionById: Map<string, Junction>;
  turnCache: Map<string, LaneTurn>;
  rawSignalsById: Map<string, { roadId: string; signal: RoadSignal }[]>;
  controllersById: Map<string, OpenDriveController>;
  signalRecords: SignalRecord[];
  signRecords: SignRecord[];
}

interface LaneContext {
  roadInfo: RoadInfo;
  sectionInfo: LaneSectionInfo;
  lane: OpenDriveLane;
}

function identityProjection(): Projection {
  const copy = (point: PointXY): PointXY =>
    point.z === undefined ? { x: point.x, y: point.y } : { x: point.x, y: point.y, z: point.z };
  return {
    projString: WGS84_IDENTITY_PROJ,
    toLonLat: copy,
    toLonLatInto: (point) => {
      const next = copy(point);
      point.x = next.x;
      point.y = next.y;
    },
    fromLonLat: copy,
  };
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
    if (road.droppedLaneLayers && road.droppedLaneLayers.length > 0) {
      addDiagnostic(
        ctx,
        'info',
        'lane-layers-dropped',
        `Road "${road.id}" has additional lane layers [${road.droppedLaneLayers.join(', ')}] not converted (kept ${road.laneLayer ?? 'primary'} layer)`,
      );
    }
    if (road.surface && road.surface.length > 0) {
      const kinds = Array.from(new Set(road.surface.map((element) => element.kind)));
      addDiagnostic(
        ctx,
        'warning',
        'road-surface-unsupported',
        `Road "${road.id}" has <surface> elements [${kinds.join(', ')}] that Apollo has no road surface model for; surface elevation is not applied`,
      );
    }
    if (road.lateralProfileExtras && road.lateralProfileExtras.length > 0) {
      const kinds = Array.from(new Set(road.lateralProfileExtras.map((element) => element.kind)));
      addDiagnostic(
        ctx,
        'warning',
        'lateral-profile-unsupported',
        `Road "${road.id}" has unsupported <lateralProfile> elements [${kinds.join(', ')}]; only <superelevation> is applied`,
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

function connectingRoadLaneTargets(
  env: ConversionEnv,
  junction: Junction,
  laneContext: LaneContext,
  results: Set<string>,
): void {
  const { roadInfo, sectionInfo, lane } = laneContext;
  for (const connection of junction.connections) {
    if (connection.connectingRoad !== roadInfo.road.id) continue;
    const contactSection = sectionForContactPoint(roadInfo, connection.contactPoint);
    if (contactSection && contactSection !== sectionInfo) continue;
    for (const link of connection.laneLinks) {
      if (link.to !== lane.id) continue;
      const incoming = env.roadInfosById.get(connection.incomingRoad);
      const sourceId = findLaneIdAnySection(incoming, link.from);
      if (sourceId) results.add(sourceId);
    }
  }
}

function incomingRoadLaneTargets(
  env: ConversionEnv,
  junction: Junction,
  laneContext: LaneContext,
  results: Set<string>,
): void {
  const { roadInfo, lane } = laneContext;
  for (const connection of junction.connections) {
    if (connection.incomingRoad !== roadInfo.road.id) continue;
    for (const link of connection.laneLinks) {
      if (link.from !== lane.id) continue;
      const connecting = env.roadInfosById.get(connection.connectingRoad);
      const targetSection = sectionForContactPoint(connecting, connection.contactPoint);
      const targetId =
        targetSection?.laneEntityIds.get(link.to) ?? findLaneIdAnySection(connecting, link.to);
      if (targetId) results.add(targetId);
    }
  }
}

function roadLinkEndsAtRoad(
  candidate: OpenDriveRoad,
  targetRoadId: string,
  contactPoint: 'start' | 'end',
): ('predecessor' | 'successor')[] {
  const ends: ('predecessor' | 'successor')[] = [];
  if (!candidate.link) return ends;
  for (const end of ['predecessor', 'successor'] as const) {
    const endLink = candidate.link[end];
    if (!endLink) continue;
    if (endLink.elementType !== 'road' || endLink.elementId !== targetRoadId) continue;
    if ((endLink.contactPoint ?? 'start') !== contactPoint) continue;
    ends.push(end);
  }
  return ends;
}

function outgoingRoadLaneTargets(
  env: ConversionEnv,
  junction: Junction,
  laneContext: LaneContext,
  direction: 'predecessor' | 'successor',
  results: Set<string>,
): void {
  const { roadInfo, lane } = laneContext;
  const contactPoint = direction === 'predecessor' ? 'start' : 'end';
  const connectingRoadIds = new Set(junction.connections.map((c) => c.connectingRoad));
  for (const candidateInfo of env.roadInfosById.values()) {
    if (!connectingRoadIds.has(candidateInfo.road.id)) continue;
    const ends = roadLinkEndsAtRoad(candidateInfo.road, roadInfo.road.id, contactPoint);
    for (const end of ends) {
      const candidateSection =
        end === 'predecessor'
          ? candidateInfo.sections[0]
          : candidateInfo.sections[candidateInfo.sections.length - 1];
      if (!candidateSection) continue;
      let matched = false;
      for (const candidateLane of sectionLanes(candidateSection.section)) {
        const linkId =
          end === 'predecessor' ? candidateLane.link?.predecessor : candidateLane.link?.successor;
        if (linkId !== lane.id) continue;
        const id = candidateSection.laneEntityIds.get(candidateLane.id);
        if (id) {
          results.add(id);
          matched = true;
        }
      }
      if (!matched) {
        const id = candidateSection.laneEntityIds.get(lane.id);
        if (id) results.add(id);
      }
    }
  }
}

function legacyJunctionLaneTargets(
  env: ConversionEnv,
  junction: Junction,
  laneContext: LaneContext,
  direction: 'predecessor' | 'successor',
  results: Set<string>,
): void {
  const { roadInfo, lane } = laneContext;
  const laneLinkId = direction === 'predecessor' ? lane.link?.predecessor : lane.link?.successor;
  if (laneLinkId === undefined) return;
  for (const connection of junction.connections) {
    if (connection.incomingRoad !== roadInfo.road.id) continue;
    if (!connection.laneLinks.some((link) => link.to === laneLinkId)) continue;
    const connecting = env.roadInfosById.get(connection.connectingRoad);
    const targetSection = sectionForContactPoint(connecting, connection.contactPoint);
    const targetId =
      targetSection?.laneEntityIds.get(laneLinkId) ?? findLaneIdAnySection(connecting, laneLinkId);
    if (targetId) results.add(targetId);
  }
}

function resolveViaJunction(
  env: ConversionEnv,
  laneContext: LaneContext,
  direction: 'predecessor' | 'successor',
  junctionId: string,
): string[] {
  const junction = env.junctionById.get(junctionId);
  if (!junction) return [];
  const results = new Set<string>();
  connectingRoadLaneTargets(env, junction, laneContext, results);
  incomingRoadLaneTargets(env, junction, laneContext, results);
  if (results.size === 0) {
    outgoingRoadLaneTargets(env, junction, laneContext, direction, results);
  }
  if (results.size === 0) {
    legacyJunctionLaneTargets(env, junction, laneContext, direction, results);
  }
  return Array.from(results);
}

function resolveRoadLinkLane(
  env: ConversionEnv,
  laneContext: LaneContext,
  linkEnd: RoadLinkEnd,
  laneId: number | undefined,
  direction: 'predecessor' | 'successor',
): string[] {
  const { roadInfo, sectionInfo, lane } = laneContext;
  if (linkEnd.elementType === 'junction' && linkEnd.elementId) {
    const ids = resolveViaJunction(env, laneContext, direction, linkEnd.elementId);
    if (ids.length === 0 && DRIVABLE_LANE_TYPES[lane.type.trim().toLowerCase()] === true) {
      addDiagnostic(
        env.ctx,
        'warning',
        'lane-link-unresolved',
        `Lane ${lane.id} on road ${roadInfo.road.id} section ${sectionInfo.index}: ${direction} through junction ${linkEnd.elementId} not resolved`,
      );
    }
    return ids;
  }
  if (laneId === undefined) return [];
  if ((linkEnd.elementType === 'road' || linkEnd.elementType === undefined) && linkEnd.elementId) {
    const target = env.roadInfosById.get(linkEnd.elementId);
    const targetSection = sectionForContactPoint(target, linkEnd.contactPoint);
    const id = targetSection?.laneEntityIds.get(laneId) ?? findLaneIdAnySection(target, laneId);
    if (!id) {
      addDiagnostic(
        env.ctx,
        'warning',
        'lane-link-unresolved',
        `Lane ${lane.id} on road ${roadInfo.road.id} section ${sectionInfo.index}: ${direction} lane ${laneId} not found on road ${linkEnd.elementId}`,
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
  const atEdge =
    direction === 'predecessor'
      ? sectionInfo.index === 0
      : sectionInfo.index === roadInfo.sections.length - 1;
  const roadLinkEnd =
    direction === 'predecessor' ? roadInfo.road.link?.predecessor : roadInfo.road.link?.successor;
  if (atEdge && roadLinkEnd) {
    return resolveRoadLinkLane(env, laneContext, roadLinkEnd, laneLinkId, direction);
  }
  if (laneLinkId === undefined) return [];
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
  const myDirection = laneDirectionFor(rule, lane.id, lane.type);
  const assign = (side: 'left' | 'right', neighborId: number) => {
    const id = sectionInfo.laneEntityIds.get(neighborId);
    if (!id) return;
    const neighbor = sectionLanes(sectionInfo.section).find(
      (candidate) => candidate.id === neighborId,
    );
    if (!neighbor) return;
    const sameDirection = laneDirectionFor(rule, neighbor.id, neighbor.type) === myDirection;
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

const DRIVABLE_LANE_TYPES: Record<string, true> = {
  driving: true,
  entry: true,
  exit: true,
  onramp: true,
  offramp: true,
  connectingramp: true,
  sliplane: true,
  weaving: true,
  bidirectional: true,
  restricted: true,
  shared: true,
  roadworks: true,
  tram: true,
  rail: true,
};

const ROAD_TYPE_MAP: Record<string, RoadType> = {
  motorway: 'HIGHWAY',
  motorwaylink: 'HIGHWAY',
  rural: 'HIGHWAY',
  rurallink: 'HIGHWAY',
  trunk: 'HIGHWAY',
  highway: 'HIGHWAY',
  expressway: 'HIGHWAY',
  town: 'CITY_ROAD',
  urban: 'CITY_ROAD',
  residential: 'CITY_ROAD',
  city: 'CITY_ROAD',
  livingstreet: 'CITY_ROAD',
  lowspeed: 'PARK',
  parking: 'PARK',
  parkinglot: 'PARK',
  pedestrianzone: 'PARK',
};

function roadTypeFor(road: OpenDriveRoad): RoadType | undefined {
  const first = road.types?.[0];
  if (!first) return undefined;
  const key = first.type
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  return ROAD_TYPE_MAP[key];
}

/** Turn direction of a junction connecting road, derived from entry/exit travel headings. */
function roadTurnFor(env: ConversionEnv, roadInfo: RoadInfo): LaneTurn {
  const cached = env.turnCache.get(roadInfo.road.id);
  if (cached !== undefined) return cached;
  const junctionId = roadInfo.road.junction;
  const junction = junctionId && junctionId !== '-1' ? env.junctionById.get(junctionId) : undefined;
  let contactPoint: 'start' | 'end' = 'start';
  if (junction) {
    const connection = junction.connections.find((c) => c.connectingRoad === roadInfo.road.id);
    if (connection) contactPoint = connection.contactPoint;
  }
  const length = effectiveRoadLength(roadInfo.road);
  const enterPose = evaluateRoadPose(roadInfo.road, contactPoint === 'start' ? 0 : length);
  const exitPose = evaluateRoadPose(roadInfo.road, contactPoint === 'start' ? length : 0);
  const enterHeading = contactPoint === 'start' ? enterPose.h : enterPose.h + Math.PI;
  const exitHeading = contactPoint === 'start' ? exitPose.h : exitPose.h + Math.PI;
  const delta = normalizeAngle(exitHeading - enterHeading);
  let turn: LaneTurn = 'NO_TURN';
  if (Math.abs(delta) > (Math.PI * 3) / 4) turn = 'U_TURN';
  else if (Math.abs(delta) > Math.PI / 4) turn = delta > 0 ? 'LEFT_TURN' : 'RIGHT_TURN';
  env.turnCache.set(roadInfo.road.id, turn);
  return turn;
}

function laneTurnFor(env: ConversionEnv, laneContext: LaneContext): LaneTurn {
  const { roadInfo, lane } = laneContext;
  const key = lane.type.trim().toLowerCase();
  if (DRIVABLE_LANE_TYPES[key] !== true) return 'NO_TURN';
  const junctionId = roadInfo.road.junction;
  if (junctionId && junctionId !== '-1' && env.junctionById.has(junctionId)) {
    return roadTurnFor(env, roadInfo);
  }
  const turns = new Set<LaneTurn>();
  for (const junction of env.junctionById.values()) {
    for (const connection of junction.connections) {
      if (connection.incomingRoad !== roadInfo.road.id) continue;
      if (!connection.laneLinks.some((link) => link.from === lane.id)) continue;
      const connecting = env.roadInfosById.get(connection.connectingRoad);
      if (connecting) turns.add(roadTurnFor(env, connecting));
    }
  }
  if (turns.size === 1) return Array.from(turns)[0]!;
  return 'NO_TURN';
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
    turn: laneTurnFor(env, laneContext),
    direction: laneDirectionFor(roadInfo.road.rule, lane.id, lane.type),
    predecessorIds: resolveLaneLinks(env, laneContext, 'predecessor'),
    successorIds: resolveLaneLinks(env, laneContext, 'successor'),
    ...computeNeighbors(laneContext, roadInfo.road.rule),
    selfReverseLaneIds: [],
    junctionId,
    overlapIds: [],
    leftSamples: geometry.leftSamples,
    rightSamples: geometry.rightSamples,
    leftRoadSamples: geometry.leftRoadSamples,
    rightRoadSamples: geometry.rightRoadSamples,
  };
  const speedLimit = speedLimitMps(lane, env.ctx, roadInfo.road, sectionInfo.start);
  if (speedLimit !== undefined) entity.speedLimit = speedLimit;
  return entity;
}

function resolveRoadSignals(env: ConversionEnv, road: OpenDriveRoad): RoadSignal[] {
  const resolved = [...road.signals];
  for (const reference of road.signalReferences ?? []) {
    const matches = env.rawSignalsById.get(reference.id) ?? [];
    const match = matches[0];
    if (!match) {
      addDiagnostic(
        env.ctx,
        'warning',
        'signal-reference-unresolved',
        `Road "${road.id}" signalReference id "${reference.id}" matches no signal`,
      );
      continue;
    }
    if (matches.length > 1) {
      addDiagnostic(
        env.ctx,
        'info',
        'signal-reference-ambiguous',
        `Road "${road.id}" signalReference id "${reference.id}" matches ${matches.length} signals; using road "${match.roadId}"`,
      );
    }
    const synthetic: RoadSignal = {
      ...match.signal,
      id: reference.id,
      s: reference.s,
      t: reference.t,
    };
    if (reference.orientation !== undefined) synthetic.orientation = reference.orientation;
    if (reference.z !== undefined) synthetic.z = reference.z;
    if (reference.zOffset !== undefined) synthetic.zOffset = reference.zOffset;
    if (reference.hdg !== undefined) synthetic.hdg = reference.hdg;
    if (reference.hOffset !== undefined) synthetic.hOffset = reference.hOffset;
    if (reference.width !== undefined) synthetic.width = reference.width;
    if (reference.height !== undefined) synthetic.height = reference.height;
    if (reference.pitch !== undefined) synthetic.pitch = reference.pitch;
    if (reference.roll !== undefined) synthetic.roll = reference.roll;
    if (reference.validLength !== undefined) synthetic.validLength = reference.validLength;
    resolved.push(synthetic);
  }
  return resolved;
}

function laneEndpoints(lane: LaneEntity): { startKey: string; endKey: string } | null {
  let start: { x: number; y: number } | null = null;
  let end: { x: number; y: number } | null = null;
  for (const segment of lane.centralCurve.segments) {
    const points = segment.lineSegment.points;
    if (points.length === 0) continue;
    if (!start) start = points[0]!;
    end = points[points.length - 1]!;
  }
  if (!start || !end) return null;
  const key = (point: { x: number; y: number }) =>
    `${Math.round(point.x * 1e7)}:${Math.round(point.y * 1e7)}`;
  return { startKey: key(start), endKey: key(end) };
}

/** Populate `selfReverseLaneIds` for opposite-direction lanes sharing reversed endpoints. */
function applySelfReverseLaneIds(entities: MapEntity[]): MapEntity[] {
  const lanes = entities.filter((entity): entity is LaneEntity => entity.entityType === 'lane');
  const endpoints = new Map<string, { lane: LaneEntity; startKey: string; endKey: string }>();
  for (const lane of lanes) {
    const pair = laneEndpoints(lane);
    if (pair) endpoints.set(lane.id, { lane, ...pair });
  }
  const updated = new Map<string, LaneEntity>();
  for (const lane of lanes) {
    const own = endpoints.get(lane.id);
    if (!own || own.startKey === own.endKey) continue;
    const twins: string[] = [];
    for (const other of endpoints.values()) {
      if (other.lane.id === lane.id) continue;
      if (other.startKey === own.endKey && other.endKey === own.startKey) {
        twins.push(other.lane.id);
      }
    }
    if (twins.length === 0) continue;
    twins.sort();
    updated.set(lane.id, { ...lane, selfReverseLaneIds: twins });
  }
  if (updated.size === 0) return entities;
  return entities.map((entity) =>
    entity.entityType === 'lane' ? (updated.get(entity.id) ?? entity) : entity,
  );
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
      const sectionLaneEntries: { laneId: number; entity: LaneEntity }[] = [];
      for (const lane of sectionLanes(sectionInfo.section)) {
        const laneId = sectionInfo.laneEntityIds.get(lane.id);
        if (!laneId) continue;
        const entity = buildLaneEntity(env, { roadInfo, sectionInfo, lane }, laneId, junctionId);
        if (!entity) continue;
        laneEntities.push(entity);
        laneIds.push(laneId);
        sectionLaneEntries.push({ laneId: lane.id, entity });
      }
      const section: RoadSection = {
        id: `${roadInfo.entityId}:section:${sectionInfo.index}`,
        laneIds,
      };
      const boundary = buildRoadSectionBoundary(sectionLaneEntries);
      if (boundary) section.boundary = boundary;
      sections.push(section);
    }
    const roadEntity: RoadEntity = {
      id: roadInfo.entityId,
      entityType: 'road',
      sections,
      junctionId,
    };
    const roadType = roadTypeFor(road);
    if (roadType !== undefined) roadEntity.type = roadType;
    out.push(roadEntity, ...laneEntities);
    const builtSignals = buildSignalEntities(
      env.ctx,
      road,
      roadInfo.entityId,
      resolveRoadSignals(env, road),
    );
    out.push(...builtSignals.entities);
    for (const entity of builtSignals.entities) {
      for (const source of builtSignals.sources.get(entity.id) ?? []) {
        env.signalRecords.push({ id: entity.id, roadId: road.id, signal: source });
      }
    }
    const builtObjects = buildObjectEntities(env.ctx, road, roadInfo.entityId);
    out.push(...builtObjects.entities);
    for (const sign of builtObjects.signs) {
      env.signRecords.push({ id: sign.id, roadId: road.id, kind: sign.kind });
    }
  }
  return out;
}

function junctionFootprintPolygons(env: ConversionEnv, junction: Junction): EnuPoint[][] {
  const polygons: EnuPoint[][] = [];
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
      const road = connecting.road;
      let startS = 0;
      let endS = road.length;
      if (road.junction !== junction.id) {
        // Direct junction: the linked road is a regular road; only include a window near the contact point.
        const window = Math.min(road.length, 20);
        if (connection.contactPoint === 'end') {
          startS = Math.max(0, road.length - window);
          endS = road.length;
        } else {
          startS = 0;
          endS = window;
        }
      }
      const polygon = buildRoadCorridorPolygon(road, startS, endS);
      if (polygon.length >= 3) polygons.push(polygon);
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
  return polygons;
}

function lanePathIds(
  roadInfo: RoadInfo,
  startSection: number,
  startLaneId: number,
  step: 1 | -1,
): string[] {
  const out: string[] = [];
  const visited = new Set<string>();
  let index = startSection;
  let laneId = startLaneId;
  while (index >= 0 && index < roadInfo.sections.length) {
    const section = roadInfo.sections[index];
    if (!section) break;
    const key = `${index}:${laneId}`;
    if (visited.has(key)) break;
    visited.add(key);
    const entityId = section.laneEntityIds.get(laneId);
    if (entityId) out.push(entityId);
    const lane = sectionLanes(section.section).find((candidate) => candidate.id === laneId);
    const nextId = lane ? (step > 0 ? lane.link?.successor : lane.link?.predecessor) : undefined;
    if (nextId === undefined) break;
    index += step;
    laneId = nextId;
  }
  return out;
}

function findLaneInRoad(road: OpenDriveRoad, laneId: number): OpenDriveLane | undefined {
  for (const section of road.laneSections) {
    for (const lane of sectionLanes(section)) {
      if (lane.id === laneId) return lane;
    }
  }
  return undefined;
}

function passageTypeFor(
  env: ConversionEnv,
  junction: Junction,
  connection: JunctionConnection,
): PassageType {
  const incoming = env.roadInfosById.get(connection.incomingRoad);
  const connecting = env.roadInfosById.get(connection.connectingRoad);
  if (!incoming) return 'UNKNOWN_PASSAGE';
  const road = incoming.road;
  let junctionEnd: 'start' | 'end' | null = null;
  if (
    road.link?.successor?.elementType === 'junction' &&
    road.link.successor.elementId === junction.id
  ) {
    junctionEnd = 'end';
  } else if (
    road.link?.predecessor?.elementType === 'junction' &&
    road.link.predecessor.elementId === junction.id
  ) {
    junctionEnd = 'start';
  }
  if (junctionEnd) {
    let entering = 0;
    let leaving = 0;
    for (const link of connection.laneLinks) {
      const lane = findLaneInRoad(road, link.from);
      if (!lane) continue;
      const direction = laneDirectionFor(road.rule, lane.id, lane.type);
      if (direction === 'BIDIRECTION') {
        entering += 1;
        continue;
      }
      const headsToEnd = direction === 'FORWARD';
      if ((junctionEnd === 'end') === headsToEnd) entering += 1;
      else leaving += 1;
    }
    if (entering > 0 && leaving === 0) return 'ENTRANCE';
    if (leaving > 0 && entering === 0) return 'EXIT';
  }
  if (connecting) {
    // Direct-junction or mixed-direction connections: a junction-internal
    // connecting road is an entrance path, an outside linked road is an exit.
    return connecting.road.junction === junction.id ? 'ENTRANCE' : 'EXIT';
  }
  return 'UNKNOWN_PASSAGE';
}

function junctionControllerControls(env: ConversionEnv, junction: Junction): OpenDriveControl[] {
  const controls: OpenDriveControl[] = [];
  for (const reference of junction.controllers ?? []) {
    if (reference.controls.length > 0) {
      controls.push(...reference.controls);
      continue;
    }
    const resolved = env.controllersById.get(reference.id);
    if (!resolved) {
      addDiagnostic(
        env.ctx,
        'warning',
        'junction-controller-unresolved',
        `Junction "${junction.id}" references undefined controller "${reference.id}"`,
      );
      continue;
    }
    controls.push(...resolved.controls);
  }
  return controls;
}

function validityAllowsLane(validity: RoadSignal['validity'], laneId: number): boolean {
  if (!validity || validity.length === 0) return true;
  let restricted = false;
  for (const entry of validity) {
    if (entry.fromLane === undefined && entry.toLane === undefined) continue;
    const a = entry.fromLane ?? entry.toLane!;
    const b = entry.toLane ?? entry.fromLane!;
    if (a === 0 && b === 0) continue;
    restricted = true;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (laneId >= lo && laneId <= hi) return true;
  }
  return !restricted;
}

function controlledSignalIdsForPassage(
  env: ConversionEnv,
  connection: JunctionConnection,
  controls: readonly OpenDriveControl[],
): string[] {
  const ids = new Set<string>();
  for (const control of controls) {
    for (const record of env.signalRecords) {
      if (record.signal.id !== control.signalId) continue;
      if (record.roadId === connection.incomingRoad) {
        if (
          connection.laneLinks.some((link) => validityAllowsLane(record.signal.validity, link.from))
        ) {
          ids.add(record.id);
        }
      } else if (record.roadId === connection.connectingRoad) {
        ids.add(record.id);
      }
    }
  }
  return Array.from(ids).sort();
}

function signIdsForPassage(
  env: ConversionEnv,
  connection: JunctionConnection,
): { yieldIds: string[]; stopSignIds: string[] } {
  const yieldIds = new Set<string>();
  const stopSignIds = new Set<string>();
  for (const record of env.signRecords) {
    if (record.roadId !== connection.incomingRoad && record.roadId !== connection.connectingRoad) {
      continue;
    }
    if (record.kind === 'yieldSign') yieldIds.add(record.id);
    else stopSignIds.add(record.id);
  }
  return { yieldIds: Array.from(yieldIds).sort(), stopSignIds: Array.from(stopSignIds).sort() };
}

function buildPassageGroups(junction: Junction, env: ConversionEnv): PassageGroup[] {
  const controls = junctionControllerControls(env, junction);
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
      const followPath = connecting !== undefined && connecting.road.junction === junction.id;
      for (const link of connection.laneLinks) {
        const fromId = findLaneIdAnySection(incoming, link.from);
        if (fromId) laneIds.add(fromId);
        if (followPath && connecting && targetSection) {
          const step = connection.contactPoint === 'start' ? 1 : -1;
          for (const id of lanePathIds(connecting, targetSection.index, link.to, step)) {
            laneIds.add(id);
          }
        } else {
          const toId =
            targetSection?.laneEntityIds.get(link.to) ?? findLaneIdAnySection(connecting, link.to);
          if (toId) laneIds.add(toId);
        }
      }
      const signs = signIdsForPassage(env, connection);
      return {
        id: `${junction.id}:${connection.id}`,
        signalIds: controlledSignalIdsForPassage(env, connection, controls),
        yieldIds: signs.yieldIds,
        stopSignIds: signs.stopSignIds,
        laneIds: Array.from(laneIds),
        type: passageTypeFor(env, junction, connection),
      };
    });
    groups.push({ id: `${junction.id}:group:${incomingRoad}`, passages });
  }
  return groups;
}

function buildJunctionEntities(env: ConversionEnv, junctions: Junction[]): MapEntity[] {
  const out: MapEntity[] = [];
  for (const junction of junctions) {
    const polygons = junctionFootprintPolygons(env, junction);
    const rings = unionEnuPolygons(polygons);
    let boundary: EnuPoint[] = rings[0] ?? [];
    if (rings.length > 1) {
      addDiagnostic(
        env.ctx,
        'info',
        'junction-multi-polygon',
        `Junction "${junction.id}" footprint has ${rings.length} disjoint polygons; kept the largest`,
      );
    }
    if (boundary.length < 3) boundary = convexHullEnu(polygons.flat());
    const polygon: ApolloPolygon =
      boundary.length >= 3 ? projectPolygon(env.ctx, boundary) : { points: [] };
    if (boundary.length < 3) {
      addDiagnostic(
        env.ctx,
        'warning',
        'junction-degenerate-polygon',
        `Junction "${junction.id}" has fewer than 3 boundary points; polygon left empty`,
      );
    }
    const junctionId = allocateEntityId(
      env.ctx,
      `junction:${junction.id}`,
      'junction',
      `Junction ${junction.id}`,
    );
    const pncId = allocateEntityId(
      env.ctx,
      `pncJunction:${junction.id}`,
      'pncJunction',
      `PNC junction ${junction.id}`,
    );
    out.push({ id: junctionId, entityType: 'junction', polygon, overlapIds: [] });
    out.push({
      id: pncId,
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
  const rawSignalsById = new Map<string, { roadId: string; signal: RoadSignal }[]>();
  for (const road of doc.roads) {
    for (const signal of road.signals) {
      const existing = rawSignalsById.get(signal.id);
      const entry = { roadId: road.id, signal };
      if (existing) existing.push(entry);
      else rawSignalsById.set(signal.id, [entry]);
    }
  }
  const controllersById = new Map<string, OpenDriveController>();
  for (const controller of doc.controllers ?? []) {
    if (!controllersById.has(controller.id)) controllersById.set(controller.id, controller);
  }
  for (const road of doc.roads) {
    for (const controller of road.controllers ?? []) {
      if (!controllersById.has(controller.id)) controllersById.set(controller.id, controller);
    }
  }
  const env: ConversionEnv = {
    ctx,
    roadInfosById,
    junctionById,
    turnCache: new Map(),
    rawSignalsById,
    controllersById,
    signalRecords: [],
    signRecords: [],
  };
  const roadEntities = applySelfReverseLaneIds(buildRoadEntities(env, roadInfos));
  const entities: MapEntity[] = [...roadEntities, ...buildJunctionEntities(env, junctions)];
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
