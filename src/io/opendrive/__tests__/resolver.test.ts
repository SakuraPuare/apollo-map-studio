import { describe, expect, it } from 'vitest';
import { createOpenDriveResolver } from '../resolver';
import type { OpenDriveDocument, OpenDriveLane, OpenDriveRoad, PlanViewGeometry } from '../types';

function makeLane(id: number, width: number, sectionS = 0): OpenDriveLane {
  return {
    id,
    type: id === 0 ? 'none' : 'driving',
    sectionS,
    width: id === 0 ? [] : [{ sOffset: 0, a: width, b: 0, c: 0, d: 0 }],
    border: [],
    speed: [],
  };
}

function lineRoad(
  id: string,
  x: number,
  y: number,
  length: number,
  widths: { left: number[]; right: number[] },
): OpenDriveRoad {
  const planView: PlanViewGeometry[] = [{ s: 0, x, y, hdg: 0, length, kind: 'line' }];
  return {
    id,
    name: '',
    length,
    junction: '-1',
    rule: 'RHT',
    planView,
    elevation: [],
    superelevation: [],
    laneOffsets: [],
    laneSections: [
      {
        s: 0,
        center: makeLane(0, 0),
        left: widths.left.map((w, i) => makeLane(i + 1, w)),
        right: widths.right.map((w, i) => makeLane(-(i + 1), w)),
      },
    ],
    objects: [],
    signals: [],
  };
}

function makeDoc(roads: OpenDriveRoad[]): OpenDriveDocument {
  return {
    header: {
      revMajor: 1,
      revMinor: 4,
      name: '',
      version: '',
      date: '',
      offset: { x: 0, y: 0, z: 0, hdg: 0 },
    },
    roads,
    junctions: [],
  };
}

const road1 = lineRoad('1', 0, 0, 100, { left: [3, 2.5], right: [3.5, 3] });
const road2 = lineRoad('2', 0, 50, 50, { left: [3], right: [3] });
const resolver = createOpenDriveResolver(makeDoc([road1, road2]));

describe('RoadNetworkResolver lookups', () => {
  it('reports roads, lanes and lengths', () => {
    expect(resolver.hasRoad('1')).toBe(true);
    expect(resolver.hasRoad('missing')).toBe(false);
    expect(resolver.hasLane('1', 0)).toBe(true);
    expect(resolver.hasLane('1', 1)).toBe(true);
    expect(resolver.hasLane('1', -2)).toBe(true);
    expect(resolver.hasLane('1', 3)).toBe(false);
    expect(resolver.hasLane('2', 2)).toBe(false);
    expect(resolver.hasLane('missing', 1)).toBe(false);
    expect(resolver.roadLength('1')).toBe(100);
    expect(resolver.roadLength('2')).toBe(50);
    expect(resolver.roadLength('missing')).toBeNull();
  });
});

describe('RoadNetworkResolver road/lane positions', () => {
  it('resolves road positions', () => {
    expect(resolver.resolveRoadPosition('1', 10, 2)).toEqual({ x: 10, y: 2, h: 0 });
    expect(resolver.resolveRoadPosition('2', 5, -1)).toEqual({ x: 5, y: 49, h: 0 });
    expect(resolver.resolveRoadPosition('missing', 0, 0)).toBeNull();
  });

  it('resolves lane positions using lane center plus offset', () => {
    expect(resolver.resolveLanePosition('1', 1, 10)).toEqual({ x: 10, y: 1.5, h: 0 });
    expect(resolver.resolveLanePosition('1', 1, 10, 0.5)).toEqual({ x: 10, y: 2, h: 0 });
    expect(resolver.resolveLanePosition('1', 2, 10)).toEqual({ x: 10, y: 4.25, h: 0 });
    expect(resolver.resolveLanePosition('1', -1, 10)).toEqual({ x: 10, y: -1.75, h: 0 });
    expect(resolver.resolveLanePosition('1', -2, 10)).toEqual({ x: 10, y: -5, h: 0 });
    expect(resolver.resolveLanePosition('1', 0, 10)).toEqual({ x: 10, y: 0, h: 0 });
    expect(resolver.resolveLanePosition('1', 9, 10)).toBeNull();
    expect(resolver.resolveLanePosition('missing', 1, 10)).toBeNull();
  });

  it('resolves lane positions on curved roads', () => {
    const arc = lineRoad('arc', 0, 0, 40, { left: [3], right: [3] });
    arc.planView = [{ s: 0, x: 0, y: 0, hdg: 0, length: 40, kind: 'arc', curvature: 0.05 }];
    const arcResolver = createOpenDriveResolver(makeDoc([arc]));
    const pose = arcResolver.resolveLanePosition('arc', 1, 20);
    expect(pose).not.toBeNull();
    const loc = arcResolver.worldToRoad(pose!.x, pose!.y, 'arc');
    expect(loc).not.toBeNull();
    expect(loc!.s).toBeCloseTo(20, 3);
    expect(loc!.t).toBeCloseTo(1.5, 3);
    expect(loc!.heading).toBeCloseTo(pose!.h, 3);
  });
});

describe('RoadNetworkResolver world queries', () => {
  it('finds nearest road when roadId is omitted and respects explicit roadId', () => {
    const near2 = resolver.worldToRoad(10, 51.5);
    expect(near2).not.toBeNull();
    expect(near2!.roadId).toBe('2');
    expect(near2!.s).toBeCloseTo(10, 3);
    expect(near2!.t).toBeCloseTo(1.5, 3);

    const near1 = resolver.worldToRoad(10, 10);
    expect(near1!.roadId).toBe('1');
    expect(near1!.t).toBeCloseTo(10, 3);

    const forced = resolver.worldToRoad(10, 51.5, '1');
    expect(forced!.roadId).toBe('1');
    expect(forced!.s).toBeCloseTo(10, 3);
    expect(forced!.t).toBeCloseTo(51.5, 3);

    expect(resolver.worldToRoad(10, 10, 'missing')).toBeNull();
  });

  it('resolves nearest lane and explicit lane', () => {
    const lane1 = resolver.worldToLane(10, 2, '1');
    expect(lane1).not.toBeNull();
    expect(lane1!.laneId).toBe(1);
    expect(lane1!.s).toBeCloseTo(10, 3);
    expect(lane1!.offset).toBeCloseTo(0.5, 3);
    expect(lane1!.heading).toBeCloseTo(0, 3);

    const lane2 = resolver.worldToLane(10, 4.25, '1');
    expect(lane2!.laneId).toBe(2);
    expect(lane2!.offset).toBeCloseTo(0, 3);

    const rightLane = resolver.worldToLane(10, -5, '1');
    expect(rightLane!.laneId).toBe(-2);
    expect(rightLane!.offset).toBeCloseTo(0, 3);

    const explicit = resolver.worldToLane(10, 1.5, '1', 1);
    expect(explicit!.laneId).toBe(1);
    expect(explicit!.offset).toBeCloseTo(0, 3);

    const explicitMiss = resolver.worldToLane(10, 1.5, '1', -2);
    expect(explicitMiss!.laneId).toBe(-2);
    expect(explicitMiss!.offset).toBeCloseTo(6.5, 3);

    expect(resolver.worldToLane(10, 1.5, '1', 9)).toBeNull();
    expect(resolver.worldToLane(10, 1.5, 'missing')).toBeNull();
  });

  it('searches across roads and filters by laneId', () => {
    const near2 = resolver.worldToLane(10, 51.5);
    expect(near2).not.toBeNull();
    expect(near2!.roadId).toBe('2');
    expect(near2!.laneId).toBe(1);
    expect(near2!.offset).toBeCloseTo(0, 3);

    // lane 2 only exists on road 1, so the search must skip road 2.
    const onlyLane2 = resolver.worldToLane(10, 51.5, undefined, 2);
    expect(onlyLane2).not.toBeNull();
    expect(onlyLane2!.roadId).toBe('1');
    expect(onlyLane2!.laneId).toBe(2);
    expect(onlyLane2!.offset).toBeCloseTo(51.5 - 4.25, 3);
  });

  it('returns null for empty networks and missing roads/lanes', () => {
    const empty = createOpenDriveResolver(makeDoc([]));
    expect(empty.worldToRoad(0, 0)).toBeNull();
    expect(empty.worldToLane(0, 0)).toBeNull();
    expect(empty.roadLength('1')).toBeNull();
    expect(resolver.worldToLane(10, 1.5, '1', 0)!.offset).toBeCloseTo(1.5, 3);
  });
});

describe('RoadNetworkResolver round-trips across geometry kinds', () => {
  const mix = lineRoad('mix', 0, 0, 60, { left: [3], right: [3] });
  mix.planView = [
    { s: 0, x: 0, y: 0, hdg: 0, length: 20, kind: 'line' },
    { s: 20, x: 20, y: 0, hdg: 0, length: 20, kind: 'arc', curvature: 0.05 },
    {
      s: 40,
      x: 36.829419696158,
      y: 9.193953882637,
      hdg: 1,
      length: 20,
      kind: 'spiral',
      curvStart: 0.05,
      curvEnd: 0,
    },
  ];
  const mixResolver = createOpenDriveResolver(makeDoc([mix]));

  it('recovers s/t/heading from road points', () => {
    for (const s of [5, 15, 25, 35, 45, 55]) {
      for (const t of [0, 1.5, -2]) {
        const pose = mixResolver.resolveRoadPosition('mix', s, t);
        expect(pose).not.toBeNull();
        const loc = mixResolver.worldToRoad(pose!.x, pose!.y, 'mix');
        expect(loc).not.toBeNull();
        expect(loc!.s).toBeCloseTo(s, 2);
        expect(loc!.t).toBeCloseTo(t, 2);
        expect(loc!.heading).toBeCloseTo(pose!.h, 2);
      }
    }
  });

  it('recovers lane positions from lane center points', () => {
    for (const s of [5, 25, 45]) {
      const pose = mixResolver.resolveLanePosition('mix', 1, s);
      expect(pose).not.toBeNull();
      const laneLoc = mixResolver.worldToLane(pose!.x, pose!.y, 'mix');
      expect(laneLoc).not.toBeNull();
      expect(laneLoc!.laneId).toBe(1);
      expect(laneLoc!.s).toBeCloseTo(s, 2);
      expect(laneLoc!.offset).toBeCloseTo(0, 2);
      expect(laneLoc!.heading).toBeCloseTo(pose!.h, 2);
    }
  });
});
