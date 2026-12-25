import { describe, expect, it } from 'vitest';
import type { BezierAnchor, LngLat } from '@/core/geometry/interpolate';
import { getDrawRejectionReason } from '@/core/mapEditingApi';

const A: LngLat = [0, 0];
const B: LngLat = [0.00001, 0]; // ~1.1 m
const NEAR: LngLat = [0.000001, 0]; // ~0.11 m (< 0.5 m)
const UP: LngLat = [0.00001, 0.00001];

const anchor = (point: LngLat): BezierAnchor => ({ point, handleIn: null, handleOut: null });

describe('getDrawRejectionReason', () => {
  it('explains bezier anchor count and proximity', () => {
    expect(getDrawRejectionReason('drawBezier', [], [])).toBe('tooFewAnchors');
    expect(getDrawRejectionReason('drawBezier', [], [anchor(A)])).toBe('tooFewAnchors');
    expect(getDrawRejectionReason('drawBezier', [], [anchor(A), anchor(NEAR)])).toBe(
      'anchorsTooClose',
    );
    expect(getDrawRejectionReason('drawBezier', [], [anchor(A), anchor(B)])).toBeNull();
  });

  it('explains polyline point count and collapsed duplicates', () => {
    expect(getDrawRejectionReason('drawPolyline', [], [])).toBe('tooFewPoints');
    expect(getDrawRejectionReason('drawPolyline', [A], [])).toBe('tooFewPoints');
    expect(getDrawRejectionReason('drawPolyline', [A, NEAR], [])).toBe('pointsTooClose');
    expect(getDrawRejectionReason('drawPolyline', [A, B], [])).toBeNull();
    expect(getDrawRejectionReason('drawCatmullRom', [A, B], [])).toBeNull();
  });

  it('explains arc and rotated-rect point count / degenerate points', () => {
    expect(getDrawRejectionReason('drawArc', [A, B], [])).toBe('tooFewPoints');
    expect(getDrawRejectionReason('drawArc', [A, B, [0.00002, 0]], [])).toBe('pointsTooClose');
    expect(getDrawRejectionReason('drawArc', [A, UP, B], [])).toBeNull();

    expect(getDrawRejectionReason('drawRotatedRect', [A, B], [])).toBe('tooFewPoints');
    expect(getDrawRejectionReason('drawRotatedRect', [A, B, [0.00002, 0]], [])).toBe(
      'pointsTooClose',
    );
    expect(getDrawRejectionReason('drawRotatedRect', [A, B, UP], [])).toBeNull();
  });

  it('explains polygon count, duplicate, self-intersection, and zero-area drafts', () => {
    expect(getDrawRejectionReason('drawPolygon', [A, B], [])).toBe('tooFewPoints');
    expect(getDrawRejectionReason('drawPolygon', [A, A, B], [])).toBe('pointsTooClose');
    expect(getDrawRejectionReason('drawPolygon', [A, [1, 1], [1, 0], [0, 1]], [])).toBe(
      'polygonSelfIntersect',
    );
    expect(getDrawRejectionReason('drawPolygon', [A, B, [0.00002, 0]], [])).toBe('invalidGeometry');
    expect(getDrawRejectionReason('drawPolygon', [A, B, UP], [])).toBeNull();
  });

  it('returns invalidGeometry for non-draw states', () => {
    expect(getDrawRejectionReason('idle', [A, B], [anchor(A), anchor(B)])).toBe('invalidGeometry');
  });
});
