import { describe, it, expect } from 'vitest';
import { makeProjection, utmProjString } from '@/io/proto/projection';
import { parseScenario } from '../parse';
import type { PosedScenario } from '../simulation/types';
import {
  buildScenarioDynamicFeatures,
  buildScenarioFeatures,
  buildScenarioStaticFeatures,
  obstacleColor,
} from '../scenarioFeatures';
import { lngLatToWorld, worldToLngLat } from '../scenarioProjection';
import { makeBlankScenario } from '../factory';
import { sampleScenarioAt } from '../scenarioSampler';

const proj = makeProjection(utmProjString(50, 'N'));

function fixture() {
  return parseScenario({
    id: 's',
    scenario: {
      start: { x: 423200, y: 4438700, heading: 0 },
      end: { x: 423400, y: 4438900 },
      mapDir: 'm',
      simulatorTime: 50,
      agent: [
        {
          id: 7,
          width: 2,
          length: 4,
          height: 1.5,
          type: 'VEHICLE',
          motiontype: 'TRACKED',
          startPosition: { x: 423250, y: 4438750, heading: 0.5, speed: 5 },
          trackedPoint: [
            { x: 423250, y: 4438750, speed: 5 },
            { x: 423300, y: 4438800, speed: 6 },
          ],
        },
      ],
      trafficLights: [
        {
          id: '900',
          location: { x: 423260, y: 4438760 },
          triggerType: 'DISTANCE',
          triggerValue: 30,
          initialState: { color: 'GREEN' },
          stateGroup: [{ color: 'GREEN', keepTime: 20 }],
        },
      ],
    },
    type: 'worldsim',
    mapId: 'm',
    tags: [],
    time: 't',
    descriptionEnTokens: [],
  });
}

describe('buildScenarioFeatures', () => {
  it('emits an oriented closed box polygon per obstacle', () => {
    const f = buildScenarioFeatures(proj, fixture());
    expect(f.obstacleBoxes.features).toHaveLength(1);
    const poly = f.obstacleBoxes.features[0]!.geometry as GeoJSON.Polygon;
    expect(poly.type).toBe('Polygon');
    // closed ring: 5 coords (4 corners + repeat first)
    expect(poly.coordinates[0]).toHaveLength(5);
    expect(poly.coordinates[0]![0]).toEqual(poly.coordinates[0]![4]);
    expect(f.obstacleBoxes.features[0]!.properties!.color).toBe(obstacleColor('vehicle'));
  });

  it('emits heading arrow line, arrowhead polygon, and label per obstacle', () => {
    const f = buildScenarioFeatures(proj, fixture());
    expect(f.obstacleHeading.features).toHaveLength(2);
    expect(
      (f.obstacleHeading.features[0]!.geometry as GeoJSON.LineString).coordinates,
    ).toHaveLength(2);
    expect(f.obstacleHeading.features[1]!.properties!.role).toBe('headingArrow');
    expect(f.obstacleHeading.features[1]!.geometry.type).toBe('Polygon');
    expect(f.obstacleLabels.features[0]!.properties!.label).toContain('7');
  });

  it('emits trajectory line + vertices when moving', () => {
    const f = buildScenarioFeatures(proj, fixture());
    expect(f.trajectories.features).toHaveLength(1);
    expect(f.trajectoryVertices.features).toHaveLength(2);
  });

  it('emits ego start/end/route', () => {
    const f = buildScenarioFeatures(proj, fixture());
    const roles = f.ego.features.map((x) => x.properties!.role);
    expect(roles).toContain('egoStart');
    expect(roles).toContain('egoEnd');
    expect(roles).toContain('egoRoute');
  });

  it('emits no ego points, route, or current vehicle before start/end are set', () => {
    const doc = makeBlankScenario('openscenario');
    const posed = sampleScenarioAt(doc, 0);
    const f = buildScenarioFeatures(proj, doc, posed);
    expect(posed.ego).toBeNull();
    expect(f.ego.features).toEqual([]);
    expect(f.egoCurrent.features).toEqual([]);
  });

  it('emits no route or current vehicle when only waypoints exist without start/end', () => {
    const doc = makeBlankScenario('openscenario');
    doc.ego.waypoints = [{ x: 423250, y: 4438750 }];
    const posed = sampleScenarioAt(doc, 0);
    const f = buildScenarioFeatures(proj, doc, posed);
    expect(posed.ego).toBeNull();
    expect(f.ego.features.map((x) => x.properties!.role)).toEqual(['egoWaypoint']);
    expect(f.egoCurrent.features).toEqual([]);
  });

  it('draws the ego route along map lanes (through waypoints) when lanes are available', () => {
    const doc = parseScenario({
      id: 's',
      scenario: {
        autoCarInfo: {
          start: { x: 423200, y: 4438700, heading: 0 },
          end: { x: 423400, y: 4438900 },
          routingRequest: {
            waypoint: [{ pose: { x: 423200, y: 4438700 } }, { pose: { x: 423400, y: 4438900 } }],
          },
        },
        roadNetwork: { logicFile: { filepath: 'm' }, trafficLights: [] },
        entities: { scenarioObjects: [] },
        storyboard: { init: { actions: { privates: [] } }, stories: [] },
      },
      type: 'worldsim',
      mapId: 'm',
      tags: [],
    });
    const mid = { x: 423300, y: 4438750 };
    const leg = Math.hypot(100, 50);
    const lanes = {
      lanes: new Map([
        [
          'L',
          {
            id: 'L',
            points: [doc.ego.start!, mid, doc.ego.end!],
            cumDist: [0, leg, leg * 2],
            length: leg * 2,
            successorIds: [],
            leftNeighborForwardIds: [],
            rightNeighborForwardIds: [],
            leftNeighborReverseIds: [],
            rightNeighborReverseIds: [],
          },
        ],
      ]),
    };
    const f = buildScenarioStaticFeatures(proj, doc, lanes);
    const route = f.ego.features.find((x) => x.properties!.role === 'egoRoute')!;
    expect(route.properties!.source).toBe('lane');
    const coords = (route.geometry as GeoJSON.LineString).coordinates;
    expect(coords).toContainEqual(worldToLngLat(proj, mid));

    const fallback = buildScenarioStaticFeatures(proj, doc);
    const fallbackRoute = fallback.ego.features.find((x) => x.properties!.role === 'egoRoute')!;
    expect(fallbackRoute.properties!.source).toBeUndefined();
    expect((fallbackRoute.geometry as GeoJSON.LineString).coordinates).toEqual([
      worldToLngLat(proj, doc.ego.start!),
      worldToLngLat(proj, doc.ego.end!),
    ]);
  });

  it('emits traffic light point with mapped color', () => {
    const f = buildScenarioFeatures(proj, fixture());
    expect(f.trafficLights.features).toHaveLength(1);
    expect(f.trafficLights.features[0]!.properties!.color).toBe('#22c55e');
  });

  it('stamps uid on the obstacle box for feature-state selection', () => {
    const doc = fixture();
    const uid = doc.obstacles[0]!.uid;
    const f = buildScenarioFeatures(proj, doc);
    // 选中高亮改由 MapLibre feature-state 驱动（promoteId: 'uid'），
    // 因此特征只需携带稳定 uid，不再烘焙 selected 布尔。
    expect(f.obstacleBoxes.features[0]!.properties!.uid).toBe(uid);
    expect(f.obstacleBoxes.features[0]!.properties!.selected).toBeUndefined();
  });

  it('falls back to the unknown obstacle color for unsupported kinds', () => {
    expect(obstacleColor('constructionCone')).toBe(obstacleColor('unknown'));
  });

  it('omits trajectory line and vertex features when an obstacle has fewer than two path points', () => {
    const doc = fixture();
    doc.obstacles[0]!.trajectory = [doc.obstacles[0]!.trajectory[0]!];

    const f = buildScenarioFeatures(proj, doc);

    expect(f.obstacleBoxes.features).toHaveLength(1);
    expect(f.trajectories.features).toEqual([]);
    expect(f.trajectoryVertices.features).toEqual([]);
  });

  it('uses posed obstacle and ego positions for dynamic features while keeping static trajectories', () => {
    const doc = fixture();
    const ob = doc.obstacles[0]!;
    const posedObstacle = { x: 423320, y: 4438820, h: Math.PI / 2 };
    const posedEgo = { x: 423350, y: 4438850, h: 0.25 };
    const posed: PosedScenario = {
      obstacles: [{ uid: ob.uid, position: posedObstacle }],
      trafficLights: [],
      ego: { position: posedEgo },
    };

    const f = buildScenarioFeatures(proj, doc, posed);
    const label = f.obstacleLabels.features[0]!.geometry as GeoJSON.Point;
    const heading = f.obstacleHeading.features[0]!.geometry as GeoJSON.LineString;
    const staticTrajectory = f.trajectories.features[0]!.geometry as GeoJSON.LineString;
    const egoCurrent = f.egoCurrent.features[0]!.geometry as GeoJSON.Point;

    expect(label.coordinates).toEqual(worldToLngLat(proj, posedObstacle));
    expect(heading.coordinates[0]).toEqual(worldToLngLat(proj, posedObstacle));
    expect(staticTrajectory.coordinates[0]).toEqual(worldToLngLat(proj, ob.trajectory[0]!));
    expect(egoCurrent.coordinates).toEqual(worldToLngLat(proj, posedEgo));
  });

  it('falls back to the document obstacle pose when posed data omits that uid', () => {
    const doc = fixture();
    const ob = doc.obstacles[0]!;
    const posed: PosedScenario = {
      obstacles: [{ uid: 'other-obstacle', position: { x: 1, y: 2, h: 3 } }],
      trafficLights: [],
      ego: null,
    };

    const f = buildScenarioFeatures(proj, doc, posed);
    const label = f.obstacleLabels.features[0]!.geometry as GeoJSON.Point;

    expect(label.coordinates).toEqual(worldToLngLat(proj, ob.position));
    expect(f.egoCurrent.features).toEqual([]);
  });

  it('builds static collections independently of posed state and composes with dynamic ones', () => {
    const doc = fixture();
    const ob = doc.obstacles[0]!;
    const posedObstacle = { x: 423320, y: 4438820, h: Math.PI / 2 };
    const posed: PosedScenario = {
      obstacles: [{ uid: ob.uid, position: posedObstacle }],
      trafficLights: [],
      ego: { position: { x: 423350, y: 4438850, h: 0.25 } },
    };

    const staticFeatures = buildScenarioStaticFeatures(proj, doc);
    const dynamicFeatures = buildScenarioDynamicFeatures(proj, doc, posed);
    const combined = buildScenarioFeatures(proj, doc, posed);

    expect(combined).toEqual({ ...staticFeatures, ...dynamicFeatures });
    expect(Object.keys(staticFeatures)).toEqual(['trajectories', 'trajectoryVertices', 'ego']);
    expect(Object.keys(dynamicFeatures)).toEqual([
      'obstacleBoxes',
      'obstacleHeading',
      'obstacleLabels',
      'trafficLights',
      'egoCurrent',
      'perception',
    ]);

    const trajectory = staticFeatures.trajectories.features[0]!.geometry as GeoJSON.LineString;
    const label = dynamicFeatures.obstacleLabels.features[0]!.geometry as GeoJSON.Point;
    expect(trajectory.coordinates[0]).toEqual(worldToLngLat(proj, ob.trajectory[0]!));
    expect(label.coordinates).toEqual(worldToLngLat(proj, posedObstacle));
  });

  it('uses posed traffic light colors and falls back to neutral for unsupported colors', () => {
    const doc = fixture();
    const tl = doc.trafficLights[0]!;
    const posed: PosedScenario = {
      obstacles: [],
      trafficLights: [{ uid: tl.uid, color: 'BLUE' as never, blink: false }],
      ego: null,
    };

    const f = buildScenarioFeatures(proj, doc, posed);

    expect(f.trafficLights.features[0]!.properties).toMatchObject({
      uid: tl.uid,
      color: '#9ca3af',
      initialColor: 'GREEN',
    });
  });

  it('passes detected: false on traffic lights only when the pose is undetected', () => {
    const doc = fixture();
    const tl = doc.trafficLights[0]!;
    const undetected = buildScenarioFeatures(proj, doc, {
      obstacles: [],
      trafficLights: [{ uid: tl.uid, color: 'GREEN', blink: false, detected: false }],
      ego: null,
    });
    expect(undetected.trafficLights.features[0]!.properties!.detected).toBe(false);

    const detected = buildScenarioFeatures(proj, doc, {
      obstacles: [],
      trafficLights: [{ uid: tl.uid, color: 'GREEN', blink: false, detected: true }],
      ego: null,
    });
    expect('detected' in detected.trafficLights.features[0]!.properties!).toBe(false);
  });

  it('renders virtual flow actors from posed data with defaults and metadata props', () => {
    const doc = fixture();
    const posed: PosedScenario = {
      obstacles: [
        { uid: 'flow-0', position: { x: 423270, y: 4438770, h: 0 }, virtual: true },
        {
          uid: 'flow-1',
          position: { x: 423280, y: 4438780, h: Math.PI / 2 },
          kind: 'pedestrian',
          name: 'walker',
          dimensions: { length: 0.6, width: 0.6, height: 1.7 },
          virtual: true,
        },
      ],
      trafficLights: [],
      ego: null,
    };

    const f = buildScenarioFeatures(proj, doc, posed);
    const box = f.obstacleBoxes.features.find((feat) => feat.properties!.uid === 'flow-0')!;
    expect(box.id).toBe('flow-0');
    expect(box.properties).toMatchObject({
      uid: 'flow-0',
      name: 'flow',
      kind: 'vehicle',
      color: obstacleColor('vehicle'),
      virtual: true,
    });
    expect(box.properties!.detected).toBeUndefined();
    expect((box.geometry as GeoJSON.Polygon).coordinates[0]).toHaveLength(5);
    const label = f.obstacleLabels.features.find((feat) => feat.properties!.uid === 'flow-0')!;
    expect(label.properties!.label).toBe('flow · vehicle');

    const walker = f.obstacleBoxes.features.find((feat) => feat.properties!.uid === 'flow-1')!;
    expect(walker.properties).toMatchObject({
      name: 'walker',
      kind: 'pedestrian',
      color: obstacleColor('pedestrian'),
      virtual: true,
    });
  });

  it('propagates undetected state and perception id labels from posed actors', () => {
    const doc = fixture();
    const ob = doc.obstacles[0]!;
    const posed: PosedScenario = {
      obstacles: [
        {
          uid: ob.uid,
          position: ob.position,
          detected: false,
          perceptionId: 'ghost-3',
        },
      ],
      trafficLights: [],
      ego: null,
    };

    const f = buildScenarioFeatures(proj, doc, posed);
    expect(f.obstacleBoxes.features[0]!.properties).toMatchObject({
      detected: false,
      perceptionId: 'ghost-3',
    });
    expect(f.obstacleLabels.features[0]!.properties!.label).toBe('ghost-3 · vehicle');
  });

  it('builds FOV wedge and range ring features for an enabled perception overlay', () => {
    const doc = fixture();
    const ego = { x: 423300, y: 4438800, h: 0 };
    const posed: PosedScenario = {
      obstacles: [],
      trafficLights: [],
      ego: { position: ego },
      perception: {
        enabled: true,
        egoPosition: ego,
        egoHeading: 0,
        fovAngle: Math.PI / 2,
        rangeMin: 5,
        rangeMax: 50,
      },
    };

    const f = buildScenarioFeatures(proj, doc, posed);
    const fov = f.perception.features.filter((feat) => feat.properties!.role === 'fov');
    const rings = f.perception.features.filter((feat) => feat.properties!.role === 'rangeRing');
    expect(fov).toHaveLength(1);
    // rangeMax ring + rangeMin inner ring
    expect(rings).toHaveLength(2);
    expect(fov[0]!.properties!.color).toBe('#22d3ee');
    expect(rings.every((feat) => feat.properties!.color === '#22d3ee')).toBe(true);

    const ring = (fov[0]!.geometry as GeoJSON.Polygon).coordinates[0]!;
    expect(ring[0]).toEqual(worldToLngLat(proj, ego));
    expect(ring[ring.length - 1]).toEqual(ring[0]);
    // apex + >= 2 arc segments + closing point
    expect(ring.length).toBeGreaterThanOrEqual(5);
    for (const coord of ring) {
      const world = lngLatToWorld(proj, coord[0]!, coord[1]!);
      expect(world.x).toBeGreaterThanOrEqual(ego.x - 1e-6);
    }

    const ringCoords = (rings[0]!.geometry as GeoJSON.LineString).coordinates;
    expect(ringCoords[0]).toEqual(ringCoords[ringCoords.length - 1]);
  });

  it('clamps non-finite perception rangeMax and skips overlays without ego or enablement', () => {
    const doc = fixture();
    const ego = { x: 423300, y: 4438800, h: 0 };
    const infinite = buildScenarioDynamicFeatures(proj, doc, {
      obstacles: [],
      trafficLights: [],
      ego: { position: ego },
      perception: {
        enabled: true,
        egoPosition: ego,
        egoHeading: 0,
        fovAngle: Math.PI * 2,
        rangeMin: 0,
        rangeMax: Infinity,
      },
    });
    const fov = infinite.perception.features.find((feat) => feat.properties!.role === 'fov')!;
    const ring = (fov.geometry as GeoJSON.Polygon).coordinates[0]!;
    for (const coord of ring) {
      const world = lngLatToWorld(proj, coord[0]!, coord[1]!);
      expect(Math.hypot(world.x - ego.x, world.y - ego.y)).toBeLessThanOrEqual(200.001);
    }

    const disabled = buildScenarioDynamicFeatures(proj, doc, {
      obstacles: [],
      trafficLights: [],
      ego: null,
      perception: {
        enabled: false,
        egoPosition: null,
        egoHeading: 0,
        fovAngle: 1,
        rangeMin: 0,
        rangeMax: 50,
      },
    });
    expect(disabled.perception.features).toEqual([]);

    const noEgo = buildScenarioDynamicFeatures(proj, doc, {
      obstacles: [],
      trafficLights: [],
      ego: null,
      perception: {
        enabled: true,
        egoPosition: null,
        egoHeading: 0,
        fovAngle: 1,
        rangeMin: 0,
        rangeMax: 50,
      },
    });
    expect(noEgo.perception.features).toEqual([]);
    expect(buildScenarioDynamicFeatures(proj, doc, null).perception.features).toEqual([]);
  });
});
