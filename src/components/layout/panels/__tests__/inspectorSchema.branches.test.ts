import { isValidElement } from 'react';
import { describe, expect, it } from 'vitest';
import type { BoundaryLineType, LaneEntity, LaneBoundary } from '@/types/apollo';
import type { TranslationKey } from '@/i18n';
import {
  LaneInspectorSchema,
  applyFormValuesToEntity,
  diffFormAgainstEntity,
  formValuesFromEntity,
  shouldPersistForm,
} from '../inspectorSchema';

function boundary(
  entries: Array<{ s: number; types: BoundaryLineType[] }>,
  virtual?: boolean,
): LaneBoundary {
  return {
    curve: { segments: [] },
    length: 10,
    boundaryType: entries,
    ...(virtual === undefined ? {} : { virtual }),
  };
}

function makeLane(overrides: Partial<LaneEntity> = {}): LaneEntity {
  return {
    id: 'lane_1',
    entityType: 'lane',
    centralCurve: { segments: [] },
    leftBoundary: boundary([{ s: 0, types: ['DOTTED_WHITE'] }], false),
    rightBoundary: boundary([{ s: 0, types: ['SOLID_WHITE'] }], true),
    length: 10,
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
    junctionId: null,
    overlapIds: [],
    leftSamples: [
      { s: 0, width: 1.75 },
      { s: 10, width: 1.75 },
    ],
    rightSamples: [
      { s: 0, width: 1.75 },
      { s: 10, width: 1.75 },
    ],
    leftRoadSamples: [],
    rightRoadSamples: [],
    ...overrides,
  };
}

describe('LaneInspectorSchema uncovered branches', () => {
  it('reads default speed, widths, and unknown boundary variants', () => {
    const emptyValues = formValuesFromEntity(
      LaneInspectorSchema,
      makeLane({
        speedLimit: undefined,
        leftSamples: [],
        rightSamples: [],
        leftBoundary: boundary([{ s: 0, types: [] }]),
        rightBoundary: boundary([{ s: 0, types: [] }]),
      }),
    );

    expect(emptyValues).toMatchObject({
      speedLimit: 0,
      speedLimitKmh: 0,
      leftWidth: 1.75,
      rightWidth: 1.75,
      leftBoundaryType: 'UNKNOWN',
      rightBoundaryType: 'UNKNOWN',
    });

    const multiBoundaryValues = formValuesFromEntity(
      LaneInspectorSchema,
      makeLane({
        leftBoundary: boundary([
          { s: 0, types: ['DOTTED_WHITE'] },
          { s: 5, types: ['SOLID_WHITE'] },
        ]),
        rightBoundary: boundary([
          { s: 0, types: ['DOTTED_YELLOW'] },
          { s: 5, types: ['SOLID_YELLOW'] },
        ]),
      }),
    );

    // Multi-entry boundaries now expose the primary (first) entry's type
    // instead of collapsing to UNKNOWN, and expose the full list as JSON.
    expect(multiBoundaryValues.leftBoundaryType).toBe('DOTTED_WHITE');
    expect(multiBoundaryValues.rightBoundaryType).toBe('DOTTED_YELLOW');
    expect(multiBoundaryValues.leftBoundaryEntries).toBe(
      JSON.stringify([
        { s: 0, types: ['DOTTED_WHITE'] },
        { s: 5, types: ['SOLID_WHITE'] },
      ]),
    );
  });

  it('writes enum, speed, width, and boundary fields through adapter branches', () => {
    const next = applyFormValuesToEntity(
      LaneInspectorSchema,
      makeLane({
        leftSamples: [],
        rightSamples: [],
        length: 12,
      }),
      {
        type: 'PARKING',
        turn: 'LEFT_TURN',
        direction: 'BACKWARD',
        speedLimit: undefined,
        speedLimitKmh: undefined,
        leftWidth: 2.2,
        rightWidth: 2.4,
        leftBoundaryType: 'DOUBLE_YELLOW',
        rightBoundaryType: 'CURB',
      },
    );

    expect(next).toMatchObject({
      type: 'PARKING',
      turn: 'LEFT_TURN',
      direction: 'BACKWARD',
      speedLimit: 0,
      leftSamples: [
        { s: 0, width: 2.2 },
        { s: 12, width: 2.2 },
      ],
      rightSamples: [
        { s: 0, width: 2.4 },
        { s: 12, width: 2.4 },
      ],
    });
    expect(next.leftBoundary.boundaryType).toEqual([{ s: 0, types: ['DOUBLE_YELLOW'] }]);
    expect(next.rightBoundary.boundaryType).toEqual([{ s: 0, types: ['CURB'] }]);
    expect(next._userOverrides).toEqual(
      expect.arrayContaining([
        'type',
        'turn',
        'direction',
        'speedLimit',
        'leftWidth',
        'rightWidth',
        'leftBoundaryType',
        'rightBoundaryType',
      ]),
    );
  });

  it('skips absent form keys and avoids override tagging after default no-op writes', () => {
    const lane = makeLane({ length: undefined });

    expect(applyFormValuesToEntity(LaneInspectorSchema, lane, {})).toBe(lane);
    expect(applyFormValuesToEntity(LaneInspectorSchema, lane, { type: 'CITY_DRIVING' })).toBe(lane);
    expect(
      shouldPersistForm(LaneInspectorSchema, formValuesFromEntity(LaneInspectorSchema, lane), lane),
    ).toBe(false);

    const diffs = diffFormAgainstEntity(LaneInspectorSchema, { type: 'PARKING' }, lane);
    expect(diffs).toContainEqual(['type', 'CITY_DRIVING']);
    expect(diffs).toContainEqual(['turn', 'NO_TURN']);
    expect(diffs).toHaveLength(LaneInspectorSchema.fields.length);

    const defaulted = applyFormValuesToEntity(LaneInspectorSchema, lane, {
      leftWidth: undefined,
      rightWidth: undefined,
    });
    expect(defaulted.leftSamples).toEqual(lane.leftSamples);
    expect(defaulted.rightSamples).toEqual(lane.rightSamples);
    expect(defaulted._userOverrides).toBeUndefined();
  });

  it('seeds empty width samples safely and detects changed partial form values', () => {
    const lane = makeLane({
      leftSamples: [],
      rightSamples: [],
      length: undefined,
    });

    const seededWithoutLength = applyFormValuesToEntity(LaneInspectorSchema, lane, {
      leftWidth: 2.25,
      rightWidth: 2.5,
    });
    expect(seededWithoutLength.leftSamples).toEqual([
      { s: 0, width: 2.25 },
      { s: 0, width: 2.25 },
    ]);
    expect(seededWithoutLength.rightSamples).toEqual([
      { s: 0, width: 2.5 },
      { s: 0, width: 2.5 },
    ]);

    const seededNegativeLength = applyFormValuesToEntity(
      LaneInspectorSchema,
      makeLane({ leftSamples: [], length: -5 }),
      { leftWidth: 2.75 },
    );
    expect(seededNegativeLength.leftSamples).toEqual([
      { s: 0, width: 2.75 },
      { s: 0, width: 2.75 },
    ]);

    const resampled = applyFormValuesToEntity(
      LaneInspectorSchema,
      makeLane({
        leftSamples: [
          { s: 1, width: 1.5 },
          { s: 4, width: 1.5 },
        ],
      }),
      { leftWidth: 3 },
    );
    expect(resampled.leftSamples).toEqual([
      { s: 1, width: 3 },
      { s: 4, width: 3 },
    ]);

    expect(
      shouldPersistForm(
        LaneInspectorSchema,
        { ...formValuesFromEntity(LaneInspectorSchema, makeLane()), type: 'PARKING' },
        makeLane(),
      ),
    ).toBe(true);
  });

  it('computes every read-only row across topology and boundary display branches', () => {
    const rows = new Map(LaneInspectorSchema.readonly.map((row) => [row.labelKey, row]));
    const lane = makeLane({
      id: 'lane_topology',
      length: 12.345,
      leftBoundary: boundary([{ s: 0, types: ['DOTTED_WHITE'] }], true),
      rightBoundary: boundary([{ s: 0, types: ['SOLID_WHITE'] }], false),
      junctionId: 'junction_1',
      predecessorIds: ['pred_1'],
      successorIds: ['succ_1'],
      leftNeighborForwardIds: ['left_fwd_1'],
      rightNeighborForwardIds: ['right_fwd_1'],
      leftNeighborReverseIds: ['left_rev_1'],
      rightNeighborReverseIds: ['right_rev_1'],
      selfReverseLaneIds: ['self_rev_1'],
      overlapIds: ['overlap_1'],
    });

    const idRow = rows.get('common.id')?.compute(lane);
    expect(isValidElement<{ entityId: string }>(idRow)).toBe(true);
    if (isValidElement<{ entityId: string }>(idRow)) {
      expect(idRow.props.entityId).toBe('lane_topology');
    }
    expect(rows.get('inspector.lane.length')?.compute(lane)).toBe('12.35 m');
    expect(rows.get('inspector.lane.length')?.compute(makeLane({ length: undefined }))).toBe(
      '0.00 m',
    );
    expect(rows.has('inspector.lane.leftVirtual')).toBe(false);
    expect(rows.has('inspector.lane.rightVirtual')).toBe(false);

    expect(isValidElement(rows.get('common.overlaps')?.compute(lane))).toBe(true);

    // Topology refs are editable fields AND keep their clickable chip rows.
    const junctionRow = rows.get('common.junction')?.compute(lane);
    expect(isValidElement<{ id: string | null }>(junctionRow)).toBe(true);
    if (isValidElement<{ id: string | null }>(junctionRow)) {
      expect(junctionRow.props.id).toBe('junction_1');
    }

    const listExpectations: Array<[string, string[]]> = [
      ['inspector.lane.predecessors', ['pred_1']],
      ['inspector.lane.successors', ['succ_1']],
      ['inspector.lane.leftNeighborsForward', ['left_fwd_1']],
      ['inspector.lane.rightNeighborsForward', ['right_fwd_1']],
      ['inspector.lane.leftNeighborsReverse', ['left_rev_1']],
      ['inspector.lane.rightNeighborsReverse', ['right_rev_1']],
      ['inspector.lane.selfReverse', ['self_rev_1']],
    ];
    for (const [labelKey, ids] of listExpectations) {
      const row = rows.get(labelKey as TranslationKey)?.compute(lane);
      expect(isValidElement<{ ids: string[] }>(row), labelKey).toBe(true);
      if (isValidElement<{ ids: string[] }>(row)) {
        expect(row.props.ids, labelKey).toEqual(ids);
      }
      // The same label is backed by an editable text field above the chips.
      expect(
        LaneInspectorSchema.fields.some(
          (field) => field.labelKey === labelKey && field.kind === 'text',
        ),
        labelKey,
      ).toBe(true);
    }
  });
});

describe('LaneInspectorSchema — lossless lane editing', () => {
  it('scales the per-point width profile instead of flattening it', () => {
    const lane = makeLane({
      leftSamples: [
        { s: 0, width: 1.5 },
        { s: 4, width: 2.25 },
        { s: 10, width: 3 },
      ],
    });

    const next = applyFormValuesToEntity(LaneInspectorSchema, lane, { leftWidth: 3 });

    expect(next.leftSamples.map((sample) => sample.s)).toEqual([0, 4, 10]);
    expect(next.leftSamples.map((sample) => sample.width)).toEqual([3, 4.5, 6]);
    expect(next.rightSamples).toEqual(lane.rightSamples);
  });

  it('keeps multi-entry boundary types when editing the primary type', () => {
    const lane = makeLane({
      leftBoundary: boundary([
        { s: 0, types: ['DOTTED_WHITE'] },
        { s: 5, types: ['SOLID_WHITE'] },
      ]),
      rightBoundary: boundary([
        { s: 0, types: ['DOTTED_YELLOW'] },
        { s: 5, types: ['CURB'] },
      ]),
    });

    const next = applyFormValuesToEntity(LaneInspectorSchema, lane, {
      leftBoundaryType: 'SOLID_YELLOW',
      rightBoundaryType: 'SOLID_WHITE',
    });

    expect(next.leftBoundary.boundaryType).toEqual([
      { s: 0, types: ['SOLID_YELLOW'] },
      { s: 5, types: ['SOLID_WHITE'] },
    ]);
    expect(next.rightBoundary.boundaryType).toEqual([
      { s: 0, types: ['SOLID_WHITE'] },
      { s: 5, types: ['CURB'] },
    ]);
  });

  it('edits the full per-s boundary entry list through the JSON field', () => {
    const lane = makeLane();
    const entries = [
      { s: 0, types: ['SOLID_WHITE'] as const },
      { s: 7.5, types: ['DOTTED_WHITE'] as const },
    ];
    const next = applyFormValuesToEntity(LaneInspectorSchema, lane, {
      leftBoundaryEntries: JSON.stringify(entries),
    });
    expect(next.leftBoundary.boundaryType).toEqual(entries);
    expect(next.rightBoundary.boundaryType).toEqual(lane.rightBoundary.boundaryType);

    // Invalid JSON / unknown type is a safe no-op.
    expect(
      applyFormValuesToEntity(LaneInspectorSchema, lane, { leftBoundaryEntries: '[{' }).leftBoundary
        .boundaryType,
    ).toEqual(lane.leftBoundary.boundaryType);
    expect(
      applyFormValuesToEntity(LaneInspectorSchema, lane, {
        leftBoundaryEntries: JSON.stringify([{ s: 0, types: ['NOT_A_TYPE'] }]),
      }).leftBoundary.boundaryType,
    ).toEqual(lane.leftBoundary.boundaryType);

    // Omitted `s` stays omitted.
    const noS = applyFormValuesToEntity(LaneInspectorSchema, lane, {
      rightBoundaryEntries: JSON.stringify([{ types: ['CURB'] }]),
    });
    expect(noS.rightBoundary.boundaryType).toEqual([{ types: ['CURB'] }]);
  });

  it('edits boundary virtual flags and exposes them as editable fields', () => {
    const lane = makeLane();
    const next = applyFormValuesToEntity(LaneInspectorSchema, lane, {
      leftVirtual: 'YES',
      rightVirtual: 'NO',
    });
    expect(next.leftBoundary.virtual).toBe(true);
    expect(next.rightBoundary.virtual).toBe(false);
    expect(formValuesFromEntity(LaneInspectorSchema, next)).toMatchObject({
      leftVirtual: 'YES',
      rightVirtual: 'NO',
    });
    expect(formValuesFromEntity(LaneInspectorSchema, makeLane())).toMatchObject({
      leftVirtual: 'NO',
      rightVirtual: 'YES',
    });
  });

  it('keeps turn editable and marks it as a user override', () => {
    const lane = makeLane();
    const next = applyFormValuesToEntity(LaneInspectorSchema, lane, { turn: 'RIGHT_TURN' });
    expect(next.turn).toBe('RIGHT_TURN');
    expect(next._userOverrides).toContain('turn');
  });

  it('exposes lane topology refs as editable fields that persist and pin overrides', () => {
    const lane = makeLane({
      predecessorIds: ['lane_a'],
      successorIds: ['lane_b', 'lane_c'],
      leftNeighborForwardIds: ['lane_lf'],
      rightNeighborForwardIds: ['lane_rf'],
      leftNeighborReverseIds: ['lane_lr'],
      rightNeighborReverseIds: ['lane_rr'],
      selfReverseLaneIds: ['lane_rev'],
      junctionId: 'junction_1',
    });

    expect(formValuesFromEntity(LaneInspectorSchema, lane)).toMatchObject({
      predecessorIds: 'lane_a',
      successorIds: 'lane_b, lane_c',
      leftNeighborForwardIds: 'lane_lf',
      rightNeighborForwardIds: 'lane_rf',
      leftNeighborReverseIds: 'lane_lr',
      rightNeighborReverseIds: 'lane_rr',
      selfReverseLaneIds: 'lane_rev',
      junctionId: 'junction_1',
    });

    const next = applyFormValuesToEntity(LaneInspectorSchema, lane, {
      predecessorIds: 'lane_x, lane_y, lane_x',
      successorIds: '',
      leftNeighborForwardIds: 'lane_lf2',
      rightNeighborForwardIds: ' lane_rf2 ',
      leftNeighborReverseIds: 'lane_lr2',
      rightNeighborReverseIds: '',
      selfReverseLaneIds: 'lane_rev2',
      junctionId: 'junction_2',
    });

    expect(next).toMatchObject({
      predecessorIds: ['lane_x', 'lane_y'],
      successorIds: [],
      leftNeighborForwardIds: ['lane_lf2'],
      rightNeighborForwardIds: ['lane_rf2'],
      leftNeighborReverseIds: ['lane_lr2'],
      rightNeighborReverseIds: [],
      selfReverseLaneIds: ['lane_rev2'],
      junctionId: 'junction_2',
    });
    expect(next._userOverrides).toEqual(
      expect.arrayContaining([
        'predecessorIds',
        'successorIds',
        'leftNeighborForwardIds',
        'rightNeighborForwardIds',
        'leftNeighborReverseIds',
        'rightNeighborReverseIds',
        'selfReverseLaneIds',
        'junctionId',
      ]),
    );

    // Clearing the junction text writes null and still pins the authored value.
    const cleared = applyFormValuesToEntity(LaneInspectorSchema, next, { junctionId: '   ' });
    expect(cleared.junctionId).toBeNull();
    expect(cleared._userOverrides).toContain('junctionId');

    // Re-seeding from the entity is a no-op (no spurious override churn).
    const noop = applyFormValuesToEntity(
      LaneInspectorSchema,
      lane,
      formValuesFromEntity(LaneInspectorSchema, lane),
    );
    expect(noop).toBe(lane);
  });

  it('treats semantically equal id-list text as in sync (trailing separator stays editable)', () => {
    const lane = makeLane({ predecessorIds: ['lane_a', 'lane_b'] });
    const values = formValuesFromEntity(LaneInspectorSchema, lane);

    expect(
      diffFormAgainstEntity(
        LaneInspectorSchema,
        { ...values, predecessorIds: 'lane_a, lane_b,' },
        lane,
      ),
    ).toEqual([]);
    expect(
      diffFormAgainstEntity(
        LaneInspectorSchema,
        { ...values, predecessorIds: 'lane_b,lane_a' },
        lane,
      ),
    ).toContainEqual(['predecessorIds', 'lane_a, lane_b']);
    expect(
      diffFormAgainstEntity(
        LaneInspectorSchema,
        { ...values, predecessorIds: 'lane_a, lane_c' },
        lane,
      ),
    ).toContainEqual(['predecessorIds', 'lane_a, lane_b']);
  });
});
