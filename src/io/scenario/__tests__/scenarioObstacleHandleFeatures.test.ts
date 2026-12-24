import { describe, expect, it } from 'vitest';
import { makeProjection, utmProjString } from '@/io/proto/projection';
import {
  obstacleHeadingArrowLength,
  obstacleHeadingFromRotatePointer,
  obstacleRotateHandlePosition,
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

describe('buildScenarioObstacleHandleFeatures', () => {
  it('emits a dashed connector, rotate handle, and heading tip', () => {
    const ob = obstacle();
    const fc = buildScenarioObstacleHandleFeatures(proj, ob);
    expect(fc.features.map((f) => f.properties?.role)).toEqual([
      'handleLine',
      'handle',
      'headingTip',
    ]);

    const center = worldToLngLat(proj, ob.position);
    const handleWorld = obstacleRotateHandlePosition(
      ob.position,
      ob.dimensions.length,
      ob.dimensions.width,
    );
    const handle = worldToLngLat(proj, handleWorld);
    const tip = worldToLngLat(
      proj,
      headingArrowTip(ob.position, obstacleHeadingArrowLength(ob.dimensions.length)),
    );

    const line = fc.features[0]!.geometry as GeoJSON.LineString;
    expect(line.coordinates).toEqual([center, handle]);
    const handlePoint = fc.features[1]!.geometry as GeoJSON.Point;
    expect(handlePoint.coordinates).toEqual(handle);
    expect(fc.features[1]!.properties).toMatchObject({
      role: 'handle',
      handleType: 'rotate',
      uid: ob.uid,
    });
    const tipPoint = fc.features[2]!.geometry as GeoJSON.Point;
    expect(tipPoint.coordinates).toEqual(tip);
    expect(fc.features[2]!.properties).toMatchObject({ role: 'headingTip', uid: ob.uid });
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

  it('aligns the heading tip with the dynamic obstacle heading line tip', () => {
    const ob = obstacle();
    const doc = makeBlankScenario('openscenario');
    doc.obstacles.push(ob);
    const handles = buildScenarioObstacleHandleFeatures(proj, ob);
    const dynamic = buildScenarioDynamicFeatures(proj, doc, null);
    const headingLine = dynamic.obstacleHeading.features[0]!.geometry as GeoJSON.LineString;
    const tip = (handles.features[2]!.geometry as GeoJSON.Point).coordinates;
    expect(headingLine.coordinates[1]).toEqual(tip);
  });
});

describe('buildScenarioObstaclePreviewFeatures', () => {
  const previewPose = { x: 423260, y: 4438760, h: 1.1 };

  it('builds box, heading arrow, and aligned handles at the local preview pose', () => {
    const ob = obstacle();
    const fc = buildScenarioObstaclePreviewFeatures(proj, ob, previewPose);
    expect(fc.features.map((f) => f.properties?.role)).toEqual([
      'previewBox',
      'previewHeading',
      'handleLine',
      'handle',
      'headingTip',
    ]);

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

    const heading = fc.features[1]!.geometry as GeoJSON.LineString;
    const tip = worldToLngLat(
      proj,
      headingArrowTip(previewPose, obstacleHeadingArrowLength(ob.dimensions.length)),
    );
    expect(heading.coordinates).toEqual([worldToLngLat(proj, previewPose), tip]);

    const handle = fc.features[3]!.geometry as GeoJSON.Point;
    expect(handle.coordinates).toEqual(
      worldToLngLat(
        proj,
        obstacleRotateHandlePosition(previewPose, ob.dimensions.length, ob.dimensions.width),
      ),
    );
    // Pure preview: the stored obstacle pose is untouched.
    expect(ob.position).toEqual({ x: 423250, y: 4438750, h: 0.7 });
  });

  it('places the preview handle so dragging it recovers the preview heading', () => {
    const ob = obstacle();
    const fc = buildScenarioObstaclePreviewFeatures(proj, ob, previewPose);
    const [lng, lat] = (fc.features[3]!.geometry as GeoJSON.Point).coordinates as [number, number];
    const pointer = lngLatToWorld(proj, lng, lat);
    const heading = obstacleHeadingFromRotatePointer(previewPose, pointer);
    expect(heading).not.toBeNull();
    expect(
      Math.atan2(Math.sin(heading! - previewPose.h), Math.cos(heading! - previewPose.h)),
    ).toBeCloseTo(0, 6);
  });
});
