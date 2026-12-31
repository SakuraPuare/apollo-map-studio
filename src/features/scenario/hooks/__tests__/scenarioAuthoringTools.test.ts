import { beforeEach, describe, expect, it } from 'vitest';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSceneToolStore, type SceneTool } from '@/stores/sceneToolStore';
import {
  commitTrajectory,
  handleToolClick,
} from '@/features/scenario/hooks/scenarioAuthoring/toolActions';

function freshScenario() {
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
  });
  useScenarioStore.temporal.getState().clear();
  useScenarioStore.getState().newScenario('openscenario', { mapDir: 'm/x' });
  useSceneToolStore.setState({ tool: 'select', draftVertices: [] });
}

function click(tool: SceneTool, x: number, y: number) {
  // 选工具只在切换时发生；同工具内连续点击（如画轨迹）不重置草稿。
  if (useSceneToolStore.getState().tool !== tool) useSceneToolStore.getState().setTool(tool);
  handleToolClick(tool, { x, y });
}

describe('scene authoring tool actions', () => {
  beforeEach(freshScenario);

  it.each([
    ['placeVehicle', 'vehicle'],
    ['placePedestrian', 'pedestrian'],
    ['placeBicycle', 'bicycle'],
    ['placeStatic', 'staticObstacle'],
  ] as const)('%s creates one obstacle, selects it and returns to select', (tool, kind) => {
    click(tool, 10, 20);

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.obstacles).toHaveLength(1);
    expect(doc.obstacles[0]!.kind).toBe(kind);
    expect(useScenarioStore.getState().selectedObstacleUid).toBe(doc.obstacles[0]!.uid);
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');
    expect(useSceneToolStore.getState().tool).toBe('select');
  });

  it('placeTrafficLight creates, selects the light and returns to select', () => {
    click('placeTrafficLight', 5, 6);

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.trafficLights).toHaveLength(1);
    expect(useScenarioStore.getState().selectedTrafficLightUid).toBe(doc.trafficLights[0]!.uid);
    expect(useScenarioStore.getState().selectedKind).toBe('trafficLight');
    expect(useSceneToolStore.getState().tool).toBe('select');
  });

  it('ego tools apply the edit, select ego and return to select', () => {
    click('setEgoStart', 1, 2);
    expect(useScenarioStore.getState().current!.doc.ego.start).toMatchObject({ x: 1, y: 2 });
    expect(useScenarioStore.getState().selectedKind).toBe('ego');
    expect(useSceneToolStore.getState().tool).toBe('select');

    click('setEgoEnd', 3, 4);
    expect(useScenarioStore.getState().current!.doc.ego.end).toMatchObject({ x: 3, y: 4 });
    expect(useScenarioStore.getState().selectedKind).toBe('ego');
    expect(useSceneToolStore.getState().tool).toBe('select');

    click('addWaypoint', 5, 6);
    expect(useScenarioStore.getState().current!.doc.ego.waypoints).toHaveLength(1);
    expect(useScenarioStore.getState().selectedKind).toBe('ego');
    expect(useSceneToolStore.getState().tool).toBe('select');
  });

  it('drawTrajectory clicks only push draft vertices and stay in the tool', () => {
    click('drawTrajectory', 1, 1);
    click('drawTrajectory', 2, 2);

    expect(useSceneToolStore.getState().draftVertices).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ]);
    expect(useSceneToolStore.getState().tool).toBe('drawTrajectory');
    expect(useScenarioStore.getState().current!.doc.obstacles).toHaveLength(0);
  });

  it('commitTrajectory with fewer than 2 vertices clears the draft and stays in the tool', () => {
    click('drawTrajectory', 1, 1);
    commitTrajectory();

    expect(useSceneToolStore.getState().draftVertices).toEqual([]);
    expect(useSceneToolStore.getState().tool).toBe('drawTrajectory');
    expect(useScenarioStore.getState().current!.doc.obstacles).toHaveLength(0);
  });

  it('commitTrajectory creates a vehicle, selects it and returns to select', () => {
    click('drawTrajectory', 1, 1);
    click('drawTrajectory', 2, 2);
    click('drawTrajectory', 2, 2); // double-click duplicate
    click('drawTrajectory', 3, 3);
    commitTrajectory();

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.obstacles).toHaveLength(1);
    const ob = doc.obstacles[0]!;
    expect(ob.kind).toBe('vehicle');
    expect(ob.moving).toBe(true);
    expect(ob.trajectory).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 3 },
    ]);
    expect(useScenarioStore.getState().selectedObstacleUid).toBe(ob.uid);
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');
    expect(useSceneToolStore.getState().tool).toBe('select');
    expect(useSceneToolStore.getState().draftVertices).toEqual([]);
  });

  it('commitTrajectory attaches to the selected obstacle, keeps it selected and returns to select', () => {
    click('placeVehicle', 0, 0);
    const existingUid = useScenarioStore.getState().selectedObstacleUid!;

    click('drawTrajectory', 4, 5);
    click('drawTrajectory', 6, 7);
    commitTrajectory();

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.obstacles).toHaveLength(1);
    expect(doc.obstacles[0]!.uid).toBe(existingUid);
    expect(doc.obstacles[0]!.trajectory).toEqual([
      { x: 4, y: 5 },
      { x: 6, y: 7 },
    ]);
    expect(useScenarioStore.getState().selectedObstacleUid).toBe(existingUid);
    expect(useSceneToolStore.getState().tool).toBe('select');
  });
});
