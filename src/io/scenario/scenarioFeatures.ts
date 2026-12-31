import type { Projection } from '@/io/proto/projection';
import type {
  Dimensions,
  ObstacleKind,
  ScenarioDoc,
  ScenarioObstacle,
  WorldPoint,
} from '@/types/scenario';
import type {
  LaneNetwork,
  ObstaclePose,
  PerceptionOverlay,
  PosedScenario,
  TrafficLightPose,
} from './simulation/types';
import {
  lineFeature,
  pointFeature,
  handleLineFeature,
  polygonFeature,
} from '@/core/geometry/geoJsonHelpers';
import { planEgoLaneRoute } from './simulation/laneNetwork';
import {
  obstacleHeadingArrowLength,
  obstacleRotateHandlePosition,
} from '@/core/geometry/scenarioObstacleHandles';
import {
  obstacleBoxCorners,
  headingArrowTip,
  worldToLngLat,
  worldPathToLngLat,
  type LngLat,
} from './scenarioProjection';

/**
 * 把一份场景文档编译成分类 GeoJSON FeatureCollection，供 MapLibre 各图层消费。
 * 纯函数：输入 doc + projection，输出 features，便于单测。
 *
 * 按播放热路径拆成两组：
 *   - 静态（trajectories / trajectoryVertices / ego）：只随 doc/proj 变化，播放期间不重建；
 *   - 动态（obstacleBoxes / obstacleHeading / obstacleLabels / trafficLights / egoCurrent）：
 *     随采样时刻变化，每帧只重建这 5 个集合。
 *
 * `buildScenarioFeatures` 保留为两者的兼容组合（静态 + 动态）。
 */
export interface ScenarioStaticFeatureCollections {
  trajectories: GeoJSON.FeatureCollection;
  trajectoryVertices: GeoJSON.FeatureCollection;
  ego: GeoJSON.FeatureCollection;
}

export interface ScenarioDynamicFeatureCollections {
  obstacleBoxes: GeoJSON.FeatureCollection;
  obstacleHeading: GeoJSON.FeatureCollection;
  obstacleLabels: GeoJSON.FeatureCollection;
  trafficLights: GeoJSON.FeatureCollection;
  egoCurrent: GeoJSON.FeatureCollection;
  perception: GeoJSON.FeatureCollection;
}

export interface ScenarioFeatureCollections
  extends ScenarioStaticFeatureCollections, ScenarioDynamicFeatureCollections {}

const KIND_COLOR: Record<string, string> = {
  vehicle: '#f97316',
  bicycle: '#a3e635',
  pedestrian: '#ec4899',
  staticObstacle: '#94a3b8',
  unknown: '#64748b',
};

export function obstacleColor(kind: string): string {
  return KIND_COLOR[kind] ?? KIND_COLOR.unknown!;
}

const TL_COLOR: Record<string, string> = {
  RED: '#ef4444',
  GREEN: '#22c55e',
  YELLOW: '#eab308',
};

/** Defaults for virtual (flow-spawned) actors that have no document obstacle. */
const VIRTUAL_DEFAULT_KIND: ObstacleKind = 'vehicle';
const VIRTUAL_DEFAULT_NAME = 'flow';
const VIRTUAL_DEFAULT_DIMENSIONS: Dimensions = { length: 4.5, width: 2, height: 1.5 };

const PERCEPTION_COLOR = '#22d3ee';
const PERCEPTION_RING_SEGMENTS = 64;
/** Clamp non-finite (e.g. Infinity) detection ranges so the wedge stays renderable. */
const PERCEPTION_RANGE_FALLBACK = 200;
const FULL_TURN = Math.PI * 2;

function fc(features: GeoJSON.Feature[]): GeoJSON.FeatureCollection {
  return { type: 'FeatureCollection', features };
}

function obstacleProps(ob: ScenarioObstacle): Record<string, unknown> {
  return {
    uid: ob.uid,
    name: ob.name,
    kind: ob.kind,
    color: obstacleColor(ob.kind),
  };
}

/** 兼容组合：静态集合 + 按 posed（缺省为文档初始姿态）生成的动态集合。 */
export function buildScenarioFeatures(
  proj: Projection,
  doc: ScenarioDoc,
  posed?: PosedScenario | null,
  lanes?: LaneNetwork,
): ScenarioFeatureCollections {
  return {
    ...buildScenarioStaticFeatures(proj, doc, lanes),
    ...buildScenarioDynamicFeatures(proj, doc, posed),
  };
}

/**
 * 静态集合：轨迹线/顶点、ego 起止点/路线/途经点。
 * 有地图 lane 时 egoRoute 走 lane successor 搜索结果（并按 waypoints 顺序分段）；
 * 无 lane 或搜不到路线时才退回 start→waypoints→end 折线。
 */
export function buildScenarioStaticFeatures(
  proj: Projection,
  doc: ScenarioDoc,
  lanes?: LaneNetwork,
): ScenarioStaticFeatureCollections {
  const trajectories: GeoJSON.Feature[] = [];
  const trajVerts: GeoJSON.Feature[] = [];

  for (const ob of doc.obstacles) {
    appendTrajectory(proj, ob, obstacleProps(ob), trajectories, trajVerts);
  }

  return {
    trajectories: fc(trajectories),
    trajectoryVertices: fc(trajVerts),
    ego: fc(buildEgoFeatures(proj, doc, lanes)),
  };
}

/** 动态集合：障碍框/朝向/标签、红绿灯颜色、ego 当前点、感知覆盖层。缺省 posed 时用文档初始姿态。 */
export function buildScenarioDynamicFeatures(
  proj: Projection,
  doc: ScenarioDoc,
  posed?: PosedScenario | null,
): ScenarioDynamicFeatureCollections {
  const boxes: GeoJSON.Feature[] = [];
  const headings: GeoJSON.Feature[] = [];
  const labels: GeoJSON.Feature[] = [];
  const sink: DynamicObstacleSink = { boxes, headings, labels };

  if (posed) {
    const poseByUid = new Map<string, ObstaclePose>();
    for (const p of posed.obstacles) poseByUid.set(p.uid, p);

    // Document obstacles keep their metadata; a missing pose falls back to the doc pose.
    const docUids = new Set<string>();
    for (const ob of doc.obstacles) {
      docUids.add(ob.uid);
      appendDynamicObstacle(proj, docActor(ob, poseByUid.get(ob.uid)), sink);
    }

    // Virtual actors (flow-spawned) carry their own metadata.
    for (const pose of posed.obstacles) {
      if (docUids.has(pose.uid)) continue;
      appendDynamicObstacle(proj, virtualActor(pose), sink);
    }
  } else {
    for (const ob of doc.obstacles) appendDynamicObstacle(proj, docActor(ob, undefined), sink);
  }

  return {
    obstacleBoxes: fc(boxes),
    obstacleHeading: fc(headings),
    obstacleLabels: fc(labels),
    trafficLights: fc(buildTrafficLightFeatures(proj, doc, posed)),
    egoCurrent: fc(buildEgoCurrentFeatures(proj, posed)),
    perception: fc(buildPerceptionFeatures(proj, posed?.perception ?? null)),
  };
}

interface DynamicObstacleSink {
  boxes: GeoJSON.Feature[];
  headings: GeoJSON.Feature[];
  labels: GeoJSON.Feature[];
}

interface DynamicObstacleActor {
  uid: string;
  position: WorldPoint;
  kind: ObstacleKind;
  name: string;
  dimensions: Dimensions;
  virtual?: boolean;
  detected?: boolean;
  perceptionId?: string | null;
}

/** Document obstacle actor; `pose` undefined keeps the initial document pose/props. */
function docActor(ob: ScenarioObstacle, pose: ObstaclePose | undefined): DynamicObstacleActor {
  return {
    uid: ob.uid,
    position: pose?.position ?? ob.position,
    kind: ob.kind,
    name: ob.name,
    dimensions: ob.dimensions,
    virtual: pose?.virtual === true,
    detected: pose?.detected,
    perceptionId: pose?.perceptionId ?? null,
  };
}

/** Flow-spawned actor that has no document obstacle. */
function virtualActor(pose: ObstaclePose): DynamicObstacleActor {
  return {
    uid: pose.uid,
    position: pose.position,
    kind: pose.kind ?? VIRTUAL_DEFAULT_KIND,
    name: pose.name ?? VIRTUAL_DEFAULT_NAME,
    dimensions: pose.dimensions ?? VIRTUAL_DEFAULT_DIMENSIONS,
    virtual: true,
    detected: pose.detected,
    perceptionId: pose.perceptionId ?? null,
  };
}

function appendDynamicObstacle(
  proj: Projection,
  actor: DynamicObstacleActor,
  sink: DynamicObstacleSink,
): void {
  const props: Record<string, unknown> = {
    uid: actor.uid,
    name: actor.name,
    kind: actor.kind,
    color: obstacleColor(actor.kind),
  };
  if (actor.virtual) props.virtual = true;
  if (actor.detected === false) props.detected = false;
  if (actor.perceptionId) props.perceptionId = actor.perceptionId;

  const pose = actor.position;

  // oriented box polygon — 用采样姿态（动态时是当前时刻位置/朝向）。
  const corners = obstacleBoxCorners(pose, actor.dimensions.length, actor.dimensions.width);
  const ring = corners.map((c) => worldToLngLat(proj, c));
  if (ring.length > 0) ring.push(ring[0]!);
  sink.boxes.push({
    type: 'Feature',
    id: actor.uid,
    properties: props,
    geometry: { type: 'Polygon', coordinates: [ring] },
  });

  // heading arrow (center → tip) + filled arrowhead polygon at the tip
  const center = worldToLngLat(proj, pose);
  const tipLen = obstacleHeadingArrowLength(actor.dimensions.length);
  const tip = worldToLngLat(proj, headingArrowTip(pose, tipLen));
  sink.headings.push({
    type: 'Feature',
    properties: props,
    geometry: { type: 'LineString', coordinates: [center, tip] },
  });
  sink.headings.push(headingArrowFeature(proj, pose, tipLen, { ...props, role: 'headingArrow' }));

  // label anchor (center point); perception id-switch replaces the actor name.
  sink.labels.push({
    type: 'Feature',
    properties: {
      ...props,
      label: `${actor.perceptionId ?? actor.name} · ${actor.kind}`,
    },
    geometry: { type: 'Point', coordinates: center },
  });
}

function appendTrajectory(
  proj: Projection,
  ob: ScenarioObstacle,
  props: Record<string, unknown>,
  trajectories: GeoJSON.Feature[],
  trajVerts: GeoJSON.Feature[],
): void {
  if (ob.trajectory.length < 2) return;
  const path = worldPathToLngLat(proj, ob.trajectory);
  trajectories.push({
    type: 'Feature',
    properties: props,
    geometry: { type: 'LineString', coordinates: path },
  });
  path.forEach((c, i) => {
    trajVerts.push({
      type: 'Feature',
      properties: { ...props, role: 'trajVertex', index: i },
      geometry: { type: 'Point', coordinates: c },
    });
  });
}

function buildEgoFeatures(
  proj: Projection,
  doc: ScenarioDoc,
  lanes?: LaneNetwork,
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  const { start, end, waypoints } = doc.ego;
  if (start) {
    features.push(point(worldToLngLat(proj, start), { role: 'egoStart', label: 'EGO start' }));
  }
  if (end) {
    features.push(point(worldToLngLat(proj, end), { role: 'egoEnd', label: 'EGO end' }));
  }

  const planned = lanes && start && end ? planEgoLaneRoute(lanes, start, end, waypoints) : null;
  let route: LngLat[];
  if (planned && planned.points.length >= 2) {
    route = worldPathToLngLat(proj, planned.points);
  } else {
    route = [];
    const nodes: WorldPoint[] = [...(start ? [start] : []), ...waypoints, ...(end ? [end] : [])];
    for (const p of nodes) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const prev = route[route.length - 1];
      const coord = worldToLngLat(proj, p);
      if (prev && Math.hypot(prev[0] - coord[0], prev[1] - coord[1]) <= 1e-8) continue;
      route.push(coord);
    }
  }
  if (route.length >= 2) {
    features.push({
      type: 'Feature',
      properties: { role: 'egoRoute', ...(planned ? { source: 'lane' } : {}) },
      geometry: { type: 'LineString', coordinates: route },
    });
  }
  waypoints.forEach((w, i) => {
    features.push(point(worldToLngLat(proj, w), { role: 'egoWaypoint', index: i }));
  });
  return features;
}

function buildEgoCurrentFeatures(
  proj: Projection,
  posed?: PosedScenario | null,
): GeoJSON.Feature[] {
  if (!posed?.ego) return [];
  return [point(worldToLngLat(proj, posed.ego.position), { role: 'egoCurrent' })];
}

function buildTrafficLightFeatures(
  proj: Projection,
  doc: ScenarioDoc,
  posed?: PosedScenario | null,
): GeoJSON.Feature[] {
  const poseByUid = new Map<string, TrafficLightPose>();
  if (posed) for (const p of posed.trafficLights) poseByUid.set(p.uid, p);
  return doc.trafficLights.map((tl) => {
    const pose = poseByUid.get(tl.uid);
    const activeColor = pose?.color ?? tl.initialColor;
    const blink = pose?.blink ?? tl.initialBlink ?? false;
    return point(worldToLngLat(proj, tl.location), {
      role: 'trafficLight',
      uid: tl.uid,
      signalId: tl.signalId,
      color: TL_COLOR[activeColor] ?? '#9ca3af',
      initialColor: tl.initialColor,
      blink,
      ...(pose?.detected === false ? { detected: false } : {}),
    });
  });
}

export interface ScenarioHandleOptions {
  /** Minimum center→handle gap in world meters (screen gap converted at current zoom). */
  minGapMeters?: number;
}

/**
 * Filled triangular arrowhead at the tip of a heading shaft.
 * Head size scales with shaft length: headLen = min(1.2, shaftLen * 0.35),
 * halfWidth = headLen * 0.5. The triangle points along the heading.
 */
function headingArrowFeature(
  proj: Projection,
  pose: WorldPoint,
  shaftLen: number,
  props: Record<string, unknown>,
): GeoJSON.Feature {
  const h = Number.isFinite(pose.h) ? (pose.h as number) : 0;
  const tip = headingArrowTip(pose, shaftLen);
  const headLen = Math.min(1.2, Math.max(Number.isFinite(shaftLen) ? shaftLen : 0, 0) * 0.35);
  const halfWidth = headLen * 0.5;
  const dirX = Math.cos(h);
  const dirY = Math.sin(h);
  const baseX = tip.x - dirX * headLen;
  const baseY = tip.y - dirY * headLen;
  const perpX = -dirY;
  const perpY = dirX;
  const ring = [
    worldToLngLat(proj, tip),
    worldToLngLat(proj, { x: baseX + perpX * halfWidth, y: baseY + perpY * halfWidth }),
    worldToLngLat(proj, { x: baseX - perpX * halfWidth, y: baseY - perpY * halfWidth }),
  ];
  return polygonFeature(ring, props);
}

/** FOV wedge + detection range ring(s) for realisticPerceptionConfig preview. */
function buildPerceptionFeatures(
  proj: Projection,
  overlay: PerceptionOverlay | null | undefined,
): GeoJSON.Feature[] {
  if (!overlay?.enabled || !overlay.egoPosition) return [];
  const rangeMax = Number.isFinite(overlay.rangeMax) ? overlay.rangeMax : PERCEPTION_RANGE_FALLBACK;
  if (rangeMax <= 0) return [];

  const features: GeoJSON.Feature[] = [];
  const ego = overlay.egoPosition;
  const rawFov = Number.isFinite(overlay.fovAngle) ? overlay.fovAngle : 0;
  const fov = Math.min(Math.max(rawFov, 0), FULL_TURN);
  if (fov > 0) {
    const ring =
      fov >= FULL_TURN - 1e-9
        ? circlePoints(ego, rangeMax)
        : wedgePoints(ego, rangeMax, overlay.egoHeading, fov);
    features.push(
      polygonFeature(worldPathToLngLat(proj, ring), { role: 'fov', color: PERCEPTION_COLOR }),
    );
  }

  features.push(ringFeature(proj, ego, rangeMax));
  if (overlay.rangeMin > 0 && overlay.rangeMin < rangeMax) {
    features.push(ringFeature(proj, ego, overlay.rangeMin));
  }
  return features;
}

/** Closed circle polyline (first point repeated at the end). */
function circlePoints(center: WorldPoint, radius: number): WorldPoint[] {
  const points: WorldPoint[] = [];
  for (let i = 0; i <= PERCEPTION_RING_SEGMENTS; i++) {
    const angle = (FULL_TURN * i) / PERCEPTION_RING_SEGMENTS;
    points.push({
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
    });
  }
  return points;
}

/** Sector polygon: ego apex + arc from heading - fov/2 to heading + fov/2. */
function wedgePoints(
  center: WorldPoint,
  radius: number,
  heading: number,
  fov: number,
): WorldPoint[] {
  const segments = Math.max(2, Math.ceil(fov / (Math.PI / 36)));
  const start = heading - fov / 2;
  const points: WorldPoint[] = [center];
  for (let i = 0; i <= segments; i++) {
    const angle = start + (fov * i) / segments;
    points.push({
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
    });
  }
  return points;
}

function ringFeature(proj: Projection, center: WorldPoint, radius: number): GeoJSON.Feature {
  return lineFeature(worldPathToLngLat(proj, circlePoints(center, radius)), {
    role: 'rangeRing',
    color: PERCEPTION_COLOR,
  });
}

function obstacleHandleFeatures(
  proj: Projection,
  ob: ScenarioObstacle,
  pose: WorldPoint,
  minGapMeters = 0,
): GeoJSON.Feature[] {
  const center = worldToLngLat(proj, pose);
  const handle = worldToLngLat(
    proj,
    obstacleRotateHandlePosition(pose, ob.dimensions.length, ob.dimensions.width, minGapMeters),
  );
  return [
    handleLineFeature(center, handle),
    pointFeature(handle, 'handle', { uid: ob.uid, handleType: 'rotate' }),
  ];
}

/**
 * Selected-obstacle edit handles (rotate handle + dashed connector),
 * mirroring the map editor's hot rect handles. Uses the obstacle's static
 * pose (same as the Inspector), not a sampled playback pose.
 */
export function buildScenarioObstacleHandleFeatures(
  proj: Projection,
  ob: ScenarioObstacle,
  options?: ScenarioHandleOptions,
): GeoJSON.FeatureCollection {
  return fc(obstacleHandleFeatures(proj, ob, ob.position, options?.minGapMeters));
}

/**
 * Live drag preview for an obstacle at a local `pose` (box + heading arrow +
 * handles). Pure: the obstacle's stored pose is not mutated until mouseup.
 */
export function buildScenarioObstaclePreviewFeatures(
  proj: Projection,
  ob: ScenarioObstacle,
  pose: WorldPoint,
  options?: ScenarioHandleOptions,
): GeoJSON.FeatureCollection {
  const props = obstacleProps(ob);
  const ring = obstacleBoxCorners(pose, ob.dimensions.length, ob.dimensions.width).map((c) =>
    worldToLngLat(proj, c),
  );
  const center = worldToLngLat(proj, pose);
  const tipLen = obstacleHeadingArrowLength(ob.dimensions.length);
  const tip = worldToLngLat(proj, headingArrowTip(pose, tipLen));
  return fc([
    polygonFeature(ring, { ...props, role: 'previewBox' }),
    lineFeature([center, tip], { ...props, role: 'previewHeading' }),
    headingArrowFeature(proj, pose, tipLen, { ...props, role: 'previewHeadingArrow' }),
    ...obstacleHandleFeatures(proj, ob, pose, options?.minGapMeters),
  ]);
}

function point(coord: LngLat, props: Record<string, unknown>): GeoJSON.Feature {
  return { type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: coord } };
}
