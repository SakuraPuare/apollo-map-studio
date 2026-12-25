import type {
  ObstacleKind,
  ScenarioDoc,
  ScenarioEgo,
  ScenarioEvent,
  ScenarioEventAction,
  ScenarioObstacle,
  ScenarioTrafficLight,
  ScenarioTrigger,
  TrajectoryVertex,
  WorldPoint,
} from '@/types/scenario';
import { deepClone, isRecord, num, str } from './detect';
import { MISC_OBJECT_CATEGORY_VALUES, PEDESTRIAN_CATEGORY_VALUES } from './schema/oscEntities';
import { patchMetaClassic, patchMetaOpenScenario } from './metaPatch';
import { classicTypeToKind, isModeledRawActionRecord, isModeledRawEvent } from './parse';
import { buildState, buildTrafficLight } from './serializeTrafficLight';

/** 归一 kind → classic `agent.type` 字面量（classicTypeToKind 的逆）。 */
const KIND_TO_CLASSIC: Record<ScenarioObstacle['kind'], string> = {
  vehicle: 'VEHICLE',
  pedestrian: 'PEDESTRIAN',
  staticObstacle: 'UNKNOWN_UNMOVABLE',
  bicycle: 'BICYCLE',
  // classic 没有 miscObject；静态杂项物体按 UNKNOWN_UNMOVABLE 落盘（parse 回来是 staticObstacle）。
  miscObject: 'UNKNOWN_UNMOVABLE',
  // classic enum 没有 UNKNOWN；UNKNOWN_MOVABLE 是合法值且 parse 回来仍归为 unknown。
  unknown: 'UNKNOWN_MOVABLE',
};

/**
 * 把归一化文档序列化回 Apollo scenario JSON。
 *
 * **preserve-and-patch**：以 `doc.raw` 的深拷贝为基线，**就地覆写**已存在的
 * 标量字段（不重建嵌套对象），从而：
 *   - 未编辑的文档 → 写回完全相同的值 → 与原文件深度相等（无损 round-trip）；
 *   - 已编辑的字段 → 新值写入既有结构 → 同级未建模字段（trafficFlow 等）原样保留。
 * 新建障碍物（ref===null）按 openscenario 规范结构追加。
 */
export function serializeScenario(doc: ScenarioDoc): Record<string, unknown> {
  const out = deepClone(doc.raw);
  const scenario = isRecord(out.scenario) ? out.scenario : (out.scenario = {});
  nameCounter = 0;

  if (doc.format === 'openscenario') {
    patchMetaOpenScenario(scenario, doc);
    patchEgoOpenScenario(scenario, doc.ego);
    patchObstaclesOpenScenario(scenario, doc.obstacles);
    patchTrafficLightsOpenScenario(scenario, doc.trafficLights);
  } else {
    patchMetaClassic(scenario, doc);
    patchEgoClassic(scenario, doc.ego);
    patchObstaclesClassic(scenario, doc.obstacles);
    patchTrafficLightsClassic(scenario, doc.trafficLights);
  }
  return out;
}

// ─── in-place scalar patch helpers ──────────────────────────────────────────

/** 写入数值（undefined 跳过）。用于 ego 速度/加速度等可选标量。 */
function setIfPresent(obj: Record<string, unknown>, key: string, value: number | undefined): void {
  if (value === undefined) return;
  obj[key] = value;
}

function asRecord(parent: Record<string, unknown>, key: string): Record<string, unknown> | null {
  return isRecord(parent[key]) ? (parent[key] as Record<string, unknown>) : null;
}

// ─── openscenario: ego ──────────────────────────────────────────────────────

function patchEgoOpenScenario(scenario: Record<string, unknown>, ego: ScenarioEgo): void {
  let aci = asRecord(scenario, 'autoCarInfo');
  if (!aci) {
    const hasData =
      ego.start !== undefined ||
      ego.end !== undefined ||
      ego.waypoints.length > 0 ||
      ego.startVelocity !== undefined ||
      ego.startAcceleration !== undefined ||
      ego.parkingPoint !== undefined;
    if (!hasData) return;
    aci = scenario.autoCarInfo = {};
  }
  if (ego.start !== undefined) {
    const start = asRecord(aci, 'start');
    if (start) patchWorldXY(start, ego.start);
    else aci.start = buildPoint(ego.start);
  }
  if (ego.end !== undefined) {
    const end = asRecord(aci, 'end');
    if (end) patchWorldXY(end, ego.end);
    else aci.end = buildPoint(ego.end);
  }
  const rr = asRecord(aci, 'routingRequest');
  if (rr) {
    const existing = Array.isArray(rr.waypoint) ? rr.waypoint : null;
    if (existing && existing.length === ego.waypoints.length) {
      // 顶点数一致逐点就地覆写（无损）。
      existing.forEach((w, i) => {
        const wp = ego.waypoints[i];
        if (isRecord(w) && wp) patchOpenScenarioWaypoint(w, wp);
      });
    } else if (existing || ego.waypoints.length > 0) {
      // 数目变化或新增：重建数组（仅当原本有 waypoint 或确有航点要写，避免凭空加键）。
      rr.waypoint = ego.waypoints.map(buildOpenScenarioWaypoint);
    }
  } else if (ego.waypoints.length > 0) {
    aci.routingRequest = {
      waypoint: ego.waypoints.map(buildOpenScenarioWaypoint),
    };
  }
  setIfPresent(aci, 'startVelocity', ego.startVelocity);
  setIfPresent(aci, 'startAcceleration', ego.startAcceleration);
  if (ego.parkingPoint) {
    const pp = asRecord(aci, 'parkingPoint');
    if (pp) patchParkingPoint(pp, ego.parkingPoint);
    else aci.parkingPoint = buildPoint(ego.parkingPoint);
  } else if (
    isRecord(aci.parkingPoint) &&
    typeof aci.parkingPoint.x === 'number' &&
    typeof aci.parkingPoint.y === 'number'
  ) {
    delete aci.parkingPoint;
  }
}

/** openscenario LaneWaypoint：{ pose: PointEnu{x,y,z}, heading }。z/h 缺省时不写键。 */
function buildOpenScenarioWaypoint(wp: WorldPoint): Record<string, unknown> {
  const pose: Record<string, unknown> = { x: wp.x, y: wp.y };
  if (typeof wp.z === 'number') pose.z = wp.z;
  const out: Record<string, unknown> = { pose };
  if (typeof wp.h === 'number') out.heading = wp.h;
  return out;
}

/** 同数覆写既有 waypoint：保留 laneId 等额外键；h 优先沿用既有 pose 键，否则写 schema 的 heading。 */
function patchOpenScenarioWaypoint(raw: Record<string, unknown>, wp: WorldPoint): void {
  const pose = asRecord(raw, 'pose') ?? (raw.pose = {});
  pose.x = wp.x;
  pose.y = wp.y;
  if (typeof wp.z === 'number') pose.z = wp.z;
  else delete pose.z;
  if (typeof wp.h !== 'number') {
    delete pose.h;
    delete pose.heading;
    delete raw.heading;
    return;
  }
  if (typeof pose.h === 'number' || 'h' in pose) pose.h = wp.h;
  else if (typeof pose.heading === 'number' || 'heading' in pose) pose.heading = wp.h;
  else raw.heading = wp.h;
}

/** parkingPoint：parse 完整读 z/h，模型缺省即删除 raw 可选键（清空输入能落盘）。 */
function patchParkingPoint(target: Record<string, unknown>, p: WorldPoint): void {
  patchWorldXY(target, p);
  if (typeof p.z !== 'number') delete target.z;
  if (typeof p.h !== 'number') {
    delete target.h;
    delete target.heading;
  }
}

function buildPoint(p: WorldPoint): Record<string, unknown> {
  const out: Record<string, unknown> = { x: p.x, y: p.y };
  if (typeof p.z === 'number') out.z = p.z;
  if (typeof p.h === 'number') out.heading = p.h;
  return out;
}

/** 写 {x,y} 与可选高度/朝向（h 优先、其次 heading；raw 原本无朝向键时仅在 p.h 有值才新增）。 */
function patchWorldXY(target: Record<string, unknown> | null, p: WorldPoint): void {
  if (!target) return;
  target.x = p.x;
  target.y = p.y;
  if (typeof p.z === 'number') target.z = p.z;
  if (typeof p.h !== 'number') return;
  if (typeof target.h === 'number') target.h = p.h;
  else if ('heading' in target) target.heading = p.h;
  else if (!('h' in target)) target.heading = p.h;
}

// ─── openscenario: obstacles ────────────────────────────────────────────────

function patchObstaclesOpenScenario(
  scenario: Record<string, unknown>,
  obstacles: ScenarioObstacle[],
): void {
  const hasNew = obstacles.some((o) => !o.ref);
  // privateless 障碍物若被编辑出运动，需要 append private（见 needsPrivateFor）。
  const needsPrivate = obstacles.some(
    (o) => o.ref?.kind === 'openscenario' && o.ref.privateIndex === undefined && hasMotion(o),
  );
  const { objs, privates } = resolveOpenScenarioArrays(scenario, hasNew || needsPrivate);
  const removedNames = removedEntityNames(objs, obstacles);

  // 先 patch 既有项（此时 ref 索引仍有效），再按存活索引剪枝（删除回写），最后 append 新建。
  for (const ob of obstacles) {
    if (ob.ref && ob.ref.kind === 'openscenario') {
      patchOneObstacleOpenScenario(ob, objs, privates);
    }
  }
  pruneBySurvivors(
    objs,
    survivorIndices(obstacles, (o) => o.ref?.objIndex),
  );
  pruneBySurvivors(
    privates,
    survivorIndices(obstacles, (o) => o.ref?.privateIndex),
  );

  if (objs && privates) appendObstaclesOpenScenario(obstacles, objs, privates);

  const sb = asRecord(scenario, 'storyboard');
  if (sb) {
    appendEventsOpenScenario(sb, obstacles);
    pruneStoryboardForRemovedEntities(sb, removedNames);
  } else if (obstacles.some((o) => o.events.some((e) => !e.ref))) {
    appendEventsOpenScenario((scenario.storyboard = {}) as Record<string, unknown>, obstacles);
  }
}

/** 计算本次序列化中被删除的实体名（raw scenarioObjects 原有、但在存活集合里消失的名字）。 */
function removedEntityNames(objs: unknown[] | null, obstacles: ScenarioObstacle[]): Set<string> {
  const removed = new Set<string>();
  if (!objs) return removed;
  const survivors = new Set(obstacles.map((ob) => ob.name));
  for (const obj of objs) {
    if (!isRecord(obj)) continue;
    const name = str(obj.name, String(num(obj.id)));
    if (name !== '' && !survivors.has(name)) removed.add(name);
  }
  return removed;
}

/** prune 之后追加：新建障碍物（obj+private），以及 private-less 但被编辑出运动的障碍物（仅 private）。 */
function appendObstaclesOpenScenario(
  obstacles: ScenarioObstacle[],
  objs: unknown[],
  privates: unknown[],
): void {
  for (const ob of obstacles) {
    if (!ob.ref) {
      // 新建障碍物：按规范结构追加。raw 不含本实体，故每次 serialize 都从克隆重新追加 → 幂等。
      objs.push(buildScenarioObject(ob));
      privates.push(buildPrivate(ob));
    } else if (
      ob.ref.kind === 'openscenario' &&
      ob.ref.privateIndex === undefined &&
      hasMotion(ob)
    ) {
      // C5：scenarioObject 存在但解析时无对应 private，且已被编辑出运动 → 追加 private（按 name 关联）。
      // 从纯净克隆每次重建 → 幂等；未编辑（无运动）的 privateless 障碍物不追加，保 round-trip 无损。
      privates.push(buildPrivate(ob));
    }
  }
}

/** 障碍物是否有非平凡运动（用于判断 privateless 障碍物是否被编辑过 → 需 append private）。 */
function hasMotion(ob: ScenarioObstacle): boolean {
  return (
    ob.position.x !== 0 || ob.position.y !== 0 || ob.initialSpeed !== 0 || ob.trajectory.length > 0
  );
}

/** 收集存活的原始数组索引（来自带 ref 的实体）。 */
function survivorIndices<T>(items: T[], pick: (t: T) => number | undefined): Set<number> {
  const set = new Set<number>();
  for (const it of items) {
    const i = pick(it);
    if (typeof i === 'number') set.add(i);
  }
  return set;
}

/**
 * 按存活索引就地剪枝数组：丢弃原始范围内未被任何存活实体引用的项（= 已删除的实体），
 * 保留顺序与 append 段（索引 ≥ 调用时长度的新项不在此函数职责内，调用顺序保证 append 在剪枝后）。
 * 无删除时存活集含全部索引 → 原样保留（保 round-trip 无损）。
 */
function pruneBySurvivors(arr: unknown[] | null, survivors: Set<number>): void {
  if (!arr) return;
  const kept = arr.filter((_, i) => survivors.has(i));
  if (kept.length !== arr.length) arr.splice(0, arr.length, ...kept);
}

/**
 * 解析 openscenario 的 scenarioObjects / privates 数组。
 * patch 路径只读导航既有数组（不存在则 null，不补键）；append 路径（hasNew）
 * 才补建 entities/storyboard.init.actions 链路 + 数组，保证只在新增实体时改结构。
 */
function resolveOpenScenarioArrays(
  scenario: Record<string, unknown>,
  hasNew: boolean,
): { objs: unknown[] | null; privates: unknown[] | null } {
  let entities = asRecord(scenario, 'entities');
  let objs = entities && Array.isArray(entities.scenarioObjects) ? entities.scenarioObjects : null;
  const sb = asRecord(scenario, 'storyboard');
  let actions = sb && asRecord(asRecord(sb, 'init') ?? {}, 'actions');
  let privates = actions && Array.isArray(actions.privates) ? actions.privates : null;

  if (hasNew) {
    entities = entities ?? (scenario.entities = {});
    objs = ensureArray(entities, 'scenarioObjects');
    const sbR = sb ?? (scenario.storyboard = {});
    const init = asRecord(sbR, 'init') ?? (sbR.init = {});
    actions = asRecord(init, 'actions') ?? (init.actions = {});
    privates = ensureArray(actions, 'privates');
  }
  return { objs, privates };
}

/** 取/建一个数组属性。 */
function ensureArray(parent: Record<string, unknown>, key: string): unknown[] {
  if (!Array.isArray(parent[key])) parent[key] = [];
  return parent[key] as unknown[];
}

/** openscenario kind → entityObject 子树（保留 category；缺省用该 kind 的规范默认值）。 */
function buildEntityObject(ob: ScenarioObstacle): Record<string, unknown> {
  const bb = {
    boundingBox: {
      dimensions: {
        length: ob.dimensions.length,
        width: ob.dimensions.width,
        height: ob.dimensions.height,
      },
    },
  };
  if (ob.kind === 'vehicle' || ob.kind === 'bicycle') {
    return { vehicle: { vehicleCategory: vehicleCategoryFor(ob), ...bb } };
  }
  if (ob.kind === 'pedestrian') {
    const category =
      ob.category && (PEDESTRIAN_CATEGORY_VALUES as readonly string[]).includes(ob.category)
        ? ob.category
        : 'pedestrian';
    return { pedestrian: { pedestrianCategory: category, ...bb } };
  }
  if (ob.kind === 'miscObject') {
    const category =
      ob.category && (MISC_OBJECT_CATEGORY_VALUES as readonly string[]).includes(ob.category)
        ? ob.category
        : 'none';
    return { miscObject: { miscObjectCategory: category, ...bb } };
  }
  if (ob.kind === 'unknown') {
    // OS 没有 unknown holder；落到 miscObject(none) 而不是 unknownUnmovableObject，
    // 避免重新解析时被折叠成 staticObstacle（保 kind 稳定）。
    return { miscObject: { miscObjectCategory: 'none', ...bb } };
  }
  return { unknownUnmovableObject: { ...bb } };
}

/** vehicle/bicycle 的 vehicleCategory：bicycle 固定 bicycle；vehicle 保留非 bicycle 的原始类别。 */
function vehicleCategoryFor(ob: ScenarioObstacle): string {
  if (ob.kind === 'bicycle') return 'bicycle';
  return ob.category && ob.category !== 'bicycle' ? ob.category : 'car';
}

function buildScenarioObject(ob: ScenarioObstacle): Record<string, unknown> {
  return { name: ob.name, id: ob.apolloId, entityObject: buildEntityObject(ob) };
}

/** 既有 entityObject 当前对应的归一 kind（parseEntityObject 的逆，用于判断是否变更）。 */
function entityObjectKind(eo: Record<string, unknown>): ObstacleKind {
  if (isRecord(eo.vehicle)) {
    return str(eo.vehicle.vehicleCategory) === 'bicycle' ? 'bicycle' : 'vehicle';
  }
  if (isRecord(eo.pedestrian)) return 'pedestrian';
  if (isRecord(eo.miscObject)) return 'miscObject';
  if (isRecord(eo.unknownUnmovableObject)) return 'staticObstacle';
  return 'unknown';
}

/** 新障碍物的 init.privates 条目：teleport + speed (+ routing 若有轨迹)。 */
function buildPrivate(ob: ScenarioObstacle): Record<string, unknown> {
  const wp: Record<string, unknown> = { x: ob.position.x, y: ob.position.y };
  if (typeof ob.position.z === 'number') wp.z = ob.position.z;
  if (typeof ob.position.h === 'number') wp.h = ob.position.h;
  if (typeof ob.position.v === 'number') wp.v = ob.position.v;
  const privateActions: Record<string, unknown>[] = [
    { teleportAction: { position: { worldPosition: wp } } },
    {
      longitudinalAction: {
        speedAction: {
          speedActionDynamics: { dynamicsDimension: 'distance', dynamicsShape: 'linear', value: 0 },
          speedActionTarget: { absoluteTargetSpeed: { value: ob.initialSpeed } },
        },
      },
    },
  ];
  if (ob.trajectory.length > 0) {
    privateActions.push(buildRoutingAction(ob.trajectory));
  }
  return { entityRef: { entityRef: ob.name }, privateActions };
}

function buildRoutingAction(trajectory: TrajectoryVertex[]): Record<string, unknown> {
  return {
    routingAction: {
      followTrajectoryAction: {
        trajectoryRef: {
          trajectory: { shape: { polyline: { vertices: trajectory.map(buildVertex) } } },
        },
      },
    },
  };
}

// ─── openscenario: 动态事件 (storyboard.stories) ─────────────────────────────

/** 回写事件：已有 ref 的就地 patch；剪除被删除的建模事件；新事件 append 到对应 actor。 */
function appendEventsOpenScenario(
  sb: Record<string, unknown>,
  obstacles: ScenarioObstacle[],
): void {
  // 已有 stories 才 patch/prune；仅当有新事件时才创建 stories（避免给原本无 stories 的文件凭空加键）。
  const existingStories = Array.isArray(sb.stories) ? sb.stories : null;
  if (existingStories) {
    for (const ob of obstacles) {
      for (const ev of ob.events) {
        if (ev.ref) patchExistingEvent(existingStories, ev, ob.name);
      }
    }
    pruneStoryEvents(existingStories, survivorEventKeys(obstacles));
  }
  for (const ob of obstacles) {
    for (const ev of ob.events) {
      if (!ev.ref) appendNewEvent(ensureArray(sb, 'stories'), ob.name, ev);
    }
  }
}

/** 存活事件的来源路径键集合（删除障碍物 / removeEvent 后，其建模事件不再出现于此集 → 被剪除）。 */
function survivorEventKeys(obstacles: ScenarioObstacle[]): Set<string> {
  const set = new Set<string>();
  for (const ob of obstacles) {
    for (const ev of ob.events) {
      const r = ev.ref;
      if (r) set.add(`${r.storyIndex}/${r.actIndex}/${r.mgIndex}/${r.manIndex}/${r.eventIndex}`);
    }
  }
  return set;
}

/**
 * 剪除已删除的建模事件：遍历 stories 的每个 maneuver.events，丢弃“原本被建模(isModeledRawEvent)
 * 但已不在存活集”的项；不可识别的事件一律保留（保 round-trip 无损）。无删除时存活集含全部建模事件 → 原样保留。
 */
function pruneStoryEvents(stories: unknown[], survivors: Set<string>): void {
  stories.forEach((story, storyIndex) => {
    if (!isRecord(story) || !Array.isArray(story.acts)) return;
    story.acts.forEach((act, actIndex) => {
      if (!isRecord(act) || !Array.isArray(act.maneuverGroups)) return;
      act.maneuverGroups.forEach((mg, mgIndex) => {
        if (!isRecord(mg) || !Array.isArray(mg.maneuvers)) return;
        mg.maneuvers.forEach((man, manIndex) => {
          if (!isRecord(man) || !Array.isArray(man.events)) return;
          const kept = man.events.filter((ev, eventIndex) => {
            if (!isModeledRawEvent(ev)) return true; // 未建模 → 保留
            return survivors.has(`${storyIndex}/${actIndex}/${mgIndex}/${manIndex}/${eventIndex}`);
          });
          if (kept.length !== man.events.length) man.events = kept;
        });
      });
    });
  });
}

function patchExistingEvent(stories: unknown[], ev: ScenarioEvent, actorName: string): void {
  const r = ev.ref!;
  const story = stories[r.storyIndex];
  const act = nthRecord(story, 'acts', r.actIndex);
  const mg = nthRecord(act, 'maneuverGroups', r.mgIndex);
  const man = nthRecord(mg, 'maneuvers', r.manIndex);
  const rawEv = man && Array.isArray(man.events) ? man.events[r.eventIndex] : undefined;
  if (isRecord(rawEv)) writeEventInto(rawEv, ev, actorName);
}

/** 取 record.key[i] 若为对象。 */
function nthRecord(parent: unknown, key: string, i: number): Record<string, unknown> | undefined {
  if (!isRecord(parent) || !Array.isArray(parent[key])) return undefined;
  const v = parent[key][i];
  return isRecord(v) ? v : undefined;
}

/** 把建模过的事件值就地写进既有 raw 事件（只覆写标量叶子，保留同级未建模字段与键序）。 */
function writeEventInto(
  rawEv: Record<string, unknown>,
  ev: ScenarioEvent,
  actorName: string,
): void {
  if (ev.name) rawEv.name = ev.name;
  else if (typeof rawEv.name === 'string') rawEv.name = ev.name;
  writeEventActionsInto(rawEv, ev);
  if (ev.trigger) {
    const trig = asRecord(rawEv, 'startTrigger');
    if (trig) writeTriggerInto(trig, ev, actorName);
    else rawEv.startTrigger = buildStartTrigger(actorName, ev.trigger);
  } else {
    delete rawEv.startTrigger;
  }
}

/** 事件的动作序列：多动作事件用 `actions`（首项以 `action` 为准），否则只有 `action`。 */
function eventActionTargets(ev: ScenarioEvent): ScenarioEventAction[] {
  if (!ev.actions || ev.actions.length === 0) return [ev.action];
  return ev.actions.map((a, i) => (i === 0 ? ev.action : a));
}

function writeEventActionsInto(rawEv: Record<string, unknown>, ev: ScenarioEvent): void {
  const existing = Array.isArray(rawEv.actions) ? rawEv.actions : [];
  const records = existing.filter(isRecord);
  const targets = eventActionTargets(ev);
  if (records.length === 0) {
    const arr: unknown[] = [{ name: cryptoName(), privateAction: buildEventAction(targets[0]!) }];
    for (let i = 1; i < targets.length; i++) {
      arr.push({ name: cryptoName(), privateAction: buildEventAction(targets[i]!) });
    }
    rawEv.actions = arr;
    return;
  }
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i]!;
    let record = records[i];
    if (!record) {
      const created = { name: cryptoName(), privateAction: buildEventAction(target) };
      existing.push(created);
      record = created;
      records.push(record);
      continue;
    }
    const pa = asRecord(record, 'privateAction');
    if (pa && eventActionMatches(pa, target.kind)) patchEventActionInto(pa, target);
    else record.privateAction = buildEventAction(target);
  }
  const extras = records.slice(targets.length);
  if (extras.length > 0 && extras.every((record) => isModeledRawActionRecord(record))) {
    const extra = new Set(extras);
    const kept = existing.filter((a) => !(isRecord(a) && extra.has(a)));
    existing.splice(0, existing.length, ...kept);
  }
}

/** 就地覆写 speed/laneChange 的标量叶子。 */
function patchEventActionInto(pa: Record<string, unknown>, action: ScenarioEventAction): void {
  if (action.kind === 'speed') {
    delete pa.lateralAction;
    const longitudinalAction = asRecord(pa, 'longitudinalAction') ?? (pa.longitudinalAction = {});
    const sa =
      asRecord(longitudinalAction, 'speedAction') ??
      (longitudinalAction.speedAction = {
        speedActionDynamics: {},
        speedActionTarget: { absoluteTargetSpeed: {} },
      });
    const dyn = asRecord(sa, 'speedActionDynamics');
    const dynamics = dyn ?? (sa.speedActionDynamics = {});
    dynamics.dynamicsDimension = action.dynamicsDimension;
    dynamics.dynamicsShape = action.dynamicsShape;
    dynamics.value = action.dynamicsValue;
    writeSpeedActionTarget(
      asRecord(sa, 'speedActionTarget') ?? (sa.speedActionTarget = {}),
      action,
    );
  } else {
    delete pa.longitudinalAction;
    const lateralAction = asRecord(pa, 'lateralAction') ?? (pa.lateralAction = {});
    const lca =
      asRecord(lateralAction, 'laneChangeAction') ??
      (lateralAction.laneChangeAction = {
        laneChangeActionDynamics: {},
        laneChangeTarget: { relativeTargetLane: {} },
      });
    const dyn = asRecord(lca, 'laneChangeActionDynamics') ?? (lca.laneChangeActionDynamics = {});
    dyn.dynamicsDimension = action.dynamicsDimension;
    dyn.dynamicsShape = 'linear';
    dyn.value = action.dynamicsValue;
    const target = asRecord(lca, 'laneChangeTarget') ?? (lca.laneChangeTarget = {});
    const rel = asRecord(target, 'relativeTargetLane') ?? (target.relativeTargetLane = {});
    if (action.targetRef) rel.entityRef = { entityRef: action.targetRef };
    else delete rel.entityRef;
    rel.value = action.relativeTargetLane;
  }
}

function writeSpeedActionTarget(
  target: Record<string, unknown>,
  action: ScenarioEventAction,
): void {
  if (action.kind !== 'speed') return;
  if (action.relativeTargetSpeed) {
    delete target.absoluteTargetSpeed;
    const rel = asRecord(target, 'relativeTargetSpeed') ?? (target.relativeTargetSpeed = {});
    const ref = asRecord(rel, 'entityRef') ?? (rel.entityRef = {});
    ref.entityRef = action.relativeTargetSpeed.entityRef;
    rel.speedTargetValueType = action.relativeTargetSpeed.valueType;
    rel.value = action.relativeTargetSpeed.value;
    return;
  }
  delete target.relativeTargetSpeed;
  const abs = asRecord(target, 'absoluteTargetSpeed') ?? (target.absoluteTargetSpeed = {});
  abs.value = action.targetSpeed;
}

function eventActionMatches(
  pa: Record<string, unknown>,
  kind: ScenarioEvent['action']['kind'],
): boolean {
  if (kind === 'speed') {
    return Boolean(asRecord(asRecord(pa, 'longitudinalAction') ?? {}, 'speedAction'));
  }
  return Boolean(asRecord(asRecord(pa, 'lateralAction') ?? {}, 'laneChangeAction'));
}

/** 把触发值就地写进既有 startTrigger 的首个条件（只覆写 value/rule/position 标量）。 */
function writeTriggerInto(
  trig: Record<string, unknown>,
  ev: ScenarioEvent,
  actorName: string,
): void {
  const trigger = ev.trigger!;
  const groups = Array.isArray(trig.conditionGroups) ? trig.conditionGroups : null;
  if (!groups) {
    trig.conditionGroups = [{ conditions: [buildTriggerCondition(actorName, trigger)] }];
    return;
  }
  let g0 = groups.find(isRecord);
  if (!g0) {
    g0 = { conditions: [buildTriggerCondition(actorName, trigger)] };
    groups.push(g0);
    return;
  }
  const conds = Array.isArray(g0.conditions) ? g0.conditions : null;
  if (!conds) {
    g0.conditions = [buildTriggerCondition(actorName, trigger)];
    return;
  }
  const c0 = conds.find(isRecord);
  if (!c0) {
    conds.push(buildTriggerCondition(actorName, trigger));
  } else if (conditionMatchesTrigger(c0, trigger.kind)) {
    patchConditionInto(c0, trigger, actorName);
  } else {
    replaceConditionInto(c0, actorName, trigger);
  }
}

function patchConditionInto(
  c0: Record<string, unknown>,
  trigger: ScenarioTrigger,
  actorName: string,
): void {
  patchConditionMetaInto(c0, trigger);
  if (trigger.kind === 'simulationTime') {
    const st = asRecord(asRecord(c0, 'byValueCondition') ?? {}, 'simulationTimeCondition');
    if (st) {
      st.rule = trigger.rule;
      st.value = trigger.value;
    }
    return;
  }
  const ec = asRecord(asRecord(c0, 'byEntityCondition') ?? {}, 'entityCondition');
  if (!ec) return;
  const dc =
    trigger.kind === 'distance'
      ? asRecord(ec, 'distanceCondition')
      : asRecord(ec, 'relativeDistanceCondition');
  if (!dc) return;
  dc.rule = trigger.rule;
  dc.value = trigger.value;
  if (trigger.kind === 'distance') {
    delete dc.entityRef;
    if (trigger.position) {
      const pos = asRecord(dc, 'position') ?? (dc.position = {});
      const wp = asRecord(pos, 'worldPosition') ?? (pos.worldPosition = {});
      wp.x = trigger.position.x;
      wp.y = trigger.position.y;
    } else {
      delete dc.position;
    }
  }
  if (trigger.relativeDistanceType) {
    dc.relativeDistanceType = trigger.relativeDistanceType;
  } else {
    delete dc.relativeDistanceType;
  }
  if (trigger.kind === 'relativeDistance') {
    delete dc.position;
    if (trigger.targetRef) dc.entityRef = { entityRef: trigger.targetRef };
    else delete dc.entityRef;
  }
  patchTriggeringEntitiesInto(c0, trigger, actorName);
}

/** 覆写 condition 级元数据（仅写模型带值的键；模型缺省=保留 raw 原样，保 round-trip）。 */
function patchConditionMetaInto(c0: Record<string, unknown>, trigger: ScenarioTrigger): void {
  if (
    trigger.conditionEdge !== undefined &&
    ('conditionEdge' in c0 || trigger.conditionEdge !== 'none')
  ) {
    c0.conditionEdge = trigger.conditionEdge;
  }
  if (trigger.conditionName !== undefined) {
    if (trigger.conditionName) c0.name = trigger.conditionName;
    else if ('name' in c0) delete c0.name;
  }
  if (trigger.delay !== undefined) c0.delay = trigger.delay;
}

/**
 * 覆写 byEntityCondition.triggeringEntities（rule + refs）。
 * raw 原本没有该键时，只有模型偏离默认（any + 所属 actor）才补建 —— 默认值不写键，保 round-trip。
 */
function patchTriggeringEntitiesInto(
  c0: Record<string, unknown>,
  trigger: ScenarioTrigger,
  actorName: string,
): void {
  if (trigger.kind === 'simulationTime') return;
  const byEntity = asRecord(c0, 'byEntityCondition');
  if (!byEntity) return;
  const rule = trigger.triggeringEntitiesRule;
  const refs = trigger.triggeringEntityRefs;
  const existing = asRecord(byEntity, 'triggeringEntities');
  if (existing) {
    if (rule && existing.triggeringEntitiesRule !== rule) existing.triggeringEntitiesRule = rule;
    if (refs && !sameRawEntityRefs(existing.entityRefs, refs)) {
      existing.entityRefs = refs.map((name) => ({ entityRef: name }));
    }
    return;
  }
  const effectiveRule = rule ?? 'any';
  const effectiveRefs = refs && refs.length > 0 ? refs : [actorName];
  const isDefault =
    effectiveRule === 'any' && effectiveRefs.length === 1 && effectiveRefs[0] === actorName;
  if (isDefault) return;
  byEntity.triggeringEntities = {
    triggeringEntitiesRule: effectiveRule,
    entityRefs: effectiveRefs.map((name) => ({ entityRef: name })),
  };
}

/** raw entityRefs 是否已与模型 refs 等价（等价则不动 raw，保留原形状与键序）。 */
function sameRawEntityRefs(rawRefs: unknown, refs: readonly string[]): boolean {
  if (!Array.isArray(rawRefs) || rawRefs.length !== refs.length) return false;
  return rawRefs.every((raw, i) => {
    const name = isRecord(raw) ? str(raw.entityRef) : typeof raw === 'string' ? raw : '';
    return name === refs[i];
  });
}

function conditionMatchesTrigger(
  c0: Record<string, unknown>,
  kind: ScenarioTrigger['kind'],
): boolean {
  if (kind === 'simulationTime') {
    return Boolean(asRecord(asRecord(c0, 'byValueCondition') ?? {}, 'simulationTimeCondition'));
  }
  const ec = asRecord(asRecord(c0, 'byEntityCondition') ?? {}, 'entityCondition');
  return kind === 'distance'
    ? Boolean(ec && asRecord(ec, 'distanceCondition'))
    : Boolean(ec && asRecord(ec, 'relativeDistanceCondition'));
}

function replaceConditionInto(
  c0: Record<string, unknown>,
  actorName: string,
  trigger: ScenarioTrigger,
): void {
  delete c0.byValueCondition;
  delete c0.byEntityCondition;
  Object.assign(c0, buildConditionWithEntities(actorName, trigger));
}

function buildStartTrigger(
  actorName: string,
  trigger: NonNullable<ScenarioEvent['trigger']>,
): Record<string, unknown> {
  return {
    conditionGroups: [
      {
        conditions: [buildTriggerCondition(actorName, trigger)],
      },
    ],
  };
}

function buildTriggerCondition(
  actorName: string,
  trigger: NonNullable<ScenarioEvent['trigger']>,
): Record<string, unknown> {
  return {
    conditionEdge: trigger.conditionEdge ?? 'none',
    ...(trigger.conditionName ? { name: trigger.conditionName } : {}),
    ...(typeof trigger.delay === 'number' ? { delay: trigger.delay } : {}),
    ...buildConditionWithEntities(actorName, trigger),
  };
}

function appendNewEvent(stories: unknown[], actorName: string, ev: ScenarioEvent): void {
  const mg = findOrCreateManeuverGroup(stories, actorName);
  const maneuvers = ensureArray(mg, 'maneuvers');
  let man = maneuvers.find(isRecord);
  if (!man) {
    man = { events: [] };
    maneuvers.push(man);
  }
  ensureArray(man, 'events').push(buildEvent(actorName, ev));
}

/** 找到 actor 匹配的 maneuverGroup，没有则建一条完整 story→act→mg 链。 */
function findOrCreateManeuverGroup(stories: unknown[], actorName: string): Record<string, unknown> {
  for (const story of stories) {
    if (!isRecord(story) || !Array.isArray(story.acts)) continue;
    for (const act of story.acts) {
      if (!isRecord(act) || !Array.isArray(act.maneuverGroups)) continue;
      for (const mg of act.maneuverGroups) {
        if (isRecord(mg) && mgActorMatches(mg, actorName)) return mg;
      }
    }
  }
  const mg: Record<string, unknown> = {
    actors: { entityRefs: [{ entityRef: actorName }] },
    maneuvers: [],
  };
  stories.push({ acts: [{ maneuverGroups: [mg] }] });
  return mg;
}

function mgActorMatches(mg: Record<string, unknown>, actorName: string): boolean {
  const actors = asRecord(mg, 'actors');
  const refs = actors && Array.isArray(actors.entityRefs) ? actors.entityRefs : [];
  return refs.some((r) => isRecord(r) && r.entityRef === actorName);
}

/** 实体被删除后清理 storyboard：移除 actors 中对已删实体的引用、丢弃空 maneuverGroup、
 *  剪掉引用已删实体的事件（triggeringEntities / relativeDistanceCondition / 动作目标等）。 */
function pruneStoryboardForRemovedEntities(
  sb: Record<string, unknown>,
  removedNames: ReadonlySet<string>,
): void {
  if (removedNames.size === 0) return;
  const stories = Array.isArray(sb.stories) ? sb.stories : [];
  for (const story of stories) {
    if (!isRecord(story) || !Array.isArray(story.acts)) continue;
    for (const act of story.acts) {
      if (!isRecord(act) || !Array.isArray(act.maneuverGroups)) continue;
      let dropped = false;
      const groups = act.maneuverGroups;
      for (let i = groups.length - 1; i >= 0; i--) {
        const mg = groups[i];
        if (!isRecord(mg)) continue;
        if (pruneManeuverGroupActors(mg, removedNames)) {
          groups.splice(i, 1);
          dropped = true;
          continue;
        }
        pruneManeuverGroupEvents(mg, removedNames);
      }
      if (dropped && groups.length === 0) delete act.maneuverGroups;
    }
  }
}

/** 从 maneuverGroup.actors.entityRefs 移除已删实体引用；返回是否应整体丢弃该组（actors 已空）。 */
function pruneManeuverGroupActors(
  mg: Record<string, unknown>,
  removedNames: ReadonlySet<string>,
): boolean {
  const actors = asRecord(mg, 'actors');
  if (!actors || !Array.isArray(actors.entityRefs)) return false;
  const refs = actors.entityRefs;
  const kept = refs.filter((ref) => {
    const name =
      typeof ref === 'string'
        ? ref
        : isRecord(ref) && typeof ref.entityRef === 'string'
          ? ref.entityRef
          : '';
    return !removedNames.has(name);
  });
  if (kept.length === refs.length) return false;
  if (kept.length === 0) return true;
  actors.entityRefs = kept;
  return false;
}

/** 剪掉 maneuver/events 中引用了已删实体的事件（含触发条件与动作目标引用）。 */
function pruneManeuverGroupEvents(
  mg: Record<string, unknown>,
  removedNames: ReadonlySet<string>,
): void {
  const maneuvers = Array.isArray(mg.maneuvers) ? mg.maneuvers : [];
  for (const man of maneuvers) {
    if (!isRecord(man) || !Array.isArray(man.events)) continue;
    const kept = man.events.filter((ev) => !rawReferencesRemovedEntity(ev, removedNames));
    if (kept.length !== man.events.length) man.events = kept;
  }
}

/** raw 片段里是否出现指向已删实体的 entityRef（字符串或 { entityRef } 形态）。 */
function rawReferencesRemovedEntity(node: unknown, removedNames: ReadonlySet<string>): boolean {
  if (Array.isArray(node)) {
    return node.some((item) => rawReferencesRemovedEntity(item, removedNames));
  }
  if (!isRecord(node)) return false;
  if (typeof node.entityRef === 'string' && removedNames.has(node.entityRef)) return true;
  return Object.values(node).some((value) => rawReferencesRemovedEntity(value, removedNames));
}

function buildEvent(actorName: string, ev: ScenarioEvent): Record<string, unknown> {
  const name = ev.name || cryptoName();
  const actions = eventActionTargets(ev).map((action) => ({
    name: cryptoName(),
    privateAction: buildEventAction(action),
  }));
  const out: Record<string, unknown> = { name, actions };
  if (ev.trigger) {
    out.startTrigger = buildStartTrigger(actorName, ev.trigger);
  }
  return out;
}

/** byEntityCondition 需要 triggeringEntities（模型给 rule/refs，缺省 any + 自身 actor）；simulationTime 不需要。 */
function buildConditionWithEntities(
  actorName: string,
  trigger: NonNullable<ScenarioEvent['trigger']>,
): Record<string, unknown> {
  const cond = buildCondition(trigger);
  if (trigger.kind === 'simulationTime') return cond;
  const byEntity = cond.byEntityCondition as Record<string, unknown>;
  const refs =
    trigger.triggeringEntityRefs && trigger.triggeringEntityRefs.length > 0
      ? trigger.triggeringEntityRefs
      : [actorName];
  return {
    byEntityCondition: {
      triggeringEntities: {
        triggeringEntitiesRule: trigger.triggeringEntitiesRule ?? 'any',
        entityRefs: refs.map((name) => ({ entityRef: name })),
      },
      ...byEntity,
    },
  };
}

function buildEventAction(action: ScenarioEventAction): Record<string, unknown> {
  if (action.kind === 'speed') {
    const target = action.relativeTargetSpeed
      ? {
          relativeTargetSpeed: {
            entityRef: { entityRef: action.relativeTargetSpeed.entityRef },
            speedTargetValueType: action.relativeTargetSpeed.valueType,
            value: action.relativeTargetSpeed.value,
          },
        }
      : { absoluteTargetSpeed: { value: action.targetSpeed } };
    return {
      longitudinalAction: {
        speedAction: {
          speedActionDynamics: {
            dynamicsDimension: action.dynamicsDimension,
            dynamicsShape: 'linear',
            value: action.dynamicsValue,
          },
          speedActionTarget: target,
        },
      },
    };
  }
  const lc = action;
  return {
    lateralAction: {
      laneChangeAction: {
        laneChangeActionDynamics: {
          dynamicsDimension: lc.dynamicsDimension,
          dynamicsShape: 'linear',
          value: lc.dynamicsValue,
        },
        laneChangeTarget: {
          relativeTargetLane: {
            ...(lc.targetRef ? { entityRef: { entityRef: lc.targetRef } } : {}),
            value: lc.relativeTargetLane,
          },
        },
      },
    },
  };
}

function buildCondition(trigger: NonNullable<ScenarioEvent['trigger']>): Record<string, unknown> {
  if (trigger.kind === 'simulationTime') {
    return {
      byValueCondition: {
        simulationTimeCondition: { rule: trigger.rule, value: trigger.value },
      },
    };
  }
  if (trigger.kind === 'distance') {
    const dc: Record<string, unknown> = { rule: trigger.rule, value: trigger.value };
    if (trigger.position) {
      dc.position = { worldPosition: { x: trigger.position.x, y: trigger.position.y } };
    }
    if (trigger.relativeDistanceType) dc.relativeDistanceType = trigger.relativeDistanceType;
    return { byEntityCondition: { entityCondition: { distanceCondition: dc } } };
  }
  const rdc: Record<string, unknown> = { rule: trigger.rule, value: trigger.value };
  if (trigger.targetRef) rdc.entityRef = { entityRef: trigger.targetRef };
  if (trigger.relativeDistanceType) rdc.relativeDistanceType = trigger.relativeDistanceType;
  return { byEntityCondition: { entityCondition: { relativeDistanceCondition: rdc } } };
}

let nameCounter = 0;
function cryptoName(): string {
  // 稳定可复现的事件/动作名（不依赖随机，便于测试与 diff）。
  return `evt-${(nameCounter++).toString(36)}`;
}

function patchOneObstacleOpenScenario(
  ob: ScenarioObstacle,
  objs: unknown[] | null,
  privates: unknown[] | null,
): void {
  const ref = ob.ref!;
  if (objs && ref.objIndex !== undefined) {
    const obj = objs[ref.objIndex];
    if (isRecord(obj)) patchScenarioObject(obj, ob);
  }
  if (privates && ref.privateIndex !== undefined) {
    const priv = privates[ref.privateIndex];
    if (isRecord(priv)) patchPrivateMotion(priv, ob);
  }
}

/** 回写 scenarioObject 的 name/id、kind、category 与尺寸（只在跨 holder 变更时重建 entityObject）。 */
function patchScenarioObject(obj: Record<string, unknown>, ob: ScenarioObstacle): void {
  if ('name' in obj || ob.name) obj.name = ob.name;
  if ('id' in obj || ob.apolloId !== 0) obj.id = ob.apolloId;
  const eo = asRecord(obj, 'entityObject');
  if (!eo) {
    obj.entityObject = buildEntityObject(ob);
    return;
  }
  // kind 变了：vehicle↔bicycle 共用 vehicle holder → 就地改 vehicleCategory（保留 mass/properties/axles 等）；
  // 其余跨 holder 变更才重建 entityObject 子树（与 classic 的 type 重写对称）。
  if (entityObjectKind(eo) !== ob.kind && !patchVehicleFamilyKind(eo, ob)) {
    obj.entityObject = buildEntityObject(ob);
    return;
  }
  patchEntityObjectDims(eo, ob);
  patchEntityObjectCategory(eo, ob);
}

/** vehicle ↔ bicycle 共用 vehicle holder：就地改 vehicleCategory，保留其它子字段。 */
function patchVehicleFamilyKind(eo: Record<string, unknown>, ob: ScenarioObstacle): boolean {
  const v = asRecord(eo, 'vehicle');
  if (!v) return false;
  if (ob.kind !== 'vehicle' && ob.kind !== 'bicycle') return false;
  v.vehicleCategory = vehicleCategoryFor(ob);
  return true;
}

/** 就地覆写类别字面量（仅当模型带 category；缺省时保留 raw 原值，编辑其他字段不丢类别）。 */
function patchEntityObjectCategory(eo: Record<string, unknown>, ob: ScenarioObstacle): void {
  if (ob.category === undefined) return;
  if (ob.kind === 'vehicle' || ob.kind === 'bicycle') {
    const v = asRecord(eo, 'vehicle');
    if (v) v.vehicleCategory = ob.kind === 'bicycle' ? 'bicycle' : ob.category;
    return;
  }
  if (ob.kind === 'pedestrian') {
    const p = asRecord(eo, 'pedestrian');
    if (p) p.pedestrianCategory = ob.category;
    return;
  }
  if (ob.kind === 'miscObject') {
    const m = asRecord(eo, 'miscObject');
    if (m) m.miscObjectCategory = ob.category;
  }
}

function patchEntityObjectDims(eo: Record<string, unknown>, ob: ScenarioObstacle): void {
  const holder =
    asRecord(eo, 'vehicle') ??
    asRecord(eo, 'pedestrian') ??
    asRecord(eo, 'miscObject') ??
    asRecord(eo, 'unknownUnmovableObject');
  const bb = holder && asRecord(holder, 'boundingBox');
  const dims = bb && asRecord(bb, 'dimensions');
  if (!dims) return;
  dims.length = ob.dimensions.length;
  dims.width = ob.dimensions.width;
  dims.height = ob.dimensions.height;
}

function patchPrivateMotion(priv: Record<string, unknown>, ob: ScenarioObstacle): void {
  const actions = Array.isArray(priv.privateActions) ? priv.privateActions : [];
  let hasRoutingAction = false;
  const kept: unknown[] = [];
  for (const a of actions) {
    if (!isRecord(a)) {
      kept.push(a);
      continue;
    }
    if (isRecord(a.teleportAction)) patchWorldPosition(a.teleportAction, ob.position);
    if (isRecord(a.longitudinalAction)) patchSpeedAction(a.longitudinalAction, ob.initialSpeed);
    if (isRecord(a.routingAction)) {
      // 轨迹被删空（如移除最后一个顶点）→ 移除 routingAction，避免留下空 polyline.vertices。
      if (ob.trajectory.length === 0) continue;
      hasRoutingAction = true;
      patchTrajectory(a.routingAction, ob.trajectory);
    }
    kept.push(a);
  }
  if (kept.length !== actions.length) priv.privateActions = kept;
  if (!hasRoutingAction && ob.trajectory.length > 0) {
    ensureArray(priv, 'privateActions').push(buildRoutingAction(ob.trajectory));
  }
}

function patchWorldPosition(teleportAction: Record<string, unknown>, p: WorldPoint): void {
  const pos = asRecord(teleportAction, 'position');
  const wp = pos && asRecord(pos, 'worldPosition');
  if (!wp) return;
  wp.x = p.x;
  wp.y = p.y;
  // 可选字段仅在模型给值时才覆写；模型缺省时保留 raw 原值（partially modeled sparse data）。
  if (typeof p.z === 'number') wp.z = p.z;
  if (typeof p.h === 'number') wp.h = p.h;
  if (typeof p.v === 'number') wp.v = p.v;
}

function patchSpeedAction(longitudinalAction: Record<string, unknown>, speed: number): void {
  const sa = asRecord(longitudinalAction, 'speedAction');
  const tgt = sa && asRecord(sa, 'speedActionTarget');
  const abs = tgt && asRecord(tgt, 'absoluteTargetSpeed');
  if (abs && ('value' in abs || speed !== 0)) abs.value = speed;
}

function patchTrajectory(routingAction: Record<string, unknown>, traj: TrajectoryVertex[]): void {
  const fta = asRecord(routingAction, 'followTrajectoryAction');
  const tr = fta && asRecord(fta, 'trajectoryRef');
  const trajectory = tr && asRecord(tr, 'trajectory');
  const shape = trajectory && asRecord(trajectory, 'shape');
  const poly = shape && asRecord(shape, 'polyline');
  if (!poly || !Array.isArray(poly.vertices)) return;
  // 仅当顶点数一致时逐点就地覆写（保证无损）；数目变化走 rebuild 分支。
  if (poly.vertices.length === traj.length) {
    poly.vertices.forEach((v, i) => {
      const tv = traj[i]!;
      if (isRecord(v)) {
        patchWorldPosition(v, { x: tv.x, y: tv.y, z: tv.z, h: tv.h, v: tv.v });
      }
    });
  } else {
    // 数目变化：重建数组；模型缺省的 z/h/v 尝试沿用同索引 raw 顶点（如地图画轨迹整体替换）。
    const oldVertices = poly.vertices;
    poly.vertices = traj.map((tv, i) =>
      buildVertex(tv, i < oldVertices.length ? oldVertices[i] : undefined),
    );
  }
}

function buildVertex(tv: TrajectoryVertex, rawVertex?: unknown): Record<string, unknown> {
  const rawPos = isRecord(rawVertex) ? asRecord(rawVertex, 'position') : null;
  const rawWp = rawPos && asRecord(rawPos, 'worldPosition');
  const pick = (model: number | undefined, key: string): number | undefined =>
    typeof model === 'number'
      ? model
      : rawWp && typeof rawWp[key] === 'number'
        ? (rawWp[key] as number)
        : undefined;
  const wp: Record<string, unknown> = { x: tv.x, y: tv.y };
  const z = pick(tv.z, 'z');
  if (z !== undefined) wp.z = z;
  if (typeof tv.h === 'number') wp.h = tv.h;
  const v = pick(tv.v, 'v');
  if (v !== undefined) wp.v = v;
  return { position: { worldPosition: wp } };
}

// ─── openscenario: traffic lights ───────────────────────────────────────────

function patchTrafficLightsOpenScenario(
  scenario: Record<string, unknown>,
  lights: ScenarioTrafficLight[],
): void {
  const rn = asRecord(scenario, 'roadNetwork');
  patchTrafficLightList(rn, scenario, 'roadNetwork', lights);
}

// ─── classic ────────────────────────────────────────────────────────────────

function patchEgoClassic(scenario: Record<string, unknown>, ego: ScenarioEgo): void {
  if (ego.start !== undefined) {
    const start = asRecord(scenario, 'start');
    if (start) patchWorldXY(start, ego.start);
    else scenario.start = buildPoint(ego.start);
  }
  if (ego.end !== undefined) {
    const end = asRecord(scenario, 'end');
    if (end) patchWorldXY(end, ego.end);
    else scenario.end = buildPoint(ego.end);
  }
  patchClassicWaypoints(scenario, ego.waypoints);
  setIfPresent(scenario, 'startVelocity', ego.startVelocity);
  setIfPresent(scenario, 'startAcceleration', ego.startAcceleration);
}

/** classic routingRequest.waypoint[]：保留每项 id/s/pose 等额外键，仅增删/覆写 pose 坐标。 */
function patchClassicWaypoints(scenario: Record<string, unknown>, waypoints: WorldPoint[]): void {
  const rr = asRecord(scenario, 'routingRequest');
  if (!rr) {
    if (waypoints.length > 0) {
      scenario.routingRequest = { waypoint: waypoints.map(buildClassicWaypoint) };
    }
    return;
  }
  const existing = Array.isArray(rr.waypoint) ? rr.waypoint : null;
  if (!existing) {
    if (waypoints.length > 0) rr.waypoint = waypoints.map(buildClassicWaypoint);
    return;
  }
  if (existing.length > waypoints.length) existing.splice(waypoints.length);
  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i]!;
    if (i < existing.length) {
      const raw = existing[i];
      if (isRecord(raw)) patchClassicWaypoint(raw, wp);
      else existing[i] = buildClassicWaypoint(wp);
    } else {
      existing.push(buildClassicWaypoint(wp));
    }
  }
}

function buildClassicWaypoint(wp: WorldPoint): Record<string, unknown> {
  const pose: Record<string, unknown> = { x: wp.x, y: wp.y };
  if (typeof wp.z === 'number') pose.z = wp.z;
  const out: Record<string, unknown> = { pose };
  if (typeof wp.h === 'number') out.heading = wp.h;
  return out;
}

function patchClassicWaypoint(raw: Record<string, unknown>, wp: WorldPoint): void {
  const pose = asRecord(raw, 'pose') ?? (raw.pose = {});
  pose.x = wp.x;
  pose.y = wp.y;
  if (typeof wp.z === 'number') pose.z = wp.z;
  else delete pose.z;
  if (typeof wp.h !== 'number') {
    delete pose.h;
    delete pose.heading;
    delete raw.heading;
    return;
  }
  // 既有 pose 中的朝向键就地覆写；否则写到 schema 允许的 waypoint.heading（pose 仅 x/y/z）。
  if (typeof pose.h === 'number' || 'h' in pose) pose.h = wp.h;
  else if (typeof pose.heading === 'number' || 'heading' in pose) pose.heading = wp.h;
  else if (typeof raw.heading === 'number' || 'heading' in raw) raw.heading = wp.h;
  else raw.heading = wp.h;
}

function patchObstaclesClassic(
  scenario: Record<string, unknown>,
  obstacles: ScenarioObstacle[],
): void {
  const hasNew = obstacles.some((o) => !o.ref);
  const agents = Array.isArray(scenario.agent)
    ? scenario.agent
    : hasNew
      ? ensureArray(scenario, 'agent')
      : null;
  if (!agents) return;
  // 先 patch 既有 → 剪枝删除项 → append 新建（与 openscenario 对称）。
  for (const ob of obstacles) {
    if (ob.ref && ob.ref.kind === 'classic' && ob.ref.agentIndex !== undefined) {
      const a = agents[ob.ref.agentIndex];
      if (isRecord(a)) patchOneAgentClassic(a, ob);
    }
  }
  pruneBySurvivors(
    agents,
    survivorIndices(obstacles, (o) => o.ref?.agentIndex),
  );
  for (const ob of obstacles) {
    if (!ob.ref) agents.push(buildAgentClassic(ob));
  }
}

function patchOneAgentClassic(a: Record<string, unknown>, ob: ScenarioObstacle): void {
  a.length = ob.dimensions.length;
  a.width = ob.dimensions.width;
  a.height = ob.dimensions.height;
  if ('id' in a || ob.apolloId !== 0) a.id = ob.apolloId;
  // 仅当 kind 实际被改动时才覆写 type，否则保留原字面量（含未识别变体）以维持无损 round-trip。
  if ('type' in a && classicTypeToKind(typeof a.type === 'string' ? a.type : '') !== ob.kind) {
    a.type = KIND_TO_CLASSIC[ob.kind];
  }
  const sp = asRecord(a, 'startPosition');
  if (sp) {
    sp.x = ob.position.x;
    sp.y = ob.position.y;
    patchClassicHeading(sp, ob.position.h);
  }
  patchClassicInitialSpeed(a, sp, ob);
  // schema classic triggerType enum 仅 DISTANCE/TIME；模型 'NA' 表示不触发 → 删除键。
  if (ob.triggerType === 'NA') delete a.triggerType;
  else a.triggerType = ob.triggerType;
  if (ob.triggerValue !== undefined) a.startDistance = ob.triggerValue;
  else if (typeof a.startDistance === 'number') delete a.startDistance;
  patchClassicMotionType(a, ob.moving);
  patchClassicTrackedPoints(a, ob.trajectory);
}

/** classic startPosition 朝向：镜像 parsePointLike（数值 h 优先于 heading）。 */
function patchClassicHeading(sp: Record<string, unknown>, h: number | undefined): void {
  if (typeof h !== 'number') return;
  if (typeof sp.h === 'number') sp.h = h;
  else if ('heading' in sp) sp.heading = h;
  else if (!('h' in sp)) sp.heading = h;
}

/** classic 初速：schema 使用 startPosition.speed；移除 agent 级 legacy startVelocity。 */
function patchClassicInitialSpeed(
  a: Record<string, unknown>,
  sp: Record<string, unknown> | null,
  ob: ScenarioObstacle,
): void {
  const speed = ob.initialSpeed;
  if (sp) {
    sp.speed = speed;
    delete a.startVelocity;
    return;
  }
  if ('startVelocity' in a) {
    const legacy = typeof a.startVelocity === 'number' ? a.startVelocity : undefined;
    delete a.startVelocity;
    if (legacy !== undefined || speed !== 0) {
      a.startPosition = buildClassicStartPosition(ob);
    }
    return;
  }
  if (speed !== 0) a.startPosition = buildClassicStartPosition(ob);
}

function buildClassicStartPosition(ob: ScenarioObstacle): Record<string, unknown> {
  const sp: Record<string, unknown> = { x: ob.position.x, y: ob.position.y };
  if (typeof ob.position.h === 'number') sp.heading = ob.position.h;
  sp.speed = ob.initialSpeed;
  return sp;
}

/** 写回 classic motiontype（仅已知字面量或从静态变运动时覆写，保留未知原值）。 */
function patchClassicMotionType(a: Record<string, unknown>, moving: boolean): void {
  const target = moving ? 'TRACKED' : 'STATIC';
  if (a.motiontype === 'TRACKED' || a.motiontype === 'STATIC') {
    if (a.motiontype !== target) a.motiontype = target;
  } else if (moving) {
    a.motiontype = 'TRACKED';
  }
}

/** 新建 classic agent。 */
function buildAgentClassic(ob: ScenarioObstacle): Record<string, unknown> {
  const moving = ob.trajectory.length > 1;
  const agent: Record<string, unknown> = {
    id: ob.apolloId,
    width: ob.dimensions.width,
    length: ob.dimensions.length,
    height: ob.dimensions.height,
    type: KIND_TO_CLASSIC[ob.kind],
    motiontype: moving ? 'TRACKED' : 'STATIC',
    startPosition: {
      x: ob.position.x,
      y: ob.position.y,
      heading: ob.position.h ?? 0,
      speed: ob.initialSpeed,
    },
  };
  if (ob.triggerType !== 'NA') agent.triggerType = ob.triggerType;
  if (ob.triggerValue !== undefined) agent.startDistance = ob.triggerValue;
  if (ob.trajectory.length > 0) {
    agent.trackedPoint = ob.trajectory.map((tv) => buildClassicTrackedPoint(tv));
  }
  return agent;
}

function buildClassicTrackedPoint(tv: TrajectoryVertex): Record<string, unknown> {
  return {
    x: tv.x,
    y: tv.y,
    ...(typeof tv.h === 'number' ? { heading: tv.h } : {}),
    ...(tv.speed !== undefined ? { speed: tv.speed } : {}),
  };
}

/** classic `trackedPoint`：顶点数一致逐点覆写，否则按 {x,y,heading?,speed?} 重建（与 openscenario 对称）。 */
function patchClassicTrackedPoints(a: Record<string, unknown>, traj: TrajectoryVertex[]): void {
  if (!Array.isArray(a.trackedPoint)) {
    if (traj.length > 0) {
      a.trackedPoint = traj.map((tv) => buildClassicTrackedPoint(tv));
    }
    return;
  }
  if (a.trackedPoint.length === traj.length) {
    a.trackedPoint.forEach((t, i) => {
      const tv = traj[i]!;
      if (isRecord(t)) {
        t.x = tv.x;
        t.y = tv.y;
        // Preserve existing raw optional fields when the model leaves them unset
        // (sparse vertices must not lose data on position-only edits).
        if (typeof tv.h === 'number') t.heading = tv.h;
        if (typeof tv.speed === 'number') t.speed = tv.speed;
      }
    });
  } else {
    a.trackedPoint = traj.map((tv) => buildClassicTrackedPoint(tv));
  }
}

function patchTrafficLightsClassic(
  scenario: Record<string, unknown>,
  lights: ScenarioTrafficLight[],
): void {
  patchTrafficLightList(scenario, scenario, '', lights);
}

// ─── shared ─────────────────────────────────────────────────────────────────

/**
 * 红绿灯回写：在 `holder.trafficLights[]` 上 patch 已有项；仅当存在新灯(ref===null)
 * 时才创建数组并 append（避免给原本无此键的文件凭空加键，保 round-trip 无损）。
 * @param holder 持有 trafficLights 数组的对象（openscenario=roadNetwork，classic=scenario）
 * @param holderParent holder 的父级（用于 holder 不存在时补建）
 * @param holderKey holder 在 parent 中的键（''=holder 即 parent）
 */
function patchTrafficLightList(
  holder: Record<string, unknown> | null,
  holderParent: Record<string, unknown>,
  holderKey: string,
  lights: ScenarioTrafficLight[],
): void {
  const existing = holder && Array.isArray(holder.trafficLights) ? holder.trafficLights : null;
  const hasNew = lights.some((l) => !l.ref);
  if (existing) {
    // 先 patch 既有 → 按存活索引剪枝（删除回写），保留顺序。
    for (const tl of lights) {
      if (tl.ref) {
        const raw = existing[tl.ref.tlIndex];
        if (isRecord(raw)) patchOneTrafficLight(raw, tl);
      }
    }
    pruneBySurvivors(
      existing,
      survivorIndices(lights, (l) => l.ref?.tlIndex),
    );
  }
  if (!hasNew) return;
  // 需要 append：确保 holder 与数组存在。
  let h = holder;
  if (!h) h = holderKey ? (holderParent[holderKey] = {}) : holderParent;
  const arr = ensureArray(h, 'trafficLights');
  for (const tl of lights) {
    if (!tl.ref) arr.push(buildTrafficLight(tl));
  }
}

function patchOneTrafficLight(raw: Record<string, unknown>, tl: ScenarioTrafficLight): void {
  // 仅当原本有 id 键或确有非空 signalId 时写入，避免给原本无此键的灯凭空加键（保 round-trip）。
  if ('id' in raw || tl.signalId) raw.id = tl.signalId;
  // triggerType：原本有键则就地覆写（含 'NA'，保留原结构）；原本无键仅在非 'NA' 时才新增。
  if ('triggerType' in raw) raw.triggerType = tl.triggerType;
  else if (tl.triggerType !== 'NA') raw.triggerType = tl.triggerType;
  const loc = asRecord(raw, 'location');
  if (loc) {
    loc.x = tl.location.x;
    loc.y = tl.location.y;
    if (typeof tl.location.z === 'number') loc.z = tl.location.z;
  } else if (tl.location.x !== 0 || tl.location.y !== 0 || typeof tl.location.z === 'number') {
    raw.location = {
      x: tl.location.x,
      y: tl.location.y,
      ...(typeof tl.location.z === 'number' ? { z: tl.location.z } : {}),
    };
  }
  const initial = asRecord(raw, 'initialState');
  if (initial) {
    if ('color' in initial || tl.initialColor !== 'RED') initial.color = tl.initialColor;
    if (tl.initialBlink !== undefined) initial.blink = tl.initialBlink;
    else if (typeof initial.blink === 'boolean') delete initial.blink;
    if (tl.initialKeepTime !== undefined) initial.keepTime = tl.initialKeepTime;
    else if (typeof initial.keepTime === 'number') delete initial.keepTime;
  } else if (
    tl.initialColor !== 'RED' ||
    tl.initialBlink !== undefined ||
    tl.initialKeepTime !== undefined
  ) {
    raw.initialState = {
      color: tl.initialColor,
      ...(tl.initialBlink !== undefined ? { blink: tl.initialBlink } : {}),
      ...(tl.initialKeepTime !== undefined ? { keepTime: tl.initialKeepTime } : {}),
    };
  }
  if (tl.triggerValue !== undefined) raw.triggerValue = tl.triggerValue;
  else if (typeof raw.triggerValue === 'number') delete raw.triggerValue;
  if (Array.isArray(raw.stateGroup) && raw.stateGroup.length === tl.stateGroup.length) {
    raw.stateGroup.forEach((s, i) => {
      const st = tl.stateGroup[i]!;
      if (isRecord(s)) {
        s.color = st.color;
        if (typeof st.keepTime === 'number') s.keepTime = st.keepTime;
        else if (typeof s.keepTime === 'number') delete s.keepTime;
        if (typeof st.blink === 'boolean') s.blink = st.blink;
        else if (typeof s.blink === 'boolean') delete s.blink;
      }
    });
  } else if (Array.isArray(raw.stateGroup)) {
    raw.stateGroup = tl.stateGroup.map(buildState);
  } else if (tl.stateGroup.length > 0) {
    raw.stateGroup = tl.stateGroup.map(buildState);
  }
}
