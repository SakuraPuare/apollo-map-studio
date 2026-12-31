import { describe, it, expect } from 'vitest';
import {
  buildSignalTemplate,
  ensureSignalGeometry,
  regenerateSignalGeometry,
  signalGeometryDerivation,
  stopLineAnchorAndHeading,
  syncTemplateDerivedSignalGeometry,
} from '../apolloCompile/signalTemplate';
import { computeSignalHeading } from '../apolloCompile/signalHeading';
import { haversineMeters } from '@/utils/geo';
import type { SignalEntity } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';

const ANCHOR = { x: 116.4074, y: 39.9042 }; // Beijing, picked for non-equator latitude
const EARTH_R = 6_371_008.8;
const M_PER_DEG_LAT = (Math.PI / 180) * EARTH_R;

/** Vector in local meters (east, north) from a to b at these latitudes. */
function metricDelta(a: GeoPoint, b: GeoPoint): [number, number] {
  const cosLat = Math.cos(((a.y + b.y) / 2) * (Math.PI / 180));
  return [(b.x - a.x) * M_PER_DEG_LAT * cosLat, (b.y - a.y) * M_PER_DEG_LAT];
}

/** Metric angle (radians CCW from east) of the vector a → b. */
function metricAngle(a: GeoPoint, b: GeoPoint): number {
  const [dx, dy] = metricDelta(a, b);
  return Math.atan2(dy, dx);
}

/** Boundary width (along the stop line) and height from the official
 *  `[A_bottom, A_top, B_top, B_bottom]` point order. */
function boundaryDims(boundary: { points: GeoPoint[] }) {
  const [aBottom, aTop, bTop] = boundary.points;
  return {
    widthM: haversineMeters(aBottom!, bTop!),
    heightM: (aTop!.z ?? 0) - (aBottom!.z ?? 0),
    zBottom: aBottom!.z ?? 0,
    zTop: aTop!.z ?? 0,
  };
}

function stopLine(a: GeoPoint, b: GeoPoint) {
  return {
    segments: [
      {
        lineSegment: { points: [a, b] },
        s: 0,
        startPosition: a,
        heading: 0,
        length: 0,
      },
    ],
  };
}

describe('buildSignalTemplate', () => {
  it('MIX_3_HORIZONTAL: official 2.2m × 0.45m box, z 5.00–5.45, parallel to stop line', () => {
    const { boundary, subsignals } = buildSignalTemplate({
      type: 'MIX_3_HORIZONTAL',
      anchor: ANCHOR,
      heading: 0,
    });
    expect(boundary.points).toHaveLength(4);
    const dims = boundaryDims(boundary);
    expect(dims.widthM).toBeCloseTo(2.2, 2);
    expect(dims.heightM).toBeCloseTo(0.45, 6);
    expect(dims.zBottom).toBeCloseTo(5.0, 6);
    expect(dims.zTop).toBeCloseTo(5.45, 6);

    // Official point order & plane parallel to the stop line at heading 0:
    // the wide axis spans x (east), y stays constant.
    const [aBottom, aTop, bTop, bBottom] = boundary.points;
    expect(aBottom!.y).toBeCloseTo(ANCHOR.y, 9);
    expect(aTop!.y).toBeCloseTo(ANCHOR.y, 9);
    expect(bTop!.y).toBeCloseTo(ANCHOR.y, 9);
    expect(bBottom!.y).toBeCloseTo(ANCHOR.y, 9);
    expect(bTop!.x).toBeGreaterThan(aTop!.x);
    expect(aTop!.x).toBeCloseTo(ANCHOR.x - (bTop!.x - ANCHOR.x), 9);

    // Subsignals follow official convention: ids Subsignal_sub_N, UNKNOWN,
    // and NO location (proto2-optional, omitted by official maps).
    expect(subsignals.map((s) => s.id)).toEqual([
      'Subsignal_sub_1',
      'Subsignal_sub_2',
      'Subsignal_sub_3',
    ]);
    for (const s of subsignals) {
      expect(s.type).toBe('UNKNOWN_SUBSIGNAL');
      expect(s.location).toBeUndefined();
    }
  });

  it('keeps the box plane parallel to a non-axis-aligned stop line', () => {
    const heading = 0.7; // ~40° diagonally
    const { boundary } = buildSignalTemplate({
      type: 'MIX_3_HORIZONTAL',
      anchor: ANCHOR,
      heading,
    });
    const [aBottom, , bTop] = boundary.points;
    const [dx, dy] = metricDelta(aBottom!, bTop!);
    const angle = Math.atan2(dy, dx);
    expect(angle).toBeCloseTo(heading, 4);
    expect(haversineMeters(aBottom!, bTop!)).toBeCloseTo(2.2, 2);
  });

  it('MIX_3_VERTICAL: official 0.9m × 1.1m box, z 5.00–6.10', () => {
    const { boundary, subsignals } = buildSignalTemplate({
      type: 'MIX_3_VERTICAL',
      anchor: ANCHOR,
      heading: Math.PI / 2,
    });
    const dims = boundaryDims(boundary);
    expect(dims.widthM).toBeCloseTo(0.9, 2);
    expect(dims.heightM).toBeCloseTo(1.1, 6);
    expect(dims.zBottom).toBeCloseTo(5.0, 6);
    expect(dims.zTop).toBeCloseTo(6.1, 6);
    expect(subsignals).toHaveLength(3);
    expect(subsignals.every((s) => s.location === undefined)).toBe(true);
  });

  it('MIX_2_HORIZONTAL: 1.6m × 0.45m, z 5.00–5.45, 2 subsignals', () => {
    const { boundary, subsignals } = buildSignalTemplate({
      type: 'MIX_2_HORIZONTAL',
      anchor: ANCHOR,
      heading: 0,
    });
    const dims = boundaryDims(boundary);
    expect(dims.widthM).toBeCloseTo(1.6, 2);
    expect(dims.heightM).toBeCloseTo(0.45, 6);
    expect(dims.zBottom).toBeCloseTo(5.0, 6);
    expect(subsignals.map((s) => s.id)).toEqual(['Subsignal_sub_1', 'Subsignal_sub_2']);
  });

  it('MIX_2_VERTICAL: 0.9m × 0.8m, z 5.00–5.80, 2 subsignals', () => {
    const { boundary, subsignals } = buildSignalTemplate({
      type: 'MIX_2_VERTICAL',
      anchor: ANCHOR,
      heading: 0,
    });
    const dims = boundaryDims(boundary);
    expect(dims.widthM).toBeCloseTo(0.9, 2);
    expect(dims.heightM).toBeCloseTo(0.8, 6);
    expect(dims.zBottom).toBeCloseTo(5.0, 6);
    expect(dims.zTop).toBeCloseTo(5.8, 6);
    expect(subsignals).toHaveLength(2);
  });

  it('SINGLE: 1 subsignal, UNKNOWN default, no location', () => {
    const { boundary, subsignals } = buildSignalTemplate({
      type: 'SINGLE',
      anchor: ANCHOR,
      heading: 0,
    });
    expect(boundary.points).toHaveLength(4);
    expect(subsignals).toHaveLength(1);
    expect(subsignals[0]!.id).toBe('Subsignal_sub_1');
    expect(subsignals[0]!.type).toBe('UNKNOWN_SUBSIGNAL');
    expect(subsignals[0]!.location).toBeUndefined();
  });
});

describe('regenerateSignalGeometry', () => {
  function emptySignal(): SignalEntity {
    return {
      id: 'sig_t',
      entityType: 'signal',
      boundary: { points: [] },
      subsignals: [],
      type: 'MIX_3_HORIZONTAL',
      overlapIds: [],
      stopLines: [],
      signInfo: [],
    };
  }

  it('places the box at the stop-line midpoint, parallel to a diagonal stop line', () => {
    const sig: SignalEntity = {
      ...emptySignal(),
      stopLines: [
        stopLine({ x: 116.407, y: 39.904 }, { x: 116.4074 + 0.00002, y: 39.9042 + 0.0001 }),
      ],
    };
    const out = regenerateSignalGeometry(sig);
    expect(out.boundary.points).toHaveLength(4);
    expect(out.subsignals).toHaveLength(3);

    // Anchor = midpoint of the stop line.
    const [aBottom, , bTop] = out.boundary.points;
    const center = {
      x: (aBottom!.x + bTop!.x) / 2,
      y: (aBottom!.y + bTop!.y) / 2,
    };
    expect(center.x).toBeCloseTo(116.4072 + 0.00001, 7);
    expect(center.y).toBeCloseTo(39.9041 + 0.00005, 7);

    // Box wide axis is parallel to the stop line direction in metric space.
    const slA = sig.stopLines[0]!.segments[0]!.lineSegment.points[0]!;
    const slB = sig.stopLines[0]!.segments[0]!.lineSegment.points[1]!;
    const slAngle = metricAngle(slA, slB);
    const boxAngle = metricAngle(aBottom!, bTop!);
    expect(boxAngle).toBeCloseTo(slAngle, 4);

    // Official geometry metrics.
    const dims = boundaryDims(out.boundary);
    expect(dims.widthM).toBeCloseTo(2.2, 2);
    expect(dims.heightM).toBeCloseTo(0.45, 6);
    expect(dims.zBottom).toBeCloseTo(5.0, 6);
    expect(dims.zTop).toBeCloseTo(5.45, 6);
    for (const s of out.subsignals) expect(s.location).toBeUndefined();
  });

  it('preserves extra stop-line curves, signInfo, overlapIds and id', () => {
    const sig: SignalEntity = {
      ...emptySignal(),
      id: 'Signal_1',
      overlapIds: ['ov_1', 'ov_2'],
      signInfo: [{ type: 'NO_RIGHT_TURN_ON_RED' }],
      stopLines: [
        stopLine({ x: 116.407, y: 39.904 }, { x: 116.408, y: 39.904 }),
        stopLine({ x: 116.4, y: 39.91 }, { x: 116.41, y: 39.91 }),
        stopLine({ x: 116.42, y: 39.92 }, { x: 116.43, y: 39.92 }),
      ],
    };
    const out = regenerateSignalGeometry(sig);
    expect(out.id).toBe('Signal_1');
    expect(out.stopLines).toHaveLength(3);
    expect(out.stopLines[1]).toBe(sig.stopLines[1]);
    expect(out.stopLines[2]).toBe(sig.stopLines[2]);
    expect(out.overlapIds).toEqual(['ov_1', 'ov_2']);
    expect(out.signInfo).toEqual([{ type: 'NO_RIGHT_TURN_ON_RED' }]);
  });

  it('produces a boundary that computeSignalHeading can face across an east-west stop line', () => {
    const sig: SignalEntity = {
      ...emptySignal(),
      stopLines: [stopLine({ x: 116.407, y: 39.904 }, { x: 116.4078, y: 39.904 })],
    };
    const out = regenerateSignalGeometry(sig);
    const heading = computeSignalHeading(out);
    expect(heading).not.toBeNull();
    // Face must be perpendicular to the stop line (north or south here)
    // when the box is parallel to the stop line.
    expect(Math.abs(Math.cos(heading!))).toBeLessThan(1e-6);
    expect(Math.abs(Math.sin(heading!))).toBeCloseTo(1, 6);
  });

  it('returns the entity unchanged when no anchor is available', () => {
    const sig = emptySignal();
    const out = regenerateSignalGeometry(sig);
    expect(out).toBe(sig);
  });

  it('falls back to boundary centroid with heading 0 when stop lines are empty', () => {
    const sig: SignalEntity = {
      ...emptySignal(),
      boundary: {
        points: [
          { x: 116.407, y: 39.904 },
          { x: 116.4078, y: 39.904 },
          { x: 116.4078, y: 39.9044 },
          { x: 116.407, y: 39.9044 },
        ],
      },
    };
    const out = regenerateSignalGeometry(sig);
    expect(out.subsignals).toHaveLength(3);
    expect(out.boundary.points).toHaveLength(4);
    const [aBottom, , bTop] = out.boundary.points;
    // heading 0 → box wide axis along x (east-west)
    expect(aBottom!.y).toBeCloseTo(bTop!.y, 8);
    const dims = boundaryDims(out.boundary);
    expect(dims.widthM).toBeCloseTo(2.2, 2);
  });
});

describe('ensureSignalGeometry', () => {
  const importedBoundary = {
    points: [
      { x: 1, y: 2, z: 5 },
      { x: 1, y: 2, z: 5.45 },
      { x: 3, y: 2.1, z: 5.45 },
      { x: 3, y: 2.1, z: 5 },
    ],
  };
  const importedSubsignals = [
    { id: 'Subsignal_sub_1', type: 'ARROW_LEFT' as const },
    { id: 'Subsignal_sub_2', type: 'ARROW_FORWARD' as const },
    { id: 'Subsignal_sub_3', type: 'UNKNOWN_SUBSIGNAL' as const },
  ];

  it('leaves a fully-populated imported signal untouched (same reference)', () => {
    const sig: SignalEntity = {
      id: 'Signal_1',
      entityType: 'signal',
      type: 'MIX_3_VERTICAL',
      boundary: importedBoundary,
      subsignals: importedSubsignals,
      overlapIds: [],
      stopLines: [],
      signInfo: [],
    };
    expect(ensureSignalGeometry(sig)).toBe(sig);
  });

  it('fills only missing subsignals, keeping an imported boundary', () => {
    const sig: SignalEntity = {
      id: 'Signal_1',
      entityType: 'signal',
      type: 'MIX_3_VERTICAL',
      boundary: importedBoundary,
      subsignals: [],
      overlapIds: [],
      stopLines: [stopLine({ x: 116.407, y: 39.904 }, { x: 116.408, y: 39.904 })],
      signInfo: [],
    };
    const out = ensureSignalGeometry(sig);
    expect(out).not.toBe(sig);
    expect(out.boundary).toBe(importedBoundary);
    expect(out.subsignals).toHaveLength(3);
    expect(out.subsignals[0]!.id).toBe('Subsignal_sub_1');
    expect(out.subsignals[0]!.type).toBe('UNKNOWN_SUBSIGNAL');
  });

  it('fills only a missing boundary, keeping imported subsignals', () => {
    const sig: SignalEntity = {
      id: 'Signal_1',
      entityType: 'signal',
      type: 'MIX_3_HORIZONTAL',
      boundary: { points: [] },
      subsignals: importedSubsignals,
      overlapIds: [],
      stopLines: [stopLine({ x: 116.407, y: 39.904 }, { x: 116.408, y: 39.904 })],
      signInfo: [],
    };
    const out = ensureSignalGeometry(sig);
    expect(out.subsignals).toBe(importedSubsignals);
    expect(out.boundary.points).toHaveLength(4);
    expect(boundaryDims(out.boundary).widthM).toBeCloseTo(2.2, 2);
  });
});

describe('signalGeometryDerivation / syncTemplateDerivedSignalGeometry', () => {
  const customBoundary = {
    points: [
      { x: 116.41, y: 39.905, z: 5 },
      { x: 116.41, y: 39.905, z: 5.45 },
      { x: 116.4101, y: 39.905, z: 5.45 },
      { x: 116.4101, y: 39.905, z: 5 },
    ],
  };
  const templateBulbs = [
    { id: 'Subsignal_sub_1', type: 'UNKNOWN_SUBSIGNAL' as const },
    { id: 'Subsignal_sub_2', type: 'UNKNOWN_SUBSIGNAL' as const },
    { id: 'Subsignal_sub_3', type: 'UNKNOWN_SUBSIGNAL' as const },
  ];

  function skeleton(overrides: Partial<SignalEntity> = {}): SignalEntity {
    return {
      id: 'Signal_t',
      entityType: 'signal',
      type: 'MIX_3_HORIZONTAL',
      boundary: { points: [] },
      subsignals: [],
      overlapIds: [],
      stopLines: [stopLine({ x: 116.407, y: 39.904 }, { x: 116.408, y: 39.904 })],
      signInfo: [],
      ...overrides,
    };
  }

  it('classifies template-generated signal geometry as derived', () => {
    const sig = regenerateSignalGeometry(skeleton());
    expect(signalGeometryDerivation(sig)).toEqual({ boundary: true, subsignals: true });
  });

  it('classifies imported custom boundaries and their bulb layouts as authored', () => {
    const sig = skeleton({ boundary: customBoundary, subsignals: templateBulbs });
    expect(signalGeometryDerivation(sig)).toEqual({ boundary: false, subsignals: false });
  });

  it('treats missing geometry as derived even on an authored boundary', () => {
    const sig = skeleton({ boundary: customBoundary, subsignals: [] });
    expect(signalGeometryDerivation(sig)).toEqual({ boundary: false, subsignals: true });
  });

  it('moves a derived boundary when the first stop line moves', () => {
    const sig = regenerateSignalGeometry(skeleton());
    const movedStop = stopLine({ x: 116.41, y: 39.91 }, { x: 116.411, y: 39.91 });
    const next = syncTemplateDerivedSignalGeometry(sig, {
      ...sig,
      stopLines: [movedStop, ...sig.stopLines],
    });
    const [aBottom, , bTop] = next.boundary.points;
    const center = { x: (aBottom!.x + bTop!.x) / 2, y: (aBottom!.y + bTop!.y) / 2 };
    expect(center.x).toBeCloseTo(116.4105, 7);
    expect(center.y).toBeCloseTo(39.91, 7);
    expect(next.stopLines).toHaveLength(2);
    expect(next.stopLines[1]).toBe(sig.stopLines[0]);
    expect(next.subsignals).toHaveLength(3);
  });

  it('updates a derived boundary and bulbs for a layout type change', () => {
    const sig = regenerateSignalGeometry(skeleton());
    const next = syncTemplateDerivedSignalGeometry(sig, { ...sig, type: 'MIX_2_VERTICAL' });
    expect(next.type).toBe('MIX_2_VERTICAL');
    const dims = boundaryDims(next.boundary);
    expect(dims.widthM).toBeCloseTo(0.9, 2);
    expect(dims.heightM).toBeCloseTo(0.8, 6);
    expect(next.subsignals).toHaveLength(2);
    expect(next.stopLines).toBe(sig.stopLines);
  });

  it('never overwrites an imported boundary or its bulbs', () => {
    const sig = skeleton({
      boundary: customBoundary,
      subsignals: templateBulbs,
      overlapIds: ['Overlap_Lane_1Signal_1'],
    });
    const stopLines = [stopLine({ x: 116.42, y: 39.92 }, { x: 116.421, y: 39.92 })];
    const moved = syncTemplateDerivedSignalGeometry(sig, { ...sig, stopLines });
    expect(moved.boundary).toBe(customBoundary);
    expect(moved.subsignals).toBe(templateBulbs);
    expect(moved.stopLines).toBe(stopLines);
    expect(moved.overlapIds).toEqual(['Overlap_Lane_1Signal_1']);

    const retyped = syncTemplateDerivedSignalGeometry(sig, { ...sig, type: 'MIX_2_HORIZONTAL' });
    expect(retyped.boundary).toBe(customBoundary);
    expect(retyped.subsignals).toBe(templateBulbs);
    expect(retyped.type).toBe('MIX_2_HORIZONTAL');
  });

  it('fills missing subsignals on an authored boundary without touching the boundary', () => {
    const sig = skeleton({ boundary: customBoundary, subsignals: [] });
    const next = syncTemplateDerivedSignalGeometry(sig, { ...sig, stopLines: sig.stopLines });
    expect(next.boundary).toBe(customBoundary);
    expect(next.subsignals).toHaveLength(3);
    expect(next.subsignals.every((s) => s.type === 'UNKNOWN_SUBSIGNAL')).toBe(true);
  });

  it('derives stop-line anchor and metric heading', () => {
    expect(stopLineAnchorAndHeading([{ x: 1, y: 2 }])).toBeNull();
    const horizontal = stopLineAnchorAndHeading([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
    ]);
    expect(horizontal?.anchor).toEqual({ x: 1, y: 0 });
    expect(horizontal?.heading).toBeCloseTo(0, 9);
    const diagonal = stopLineAnchorAndHeading([
      { x: 116.407, y: 39.904 },
      { x: 116.408, y: 39.905 },
    ]);
    const expectedHeading = Math.atan2(0.001, 0.001 * Math.cos((39.9045 * Math.PI) / 180));
    expect(diagonal?.heading).toBeCloseTo(expectedHeading, 9);
  });
});
