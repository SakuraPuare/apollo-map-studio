import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createActor, type ActorRefFrom } from 'xstate';
import { editorMachine } from '@/core/fsm/editorMachine';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import {
  makeBlankScenario,
  makeObstacle,
  makeTrafficLight,
  nextApolloId,
} from '@/io/scenario/factory';
import { parseScenario } from '@/io/scenario/parse';
import { getValueAtPath } from '@/io/scenario/schema';
import type { LicenseState } from '@/api/license-bridge';
import { useLicenseStore } from '@/stores/licenseStore';
import { useMapStore } from '@/stores/mapStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useUIStore } from '@/stores/uiStore';
import type { MapEntity, PolylineEntity } from '@/types/entities';
import type { ScenarioObstacle } from '@/types/scenario';
import {
  buildActionHandlers,
  createActionExecutor,
  type ActionDispatcherOptions,
} from '../useActionDispatcher';

const initialUIState = useUIStore.getState();

const editableLicenseState: LicenseState = {
  status: 'trial',
  canEdit: true,
  machineCode: '',
  trialStart: 0,
  trialEnd: 0,
  daysRemaining: 7,
  hoursRemaining: 7 * 24,
  license: null,
  checkedAt: 0,
  reason: '',
};

type EditorActor = ActorRefFrom<typeof editorMachine>;

const activeActors: EditorActor[] = [];

function createStartedActor(): EditorActor {
  const actor = createActor(editorMachine).start();
  activeActors.push(actor);
  return actor;
}

function createExecute(actorRef: EditorActor) {
  const options: ActionDispatcherOptions = {
    actorRef,
    onOpenCommandPalette: vi.fn(),
    onOpenSettings: vi.fn(),
    onOpenAbout: vi.fn(),
    onResetLayout: vi.fn(),
    onToggleWorkspaceView: vi.fn(),
    getWorkspaceViewState: vi.fn(() => false),
  };
  return createActionExecutor(buildActionHandlers(options));
}

function polyline(id: string): PolylineEntity {
  return {
    id,
    entityType: 'polyline',
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
  };
}

function seedMapEntity(...entities: MapEntity[]) {
  for (const entity of entities) useMapStore.getState().addEntity(entity);
}

function mapEntityIds(): string[] {
  return [...useMapStore.getState().entities.keys()];
}

function openScenario(): void {
  useScenarioStore.getState().openScenario({
    key: 'scenario-history',
    filename: 'scenario.json',
    doc: makeBlankScenario('openscenario', { mapDir: 'modules/map/data/test' }),
  });
  useScenarioStore.temporal.getState().clear();
}

const NEW_CCF_SET = resolve(
  import.meta.dirname,
  '../../../../../assets/scenario_sets/6a803b6888402142a8986548/scenarios',
);

function openNamedAsset(file: string): void {
  const raw = JSON.parse(readFileSync(resolve(NEW_CCF_SET, file), 'utf-8')) as Record<
    string,
    unknown
  >;
  useScenarioStore.getState().openScenario({
    key: file,
    filename: file,
    doc: parseScenario(raw),
  });
  useScenarioStore.temporal.getState().clear();
}

function activeDoc() {
  const current = useScenarioStore.getState().current;
  if (!current) throw new Error('expected an open scenario');
  return current.doc;
}

function addObstacle(x = 1): ScenarioObstacle {
  const store = useScenarioStore.getState();
  const obstacle = makeObstacle('vehicle', { x, y: 0 }, nextApolloId(activeDoc()));
  store.addObstacle(obstacle);
  return obstacle;
}

function expectActorIdleWithCleanDrawContext(actor: EditorActor): void {
  const snap = actor.getSnapshot();
  expect(snap.value).toBe('idle');
  expect(snap.context.drawPoints).toEqual([]);
  expect(snap.context.previewPoint).toBeNull();
  expect(snap.context.bezierAnchors).toEqual([]);
  expect(snap.context.isDraggingHandle).toBe(false);
}

function resetStores(): void {
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
  useUIStore.setState(initialUIState, true);
  resetSharedSpatialIndex();
}

beforeEach(() => {
  resetStores();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: vi.fn(),
  });
});

afterEach(() => {
  const actors = activeActors.splice(0).reverse();
  const errors: unknown[] = [];
  for (const actor of actors) {
    try {
      actor.stop();
    } catch (error) {
      errors.push(error);
    }
  }
  resetStores();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: () => {},
  });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (errors.length > 0) throw errors[0];
});

describe('scenario scene-mode history', () => {
  it('undoes and redoes scenarioStore history in scene mode without touching mapStore history', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openScenario();
    const obstacle = addObstacle();
    seedMapEntity(polyline('polyline_1'));
    expect(activeDoc().obstacles).toHaveLength(1);
    expect(mapEntityIds()).toEqual(['polyline_1']);

    useUIStore.setState({ appMode: 'scene' });

    execute('undo');
    expect(activeDoc().obstacles).toHaveLength(0);
    expect(mapEntityIds()).toEqual(['polyline_1']);

    execute('redo');
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);
    expect(mapEntityIds()).toEqual(['polyline_1']);
  });

  it('does not fall back to map history for scene-mode undo/redo when no scenario is open', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    seedMapEntity(polyline('polyline_1'));
    useUIStore.setState({ appMode: 'scene' });

    execute('undo');
    expect(mapEntityIds()).toEqual(['polyline_1']);

    execute('redo');
    expect(mapEntityIds()).toEqual(['polyline_1']);
  });

  it('cancels an in-progress map draw on scene undo and redo before moving scenario history', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openScenario();
    const obstacle = addObstacle();
    seedMapEntity(polyline('polyline_1'));

    execute('tool:drawPolyline');
    actor.send({ type: 'MOUSE_DOWN', point: [0, 0] });
    actor.send({ type: 'MOUSE_MOVE', point: [0.001, 0] });
    expect(actor.getSnapshot().value).toBe('drawPolyline');
    expect(actor.getSnapshot().context.drawPoints).toEqual([[0, 0]]);

    useUIStore.setState({ appMode: 'scene' });
    execute('undo');

    expectActorIdleWithCleanDrawContext(actor);
    expect(activeDoc().obstacles).toHaveLength(0);
    expect(mapEntityIds()).toEqual(['polyline_1']);

    useUIStore.setState({ appMode: 'drawing' });
    execute('tool:drawPolyline');
    actor.send({ type: 'MOUSE_DOWN', point: [1, 1] });
    expect(actor.getSnapshot().value).toBe('drawPolyline');

    useUIStore.setState({ appMode: 'scene' });
    execute('redo');

    expectActorIdleWithCleanDrawContext(actor);
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);
    expect(mapEntityIds()).toEqual(['polyline_1']);
  });

  it('removes the selected obstacle in scene mode and leaves map entities untouched', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openScenario();
    const source = polyline('polyline_1');
    seedMapEntity(source);
    actor.send({ type: 'SELECT_ENTITY', id: source.id });
    const obstacle = addObstacle();
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');
    useUIStore.setState({ appMode: 'scene' });

    execute('delete');

    expect(activeDoc().obstacles).toHaveLength(0);
    expect(mapEntityIds()).toEqual(['polyline_1']);
    expect(actor.getSnapshot().value).toBe('selected');
    expect(actor.getSnapshot().context.selectedEntityId).toBe(source.id);
    expect(useScenarioStore.getState().selectedObstacleUid).toBeNull();

    // A second delete must not fall through to the selected map entity.
    execute('delete');
    expect(mapEntityIds()).toEqual(['polyline_1']);

    execute('undo');
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);
    expect(mapEntityIds()).toEqual(['polyline_1']);
  });

  it('removes the selected traffic light in scene mode without deleting obstacles or map entities', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openScenario();
    const source = polyline('polyline_1');
    seedMapEntity(source);
    actor.send({ type: 'SELECT_ENTITY', id: source.id });
    const obstacle = addObstacle();
    const light = makeTrafficLight({ x: 5, y: 6 }, 'Sig_1');
    useScenarioStore.getState().addTrafficLight(light);
    expect(useScenarioStore.getState().selectedKind).toBe('trafficLight');
    useUIStore.setState({ appMode: 'scene' });

    execute('delete');

    expect(activeDoc().trafficLights).toHaveLength(0);
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);
    expect(mapEntityIds()).toEqual(['polyline_1']);
    expect(actor.getSnapshot().context.selectedEntityId).toBe(source.id);
  });

  it('does not delete the selected map entity in scene mode when no scenario entity is selected', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openScenario();
    const obstacle = addObstacle();
    useScenarioStore.getState().selectObstacle(null);
    const source = polyline('polyline_1');
    seedMapEntity(source);
    actor.send({ type: 'SELECT_ENTITY', id: source.id });
    useUIStore.setState({ appMode: 'scene' });

    execute('delete');

    expect(mapEntityIds()).toEqual(['polyline_1']);
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);
    expect(actor.getSnapshot().value).toBe('selected');
  });

  it('keeps map-mode delete removing map entities and leaves scenario entities untouched', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openScenario();
    const obstacle = addObstacle();
    const source = polyline('polyline_1');
    seedMapEntity(source);
    actor.send({ type: 'SELECT_ENTITY', id: source.id });
    useUIStore.setState({ appMode: 'drawing' });

    execute('delete');

    expect(mapEntityIds()).toEqual([]);
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');
  });

  it('keeps map-mode undo/redo on mapStore history and leaves scenario history untouched', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openScenario();
    const obstacle = addObstacle();
    seedMapEntity(polyline('polyline_1'));
    useUIStore.setState({ appMode: 'drawing' });

    execute('undo');
    expect(mapEntityIds()).toEqual([]);
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);

    execute('redo');
    expect(mapEntityIds()).toEqual(['polyline_1']);
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);
  });

  it('keeps map-mode undo during drawing removing the last vertex instead of touching scenario history', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openScenario();
    const obstacle = addObstacle();
    seedMapEntity(polyline('polyline_1'));
    useUIStore.setState({ appMode: 'drawing' });

    execute('tool:drawPolyline');
    actor.send({ type: 'MOUSE_DOWN', point: [0, 0] });
    actor.send({ type: 'MOUSE_DOWN', point: [1, 0] });
    expect(actor.getSnapshot().value).toBe('drawPolyline');
    expect(actor.getSnapshot().context.drawPoints).toEqual([
      [0, 0],
      [1, 0],
    ]);

    execute('undo');

    expect(actor.getSnapshot().value).toBe('drawPolyline');
    expect(actor.getSnapshot().context.drawPoints).toEqual([[0, 0]]);
    expect(mapEntityIds()).toEqual(['polyline_1']);
    expect(activeDoc().obstacles.map((ob) => ob.uid)).toEqual([obstacle.uid]);
  });

  it('undoes and redoes an obstacle rename together with its entity references', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openNamedAsset('69d520a3b58e96002b6da07b.json');
    useUIStore.setState({ appMode: 'scene' });

    const target = activeDoc().obstacles[0]!;
    const privateRefPath = [
      'scenario',
      'storyboard',
      'init',
      'actions',
      'privates',
      0,
      'entityRef',
      'entityRef',
    ] as const;
    const actorRefPath = [
      'scenario',
      'storyboard',
      'stories',
      0,
      'acts',
      0,
      'maneuverGroups',
      0,
      'actors',
      'entityRefs',
      0,
      'entityRef',
    ] as const;

    useScenarioStore.getState().updateObstacle(target.uid, { name: 'cone-a' });
    expect(activeDoc().obstacles[0]!.name).toBe('cone-a');
    expect(getValueAtPath(activeDoc().raw, privateRefPath)).toBe('cone-a');
    expect(getValueAtPath(activeDoc().raw, actorRefPath)).toBe('cone-a');

    execute('undo');
    expect(activeDoc().obstacles[0]!.name).toBe('1602');
    expect(getValueAtPath(activeDoc().raw, privateRefPath)).toBe('1602');
    expect(getValueAtPath(activeDoc().raw, actorRefPath)).toBe('1602');

    execute('redo');
    expect(activeDoc().obstacles[0]!.name).toBe('cone-a');
    expect(getValueAtPath(activeDoc().raw, privateRefPath)).toBe('cone-a');
    expect(getValueAtPath(activeDoc().raw, actorRefPath)).toBe('cone-a');
  });

  it('undoes and redoes obstacle deletion including pruned maneuverGroups', () => {
    const actor = createStartedActor();
    const execute = createExecute(actor);
    openNamedAsset('69d520a3b58e96002b6da07b.json');
    useUIStore.setState({ appMode: 'scene' });

    const target = activeDoc().obstacles[0]!;
    const groupsPath = [
      'scenario',
      'storyboard',
      'stories',
      0,
      'acts',
      0,
      'maneuverGroups',
    ] as const;

    useScenarioStore.getState().removeObstacle(target.uid);
    expect(activeDoc().obstacles.map((ob) => ob.name)).toEqual(['6607', '7571']);
    expect(getValueAtPath(activeDoc().raw, groupsPath)).toHaveLength(2);

    execute('undo');
    expect(activeDoc().obstacles.map((ob) => ob.name)).toEqual(['1602', '6607', '7571']);
    expect(getValueAtPath(activeDoc().raw, groupsPath)).toHaveLength(3);

    execute('redo');
    expect(activeDoc().obstacles.map((ob) => ob.name)).toEqual(['6607', '7571']);
    expect(getValueAtPath(activeDoc().raw, groupsPath)).toHaveLength(2);
  });
});
