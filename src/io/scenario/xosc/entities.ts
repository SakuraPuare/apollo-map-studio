import type { DiagnosticCollector, XmlNode } from './diagnostics';
import { childNode, childNodeList, warnUnknownChildren } from './diagnostics';
import type { ParamMap } from './parameters';
import { paramAttr, paramAttrNumber, readParameterDeclarations } from './parameters';

export type EntityKind = 'vehicle' | 'pedestrian' | 'miscObject' | 'unknownUnmovableObject';

export interface EntityDecl {
  name: string;
  isEgo: boolean;
  kind: EntityKind;
  xml: XmlNode;
  entityObjectXml: XmlNode;
  entityObjectJson: Record<string, unknown>;
  scenarioObjectJson: Record<string, unknown> | null;
  path: string;
}

export interface EntitiesResult {
  entities: EntityDecl[];
  ego: EntityDecl | undefined;
}

const KIND_TAGS: Record<string, EntityKind> = {
  Vehicle: 'vehicle',
  Pedestrian: 'pedestrian',
  MiscObject: 'miscObject',
  UnknownUnMovableObject: 'unknownUnmovableObject',
};

const DEFAULT_DIMS: Record<EntityKind, { length: number; width: number; height: number }> = {
  vehicle: { length: 4.5, width: 2, height: 1.5 },
  pedestrian: { length: 0.5, width: 0.5, height: 1.8 },
  miscObject: { length: 1, width: 1, height: 1 },
  unknownUnmovableObject: { length: 1, width: 1, height: 1 },
};

export function convertPropertiesNode(
  propertiesNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> {
  warnUnknownChildren(propertiesNode, ['Property'], path, diagnostics);
  const properties = childNodeList(propertiesNode, 'Property').map((property, index) => {
    const propertyPath = `${path}/Property[${index}]`;
    return {
      name: paramAttr(property, 'name', params, propertyPath, diagnostics) ?? '',
      value: paramAttr(property, 'value', params, propertyPath, diagnostics) ?? '',
    };
  });
  return { properties };
}

function readBoundingBox(
  entityNode: XmlNode,
  kind: EntityKind,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> {
  const boundingBox = childNode(entityNode, 'BoundingBox');
  if (!boundingBox) {
    diagnostics.warn(
      'MISSING_BOUNDING_BOX',
      path,
      'Entity is missing BoundingBox; using default dimensions',
    );
    return { dimensions: { ...DEFAULT_DIMS[kind] } };
  }
  const boxPath = `${path}/BoundingBox`;
  warnUnknownChildren(boundingBox, ['Center', 'Dimensions'], boxPath, diagnostics);
  const result: Record<string, unknown> = {};
  const center = childNode(boundingBox, 'Center');
  if (center) {
    const centerPath = `${boxPath}/Center`;
    result.center = {
      x: paramAttrNumber(center, 'x', params, centerPath, diagnostics) ?? 0,
      y: paramAttrNumber(center, 'y', params, centerPath, diagnostics) ?? 0,
      z: paramAttrNumber(center, 'z', params, centerPath, diagnostics) ?? 0,
    };
  }
  const dimensions = childNode(boundingBox, 'Dimensions');
  const dimsPath = `${boxPath}/Dimensions`;
  if (!dimensions) {
    diagnostics.warn(
      'MISSING_DIMENSIONS',
      dimsPath,
      'BoundingBox is missing Dimensions; using defaults',
    );
    result.dimensions = { ...DEFAULT_DIMS[kind] };
  } else {
    result.dimensions = {
      length: paramAttrNumber(dimensions, 'length', params, dimsPath, diagnostics) ?? 0,
      width: paramAttrNumber(dimensions, 'width', params, dimsPath, diagnostics) ?? 0,
      height: paramAttrNumber(dimensions, 'height', params, dimsPath, diagnostics) ?? 0,
    };
  }
  return result;
}

function readPerformance(
  entityNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> | undefined {
  const performance = childNode(entityNode, 'Performance');
  if (!performance) return undefined;
  const perfPath = `${path}/Performance`;
  warnUnknownChildren(performance, [], perfPath, diagnostics);
  const result: Record<string, unknown> = {
    maxAcceleration:
      paramAttrNumber(performance, 'maxAcceleration', params, perfPath, diagnostics) ?? 0,
    maxDeceleration:
      paramAttrNumber(performance, 'maxDeceleration', params, perfPath, diagnostics) ?? 0,
    maxSpeed: paramAttrNumber(performance, 'maxSpeed', params, perfPath, diagnostics) ?? 0,
  };
  const maxAccelerationRate = paramAttrNumber(
    performance,
    'maxAccelerationRate',
    params,
    perfPath,
    diagnostics,
  );
  const maxDecelerationRate = paramAttrNumber(
    performance,
    'maxDecelerationRate',
    params,
    perfPath,
    diagnostics,
  );
  if (maxAccelerationRate !== undefined) result.maxAccelerationRate = maxAccelerationRate;
  if (maxDecelerationRate !== undefined) result.maxDecelerationRate = maxDecelerationRate;
  return result;
}

function readAxle(
  axleNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> {
  warnUnknownChildren(axleNode, [], path, diagnostics);
  return {
    maxSteering: paramAttrNumber(axleNode, 'maxSteering', params, path, diagnostics) ?? 0,
    wheelDiameter: paramAttrNumber(axleNode, 'wheelDiameter', params, path, diagnostics) ?? 0,
    trackWidth: paramAttrNumber(axleNode, 'trackWidth', params, path, diagnostics) ?? 0,
    positionX: paramAttrNumber(axleNode, 'positionX', params, path, diagnostics) ?? 0,
    positionZ: paramAttrNumber(axleNode, 'positionZ', params, path, diagnostics) ?? 0,
  };
}

function readAxles(
  entityNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> | undefined {
  const axles = childNode(entityNode, 'Axles');
  if (!axles) return undefined;
  const axlesPath = `${path}/Axles`;
  warnUnknownChildren(axles, ['FrontAxle', 'RearAxle', 'AdditionalAxle'], axlesPath, diagnostics);
  const result: Record<string, unknown> = {};
  const front = childNode(axles, 'FrontAxle');
  if (front) result.frontAxle = readAxle(front, params, `${axlesPath}/FrontAxle`, diagnostics);
  const rear = childNode(axles, 'RearAxle');
  if (rear) result.rearAxle = readAxle(rear, params, `${axlesPath}/RearAxle`, diagnostics);
  const additional = childNodeList(axles, 'AdditionalAxle');
  if (additional.length > 0) {
    result.additionalAxles = additional.map((axle, index) =>
      readAxle(axle, params, `${axlesPath}/AdditionalAxle[${index}]`, diagnostics),
    );
  }
  return result;
}

function readProperties(
  entityNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> | undefined {
  const properties = childNode(entityNode, 'Properties');
  if (!properties) return undefined;
  return convertPropertiesNode(properties, params, `${path}/Properties`, diagnostics);
}

function convertEntityObject(
  kind: EntityKind,
  entityNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> {
  const scoped = readParameterDeclarations(entityNode, params, path, diagnostics);
  const entityPath = `${path}/${KIND_TAGS_BY_KIND[kind].tag}`;
  const known =
    kind === 'vehicle'
      ? ['ParameterDeclarations', 'Performance', 'BoundingBox', 'Axles', 'Properties']
      : kind === 'unknownUnmovableObject'
        ? ['BoundingBox']
        : ['ParameterDeclarations', 'BoundingBox', 'Properties'];
  warnUnknownChildren(entityNode, known, entityPath, diagnostics);

  const result: Record<string, unknown> = {};
  const name = paramAttr(entityNode, 'name', scoped.params, entityPath, diagnostics);
  if (name) result.name = name;

  if (kind === 'vehicle') {
    const category = paramAttr(
      entityNode,
      'vehicleCategory',
      scoped.params,
      entityPath,
      diagnostics,
    );
    result.vehicleCategory = category ?? 'car';
    const role = paramAttr(entityNode, 'role', scoped.params, entityPath, diagnostics);
    if (role) result.role = role;
    const performance = readPerformance(entityNode, scoped.params, entityPath, diagnostics);
    if (performance) result.performance = performance;
  } else if (kind === 'pedestrian') {
    const category = paramAttr(
      entityNode,
      'pedestrianCategory',
      scoped.params,
      entityPath,
      diagnostics,
    );
    result.pedestrianCategory = category ?? 'pedestrian';
  } else if (kind === 'miscObject') {
    const category = paramAttr(
      entityNode,
      'miscObjectCategory',
      scoped.params,
      entityPath,
      diagnostics,
    );
    result.miscObjectCategory = category ?? 'none';
  }

  if (kind !== 'unknownUnmovableObject') {
    result.boundingBox = readBoundingBox(entityNode, kind, scoped.params, entityPath, diagnostics);
  } else {
    const boundingBox = childNode(entityNode, 'BoundingBox');
    if (boundingBox) {
      result.boundingBox = readBoundingBox(
        entityNode,
        kind,
        scoped.params,
        entityPath,
        diagnostics,
      );
    } else {
      diagnostics.warn(
        'MISSING_BOUNDING_BOX',
        entityPath,
        'UnknownUnMovableObject is missing BoundingBox',
      );
      result.boundingBox = { dimensions: { ...DEFAULT_DIMS[kind] } };
    }
  }

  if (kind === 'vehicle') {
    const axles = readAxles(entityNode, scoped.params, entityPath, diagnostics);
    if (axles) result.axles = axles;
  }
  if (kind !== 'unknownUnmovableObject') {
    const properties = readProperties(entityNode, scoped.params, entityPath, diagnostics);
    if (properties) result.properties = properties;
  }
  if (scoped.declarations.length > 0) result.parameterDeclarations = scoped.declarations;
  return result;
}

const KIND_TAGS_BY_KIND: Record<EntityKind, { tag: string }> = {
  vehicle: { tag: 'Vehicle' },
  pedestrian: { tag: 'Pedestrian' },
  miscObject: { tag: 'MiscObject' },
  unknownUnmovableObject: { tag: 'UnknownUnMovableObject' },
};

function hasEgoProperty(
  entityNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): boolean {
  const properties = childNode(entityNode, 'Properties');
  if (!properties) return false;
  return childNodeList(properties, 'Property').some((property) => {
    const name = paramAttr(property, 'name', params, path, diagnostics);
    const value = paramAttr(property, 'value', params, path, diagnostics);
    return name === 'type' && value?.trim().toLowerCase() === 'ego_vehicle';
  });
}

function allocateId(name: string, used: Set<number>, next: { value: number }): number {
  if (/^\d+$/.test(name)) {
    const numeric = Number(name);
    if (Number.isSafeInteger(numeric) && numeric > 0 && !used.has(numeric)) {
      used.add(numeric);
      return numeric;
    }
  }
  while (used.has(next.value)) next.value += 1;
  const id = next.value;
  used.add(id);
  next.value += 1;
  return id;
}

export function parseEntities(
  root: XmlNode,
  params: ParamMap,
  diagnostics: DiagnosticCollector,
): EntitiesResult {
  const entitiesNode = childNode(root, 'Entities');
  if (!entitiesNode) {
    diagnostics.warn('MISSING_ENTITIES', 'OpenSCENARIO/Entities', 'Entities element is missing');
    return { entities: [], ego: undefined };
  }
  const entitiesPath = 'OpenSCENARIO/Entities';
  warnUnknownChildren(
    entitiesNode,
    ['ScenarioObject', 'EntitySelection', 'ParameterDeclarations'],
    entitiesPath,
    diagnostics,
  );
  const entities: EntityDecl[] = [];
  const names = new Set<string>();
  const scenarioObjects = childNodeList(entitiesNode, 'ScenarioObject');
  for (const [index, objectNode] of scenarioObjects.entries()) {
    const objectPath = `${entitiesPath}/ScenarioObject[${index}]`;
    const name =
      paramAttr(objectNode, 'name', params, objectPath, diagnostics) ?? `Entity${index + 1}`;
    if (names.has(name)) {
      diagnostics.warn('DUPLICATE_ENTITY', objectPath, `Duplicate ScenarioObject name "${name}"`);
    }
    names.add(name);
    warnUnknownChildren(
      objectNode,
      [
        'Vehicle',
        'Pedestrian',
        'MiscObject',
        'UnknownUnMovableObject',
        'ExternalObjectReference',
        'ParameterDeclarations',
      ],
      `${objectPath}[${name}]`,
      diagnostics,
    );
    const kindTag = Object.keys(KIND_TAGS).find((tag) => childNode(objectNode, tag) !== undefined);
    if (!kindTag) {
      diagnostics.warn(
        'UNSUPPORTED_ENTITY',
        `${objectPath}[${name}]`,
        'ScenarioObject has no supported entity type (Vehicle/Pedestrian/MiscObject/UnknownUnMovableObject)',
      );
      continue;
    }
    const entityObjectXml = childNode(objectNode, kindTag);
    if (!entityObjectXml) continue;
    const kind = KIND_TAGS[kindTag];
    if (!kind) continue;
    const entityPath = `${objectPath}[${name}]`;
    const entityObjectJson = convertEntityObject(
      kind,
      entityObjectXml,
      params,
      entityPath,
      diagnostics,
    );
    const isEgo =
      hasEgoProperty(entityObjectXml, params, `${entityPath}/${kindTag}`, diagnostics) ||
      /^(ego|hero)$/i.test(name);
    entities.push({
      name,
      isEgo,
      kind,
      xml: objectNode,
      entityObjectXml,
      entityObjectJson,
      scenarioObjectJson: null,
      path: entityPath,
    });
  }

  const usedIds = new Set<number>();
  const nextId = { value: 1 };
  for (const entity of entities) {
    if (entity.isEgo) continue;
    const id = allocateId(entity.name, usedIds, nextId);
    entity.scenarioObjectJson = {
      name: entity.name,
      id,
      entityObject: { [entity.kind]: entity.entityObjectJson },
    };
  }
  const ego = entities.find((entity) => entity.isEgo);
  if (!ego) {
    diagnostics.warn(
      'NO_EGO_ENTITY',
      'OpenSCENARIO/Entities',
      'No ego entity was detected (expected Properties type=ego_vehicle or name Ego/hero)',
    );
  }
  return { entities, ego };
}
