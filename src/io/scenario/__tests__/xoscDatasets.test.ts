import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseOpenDrive } from '@/io/opendrive/parse';
import { createOpenDriveResolver } from '@/io/opendrive/resolver';
import { isRecord } from '../detect';
import { validateApolloScenarioFile } from '../schema';
import { importXosc } from '../xosc';
import type { CatalogLookupRequest } from '../xosc';

function obj(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('expected object');
  return value;
}

function arr(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('expected array');
  return value;
}

function fixture(name: string): string {
  return readFileSync(new URL(`../__fixtures__/xosc/${name}`, import.meta.url), 'utf8');
}

const esminiCatalogs: Record<string, string> = {
  VehicleCatalog: fixture('esmini-VehicleCatalog.xosc'),
  HWManeuvers: fixture('esmini-HWManeuvers.xosc'),
};

const carlaCatalogs: Record<string, string> = {
  VehicleCatalog: fixture('carla-VehicleCatalog.xosc'),
  PedestrianCatalog: fixture('carla-PedestrianCatalog.xosc'),
  MiscObjectCatalog: fixture('carla-MiscObjectCatalog.xosc'),
  ManeuverCatalog: fixture('carla-ManeuverCatalog.xosc'),
  ControllerCatalog: fixture('carla-ControllerCatalog.xosc'),
  EnvironmentCatalog: fixture('carla-EnvironmentCatalog.xosc'),
};

const straight500mResolver = createOpenDriveResolver(
  parseOpenDrive(fixture('esmini-straight-500m.xodr')),
);
const e6miniResolver = createOpenDriveResolver(parseOpenDrive(fixture('esmini-e6mini.xodr')));

function expectValidApollo(document: Record<string, unknown>): void {
  const diagnostics = validateApolloScenarioFile(document);
  const bad = diagnostics.filter(
    (diagnostic) => diagnostic.severity === 'error' || diagnostic.code === 'unknown-key',
  );
  expect(bad).toEqual([]);
}

function scenarioObjectsByName(
  scenario: Record<string, unknown>,
): Map<string, Record<string, unknown>> {
  const entities = obj(scenario.entities);
  const result = new Map<string, Record<string, unknown>>();
  for (const item of arr(entities.scenarioObjects).map(obj)) {
    const name = item.name;
    if (typeof name === 'string') result.set(name, item);
  }
  return result;
}

function initPrivates(scenario: Record<string, unknown>): Record<string, unknown>[] {
  const storyboard = obj(scenario.storyboard);
  const init = obj(storyboard.init);
  const actions = obj(init.actions);
  return arr(actions.privates).map(obj);
}

function findTeleportPosition(privateEntry: Record<string, unknown>): Record<string, unknown> {
  const actions = arr(privateEntry.privateActions).map(obj);
  const teleport = actions.find((action) => 'teleportAction' in action);
  if (!teleport) throw new Error('teleport action not found');
  return obj(obj(teleport.teleportAction).position);
}

function firstConditions(trigger: unknown): Record<string, unknown>[] {
  const groups = arr(obj(trigger).conditionGroups).map(obj);
  return arr(obj(groups[0]).conditions).map(obj);
}

describe('importXosc - esmini straight_500m.xosc', () => {
  const result = importXosc(fixture('esmini-straight-500m.xosc'), {
    resolver: straight500mResolver,
    catalogs: esminiCatalogs,
    filename: 'esmini-straight-500m.xosc',
  });
  const scenario = obj(result.document.scenario);

  it('resolves the catalog-referenced target entity and ego pose', () => {
    expect(result.xoscVersion).toBe('1.1');
    expect(result.diagnostics.some((item) => item.severity === 'error')).toBe(false);
    const objects = scenarioObjectsByName(scenario);
    expect([...objects.keys()]).toEqual(['Target']);
    const target = obj(objects.get('Target'));
    const vehicle = obj(obj(target.entityObject).vehicle);
    expect(vehicle).toMatchObject({
      name: 'car_red',
      vehicleCategory: 'car',
      model3d: '../models/car_red.osgb',
      performance: { maxSpeed: 70, maxDeceleration: 10, maxAcceleration: 5 },
      boundingBox: {
        center: { x: 1.45, y: 0, z: 0.75 },
        dimensions: { length: 5.04, width: 2, height: 1.5 },
      },
    });
    expect(vehicle.axles).toMatchObject({
      frontAxle: { positionX: 2.98, positionZ: 0.4 },
      rearAxle: { positionX: 0, positionZ: 0.4 },
    });
    expect(obj(vehicle.properties)).toMatchObject({
      properties: expect.arrayContaining([{ name: 'scaleMode', value: 'BBToModel' }]),
    });

    const egoPose = straight500mResolver.resolveLanePosition('1', -1, 50);
    if (!egoPose) throw new Error('expected ego pose');
    expect(obj(scenario.autoCarInfo).start).toEqual({
      x: egoPose.x,
      y: egoPose.y,
      heading: egoPose.h,
    });

    const privates = initPrivates(scenario);
    expect(privates).toHaveLength(1);
    expect(obj(privates[0]).entityRef).toEqual({ entityRef: 'Target' });
    const targetPose = straight500mResolver.resolveLanePosition('1', -1, 350);
    if (!targetPose) throw new Error('expected target pose');
    expect(findTeleportPosition(obj(privates[0])).worldPosition).toMatchObject({
      x: targetPose.x,
      y: targetPose.y,
      h: targetPose.h,
    });
    expectValidApollo(result.document);
  });

  it('supports on-demand catalog loading with catalog locations', () => {
    const requests: CatalogLookupRequest[] = [];
    const onDemand = importXosc(fixture('esmini-straight-500m.xosc'), {
      resolver: straight500mResolver,
      filename: 'esmini-straight-500m.xosc',
      readCatalog: (request) => {
        requests.push(request);
        return esminiCatalogs[request.catalogName];
      },
    });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      catalogName: 'VehicleCatalog',
      entryName: 'car_red',
      directoryPath: '../xosc/Catalogs/Vehicles',
      directories: { VehicleCatalog: '../xosc/Catalogs/Vehicles' },
    });
    expect(scenarioObjectsByName(obj(onDemand.document.scenario)).has('Target')).toBe(true);
  });
});

describe('importXosc - esmini cut-in_simple.xosc', () => {
  const result = importXosc(fixture('esmini-cut-in-simple.xosc'), {
    resolver: straight500mResolver,
    catalogs: esminiCatalogs,
    filename: 'esmini-cut-in-simple.xosc',
  });
  const scenario = obj(result.document.scenario);

  it('resolves relative road positions, absolute orientation and entityRef attributes', () => {
    expect(result.diagnostics.some((item) => item.severity === 'error')).toBe(false);
    const objects = scenarioObjectsByName(scenario);
    expect([...objects.keys()]).toEqual(['OverTaker']);
    expect(obj(obj(obj(objects.get('OverTaker')).entityObject).vehicle).name).toBe('car_red');

    const egoPose = straight500mResolver.resolveLanePosition('1', -1, 50);
    if (!egoPose) throw new Error('expected ego pose');
    expect(obj(scenario.autoCarInfo).start).toEqual({
      x: egoPose.x,
      y: egoPose.y,
      heading: egoPose.h,
    });
    const egoRoad = straight500mResolver.worldToRoad(egoPose.x, egoPose.y);
    if (!egoRoad) throw new Error('expected ego road position');
    const overTakerPose = straight500mResolver.resolveRoadPosition(
      egoRoad.roadId,
      egoRoad.s - 20,
      egoRoad.t + 3.1,
    );
    if (!overTakerPose) throw new Error('expected over taker pose');
    const privates = initPrivates(scenario);
    expect(privates).toHaveLength(1);
    const teleport = findTeleportPosition(obj(privates[0])).worldPosition;
    expect(Number(obj(teleport).x)).toBeCloseTo(overTakerPose.x, 6);
    expect(Number(obj(teleport).y)).toBeCloseTo(overTakerPose.y, 6);
    expect(obj(teleport).h).toBe(0);

    const storyboard = obj(scenario.storyboard);
    const story = obj(arr(storyboard.stories)[0]);
    expect(story.name).toBe('CutInAndBrakeStory');
    const act = obj(arr(story.acts)[0]);
    expect(arr(obj(act.startTrigger).conditionGroups).length).toBeGreaterThan(0);
    const group = obj(arr(act.maneuverGroups)[0]);
    expect(group.actors).toEqual({
      selectTriggeringEntities: false,
      entityRefs: [{ entityRef: 'OverTaker' }],
    });
    const maneuver = obj(arr(group.maneuvers)[0]);
    const event = obj(arr(maneuver.events)[0]);
    expect(event).toMatchObject({ name: 'CutInEvent', priority: 'override' });
    const laneChange = obj(
      obj(obj(obj(arr(event.actions)[0]).privateAction).lateralAction).laneChangeAction,
    );
    expect(laneChange.laneChangeTarget).toEqual({
      relativeTargetLane: { entityRef: { entityRef: 'Ego' }, value: 0 },
    });
    expect(laneChange.laneChangeActionDynamics).toEqual({
      dynamicsShape: 'sinusoidal',
      value: 3,
      dynamicsDimension: 'time',
    });

    const stopTrigger = obj(storyboard.stopTrigger);
    const stopConditions = firstConditions(stopTrigger);
    expect(stopConditions).toHaveLength(1);
    expect(obj(stopConditions[0]).byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'greaterThan', value: 10 },
    });
    expect(
      result.diagnostics.some(
        (item) =>
          item.code === 'UNSUPPORTED_CONDITION' && item.path?.includes('TimeHeadwayCondition'),
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (item) =>
          item.code === 'UNSUPPORTED_CONDITION' && item.path?.includes('AccelerationCondition'),
      ),
    ).toBe(true);
    expectValidApollo(result.document);
  });
});

describe('importXosc - esmini lane-change_clothoid_based_trajectory.xosc', () => {
  const result = importXosc(fixture('esmini-lane-change-clothoid.xosc'), {
    resolver: straight500mResolver,
    catalogs: esminiCatalogs,
    filename: 'esmini-lane-change-clothoid.xosc',
  });
  const scenario = obj(result.document.scenario);

  it('evaluates parameter expressions and samples clothoid trajectories into polylines', () => {
    expect(result.diagnostics.some((item) => item.severity === 'error')).toBe(false);
    const objects = scenarioObjectsByName(scenario);
    expect([...objects.keys()]).toEqual(['Car']);
    const vehicle = obj(obj(obj(objects.get('Car')).entityObject).vehicle);
    expect(vehicle.name).toBe('car_white');
    expect(Number(obj(vehicle.performance).maxSpeed)).toBeCloseTo(250 / 3.6, 6);

    const privates = initPrivates(scenario);
    expect(privates).toHaveLength(1);
    const privateActions = arr(obj(privates[0]).privateActions).map(obj);
    const speedAction = obj(
      obj(obj(privateActions.find((action) => 'longitudinalAction' in action)).longitudinalAction)
        .speedAction,
    );
    expect(Number(obj(obj(speedAction.speedActionTarget).absoluteTargetSpeed).value)).toBeCloseTo(
      50 / 3.6,
      6,
    );

    const carPose = straight500mResolver.resolveLanePosition('1', -1, 50);
    if (!carPose) throw new Error('expected car pose');
    expect(findTeleportPosition(obj(privates[0])).worldPosition).toMatchObject({
      x: carPose.x,
      y: carPose.y,
      h: carPose.h,
    });

    const story = obj(arr(obj(scenario.storyboard).stories)[0]);
    const act = obj(arr(story.acts)[0]);
    const maneuver = obj(obj(arr(obj(arr(act.maneuverGroups)[0]).maneuvers)[0]));
    const events = arr(maneuver.events).map(obj);
    expect(events.map((event) => event.name)).toEqual([
      'LaneChangeEvent1',
      'LaneChangeEvent2',
      'LaneChangeEvent3',
    ]);
    expect(events[0]?.priority).toBe('override');

    const firstAction = obj(arr(events[0]?.actions)[0]);
    const follow = obj(obj(obj(firstAction.privateAction).routingAction).followTrajectoryAction);
    const trajectory = obj(obj(follow.trajectoryRef).trajectory);
    expect(trajectory.name).toBe('LaneChangePart1');
    const vertices = arr(obj(obj(trajectory.shape).polyline).vertices).map(obj);
    expect(vertices).toHaveLength(16);
    const firstVertex = obj(obj(vertices[0]).position).worldPosition;
    expect(Number(obj(firstVertex).x)).toBeCloseTo(carPose.x, 6);
    expect(Number(obj(firstVertex).y)).toBeCloseTo(carPose.y, 6);
    expect(Number(obj(firstVertex).h)).toBeCloseTo(carPose.h, 6);
    const lastVertex = obj(obj(vertices[vertices.length - 1]).position).worldPosition;
    expect(Number(obj(lastVertex).h)).toBeCloseTo(carPose.h + 15 / 100, 4);
    expect(Number(obj(lastVertex).x)).not.toBeCloseTo(carPose.x, 2);
    expectValidApollo(result.document);
  });
});

describe('importXosc - esmini synchronize.xosc (maneuver catalog + assignments)', () => {
  const result = importXosc(fixture('esmini-synchronize.xosc'), {
    resolver: e6miniResolver,
    catalogs: esminiCatalogs,
    filename: 'esmini-synchronize.xosc',
  });
  const scenario = obj(result.document.scenario);

  it('resolves entities, parameter expressions and maneuver catalog assignments', () => {
    expect(result.xoscVersion).toBe('1.1');
    expect(result.diagnostics.some((item) => item.severity === 'error')).toBe(false);
    const declarations = arr(scenario.parameterDeclarations).map(obj);
    const byName = new Map(declarations.map((item) => [String(item.name), item]));
    expect(byName.get('NPC1Speed')).toMatchObject({ value: '30', parameterType: 'double' });
    expect(byName.get('NPC3Speed')).toMatchObject({ value: '17', parameterType: 'double' });
    expect(byName.get('EgoLaneId')).toMatchObject({ value: '-3', parameterType: 'int' });
    expect(byName.get('MS1NPC1S')).toMatchObject({ value: '305', parameterType: 'double' });

    const objects = scenarioObjectsByName(scenario);
    expect([...objects.keys()]).toEqual(['NPC1', 'NPC2', 'NPC3', 'NPC4', 'MS1', 'MS2']);
    const vehicleNames = [...objects.values()].map(
      (item) => obj(obj(item.entityObject).vehicle).name,
    );
    expect(vehicleNames).toEqual([
      'car_red',
      'truck_yellow',
      'bus_blue',
      'car_yellow',
      'car_yellow',
      'van_red',
    ]);

    const story = obj(arr(obj(scenario.storyboard).stories)[0]);
    const act = obj(arr(story.acts)[0]);
    const groups = arr(act.maneuverGroups).map(obj);
    expect(groups.map((group) => group.name)).toEqual([
      'Synchronize_NPC1_Sequence',
      'Synchronize_NPC2_Sequence',
      'Synchronize_NPC3_Sequence',
      'Synchronize_NPC4_Sequence',
    ]);
    expect(groups[0]?.actors).toEqual({
      selectTriggeringEntities: false,
      entityRefs: [{ entityRef: 'NPC1' }],
    });

    const firstManeuver = obj(arr(groups[0]?.maneuvers)[0]);
    expect(firstManeuver.name).toBe('Synchronize_NPC');
    const firstEvents = arr(firstManeuver.events).map(obj);
    expect(firstEvents.map((event) => event.name)).toEqual([
      'Keep_Relative_Speed_Event_NPC',
      'Free_Speed_Event_NPC',
    ]);
    const keepRelative = obj(
      obj(
        obj(
          obj(obj(obj(arr(firstEvents[0]?.actions)[0]).privateAction).longitudinalAction)
            .speedAction,
        ).speedActionTarget,
      ).relativeTargetSpeed,
    );
    expect(keepRelative).toMatchObject({
      entityRef: { entityRef: 'Ego' },
      value: 0,
      speedTargetValueType: 'delta',
      continuous: true,
    });
    const freeSpeed = obj(
      obj(
        obj(obj(obj(arr(firstEvents[1]?.actions)[0]).privateAction).longitudinalAction).speedAction,
      ).speedActionDynamics,
    );
    expect(freeSpeed).toEqual({ dynamicsShape: 'sinusoidal', value: 3, dynamicsDimension: 'rate' });
    const freeTarget = obj(
      obj(
        obj(obj(obj(arr(firstEvents[1]?.actions)[0]).privateAction).longitudinalAction).speedAction,
      ).speedActionTarget,
    );
    expect(freeTarget).toEqual({ absoluteTargetSpeed: { value: 30 } });

    const secondManeuver = obj(arr(groups[1]?.maneuvers)[0]);
    const secondEvents = arr(secondManeuver.events).map(obj);
    const secondTarget = obj(
      obj(
        obj(obj(obj(arr(secondEvents[1]?.actions)[0]).privateAction).longitudinalAction)
          .speedAction,
      ).speedActionTarget,
    );
    expect(secondTarget).toEqual({ absoluteTargetSpeed: { value: 0 } });

    expect(
      result.diagnostics.some(
        (item) => item.code === 'UNSUPPORTED_ELEMENT' && item.path?.includes('SynchronizeAction'),
      ),
    ).toBe(true);
    expectValidApollo(result.document);
  });
});

describe('importXosc - CARLA CatalogExample.xosc (catalogs + assignments)', () => {
  const result = importXosc(fixture('carla-CatalogExample.xosc'), {
    catalogs: carlaCatalogs,
    filename: 'carla-CatalogExample.xosc',
  });
  const scenario = obj(result.document.scenario);

  it('resolves vehicle/pedestrian/misc catalogs, ego properties and maneuver catalogs', () => {
    expect(result.xoscVersion).toBe('1.0');
    expect(result.diagnostics.some((item) => item.severity === 'error')).toBe(false);
    expect(obj(scenario.autoCarInfo).start).toEqual({
      x: 170,
      y: 55,
      heading: 3.14159265359,
    });

    const objects = scenarioObjectsByName(scenario);
    expect([...objects.keys()]).toEqual(['vehicle', 'vehicle2', 'adversary', 'barrier1']);
    const vehicle = obj(obj(obj(objects.get('vehicle')).entityObject).vehicle);
    expect(vehicle.name).toBe('vehicle.tesla.model3');
    expect(obj(vehicle.properties)).toEqual({
      properties: [{ name: 'color', value: '255,255,0' }],
    });
    const vehicle2 = obj(obj(obj(objects.get('vehicle2')).entityObject).vehicle);
    expect(obj(vehicle2.properties)).toEqual({
      properties: [{ name: 'color', value: '122,122,122' }],
    });
    const adversary = obj(obj(objects.get('adversary')).entityObject).pedestrian;
    expect(adversary).toMatchObject({
      name: 'Pedestrian1',
      pedestrianCategory: 'pedestrian',
      boundingBox: { dimensions: { length: 0, width: 0, height: 0 } },
    });
    expect(obj(obj(objects.get('barrier1')).entityObject).miscObject).toMatchObject({
      name: 'Barrier1',
      miscObjectCategory: 'barrier',
    });

    const story = obj(arr(obj(scenario.storyboard).stories)[0]);
    const act = obj(arr(story.acts)[0]);
    const groups = arr(act.maneuverGroups).map(obj);
    expect(groups.map((group) => group.name)).toEqual([
      'AutopilotSequence',
      'PedestrianCrossingSequence',
    ]);
    const autopilot = obj(arr(groups[0]?.maneuvers)[0]);
    expect(autopilot.name).toBe('Autopilot');
    expect(autopilot.events).toEqual([]);

    const crossing = obj(arr(groups[1]?.maneuvers)[0]);
    expect(crossing.name).toBe('PedestrianCrossingManeuver');
    const event = obj(arr(crossing.events)[0]);
    expect(event).toMatchObject({ name: 'PedestrianStartsWalking', priority: 'override' });
    const speed = obj(
      obj(obj(obj(arr(event.actions)[0]).privateAction).longitudinalAction).speedAction,
    );
    expect(speed.speedActionTarget).toEqual({ absoluteTargetSpeed: { value: 10 } });

    const codes = new Set(result.diagnostics.map((item) => item.code));
    expect(codes.has('UNSUPPORTED_ELEMENT')).toBe(true);
    expect(codes.has('UNSUPPORTED_CONDITION')).toBe(true);
    expectValidApollo(result.document);
  });
});
