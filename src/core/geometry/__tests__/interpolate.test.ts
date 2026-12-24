import { describe, expect, it } from 'vitest';
import { closePolygonRing, openPolygonRing, rectCorners, type LngLat } from '../interpolate';

const SQUARE: LngLat[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

describe('polygon ring closure helpers', () => {
  it('closePolygonRing appends the first point to an open ring', () => {
    const closed = closePolygonRing(SQUARE);

    expect(closed).toHaveLength(5);
    expect(closed[0]).toEqual(closed[4]);
    expect(closed.slice(0, 4)).toEqual(SQUARE);
  });

  it('closePolygonRing does not duplicate an already closed ring', () => {
    const closed: LngLat[] = [...SQUARE, SQUARE[0]!];

    expect(closePolygonRing(closed)).toEqual(closed);
  });

  it('openPolygonRing drops a repeated closing point and leaves open rings intact', () => {
    const closed: LngLat[] = [...SQUARE, SQUARE[0]!];

    expect(openPolygonRing(closed)).toEqual(SQUARE);
    expect(openPolygonRing(SQUARE)).toEqual(SQUARE);
  });

  it('returns a copy for degenerate rings without inventing points', () => {
    const single: LngLat[] = [[1, 2]];

    expect(closePolygonRing(single)).toEqual(single);
    expect(openPolygonRing(single)).toEqual(single);
    expect(closePolygonRing(single)).not.toBe(single);
  });

  it('works with closed rectangle corners (5 points) from rectCorners', () => {
    const corners = rectCorners([0, 0], [1, 1], 0);

    expect(corners).toHaveLength(5);
    expect(openPolygonRing(corners)).toHaveLength(4);
    expect(closePolygonRing(openPolygonRing(corners))).toEqual(corners);
  });
});
