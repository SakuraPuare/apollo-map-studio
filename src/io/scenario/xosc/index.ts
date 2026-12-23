import { createCatalogContext, parseCatalogDirectories } from './catalogs';
import type { XmlNode } from './diagnostics';
import {
  DiagnosticCollector,
  attrRaw,
  childNode,
  elementKeys,
  isXmlNode,
  parseXoscXml,
  toArray,
  toNumber,
  warnUnknownChildren,
} from './diagnostics';
import type { EntitiesResult, EntityDecl } from './entities';
import { convertPropertiesNode, parseEntities } from './entities';
import type { ParamMap } from './parameters';
import { paramAttr, readParameterDeclarations } from './parameters';
import type { EntityPose, PositionContext, WorldPose } from './position';
import {
  resolveAssignRoutePoints,
  resolvePositionContainer,
  resolveTrajectoryPoints,
} from './position';
import type { InitPrivateRaw, InitRaw } from './storyboard';
import {
  convertInitPrivates,
  convertStories,
  convertStopTrigger,
  defaultStopTrigger,
  parseInitRaw,
} from './storyboard';
import type { ScenarioDiagnostic, XoscImportOptions, XoscImportResult } from './types';

const ROOT_PATH = 'OpenSCENARIO';

const ROOT_KNOWN_CHILDREN = [
  'FileHeader',
  'ParameterDeclarations',
  'CatalogLocations',
  'RoadNetwork',
  'Entities',
  'Storyboard',
  'Routes',
  'Route',
  'Trajectories',
  'Trajectory',
];

interface FileHeaderResult {
  json: Record<string, unknown>;
  version: string;
}

function parseFileHeader(root: XmlNode, diagnostics: DiagnosticCollector): FileHeaderResult {
  const node = childNode(root, 'FileHeader');
  const path = `${ROOT_PATH}/FileHeader`;
  if (!node) {
    diagnostics.warn(
      'MISSING_FILE_HEADER',
      path,
      'FileHeader is missing; assuming OpenSCENARIO 1.0',
    );
    return {
      json: { author: '', date: '', description: '', revMajor: 1, revMinor: 0 },
      version: '1.0',
    };
  }
  warnUnknownChildren(node, ['License', 'Properties'], path, diagnostics);
  const revMajor = toNumber(attrRaw(node, 'revMajor'), 1) ?? 1;
  const revMinor = toNumber(attrRaw(node, 'revMinor'), 0) ?? 0;
  const version = `${revMajor}.${revMinor}`;
  if (revMajor !== 1) {
    diagnostics.warn(
      'UNSUPPORTED_VERSION',
      path,
      `OpenSCENARIO ${version} is not a 1.x version; parsing on a best-effort 1.0 baseline`,
    );
  } else if (revMinor > 0) {
    diagnostics.info(
      'TOLERATED_MINOR_VERSION',
      path,
      `OpenSCENARIO ${version} parsed with the 1.0 baseline; unknown elements are reported as diagnostics`,
    );
  }
  const json: Record<string, unknown> = {
    author: attrRaw(node, 'author') ?? '',
    date: attrRaw(node, 'date') ?? '',
    description: attrRaw(node, 'description') ?? '',
    revMajor,
    revMinor,
  };
  const license = childNode(node, 'License');
  if (license) {
    const licensePath = `${path}/License`;
    const licenseJson: Record<string, unknown> = {};
    const name = attrRaw(license, 'name');
    const resource = attrRaw(license, 'resource');
    const text = attrRaw(license, 'text');
    if (name !== undefined) licenseJson.name = name;
    if (resource !== undefined) licenseJson.resource = resource;
    if (text !== undefined) licenseJson.text = text;
    warnUnknownChildren(license, [], licensePath, diagnostics);
    json.license = licenseJson;
  }
  const properties = childNode(node, 'Properties');
  if (properties) {
    json.properties = convertPropertiesNode(
      properties,
      new Map(),
      `${path}/Properties`,
      diagnostics,
    );
  }
  return { json, version };
}

function parseRoadNetwork(
  root: XmlNode,
  params: ParamMap,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> {
  const node = childNode(root, 'RoadNetwork');
  const path = `${ROOT_PATH}/RoadNetwork`;
  if (!node) {
    diagnostics.warn(
      'MISSING_ROAD_NETWORK',
      path,
      'RoadNetwork is missing; logicFile.filepath left empty',
    );
    return { logicFile: { filepath: '' } };
  }
  const result: Record<string, unknown> = { logicFile: { filepath: '' } };
  let hasLogicFile = false;
  for (const key of elementKeys(node)) {
    const child = childNode(node, key);
    if (!child) continue;
    const childPath = `${path}/${key}`;
    if (key === 'LogicFile') {
      hasLogicFile = true;
      const filepath = paramAttr(child, 'filepath', params, childPath, diagnostics) ?? '';
      result.logicFile = { filepath };
    } else if (key === 'SceneGraphFile') {
      diagnostics.info(
        'IGNORED_ELEMENT',
        childPath,
        'SceneGraphFile is not represented in Apollo scenarios',
      );
    } else if (key === 'ParameterDeclarations') {
      // tolerated; parameters are collected at scenario scope
    } else if (key === 'TrafficSignals') {
      diagnostics.warn(
        'UNSUPPORTED_ELEMENT',
        childPath,
        'TrafficSignalController definitions are not imported',
      );
    } else {
      diagnostics.warn('UNSUPPORTED_ELEMENT', childPath, `Unsupported element <${key}>`);
    }
  }
  if (!hasLogicFile) {
    diagnostics.warn(
      'MISSING_LOGIC_FILE',
      path,
      'RoadNetwork has no LogicFile; logicFile.filepath left empty',
    );
  }
  return result;
}

function collectNamedElements(root: XmlNode, tag: string): Map<string, XmlNode> {
  const result = new Map<string, XmlNode>();
  const visit = (node: XmlNode): void => {
    for (const key of elementKeys(node)) {
      for (const item of toArray(node[key])) {
        if (!isXmlNode(item)) continue;
        if (key === tag) {
          const name = attrRaw(item, 'name') ?? attrRaw(item, 'id');
          if (name) result.set(name, item);
        }
        visit(item);
      }
    }
  };
  visit(root);
  return result;
}

function resolveEntityPoses(
  entitiesResult: EntitiesResult,
  initRaw: InitRaw,
  ctx: PositionContext,
  params: ParamMap,
): void {
  const pending = new Map<string, { decl: EntityDecl; raw: InitPrivateRaw | undefined }>();
  for (const entity of entitiesResult.entities) {
    const raw = initRaw.privates.find(
      (item) =>
        item.entityRef === entity.name &&
        (item.teleportNode !== null || item.trajectoryNode !== null),
    );
    pending.set(entity.name, { decl: entity, raw });
  }
  for (let round = 0; round < entitiesResult.entities.length + 2 && pending.size > 0; round++) {
    let progressed = false;
    for (const [name, item] of Array.from(pending.entries())) {
      const teleportNode = item.raw?.teleportNode;
      let pose: EntityPose | undefined;
      if (teleportNode) {
        const resolved = resolvePositionContainer(
          teleportNode,
          ctx,
          params,
          `${item.decl.path}/TeleportAction`,
          true,
        );
        if (resolved.world) {
          pose = { ...resolved.world };
          if (resolved.road) pose.road = resolved.road;
          if (resolved.lane) pose.lane = resolved.lane;
        }
      } else if (item.raw?.trajectoryNode) {
        const points = resolveTrajectoryPoints(
          item.raw.trajectoryNode,
          ctx,
          params,
          `${item.raw.path}/Trajectory`,
          true,
        );
        const first = points?.[0];
        if (first) pose = { ...first };
      }
      if (!pose) continue;
      ctx.entityPoses.set(name, pose);
      pending.delete(name);
      progressed = true;
    }
    if (!progressed) break;
  }
  for (const [name, item] of pending) {
    const teleportNode = item.raw?.teleportNode;
    if (!teleportNode) {
      if (item.raw?.trajectoryNode) {
        const points = resolveTrajectoryPoints(
          item.raw.trajectoryNode,
          ctx,
          params,
          `${item.raw.path}/Trajectory`,
          false,
        );
        const first = points?.[0];
        if (first) {
          ctx.entityPoses.set(name, { ...first });
          continue;
        }
      }
      ctx.diagnostics.warn(
        'MISSING_TELEPORT_ACTION',
        item.decl.path,
        `Entity "${name}" has no TeleportAction or resolvable trajectory start; pose defaults to (0,0)`,
      );
      continue;
    }
    resolvePositionContainer(teleportNode, ctx, params, `${item.decl.path}/TeleportAction`, false);
  }
}

type AutoCarWaypoint = { pose: { x: number; y: number } };

function appendEgoTrajectoryWaypoints(
  egoPrivate: InitPrivateRaw | undefined,
  pose: WorldPose | undefined,
  ctx: PositionContext,
  params: ParamMap,
): AutoCarWaypoint[] {
  if (!egoPrivate?.trajectoryNode) return [];
  const previousStartPose = ctx.trajectoryStartPose;
  if (pose) ctx.trajectoryStartPose = pose;
  try {
    const points = resolveTrajectoryPoints(
      egoPrivate.trajectoryNode,
      ctx,
      params,
      `${egoPrivate.path}/Trajectory`,
      false,
    );
    if (!points) return [];
    return points.map((point) => ({ pose: { x: point.x, y: point.y } }));
  } finally {
    ctx.trajectoryStartPose = previousStartPose;
  }
}

function warnIgnoredEgoRouting(egoPrivate: InitPrivateRaw, ctx: PositionContext): void {
  if (egoPrivate.assignRouteNode) {
    ctx.diagnostics.warn(
      'UNSUPPORTED_ELEMENT',
      `${egoPrivate.path}/RoutingAction/AssignRouteAction`,
      'Ego AssignRouteAction is not represented because routingRequest is already set',
    );
  }
  if (egoPrivate.acquirePositionNode) {
    ctx.diagnostics.warn(
      'UNSUPPORTED_ELEMENT',
      `${egoPrivate.path}/RoutingAction/AcquirePositionAction`,
      'Ego AcquirePositionAction is not represented because routingRequest is already set',
    );
  }
}

function appendEgoRoutingWaypoints(
  egoPrivate: InitPrivateRaw,
  start: { x: number; y: number },
  ctx: PositionContext,
  params: ParamMap,
): AutoCarWaypoint[] {
  if (egoPrivate.assignRouteNode) {
    const routePath = `${egoPrivate.path}/RoutingAction/AssignRouteAction`;
    const points = resolveAssignRoutePoints(egoPrivate.assignRouteNode, ctx, params, routePath);
    if (egoPrivate.acquirePositionNode) {
      ctx.diagnostics.warn(
        'UNSUPPORTED_ELEMENT',
        `${egoPrivate.path}/RoutingAction/AcquirePositionAction`,
        'Ego AcquirePositionAction is not represented because routingRequest is already set',
      );
    }
    if (!points) return [];
    return points.map((point) => ({ pose: { x: point.x, y: point.y } }));
  }
  const actionNode = egoPrivate.acquirePositionNode;
  if (!actionNode) return [];
  const actionPath = `${egoPrivate.path}/RoutingAction/AcquirePositionAction`;
  const resolved = resolvePositionContainer(actionNode, ctx, params, actionPath, true);
  if (!resolved.world) {
    ctx.diagnostics.warn(
      'UNRESOLVED_POSITION',
      actionPath,
      'AcquirePositionAction target position could not be resolved',
    );
    return [];
  }
  return [
    { pose: { x: start.x, y: start.y } },
    { pose: { x: resolved.world.x, y: resolved.world.y } },
  ];
}

function buildAutoCarInfo(
  ego: EntityDecl | undefined,
  egoPrivate: InitPrivateRaw | undefined,
  ctx: PositionContext,
  params: ParamMap,
): Record<string, unknown> {
  const start = { x: 0, y: 0, heading: 0 };
  const pose = ego ? ctx.entityPoses.get(ego.name) : undefined;
  if (pose) {
    start.x = pose.x;
    start.y = pose.y;
    start.heading = pose.h;
  } else if (ego) {
    ctx.diagnostics.warn(
      'EGO_POSITION_MISSING',
      ego.path,
      'Ego entity has no resolved pose; autoCarInfo.start defaults to (0,0,0)',
    );
  }
  let waypoints = appendEgoTrajectoryWaypoints(egoPrivate, pose, ctx, params);
  if (waypoints.length === 0 && egoPrivate) {
    waypoints = appendEgoRoutingWaypoints(egoPrivate, start, ctx, params);
  } else if (egoPrivate) {
    warnIgnoredEgoRouting(egoPrivate, ctx);
  }
  const last = waypoints[waypoints.length - 1];
  const end = last ? { x: last.pose.x, y: last.pose.y } : { x: start.x, y: start.y };
  const autoCarInfo: Record<string, unknown> = {
    start,
    end,
    routingRequest: { waypoint: waypoints },
    startVelocity: egoPrivate?.speedValue ?? 0,
  };
  if (egoPrivate?.accelerationValue !== undefined) {
    autoCarInfo.startAcceleration = egoPrivate.accelerationValue;
  }
  if (egoPrivate?.hasParking && waypoints.length > 0) {
    autoCarInfo.parkingPoint = { x: end.x, y: end.y };
  }
  return autoCarInfo;
}

function emptyDocument(id: string): Record<string, unknown> {
  return {
    id,
    type: 'worldsim',
    tags: [],
    scenario: {
      fileHeader: { author: '', date: '', description: '', revMajor: 1, revMinor: 0 },
      roadNetwork: { logicFile: { filepath: '' } },
      entities: { scenarioObjects: [] },
      autoCarInfo: {
        start: { x: 0, y: 0, heading: 0 },
        end: { x: 0, y: 0 },
        routingRequest: { waypoint: [] },
        startVelocity: 0,
      },
      storyboard: {
        init: { actions: { privates: [] } },
        stories: [],
        stopTrigger: defaultStopTrigger(),
      },
    },
  };
}

function basenameWithoutExt(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? filename;
  return base.replace(/\.[^.]+$/, '');
}

/** Import an ASAM OpenSCENARIO XML (.xosc) document into Apollo scenario JSON. */
export function importXosc(xml: string, options: XoscImportOptions = {}): XoscImportResult {
  const diagnostics = new DiagnosticCollector();
  const id = options.filename ? basenameWithoutExt(options.filename) : 'xosc-import';
  const root = parseXoscXml(xml, diagnostics);
  if (!root) {
    return { document: emptyDocument(id), diagnostics: diagnostics.items, xoscVersion: '1.0' };
  }
  warnUnknownChildren(root, ROOT_KNOWN_CHILDREN, ROOT_PATH, diagnostics);

  const header = parseFileHeader(root, diagnostics);
  const rootScope = readParameterDeclarations(root, new Map(), ROOT_PATH, diagnostics);
  const params = rootScope.params;
  const catalogDirectories = parseCatalogDirectories(root, params, diagnostics);
  const catalogs = createCatalogContext(options, catalogDirectories);
  const routes = collectNamedElements(root, 'Route');
  const trajectories = collectNamedElements(root, 'Trajectory');
  const storyboardNode = childNode(root, 'Storyboard');
  const storyboardParams = storyboardNode
    ? readParameterDeclarations(storyboardNode, params, 'OpenSCENARIO/Storyboard', diagnostics)
        .params
    : params;
  const entitiesResult = parseEntities(root, params, diagnostics, catalogs);
  const initRaw = parseInitRaw(root, storyboardParams, diagnostics);

  const ctx: PositionContext = {
    entityPoses: new Map<string, EntityPose>(),
    actorLanes: new Map<string, number | null>(),
    routes,
    trajectories,
    catalogs,
    diagnostics,
  };
  if (options.resolver) ctx.resolver = options.resolver;
  if (options.projString) ctx.projString = options.projString;
  if (entitiesResult.ego) ctx.egoEntityName = entitiesResult.ego.name;

  resolveEntityPoses(entitiesResult, initRaw, ctx, storyboardParams);

  const scenarioObjects = entitiesResult.entities
    .map((entity) => entity.scenarioObjectJson)
    .filter((value): value is Record<string, unknown> => value !== null);
  const ego = entitiesResult.ego;
  const egoPrivate = ego ? initRaw.privates.find((item) => item.entityRef === ego.name) : undefined;
  const autoCarInfo = buildAutoCarInfo(ego, egoPrivate, ctx, storyboardParams);
  const privates = convertInitPrivates(initRaw, ctx, storyboardParams);
  const stories = convertStories(root, ctx, params);
  const stopTrigger = convertStopTrigger(root, ctx, params);
  const roadNetwork = parseRoadNetwork(root, params, diagnostics);

  const scenario: Record<string, unknown> = {
    fileHeader: header.json,
    ...(rootScope.declarations.length > 0 ? { parameterDeclarations: rootScope.declarations } : {}),
    roadNetwork,
    entities: { scenarioObjects },
    autoCarInfo,
    storyboard: {
      init: { actions: { privates } },
      stories,
      stopTrigger,
    },
  };
  const document: Record<string, unknown> = { id, type: 'worldsim', tags: [], scenario };
  const description = header.json.description;
  const author = header.json.author;
  if (typeof description === 'string' && description) document.descriptionEn = description;
  if (typeof author === 'string' && author) document.authorName = author;

  const items: ScenarioDiagnostic[] = diagnostics.items;
  return { document, diagnostics: items, xoscVersion: header.version };
}

export type {
  CatalogLookupRequest,
  ScenarioDiagnostic,
  XoscCatalogResolver,
  XoscImportOptions,
  XoscImportResult,
} from './types';
