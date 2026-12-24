import { describe, expect, it } from 'vitest';
import {
  detectLaneLanePair,
  detectLaneLanePairHits,
  detectNonLanePair,
  detectPair,
  emitLaneLaneObjects,
  emitNonLaneObjects,
  findNonLanePairRule,
  findPairRule,
} from '../pairTable';
import {
  curve,
  makeBarrierGate,
  makeCrosswalk,
  makeJunction,
  makeLane,
  makePolygonEntity,
  makeSignal,
  makeSpeedBump,
  makeStopSign,
  makeYieldSign,
  pt,
} from './testHelpers';

const square = (minX: number, minY: number, maxX: number, maxY: number) => [
  pt(minX, minY),
  pt(maxX, minY),
  pt(maxX, maxY),
  pt(minX, maxY),
];

describe('pairTable rules', () => {
  it('finds configured secondary rules and rejects unsupported types', () => {
    expect(findPairRule('junction')?.geometry).toBe('polygon');
    expect(findPairRule('crosswalk')).toMatchObject({ geometry: 'polygon', computeRegion: true });
    expect(findPairRule('signal')?.geometry).toBe('stopLines');
    expect(findPairRule('stopSign')?.geometry).toBe('stopLines');
    expect(findPairRule('yieldSign')?.geometry).toBe('stopLines');
    expect(findPairRule('barrierGate')?.geometry).toBe('stopLines');
    expect(findPairRule('speedBump')?.geometry).toBe('polylines');
    expect(findPairRule('road')).toBeNull();
    expect(findPairRule('lane')).toBeNull();
  });

  it('emits lane and secondary overlap objects with explicit and derived lane intervals', () => {
    const lane = makeLane('L', [pt(0, 0), pt(1, 0)]);
    const crosswalk = makeCrosswalk('CW', square(0.2, -0.1, 0.3, 0.1));
    const crosswalkRule = findPairRule('crosswalk');
    expect(crosswalkRule).not.toBeNull();

    const objects = crosswalkRule!.emitObjects(
      lane,
      crosswalk,
      { intersects: true, laneInterval: { startS: 2, endS: 5 } },
      { regionId: 'region_1' },
    );

    expect(objects).toEqual([
      {
        objectType: 'lane',
        objectId: 'L',
        laneOverlapInfo: { startS: 2, endS: 5, regionOverlapId: 'region_1' },
      },
      { objectType: 'crosswalk', objectId: 'CW', regionOverlapId: 'region_1' },
    ]);

    const junctionRule = findPairRule('junction');
    expect(junctionRule).not.toBeNull();
    const defaultObjects = junctionRule!.emitObjects(
      lane,
      makeJunction('J', square(0.2, -0.1, 0.3, 0.1)),
      { intersects: true },
    );
    expect(defaultObjects[0]?.objectType).toBe('lane');
    if (defaultObjects[0]?.objectType === 'lane') {
      expect(defaultObjects[0].laneOverlapInfo.startS).toBe(0);
      expect(defaultObjects[0].laneOverlapInfo.endS).toBeGreaterThan(0);
    }
    expect(defaultObjects[1]).toEqual({ objectType: 'junction', objectId: 'J' });
  });

  it('emits every configured secondary object type', () => {
    const lane = makeLane('L', [pt(0, 0), pt(1, 0)]);
    const cases = [
      ['clearArea', makePolygonEntity('clearArea', 'clear_1', square(0, 0, 1, 1))],
      ['parkingSpace', makePolygonEntity('parkingSpace', 'parking_1', square(0, 0, 1, 1))],
      ['pncJunction', makePolygonEntity('pncJunction', 'pnc_1', square(0, 0, 1, 1))],
      ['area', makePolygonEntity('area', 'area_1', square(0, 0, 1, 1))],
      ['signal', makeSignal('signal_1')],
      ['stopSign', makeStopSign('stop_1', [])],
      ['yieldSign', makeYieldSign('yield_1', [])],
      ['barrierGate', makeBarrierGate('gate_1', square(0, 0, 1, 1))],
      ['speedBump', makeSpeedBump('bump_1', [])],
    ] as const;

    for (const [secondaryType, entity] of cases) {
      const rule = findPairRule(secondaryType);
      expect(rule, secondaryType).not.toBeNull();
      const objects = rule!.emitObjects(lane, entity, { intersects: true });
      expect(objects[0]).toMatchObject({ objectType: 'lane', objectId: lane.id });
      expect(objects[1]).toMatchObject({ objectId: entity.id });
      expect(objects[1]!.objectType).toBe(rule!.secondaryType);
    }
  });
});

describe('detectPair', () => {
  it('rejects degenerate lanes and degenerate secondary polygons', () => {
    const junctionRule = findPairRule('junction');
    expect(junctionRule).not.toBeNull();

    expect(
      detectPair(makeLane('L', [pt(0, 0)]), makeJunction('J', square(0, 0, 1, 1)), junctionRule!)
        .intersects,
    ).toBe(false);
    expect(
      detectPair(
        makeLane('L', [pt(-1, 0), pt(2, 0)]),
        makeJunction('J', [pt(0, 0), pt(1, 0)]),
        junctionRule!,
      ).intersects,
    ).toBe(false);
  });

  it('detects polygon crossings and lane intervals', () => {
    const lane = makeLane('L', [pt(-1, 0), pt(2, 0)]);
    const junction = makeJunction('J', square(0, -0.5, 1, 0.5));
    const rule = findPairRule('junction');
    expect(rule).not.toBeNull();

    const hit = detectPair(lane, junction, rule!);

    expect(hit.intersects).toBe(true);
    expect(hit.laneInterval?.startS).toBeGreaterThan(0);
    expect(hit.laneInterval?.endS).toBeGreaterThan(hit.laneInterval!.startS);
    expect(hit.regionPolygon).toBeUndefined();
  });

  it('computes a region polygon for crosswalk rules when the lane corridor overlaps', () => {
    const lane = makeLane('L', [pt(116, 39.9), pt(116.001, 39.9)]);
    const crosswalk = makeCrosswalk('CW', square(116.0002, 39.89998, 116.0004, 39.90002));
    const rule = findPairRule('crosswalk');
    expect(rule).not.toBeNull();

    const hit = detectPair(lane, crosswalk, rule!);

    expect(hit.intersects).toBe(true);
    expect(hit.regionPolygon?.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps crosswalk hits when region polygon derivation is degenerate', () => {
    const lane = makeLane('L', [pt(116, 39.9), pt(116.001, 39.9)], {
      leftSamples: [{ s: 0, width: 0 }],
      rightSamples: [{ s: 0, width: 0 }],
    });
    const crosswalk = makeCrosswalk('CW', square(116.0002, 39.89998, 116.0004, 39.90002));
    const rule = findPairRule('crosswalk');
    expect(rule).not.toBeNull();

    const hit = detectPair(lane, crosswalk, rule!);

    expect(hit.intersects).toBe(true);
    expect(hit.regionPolygon).toBeUndefined();
  });

  it('detects stop-line and polyline crossings while ignoring non-crossing groups', () => {
    const lane = makeLane('L', [pt(0, 0), pt(1, 0)]);
    const signal = makeSignal('S', {
      stopLines: [
        curve([pt(0.25, -1), pt(0.25, 1)]),
        curve([pt(0.75, -1), pt(0.75, 1)]),
        curve([pt(2, 2), pt(3, 2)]),
      ],
    });
    const signalRule = findPairRule('signal');
    expect(signalRule).not.toBeNull();

    const signalHit = detectPair(lane, signal, signalRule!);
    expect(signalHit.intersects).toBe(true);
    expect(signalHit.laneInterval?.startS).toBeGreaterThan(0);
    expect(signalHit.laneInterval?.endS).toBeGreaterThan(signalHit.laneInterval!.startS);

    const speedBump = makeSpeedBump('SB', [curve([pt(0.5, -1), pt(0.5, 1)])]);
    const speedBumpRule = findPairRule('speedBump');
    expect(speedBumpRule).not.toBeNull();
    expect(detectPair(lane, speedBump, speedBumpRule!).intersects).toBe(true);

    const farSignal = makeSignal('S_far', { stopLines: [curve([pt(2, 2), pt(3, 2)])] });
    expect(detectPair(lane, farSignal, signalRule!).intersects).toBe(false);
  });

  it('detects a stop line placed at the lane end (lane×signal)', () => {
    const lane = makeLane('L', [pt(116, 39.9), pt(116.0005, 39.9)]);
    const atEnd = makeSignal('S_end', {
      stopLines: [curve([pt(116.0005, 39.89998), pt(116.0005, 39.90002)])],
    });
    const rule = findPairRule('signal');
    expect(rule).not.toBeNull();
    const hit = detectPair(lane, atEnd, rule!);
    expect(hit.intersects).toBe(true);
    expect(hit.laneInterval!.endS).toBeGreaterThan(0);
    expect(hit.laneInterval!.endS).toBeGreaterThanOrEqual(hit.laneInterval!.startS);
  });

  it('detects parking inside a variable-width lane corridor even when the centerline misses it', () => {
    const DEG_PER_M = 1 / 111_319.5;
    const lane = makeLane('L', [pt(116, 39.9), pt(116.0005, 39.9)], {
      leftSamples: [
        { s: 0, width: 1 },
        { s: 43, width: 6 },
      ],
      rightSamples: [
        { s: 0, width: 1 },
        { s: 43, width: 6 },
      ],
    });
    // ~2.5–3.5 m north of the centerline near the far end; only the widened
    // corridor (not the first-sample 1 m width, and not the centerline) reaches it.
    const parking = makePolygonEntity('parkingSpace', 'P', [
      pt(116.00035, 39.9 + 2.5 * DEG_PER_M),
      pt(116.00045, 39.9 + 2.5 * DEG_PER_M),
      pt(116.00045, 39.9 + 3.5 * DEG_PER_M),
      pt(116.00035, 39.9 + 3.5 * DEG_PER_M),
    ]);
    const rule = findPairRule('parkingSpace');
    expect(rule).not.toBeNull();
    const hit = detectPair(lane, parking, rule!);
    expect(hit.intersects).toBe(true);
    expect(hit.laneInterval!.startS).toBeGreaterThan(0);
    expect(hit.laneInterval!.endS).toBeGreaterThan(hit.laneInterval!.startS);

    // A constant 1 m corridor would miss the same parking polygon.
    const narrowLane = makeLane('L_narrow', [pt(116, 39.9), pt(116.0005, 39.9)], {
      leftSamples: [{ s: 0, width: 1 }],
      rightSamples: [{ s: 0, width: 1 }],
    });
    expect(detectPair(narrowLane, parking, rule!).intersects).toBe(false);
  });
});

describe('non-lane pair rules', () => {
  const junction = makeJunction('J', [pt(0, 0), pt(10, 0), pt(10, 10), pt(0, 10)]);

  it('registers junction×signal, junction×crosswalk, and junction×stopSign rules', () => {
    expect(findNonLanePairRule('junction', 'signal')).not.toBeNull();
    expect(findNonLanePairRule('signal', 'junction')).not.toBeNull();
    expect(findNonLanePairRule('crosswalk', 'junction')).not.toBeNull();
    expect(findNonLanePairRule('junction', 'stopSign')).not.toBeNull();
    expect(findNonLanePairRule('signal', 'crosswalk')).toBeNull();
  });

  it('detects a signal whose boundary or stop line lies inside the junction', () => {
    const signalIn = makeSignal('S_in', {
      boundary: square(4, 4, 4.2, 4.2),
      stopLines: [curve([pt(5, 5), pt(6, 5)])],
    });
    expect(detectNonLanePair(junction, signalIn)).toBe(true);
    expect(detectNonLanePair(signalIn, junction)).toBe(true);

    const signalByStopLine = makeSignal('S_stop', {
      boundary: square(50, 50, 50.2, 50.2),
      stopLines: [curve([pt(4, 4), pt(6, 6)])],
    });
    expect(detectNonLanePair(junction, signalByStopLine)).toBe(true);

    const signalOut = makeSignal('S_out', {
      boundary: square(20, 20, 20.2, 20.2),
      stopLines: [curve([pt(20, 20), pt(21, 21)])],
    });
    expect(detectNonLanePair(junction, signalOut)).toBe(false);
  });

  it('detects crosswalk×junction by polygon overlap/containment', () => {
    const cwIn = makeCrosswalk('CW_in', square(4, 4, 6, 6));
    expect(detectNonLanePair(cwIn, junction)).toBe(true);
    const cwOut = makeCrosswalk('CW_out', square(20, 20, 22, 22));
    expect(detectNonLanePair(junction, cwOut)).toBe(false);
  });

  it('detects junction×stop_sign via a stop line inside the junction', () => {
    const stopIn = makeStopSign('SS_in', [curve([pt(2, 2), pt(8, 2)])]);
    expect(detectNonLanePair(junction, stopIn)).toBe(true);
    const stopOut = makeStopSign('SS_out', [curve([pt(20, 20), pt(22, 20)])]);
    expect(detectNonLanePair(junction, stopOut)).toBe(false);
  });

  it('emits junction-first simple objects without lane overlap info', () => {
    const signal = makeSignal('S_emit');
    const objects = emitNonLaneObjects(signal, junction);
    expect(objects).toEqual([
      { objectType: 'junction', objectId: 'J' },
      { objectType: 'signal', objectId: 'S_emit' },
    ]);
  });
});

describe('detectLaneLanePair', () => {
  it('requires usable centerlines', () => {
    expect(
      detectLaneLanePair(makeLane('A', [pt(0, 0)]), makeLane('B', [pt(0, 0), pt(1, 0)])),
    ).toEqual({ intersects: false });
  });

  it('detects true crossings outside junctions but ignores pure endpoint topology', () => {
    const crossing = detectLaneLanePair(
      makeLane('A', [pt(0, 0), pt(1, 1)]),
      makeLane('B', [pt(0, 1), pt(1, 0)]),
    );
    expect(crossing.intersects).toBe(true);
    expect(crossing.isMerge).toBe(false);
    expect(crossing.laneInterval?.startS).toBeGreaterThan(0);

    const endpointTouch = detectLaneLanePair(
      makeLane('A', [pt(0, 0), pt(1, 0)]),
      makeLane('B', [pt(1, 0), pt(2, 0)]),
    );
    expect(endpointTouch).toEqual({ intersects: false });
  });

  it('counts same-junction endpoint merges and splits with correct merge flag', () => {
    const merge = detectLaneLanePair(
      makeLane('A', [pt(0, 0), pt(1, 0)], { junctionId: 'J' }),
      makeLane('B', [pt(0, 1), pt(1, 0)], { junctionId: 'J' }),
    );
    expect(merge.intersects).toBe(true);
    expect(merge.isMerge).toBe(true);

    const split = detectLaneLanePair(
      makeLane('C', [pt(0, 0), pt(1, 0)], { junctionId: 'J' }),
      makeLane('D', [pt(0, 0), pt(1, 1)], { junctionId: 'J' }),
    );
    expect(split.intersects).toBe(true);
    expect(split.isMerge).toBe(false);
  });

  it('does not treat endpoint-only succ/pred contacts inside a junction as lane overlaps', () => {
    // end-start share corner: old `crosses` (inclusive endpoints) counted this
    // as an overlap for every same-junction pair sharing a connection point.
    const a = makeLane('A', [pt(0, 0), pt(1, 0)], { junctionId: 'J' });
    const b = makeLane('B', [pt(1, 0), pt(1.5, 1)], { junctionId: 'J' });
    expect(detectLaneLanePair(a, b)).toEqual({ intersects: false });
  });

  it('suppresses junction-interior crossings unless both lanes belong to the same junction', () => {
    const horizontal = makeLane('H', [pt(0, 0), pt(2, 0)]);
    const vertical = makeLane('V', [pt(1, -1), pt(1, 1)]);
    const inJunction = { pointInJunction: () => true };
    const outsideJunction = { pointInJunction: () => false };
    expect(detectLaneLanePair(horizontal, vertical, inJunction)).toEqual({ intersects: false });
    expect(detectLaneLanePair(horizontal, vertical, outsideJunction).intersects).toBe(true);

    horizontal.junctionId = 'J';
    vertical.junctionId = 'J';
    expect(detectLaneLanePair(horizontal, vertical, inJunction).intersects).toBe(true);
  });

  it('derives both lane intervals from one crossing pass', () => {
    const a = makeLane('A', [pt(0, 0), pt(1, 0)]);
    const b = makeLane('B', [pt(0.25, -0.5), pt(0.25, 0.5)]);

    const both = detectLaneLanePairHits(a, b);

    expect(both.hitA).toEqual(detectLaneLanePair(a, b));
    expect(both.hitB).toEqual(detectLaneLanePair(b, a));
    expect(both.hitA.intersects).toBe(true);
    expect(both.hitB.intersects).toBe(true);
    expect(both.hitB.laneInterval!.startS).toBeGreaterThan(both.hitA.laneInterval!.startS);
  });

  it('emits lane-lane object pairs from asymmetric hits', () => {
    const objects = emitLaneLaneObjects(
      makeLane('A', [pt(0, 0), pt(1, 0)]),
      makeLane('B', [pt(0, 1), pt(1, 1)]),
      { intersects: true, laneInterval: { startS: 1, endS: 2 }, isMerge: true },
      { intersects: true, laneInterval: { startS: 3, endS: 4 }, isMerge: false },
    );

    expect(objects).toEqual([
      {
        objectType: 'lane',
        objectId: 'A',
        laneOverlapInfo: { startS: 1, endS: 2, isMerge: true },
      },
      {
        objectType: 'lane',
        objectId: 'B',
        laneOverlapInfo: { startS: 3, endS: 4, isMerge: false },
      },
    ]);
  });
});
