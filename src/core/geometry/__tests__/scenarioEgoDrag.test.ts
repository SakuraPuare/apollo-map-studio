import { describe, it, expect } from 'vitest';
import type { ScenarioEgo, WorldPoint } from '@/types/scenario';
import {
  draggedEgoPoint,
  egoDragTargetFromFeature,
  egoPointForTarget,
  replaceEgoPoint,
} from '../scenarioEgoDrag';

function makeEgo(): ScenarioEgo {
  return {
    start: { x: 0, y: 0, z: 1, h: 0.5, v: 2 },
    end: { x: 100, y: 0, z: 2, h: 1, v: 3 },
    waypoints: [
      { x: 30, y: 10, z: 3, h: 1.5, v: 4 },
      { x: 60, y: 20, z: 4, h: 2, v: 5 },
    ],
    startVelocity: 8,
    startAcceleration: 0.5,
    parkingPoint: { x: 110, y: 5 },
  };
}

describe('egoDragTargetFromFeature', () => {
  it('parses start and end roles', () => {
    expect(egoDragTargetFromFeature('egoStart', undefined)).toEqual({ kind: 'start' });
    expect(egoDragTargetFromFeature('egoEnd', undefined)).toEqual({ kind: 'end' });
  });

  it('parses a valid waypoint role with a non-negative integer index', () => {
    expect(egoDragTargetFromFeature('egoWaypoint', 0)).toEqual({ kind: 'waypoint', index: 0 });
    expect(egoDragTargetFromFeature('egoWaypoint', 3)).toEqual({ kind: 'waypoint', index: 3 });
  });

  it('rejects unknown roles', () => {
    expect(egoDragTargetFromFeature('obstacle', 0)).toBeNull();
    expect(egoDragTargetFromFeature(undefined, 0)).toBeNull();
    expect(egoDragTargetFromFeature(null, 0)).toBeNull();
  });

  it('rejects invalid waypoint indices', () => {
    expect(egoDragTargetFromFeature('egoWaypoint', undefined)).toBeNull();
    expect(egoDragTargetFromFeature('egoWaypoint', '0')).toBeNull();
    expect(egoDragTargetFromFeature('egoWaypoint', 1.5)).toBeNull();
    expect(egoDragTargetFromFeature('egoWaypoint', -1)).toBeNull();
    expect(egoDragTargetFromFeature('egoWaypoint', Number.NaN)).toBeNull();
  });
});

describe('egoPointForTarget', () => {
  it('returns start, end, and waypoint points', () => {
    const ego = makeEgo();
    expect(egoPointForTarget(ego, { kind: 'start' })).toBe(ego.start);
    expect(egoPointForTarget(ego, { kind: 'end' })).toBe(ego.end);
    expect(egoPointForTarget(ego, { kind: 'waypoint', index: 1 })).toBe(ego.waypoints[1]);
  });

  it('returns null for an out-of-range waypoint', () => {
    const ego = makeEgo();
    expect(egoPointForTarget(ego, { kind: 'waypoint', index: 2 })).toBeNull();
    expect(egoPointForTarget(ego, { kind: 'waypoint', index: -1 })).toBeNull();
  });
});

describe('replaceEgoPoint', () => {
  it('replaces start immutably while preserving other fields', () => {
    const ego = makeEgo();
    const next = { x: 5, y: 6, h: 1 };
    const result = replaceEgoPoint(ego, { kind: 'start' }, next);
    expect(result).not.toBe(ego);
    expect(result.start).toEqual(next);
    expect(result.end).toBe(ego.end);
    expect(result.waypoints).toBe(ego.waypoints);
    expect(result.startVelocity).toBe(8);
    expect(result.startAcceleration).toBe(0.5);
    expect(result.parkingPoint).toBe(ego.parkingPoint);
    expect(ego.start).toEqual({ x: 0, y: 0, z: 1, h: 0.5, v: 2 });
  });

  it('replaces end immutably', () => {
    const ego = makeEgo();
    const next = { x: 200, y: 50 };
    const result = replaceEgoPoint(ego, { kind: 'end' }, next);
    expect(result.end).toEqual(next);
    expect(result.start).toBe(ego.start);
    expect(ego.end!.x).toBe(100);
  });

  it('replaces a waypoint immutably without mutating the original array', () => {
    const ego = makeEgo();
    const next = { x: 45, y: 55, v: 9 };
    const result = replaceEgoPoint(ego, { kind: 'waypoint', index: 1 }, next);
    expect(result.waypoints).not.toBe(ego.waypoints);
    expect(result.waypoints[1]).toEqual(next);
    expect(result.waypoints[0]).toBe(ego.waypoints[0]);
    expect(ego.waypoints[1]).toEqual({ x: 60, y: 20, z: 4, h: 2, v: 5 });
  });

  it('returns ego unchanged for an invalid waypoint index', () => {
    const ego = makeEgo();
    const next: WorldPoint = { x: 1, y: 2 };
    expect(replaceEgoPoint(ego, { kind: 'waypoint', index: 2 }, next)).toBe(ego);
    expect(replaceEgoPoint(ego, { kind: 'waypoint', index: -1 }, next)).toBe(ego);
  });

  it('moves coincident routing waypoint endpoints when start/end moves', () => {
    const ego = makeEgo();
    ego.waypoints = [
      { x: 0, y: 0, z: 7, h: 1.25 },
      { x: 60, y: 20 },
      { x: 100, y: 0 },
    ];
    const movedStart = replaceEgoPoint(ego, { kind: 'start' }, { x: 4, y: 5, h: 0.5 });
    expect(movedStart.waypoints[0]).toEqual({ x: 4, y: 5, z: 7, h: 1.25 });
    expect(movedStart.waypoints[1]).toBe(ego.waypoints[1]);
    const movedEnd = replaceEgoPoint(ego, { kind: 'end' }, { x: 104, y: -2, h: 1 });
    expect(movedEnd.waypoints[2]).toEqual({ x: 104, y: -2 });
    expect(movedEnd.waypoints[0]).toBe(ego.waypoints[0]);
  });

  it('moves the ego start/end when a coincident waypoint endpoint is dragged', () => {
    const ego = makeEgo();
    ego.waypoints = [
      { x: 0, y: 0, z: 7, h: 1.25 },
      { x: 100, y: 0 },
    ];
    const result = replaceEgoPoint(ego, { kind: 'waypoint', index: 0 }, { x: 3, y: 4, h: 0.9 });
    expect(result.start).toEqual({ x: 3, y: 4, z: 1, h: 0.9, v: 2 });
    expect(result.end).toBe(ego.end);
    expect(result.waypoints[0]).toEqual({ x: 3, y: 4, h: 0.9 });
  });
});

describe('draggedEgoPoint', () => {
  it('subtracts the grab offset and preserves z/h/v from the original', () => {
    const original: WorldPoint = { x: 10, y: 20, z: 3, h: 0.75, v: 5 };
    const result = draggedEgoPoint(original, { x: 2, y: -3 }, { x: 15, y: 10 });
    expect(result).toEqual({ x: 13, y: 13, z: 3, h: 0.75, v: 5 });
    expect(original).toEqual({ x: 10, y: 20, z: 3, h: 0.75, v: 5 });
  });
});
