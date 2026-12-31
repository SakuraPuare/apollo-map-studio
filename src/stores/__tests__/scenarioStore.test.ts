import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SCENARIO_HISTORY_LIMIT, useScenarioStore } from '../scenarioStore';
import { useSceneToolStore, isPlaceTool, PLACE_TOOL_KIND } from '../sceneToolStore';
import { isRecord } from '@/io/scenario/detect';
import { parseScenario } from '@/io/scenario/parse';
import { serializeScenario } from '@/io/scenario/serialize';
import { getValueAtPath, validateApolloScenarioFile } from '@/io/scenario/schema';
import {
  makeBlankScenario,
  makeEvent,
  makeObstacle,
  makeTrafficLight,
  nextApolloId,
} from '@/io/scenario/factory';
import type { ScenarioSession } from '../scenarioStore';
import type { ScenarioDoc } from '@/types/scenario';

function freshDoc() {
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
  });
  useScenarioStore.temporal.getState().clear();
  useScenarioStore.getState().newScenario('openscenario', { mapDir: 'm/x' });
  return useScenarioStore.getState();
}

const active = () => {
  const s = useScenarioStore.getState();
  return s.current!.doc;
};

function doc(format: ScenarioDoc['format'] = 'openscenario', mapDir = 'm/x'): ScenarioDoc {
  return makeBlankScenario(format, { mapDir });
}

function loadEntry(key: string, filename = `${key}.json`, scenarioDoc = doc()): ScenarioSession {
  return { key, filename, doc: scenarioDoc };
}

describe('scenarioStore: authoring actions', () => {
  beforeEach(() => freshDoc());

  it('addObstacle appends and auto-selects', () => {
    const doc = active();
    const ob = makeObstacle('vehicle', { x: 1, y: 2 }, nextApolloId(doc));
    useScenarioStore.getState().addObstacle(ob);
    expect(active().obstacles).toHaveLength(1);
    expect(useScenarioStore.getState().selectedObstacleUid).toBe(ob.uid);
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');
  });

  it('nextApolloId increments past existing ids', () => {
    const s = useScenarioStore.getState();
    const id1 = nextApolloId(active());
    s.addObstacle(makeObstacle('vehicle', { x: 0, y: 0 }, id1));
    const id2 = nextApolloId(active());
    expect(id2).toBeGreaterThan(id1);
  });

  it('removeObstacle clears selection when the removed one was selected', () => {
    const doc = active();
    const ob = makeObstacle('pedestrian', { x: 0, y: 0 }, nextApolloId(doc));
    const s = useScenarioStore.getState();
    s.addObstacle(ob);
    s.removeObstacle(ob.uid);
    expect(active().obstacles).toHaveLength(0);
    expect(useScenarioStore.getState().selectedObstacleUid).toBeNull();
    expect(useScenarioStore.getState().selectedKind).toBeNull();
  });

  it('addTrafficLight + selectTrafficLight + update + remove', () => {
    const s = useScenarioStore.getState();
    const tl = makeTrafficLight({ x: 5, y: 6 }, 'Sig_1');
    s.addTrafficLight(tl);
    expect(active().trafficLights).toHaveLength(1);
    s.selectTrafficLight(tl.uid);
    expect(useScenarioStore.getState().selectedKind).toBe('trafficLight');
    s.updateTrafficLight(tl.uid, { initialColor: 'GREEN' });
    expect(active().trafficLights[0]!.initialColor).toBe('GREEN');
    s.removeTrafficLight(tl.uid);
    expect(active().trafficLights).toHaveLength(0);
  });

  it('ego: setEgoPoint, addEgoWaypoint, update/remove waypoint', () => {
    const s = useScenarioStore.getState();
    s.setEgoPoint('start', { x: 10, y: 20, h: 0.5 });
    expect(active().ego.start).toMatchObject({ x: 10, y: 20, h: 0.5 });
    s.setEgoPoint('end', { x: 30, y: 40 });
    expect(active().ego.end).toMatchObject({ x: 30, y: 40 });
    s.addEgoWaypoint({ x: 1, y: 1 });
    s.addEgoWaypoint({ x: 2, y: 2 });
    expect(active().ego.waypoints).toHaveLength(2);
    expect(active().ego.waypoints).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ]);
    s.updateEgoWaypoint(0, { x: 9, y: 9 });
    expect(active().ego.waypoints[0]).toMatchObject({ x: 9, y: 9 });
    s.removeEgoWaypoint(0);
    expect(active().ego.waypoints).toHaveLength(1);
    expect(active().ego.waypoints[0]).toMatchObject({ x: 2, y: 2 });
  });

  it('keeps routingRequest waypoint endpoints in sync with ego start/end', () => {
    const s = useScenarioStore.getState();
    s.setEgoPoint('start', { x: 0, y: 0, h: 0 });
    s.setEgoPoint('end', { x: 10, y: 0 });
    s.setEgoWaypoints([
      { x: 0, y: 0 },
      { x: 5, y: 5 },
      { x: 10, y: 0 },
    ]);

    s.setEgoPoint('start', { x: 1, y: 1, h: 0.5 });
    expect(active().ego.waypoints[0]).toMatchObject({ x: 1, y: 1 });
    expect(active().ego.waypoints[0]!.h).toBeUndefined();

    s.setEgoPoint('end', { x: 11, y: 0 });
    expect(active().ego.waypoints.at(-1)).toMatchObject({ x: 11, y: 0 });

    // Editing the last/first route node also moves end/start.
    s.updateEgoWaypoint(2, { x: 12, y: 2 });
    expect(active().ego.end).toMatchObject({ x: 12, y: 2 });
    s.updateEgoWaypoint(1, { x: 6, y: 6 });
    expect(active().ego.waypoints[1]).toMatchObject({ x: 6, y: 6 });
    expect(active().ego.start).toMatchObject({ x: 1, y: 1, h: 0.5 });

    // New via point goes before the end node; endpoints cannot be removed.
    s.addEgoWaypoint({ x: 7, y: 7 });
    expect(active().ego.waypoints.map((p) => [p.x, p.y])).toEqual([
      [1, 1],
      [6, 6],
      [7, 7],
      [12, 2],
    ]);
    s.removeEgoWaypoint(0);
    expect(active().ego.waypoints).toHaveLength(4);
    s.removeEgoWaypoint(1);
    expect(active().ego.waypoints.map((p) => [p.x, p.y])).toEqual([
      [1, 1],
      [7, 7],
      [12, 2],
    ]);
  });

  it('selectEgo sets kind and clears other selections', () => {
    const s = useScenarioStore.getState();
    const tl = makeTrafficLight({ x: 0, y: 0 });
    s.addTrafficLight(tl);
    s.selectTrafficLight(tl.uid);
    s.selectEgo();
    expect(useScenarioStore.getState().selectedKind).toBe('ego');
    expect(useScenarioStore.getState().selectedTrafficLightUid).toBeNull();
  });

  it('undo reverts an addObstacle', () => {
    const doc = active();
    const s = useScenarioStore.getState();
    s.addObstacle(makeObstacle('vehicle', { x: 0, y: 0 }, nextApolloId(doc)));
    expect(active().obstacles).toHaveLength(1);
    useScenarioStore.temporal.getState().undo();
    expect(active().obstacles).toHaveLength(0);
  });
});

describe('scenarioStore: session actions and selection', () => {
  beforeEach(() => {
    useScenarioStore.setState({
      current: null,
      projString: null,
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
    });
    useScenarioStore.temporal.getState().clear();
  });

  it('replaces the single current scenario on open and closes it cleanly', () => {
    const s = useScenarioStore.getState();
    const first = loadEntry('a', 'a.json');
    const second = loadEntry('b', 'b.json');

    s.openScenario({ ...first, dirty: true });
    expect(useScenarioStore.getState().current).toMatchObject({
      key: 'a',
      filename: 'a.json',
      dirty: false,
    });

    s.openScenario(second);
    expect(useScenarioStore.getState().current?.key).toBe('b');
    expect(useScenarioStore.getState().current?.filename).toBe('b.json');

    s.openScenario({ ...first, filename: 'a-replaced.json' });
    expect(useScenarioStore.getState().current).toMatchObject({
      key: 'a',
      filename: 'a-replaced.json',
    });

    s.closeScenario();
    expect(useScenarioStore.getState().current).toBeNull();
  });

  it('sets projection independently and preserves it when closing the scenario', () => {
    const s = useScenarioStore.getState();
    s.setProjString('+proj=utm +zone=50');
    s.openScenario(loadEntry('a'));
    s.closeScenario();

    expect(useScenarioStore.getState().current).toBeNull();
    expect(useScenarioStore.getState().projString).toBe('+proj=utm +zone=50');
  });

  it('clears selection when opening or closing a scenario', () => {
    const s = useScenarioStore.getState();
    s.openScenario(loadEntry('a'));
    s.selectObstacle('ob-1');
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');

    s.openScenario(loadEntry('b'));
    expect(useScenarioStore.getState().selectedKind).toBeNull();

    s.selectTrafficLight('tl-1');
    s.closeScenario();
    expect(useScenarioStore.getState().selectedTrafficLightUid).toBeNull();
    expect(useScenarioStore.getState().selectedKind).toBeNull();
  });

  it('switches selection kind consistently', () => {
    const s = useScenarioStore.getState();
    s.selectObstacle('ob-1');
    expect(useScenarioStore.getState()).toMatchObject({
      selectedObstacleUid: 'ob-1',
      selectedTrafficLightUid: null,
      selectedKind: 'obstacle',
    });

    s.selectTrafficLight('tl-1');
    expect(useScenarioStore.getState()).toMatchObject({
      selectedObstacleUid: null,
      selectedTrafficLightUid: 'tl-1',
      selectedKind: 'trafficLight',
    });

    s.selectObstacle(null);
    expect(useScenarioStore.getState().selectedKind).toBeNull();

    s.selectTrafficLight(null);
    expect(useScenarioStore.getState().selectedKind).toBeNull();
  });

  it('clears every selection kind via clearSelection and is idempotent', () => {
    const s = useScenarioStore.getState();
    s.selectObstacle('ob-1');
    s.clearSelection();
    expect(useScenarioStore.getState()).toMatchObject({
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
    });

    s.selectTrafficLight('tl-1');
    s.clearSelection();
    expect(useScenarioStore.getState()).toMatchObject({
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
    });

    s.selectEgo();
    s.clearSelection();
    expect(useScenarioStore.getState()).toMatchObject({
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
    });

    s.clearSelection();
    expect(useScenarioStore.getState().selectedKind).toBeNull();
  });

  it('creates a named blank scenario and replaces the current one', () => {
    const s = useScenarioStore.getState();
    s.openScenario(loadEntry('previous', 'previous.json'));

    s.newScenario('classic', { filename: 'new-classic.json', mapDir: 'maps/demo' });

    const state = useScenarioStore.getState();
    expect(state.current).not.toBeNull();
    expect(state.current!.filename).toBe('new-classic.json');
    expect(state.current!.doc.format).toBe('classic');
    expect(state.current!.doc.meta.mapDir).toBe('maps/demo');
    expect(state.current!.key).not.toBe('previous');
    expect(state.current!.dirty).toBe(true);
  });
});

describe('scenarioStore: current document routing and edit guards', () => {
  beforeEach(() => {
    useScenarioStore.setState({
      current: null,
      projString: null,
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
    });
    useScenarioStore.temporal.getState().clear();
  });

  it('replaces the current document and routes edits to the new one', () => {
    const first = loadEntry('a');
    const second = loadEntry('b');
    useScenarioStore.getState().openScenario(first);
    useScenarioStore.getState().openScenario(second);

    const initialSecondDoc = useScenarioStore.getState().current!.doc;
    const ob = makeObstacle('vehicle', { x: 1, y: 2 }, nextApolloId(initialSecondDoc));
    useScenarioStore.getState().addObstacle(ob);
    useScenarioStore.getState().updateObstaclePosition(ob.uid, { x: 5, y: 6, h: 0.25 });
    useScenarioStore.getState().updateObstacle(ob.uid, { initialSpeed: 7 });

    expect(first.doc.obstacles).toHaveLength(0);
    const secondDoc = useScenarioStore.getState().current!.doc;
    expect(secondDoc.obstacles[0]).toMatchObject({
      uid: ob.uid,
      initialSpeed: 7,
      position: { x: 5, y: 6, h: 0.25 },
    });
  });

  it('leaves state unchanged when edit actions run without a current document or with invalid ids', () => {
    const s = useScenarioStore.getState();
    s.addObstacle(makeObstacle('vehicle', { x: 0, y: 0 }, 1));
    s.addTrafficLight(makeTrafficLight({ x: 0, y: 0 }, 'Sig_1'));
    s.updateEgo({ startVelocity: 4 });
    s.setEgoPoint('end', { x: 1, y: 1 });
    s.addEgoWaypoint({ x: 2, y: 2 });
    s.updateObstacle('missing', { initialSpeed: 9 });
    s.removeObstacle('missing');
    s.updateTrafficLight('missing', { initialColor: 'RED' });
    s.removeTrafficLight('missing');
    s.addTrajectoryVertex('missing', { x: 1, y: 1 });
    s.updateTrajectoryVertex('missing', 0, { x: 2, y: 2 });
    s.removeTrajectoryVertex('missing', 0);
    s.addEvent('missing', makeEvent());
    s.updateEvent('missing', 0, { name: 'x' });
    s.removeEvent('missing', 0);

    expect(useScenarioStore.getState().current).toBeNull();

    s.openScenario(loadEntry('a'));
    const before = structuredClone(active());
    s.updateEgoWaypoint(10, { x: 1, y: 1 });
    s.removeEgoWaypoint(-1);
    expect(active()).toEqual(before);
  });

  it('updates ego fields and traffic light selection clearing', () => {
    useScenarioStore.getState().openScenario(loadEntry('a'));
    const s = useScenarioStore.getState();
    const tl = makeTrafficLight({ x: 5, y: 6 }, 'Sig_1');

    s.updateEgo({ startVelocity: 3, startAcceleration: 0.5 });
    s.setEgoPoint('end', { x: 10, y: 20 });
    expect(active().ego).toMatchObject({
      startVelocity: 3,
      startAcceleration: 0.5,
      end: { x: 10, y: 20 },
    });

    s.addTrafficLight(tl);
    expect(useScenarioStore.getState().selectedKind).toBe('trafficLight');
    s.removeTrafficLight(tl.uid);
    expect(useScenarioStore.getState().selectedKind).toBeNull();
  });

  it('does not clear obstacle selection when removing a different obstacle', () => {
    useScenarioStore.getState().openScenario(loadEntry('a'));
    const doc = active();
    const selected = makeObstacle('vehicle', { x: 0, y: 0 }, nextApolloId(doc));
    const other = makeObstacle('pedestrian', { x: 1, y: 1 }, nextApolloId(doc));
    const s = useScenarioStore.getState();

    s.addObstacle(selected);
    s.addObstacle(other);
    s.selectObstacle(selected.uid);
    s.removeObstacle(other.uid);

    expect(useScenarioStore.getState().selectedObstacleUid).toBe(selected.uid);
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');
  });
});

describe('scenarioStore: trajectory, events, and history', () => {
  beforeEach(() => freshDoc());

  function addObstacleToActive() {
    const scenarioDoc = active();
    const ob = makeObstacle('vehicle', { x: 0, y: 0 }, nextApolloId(scenarioDoc));
    useScenarioStore.getState().addObstacle(ob);
    return ob;
  }

  it('syncs obstacle moving state as trajectory vertices cross the moving threshold', () => {
    const ob = addObstacleToActive();
    const s = useScenarioStore.getState();

    s.addTrajectoryVertex(ob.uid, { x: 1, y: 1 });
    expect(active().obstacles[0]).toMatchObject({ moving: false, trajectory: [{ x: 1, y: 1 }] });

    s.addTrajectoryVertex(ob.uid, { x: 2, y: 2, speed: 3 });
    expect(active().obstacles[0]!.moving).toBe(true);

    s.updateTrajectoryVertex(ob.uid, 1, { x: 3, y: 4, h: 0.1 });
    expect(active().obstacles[0]!.trajectory[1]).toMatchObject({ x: 3, y: 4, h: 0.1 });

    s.removeTrajectoryVertex(ob.uid, 1);
    expect(active().obstacles[0]).toMatchObject({ moving: false, trajectory: [{ x: 1, y: 1 }] });
  });

  it('adds, patches, removes events, and ignores invalid event indices', () => {
    const ob = addObstacleToActive();
    const s = useScenarioStore.getState();
    const ev = makeEvent();

    s.addEvent(ob.uid, ev);
    expect(active().obstacles[0]!.events).toHaveLength(1);

    s.updateEvent(ob.uid, 0, {
      name: 'slow down',
      action: {
        kind: 'laneChange',
        relativeTargetLane: -1,
        dynamicsDimension: 'time',
        dynamicsValue: 2,
      },
    });
    expect(active().obstacles[0]!.events[0]).toMatchObject({
      name: 'slow down',
      action: { kind: 'laneChange', relativeTargetLane: -1 },
    });

    const beforeInvalidPatch = structuredClone(active().obstacles[0]!.events);
    s.updateEvent(ob.uid, 10, { name: 'ignored' });
    s.removeEvent(ob.uid, -1);
    expect(active().obstacles[0]!.events).toEqual(beforeInvalidPatch);

    s.removeEvent(ob.uid, 0);
    expect(active().obstacles[0]!.events).toEqual([]);
  });

  it('undoes and redoes document edits while leaving projection and selection out of history', () => {
    const s = useScenarioStore.getState();
    s.setProjString('proj-a');
    const ob = addObstacleToActive();
    s.selectObstacle(ob.uid);
    s.updateObstacle(ob.uid, { initialSpeed: 12 });

    expect(active().obstacles[0]!.initialSpeed).toBe(12);
    useScenarioStore.temporal.getState().undo();
    expect(active().obstacles[0]!.initialSpeed).toBe(0);
    expect(useScenarioStore.getState().projString).toBe('proj-a');
    expect(useScenarioStore.getState().selectedObstacleUid).toBe(ob.uid);

    useScenarioStore.temporal.getState().redo();
    expect(active().obstacles[0]!.initialSpeed).toBe(12);
  });

  it('clears redo history when a new action follows undo', () => {
    const ob = addObstacleToActive();
    const s = useScenarioStore.getState();
    s.updateObstacle(ob.uid, { initialSpeed: 1 });
    s.updateObstacle(ob.uid, { initialSpeed: 2 });

    useScenarioStore.temporal.getState().undo();
    expect(active().obstacles[0]!.initialSpeed).toBe(1);
    s.updateObstacle(ob.uid, { initialSpeed: 3 });
    useScenarioStore.temporal.getState().redo();

    expect(active().obstacles[0]!.initialSpeed).toBe(3);
  });
});

describe('scenarioStore: document-only undo history', () => {
  beforeEach(() => {
    freshDoc();
    useScenarioStore.temporal.getState().clear();
  });

  const pastCount = () => useScenarioStore.temporal.getState().pastStates.length;

  function addVehicle() {
    const ob = makeObstacle('vehicle', { x: 0, y: 0 }, nextApolloId(active()));
    useScenarioStore.getState().addObstacle(ob);
    return ob;
  }

  it('ignores selection, notices, and saved-flag updates', () => {
    const ob = addVehicle();
    useScenarioStore.temporal.getState().clear();
    const s = useScenarioStore.getState();

    s.selectObstacle(ob.uid);
    s.selectTrafficLight('missing-light');
    s.selectEgo();
    s.clearSelection();
    s.setNotice('saved notice');
    s.markCurrentSaved();

    expect(pastCount()).toBe(0);
  });

  it('does not record no-op or rejected document edits', () => {
    const ob = addVehicle();
    const other = makeObstacle('vehicle', { x: 5, y: 5 }, nextApolloId(active()));
    useScenarioStore.getState().addObstacle(other);
    useScenarioStore.temporal.getState().clear();
    const s = useScenarioStore.getState();

    s.updateObstacle(ob.uid, { initialSpeed: ob.initialSpeed });
    s.updateObstacle(ob.uid, { name: '' });
    s.updateObstacle(ob.uid, { apolloId: -1 });
    s.updateObstacle(ob.uid, { name: other.name });

    expect(pastCount()).toBe(0);
  });

  it('records one entry per field edit and undo skips selection changes', () => {
    const ob = addVehicle();
    useScenarioStore.temporal.getState().clear();
    const s = useScenarioStore.getState();

    s.selectEgo();
    s.updateObstacle(ob.uid, { initialSpeed: 1 });
    s.updateObstacle(ob.uid, { initialSpeed: 2 });
    s.selectEgo();

    expect(pastCount()).toBe(2);
    useScenarioStore.temporal.getState().undo();
    expect(active().obstacles[0]!.initialSpeed).toBe(1);
    useScenarioStore.temporal.getState().undo();
    expect(active().obstacles[0]!.initialSpeed).toBe(ob.initialSpeed);
    useScenarioStore.temporal.getState().redo();
    expect(active().obstacles[0]!.initialSpeed).toBe(1);
  });

  it('prunes selection when undo removes the selected entity', () => {
    const ob = addVehicle();
    expect(useScenarioStore.getState().selectedObstacleUid).toBe(ob.uid);

    useScenarioStore.temporal.getState().undo();

    expect(active().obstacles).toHaveLength(0);
    expect(useScenarioStore.getState().selectedObstacleUid).toBeNull();
    expect(useScenarioStore.getState().selectedKind).toBeNull();
  });

  it('retains at most the history limit and drops the oldest entries', () => {
    const ob = addVehicle();
    useScenarioStore.temporal.getState().clear();
    const s = useScenarioStore.getState();
    const total = SCENARIO_HISTORY_LIMIT + 3;

    for (let i = 1; i <= total; i += 1) {
      s.updateObstacle(ob.uid, { initialSpeed: i });
    }

    expect(pastCount()).toBe(SCENARIO_HISTORY_LIMIT);
    useScenarioStore.temporal.getState().undo(SCENARIO_HISTORY_LIMIT);
    const oldestRetained = total - SCENARIO_HISTORY_LIMIT;
    expect(active().obstacles[0]!.initialSpeed).toBe(oldestRetained);
    expect(pastCount()).toBe(0);
    useScenarioStore.temporal.getState().undo();
    expect(active().obstacles[0]!.initialSpeed).toBe(oldestRetained);
  });
});

describe('scenarioStore: raw document editing and sync', () => {
  beforeEach(() => freshDoc());

  function addVehicle(x = 1, y = 2) {
    const ob = makeObstacle('vehicle', { x, y, h: 0 }, nextApolloId(active()));
    useScenarioStore.getState().addObstacle(ob);
    return ob;
  }

  it('setDocumentValue updates raw and re-derives normalized obstacle fields', () => {
    const ob = addVehicle();
    const doc = active();
    const privateIndex = doc.obstacles[0]!.ref?.privateIndex;
    expect(typeof privateIndex).toBe('number');
    const path = [
      'scenario',
      'storyboard',
      'init',
      'actions',
      'privates',
      privateIndex!,
      'privateActions',
      0,
      'teleportAction',
      'position',
      'worldPosition',
      'x',
    ];
    useScenarioStore.getState().setDocumentValue(path, 42);
    expect(active().obstacles[0]!.position.x).toBe(42);
    expect(active().obstacles[0]!.uid).toBe(ob.uid);
    expect(getValueAtPath(active().raw, path)).toBe(42);
  });

  it('raw ego edit updates normalized ego and preserves selected obstacle uid', () => {
    const ob = addVehicle();
    const s = useScenarioStore.getState();
    s.selectObstacle(ob.uid);
    s.setDocumentValue(['scenario', 'autoCarInfo', 'start'], { x: 0, y: 0 });
    s.setDocumentValue(['scenario', 'autoCarInfo', 'start', 'x'], 123);
    expect(active().ego.start!.x).toBe(123);
    expect(active().obstacles[0]!.uid).toBe(ob.uid);
    expect(useScenarioStore.getState().selectedObstacleUid).toBe(ob.uid);
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');
  });

  it('semantic edits write through to raw and re-serialize identically', () => {
    const ob = addVehicle();
    const s = useScenarioStore.getState();
    s.updateObstaclePosition(ob.uid, { x: 7, y: 8, h: 0.5 });
    s.updateObstacle(ob.uid, { initialSpeed: 9 });
    s.setEgoPoint('start', { x: 1, y: 2, h: 0.5 });
    const doc = active();
    const privateIndex = doc.obstacles[0]!.ref!.privateIndex!;
    const base = ['scenario', 'storyboard', 'init', 'actions', 'privates', privateIndex];
    expect(
      getValueAtPath(doc.raw, [
        ...base,
        'privateActions',
        0,
        'teleportAction',
        'position',
        'worldPosition',
        'x',
      ]),
    ).toBe(7);
    expect(
      getValueAtPath(doc.raw, [
        ...base,
        'privateActions',
        0,
        'teleportAction',
        'position',
        'worldPosition',
        'h',
      ]),
    ).toBe(0.5);
    expect(
      getValueAtPath(doc.raw, [
        ...base,
        'privateActions',
        1,
        'longitudinalAction',
        'speedAction',
        'speedActionTarget',
        'absoluteTargetSpeed',
        'value',
      ]),
    ).toBe(9);
    expect(getValueAtPath(doc.raw, ['scenario', 'autoCarInfo', 'start'])).toMatchObject({
      x: 1,
      y: 2,
      heading: 0.5,
    });
    expect(doc.obstacles[0]).toMatchObject({ position: { x: 7, y: 8, h: 0.5 }, initialSpeed: 9 });
    expect(serializeScenario(doc)).toEqual(doc.raw);
    expect(parseScenario(doc.raw).obstacles[0]).toMatchObject({
      position: { x: 7, y: 8, h: 0.5 },
      initialSpeed: 9,
    });
  });

  it('semantic event edits write through to raw and survive raw round-trip', () => {
    const ob = addVehicle();
    const s = useScenarioStore.getState();
    const ev = makeEvent();
    ev.name = 'ev1';
    s.addEvent(ob.uid, ev);
    const added = active();
    const eventUid = added.obstacles[0]!.events[0]!.uid;
    s.updateEvent(ob.uid, 0, {
      name: 'slow down',
      action: {
        kind: 'laneChange',
        relativeTargetLane: -1,
        dynamicsDimension: 'time',
        dynamicsValue: 2,
      },
    });
    const doc = active();
    expect(doc.obstacles[0]!.events[0]).toMatchObject({
      uid: eventUid,
      name: 'slow down',
      action: { kind: 'laneChange', relativeTargetLane: -1 },
    });
    expect(parseScenario(doc.raw).obstacles[0]!.events[0]).toMatchObject({
      name: 'slow down',
      action: { kind: 'laneChange', relativeTargetLane: -1 },
    });
    expect(serializeScenario(doc)).toEqual(doc.raw);
  });

  it('preserves unknown/extension blocks across raw and semantic edits', () => {
    const parsed = parseScenario({
      id: 'ext',
      type: 'worldsim',
      scenario: {
        autoCarInfo: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
        trafficFlow: { density: 0.4, custom: ['keep'] },
        customExtension: { nested: true },
      },
    });
    useScenarioStore.getState().openScenario({ key: 'ext', filename: 'ext.json', doc: parsed });
    const s = useScenarioStore.getState();
    s.setDocumentValue(['scenario', 'autoCarInfo', 'start', 'x'], 55);
    s.updateEgo({ startVelocity: 4 });
    const doc = active();
    expect(getValueAtPath(doc.raw, ['scenario', 'autoCarInfo', 'start', 'x'])).toBe(55);
    expect(getValueAtPath(doc.raw, ['scenario', 'trafficFlow'])).toEqual({
      density: 0.4,
      custom: ['keep'],
    });
    expect(getValueAtPath(doc.raw, ['scenario', 'customExtension'])).toEqual({ nested: true });
  });

  it('deleteDocumentValue unsets raw path, re-derives, and clears stale selection', () => {
    addVehicle();
    const s = useScenarioStore.getState();
    const objIndex = active().obstacles[0]!.ref!.objIndex!;
    s.deleteDocumentValue(['scenario', 'entities', 'scenarioObjects', objIndex]);
    expect(active().obstacles).toHaveLength(0);
    expect(getValueAtPath(active().raw, ['scenario', 'entities', 'scenarioObjects'])).toEqual([]);
    expect(useScenarioStore.getState().selectedObstacleUid).toBeNull();
    expect(useScenarioStore.getState().selectedKind).toBeNull();
  });

  it('raw path set/delete are undoable and redoable via zundo', () => {
    const s = useScenarioStore.getState();
    s.setDocumentValue(['scenario', 'autoCarInfo', 'start'], { x: 0, y: 0 });
    s.setDocumentValue(['scenario', 'autoCarInfo', 'start', 'x'], 10);
    expect(active().ego.start!.x).toBe(10);
    useScenarioStore.temporal.getState().undo();
    expect(active().ego.start!.x).toBe(0);
    useScenarioStore.temporal.getState().redo();
    expect(active().ego.start!.x).toBe(10);

    s.deleteDocumentValue(['scenario', 'autoCarInfo', 'start']);
    expect(getValueAtPath(active().raw, ['scenario', 'autoCarInfo', 'start'])).toBeUndefined();
    expect(active().ego.start).toBeUndefined();
    useScenarioStore.temporal.getState().undo();
    expect(active().ego.start!.x).toBe(10);
  });

  it('keeps obstacle/trafficLight/event uids stable across raw identity edits', () => {
    const ob = addVehicle();
    const s = useScenarioStore.getState();
    const ev = makeEvent();
    ev.name = 'ev1';
    s.addEvent(ob.uid, ev);
    const tl = makeTrafficLight({ x: 5, y: 6 }, 'Sig_1');
    s.addTrafficLight(tl);
    const afterAdd = active();
    const eventUid = afterAdd.obstacles[0]!.events[0]!.uid;
    const lightUid = afterAdd.trafficLights[0]!.uid;

    s.selectObstacle(ob.uid);
    s.setDocumentValue(
      [
        'scenario',
        'entities',
        'scenarioObjects',
        0,
        'entityObject',
        'vehicle',
        'boundingBox',
        'dimensions',
        'length',
      ],
      9.5,
    );
    const doc = active();
    expect(doc.obstacles[0]!.uid).toBe(ob.uid);
    expect(doc.obstacles[0]!.dimensions.length).toBe(9.5);
    expect(doc.obstacles[0]!.events[0]!.uid).toBe(eventUid);
    expect(doc.trafficLights[0]!.uid).toBe(lightUid);
    expect(useScenarioStore.getState().selectedObstacleUid).toBe(ob.uid);
  });

  it('keeps semantic edits intact across a later raw edit', () => {
    const ob = addVehicle();
    const s = useScenarioStore.getState();
    s.updateObstaclePosition(ob.uid, { x: 20, y: 30, h: 0.25 });
    s.updateObstacle(ob.uid, { initialSpeed: 9 });
    s.setEgoPoint('start', { x: 1, y: 2, h: 0.5 });
    s.setDocumentValue(['scenario', 'autoCarInfo', 'end'], { x: 77, y: 0 });
    const doc = active();
    expect(doc.obstacles[0]).toMatchObject({
      uid: ob.uid,
      position: { x: 20, y: 30, h: 0.25 },
      initialSpeed: 9,
    });
    expect(doc.ego.start).toMatchObject({ x: 1, y: 2, h: 0.5 });
    expect(doc.ego.end).toMatchObject({ x: 77, y: 0 });
    expect(serializeScenario(doc)).toEqual(doc.raw);
  });

  it('replaceDocumentRaw swaps the whole document, re-derives fields, and marks dirty', () => {
    const ob = addVehicle();
    const s = useScenarioStore.getState();
    s.selectObstacle(ob.uid);
    const replacement = parseScenario({
      id: 'replaced',
      type: 'worldsim',
      scenario: {
        autoCarInfo: { start: { x: 5, y: 6, heading: 0.5 }, end: { x: 7, y: 8 } },
        roadNetwork: {
          trafficLights: [
            {
              id: 'Sig_raw',
              location: { x: 9, y: 10 },
              triggerType: 'TIME',
              triggerValue: 2,
              initialState: { color: 'GREEN' },
              stateGroup: [{ color: 'GREEN', keepTime: 2 }],
            },
          ],
        },
        entities: {},
        storyboard: { init: { actions: {} }, stories: [] },
      },
    });

    s.replaceDocumentRaw(replacement.raw, 'openscenario');

    const doc = active();
    expect(doc.meta.id).toBe('replaced');
    expect(doc.ego.start).toMatchObject({ x: 5, y: 6, h: 0.5 });
    expect(doc.obstacles).toHaveLength(0);
    expect(doc.trafficLights).toHaveLength(1);
    expect(doc.trafficLights[0]!.signalId).toBe('Sig_raw');
    expect(doc.raw).toEqual(replacement.raw);
    expect(useScenarioStore.getState().current!.dirty).toBe(true);
    expect(useScenarioStore.getState().selectedObstacleUid).toBeNull();
  });
});

describe('scenarioStore: dirty state and notices', () => {
  beforeEach(() => {
    useScenarioStore.setState({
      current: null,
      projString: null,
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
      notice: null,
    });
    useScenarioStore.temporal.getState().clear();
  });

  it('loads clean, marks edits dirty, and clears the flag on save', () => {
    const s = useScenarioStore.getState();
    s.openScenario(loadEntry('a'));
    expect(useScenarioStore.getState().current!.dirty).toBe(false);

    s.addObstacle(makeObstacle('vehicle', { x: 1, y: 2 }, nextApolloId(active())));
    expect(useScenarioStore.getState().current!.dirty).toBe(true);

    s.markCurrentSaved();
    expect(useScenarioStore.getState().current!.dirty).toBe(false);

    s.setDocumentValue(['id'], 'renamed');
    expect(useScenarioStore.getState().current!.dirty).toBe(true);
  });

  it('marks new scenarios dirty, stores notices, and clears notices on session changes', () => {
    const s = useScenarioStore.getState();
    s.newScenario('openscenario', { mapDir: 'm/x' });
    expect(useScenarioStore.getState().current!.dirty).toBe(true);
    s.markCurrentSaved();
    expect(useScenarioStore.getState().current!.dirty).toBe(false);

    s.setNotice('ready');
    expect(useScenarioStore.getState().notice).toBe('ready');

    s.openScenario(loadEntry('a'));
    expect(useScenarioStore.getState().notice).toBeNull();
  });
});

const NEW_CCF_SET = resolve(
  import.meta.dirname,
  '../../../assets/scenario_sets/6a803b6888402142a8986548/scenarios',
);

function openScenarioAsset(file: string): ScenarioDoc {
  const doc = parseScenario(
    JSON.parse(readFileSync(resolve(NEW_CCF_SET, file), 'utf-8')) as Record<string, unknown>,
  );
  useScenarioStore.getState().openScenario({ key: file, filename: file, doc });
  useScenarioStore.temporal.getState().clear();
  return doc;
}

function groupsAt(raw: Record<string, unknown>): unknown[] {
  return (
    (getValueAtPath(raw, ['scenario', 'storyboard', 'stories', 0, 'acts', 0, 'maneuverGroups']) as
      unknown[] | undefined) ?? []
  );
}

function actorNamesAt(raw: Record<string, unknown>): unknown[] {
  return groupsAt(raw).flatMap((mg) => {
    const refs = getValueAtPath(mg, ['actors', 'entityRefs']) as unknown[];
    return refs.map((ref) => getValueAtPath(ref, ['entityRef']));
  });
}

describe('scenarioStore: obstacle identity, pose sync, and deletion', () => {
  beforeEach(() => {
    useScenarioStore.setState({
      current: null,
      projString: null,
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
      notice: null,
    });
    useScenarioStore.temporal.getState().clear();
  });

  it('renames an OpenSCENARIO entity and propagates refs across privates and maneuverGroups', () => {
    const doc = openScenarioAsset('69d520a3b58e96002b6da07b.json');
    const target = doc.obstacles.find((o) => o.name === '1602')!;
    const originalPosition = { ...target.position };
    const originalTrajectory = structuredClone(target.trajectory);

    useScenarioStore.getState().updateObstacle(target.uid, { name: 'cone-a' });
    const next = active();
    const renamed = next.obstacles.find((o) => o.uid === target.uid)!;
    expect(renamed.name).toBe('cone-a');
    expect(renamed.apolloId).toBe(3850);
    expect(renamed.position).toEqual(originalPosition);
    expect(renamed.trajectory).toEqual(originalTrajectory);

    expect(getValueAtPath(next.raw, ['scenario', 'entities', 'scenarioObjects', 0, 'name'])).toBe(
      'cone-a',
    );
    expect(getValueAtPath(next.raw, ['scenario', 'entities', 'scenarioObjects', 0, 'id'])).toBe(
      3850,
    );
    expect(
      getValueAtPath(next.raw, [
        'scenario',
        'storyboard',
        'init',
        'actions',
        'privates',
        0,
        'entityRef',
        'entityRef',
      ]),
    ).toBe('cone-a');
    expect(actorNamesAt(next.raw)).toEqual(['cone-a', '6607', '7571']);
    expect(serializeScenario(next)).toEqual(next.raw);
    expect(validateApolloScenarioFile(next.raw)).toEqual([]);
  });

  it('rewrites event trigger and action entity references when an entity is renamed', () => {
    const doc = openScenarioAsset('69d520a3b58e96002b6da07b.json');
    const target = doc.obstacles.find((o) => o.name === '1602')!;
    const speedActor = doc.obstacles.find((o) => o.name === '6607')!;
    const laneActor = doc.obstacles.find((o) => o.name === '7571')!;
    const s = useScenarioStore.getState();

    s.addEvent(speedActor.uid, {
      uid: 'ev-speed',
      name: 'follow-target',
      trigger: {
        kind: 'relativeDistance',
        rule: 'lessOrEqual',
        value: 30,
        targetRef: '1602',
        relativeDistanceType: 'euclidianDistance',
      },
      action: {
        kind: 'speed',
        targetSpeed: 0,
        relativeTargetSpeed: { entityRef: '1602', valueType: 'factor', value: 0.5 },
        dynamicsShape: 'linear',
        dynamicsDimension: 'rate',
        dynamicsValue: 2,
      },
      ref: null,
    });
    s.addEvent(laneActor.uid, {
      uid: 'ev-lane',
      name: 'lane-vs-target',
      trigger: { kind: 'simulationTime', rule: 'greaterOrEqual', value: 5 },
      action: {
        kind: 'laneChange',
        relativeTargetLane: 1,
        targetRef: '1602',
        dynamicsDimension: 'time',
        dynamicsValue: 2,
      },
      ref: null,
    });

    s.updateObstacle(target.uid, { name: 'wall' });
    const next = active();
    const speedNext = next.obstacles.find((o) => o.uid === speedActor.uid)!;
    const laneNext = next.obstacles.find((o) => o.uid === laneActor.uid)!;
    expect(speedNext.events[0]!.trigger?.targetRef).toBe('wall');
    const speedAction = speedNext.events[0]!.action;
    expect(speedAction.kind === 'speed' && speedAction.relativeTargetSpeed?.entityRef).toBe('wall');
    const laneAction = laneNext.events[0]!.action;
    expect(laneAction.kind === 'laneChange' && laneAction.targetRef).toBe('wall');

    const groups = groupsAt(next.raw);
    const speedEventPrefix = [1, 'maneuvers', 0, 'events', 0] as const;
    const speedConditionPrefix = [
      ...speedEventPrefix,
      'startTrigger',
      'conditionGroups',
      0,
      'conditions',
      0,
      'byEntityCondition',
    ];
    expect(
      getValueAtPath(next.raw, [
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        ...speedConditionPrefix,
        'entityCondition',
        'relativeDistanceCondition',
        'entityRef',
        'entityRef',
      ]),
    ).toBe('wall');
    expect(
      getValueAtPath(next.raw, [
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        ...speedConditionPrefix,
        'triggeringEntities',
        'entityRefs',
        0,
        'entityRef',
      ]),
    ).toBe('6607');
    expect(
      getValueAtPath(next.raw, [
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        ...speedEventPrefix,
        'actions',
        0,
        'privateAction',
        'longitudinalAction',
        'speedAction',
        'speedActionTarget',
        'relativeTargetSpeed',
        'entityRef',
        'entityRef',
      ]),
    ).toBe('wall');
    expect(
      getValueAtPath(next.raw, [
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        2,
        'maneuvers',
        0,
        'events',
        0,
        'actions',
        0,
        'privateAction',
        'lateralAction',
        'laneChangeAction',
        'laneChangeTarget',
        'relativeTargetLane',
        'entityRef',
        'entityRef',
      ]),
    ).toBe('wall');
    expect(groups).toHaveLength(3);
    expect(serializeScenario(next)).toEqual(next.raw);
    expect(validateApolloScenarioFile(next.raw)).toEqual([]);

    // 重命名 actor 本身：mg actor 与 triggeringEntities 同步更新，事件目标保持为 wall。
    useScenarioStore.getState().updateObstacle(speedActor.uid, { name: 'actor-b' });
    const afterActorRename = active();
    const actorRenamed = afterActorRename.obstacles.find((o) => o.uid === speedActor.uid)!;
    expect(actorRenamed.name).toBe('actor-b');
    expect(actorRenamed.events[0]!.trigger?.targetRef).toBe('wall');
    expect(actorNamesAt(afterActorRename.raw)).toEqual(['wall', 'actor-b', '7571']);
    expect(
      getValueAtPath(afterActorRename.raw, [
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        ...speedConditionPrefix,
        'triggeringEntities',
        'entityRefs',
        0,
        'entityRef',
      ]),
    ).toBe('actor-b');
    expect(validateApolloScenarioFile(afterActorRename.raw)).toEqual([]);
  });

  it('rewrites raw entityRefs on unmodeled action paths when renaming', () => {
    const asset = JSON.parse(
      readFileSync(resolve(NEW_CCF_SET, '69d520a3b58e96002b6da07b.json'), 'utf-8'),
    ) as Record<string, unknown>;
    const groups = getValueAtPath(asset, [
      'scenario',
      'storyboard',
      'stories',
      0,
      'acts',
      0,
      'maneuverGroups',
    ]) as Array<Record<string, unknown>>;
    const maneuvers = groups[0]!.maneuvers as Array<Record<string, unknown>>;
    maneuvers[0]!.events = [
      {
        name: 'relative-teleport',
        actions: [
          {
            name: 'rel',
            privateAction: {
              teleportAction: {
                position: {
                  relativeWorldPosition: {
                    entityRef: { entityRef: '1602' },
                    dx: 1,
                    dy: 2,
                    dz: 0,
                  },
                },
              },
            },
          },
        ],
      },
    ];

    const doc = parseScenario(asset);
    useScenarioStore.getState().openScenario({ key: 'unmodeled', filename: 'u.json', doc });
    const target = doc.obstacles.find((o) => o.name === '1602')!;
    useScenarioStore.getState().updateObstacle(target.uid, { name: 'wall' });

    const next = active();
    expect(
      getValueAtPath(next.raw, [
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        0,
        'maneuvers',
        0,
        'events',
        0,
        'actions',
        0,
        'privateAction',
        'teleportAction',
        'position',
        'relativeWorldPosition',
        'entityRef',
        'entityRef',
      ]),
    ).toBe('wall');
    expect(next.obstacles.find((o) => o.uid === target.uid)!.events).toEqual([]);
    expect(validateApolloScenarioFile(next.raw)).toEqual([]);
  });

  it('rejects empty, duplicate, and non-integer identity edits without mutating the document', () => {
    const doc = openScenarioAsset('69d520a3b58e96002b6da07b.json');
    const [first] = doc.obstacles;
    const before = structuredClone(active());
    const s = useScenarioStore.getState();

    s.updateObstacle(first!.uid, { name: '' });
    s.updateObstacle(first!.uid, { name: '   ' });
    s.updateObstacle(first!.uid, { name: '6607' });
    s.updateObstacle(first!.uid, { apolloId: 4566 });
    s.updateObstacle(first!.uid, { apolloId: 12.5 });
    s.updateObstacle(first!.uid, { apolloId: -1 });

    expect(active()).toEqual(before);
  });

  it('edits apolloId for OpenSCENARIO and classic entities while keeping the uid stable', () => {
    const doc = openScenarioAsset('69d520a3b58e96002b6da07b.json');
    const target = doc.obstacles[0]!;
    const s = useScenarioStore.getState();
    s.updateObstacle(target.uid, { apolloId: 4242 });

    const next = active();
    const updated = next.obstacles.find((o) => o.uid === target.uid)!;
    expect(updated.apolloId).toBe(4242);
    expect(updated.name).toBe('1602');
    expect(updated.uid).toBe(target.uid);
    expect(getValueAtPath(next.raw, ['scenario', 'entities', 'scenarioObjects', 0])).toMatchObject({
      name: '1602',
      id: 4242,
    });
    expect(serializeScenario(next)).toEqual(next.raw);
    expect(validateApolloScenarioFile(next.raw)).toEqual([]);

    s.newScenario('classic', { mapDir: 'm/c' });
    const classicObstacle = makeObstacle('vehicle', { x: 1, y: 2 }, 1);
    s.addObstacle(classicObstacle);
    s.updateObstacle(classicObstacle.uid, { apolloId: 42 });
    s.updateObstacle(classicObstacle.uid, { name: 'cannot-rename-classic' });

    const classicDoc = active();
    const classic = classicDoc.obstacles[0]!;
    expect(classic.uid).toBe(classicObstacle.uid);
    expect(classic.apolloId).toBe(42);
    expect(classic.name).toBe('42');
    expect(getValueAtPath(classicDoc.raw, ['scenario', 'agent', 0, 'id'])).toBe(42);
  });

  it('moves a static obstacle pose and its single-vertex trajectory together', () => {
    const doc = openScenarioAsset('6880ae2cc034210021ff892e.json');
    const obstacle = doc.obstacles[0]!;
    expect(obstacle.trajectory).toHaveLength(1);

    const nextPosition = {
      x: obstacle.position.x + 10,
      y: obstacle.position.y + 10,
      h: (obstacle.position.h ?? 0) + 0.5,
    };
    useScenarioStore.getState().updateObstaclePosition(obstacle.uid, nextPosition);

    const next = active();
    const moved = next.obstacles.find((o) => o.uid === obstacle.uid)!;
    expect(moved.position).toEqual(nextPosition);
    expect(moved.trajectory[0]).toMatchObject(nextPosition);

    const privateActionsPath = [
      'scenario',
      'storyboard',
      'init',
      'actions',
      'privates',
      moved.ref!.privateIndex!,
      'privateActions',
    ] as const;
    const teleport = getValueAtPath(next.raw, [
      ...privateActionsPath,
      0,
      'teleportAction',
      'position',
      'worldPosition',
    ]);
    const vertex = getValueAtPath(next.raw, [
      ...privateActionsPath,
      2,
      'routingAction',
      'followTrajectoryAction',
      'trajectoryRef',
      'trajectory',
      'shape',
      'polyline',
      'vertices',
      0,
      'position',
      'worldPosition',
    ]);
    expect(teleport).toMatchObject(nextPosition);
    expect(vertex).toMatchObject(nextPosition);
    expect(serializeScenario(next)).toEqual(next.raw);

    const reparsed = parseScenario(next.raw).obstacles.find((o) => o.uid === moved.uid);
    expect(reparsed?.position).toEqual(nextPosition);
    expect(reparsed?.trajectory[0]).toMatchObject(nextPosition);
    expect(validateApolloScenarioFile(next.raw)).toEqual([]);
  });

  it('translates and rotates multi-vertex trajectories while preserving relative shape', () => {
    useScenarioStore.getState().newScenario('openscenario', { mapDir: 'm/x' });
    const s = useScenarioStore.getState();
    const obstacle = makeObstacle('vehicle', { x: 10, y: 0, h: 0 }, 1);
    obstacle.trajectory = [
      { x: 10, y: 0, h: 0 },
      { x: 20, y: 0, h: 0 },
    ];
    obstacle.moving = true;
    s.addObstacle(obstacle);
    s.updateObstaclePosition(obstacle.uid, { x: 15, y: 5, h: Math.PI / 2 });

    const moved = active().obstacles[0]!;
    expect(moved.trajectory[0]).toMatchObject({ x: 15, y: 5 });
    expect(moved.trajectory[0]!.h).toBeCloseTo(Math.PI / 2);
    expect(moved.trajectory[1]!.x).toBeCloseTo(15, 10);
    expect(moved.trajectory[1]!.y).toBeCloseTo(15, 10);
    expect(moved.trajectory[1]!.h).toBeCloseTo(Math.PI / 2);

    const reparsed = parseScenario(active().raw).obstacles[0]!;
    expect(reparsed.position).toMatchObject({ x: 15, y: 5 });
    expect(reparsed.trajectory[1]!.x).toBeCloseTo(15, 9);
    expect(reparsed.trajectory[1]!.y).toBeCloseTo(15, 9);
  });

  it('deletes an obstacle and drops its maneuverGroup and actors refs', () => {
    const doc = openScenarioAsset('69d520a3b58e96002b6da07b.json');
    const target = doc.obstacles[0]!;
    useScenarioStore.getState().removeObstacle(target.uid);

    const next = active();
    expect(next.obstacles.map((o) => o.name)).toEqual(['6607', '7571']);
    expect(groupsAt(next.raw)).toHaveLength(2);
    expect(actorNamesAt(next.raw)).toEqual(['6607', '7571']);
    expect(serializeScenario(next)).toEqual(next.raw);
    expect(validateApolloScenarioFile(next.raw)).toEqual([]);
  });

  it('removes the routingAction when deleting the last trajectory vertex', () => {
    const doc = openScenarioAsset('6880ae2cc034210021ff892e.json');
    const obstacle = doc.obstacles[0]!;
    useScenarioStore.getState().removeTrajectoryVertex(obstacle.uid, 0);

    const next = active();
    const updated = next.obstacles.find((o) => o.uid === obstacle.uid)!;
    expect(updated.trajectory).toEqual([]);
    expect(updated.moving).toBe(false);
    const actions = getValueAtPath(next.raw, [
      'scenario',
      'storyboard',
      'init',
      'actions',
      'privates',
      0,
      'privateActions',
    ]) as unknown[];
    expect(actions.some((a) => isRecord(a) && 'routingAction' in a)).toBe(false);
    expect(serializeScenario(next)).toEqual(next.raw);
    expect(validateApolloScenarioFile(next.raw).map((d) => d.code)).not.toContain(
      'empty-polyline-vertices',
    );
  });
});

describe('sceneToolStore', () => {
  beforeEach(() => useSceneToolStore.setState({ tool: 'select', draftVertices: [] }));

  it('setTool switches tool and clears draft vertices', () => {
    const s = useSceneToolStore.getState();
    s.setTool('drawTrajectory');
    s.pushDraftVertex({ x: 1, y: 1 });
    s.pushDraftVertex({ x: 2, y: 2 });
    expect(useSceneToolStore.getState().draftVertices).toHaveLength(2);
    s.setTool('select');
    expect(useSceneToolStore.getState().draftVertices).toHaveLength(0);
  });

  it('clearDraft empties vertices without changing tool', () => {
    const s = useSceneToolStore.getState();
    s.setTool('drawTrajectory');
    s.pushDraftVertex({ x: 1, y: 1 });
    s.clearDraft();
    expect(useSceneToolStore.getState().draftVertices).toHaveLength(0);
    expect(useSceneToolStore.getState().tool).toBe('drawTrajectory');
  });

  it('isPlaceTool + PLACE_TOOL_KIND mapping', () => {
    expect(isPlaceTool('placeVehicle')).toBe(true);
    expect(isPlaceTool('drawTrajectory')).toBe(false);
    expect(isPlaceTool('select')).toBe(false);
    expect(PLACE_TOOL_KIND.placeVehicle).toBe('vehicle');
    expect(PLACE_TOOL_KIND.placeStatic).toBe('staticObstacle');
  });
});
