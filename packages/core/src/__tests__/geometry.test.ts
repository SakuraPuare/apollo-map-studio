import { describe, expect, it } from 'vitest';
import {
  getBoundaryPoints,
  getCurvePoints,
  getDocumentBounds,
  getSignalLocation,
  getStopLinePoints,
  getStopSignLocation,
} from '../index';
import type { ApolloMapDocument } from '../index';

function mapDocument(overrides: Partial<ApolloMapDocument> = {}): ApolloMapDocument {
  return {
    schemaVersion: '1.0',
    bounds: { minX: -1, minY: -1, maxX: 1, maxY: 1 },
    lanes: [],
    ...overrides,
  };
}

describe('curve and boundary point readers', () => {
  it('reads curve points from arrays and curve objects', () => {
    const points = [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ];
    expect(getCurvePoints(points)).toBe(points);
    expect(getCurvePoints({ points })).toBe(points);
    expect(getCurvePoints({ points: undefined })).toEqual([]);
    expect(getCurvePoints(undefined)).toEqual([]);
  });

  it('reads boundary points through the curve field', () => {
    expect(getBoundaryPoints({ curve: [{ x: 1, y: 2 }] })).toEqual([{ x: 1, y: 2 }]);
    expect(getBoundaryPoints({ curve: { points: [{ x: 3, y: 4 }] } })).toEqual([{ x: 3, y: 4 }]);
    expect(getBoundaryPoints(undefined)).toEqual([]);
    expect(getBoundaryPoints({})).toEqual([]);
  });

  it('reads stop line points with segment, points, and legacy line precedence', () => {
    const segment = [{ x: 1, y: 1 }];
    const points = [{ x: 2, y: 2 }];
    const line = [{ x: 3, y: 3 }];
    expect(getStopLinePoints({ segment, points, line })).toBe(segment);
    expect(getStopLinePoints({ points, line })).toBe(points);
    expect(getStopLinePoints({ line })).toBe(line);
    expect(getStopLinePoints({})).toEqual([]);
    expect(getStopLinePoints(null)).toEqual([]);
    expect(getStopLinePoints(undefined)).toEqual([]);
    expect(getStopLinePoints('not-an-object')).toEqual([]);
  });
});

describe('getDocumentBounds', () => {
  it('returns default bounds for a missing or empty document', () => {
    expect(getDocumentBounds(null)).toEqual({ minX: -50, minY: -50, maxX: 50, maxY: 50 });
    const empty = mapDocument({ bounds: { minX: 5, minY: 0, maxX: 0, maxY: 5 } });
    expect(getDocumentBounds(empty)).toEqual({ minX: -50, minY: -50, maxX: 50, maxY: 50 });
  });

  it('returns finite explicit bounds without aliasing the document', () => {
    const document = mapDocument({ bounds: { minX: -10, minY: -20, maxX: 30, maxY: 40 } });
    const bounds = getDocumentBounds(document);
    expect(bounds).toEqual({ minX: -10, minY: -20, maxX: 30, maxY: 40 });
    expect(bounds).not.toBe(document.bounds);
  });

  it('falls back to all collected document points when bounds are invalid', () => {
    const document = mapDocument({
      bounds: { minX: 10, minY: 0, maxX: 0, maxY: 10 },
      lanes: [
        {
          id: 'lane',
          centralCurve: [
            { x: 0, y: 0 },
            { x: 2, y: 2 },
          ],
          leftBoundary: { curve: [{ x: -3, y: 1 }] },
          rightBoundary: { curve: { points: [{ x: 4, y: -2 }] } },
        },
      ],
      roads: [
        {
          id: 'road',
          sections: [
            {
              boundary: {
                curve: [
                  { x: 5, y: 5 },
                  { x: Number.NaN, y: 100 },
                ],
              },
            },
          ],
        },
      ],
      junctions: [{ id: 'junction', polygon: [{ x: -10, y: 6 }] }],
      crosswalks: [{ id: 'crosswalk', polygon: [{ x: 7, y: -8 }] }],
      signals: [
        {
          id: 'signal',
          boundary: { curve: [{ x: 8, y: 1 }] },
          stopLines: [{ segment: [{ x: -9, y: -10 }] }],
        },
      ],
      stopSigns: [{ id: 'stop-sign', stopLines: [{ segment: [{ x: 6, y: 9 }] }] }],
      overlaps: [{ id: 'overlap', regionOverlaps: [{ polygon: [{ x: 3, y: 12 }] }] }],
    });

    expect(getDocumentBounds(document)).toEqual({
      minX: -10,
      minY: -10,
      maxX: 8,
      maxY: 12,
    });
  });
});

describe('signal and stop sign locations', () => {
  it('prefers the first signal boundary point', () => {
    expect(
      getSignalLocation({
        id: 'signal',
        boundary: {
          curve: [
            { x: 1, y: 2 },
            { x: 3, y: 4 },
          ],
        },
        stopLines: [{ segment: [{ x: 10, y: 10 }] }],
      }),
    ).toEqual({ x: 1, y: 2 });
  });

  it('falls back to the centroid of the first signal stop line with points', () => {
    expect(
      getSignalLocation({
        id: 'signal',
        stopLines: [
          { segment: [] },
          {
            line: [
              { x: 0, y: 0 },
              { x: 2, y: 4 },
            ],
          },
        ],
      }),
    ).toEqual({ x: 1, y: 2 });
  });

  it('returns null when a signal has no boundary or stop line points', () => {
    expect(getSignalLocation({ id: 'signal' })).toBeNull();
    expect(getSignalLocation({ id: 'signal', stopLines: [{}] })).toBeNull();
  });

  it('returns the centroid of the first stop sign stop line with points', () => {
    expect(
      getStopSignLocation({
        id: 'stop-sign',
        stopLines: [
          { points: [] },
          {
            segment: [
              { x: 0, y: 0 },
              { x: 3, y: 0 },
              { x: 0, y: 6 },
            ],
          },
        ],
      }),
    ).toEqual({ x: 1, y: 2 });
  });

  it('returns null when a stop sign has no stop line points', () => {
    expect(getStopSignLocation({ id: 'stop-sign' })).toBeNull();
    expect(getStopSignLocation({ id: 'stop-sign', stopLines: [{}] })).toBeNull();
  });
});
