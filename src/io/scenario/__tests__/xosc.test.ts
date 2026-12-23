import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RoadNetworkResolver } from '@/io/opendrive/resolver';
import { isRecord } from '../detect';
import { tryParseScenario } from '../parse';
import { serializeScenario } from '../serialize';
import { importXosc } from '../xosc';

function obj(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('expected object');
  return value;
}

function arr(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('expected array');
  return value;
}

function makeCarlaResolver(): RoadNetworkResolver {
  return {
    hasRoad: (roadId) => roadId === '4',
    hasLane: (roadId, laneId) => roadId === '4' && laneId === -1,
    roadLength: (roadId) => (roadId === '4' ? 200 : null),
    resolveRoadPosition: (roadId, s, t) => (roadId === '4' ? { x: s, y: t, h: 0 } : null),
    resolveLanePosition: (roadId, laneId, s, offset = 0) =>
      roadId === '4' && laneId === -1 ? { x: s, y: -3 + offset, h: 0 } : null,
    worldToRoad: (x, y) => (x >= 0 && x <= 200 ? { roadId: '4', s: x, t: y, heading: 0 } : null),
    worldToLane: () => null,
  };
}

const carlaXml = readFileSync(
  new URL('../__fixtures__/xosc/FollowLeadingVehicle.xosc', import.meta.url),
  'utf8',
);

describe('importXosc - CARLA FollowLeadingVehicle.xosc', () => {
  const result = importXosc(carlaXml, {
    resolver: makeCarlaResolver(),
    filename: 'FollowLeadingVehicle.xosc',
  });
  const scenario = obj(result.document.scenario);

  it('reports version and wrapper metadata', () => {
    expect(result.xoscVersion).toBe('1.0');
    expect(result.document.id).toBe('FollowLeadingVehicle');
    expect(result.document.type).toBe('worldsim');
    expect(result.document.tags).toEqual([]);
    expect(result.document.descriptionEn).toBe('CARLA:FollowLeadingVehicle');
    expect(scenario.fileHeader).toMatchObject({
      revMajor: 1,
      revMinor: 0,
      description: 'CARLA:FollowLeadingVehicle',
      author: '',
    });
    expect(obj(obj(scenario.roadNetwork).logicFile).filepath).toBe('Town01');
  });

  it('maps ego to autoCarInfo and excludes it from scenarioObjects', () => {
    const autoCarInfo = obj(scenario.autoCarInfo);
    expect(autoCarInfo.start).toEqual({ x: 48.58, y: 2.75, heading: 0 });
    expect(autoCarInfo.end).toEqual({ x: 48.58, y: 2.75 });
    expect(autoCarInfo.startVelocity).toBe(0);
    expect(obj(autoCarInfo.routingRequest).waypoint).toEqual([]);

    const objects = arr(obj(scenario.entities).scenarioObjects).map(obj);
    expect(objects).toHaveLength(1);
    const adversary = obj(objects[0]);
    expect(adversary.name).toBe('adversary');
    expect(adversary.id).toBe(1);
    const entityObject = obj(adversary.entityObject);
    const vehicle = obj(entityObject.vehicle);
    expect(vehicle.name).toBe('vehicle.tesla.model3');
    expect(vehicle.vehicleCategory).toBe('car');
    expect(vehicle.boundingBox).toMatchObject({
      center: { x: 1.5, y: 0, z: 0.9 },
      dimensions: { length: 4.5, width: 2.1, height: 1.8 },
    });
    expect(vehicle.performance).toMatchObject({
      maxSpeed: 69.444,
      maxAcceleration: 200,
      maxDeceleration: 10,
    });
    expect(obj(vehicle.axles).frontAxle).toMatchObject({
      maxSteering: 0.5,
      wheelDiameter: 0.6,
      trackWidth: 1.8,
      positionX: 3.1,
      positionZ: 0.3,
    });
    expect(vehicle.properties).toEqual({
      properties: [
        { name: 'type', value: 'simulation' },
        { name: 'color', value: '255,0,0' },
      ],
    });
  });

  it('resolves RoadPosition and RelativeRoadPosition into init privates', () => {
    const storyboard = obj(scenario.storyboard);
    const privates = arr(obj(obj(obj(storyboard.init).actions)).privates).map(obj);
    expect(privates).toHaveLength(1);
    const firstPrivate = obj(privates[0]);
    expect(firstPrivate.entityRef).toEqual({ entityRef: 'adversary' });
    const privateActions = arr(firstPrivate.privateActions).map(obj);
    expect(privateActions).toHaveLength(1);
    const teleport = obj(obj(privateActions[0]).teleportAction);
    expect(obj(teleport.position).worldPosition).toEqual({ x: 98.58, y: 1.75, h: 0 });
  });

  it('maps stories, events, parameter substitution and supported conditions', () => {
    const storyboard = obj(scenario.storyboard);
    const stories = arr(storyboard.stories).map(obj);
    expect(stories).toHaveLength(1);
    const story = obj(stories[0]);
    expect(story.name).toBe('MyStory');
    const act = obj(arr(story.acts)[0]);
    expect(act.name).toBe('Behavior');

    const actStartTrigger = obj(act.startTrigger);
    const actStartConditions = arr(obj(arr(actStartTrigger.conditionGroups)[0]).conditions).map(
      obj,
    );
    expect(actStartConditions).toHaveLength(1);
    expect(obj(actStartConditions[0]).byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'equalTo', value: 0 },
    });
    expect(act.stopTrigger).toBeUndefined();

    const group = obj(arr(act.maneuverGroups)[0]);
    expect(group.name).toBe('ManeuverSequence');
    expect(group.maximumExecutionCount).toBe(1);
    expect(obj(group.actors).entityRefs).toEqual([{ entityRef: 'adversary' }]);

    const maneuver = obj(arr(group.maneuvers)[0]);
    expect(maneuver.name).toBe('FollowLeadingVehicleManeuver');
    const events = arr(maneuver.events).map(obj);
    expect(events).toHaveLength(2);

    const firstEvent = obj(events[0]);
    expect(firstEvent.name).toBe('LeadingVehicleKeepsVelocity');
    expect(firstEvent.priority).toBe('overwrite');
    const firstAction = obj(arr(firstEvent.actions)[0]);
    expect(firstAction.name).toBe('LeadingVehicleKeepsVelocity');
    const firstSpeed = obj(obj(obj(obj(firstAction.privateAction).longitudinalAction).speedAction));
    expect(firstSpeed.speedActionTarget).toEqual({ absoluteTargetSpeed: { value: 2 } });
    expect(firstSpeed.speedActionDynamics).toEqual({
      dynamicsShape: 'step',
      value: 20,
      dynamicsDimension: 'distance',
    });

    const firstCondition = obj(
      arr(obj(arr(obj(firstEvent.startTrigger).conditionGroups)[0]).conditions)[0],
    );
    expect(firstCondition).toMatchObject({
      name: 'StartConditionLeadingVehicleKeepsVelocity',
      delay: 0,
      conditionEdge: 'rising',
    });
    const byEntity = obj(firstCondition.byEntityCondition);
    expect(byEntity.triggeringEntities).toEqual({
      triggeringEntitiesRule: 'any',
      entityRefs: [{ entityRef: 'Ego' }],
    });
    expect(byEntity.entityCondition).toEqual({
      relativeDistanceCondition: {
        entityRef: { entityRef: 'adversary' },
        relativeDistanceType: 'longitudinal',
        freespace: true,
        rule: 'lessThan',
        value: 40,
      },
    });

    const secondEvent = obj(events[1]);
    expect(secondEvent.name).toBe('LeadingVehicleWaits');
    expect(secondEvent.startTrigger).toBeUndefined();
    const secondSpeed = obj(
      obj(obj(obj(obj(arr(secondEvent.actions)[0]).privateAction).longitudinalAction).speedAction),
    );
    expect(secondSpeed.speedActionTarget).toEqual({ absoluteTargetSpeed: { value: 0 } });
  });

  it('defaults StopTrigger to simulationTime 120 with diagnostics', () => {
    const stopTrigger = obj(obj(scenario.storyboard).stopTrigger);
    const conditions = arr(obj(arr(stopTrigger.conditionGroups)[0]).conditions).map(obj);
    expect(conditions).toHaveLength(1);
    const stopCondition = obj(conditions[0]);
    expect(stopCondition).toMatchObject({ conditionEdge: 'none', name: 'end' });
    expect(stopCondition.byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'greaterOrEqual', value: 120 },
    });

    expect(result.diagnostics.some((item) => item.severity === 'error')).toBe(false);
    const codes = new Set(result.diagnostics.map((item) => item.code));
    expect(codes.has('UNSUPPORTED_ELEMENT')).toBe(true);
    expect(codes.has('UNSUPPORTED_CONDITION')).toBe(true);
    expect(codes.has('DEFAULT_STOP_TRIGGER')).toBe(true);
    expect(codes.has('IGNORED_ELEMENT')).toBe(true);
    expect(
      result.diagnostics.some(
        (item) =>
          item.code === 'UNSUPPORTED_CONDITION' && item.path?.includes('Storyboard/StopTrigger'),
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (item) => item.code === 'UNSUPPORTED_ELEMENT' && item.path?.includes('ControllerAction'),
      ),
    ).toBe(true);
  });

  it('can be loaded by tryParseScenario and serialized', () => {
    const parsed = tryParseScenario(result.document);
    expect(parsed).not.toBeNull();
    if (!parsed) return;
    expect(parsed.format).toBe('openscenario');
    expect(parsed.meta.mapDir).toBe('Town01');
    expect(parsed.meta.simulatorTime).toBe(120);
    expect(parsed.ego.start).toMatchObject({ x: 48.58, y: 2.75, h: 0 });
    expect(parsed.ego.startVelocity).toBe(0);
    expect(parsed.obstacles).toHaveLength(1);

    const obstacle = parsed.obstacles[0];
    expect(obstacle).toBeDefined();
    if (!obstacle) return;
    expect(obstacle.name).toBe('adversary');
    expect(obstacle.kind).toBe('vehicle');
    expect(obstacle.position).toMatchObject({ x: 98.58, y: 1.75, h: 0 });
    expect(obstacle.initialSpeed).toBe(0);
    expect(obstacle.events).toHaveLength(2);
    expect(obstacle.events[0]?.action).toMatchObject({
      kind: 'speed',
      targetSpeed: 2,
      dynamicsShape: 'linear',
      dynamicsDimension: 'distance',
      dynamicsValue: 20,
    });
    expect(obstacle.events[0]?.trigger).toMatchObject({
      kind: 'relativeDistance',
      value: 40,
      targetRef: 'adversary',
      relativeDistanceType: 'longitudinal',
    });
    expect(obstacle.events[1]?.action).toMatchObject({
      kind: 'speed',
      targetSpeed: 0,
      dynamicsDimension: 'time',
      dynamicsValue: 10,
    });
    expect(obstacle.events[1]?.trigger).toBeNull();

    const serialized = serializeScenario(parsed);
    expect(obj(serialized.scenario).autoCarInfo).toBeDefined();
  });
});

describe('importXosc - tolerance and failure modes', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OpenSCENARIO>
  <FileHeader revMajor="1" revMinor="0" date="2026-01-01T00:00:00" description="property ego" author="tester"/>
  <RoadNetwork><LogicFile filepath="maps/property-ego"/></RoadNetwork>
  <Bogus/>
  <Entities>
    <ScenarioObject name="AV">
      <Vehicle name="av.model" vehicleCategory="car">
        <BoundingBox><Dimensions length="4" width="2" height="1.5"/></BoundingBox>
        <Properties><Property name="type" value="ego_vehicle"/></Properties>
      </Vehicle>
    </ScenarioObject>
    <ScenarioObject name="other">
      <Vehicle name="other.model" vehicleCategory="car">
        <BoundingBox><Dimensions length="4" width="2" height="1.5"/></BoundingBox>
      </Vehicle>
    </ScenarioObject>
    <ScenarioObject name="geoNoProj">
      <Vehicle name="geo.model" vehicleCategory="car">
        <BoundingBox><Dimensions length="4" width="2" height="1.5"/></BoundingBox>
      </Vehicle>
    </ScenarioObject>
  </Entities>
  <Storyboard>
    <Init>
      <Actions>
        <Private entityRef="AV">
          <PrivateAction>
            <TeleportAction><Position><WorldPosition x="1" y="2" h="0.5"/></Position></TeleportAction>
          </PrivateAction>
        </Private>
        <Private entityRef="other">
          <PrivateAction>
            <TeleportAction><Position><RoadPosition roadId="R9" s="1" t="0"/></Position></TeleportAction>
          </PrivateAction>
        </Private>
        <Private entityRef="geoNoProj">
          <PrivateAction>
            <TeleportAction><Position><GeoPosition longitude="114.05" latitude="22.55"/></Position></TeleportAction>
          </PrivateAction>
        </Private>
      </Actions>
    </Init>
  </Storyboard>
</OpenSCENARIO>`;

  it('detects ego by property, warns on unresolved positions and defaults StopTrigger', () => {
    const result = importXosc(xml, { filename: 'property-ego.xosc' });
    const scenario = obj(result.document.scenario);
    expect(obj(scenario.autoCarInfo).start).toEqual({ x: 1, y: 2, heading: 0.5 });
    const objects = arr(obj(scenario.entities).scenarioObjects).map(obj);
    expect(objects.map((item) => item.name)).toEqual(['other', 'geoNoProj']);

    const privates = arr(obj(obj(obj(obj(scenario.storyboard).init).actions)).privates).map(obj);
    const otherPrivate = privates.find((item) => obj(item.entityRef).entityRef === 'other');
    const otherTeleport = obj(
      obj(obj(obj(arr(obj(otherPrivate).privateActions)[0]).teleportAction).position),
    );
    expect(otherTeleport.worldPosition).toEqual({ x: 0, y: 0 });

    const geoPrivate = privates.find((item) => obj(item.entityRef).entityRef === 'geoNoProj');
    const geoTeleport = obj(
      obj(obj(obj(arr(obj(geoPrivate).privateActions)[0]).teleportAction).position),
    );
    expect(geoTeleport.worldPosition).toEqual({ x: 0, y: 0 });

    const unresolved = result.diagnostics.filter((item) => item.code === 'UNRESOLVED_POSITION');
    expect(unresolved.length).toBeGreaterThanOrEqual(2);
    expect(unresolved.some((item) => item.message.includes('R9'))).toBe(true);
    expect(unresolved.some((item) => item.message.includes('projString'))).toBe(true);
    expect(
      result.diagnostics.some(
        (item) => item.code === 'UNSUPPORTED_ELEMENT' && item.path === 'OpenSCENARIO/Bogus',
      ),
    ).toBe(true);
    expect(result.diagnostics.some((item) => item.code === 'DEFAULT_STOP_TRIGGER')).toBe(true);
    const stopTrigger = obj(obj(scenario.storyboard).stopTrigger);
    const stopCondition = obj(arr(obj(arr(stopTrigger.conditionGroups)[0]).conditions)[0]);
    expect(stopCondition.byValueCondition).toEqual({
      simulationTimeCondition: { rule: 'greaterOrEqual', value: 120 },
    });
    expect(tryParseScenario(result.document)).not.toBeNull();
  });

  it('never throws on malformed or non-OpenSCENARIO XML', () => {
    const broken = importXosc('<OpenSCENARIO><Entities>', {});
    expect(broken.diagnostics.some((item) => item.severity === 'error')).toBe(true);
    expect(broken.xoscVersion).toBe('1.0');
    expect(obj(broken.document.scenario).storyboard).toBeDefined();

    const wrongRoot = importXosc('<NotOpenScenario/>', {});
    expect(wrongRoot.diagnostics.some((item) => item.severity === 'error')).toBe(true);
    expect(tryParseScenario(wrongRoot.document)).not.toBeNull();
  });
});
