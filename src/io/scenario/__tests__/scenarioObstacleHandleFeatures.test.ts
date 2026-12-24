import { describe, expect, it } from 'vitest';
import { makeProjection, utmProjString } from '@/io/proto/projection';
import {
  obstacleHeadingArrowLength,
  obstacleHeadingFromRotatePointer,
  obstacleRotateHandleOffset,
} from '@/core/geometry/scenarioObstacleHandles';
import { makeBlankScenario } from '../factory';
import {
  buildScenarioDynamicFeatures,
  buildScenarioObstacleHandleFeatures,
  buildScenarioObstaclePreviewFeatures,
  obstacleColor,
} from '../scenarioFeatures';
import {
  headingArrowTip,
  lngLatToWorld,
  obstacleBoxCorners,
  worldToLngLat,
} from '../scenarioProjection';
import type { ScenarioObstacle } from '@/types/scenario';

const proj = makeProjection(utmProjString(50, 'N'));

function obstacle(): ScenarioObstacle {
  return {
    uid: 'ob-1',
    name: '1',
    apolloId: 1,
    kind: 'vehicle',
    dimensions: { length: 4.5, width: 2, height: 1.5 },
    position: { x: 423250, y: 4438750, h: 0.7 },
    initialSpeed: 0,
    moving: false,
    trajectory: [],
    triggerType: 'NA',
    events: [],
    ref: null,
  };
}

function pedestrian(): ScenarioObstacle {
  return {
    ...obstacle(),
    uid: 'ped-1',
    kind: 'pedestrian',
    dimensions: { length: 0.5, width: 0.5, height: 1.8 },
  };
}

function pointWorld(feature: GeoJSON.Feature): { x: number; y: number } {
  const [lng, lat] = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
  return lngLatToWorld(proj, lng, lat);
}

function distanceFromCenter(ob: ScenarioObstacle, feature: GeoJSON.Feature): number {
  const p = pointWorld(feature);
  return Math.hypot(p.x - ob.position.x, p.y - ob.position.y);
}

function expectedArrowRing(
  pose: { x: number; y: number; h?: number },
  shaftLen: number,
): Array<[number, number]> {
  const headLen = Math.min(1.2, shaftLen * 0.35);
  const halfWidth = headLen * 0.5;
  const tip = headingArrowTip(pose, shaftLen);
  const h = typeof pose.h === 'number' && Number.isFinite(pose.h) ? pose.h : 0;
  const dirX = Math.cos(h);
  const dirY = Math.sin(h);
  const baseX = tip.x - dirX * headLen;
  const baseY = tip.y - dirY * headLen;
  const perpX = -dirY;
  const perpY = dirX;
  return [
    worldToLngLat(proj, tip),
    worldToLngLat(proj, { x: baseX + perpX * halfWidth, y: baseY + perpY * halfWidth }),
    worldToLngLat(proj, { x: baseX - perpX * halfWidth, y: baseY - perpY * halfWidth }),
    worldToLngLat(proj, tip),
  ];
}

describe('buildScenarioObstacleHandleFeatures', () => {
  it('emits a dashed connector and rotate handle (no heading tip dot)', () => {
    const ob = obstacle();
    const fc = buildScenarioObstacleHandleFeatures(proj, ob);
    expect(fc.features.map((f) => f.properties?.role)).toEqual(['handleLine', 'handle']);
    expect(fc.features.some((f) => f.properties?.role === 'headingTip')).toBe(false);

    const center = worldToLngLat(proj, ob.position);
    const handleWorld = {
      x: ob.position.x - Math.sin(ob.position.h!) * obstacleRotateHandleOffset(4.5, 2),
      y: ob.position.y + Math.cos(ob.position.h!) * obstacleRotateHandleOffset(4.5, 2),
    };
    const handle = worldToLngLat(proj, handleWorld);

    const line = fc.features[0]!.geometry as GeoJSON.LineString;
    expect(line.coordinates).toEqual([center, handle]);
    const handlePoint = fc.features[1]!.geometry as GeoJSON.Point;
    expect(handlePoint.coordinates).toEqual(handle);
    expect(fc.features[1]!.properties).toMatchObject({
      role: 'handle',
      handleType: 'rotate',
      uid: ob.uid,
    });
  });

  it('projects the handle so dragging it back recovers the obstacle heading', () => {
    const ob = obstacle();
    const fc = buildScenarioObstacleHandleFeatures(proj, ob);
    const [lng, lat] = (fc.features[1]!.geometry as GeoJSON.Point).coordinates as [number, number];
    const pointer = lngLatToWorld(proj, lng, lat);
    const heading = obstacleHeadingFromRotatePointer(ob.position, pointer);
    expect(heading).not.toBeNull();
    expect(
      Math.atan2(Math.sin(heading! - ob.position.h!), Math.cos(heading! - ob.position.h!)),
    ).toBeCloseTo(0, 6);
  });

  it('applies options.minGapMeters to push the handle further out', () => {
    const ob = obstacle();
    const plain = buildScenarioObstacleHandleFeatures(proj, ob);
    const wide = buildScenarioObstacleHandleFeatures(proj, ob, { minGapMeters: 12 });
    expect(distanceFromCenter(ob, plain.features[1]!)).toBeCloseTo(1.81, 6);
    expect(distanceFromCenter(ob, wide.features[1]!)).toBeCloseTo(13, 6);

    // Round-trip heading still works with the widened handle.
    const pointer = pointWorld(wide.features[1]!);
    const heading = obstacleHeadingFromRotatePointer(ob.position, pointer);
    expect(heading).not.toBeNull();
    expect(
      Math.atan2(Math.sin(heading! - ob.position.h!), Math.cos(heading! - ob.position.h!)),
    ).toBeCloseTo(0, 6);
  });

  it('keeps a pedestrian handle outside the box with a min gap', () => {
    const ob = pedestrian();
    const fc = buildScenarioObstacleHandleFeatures(proj, ob, { minGapMeters: 5 });
    const handle = pointWorld(fc.features[1]!);
    const dx = handle.x - ob.position.x;
    const dy = handle.y - ob.position.y;
    // Handle sits on local +y, width/2 + minGap away from the center.
    expect(Math.hypot(dx, dy)).toBeCloseTo(5.25, 6);
    expect(Math.hypot(dx, dy)).toBeGreaterThan(ob.dimensions.width / 2);
  });
});

describe('dynamic obstacle heading arrowhead', () => {
  it('emits the heading line plus a filled triangle at its tip', () => {
    const ob = obstacle();
    const doc = makeBlankScenario('openscenario');
    doc.obstacles.push(ob);
    const dynamic = buildScenarioDynamicFeatures(proj, doc, null);

    expect(dynamic.obstacleHeading.features).toHaveLength(2);
    const line = dynamic.obstacleHeading.features[0]!.geometry as GeoJSON.LineString;
    const tip = worldToLngLat(
      proj,
      headingArrowTip(ob.position, obstacleHeadingArrowLength(ob.dimensions.length)),
    );
    expect(line.coordinates).toEqual([worldToLngLat(proj, ob.position), tip]);

    const arrow = dynamic.obstacleHeading.features[1]!;
    expect(arrow.properties).toMatchObject({
      role: 'headingArrow',
      uid: ob.uid,
      kind: ob.kind,
      color: obstacleColor(ob.kind),
    });
    const poly = arrow.geometry as GeoJSON.Polygon;
    expect(poly.type).toBe('Polygon');
    expect(poly.coordinates[0]).toEqual(
      expectedArrowRing(ob.position, obstacleHeadingArrowLength(ob.dimensions.length)),
    );
    expect(poly.coordinates[0]![0]).toEqual(tip);
  });

  it('scales the arrowhead with the shaft length and stays finite', () => {
    const ob = pedestrian();
    const doc = makeBlankScenario('openscenario');
    doc.obstacles.push(ob);
    const dynamic = buildScenarioDynamicFeatures(proj, doc, null);
    const poly = dynamic.obstacleHeading.features[1]!.geometry as GeoJSON.Polygon;
    expect(poly.coordinates[0]).toEqual(
      expectedArrowRing(ob.position, obstacleHeadingArrowLength(ob.dimensions.length)),
    );
    for (const coord of poly.coordinates[0]!) {
      expect(Number.isFinite(coord[0])).toBe(true);
      expect(Number.isFinite(coord[1])).toBe(true);
    }
  });
});

describe('buildScenarioObstaclePreviewFeatures', () => {
  const previewPose = { x: 423260, y: 4438760, h: 1.1 };

  it('builds box, heading line, heading arrowhead, and aligned handles', () => {
    const ob = obstacle();
    const fc = buildScenarioObstaclePreviewFeatures(proj, ob, previewPose);
    expect(fc.features.map((f) => f.properties?.role)).toEqual([
      'previewBox',
      'previewHeading',
      'previewHeadingArrow',
      'handleLine',
      'handle',
    ]);
    expect(fc.features.some((f) => f.properties?.role === 'headingTip')).toBe(false);

    const box = fc.features[0]!.geometry as GeoJSON.Polygon;
    const expectedCorners = obstacleBoxCorners(
      previewPose,
      ob.dimensions.length,
      ob.dimensions.width,
    ).map((c) => worldToLngLat(proj, c));
    expect(box.coordinates[0]).toEqual([...expectedCorners, expectedCorners[0]]);
    expect(fc.features[0]!.properties).toMatchObject({
      uid: ob.uid,
      kind: ob.kind,
      color: obstacleColor(ob.kind),
    });

    const shaftLen = obstacleHeadingArrowLength(ob.dimensions.length);
    const heading = fc.features[1]!.geometry as GeoJSON.LineString;
    const tip = worldToLngLat(proj, headingArrowTip(previewPose, shaftLen));
    expect(heading.coordinates).toEqual([worldToLngLat(proj, previewPose), tip]);

    const arrow = fc.features[2]!;
    expect(arrow.properties).toMatchObject({
      role: 'previewHeadingArrow',
      uid: ob.uid,
      kind: ob.kind,
    });
    const arrowPoly = arrow.geometry as GeoJSON.Polygon;
    expect(arrowPoly.coordinates[0]).toEqual(expectedArrowRing(previewPose, shaftLen));
    expect(arrowPoly.coordinates[0]![0]).toEqual(tip);

    const handle = fc.features[4]!.geometry as GeoJSON.Point;
    expect(handle.coordinates).toEqual(
      worldToLngLat(proj, {
        x: previewPose.x - Math.sin(previewPose.h) * obstacleRotateHandleOffset(4.5, 2),
        y: previewPose.y + Math.cos(previewPose.h) * obstacleRotateHandleOffset(4.5, 2),
      }),
    );
    // Pure preview: the stored obstacle pose is untouched.
    expect(ob.position).toEqual({ x: 423250, y: 4438750, h: 0.7 });
  });

  it('places the preview handle so dragging it recovers the preview heading', () => {
    const ob = obstacle();
    const fc = buildScenarioObstaclePreviewFeatures(proj, ob, previewPose);
    const [lng, lat] = (fc.features[4]!.geometry as GeoJSON.Point).coordinates as [number, number];
    const pointer = lngLatToWorld(proj, lng, lat);
    const heading = obstacleHeadingFromRotatePointer(previewPose, pointer);
    expect(heading).not.toBeNull();
    expect(
      Math.atan2(Math.sin(heading! - previewPose.h), Math.cos(heading! - previewPose.h)),
    ).toBeCloseTo(0, 6);
  });

  it('honors options.minGapMeters in the preview handle', () => {
    const ob = obstacle();
    const plain = buildScenarioObstaclePreviewFeatures(proj, ob, previewPose);
    const wide = buildScenarioObstaclePreviewFeatures(proj, ob, previewPose, {
      minGapMeters: 12,
    });
    const plainWorld = pointWorld(plain.features[4]!);
    const wideWorld = pointWorld(wide.features[4]!);
    expect(Math.hypot(plainWorld.x - previewPose.x, plainWorld.y - previewPose.y)).toBeCloseTo(
      1.81,
      6,
    );
    expect(Math.hypot(wideWorld.x - previewPose.x, wideWorld.y - previewPose.y)).toBeCloseTo(13, 6);

    const heading = obstacleHeadingFromRotatePointer(previewPose, wideWorld);
    expect(heading).not.toBeNull();
    expect(
      Math.atan2(Math.sin(heading! - previewPose.h), Math.cos(heading! - previewPose.h)),
    ).toBeCloseTo(0, 6);
  });
});
