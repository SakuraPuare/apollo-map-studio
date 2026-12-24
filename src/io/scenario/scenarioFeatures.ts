import type { Projection } from '@/io/proto/projection';
import type { ScenarioDoc, ScenarioObstacle, WorldPoint } from '@/types/scenario';
import type { PosedScenario } from './scenarioSampler';
import { lineFeature, pointFeature, handleLineFeature, polygonFeature } from '@/lib/geoJsonHelpers';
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
): ScenarioFeatureCollections {
  return {
    ...buildScenarioStaticFeatures(proj, doc),
    ...buildScenarioDynamicFeatures(proj, doc, posed),
  };
}

/** 静态集合：轨迹线/顶点、ego 起止点/路线/途经点。只随 doc/proj 变化。 */
export function buildScenarioStaticFeatures(
  proj: Projection,
  doc: ScenarioDoc,
): ScenarioStaticFeatureCollections {
  const trajectories: GeoJSON.Feature[] = [];
  const trajVerts: GeoJSON.Feature[] = [];

  for (const ob of doc.obstacles) {
    appendTrajectory(proj, ob, obstacleProps(ob), trajectories, trajVerts);
  }

  return {
    trajectories: fc(trajectories),
    trajectoryVertices: fc(trajVerts),
    ego: fc(buildEgoFeatures(proj, doc)),
  };
}

/** 动态集合：障碍框/朝向/标签、红绿灯颜色、ego 当前点。缺省 posed 时用文档初始姿态。 */
export function buildScenarioDynamicFeatures(
  proj: Projection,
  doc: ScenarioDoc,
  posed?: PosedScenario | null,
): ScenarioDynamicFeatureCollections {
  const boxes: GeoJSON.Feature[] = [];
  const headings: GeoJSON.Feature[] = [];
  const labels: GeoJSON.Feature[] = [];

  const obPoseByUid = new Map<string, WorldPoint>();
  if (posed) for (const p of posed.obstacles) obPoseByUid.set(p.uid, p.position);

  const sink: DynamicObstacleSink = { boxes, headings, labels };
  for (const ob of doc.obstacles) {
    appendDynamicObstacle(proj, ob, obPoseByUid.get(ob.uid) ?? ob.position, sink);
  }

  return {
    obstacleBoxes: fc(boxes),
    obstacleHeading: fc(headings),
    obstacleLabels: fc(labels),
    trafficLights: fc(buildTrafficLightFeatures(proj, doc, posed)),
    egoCurrent: fc(buildEgoCurrentFeatures(proj, posed)),
  };
}

interface DynamicObstacleSink {
  boxes: GeoJSON.Feature[];
  headings: GeoJSON.Feature[];
  labels: GeoJSON.Feature[];
}

function appendDynamicObstacle(
  proj: Projection,
  ob: ScenarioObstacle,
  pose: WorldPoint,
  sink: DynamicObstacleSink,
): void {
  const props = obstacleProps(ob);

  // oriented box polygon — 用采样姿态（动态时是当前时刻位置/朝向）。
  const corners = obstacleBoxCorners(pose, ob.dimensions.length, ob.dimensions.width);
  const ring = corners.map((c) => worldToLngLat(proj, c));
  if (ring.length > 0) ring.push(ring[0]!);
  sink.boxes.push({
    type: 'Feature',
    id: ob.uid,
    properties: props,
    geometry: { type: 'Polygon', coordinates: [ring] },
  });

  // heading arrow (center → tip) + filled arrowhead polygon at the tip
  const center = worldToLngLat(proj, pose);
  const tipLen = obstacleHeadingArrowLength(ob.dimensions.length);
  const tip = worldToLngLat(proj, headingArrowTip(pose, tipLen));
  sink.headings.push({
    type: 'Feature',
    properties: props,
    geometry: { type: 'LineString', coordinates: [center, tip] },
  });
  sink.headings.push(headingArrowFeature(proj, pose, tipLen, { ...props, role: 'headingArrow' }));

  // label anchor (center point)
  sink.labels.push({
    type: 'Feature',
    properties: { ...props, label: `${ob.name} · ${ob.kind}` },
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

function buildEgoFeatures(proj: Projection, doc: ScenarioDoc): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  const start = worldToLngLat(proj, doc.ego.start);
  const end = worldToLngLat(proj, doc.ego.end);
  features.push(point(start, { role: 'egoStart', label: 'EGO start' }));
  features.push(point(end, { role: 'egoEnd', label: 'EGO end' }));

  const route: LngLat[] = [start, ...worldPathToLngLat(proj, doc.ego.waypoints), end];
  features.push({
    type: 'Feature',
    properties: { role: 'egoRoute' },
    geometry: { type: 'LineString', coordinates: route },
  });
  doc.ego.waypoints.forEach((w, i) => {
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
  const poseByUid = new Map<string, PosedScenario['trafficLights'][number]>();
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
