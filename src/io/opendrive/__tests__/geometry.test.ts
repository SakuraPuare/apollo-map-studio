import { describe, expect, it } from 'vitest';
import {
  elevationAt,
  evaluateRoadPose,
  laneBoundaries,
  laneBoundsAt,
  laneCenterOffset,
  laneCenterPose,
  laneHeightRangeAt,
  laneWidthAt,
  roadPointToWorld,
  superelevationAt,
  worldToRoad,
} from '../geometry';
import type { LaneSection, OpenDriveLane, OpenDriveRoad, PlanViewGeometry } from '../types';

function makeRoad(planView: PlanViewGeometry[], extra: Partial<OpenDriveRoad> = {}): OpenDriveRoad {
  let length = 0;
  for (const g of planView) length = Math.max(length, g.s + g.length);
  return {
    id: 'r',
    name: '',
    length,
    junction: '-1',
    rule: 'RHT',
    planView,
    elevation: [],
    superelevation: [],
    laneOffsets: [],
    laneSections: [],
    objects: [],
    signals: [],
    ...extra,
  };
}

function geom(input: Partial<PlanViewGeometry> & { s: number; length: number }): PlanViewGeometry {
  return { x: 0, y: 0, hdg: 0, kind: 'line', ...input };
}

function lane(
  id: number,
  widthA: number,
  sectionS = 0,
  extra: Partial<OpenDriveLane> = {},
): OpenDriveLane {
  return {
    id,
    type: 'driving',
    sectionS,
    width: [{ sOffset: 0, a: widthA, b: 0, c: 0, d: 0 }],
    border: [],
    speed: [],
    ...extra,
  };
}

function laneSection(
  s: number,
  left: OpenDriveLane[],
  right: OpenDriveLane[],
  center: OpenDriveLane = lane(0, 0, s, { type: 'none', width: [] }),
): LaneSection {
  return { s, center, left, right };
}

describe('planView geometry evaluation', () => {
  it('evaluates line geometry', () => {
    const road = makeRoad([geom({ s: 0, length: 10, x: 10, y: 20, hdg: Math.PI / 2 })]);
    const pose = evaluateRoadPose(road, 5);
    expect(pose.x).toBeCloseTo(10, 9);
    expect(pose.y).toBeCloseTo(25, 9);
    expect(pose.h).toBeCloseTo(Math.PI / 2, 9);
  });

  it('evaluates arc geometry and radius fallback', () => {
    const arcLen = (Math.PI / 2) * 10;
    const road = makeRoad([geom({ s: 0, length: arcLen, kind: 'arc', curvature: 0.1 })]);
    const pose = evaluateRoadPose(road, arcLen);
    expect(pose.x).toBeCloseTo(10, 8);
    expect(pose.y).toBeCloseTo(10, 8);
    expect(pose.h).toBeCloseTo(Math.PI / 2, 8);

    const right = makeRoad([geom({ s: 0, length: arcLen, kind: 'arc', curvature: -0.1 })]);
    const rightPose = evaluateRoadPose(right, arcLen);
    expect(rightPose.x).toBeCloseTo(10, 8);
    expect(rightPose.y).toBeCloseTo(-10, 8);
    expect(rightPose.h).toBeCloseTo(-Math.PI / 2, 8);

    const byRadius = makeRoad([geom({ s: 0, length: arcLen, kind: 'arc', radius: 10 })]);
    const radiusPose = evaluateRoadPose(byRadius, arcLen);
    expect(radiusPose.x).toBeCloseTo(10, 8);
    expect(radiusPose.y).toBeCloseTo(10, 8);
  });

  it('evaluates spiral geometry (constant and varying curvature)', () => {
    const arcLen = (Math.PI / 2) * 10;
    const arc = makeRoad([geom({ s: 0, length: arcLen, kind: 'arc', curvature: 0.1 })]);
    const constantSpiral = makeRoad([
      geom({ s: 0, length: arcLen, kind: 'spiral', curvStart: 0.1, curvEnd: 0.1 }),
    ]);
    const a = evaluateRoadPose(arc, arcLen);
    const b = evaluateRoadPose(constantSpiral, arcLen);
    expect(b.x).toBeCloseTo(a.x, 6);
    expect(b.y).toBeCloseTo(a.y, 6);
    expect(b.h).toBeCloseTo(a.h, 9);

    const spiral = makeRoad([
      geom({ s: 0, length: 10, kind: 'spiral', curvStart: 0, curvEnd: 0.1 }),
    ]);
    const mid = evaluateRoadPose(spiral, 5);
    expect(mid.x).toBeCloseTo(4.992193, 5);
    expect(mid.y).toBeCloseTo(0.208101, 5);
    expect(mid.h).toBeCloseTo(0.125, 9);

    const end = evaluateRoadPose(spiral, 10);
    expect(end.x).toBeCloseTo(9.752877, 5);
    expect(end.y).toBeCloseTo(1.63714, 5);
    expect(end.h).toBeCloseTo(0.5, 9);
  });

  it('evaluates poly3 geometry using arc-length s → u reparameterization', () => {
    const road = makeRoad([
      geom({ s: 0, length: 10, kind: 'poly3', x: 10, y: 20, hdg: Math.PI / 2, a: 1, b: 0.5 }),
    ]);
    // v(u) = 1 + 0.5u, so arc length = u * √1.25; at s = 4, u = 4 / √1.25.
    const u = 4 / Math.sqrt(1.25);
    const v = 1 + 0.5 * u;
    const pose = evaluateRoadPose(road, 4);
    expect(pose.x).toBeCloseTo(10 - v, 9);
    expect(pose.y).toBeCloseTo(20 + u, 9);
    expect(pose.h).toBeCloseTo(Math.PI / 2 + Math.atan(0.5), 9);

    const curved = makeRoad([
      geom({
        s: 0,
        length: 12,
        kind: 'poly3',
        a: 0.2,
        b: 0.5,
        c: 0.25,
        d: -0.01,
      }),
    ]);
    const poseCurved = evaluateRoadPose(curved, 6);
    const uCurved = poseCurved.x;
    const vCurved = poseCurved.y;
    expect(vCurved).toBeCloseTo(0.2 + 0.5 * uCurved + 0.25 * uCurved ** 2 - 0.01 * uCurved ** 3, 8);
    // Verify the sampled point lies at arc length 6 via high-resolution Simpson integration.
    const steps = 4000;
    const h = uCurved / steps;
    let integral = 0;
    for (let i = 0; i <= steps; i += 1) {
      const t = i * h;
      const grad = 0.5 + 0.5 * t - 0.03 * t * t;
      const weight = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
      integral += weight * Math.hypot(1, grad);
    }
    expect((integral * h) / 3).toBeCloseTo(6, 5);
  });

  it('evaluates paramPoly3 in normalized and arcLength parameterization', () => {
    const coeffs = { bU: 1, cV: 1 };
    const normalized = makeRoad([
      geom({ s: 0, length: 4, kind: 'paramPoly3', pRange: 'normalized', ...coeffs }),
    ]);
    const mid = evaluateRoadPose(normalized, 2);
    expect(mid.x).toBeCloseTo(0.5, 9);
    expect(mid.y).toBeCloseTo(0.25, 9);
    expect(mid.h).toBeCloseTo(Math.PI / 4, 9);

    const end = evaluateRoadPose(normalized, 4);
    expect(end.x).toBeCloseTo(1, 9);
    expect(end.y).toBeCloseTo(1, 9);
    expect(end.h).toBeCloseTo(Math.atan2(2, 1), 9);

    const arcLength = makeRoad([
      geom({ s: 0, length: 2, kind: 'paramPoly3', pRange: 'arcLength', ...coeffs }),
    ]);
    const p = evaluateRoadPose(arcLength, 1);
    expect(p.x).toBeCloseTo(1, 9);
    expect(p.y).toBeCloseTo(1, 9);
    expect(p.h).toBeCloseTo(Math.atan2(2, 1), 9);
  });

  it('applies elevation profile to z', () => {
    const road = makeRoad([geom({ s: 0, length: 100 })], {
      elevation: [{ s: 0, a: 1, b: 0.1, c: 0.01, d: 0 }],
    });
    expect(elevationAt(road, 10)).toBeCloseTo(3, 9);
    expect(evaluateRoadPose(road, 10).z).toBeCloseTo(3, 9);
    expect(roadPointToWorld(road, 10, 2).z).toBeCloseTo(3, 9);
  });

  it('applies superelevation roll to lateral world position and z', () => {
    const road = makeRoad([geom({ s: 0, length: 20 })], {
      elevation: [{ s: 0, a: 2, b: 0, c: 0, d: 0 }],
      superelevation: [{ s: 0, a: Math.PI / 6, b: 0, c: 0, d: 0 }],
    });
    expect(superelevationAt(road, 5)).toBeCloseTo(Math.PI / 6, 9);
    const pose = roadPointToWorld(road, 5, 2);
    expect(pose.x).toBeCloseTo(5, 9);
    expect(pose.y).toBeCloseTo(2 * Math.cos(Math.PI / 6), 9);
    expect(pose.z).toBeCloseTo(2 + 2 * Math.sin(Math.PI / 6), 9);
  });

  it('interpolates lane height offsets between records', () => {
    const road = makeRoad([geom({ s: 0, length: 30 })], {
      laneSections: [
        laneSection(
          0,
          [
            lane(1, 3, 0, {
              height: [
                { sOffset: 0, inner: 0.02, outer: 0.12 },
                { sOffset: 10, inner: 0.02, outer: 0.12 },
                { sOffset: 20, inner: 0.12, outer: 0.12 },
              ],
            }),
          ],
          [],
        ),
      ],
    });
    const lane1 = road.laneSections[0]!.left[0]!;
    expect(laneHeightRangeAt(lane1, 0)).toEqual({ inner: 0.02, outer: 0.12 });
    const mid = laneHeightRangeAt(lane1, 15)!;
    expect(mid.inner).toBeCloseTo(0.07, 9);
    expect(mid.outer).toBeCloseTo(0.12, 9);
    const end = laneHeightRangeAt(lane1, 25)!;
    expect(end.inner).toBeCloseTo(0.12, 9);
    expect(end.outer).toBeCloseTo(0.12, 9);
    expect(laneHeightRangeAt(lane(2, 3), 5)).toBeUndefined();
  });
});

describe('lane width and offset evaluation', () => {
  const road = makeRoad([geom({ s: 0, length: 100 })], {
    laneSections: [
      laneSection(0, [lane(1, 3), lane(2, 2.5)], [lane(-1, 3.5), lane(-2, 3)]),
      laneSection(50, [lane(1, 3, 50)], [lane(-1, 3, 50)]),
    ],
  });

  it('evaluates width polynomials relative to the lane section', () => {
    const first = road.laneSections[0]!;
    const lane1 = first.left[0]!;
    expect(lane1.width[0]!.a).toBe(3);
    const poly = {
      id: 1,
      type: 'driving',
      sectionS: 10,
      width: [{ sOffset: 5, a: 3, b: 0.1, c: 0, d: 0 }],
      border: [],
      speed: [],
    };
    expect(laneWidthAt(poly, 20)).toBeCloseTo(3.5, 9);
    expect(laneWidthAt(poly, 10)).toBeCloseTo(3, 9);

    const sloped = {
      ...lane1,
      width: [{ sOffset: 0, a: 3, b: 0.01, c: 0, d: 0 }],
    };
    expect(laneWidthAt(sloped, 10)).toBeCloseTo(3.1, 9);
    expect(laneWidthAt(lane1, 10)).toBeCloseTo(3, 9);
  });

  it('computes lane center offsets with OpenDRIVE sign convention', () => {
    expect(laneCenterOffset(road, 0, 10)).toBeCloseTo(0, 9);
    expect(laneCenterOffset(road, 1, 10)).toBeCloseTo(1.5, 9);
    expect(laneCenterOffset(road, 2, 10)).toBeCloseTo(3 + 1.25, 9);
    expect(laneCenterOffset(road, -1, 10)).toBeCloseTo(-1.75, 9);
    expect(laneCenterOffset(road, -2, 10)).toBeCloseTo(-(3.5 + 1.5), 9);
    expect(laneCenterOffset(road, 9, 10)).toBeNull();
  });

  it('applies laneOffset and border records', () => {
    const shifted = makeRoad([geom({ s: 0, length: 100 })], {
      laneOffsets: [{ sOffset: 0, a: 0.5, b: 0.1, c: 0, d: 0 }],
      laneSections: [laneSection(0, [lane(1, 3), lane(2, 2.5)], [lane(-1, 3.5)])],
    });
    expect(laneCenterOffset(shifted, 1, 10)).toBeCloseTo(1.5 + 1.5, 9);
    expect(laneCenterOffset(shifted, 0, 10)).toBeCloseTo(1.5, 9);

    const bordered = makeRoad([geom({ s: 0, length: 100 })], {
      laneSections: [
        laneSection(
          0,
          [
            lane(1, 3),
            lane(2, 2.5, 0, {
              border: [{ sOffset: 0, a: 5.5, b: 0, c: 0, d: 0 }],
            }),
          ],
          [],
        ),
      ],
    });
    expect(laneBoundsAt(bordered, 2, 10)).toEqual({ innerT: 3, outerT: 5.5 });
    expect(laneCenterOffset(bordered, 2, 10)).toBeCloseTo(4.25, 9);
  });

  it('produces lane boundary and center poses', () => {
    const boundaries = laneBoundaries(road, 1, 10);
    expect(boundaries).not.toBeNull();
    expect(boundaries!.innerT).toBeCloseTo(0, 9);
    expect(boundaries!.outerT).toBeCloseTo(3, 9);
    expect(boundaries!.inner.x).toBeCloseTo(10, 9);
    expect(boundaries!.inner.y).toBeCloseTo(0, 9);
    expect(boundaries!.outer.x).toBeCloseTo(10, 9);
    expect(boundaries!.outer.y).toBeCloseTo(3, 9);

    const center = laneCenterPose(road, 1, 10);
    expect(center).not.toBeNull();
    expect(center!.x).toBeCloseTo(10, 9);
    expect(center!.y).toBeCloseTo(1.5, 9);
    expect(center!.h).toBeCloseTo(0, 9);
    expect(laneCenterPose(road, 9, 10)).toBeNull();
    expect(laneBoundaries(road, 9, 10)).toBeNull();
  });

  it('transforms road coordinates to world', () => {
    const straight = makeRoad([geom({ s: 0, length: 100 })]);
    const p = roadPointToWorld(straight, 10, 2);
    expect(p).toMatchObject({ x: 10, y: 2, h: 0 });

    const north = makeRoad([geom({ s: 0, length: 100, hdg: Math.PI / 2 })]);
    const q = roadPointToWorld(north, 10, 2);
    expect(q.x).toBeCloseTo(-2, 9);
    expect(q.y).toBeCloseTo(10, 9);
    expect(q.h).toBeCloseTo(Math.PI / 2, 9);
  });
});

describe('worldToRoad', () => {
  it('projects points onto a line road with signed t', () => {
    const road = makeRoad([geom({ s: 0, length: 100 })]);
    const left = worldToRoad(road, 30, 2);
    expect(left.roadId).toBe('r');
    expect(left.s).toBeCloseTo(30, 4);
    expect(left.t).toBeCloseTo(2, 4);
    expect(left.heading).toBeCloseTo(0, 4);

    const right = worldToRoad(road, 30, -3);
    expect(right.s).toBeCloseTo(30, 4);
    expect(right.t).toBeCloseTo(-3, 4);
  });

  it('clamps s at road ends', () => {
    const road = makeRoad([geom({ s: 0, length: 10 })]);
    const beyond = worldToRoad(road, 15, 0);
    expect(beyond.s).toBeCloseTo(10, 4);
    expect(beyond.t).toBeCloseTo(0, 4);
  });

  it('round-trips offsets on an arc road', () => {
    const road = makeRoad([geom({ s: 0, length: 40, kind: 'arc', curvature: 0.05 })]);
    const pose = roadPointToWorld(road, 20, 1.5);
    const loc = worldToRoad(road, pose.x, pose.y);
    expect(loc.s).toBeCloseTo(20, 3);
    expect(loc.t).toBeCloseTo(1.5, 3);
    expect(loc.heading).toBeCloseTo(evaluateRoadPose(road, 20).h, 3);
  });
});
