import { useScenarioStore } from '@/stores/scenarioStore';
import { isTaskEditingBlocked } from '@/stores/editableGuard';
import {
  useSceneToolStore,
  isPlaceTool,
  PLACE_TOOL_KIND,
  type SceneTool,
} from '@/stores/sceneToolStore';
import { makeObstacle, makeTrafficLight, nextApolloId } from '@/io/scenario/factory';
import type { WorldPoint } from '@/types/scenario';

/**
 * 场景工具的一次单击：放置实体 / 设 ego 点 / 加航点 / 画轨迹顶点。
 * 放置与 ego 类工具创建完一个元素后立即回到 select（与绘图模式一致），
 * drawTrajectory 保持工具直到提交或取消。
 */
export function handleToolClick(tool: SceneTool, p: WorldPoint): void {
  if (isTaskEditingBlocked()) return;
  const store = useScenarioStore.getState();
  const doc = store.current?.doc;
  if (!doc) return;

  if (isPlaceTool(tool)) {
    const ob = makeObstacle(PLACE_TOOL_KIND[tool], p, nextApolloId(doc));
    store.addObstacle(ob);
    store.selectObstacle(ob.uid);
    useSceneToolStore.getState().setTool('select');
    return;
  }
  switch (tool) {
    case 'placeTrafficLight': {
      const tl = makeTrafficLight(p);
      store.addTrafficLight(tl);
      store.selectTrafficLight(tl.uid);
      useSceneToolStore.getState().setTool('select');
      break;
    }
    case 'setEgoStart': {
      const previousH = doc.ego.start?.h;
      store.setEgoPoint('start', previousH === undefined ? p : { ...p, h: previousH });
      store.selectEgo();
      useSceneToolStore.getState().setTool('select');
      break;
    }
    case 'setEgoEnd':
      store.setEgoPoint('end', p);
      store.selectEgo();
      useSceneToolStore.getState().setTool('select');
      break;
    case 'addWaypoint':
      store.addEgoWaypoint(p);
      store.selectEgo();
      useSceneToolStore.getState().setTool('select');
      break;
    case 'drawTrajectory':
      useSceneToolStore.getState().pushDraftVertex(p);
      break;
    default:
      break;
  }
}

/** 提交轨迹草稿：附到选中障碍物，或没有选中则新建一辆沿轨迹行驶的车。 */
export function commitTrajectory(): void {
  if (isTaskEditingBlocked()) return;
  const toolStore = useSceneToolStore.getState();
  // 去重相邻近重合顶点：物理双击会在 dblclick 前压入两个几乎同点的 click 顶点，
  // 否则轨迹末尾会留下一段零长退化线段并 round-trip 进文件。
  const verts = dedupeConsecutive(toolStore.draftVertices);
  if (verts.length < 2) {
    toolStore.clearDraft();
    return;
  }
  const store = useScenarioStore.getState();
  const doc = store.current?.doc;
  if (!doc) {
    toolStore.clearDraft();
    return;
  }
  const traj = verts.map((v) => ({ x: v.x, y: v.y }));
  const selectedUid = store.selectedObstacleUid;
  const target = selectedUid && doc.obstacles.find((o) => o.uid === selectedUid);
  if (target) {
    store.updateObstacle(target.uid, { trajectory: traj, moving: true, position: traj[0]! });
    store.selectObstacle(target.uid);
  } else {
    const ob = makeObstacle('vehicle', traj[0]!, nextApolloId(doc));
    ob.trajectory = traj;
    ob.moving = true;
    store.addObstacle(ob);
    store.selectObstacle(ob.uid);
  }
  toolStore.setTool('select');
}

/** 丢弃相邻近重合（<~1e-6 米）的顶点。 */
function dedupeConsecutive(verts: WorldPoint[]): WorldPoint[] {
  const out: WorldPoint[] = [];
  for (const v of verts) {
    const prev = out[out.length - 1];
    if (prev && Math.abs(prev.x - v.x) < 1e-6 && Math.abs(prev.y - v.y) < 1e-6) continue;
    out.push(v);
  }
  return out;
}
