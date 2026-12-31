import { describe, it, expect } from 'vitest';
import { regenerateSignalGeometry } from '@/core/geometry/apolloCompile/signalTemplate';
import { haversineMeters } from '@/utils/geo';
import {
  addSignalStopLine,
  applySignalFormValuesToEntity,
  applySignalSubsignalTypeToEntity,
  removeSignalStopLine,
  signalFormValuesFromEntity,
} from '../InspectorForms/signalFormModel';
import type { SignalEntity } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';

function importedSignal(overrides: Partial<SignalEntity> = {}): SignalEntity {
  return {
    id: 'Signal_1',
    entityType: 'signal',
    type: 'MIX_3_HORIZONTAL',
    // Official Junction_V1.0-style 3D boundary (A_bottom, A_top, B_top, B_bottom).
    boundary: {
      points: [
        { x: 134.884, y: 1.897, z: 5 },
        { x: 134.884, y: 1.897, z: 5.45 },
        { x: 134.819, y: 4.096, z: 5.45 },
        { x: 134.819, y: 4.096, z: 5 },
      ],
    },
    subsignals: [
      { id: 'Subsignal_sub_1', type: 'ARROW_LEFT' },
      { id: 'Subsignal_sub_2', type: 'ARROW_FORWARD' },
      { id: 'Subsignal_sub_3', type: 'UNKNOWN_SUBSIGNAL' },
    ],
    stopLines: [
      {
        segments: [
          {
            lineSegment: {
              points: [
                { x: 162.89, y: 1.04 },
                { x: 162.76, y: 5.43 },
              ],
            },
            s: 0,
            startPosition: { x: 162.89, y: 1.04 },
            heading: 0,
            length: 0,
          },
        ],
      },
    ],
    overlapIds: ['Overlap_Lane_3Signal_2'],
    signInfo: [],
    ...overrides,
  };
}

describe('signalFormModel non-destructive edits', () => {
  it('keeps imported boundary and subsignals when the type changes', () => {
    const signal = importedSignal();
    const next = applySignalFormValuesToEntity(signal, {
      ...signalFormValuesFromEntity(signal),
      type: 'MIX_2_VERTICAL',
    });
    expect(next).not.toBeNull();
    expect(next!.type).toBe('MIX_2_VERTICAL');
    expect(next!.boundary).toEqual(signal.boundary);
    expect(next!.subsignals).toEqual(signal.subsignals);
    expect(next!.stopLines).toEqual(signal.stopLines);
    expect(next!.overlapIds).toEqual(['Overlap_Lane_3Signal_2']);
  });

  it('preserves multiple stop-line curves when the type changes', () => {
    const extra = {
      segments: [
        {
          lineSegment: {
            points: [
              { x: 1, y: 1 },
              { x: 1, y: 3 },
            ],
          },
          s: 0,
          startPosition: { x: 1, y: 1 },
          heading: 0,
          length: 0,
        },
      ],
    };
    const signal = importedSignal({ stopLines: [...importedSignal().stopLines, extra] });
    const next = applySignalFormValuesToEntity(signal, {
      ...signalFormValuesFromEntity(signal),
      type: 'SINGLE',
    });
    expect(next!.type).toBe('SINGLE');
    expect(next!.stopLines).toHaveLength(2);
    expect(next!.stopLines[1]).toEqual(extra);
    expect(next!.boundary).toEqual(signal.boundary);
  });

  it('synthesises boundary/subsignals only when they are missing', () => {
    const signal = importedSignal({ boundary: { points: [] }, subsignals: [] });
    const next = applySignalFormValuesToEntity(signal, {
      ...signalFormValuesFromEntity(signal),
      type: 'MIX_2_HORIZONTAL',
    });
    expect(next!.type).toBe('MIX_2_HORIZONTAL');
    expect(next!.boundary.points).toHaveLength(4);
    // z 5.00–5.45 horizontal box.
    expect(next!.boundary.points[0]!.z).toBeCloseTo(5.0, 6);
    expect(next!.boundary.points[1]!.z).toBeCloseTo(5.45, 6);
    expect(next!.subsignals).toHaveLength(2);
    expect(next!.subsignals[0]).toEqual({ id: 'Subsignal_sub_1', type: 'UNKNOWN_SUBSIGNAL' });
  });

  it('returns null when nothing changes', () => {
    const signal = importedSignal();
    expect(
      applySignalFormValuesToEntity(signal, {
        ...signalFormValuesFromEntity(signal),
        type: signal.type,
      }),
    ).toBeNull();
  });

  it('edits heeding sign info without touching boundary/subsignals', () => {
    const signal = importedSignal();
    const next = applySignalFormValuesToEntity(signal, {
      ...signalFormValuesFromEntity(signal),
      signInfo: ['NO_RIGHT_TURN_ON_RED'],
    });
    expect(next!.signInfo).toEqual([{ type: 'NO_RIGHT_TURN_ON_RED' }]);
    expect(next!.boundary).toEqual(signal.boundary);
    expect(next!.subsignals).toEqual(signal.subsignals);
  });

  it('changes one subsignal type and keeps locations omitted', () => {
    const signal = importedSignal();
    const next = applySignalSubsignalTypeToEntity(signal, 0, 'ARROW_U_TURN');
    expect(next!.subsignals[0]!.type).toBe('ARROW_U_TURN');
    expect(next!.subsignals.every((s) => s.location === undefined)).toBe(true);
    expect(next!.boundary).toEqual(signal.boundary);
  });
});

describe('signalFormModel stop-line curves', () => {
  const extraStopLine = {
    segments: [
      {
        lineSegment: {
          points: [
            { x: 1, y: 1 },
            { x: 1, y: 3 },
          ],
        },
        s: 0,
        startPosition: { x: 1, y: 1 },
        heading: 0,
        length: 0,
      },
    ],
  };

  function templateSignal(overrides: Partial<SignalEntity> = {}): SignalEntity {
    return regenerateSignalGeometry({
      id: 'Signal_t',
      entityType: 'signal',
      type: 'MIX_3_HORIZONTAL',
      boundary: { points: [] },
      subsignals: [],
      overlapIds: [],
      stopLines: [
        {
          segments: [
            {
              lineSegment: {
                points: [
                  { x: 0, y: 0 },
                  { x: 2, y: 0 },
                ],
              },
              s: 0,
              startPosition: { x: 0, y: 0 },
              heading: 0,
              length: 2,
            },
          ],
        },
      ],
      signInfo: [],
      ...overrides,
    });
  }

  function boundaryCenter(points: GeoPoint[]): { x: number; y: number } {
    return {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
      y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
    };
  }

  it('adds a straight 2-point stop line near the signal and preserves existing curves', () => {
    const base = importedSignal({
      stopLines: [...importedSignal().stopLines, extraStopLine],
    });
    base._source = {
      drawTool: 'drawBezier',
      anchors: [
        { point: { x: 162.89, y: 1.04 }, handleIn: null, handleOut: null },
        { point: { x: 162.76, y: 5.43 }, handleIn: null, handleOut: null },
      ],
    };
    const lastCurve = base.stopLines[1]!;

    const added = addSignalStopLine(base);

    expect(added.stopLines).toHaveLength(3);
    expect(added.stopLines[0]).toBe(base.stopLines[0]);
    expect(added.stopLines[1]).toBe(base.stopLines[1]);
    expect(added.boundary).toBe(base.boundary);
    expect(added.subsignals).toBe(base.subsignals);
    expect(added.overlapIds).toEqual(['Overlap_Lane_3Signal_2']);
    expect(added._source).toBeUndefined();

    const curve = added.stopLines[2]!;
    expect(curve.segments).toHaveLength(1);
    const segment = curve.segments[0]!;
    const points = segment.lineSegment.points;
    expect(points).toHaveLength(2);
    expect(segment.s).toBe(0);
    expect(segment.startPosition).toEqual(points[0]);
    expect(segment.length).toBeCloseTo(3.5, 2);
    const oldCenter = {
      x:
        (lastCurve.segments[0]!.lineSegment.points[0]!.x +
          lastCurve.segments[0]!.lineSegment.points[1]!.x) /
        2,
      y:
        (lastCurve.segments[0]!.lineSegment.points[0]!.y +
          lastCurve.segments[0]!.lineSegment.points[1]!.y) /
        2,
    };
    const newCenter = {
      x: (points[0]!.x + points[1]!.x) / 2,
      y: (points[0]!.y + points[1]!.y) / 2,
    };
    // Each added curve steps 3.5 m along the stop-line direction; this signal
    // already had 2 curves, so the new one sits 7 m from the last centre.
    const offsetM = haversineMeters(oldCenter, newCenter);
    expect(offsetM).toBeCloseTo(7, 1);
  });

  it('synthesises missing boundary/subsignals when adding a stop line', () => {
    const bare: SignalEntity = {
      ...templateSignal(),
      boundary: { points: [] },
      subsignals: [],
    };
    const added = addSignalStopLine(bare);
    expect(added.stopLines).toHaveLength(2);
    expect(added.boundary.points).toHaveLength(4);
    expect(added.subsignals).toHaveLength(3);
  });

  it('removes a stop-line curve by index and preserves the remaining curves', () => {
    const base = importedSignal({
      stopLines: [...importedSignal().stopLines, extraStopLine],
    });
    expect(removeSignalStopLine(base, -1)).toBeNull();
    expect(removeSignalStopLine(base, 2)).toBeNull();

    const removed = removeSignalStopLine(base, 0)!;

    expect(removed.stopLines).toHaveLength(1);
    expect(removed.stopLines[0]).toBe(extraStopLine);
    expect(removed.boundary).toBe(base.boundary);
    expect(removed.subsignals).toBe(base.subsignals);
  });

  it('regenerates a derived boundary from the new first curve after removing curve 0', () => {
    const base = templateSignal({
      stopLines: [
        {
          segments: [
            {
              lineSegment: {
                points: [
                  { x: 0, y: 0 },
                  { x: 2, y: 0 },
                ],
              },
              s: 0,
              startPosition: { x: 0, y: 0 },
              heading: 0,
              length: 2,
            },
          ],
        },
        {
          segments: [
            {
              lineSegment: {
                points: [
                  { x: 10, y: 0 },
                  { x: 12, y: 0 },
                ],
              },
              s: 0,
              startPosition: { x: 10, y: 0 },
              heading: 0,
              length: 2,
            },
          ],
        },
      ],
    });
    base._source = {
      drawTool: 'drawBezier',
      anchors: [
        { point: { x: 0, y: 0 }, handleIn: null, handleOut: null },
        { point: { x: 2, y: 0 }, handleIn: null, handleOut: null },
      ],
    };
    expect(boundaryCenter(base.boundary.points).x).toBeCloseTo(1, 6);

    const removed = removeSignalStopLine(base, 0)!;

    expect(removed._source).toBeUndefined();
    expect(boundaryCenter(removed.boundary.points).x).toBeCloseTo(11, 6);
    expect(removed.subsignals).toHaveLength(3);
  });

  it('moves a derived boundary and bulbs to the new layout when the type changes', () => {
    const sig = templateSignal();
    const next = applySignalFormValuesToEntity(sig, {
      ...signalFormValuesFromEntity(sig),
      type: 'MIX_2_VERTICAL',
    });

    expect(next).not.toBeNull();
    expect(next!.type).toBe('MIX_2_VERTICAL');
    expect(next!.boundary.points).toHaveLength(4);
    expect(next!.boundary.points[1]!.z! - next!.boundary.points[0]!.z!).toBeCloseTo(0.8, 6);
    expect(next!.subsignals).toHaveLength(2);
    expect(next!.stopLines).toBe(sig.stopLines);
  });

  it('preserves imported boundary and template-looking bulbs on type changes', () => {
    const sig = importedSignal({
      subsignals: [
        { id: 'Subsignal_sub_1', type: 'UNKNOWN_SUBSIGNAL' },
        { id: 'Subsignal_sub_2', type: 'UNKNOWN_SUBSIGNAL' },
        { id: 'Subsignal_sub_3', type: 'UNKNOWN_SUBSIGNAL' },
      ],
      stopLines: [...importedSignal().stopLines, extraStopLine],
    });
    const next = applySignalFormValuesToEntity(sig, {
      ...signalFormValuesFromEntity(sig),
      type: 'MIX_2_HORIZONTAL',
    });

    expect(next).not.toBeNull();
    expect(next!.type).toBe('MIX_2_HORIZONTAL');
    expect(next!.boundary).toBe(sig.boundary);
    expect(next!.subsignals).toBe(sig.subsignals);
    expect(next!.stopLines).toBe(sig.stopLines);
  });

  it('applies a type change and sign-info change in the same form update', () => {
    const sig = importedSignal();
    const next = applySignalFormValuesToEntity(sig, {
      ...signalFormValuesFromEntity(sig),
      type: 'SINGLE',
      signInfo: ['NO_RIGHT_TURN_ON_RED'],
    });
    expect(next!.type).toBe('SINGLE');
    expect(next!.signInfo).toEqual([{ type: 'NO_RIGHT_TURN_ON_RED' }]);
    expect(next!.boundary).toBe(sig.boundary);
  });
});
