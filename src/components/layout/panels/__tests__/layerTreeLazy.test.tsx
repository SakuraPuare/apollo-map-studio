import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
  Curve,
  JunctionEntity,
  LaneEntity,
  OverlapEntity,
  RoadEntity,
  RSUEntity,
} from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { buildPerfEntityMap } from '@/test/fixtures/perfEntities';
import { buildLazyTree, buildTree } from '../LayerTree/treeBuilder';
import { NodeChildCount } from '../LayerTree/NodeChildCount';
import type { TreeNode } from '../LayerTree/types';

const CURVE: Curve = {
  segments: [
    {
      lineSegment: {
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
      },
    },
  ],
};

function lane(id: string, junctionId: string | null = null): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: CURVE,
    leftBoundary: { curve: CURVE, length: 1, boundaryType: [] },
    rightBoundary: { curve: CURVE, length: 1, boundaryType: [] },
    length: 1,
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    speedLimit: 13.89,
    predecessorIds: [],
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId,
    overlapIds: [],
    leftSamples: [],
    rightSamples: [],
    leftRoadSamples: [],
    rightRoadSamples: [],
  };
}

function road(id: string, laneIds: string[] = [], junctionId: string | null = null): RoadEntity {
  return {
    id,
    entityType: 'road',
    sections: [
      { id: `${id}-section-a`, laneIds },
      { id: `${id}-section-b`, laneIds: [] },
    ],
    junctionId,
    type: 'CITY_ROAD',
  };
}

function junction(id: string): JunctionEntity {
  return {
    id,
    entityType: 'junction',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    overlapIds: [],
  };
}

function rsu(id: string, junctionId: string | null = null): RSUEntity {
  return { id, entityType: 'rsu', junctionId, overlapIds: [] };
}

function overlap(id: string): OverlapEntity {
  return { id, entityType: 'overlap', objects: [], regionOverlaps: [] };
}

function mapOf(entities: MapEntity[]): Map<string, MapEntity> {
  return new Map(entities.map((entity) => [entity.id, entity]));
}

function findNode(nodes: TreeNode[] | undefined, id: string): TreeNode {
  const node = nodes?.find((candidate) => candidate.id === id);
  if (!node) throw new Error(`missing tree node ${id}`);
  return node;
}

function countTreeNodes(nodes: TreeNode[]): number {
  let total = 0;
  for (const node of nodes) {
    total++;
    if (node.children) total += countTreeNodes(node.children);
  }
  return total;
}

function fixtureEntities() {
  return mapOf([
    road('road-1', ['lane-1', 'lane-2'], 'junction-1'),
    road('road-free', ['lane-3']),
    junction('junction-1'),
    lane('lane-1', 'junction-1'),
    lane('lane-2'),
    lane('lane-3'),
    lane('lane-free'),
    rsu('rsu-junction', 'junction-1'),
    rsu('rsu-free'),
    overlap('overlap-1'),
  ]);
}

describe('LayerTree lazy (data-virtualized) tree', () => {
  it('keeps collapsed groups as lightweight shells with accurate child counts', () => {
    const entities = fixtureEntities();
    const tree = buildLazyTree(entities);

    const roads = findNode(tree, 'group:road');
    expect(roads.childCount).toBe(1);
    expect(roads.children).toEqual([]);

    const junctionGroup = findNode(tree, 'group:junction');
    expect(junctionGroup.childCount).toBe(1);
    expect(junctionGroup.children).toEqual([]);

    expect(findNode(tree, 'group:lane').childCount).toBe(1);
    expect(findNode(tree, 'group:lane').children).toEqual([]);
    expect(findNode(tree, 'group:rsu').childCount).toBe(1);
    expect(findNode(tree, 'group:overlap').childCount).toBe(1);
    expect(findNode(tree, 'group:overlap').children).toEqual([]);
  });

  it('materializes group, road, section and junction children only when expanded', () => {
    const entities = fixtureEntities();

    const roadsExpanded = buildLazyTree(entities, new Set(['group:road']));
    const roadFree = findNode(findNode(roadsExpanded, 'group:road').children, 'entity:road-free');
    expect(roadFree.childCount).toBe(2);
    expect(roadFree.children).toEqual([]);

    const roadExpanded = buildLazyTree(entities, new Set(['group:road', 'entity:road-free']));
    const sectionA = findNode(
      findNode(findNode(roadExpanded, 'group:road').children, 'entity:road-free').children,
      'section:road-free:road-free-section-a',
    );
    expect(sectionA.childCount).toBe(1);
    expect(sectionA.children).toEqual([]);

    const sectionExpanded = buildLazyTree(
      entities,
      new Set(['group:road', 'entity:road-free', 'section:road-free:road-free-section-a']),
    );
    const laneNode = findNode(
      findNode(
        findNode(findNode(sectionExpanded, 'group:road').children, 'entity:road-free').children,
        'section:road-free:road-free-section-a',
      ).children,
      'entity:lane-3',
    );
    expect(laneNode.dropKind).toBe('none');

    const junctionExpanded = buildLazyTree(
      entities,
      new Set(['group:junction', 'entity:junction-1', 'entity:road-1']),
    );
    const junctionNode = findNode(
      findNode(junctionExpanded, 'group:junction').children,
      'entity:junction-1',
    );
    expect(junctionNode.childCount).toBe(3);
    expect(junctionNode.children?.map((node) => node.id)).toEqual([
      'entity:road-1',
      'entity:lane-1',
      'entity:rsu-junction',
    ]);
    const junctionRoad = findNode(junctionNode.children, 'entity:road-1');
    expect(junctionRoad.childCount).toBe(2);
    const junctionSection = findNode(junctionRoad.children, 'section:road-1:road-1-section-a');
    expect(junctionSection.childCount).toBe(1);
    const junctionSectionExpanded = buildLazyTree(
      entities,
      new Set([
        'group:junction',
        'entity:junction-1',
        'entity:road-1',
        'section:road-1:road-1-section-a',
      ]),
    );
    const lane2 = findNode(
      findNode(
        findNode(
          findNode(
            findNode(junctionSectionExpanded, 'group:junction').children,
            'entity:junction-1',
          ).children,
          'entity:road-1',
        ).children,
        'section:road-1:road-1-section-a',
      ).children,
      'entity:lane-2',
    );
    expect(lane2.entityId).toBe('lane-2');
  });

  it('avoids allocating tens of thousands of nodes while large groups stay collapsed', () => {
    const entities = buildPerfEntityMap(5000);
    const fullNodeCount = countTreeNodes(buildTree(entities));
    const lazyTree = buildLazyTree(entities);
    const lazyNodeCount = countTreeNodes(lazyTree);

    expect(fullNodeCount).toBeGreaterThan(5000);
    expect(lazyNodeCount).toBeLessThan(20);
    expect(lazyTree.every((group) => group.children?.length === 0)).toBe(true);
    const laneGroup = findNode(lazyTree, 'group:lane');
    expect(laneGroup.childCount).toBe(5000);
  });

  it('renders lazily stored childCount when children are not materialized', () => {
    const html = renderToStaticMarkup(
      <NodeChildCount
        data={{
          id: 'group:road',
          name: 'Roads',
          kind: 'group',
          entityType: 'road',
          dropKind: 'unparented',
          childCount: 5091,
        }}
        isCountable
      />,
    );
    expect(html).toContain('shrink-0 text-[10px] font-mono');
    expect(html).toContain('>5091</span>');
  });
});
