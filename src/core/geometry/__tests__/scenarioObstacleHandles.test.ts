import { describe, expect, it } from 'vitest';
import {
  normalizeHeading,
  obstacleHeadingArrowLength,
  obstacleHeadingFromRotatePointer,
  obstaclePositionFromBodyDrag,
  obstacleRotateHandleOffset,
  obstacleRotateHandlePosition,
} from '../scenarioObstacleHandles';

function angularDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

describe('scenarioObstacleHandles — rotate handle geometry', () => {
  it('places the handle on local +y (left of the box), outside its edge', () => {
    const offset = obstacleRotateHandleOffset(4.5, 2);
    expect(offset).toBeCloseTo(1.81, 6);
    expect(offset).toBeGreaterThan(2 / 2);

    const handle = obstacleRotateHandlePosition({ x: 10, y: 20, h: 0 }, 4.5, 2);
    expect(handle.x).toBeCloseTo(10, 6);
    expect(handle.y).toBeCloseTo(20 + offset, 6);

    const turned = obstacleRotateHandlePosition({ x: 10, y: 20, h: Math.PI / 2 }, 4.5, 2);
    expect(turned.x).toBeCloseTo(10 - offset, 6);
    expect(turned.y).toBeCloseTo(20, 6);
  });

  it('extends the handle by a zoom-adaptive minimum gap', () => {
    // vehicle 4.5×2 with a 12m minimum gap → width/2 + 12
    expect(obstacleRotateHandleOffset(4.5, 2, 12)).toBeCloseTo(13, 6);
    // pedestrian 0.5×0.5 with a 5m minimum gap → width/2 + 5
    expect(obstacleRotateHandleOffset(0.5, 0.5, 5)).toBeCloseTo(5.25, 6);
    // a gap below the default 18% margin changes nothing
    expect(obstacleRotateHandleOffset(4.5, 2, 0.5)).toBeCloseTo(1.81, 6);

    const handle = obstacleRotateHandlePosition({ x: 10, y: 20, h: 0 }, 4.5, 2, 12);
    expect(handle.x).toBeCloseTo(10, 6);
    expect(handle.y).toBeCloseTo(33, 6);

    // non-finite / negative gaps are treated as 0
    expect(obstacleRotateHandleOffset(4.5, 2, NaN)).toBeCloseTo(1.81, 6);
    expect(obstacleRotateHandleOffset(4.5, 2, -5)).toBeCloseTo(1.81, 6);
    expect(obstacleRotateHandleOffset(0.5, 0.5, Infinity)).toBeCloseTo(0.34, 6);
  });

  it('round-trips heading through a min-gap handle position', () => {
    const center = { x: 10, y: 20 };
    for (const h of [-Math.PI, -1, 0, 0.7, Math.PI]) {
      const handle = obstacleRotateHandlePosition({ ...center, h }, 0.5, 0.5, 5);
      const recovered = obstacleHeadingFromRotatePointer(center, handle);
      expect(recovered).not.toBeNull();
      expect(angularDiff(recovered!, h)).toBeCloseTo(0, 9);
    }
  });

  it('treats missing/non-finite heading and dimensions as zero', () => {
    const defaultHeading = obstacleRotateHandlePosition({ x: 1, y: 2 }, 4, 2);
    expect(defaultHeading.x).toBe(1);
    expect(defaultHeading.y).toBeCloseTo(3.72, 9);
    expect(obstacleRotateHandleOffset(NaN, NaN)).toBe(0);
    const handle = obstacleRotateHandlePosition({ x: 1, y: 2, h: NaN }, NaN, NaN);
    expect(handle).toEqual({ x: 1, y: 2 });
  });

  it('round-trips heading through handle position for every quadrant', () => {
    const center = { x: 100, y: 200 };
    for (const h of [-Math.PI, -2.5, -1, 0, 0.3, 1, 2.5, Math.PI]) {
      const handle = obstacleRotateHandlePosition({ ...center, h }, 4.5, 2);
      const recovered = obstacleHeadingFromRotatePointer(center, handle);
      expect(recovered).not.toBeNull();
      expect(angularDiff(recovered!, h)).toBeCloseTo(0, 9);
    }
  });

  it('makes the heading arrow follow a pointer dragged straight ahead (+x)', () => {
    const center = { x: 0, y: 0 };
    const h = obstacleHeadingFromRotatePointer(center, { x: 5, y: 0 });
    expect(h).toBeCloseTo(-Math.PI / 2, 9);
    const handle = obstacleRotateHandlePosition({ ...center, h: h! }, 4.5, 2);
    expect(handle.x).toBeGreaterThan(0);
    expect(handle.y).toBeCloseTo(0, 9);
  });

  it('returns null for a degenerate or non-finite pointer', () => {
    expect(obstacleHeadingFromRotatePointer({ x: 1, y: 1 }, { x: 1, y: 1 })).toBeNull();
    expect(obstacleHeadingFromRotatePointer({ x: 1, y: 1 }, { x: NaN, y: 2 })).toBeNull();
    expect(obstacleHeadingFromRotatePointer({ x: 1, y: 1 }, { x: 2, y: Infinity })).toBeNull();
  });

  it('normalizes headings into (-π, π]', () => {
    expect(normalizeHeading(0)).toBe(0);
    expect(normalizeHeading(Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(normalizeHeading(-Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(normalizeHeading((3 * Math.PI) / 2)).toBeCloseTo(-Math.PI / 2, 12);
    expect(normalizeHeading((-3 * Math.PI) / 2)).toBeCloseTo(Math.PI / 2, 12);
    expect(normalizeHeading(NaN)).toBe(0);
  });
});

describe('scenarioObstacleHandles — arrow length and body drag', () => {
  it('keeps the heading arrow tip beyond the box nose', () => {
    expect(obstacleHeadingArrowLength(4.5)).toBeCloseTo(3.25, 6);
    expect(obstacleHeadingArrowLength(1)).toBeCloseTo(1.5, 6);
    expect(obstacleHeadingArrowLength(0)).toBeCloseTo(1.5, 6);
    expect(obstacleHeadingArrowLength(NaN)).toBeCloseTo(1.5, 6);
  });

  it('moves the obstacle by pointer minus the grab offset, preserving pose fields', () => {
    const base = { x: 1, y: 2, h: 0.5, z: 3, v: 4 };
    const moved = obstaclePositionFromBodyDrag(base, { x: 0.5, y: -1 }, { x: 10, y: 20 });
    expect(moved).toEqual({ x: 9.5, y: 21, h: 0.5, z: 3, v: 4 });
    expect(obstaclePositionFromBodyDrag(base, { x: 0, y: 0 }, { x: NaN, y: 1 })).toBeNull();
  });
});
