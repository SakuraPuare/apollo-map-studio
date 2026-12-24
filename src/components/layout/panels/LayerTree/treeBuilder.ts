import type { ParentTarget } from '@/lib/entityOps';
import type { LaneEntity, RoadEntity, RSUEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { TOP_LEVEL_ENTITY_TYPES, entityDisplayId, getEntityPluralLabel } from './constants';
import type { DropKind, TreeNode } from './types';
import { t } from '@/i18n';

export interface LayerTreeEntityIndex {
  junctions: ReadonlyMap<string, MapEntity>;
  laneSection: ReadonlyMap<string, { roadId: string; sectionId: string }>;
}

const entityIndexCache = new WeakMap<object, LayerTreeEntityIndex>();

/** Derive junction and lane-section ownership once per entities map reference. */
export function getLayerTreeEntityIndex(
  entities: ReadonlyMap<string, MapEntity>,
): LayerTreeEntityIndex {
  const cached = entityIndexCache.get(entities);
  if (cached) return cached;

  const roads: RoadEntity[] = [];
  const junctions = new Map<string, MapEntity>();
  for (const e of entities.values()) {
    if (e.entityType === 'road') roads.push(e);
    else if (e.entityType === 'junction') junctions.set(e.id, e);
  }
  const index: LayerTreeEntityIndex = {
    junctions,
    laneSection: collectLaneSections(roads),
  };
  entityIndexCache.set(entities, index);
  return index;
}

export function buildTree(entities: ReadonlyMap<string, MapEntity>): TreeNode[] {
  const ctx = createBuildContext(entities);
  for (const entity of entities.values()) {
    addEntityNode(ctx, entity);
  }
  return orderedGroups(ctx.groupChildren);
}

interface LayerTreeDataSource {
  junctions: ReadonlyMap<string, MapEntity>;
  rootsByGroup: ReadonlyMap<string, MapEntity[]>;
  junctionChildren: ReadonlyMap<string, MapEntity[]>;
  sectionLanes: ReadonlyMap<string, LaneEntity[]>;
  groupOrder: readonly string[];
}

const dataSourceCache = new WeakMap<object, LayerTreeDataSource>();

function sectionKey(roadId: string, sectionId: string): string {
  return `${roadId}\0${sectionId}`;
}

/**
 * Build adjacency lists once per entities map reference. Unlike `buildTree`,
 * this never allocates TreeNode objects for collapsed children, which keeps
 * large maps (tens of thousands of lanes/overlaps) responsive.
 */
export function getLayerTreeDataSource(
  entities: ReadonlyMap<string, MapEntity>,
): LayerTreeDataSource {
  const cached = dataSourceCache.get(entities);
  if (cached) return cached;

  const junctions = new Map<string, MapEntity>();
  const roads: RoadEntity[] = [];
  for (const entity of entities.values()) {
    if (entity.entityType === 'road') roads.push(entity);
    else if (entity.entityType === 'junction') junctions.set(entity.id, entity);
  }
  const laneSection = collectLaneSections(roads);
  const rootsByGroup = new Map<string, MapEntity[]>();
  const junctionChildren = new Map<string, MapEntity[]>();
  const sectionLanes = new Map<string, LaneEntity[]>();
  const groupOrder: string[] = [...TOP_LEVEL_ENTITY_TYPES];
  const knownGroups = new Set(groupOrder);

  const pushGroup = (type: string, entity: MapEntity) => {
    let list = rootsByGroup.get(type);
    if (!list) {
      list = [];
      rootsByGroup.set(type, list);
    }
    list.push(entity);
  };
  const pushJunction = (junctionId: string, entity: MapEntity) => {
    let list = junctionChildren.get(junctionId);
    if (!list) {
      list = [];
      junctionChildren.set(junctionId, list);
    }
    list.push(entity);
  };
  const pushSectionLane = (key: string, lane: LaneEntity) => {
    let list = sectionLanes.get(key);
    if (!list) {
      list = [];
      sectionLanes.set(key, list);
    }
    list.push(lane);
  };

  for (const entity of entities.values()) {
    switch (entity.entityType) {
      case 'lane': {
        if (entity.junctionId && junctions.has(entity.junctionId)) {
          pushJunction(entity.junctionId, entity);
          break;
        }
        const section = laneSection.get(entity.id);
        if (section) {
          pushSectionLane(sectionKey(section.roadId, section.sectionId), entity);
          break;
        }
        pushGroup('lane', entity);
        break;
      }
      case 'road':
        if (entity.junctionId && junctions.has(entity.junctionId)) {
          pushJunction(entity.junctionId, entity);
        } else {
          pushGroup('road', entity);
        }
        break;
      case 'junction':
        pushGroup('junction', entity);
        break;
      case 'rsu':
        if (entity.junctionId && junctions.has(entity.junctionId)) {
          pushJunction(entity.junctionId, entity);
        } else {
          pushGroup('rsu', entity);
        }
        break;
      default:
        if (!knownGroups.has(entity.entityType)) {
          knownGroups.add(entity.entityType);
          groupOrder.push(entity.entityType);
        }
        pushGroup(entity.entityType, entity);
    }
  }

  const source: LayerTreeDataSource = {
    junctions,
    rootsByGroup,
    junctionChildren,
    sectionLanes,
    groupOrder,
  };
  dataSourceCache.set(entities, source);
  return source;
}

function lazySectionNode(
  source: LayerTreeDataSource,
  road: RoadEntity,
  sectionId: string,
  expandedIds: ReadonlySet<string>,
): TreeNode {
  const id = `section:${road.id}:${sectionId}`;
  const lanes = source.sectionLanes.get(sectionKey(road.id, sectionId)) ?? [];
  return {
    id,
    name: t('tree.section', { id: sectionId }),
    kind: 'section',
    dropKind: 'roadSection',
    parentTarget: { kind: 'roadSection', roadId: road.id, sectionId },
    childCount: lanes.length,
    children: expandedIds.has(id) ? lanes.map((lane) => baseEntityNode(lane, {})) : [],
  };
}

function lazyEntityNode(
  source: LayerTreeDataSource,
  entity: MapEntity,
  expandedIds: ReadonlySet<string>,
): TreeNode {
  const node = baseEntityNode(entity, {});
  const expanded = expandedIds.has(node.id);
  if (entity.entityType === 'road') {
    return {
      ...node,
      dropKind: 'road',
      parentTarget: { kind: 'road', id: entity.id },
      childCount: entity.sections.length,
      children: expanded
        ? entity.sections.map((section) => lazySectionNode(source, entity, section.id, expandedIds))
        : [],
    };
  }
  if (entity.entityType === 'junction') {
    const children = source.junctionChildren.get(entity.id) ?? [];
    return {
      ...node,
      dropKind: 'junction',
      parentTarget: { kind: 'junction', id: entity.id },
      childCount: children.length,
      children: expanded ? children.map((child) => lazyEntityNode(source, child, expandedIds)) : [],
    };
  }
  return node;
}

/**
 * Lazy counterpart of `buildTree` for the virtualized LayerTree: collapsed
 * nodes only carry their child count, and children are materialized when the
 * node's id is present in `expandedIds`. This keeps initial tree-data build
 * O(visible/expanded) instead of allocating every entity up front.
 */
export function buildLazyTree(
  entities: ReadonlyMap<string, MapEntity>,
  expandedIds: ReadonlySet<string> = new Set(),
): TreeNode[] {
  const source = getLayerTreeDataSource(entities);
  const groups: TreeNode[] = [];
  for (const key of source.groupOrder) {
    const roots = source.rootsByGroup.get(key);
    if (!roots || roots.length === 0) continue;
    const id = `group:${key}`;
    groups.push({
      id,
      name: getEntityPluralLabel(key),
      kind: 'group',
      entityType: key,
      dropKind: dropKindForGroup(key),
      parentTarget: parentTargetForGroup(key),
      childCount: roots.length,
      children: expandedIds.has(id)
        ? roots.map((entity) => lazyEntityNode(source, entity, expandedIds))
        : [],
    });
  }
  return groups;
}

interface BuildContext {
  junctions: ReadonlyMap<string, MapEntity>;
  laneSection: ReadonlyMap<string, { roadId: string; sectionId: string }>;
  junctionChildren: Map<string, TreeNode[]>;
  sectionChildren: Map<string, TreeNode[]>;
  groupChildren: Map<string, TreeNode[]>;
}

function createBuildContext(entities: ReadonlyMap<string, MapEntity>): BuildContext {
  const index = getLayerTreeEntityIndex(entities);
  return {
    junctions: index.junctions,
    laneSection: index.laneSection,
    junctionChildren: new Map(),
    sectionChildren: new Map(),
    groupChildren: new Map(),
  };
}

function collectLaneSections(roads: RoadEntity[]) {
  const sections = new Map<string, { roadId: string; sectionId: string }>();
  for (const r of roads) {
    for (const s of r.sections) {
      for (const lid of s.laneIds) {
        if (!sections.has(lid)) sections.set(lid, { roadId: r.id, sectionId: s.id });
      }
    }
  }
  return sections;
}

function addEntityNode(ctx: BuildContext, entity: MapEntity): void {
  switch (entity.entityType) {
    case 'lane':
      addLaneNode(ctx, entity);
      return;
    case 'road':
      addRoadNode(ctx, entity);
      return;
    case 'junction':
      addJunctionNode(ctx, entity);
      return;
    case 'rsu':
      addRSUNode(ctx, entity);
      return;
    default:
      ensureGroup(ctx, entity.entityType).push(baseEntityNode(entity, {}));
  }
}

function addLaneNode(ctx: BuildContext, lane: LaneEntity): void {
  if (lane.junctionId && ctx.junctions.has(lane.junctionId)) {
    ensureJunction(ctx, lane.junctionId).push(baseEntityNode(lane, {}));
    return;
  }

  const section = ctx.laneSection.get(lane.id);
  if (section) {
    ensureSection(ctx, section.roadId, section.sectionId).push(baseEntityNode(lane, {}));
    return;
  }

  ensureGroup(ctx, 'lane').push(baseEntityNode(lane, {}));
}

function addRoadNode(ctx: BuildContext, road: RoadEntity): void {
  const node = baseEntityNode(road, {
    children: road.sections.map((section) => sectionNode(ctx, road, section.id)),
    dropKind: 'road',
    parentTarget: { kind: 'road', id: road.id },
  });

  if (road.junctionId && ctx.junctions.has(road.junctionId)) {
    ensureJunction(ctx, road.junctionId).push(node);
  } else {
    ensureGroup(ctx, 'road').push(node);
  }
}

function addJunctionNode(ctx: BuildContext, entity: MapEntity): void {
  ensureGroup(ctx, 'junction').push(
    baseEntityNode(entity, {
      children: ensureJunction(ctx, entity.id),
      dropKind: 'junction',
      parentTarget: { kind: 'junction', id: entity.id },
    }),
  );
}

function addRSUNode(ctx: BuildContext, rsu: RSUEntity): void {
  if (rsu.junctionId && ctx.junctions.has(rsu.junctionId)) {
    ensureJunction(ctx, rsu.junctionId).push(baseEntityNode(rsu, {}));
    return;
  }
  ensureGroup(ctx, 'rsu').push(baseEntityNode(rsu, {}));
}

function baseEntityNode(entity: MapEntity, extra: Partial<TreeNode>): TreeNode {
  return {
    id: `entity:${entity.id}`,
    name: entityDisplayId(entity.id),
    kind: 'entity',
    entityType: entity.entityType,
    entityId: entity.id,
    dropKind: 'none',
    ...extra,
  };
}

function sectionNode(ctx: BuildContext, road: RoadEntity, sectionId: string): TreeNode {
  return {
    id: `section:${road.id}:${sectionId}`,
    name: t('tree.section', { id: sectionId }),
    kind: 'section',
    dropKind: 'roadSection',
    parentTarget: { kind: 'roadSection', roadId: road.id, sectionId },
    children: ensureSection(ctx, road.id, sectionId),
  };
}

function orderedGroups(groupChildren: Map<string, TreeNode[]>): TreeNode[] {
  const seen = new Set<string>();
  const groups: TreeNode[] = [];
  const pushGroup = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    const children = groupChildren.get(key);
    if (!children || children.length === 0) return;
    groups.push({
      id: `group:${key}`,
      name: getEntityPluralLabel(key),
      kind: 'group',
      entityType: key,
      dropKind: dropKindForGroup(key),
      parentTarget: parentTargetForGroup(key),
      children,
    });
  };

  for (const k of TOP_LEVEL_ENTITY_TYPES) pushGroup(k);
  for (const k of groupChildren.keys()) pushGroup(k);

  return groups;
}

function ensureGroup(ctx: BuildContext, key: string): TreeNode[] {
  return ensureChildren(ctx.groupChildren, key);
}

function ensureJunction(ctx: BuildContext, junctionId: string): TreeNode[] {
  return ensureChildren(ctx.junctionChildren, junctionId);
}

function ensureSection(ctx: BuildContext, roadId: string, sectionId: string): TreeNode[] {
  return ensureChildren(ctx.sectionChildren, `${roadId}:${sectionId}`);
}

function ensureChildren(childrenByKey: Map<string, TreeNode[]>, key: string): TreeNode[] {
  let children = childrenByKey.get(key);
  if (!children) {
    children = [];
    childrenByKey.set(key, children);
  }
  return children;
}

function dropKindForGroup(entityType: string): DropKind {
  if (entityType === 'lane' || entityType === 'rsu' || entityType === 'road') return 'unparented';
  return 'none';
}

function parentTargetForGroup(entityType: string): ParentTarget | undefined {
  if (entityType === 'lane' || entityType === 'rsu' || entityType === 'road') {
    return { kind: 'none' };
  }
  return undefined;
}
