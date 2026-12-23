import { readFileSync } from 'node:fs';
import proj4 from 'proj4';
import { describe, expect, it } from 'vitest';
import type { RoadNetworkResolver } from '@/io/opendrive/resolver';
import { isRecord } from '../detect';
import { tryParseScenario } from '../parse';
import { serializeScenario } from '../serialize';
import { importXosc } from '../xosc';

const UTM50N = '+proj=utm +zone=50 +datum=WGS84 +units=m +no_defs';

function obj(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('expected object');
  return value;
}

function arr(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('expected array');
  return value;
}

function makeSyntheticResolver(): RoadNetworkResolver {
  const validLane = (laneId: number): boolean => laneId >= -2 && laneId <= 2;
  return {
    hasRoad: (roadId) => roadId === 'R1',
    hasLane: (roadId, laneId) => roadId === 'R1' && validLane(laneId),
    roadLength: (roadId) => (roadId === 'R1' ? 200 : null),
    resolveRoadPosition: (roadId, s, t) => (roadId === 'R1' ? { x: s, y: t, h: 0 } : null),
    resolveLanePosition: (roadId, laneId, s, offset = 0) =>
      roadId === 'R1' && validLane(laneId) ? { x: s, y: laneId * 3 + offset, h: 0 } : null,
    worldToRoad: (x, y) => (x >= 0 && x <= 200 ? { roadId: 'R1', s: x, t: y, heading: 0 } : null),
    worldToLane: (x, y) =>
      x >= 0 && x <= 200 ? { roadId: 'R1', laneId: -1, s: x, offset: y + 3, heading: 0 } : null,
  };
}

function privatesOf(scenario: Record<string, unknown>): Record<string, unknown>[] {
  const storyboard = obj(scenario.storyboard);
  const init = obj(storyboard.init);
  const actions = obj(init.actions);
  return arr(actions.privates).map(obj);
}

function teleportWorldOf(
  privates: Record<string, unknown>[],
  entityRef: string,
): Record<string, unknown> {
  const priv = privates.find((item) => obj(item.entityRef).entityRef === entityRef);
  if (!priv) throw new Error(`private not found: ${entityRef}`);
  const actions = arr(priv.privateActions).map(obj);
  const teleport = actions.find((action) => 'teleportAction' in action);
  if (!teleport) throw new Error(`teleport action not found: ${entityRef}`);
  return obj(obj(obj(obj(teleport).teleportAction).position).worldPosition);
}

function firstConditions(trigger: unknown): Record<string, unknown>[] {
  const groups = arr(obj(trigger).conditionGroups).map(obj);
  return arr(obj(groups[0]).conditions).map(obj);
}

const xml = readFileSync(
  new URL('../__fixtures__/xosc/synthetic-all-positions.xosc', import.meta.url),
  'utf8',
);

describe('importXosc - synthetic all positions fixture', () => {
  const result = importXosc(xml, {
    resolver: makeSyntheticResolver(),
    projString: UTM50N,
    filename: 'synthetic-all-positions.xosc',
  });
  const scenario = obj(result.document.scenario);
  const privates = privatesOf(scenario);

  it('reports version, header, parameters and scenarioObjects', () => {
    expect(result.xoscVersion).toBe('1.2');
    expect(result.document.id).toBe('synthetic-all-positions');
    expect(scenario.fileHeader).toMatchObject({
      revMajor: 1,
      revMinor: 2,
      description: 'Synthetic all-position fixture',
      author: 'test',
    });
    expect(scenario.parameterDeclarations).toEqual([
      { name: 'mapPath', value: 'maps/synthetic.xodr', parameterType: 'string' },
      { name: 'egoSpeed', value: '5.5', parameterType: 'double' },
      { name: 'worldX', value: '10', parameterType: 'double' },
      { name: 'roadS', value: '30', parameterType: 'double' },
    ]);
    expect(obj(obj(scenario.roadNetwork).logicFile).filepath).toBe('maps/synthetic.xodr');

    const objects = arr(obj(scenario.entities).scenarioObjects).map(obj);
    expect(objects.map((item) => item.name)).toEqual([
      'worldCar',
      'relWorld',
      'relObject',
      'roadCar',
      'relRoad',
      'laneCar',
      'relLane',
      'geoCar',
      'routeCar',
      'trajCar',
      'missingRoad',
    ]);
    expect(objects.map((item) => item.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const firstObject = obj(objects[0]);
    const worldVehicle = obj(obj(firstObject.entityObject).vehicle);
    expect(worldVehicle.vehicleCategory).toBe('car');
    expect(worldVehicle.properties).toEqual({
      properties: [{ name: 'type', value: 'simulation' }],
    });
  });

  it('builds autoCarInfo for the Ego entity', () => {
    const autoCarInfo = obj(scenario.autoCarInfo);
    expect(autoCarInfo.start).toEqual({ x: 0, y: 0, heading: 0 });
    expect(autoCarInfo.end).toEqual({ x: 20, y: 5 });
    expect(autoCarInfo.startVelocity).toBe(5.5);
    expect(autoCarInfo.routingRequest).toEqual({
      waypoint: [{ pose: { x: 0, y: 0 } }, { pose: { x: 10, y: 0 } }, { pose: { x: 20, y: 5 } }],
    });
  });

  it('converts every OpenSCENARIO position type into world coordinates', () => {
    expect(privates).toHaveLength(11);

    const world = teleportWorldOf(privates, 'worldCar');
    expect(world).toMatchObject({ x: 10, y: 20, z: 0.5, h: 0.25, p: 0.1 });

    const cos = Math.cos(0.25);
    const sin = Math.sin(0.25);
    const relWorld = teleportWorldOf(privates, 'relWorld');
    expect(Number(relWorld.x)).toBeCloseTo(10 + 10 * cos - 5 * sin, 6);
    expect(Number(relWorld.y)).toBeCloseTo(20 + 10 * sin + 5 * cos, 6);
    expect(Number(relWorld.h)).toBeCloseTo(0.75, 6);

    const relObject = teleportWorldOf(privates, 'relObject');
    expect(Number(relObject.x)).toBeCloseTo(10 - 5 * cos - 2 * sin, 6);
    expect(Number(relObject.y)).toBeCloseTo(20 - 5 * sin + 2 * cos, 6);
    expect(Number(relObject.h)).toBeCloseTo(0.25, 6);

    expect(teleportWorldOf(privates, 'roadCar')).toMatchObject({ x: 30, y: 1.5, h: 0 });
    expect(teleportWorldOf(privates, 'relRoad')).toMatchObject({ x: 40, y: 1, h: 0 });
    expect(teleportWorldOf(privates, 'laneCar')).toMatchObject({ x: 20, y: -2.8, h: 0 });
    const relLane = teleportWorldOf(privates, 'relLane');
    expect(relLane.x).toBe(25);
    expect(Number(relLane.y)).toBeCloseTo(0.3, 6);
    expect(relLane.h).toBe(0);
    expect(teleportWorldOf(privates, 'routeCar')).toMatchObject({ x: 70, y: 0, h: 0 });
    expect(teleportWorldOf(privates, 'trajCar')).toMatchObject({ x: 15, y: 1, h: 0 });

    const [expectedGeoX, expectedGeoY] = proj4(
      '+proj=longlat +datum=WGS84 +no_defs',
      UTM50N,
    ).forward([114.05, 22.55]);
    const geo = teleportWorldOf(privates, 'geoCar');
    expect(Number(geo.x)).toBeCloseTo(expectedGeoX, 5);
    expect(Number(geo.y)).toBeCloseTo(expectedGeoY, 5);
    expect(geo.z).toBe(12.5);
    expect(Number(geo.h)).toBeCloseTo(0.3, 6);

    expect(teleportWorldOf(privates, 'missingRoad')).toEqual({ x: 0, y: 0 });
  });

  it('maps stories, parameter scopes, actions and conditions', () => {
    const storyboard = obj(scenario.storyboard);
    const stories = arr(storyboard.stories).map(obj);
    expect(stories).toHaveLength(1);
    const story = obj(stories[0]);
    expect(story.name).toBe('mainStory');
    expect(story.parameterDeclarations).toEqual([
      { name: 'storySpeed', value: '4.0', parameterType: 'double' },
    ]);

    const act = obj(arr(story.acts)[0]);
    expect(act.name).toBe('mainAct');
    const actStart = firstConditions(act.startTrigger);
    expect(actStart).toHaveLength(1);
    expect(obj(actStart[0]).byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'equalTo', value: 0 },
    });
    const actStop = firstConditions(act.stopTrigger);
    expect(obj(actStop[0]).byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'greaterOrEqual', value: 50 },
    });

    const group = obj(arr(act.maneuverGroups)[0]);
    expect(group).toMatchObject({ name: 'mainGroup', maximumExecutionCount: 2 });
    expect(group.actors).toEqual({
      selectTriggeringEntities: false,
      entityRefs: [{ entityRef: 'worldCar' }, { entityRef: 'Ego' }],
    });

    const maneuver = obj(arr(group.maneuvers)[0]);
    expect(maneuver.name).toBe('mainManeuver');
    expect(maneuver.parameterDeclarations).toEqual([
      { name: 'maneuverSpeed', value: '7.5', parameterType: 'double' },
    ]);
    const events = arr(maneuver.events).map(obj);
    expect(events.map((item) => item.name)).toEqual([
      'speedEvent',
      'laneChangeEvent',
      'teleportEvent',
    ]);

    const speedEvent = obj(events[0]);
    expect(speedEvent).toMatchObject({ priority: 'overwrite', maximumExecutionCount: 1 });
    const speedAction = obj(
      obj(obj(obj(arr(speedEvent.actions)[0]).privateAction).longitudinalAction).speedAction,
    );
    expect(speedAction.speedActionDynamics).toEqual({
      dynamicsShape: 'linear',
      value: 2,
      dynamicsDimension: 'time',
    });
    expect(speedAction.speedActionTarget).toEqual({ absoluteTargetSpeed: { value: 7.5 } });

    const conditions = firstConditions(speedEvent.startTrigger);
    expect(conditions).toHaveLength(4);
    expect(conditions[0]).toMatchObject({
      name: 'relativeDistance',
      delay: 0,
      conditionEdge: 'rising',
    });
    const relativeByEntity = obj(obj(conditions[0]).byEntityCondition);
    expect(relativeByEntity.triggeringEntities).toEqual({
      triggeringEntitiesRule: 'any',
      entityRefs: [{ entityRef: 'worldCar' }],
    });
    expect(relativeByEntity.entityCondition).toEqual({
      relativeDistanceCondition: {
        entityRef: { entityRef: 'Ego' },
        relativeDistanceType: 'euclidianDistance',
        freespace: true,
        rule: 'lessThan',
        value: 40,
      },
    });
    expect(obj(conditions[1]).byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'greaterOrEqual', value: 3 },
    });
    const distanceByEntity = obj(obj(conditions[2]).byEntityCondition);
    expect(distanceByEntity.triggeringEntities).toEqual({
      triggeringEntitiesRule: 'all',
      entityRefs: [{ entityRef: 'worldCar' }],
    });
    expect(distanceByEntity.entityCondition).toEqual({
      distanceCondition: {
        position: { worldPosition: { x: 100, y: 0, h: 0 } },
        relativeDistanceType: 'longitudinal',
        freespace: false,
        rule: 'lessOrEqual',
        value: 50,
      },
    });
    const speedByEntity = obj(obj(conditions[3]).byEntityCondition);
    expect(speedByEntity.entityCondition).toEqual({
      speedCondition: { rule: 'greaterThan', value: 8.5, direction: 'longitudinal' },
    });

    const laneEvent = obj(events[1]);
    const laneChange = obj(
      obj(obj(obj(arr(laneEvent.actions)[0]).privateAction).lateralAction).laneChangeAction,
    );
    expect(laneChange).toMatchObject({ targetLaneOffset: 0.25 });
    expect(laneChange.laneChangeActionDynamics).toEqual({
      dynamicsShape: 'linear',
      value: 1.5,
      dynamicsDimension: 'time',
    });
    expect(laneChange.laneChangeTarget).toEqual({
      relativeTargetLane: { entityRef: { entityRef: 'worldCar' }, value: -1 },
    });
    expect(obj(firstConditions(laneEvent.startTrigger)[0]).byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'greaterOrEqual', value: 10 },
    });

    const teleportEvent = obj(events[2]);
    expect(teleportEvent.startTrigger).toBeUndefined();
    expect(obj(arr(teleportEvent.actions)[0]).privateAction).toEqual({
      teleportAction: { position: { worldPosition: { x: 1, y: 2, h: 0.1 } } },
    });
  });

  it('keeps StopTrigger and emits expected diagnostics', () => {
    const stopTrigger = obj(obj(scenario.storyboard).stopTrigger);
    const stopCondition = obj(firstConditions(stopTrigger)[0]);
    expect(stopCondition).toMatchObject({ name: 'end', conditionEdge: 'rising' });
    expect(stopCondition.byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'greaterOrEqual', value: 200 },
    });

    expect(result.diagnostics.some((item) => item.severity === 'error')).toBe(false);
    const codes = result.diagnostics.map((item) => item.code);
    expect(codes).toContain('TOLERATED_MINOR_VERSION');
    expect(codes).toContain('UNSUPPORTED_ELEMENT');
    expect(codes).toContain('UNSUPPORTED_CONDITION');
    expect(codes).toContain('UNRESOLVED_POSITION');
    expect(codes).not.toContain('DEFAULT_STOP_TRIGGER');
    expect(codes).not.toContain('UNKNOWN_PARAMETER');
    expect(
      result.diagnostics.some(
        (item) => item.code === 'UNSUPPORTED_ELEMENT' && item.path?.includes('UnknownElement'),
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (item) =>
          item.code === 'UNSUPPORTED_CONDITION' && item.path?.includes('TraveledDistanceCondition'),
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (item) =>
          item.code === 'UNSUPPORTED_CONDITION' && item.path?.includes('ParameterCondition'),
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (item) => item.code === 'UNRESOLVED_POSITION' && item.message.includes('MISSING'),
      ),
    ).toBe(true);
  });

  it('is loadable by tryParseScenario and serializable', () => {
    const parsed = tryParseScenario(result.document);
    expect(parsed).not.toBeNull();
    if (!parsed) return;
    expect(parsed.format).toBe('openscenario');
    expect(parsed.ego.start).toMatchObject({ x: 0, y: 0, h: 0 });
    expect(parsed.ego.end).toMatchObject({ x: 20, y: 5 });
    expect(parsed.ego.waypoints.map((point) => ({ x: point.x, y: point.y }))).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 5 },
    ]);
    expect(parsed.ego.startVelocity).toBe(5.5);
    expect(parsed.obstacles).toHaveLength(11);

    const worldCar = parsed.obstacles.find((obstacle) => obstacle.name === 'worldCar');
    expect(worldCar?.position).toMatchObject({ x: 10, y: 20, h: 0.25 });
    expect(worldCar?.events).toHaveLength(2);
    expect(worldCar?.events[0]?.action).toMatchObject({
      kind: 'speed',
      targetSpeed: 7.5,
      dynamicsDimension: 'time',
      dynamicsValue: 2,
    });
    expect(worldCar?.events[0]?.trigger).toMatchObject({
      kind: 'relativeDistance',
      value: 40,
      targetRef: 'Ego',
      relativeDistanceType: 'euclidianDistance',
    });
    expect(worldCar?.events[1]?.action).toMatchObject({
      kind: 'laneChange',
      relativeTargetLane: -1,
      targetRef: 'worldCar',
      dynamicsDimension: 'time',
      dynamicsValue: 1.5,
    });

    const missingRoad = parsed.obstacles.find((obstacle) => obstacle.name === 'missingRoad');
    expect(missingRoad?.position).toMatchObject({ x: 0, y: 0 });

    const serialized = serializeScenario(parsed);
    expect(obj(serialized.scenario).autoCarInfo).toBeDefined();
  });
});
