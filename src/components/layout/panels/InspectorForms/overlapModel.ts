import {
  laneIsMergeOverridePath,
  parseLaneIsMergeOverride,
} from '@/core/elements/overlap/overridePaths';
import { nextSubId } from '@/lib/idGenerator';
import type { OverlapEntity, ObjectOverlapInfo } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { t } from '@/i18n';
import { clearOverride, REGION_OVERLAPS_OVERRIDE_PATH, withOverride } from './overlapOverrides';
import { closePolygonPoints, openPolygonPoints } from './geometryPointsModel';

export const overlapObjectTypeOptions = [
  'lane',
  'signal',
  'stopSign',
  'crosswalk',
  'junction',
  'yieldSign',
  'clearArea',
  'speedBump',
  'parkingSpace',
  'pncJunction',
  'rsu',
  'area',
  'barrierGate',
  'unknown',
] as const;

export type OverlapObjectType = ObjectOverlapInfo['objectType'];

export function shortId(id: string): string {
  return id.length > 18 ? `${id.slice(0, 8)}…${id.slice(-6)}` : id;
}

export function describeObject(o: ObjectOverlapInfo): string {
  if (o.objectType === 'lane') {
    const { startS, endS } = o.laneOverlapInfo;
    const range =
      startS === undefined || endS === undefined
        ? 's=—'
        : `s=${startS.toFixed(1)}~${endS.toFixed(1)}m`;
    return t('inspector.overlap.laneParticipant', { id: shortId(o.objectId), range });
  }
  return `${o.objectType} ${shortId(o.objectId)}`;
}

/** @public */
export function makeOverlapObject(
  objectType: OverlapObjectType,
  objectId: string,
  regionOverlapId?: string,
): ObjectOverlapInfo {
  switch (objectType) {
    case 'lane':
      return {
        objectType: 'lane',
        objectId,
        laneOverlapInfo: regionOverlapId === undefined ? {} : { regionOverlapId },
      };
    case 'crosswalk':
      return regionOverlapId === undefined
        ? { objectType: 'crosswalk', objectId }
        : { objectType: 'crosswalk', objectId, regionOverlapId };
    case 'signal':
      return { objectType: 'signal', objectId };
    case 'stopSign':
      return { objectType: 'stopSign', objectId };
    case 'junction':
      return { objectType: 'junction', objectId };
    case 'yieldSign':
      return { objectType: 'yieldSign', objectId };
    case 'clearArea':
      return { objectType: 'clearArea', objectId };
    case 'speedBump':
      return { objectType: 'speedBump', objectId };
    case 'parkingSpace':
      return { objectType: 'parkingSpace', objectId };
    case 'pncJunction':
      return { objectType: 'pncJunction', objectId };
    case 'rsu':
      return { objectType: 'rsu', objectId };
    case 'area':
      return { objectType: 'area', objectId };
    case 'barrierGate':
      return { objectType: 'barrierGate', objectId };
    case 'unknown':
      return { objectType: 'unknown', objectId };
  }
}

function regionIdOfObject(o: ObjectOverlapInfo): string | undefined {
  if (o.objectType === 'lane') return o.laneOverlapInfo.regionOverlapId;
  if (o.objectType === 'crosswalk') return o.regionOverlapId;
  return undefined;
}

function mapObject(
  entity: OverlapEntity,
  index: number,
  mapper: (object: ObjectOverlapInfo) => ObjectOverlapInfo,
): OverlapEntity {
  const current = entity.objects[index];
  if (!current) return entity;
  const next = mapper(current);
  if (next === current) return entity;
  return {
    ...entity,
    objects: entity.objects.map((object, i) => (i === index ? next : object)),
  };
}

export function addOverlapObject(entity: OverlapEntity): OverlapEntity {
  return { ...entity, objects: [...entity.objects, makeOverlapObject('lane', '')] };
}

export function changeOverlapObjectType(
  entity: OverlapEntity,
  index: number,
  objectType: OverlapObjectType,
): OverlapEntity {
  const current = entity.objects[index];
  if (!current || current.objectType === objectType) return entity;
  const nextObject = makeOverlapObject(objectType, current.objectId, regionIdOfObject(current));
  let next: OverlapEntity = {
    ...entity,
    objects: entity.objects.map((object, i) => (i === index ? nextObject : object)),
  };
  if (current.objectType === 'lane' && objectType !== 'lane') {
    next = clearOverride(next, laneIsMergeOverridePath(index));
  }
  return next;
}

export function updateOverlapObjectId(
  entity: OverlapEntity,
  index: number,
  objectId: string,
): OverlapEntity {
  return mapObject(entity, index, (object) =>
    object.objectId === objectId ? object : { ...object, objectId },
  );
}

export function updateLaneOverlapS(
  entity: OverlapEntity,
  index: number,
  field: 'startS' | 'endS',
  value: number | undefined,
): OverlapEntity {
  return mapObject(entity, index, (object) => {
    if (object.objectType !== 'lane') return object;
    if (object.laneOverlapInfo[field] === value) return object;
    const laneOverlapInfo = { ...object.laneOverlapInfo };
    if (value === undefined) delete laneOverlapInfo[field];
    else laneOverlapInfo[field] = value;
    return { ...object, laneOverlapInfo };
  });
}

export function updateLaneOverlapRegionId(
  entity: OverlapEntity,
  index: number,
  raw: string,
): OverlapEntity {
  const regionId = raw.trim();
  let next = mapObject(entity, index, (object) => {
    if (object.objectType !== 'lane') return object;
    const current = object.laneOverlapInfo.regionOverlapId ?? '';
    if (current === regionId) return object;
    const laneOverlapInfo = { ...object.laneOverlapInfo };
    if (regionId === '') delete laneOverlapInfo.regionOverlapId;
    else laneOverlapInfo.regionOverlapId = regionId;
    return { ...object, laneOverlapInfo };
  });
  if (next !== entity) next = withOverride(next, REGION_OVERLAPS_OVERRIDE_PATH);
  return next;
}

export function updateCrosswalkRegionId(
  entity: OverlapEntity,
  index: number,
  raw: string,
): OverlapEntity {
  const regionId = raw.trim();
  let next = mapObject(entity, index, (object) => {
    if (object.objectType !== 'crosswalk') return object;
    const current = object.regionOverlapId ?? '';
    if (current === regionId) return object;
    if (regionId === '') {
      const { regionOverlapId: _old, ...rest } = object;
      void _old;
      return rest;
    }
    return { ...object, regionOverlapId: regionId };
  });
  if (next !== entity) next = withOverride(next, REGION_OVERLAPS_OVERRIDE_PATH);
  return next;
}

function remapOverridesAfterRemoval(
  overrides: readonly string[] | undefined,
  removedIndex: number,
): string[] | undefined {
  if (!overrides || overrides.length === 0) return undefined;
  const next: string[] = [];
  for (const path of overrides) {
    const index = parseLaneIsMergeOverride(path);
    if (index === null) {
      next.push(path);
      continue;
    }
    if (index === removedIndex) continue;
    next.push(index > removedIndex ? laneIsMergeOverridePath(index - 1) : path);
  }
  return next.length > 0 ? next : undefined;
}

export function removeOverlapObject(entity: OverlapEntity, index: number): OverlapEntity {
  if (index < 0 || index >= entity.objects.length) return entity;
  const objects = entity.objects.filter((_, i) => i !== index);
  const userOverrides = remapOverridesAfterRemoval(entity._userOverrides, index);
  if (userOverrides === undefined) {
    const { _userOverrides: _old, ...rest } = entity;
    void _old;
    return { ...rest, objects };
  }
  return { ...entity, objects, _userOverrides: userOverrides };
}

export function applyLaneMergeOverride(
  entity: OverlapEntity,
  objectIndex: number,
  isMerge: boolean,
): OverlapEntity {
  const target = entity.objects[objectIndex];
  if (!target || target.objectType !== 'lane') return entity;

  const objects: ObjectOverlapInfo[] = entity.objects.map((o, i) => {
    if (i !== objectIndex || o.objectType !== 'lane') return o;
    return {
      ...o,
      laneOverlapInfo: { ...o.laneOverlapInfo, isMerge },
    };
  });
  return withOverride({ ...entity, objects }, laneIsMergeOverridePath(objectIndex));
}

export function releaseLaneMergeOverride(
  entity: OverlapEntity,
  objectIndex: number,
): OverlapEntity {
  return clearOverride(entity, laneIsMergeOverridePath(objectIndex));
}

export function pinRegionOverlaps(entity: OverlapEntity): OverlapEntity {
  return withOverride(entity, REGION_OVERLAPS_OVERRIDE_PATH);
}

export function releaseRegionOverlaps(entity: OverlapEntity): OverlapEntity {
  return clearOverride(entity, REGION_OVERLAPS_OVERRIDE_PATH);
}

function samePoints(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.x !== b[i]!.x || a[i]!.y !== b[i]!.y) return false;
  }
  return true;
}

function mapRegion(
  entity: OverlapEntity,
  regionIndex: number,
  mapper: (
    region: OverlapEntity['regionOverlaps'][number],
  ) => OverlapEntity['regionOverlaps'][number],
): OverlapEntity {
  const current = entity.regionOverlaps[regionIndex];
  if (!current) return entity;
  const next = mapper(current);
  if (next === current) return entity;
  return withOverride(
    {
      ...entity,
      regionOverlaps: entity.regionOverlaps.map((region, i) => (i === regionIndex ? next : region)),
    },
    REGION_OVERLAPS_OVERRIDE_PATH,
  );
}

export function addRegionOverlap(entity: OverlapEntity): OverlapEntity {
  const id = nextSubId(
    'region_overlap',
    entity.regionOverlaps.map((region) => region.id),
  );
  return withOverride(
    { ...entity, regionOverlaps: [...entity.regionOverlaps, { id, polygons: [] }] },
    REGION_OVERLAPS_OVERRIDE_PATH,
  );
}

export function updateRegionOverlapId(
  entity: OverlapEntity,
  regionIndex: number,
  rawId: string,
): OverlapEntity {
  const current = entity.regionOverlaps[regionIndex];
  const nextId = rawId.trim();
  if (!current || nextId === '' || nextId === current.id) return entity;
  if (entity.regionOverlaps.some((region, i) => i !== regionIndex && region.id === nextId)) {
    return entity;
  }
  const oldId = current.id;
  const objects = entity.objects.map((object) => {
    if (object.objectType === 'lane' && object.laneOverlapInfo.regionOverlapId === oldId) {
      return {
        ...object,
        laneOverlapInfo: { ...object.laneOverlapInfo, regionOverlapId: nextId },
      };
    }
    if (object.objectType === 'crosswalk' && object.regionOverlapId === oldId) {
      return { ...object, regionOverlapId: nextId };
    }
    return object;
  });
  return withOverride(
    {
      ...entity,
      objects,
      regionOverlaps: entity.regionOverlaps.map((region, i) =>
        i === regionIndex ? { ...region, id: nextId } : region,
      ),
    },
    REGION_OVERLAPS_OVERRIDE_PATH,
  );
}

export function removeRegionOverlap(entity: OverlapEntity, regionIndex: number): OverlapEntity {
  const removed = entity.regionOverlaps[regionIndex];
  if (!removed) return entity;
  const objects = entity.objects.map((object) => {
    if (object.objectType === 'lane' && object.laneOverlapInfo.regionOverlapId === removed.id) {
      const laneOverlapInfo = { ...object.laneOverlapInfo };
      delete laneOverlapInfo.regionOverlapId;
      return { ...object, laneOverlapInfo };
    }
    if (object.objectType === 'crosswalk' && object.regionOverlapId === removed.id) {
      const { regionOverlapId: _old, ...rest } = object;
      void _old;
      return rest;
    }
    return object;
  });
  return withOverride(
    {
      ...entity,
      objects,
      regionOverlaps: entity.regionOverlaps.filter((_, i) => i !== regionIndex),
    },
    REGION_OVERLAPS_OVERRIDE_PATH,
  );
}

export function addRegionPolygon(entity: OverlapEntity, regionIndex: number): OverlapEntity {
  return mapRegion(entity, regionIndex, (region) => ({
    ...region,
    polygons: [
      ...region.polygons,
      {
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
        ],
      },
    ],
  }));
}

export function removeRegionPolygon(
  entity: OverlapEntity,
  regionIndex: number,
  polygonIndex: number,
): OverlapEntity {
  return mapRegion(entity, regionIndex, (region) => {
    if (polygonIndex < 0 || polygonIndex >= region.polygons.length) return region;
    return {
      ...region,
      polygons: region.polygons.filter((_, i) => i !== polygonIndex),
    };
  });
}

export function updateRegionPolygonPoints(
  entity: OverlapEntity,
  regionIndex: number,
  polygonIndex: number,
  points: readonly GeoPoint[],
): OverlapEntity {
  return mapRegion(entity, regionIndex, (region) => {
    const polygon = region.polygons[polygonIndex];
    if (!polygon) return region;
    const original = polygon.points;
    const first = original[0];
    const last = original[original.length - 1];
    const closed =
      original.length > 1 &&
      first !== undefined &&
      last !== undefined &&
      first.x === last.x &&
      first.y === last.y;
    const nextPoints = closed ? closePolygonPoints(points) : openPolygonPoints(points);
    if (samePoints(original, nextPoints)) return region;
    return {
      ...region,
      polygons: region.polygons.map((current, i) =>
        i === polygonIndex ? { points: nextPoints } : current,
      ),
    };
  });
}
