/* eslint-disable no-console */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeProjection, type Projection } from '@/io/proto/projection';
import { parseScenario } from '@/io/scenario/parse';
import {
  MISC_OBJECT_CATEGORY_VALUES,
  PEDESTRIAN_CATEGORY_VALUES,
  VEHICLE_CATEGORY_VALUES,
} from '@/io/scenario/schema/oscEntities';
import type {
  Dimensions,
  ObstacleKind,
  ScenarioEgo,
  ScenarioEvent,
  ScenarioEventAction,
  ScenarioFormat,
  ScenarioMeta,
  ScenarioObstacle,
  ScenarioTrafficLight,
  ScenarioTrigger,
  TrafficLightColor,
  TrafficLightState,
  TrajectoryVertex,
  TriggerType,
  WorldPoint,
} from '@/types/scenario';

export const DEFAULT_SCENARIO_ROOT = path.resolve(process.cwd(), 'assets/scenario_sets');
export const DEFAULT_MAPS_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/maps');
export const DEFAULT_OUT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/scenarios');

export type LngLatTuple = [number, number];

export interface ScenarioPoint {
  x: number;
  y: number;
  z?: number;
  h?: number;
  v?: number;
  speed?: number;
  /** WGS84 lon/lat for MapLibre projection (computed with the scenario's projection). */
  lonLat: LngLatTuple;
}

export interface ScenarioTrajectoryPoint extends ScenarioPoint {
  /** classic trackedPoint speed (m/s). */
  speed?: number;
}

export interface ScenarioRecipeEvent {
  name: string;
  trigger: ScenarioTrigger | null;
  action: ScenarioEventAction;
  actions?: ScenarioEventAction[];
}

export interface ScenarioRecipeObstacle {
  name: string;
  apolloId: number;
  kind: ObstacleKind;
  category?: string;
  dimensions: Dimensions;
  position: ScenarioPoint;
  initialSpeed: number;
  moving: boolean;
  trajectory: ScenarioTrajectoryPoint[];
  triggerType: TriggerType;
  triggerValue?: number;
  events: ScenarioRecipeEvent[];
}

export interface ScenarioRecipeTrafficLight {
  signalId: string;
  location: ScenarioPoint;
  triggerType: TriggerType;
  triggerValue?: number;
  initialColor: TrafficLightColor;
  initialBlink?: boolean;
  initialKeepTime?: number;
  stateGroup: TrafficLightState[];
}

export interface ScenarioRecipeEgo {
  start?: ScenarioPoint;
  end?: ScenarioPoint;
  waypoints: ScenarioPoint[];
  startVelocity?: number;
  startAcceleration?: number;
  parkingPoint?: ScenarioPoint;
}

export interface ScenarioDrawRecipe {
  schemaVersion: 1;
  /** Unique recipe/file stem: `${setId}__${scenarioFileStem}`. */
  name: string;
  source: {
    path: string;
    set: string;
    scenarioId: string;
    file: string;
  };
  format: ScenarioFormat;
  map: {
    declared: string | null;
    name: string | null;
    projection: string;
    projectionSource: 'manifest' | 'typo-fix' | 'fallback';
  };
  projection: string;
  /** Expanded lon/lat bounds (contains all scenario points with margin). */
  bounds: [[number, number], [number, number]];
  meta: ScenarioMeta;
  ego: ScenarioRecipeEgo;
  obstacles: ScenarioRecipeObstacle[];
  trafficLights: ScenarioRecipeTrafficLight[];
  /** Unmodeled raw fields restored via the raw JSON editor (top-level / scenario-level). */
  rawExtras: {
    top: Record<string, unknown>;
    scenario: Record<string, unknown>;
  };
  counts: {
    obstacles: number;
    trafficLights: number;
    events: number;
    trajectoryVertices: number;
    waypoints: number;
  };
  notes: string[];
}

export interface ScenarioRecipeManifestEntry {
  name: string;
  set: string;
  scenarioId: string;
  file: string;
  sourcePath: string;
  format: ScenarioFormat;
  mapDir: string | null;
  mapName: string | null;
  projection: string;
  projectionSource: ScenarioDrawRecipe['map']['projectionSource'];
  counts: ScenarioDrawRecipe['counts'];
  bytes: number;
  notes: string[];
}

interface MapEntry {
  name: string;
  projection: string;
}

const TOP_LEVEL_META_KEYS = new Set(['id', 'mapId', 'type', 'tags', 'descriptionEn', 'authorName']);
const OSC_MODELED_SCENARIO_KEYS = new Set(['roadNetwork', 'entities', 'storyboard', 'autoCarInfo']);
const CLASSIC_MODELED_SCENARIO_KEYS = new Set([
  'start',
  'end',
  'mapDir',
  'agent',
  'trafficLights',
  'simulatorTime',
  'startVelocity',
  'startAcceleration',
  'routingRequest',
]);

const UTM_10N = '+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';
const UTM_50N = '+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';

function loadMapIndex(mapsDir: string): Map<string, MapEntry> {
  const index = new Map<string, MapEntry>();
  const manifestPath = path.join(mapsDir, 'manifest.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Array<{
      name: string;
      projection: string;
    }>;
    for (const entry of manifest) {
      if (entry && typeof entry.name === 'string' && typeof entry.projection === 'string') {
        index.set(entry.name.toLowerCase(), { name: entry.name, projection: entry.projection });
      }
    }
    return index;
  }
  // Fallback: scan generated map recipe JSONs directly when manifest is missing.
  if (!existsSync(mapsDir)) return index;
  for (const file of readdirSync(mapsDir)) {
    if (!file.endsWith('.json') || file === 'manifest.json') continue;
    try {
      const recipe = JSON.parse(readFileSync(path.join(mapsDir, file), 'utf8')) as {
        name?: unknown;
        projection?: unknown;
      };
      if (typeof recipe.name === 'string' && typeof recipe.projection === 'string') {
        index.set(recipe.name.toLowerCase(), { name: recipe.name, projection: recipe.projection });
      }
    } catch {
      // ignore malformed map recipe
    }
  }
  return index;
}

function mapBasename(mapDir: string | undefined | null): string {
  if (!mapDir) return '';
  return mapDir.split(/[\\/]/).filter(Boolean).pop() ?? '';
}

function resolveScenarioMap(
  mapDir: string | undefined,
  mapIndex: Map<string, MapEntry>,
): {
  name: string | null;
  projection: string;
  projectionSource: ScenarioDrawRecipe['map']['projectionSource'];
} {
  const base = mapBasename(mapDir);
  const lower = base.toLowerCase();
  const direct = mapIndex.get(lower);
  if (direct) {
    return { name: direct.name, projection: direct.projection, projectionSource: 'manifest' };
  }
  // Known corpus typo: modules/map/data/apollo_virutal_map -> apollo_virtual_map.
  const fixed = lower.replace(/virutal/g, 'virtual');
  const typoMatch = fixed !== lower ? mapIndex.get(fixed) : undefined;
  if (typoMatch) {
    return { name: typoMatch.name, projection: typoMatch.projection, projectionSource: 'typo-fix' };
  }
  // Fallback projection heuristic: China contest maps (xh_*) use UTM 50N, others UTM 10N.
  const projection = /(^|_)xh(_|$)|_contest/i.test(lower) ? UTM_50N : UTM_10N;
  return { name: base || null, projection, projectionSource: 'fallback' };
}

function optionalFields(source: WorldPoint | TrajectoryVertex): Record<string, number> {
  const out: Record<string, number> = {};
  if (typeof source.z === 'number') out.z = source.z;
  if (typeof source.h === 'number') out.h = source.h;
  if (typeof source.v === 'number') out.v = source.v;
  if ('speed' in source && typeof source.speed === 'number') out.speed = source.speed;
  return out;
}

function toRecipePoint(proj: Projection, point: WorldPoint | TrajectoryVertex): ScenarioPoint {
  const lonLat = proj.toLonLat({ x: point.x, y: point.y });
  return {
    x: point.x,
    y: point.y,
    ...optionalFields(point),
    lonLat: [lonLat.x, lonLat.y],
  };
}

function toRecipeEvent(ev: ScenarioEvent): ScenarioRecipeEvent {
  const out: ScenarioRecipeEvent = {
    name: ev.name,
    trigger: ev.trigger ? structuredClone(ev.trigger) : null,
    action: structuredClone(ev.action),
  };
  if (ev.actions && ev.actions.length > 0) out.actions = structuredClone(ev.actions);
  return out;
}

function toRecipeObstacle(proj: Projection, ob: ScenarioObstacle): ScenarioRecipeObstacle {
  return {
    name: ob.name,
    apolloId: ob.apolloId,
    kind: ob.kind,
    ...(ob.category !== undefined ? { category: ob.category } : {}),
    dimensions: { ...ob.dimensions },
    position: toRecipePoint(proj, ob.position),
    initialSpeed: ob.initialSpeed,
    moving: ob.moving,
    trajectory: ob.trajectory.map((v) => toRecipePoint(proj, v)),
    triggerType: ob.triggerType,
    ...(ob.triggerValue !== undefined ? { triggerValue: ob.triggerValue } : {}),
    events: ob.events.map(toRecipeEvent),
  };
}

function toRecipeTrafficLight(
  proj: Projection,
  tl: ScenarioTrafficLight,
): ScenarioRecipeTrafficLight {
  return {
    signalId: tl.signalId,
    location: toRecipePoint(proj, tl.location),
    triggerType: tl.triggerType,
    ...(tl.triggerValue !== undefined ? { triggerValue: tl.triggerValue } : {}),
    initialColor: tl.initialColor,
    ...(tl.initialBlink !== undefined ? { initialBlink: tl.initialBlink } : {}),
    ...(tl.initialKeepTime !== undefined ? { initialKeepTime: tl.initialKeepTime } : {}),
    stateGroup: tl.stateGroup.map((s) => ({
      color: s.color,
      ...(s.keepTime !== undefined ? { keepTime: s.keepTime } : {}),
      ...(s.blink !== undefined ? { blink: s.blink } : {}),
    })),
  };
}

function toRecipeEgo(proj: Projection, ego: ScenarioEgo): ScenarioRecipeEgo {
  return {
    ...(ego.start ? { start: toRecipePoint(proj, ego.start) } : {}),
    ...(ego.end ? { end: toRecipePoint(proj, ego.end) } : {}),
    waypoints: ego.waypoints.map((p) => toRecipePoint(proj, p)),
    ...(ego.startVelocity !== undefined ? { startVelocity: ego.startVelocity } : {}),
    ...(ego.startAcceleration !== undefined ? { startAcceleration: ego.startAcceleration } : {}),
    ...(ego.parkingPoint ? { parkingPoint: toRecipePoint(proj, ego.parkingPoint) } : {}),
  };
}

function collectPoints(
  recipe: Omit<ScenarioDrawRecipe, 'bounds'>,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  const add = (p: ScenarioPoint | undefined) => {
    if (p) out.push({ x: p.x, y: p.y });
  };
  add(recipe.ego.start);
  add(recipe.ego.end);
  add(recipe.ego.parkingPoint);
  for (const wp of recipe.ego.waypoints) add(wp);
  for (const ob of recipe.obstacles) {
    add(ob.position);
    for (const v of ob.trajectory) add(v);
  }
  for (const tl of recipe.trafficLights) add(tl.location);
  return out;
}

function computeBounds(
  proj: Projection,
  recipe: Omit<ScenarioDrawRecipe, 'bounds'>,
): [[number, number], [number, number]] {
  const points = collectPoints(recipe);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  if (!Number.isFinite(minX)) {
    minX = maxX = 0;
    minY = maxY = 0;
  }
  const span = Math.max(maxX - minX, maxY - minY);
  const margin = Math.max(20, span * 0.05);
  const sw = proj.toLonLat({ x: minX - margin, y: minY - margin });
  const ne = proj.toLonLat({ x: maxX + margin, y: maxY + margin });
  return [
    [Math.min(sw.x, ne.x), Math.min(sw.y, ne.y)],
    [Math.max(sw.x, ne.x), Math.max(sw.y, ne.y)],
  ];
}

function extractRawExtras(
  raw: Record<string, unknown>,
  format: ScenarioFormat,
): ScenarioDrawRecipe['rawExtras'] {
  const top: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (TOP_LEVEL_META_KEYS.has(key)) continue;
    if (key === 'scenario') continue;
    top[key] = structuredClone(value);
  }
  const scenario =
    raw.scenario && typeof raw.scenario === 'object' && !Array.isArray(raw.scenario)
      ? (raw.scenario as Record<string, unknown>)
      : {};
  const modeled =
    format === 'openscenario' ? OSC_MODELED_SCENARIO_KEYS : CLASSIC_MODELED_SCENARIO_KEYS;
  const scenarioExtras: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(scenario)) {
    if (modeled.has(key)) continue;
    scenarioExtras[key] = structuredClone(value);
  }
  return { top, scenario: scenarioExtras };
}

/** Authoring surface limitations detected from the parsed recipe (for corpus planning). */
function detectNotes(recipe: Omit<ScenarioDrawRecipe, 'bounds' | 'notes'>): string[] {
  const notes = new Set<string>();
  const vehicleCategories: readonly string[] = VEHICLE_CATEGORY_VALUES;
  const pedestrianCategories: readonly string[] = PEDESTRIAN_CATEGORY_VALUES;
  const miscCategories: readonly string[] = MISC_OBJECT_CATEGORY_VALUES;
  const categoryInForm = (ob: ScenarioRecipeObstacle): boolean => {
    if (ob.category === undefined) return true;
    if (ob.kind === 'vehicle' || ob.kind === 'bicycle')
      return vehicleCategories.includes(ob.category);
    if (ob.kind === 'pedestrian') return pedestrianCategories.includes(ob.category);
    if (ob.kind === 'miscObject') return miscCategories.includes(ob.category);
    return true;
  };

  for (const ob of recipe.obstacles) {
    if (!categoryInForm(ob)) notes.add(`obstacle-category-not-in-form:${ob.category}`);
    if (!('h' in ob.position) || typeof ob.position.h !== 'number') {
      notes.add('obstacle-position-heading-absent');
    }
    if (ob.position.z !== undefined) notes.add('obstacle-position-z');
    if (ob.trajectory.some((v) => v.z !== undefined)) notes.add('trajectory-vertex-z');
    if (recipe.format === 'classic' && ob.moving && ob.trajectory.length <= 1) {
      notes.add('classic-moving-with-single-vertex');
    }
    if (recipe.format === 'classic' && !ob.moving && ob.trajectory.length > 0) {
      notes.add('classic-static-with-tracked-points');
    }
    if (recipe.format === 'openscenario' && ob.events.length > 0) {
      for (const ev of ob.events) {
        const actions = ev.actions && ev.actions.length > 0 ? ev.actions : [ev.action];
        if (actions.length > 1) notes.add('multi-action-event');
        if (ev.trigger) {
          if (ev.trigger.triggeringEntityRefs) {
            const refs = ev.trigger.triggeringEntityRefs;
            if (!(refs.length === 1 && refs[0] === ob.name))
              notes.add('event-triggering-entity-not-self');
          }
          if (ev.trigger.kind === 'relativeDistance' && ev.trigger.targetRef !== 'Ego') {
            notes.add('event-relative-target-not-ego');
          }
        }
        for (const action of actions) {
          if (action.kind === 'speed' && action.relativeTargetSpeed?.entityRef !== undefined) {
            notes.add('relative-speed-event');
          }
          if (action.kind === 'laneChange') notes.add('lane-change-event');
        }
      }
    }
  }
  for (const tl of recipe.trafficLights) {
    if (tl.triggerType === 'NA' && tl.triggerValue !== undefined) {
      notes.add('traffic-light-trigger-value-with-NA');
    }
    if (tl.stateGroup.some((st) => st.keepTime === undefined)) {
      notes.add('traffic-light-phase-without-keepTime');
    }
  }
  // Sequential addEgoWaypoint inserts before a trailing waypoint equal to ego.end.
  if (recipe.ego.waypoints.length > 0) {
    const end = recipe.ego.end;
    const same = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      Math.hypot(a.x - b.x, a.y - b.y) <= 1e-3;
    const simulated: Array<{ x: number; y: number }> = [];
    for (const wp of recipe.ego.waypoints) {
      const last = simulated[simulated.length - 1];
      if (last && end && same(last, end)) simulated.splice(simulated.length - 1, 0, wp);
      else simulated.push(wp);
    }
    const orderMatches =
      simulated.length === recipe.ego.waypoints.length &&
      simulated.every((p, i) => same(p, recipe.ego.waypoints[i]!));
    if (!orderMatches) notes.add('waypoint-order-not-sequential');
  }
  if (recipe.ego.waypoints.some((w) => typeof w.h === 'number' || typeof w.z === 'number')) {
    notes.add('waypoint-heading-or-z');
  }
  if (recipe.ego.start && typeof recipe.ego.start.h !== 'number')
    notes.add('ego-start-heading-absent');
  if (recipe.ego.end && typeof recipe.ego.end.h === 'number') notes.add('ego-end-heading');
  if (recipe.ego.parkingPoint) notes.add('ego-parking-point');
  return [...notes].sort();
}

export function extractScenarioRecipe(
  setId: string,
  file: string,
  rawText: string,
  mapIndex: Map<string, MapEntry>,
  projectionCache: Map<string, Projection>,
): ScenarioDrawRecipe {
  const raw = JSON.parse(rawText) as Record<string, unknown>;
  const doc = parseScenario(raw);
  const declaredMapDir = doc.meta.mapDir ?? null;
  const resolvedMap = resolveScenarioMap(declaredMapDir ?? undefined, mapIndex);
  let proj = projectionCache.get(resolvedMap.projection);
  if (!proj) {
    proj = makeProjection(resolvedMap.projection);
    projectionCache.set(resolvedMap.projection, proj);
  }
  const scenarioId =
    typeof raw.id === 'string' && raw.id.trim() !== '' ? raw.id : file.replace(/\.json$/i, '');
  const stem = file.replace(/\.json$/i, '');
  const name = `${setId}__${stem}`;
  const sourcePath = path
    .join('assets/scenario_sets', setId, 'scenarios', file)
    .replace(/\\/g, '/');

  const base: Omit<ScenarioDrawRecipe, 'bounds'> = {
    schemaVersion: 1,
    name,
    source: { path: sourcePath, set: setId, scenarioId, file },
    format: doc.format,
    map: {
      declared: declaredMapDir,
      name: resolvedMap.name,
      projection: resolvedMap.projection,
      projectionSource: resolvedMap.projectionSource,
    },
    projection: resolvedMap.projection,
    meta: {
      ...doc.meta,
      tags: [...doc.meta.tags],
    },
    ego: toRecipeEgo(proj, doc.ego),
    obstacles: doc.obstacles.map((ob) => toRecipeObstacle(proj, ob)),
    trafficLights: doc.trafficLights.map((tl) => toRecipeTrafficLight(proj, tl)),
    rawExtras: extractRawExtras(raw, doc.format),
    counts: {
      obstacles: doc.obstacles.length,
      trafficLights: doc.trafficLights.length,
      events: doc.obstacles.reduce((sum, ob) => sum + ob.events.length, 0),
      trajectoryVertices: doc.obstacles.reduce((sum, ob) => sum + ob.trajectory.length, 0),
      waypoints: doc.ego.waypoints.length,
    },
  };

  return {
    ...base,
    bounds: computeBounds(proj, base),
    notes: detectNotes(base),
  };
}

export function discoverScenarioEntries(
  scenarioRoot: string,
): Array<{ set: string; file: string; fullPath: string }> {
  if (!existsSync(scenarioRoot)) return [];
  const out: Array<{ set: string; file: string; fullPath: string }> = [];
  for (const set of readdirSync(scenarioRoot).sort()) {
    const dir = path.join(scenarioRoot, set, 'scenarios');
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
    for (const file of readdirSync(dir).sort()) {
      if (!file.endsWith('.json')) continue;
      out.push({ set, file, fullPath: path.join(dir, file) });
    }
  }
  return out;
}

export interface ExtractScenariosOptions {
  scenarioRoot?: string;
  mapsDir?: string;
  outDir?: string;
  only?: Set<string>;
}

export function extractAllScenarioRecipes(
  options: ExtractScenariosOptions = {},
): ScenarioRecipeManifestEntry[] {
  const scenarioRoot = path.resolve(process.cwd(), options.scenarioRoot ?? DEFAULT_SCENARIO_ROOT);
  const mapsDir = path.resolve(process.cwd(), options.mapsDir ?? DEFAULT_MAPS_DIR);
  const outDir = path.resolve(process.cwd(), options.outDir ?? DEFAULT_OUT_DIR);
  const mapIndex = loadMapIndex(mapsDir);
  const entries = discoverScenarioEntries(scenarioRoot);
  const projectionCache = new Map<string, Projection>();
  mkdirSync(outDir, { recursive: true });
  const manifest: ScenarioRecipeManifestEntry[] = [];
  let processed = 0;

  for (const entry of entries) {
    const stem = entry.file.replace(/\.json$/i, '');
    const name = `${entry.set}__${stem}`;
    if (
      options.only &&
      !options.only.has(name) &&
      !options.only.has(stem) &&
      !options.only.has(entry.set)
    ) {
      continue;
    }
    const rawText = readFileSync(entry.fullPath, 'utf8');
    const started = Date.now();
    try {
      const recipe = extractScenarioRecipe(
        entry.set,
        entry.file,
        rawText,
        mapIndex,
        projectionCache,
      );
      writeFileSync(path.join(outDir, `${recipe.name}.json`), JSON.stringify(recipe));
      manifest.push({
        name: recipe.name,
        set: entry.set,
        scenarioId: recipe.source.scenarioId,
        file: entry.file,
        sourcePath: recipe.source.path,
        format: recipe.format,
        mapDir: recipe.map.declared,
        mapName: recipe.map.name,
        projection: recipe.projection,
        projectionSource: recipe.map.projectionSource,
        counts: recipe.counts,
        bytes: rawText.length,
        notes: recipe.notes,
      });
      processed += 1;
      const elapsed = Date.now() - started;
      if (options.only) {
        console.log(
          `[scenario-recipe] ${recipe.name}: ${recipe.format} map=${recipe.map.name ?? '?'} obstacles=${recipe.obstacles.length} lights=${recipe.trafficLights.length} events=${recipe.counts.events} (${elapsed}ms)`,
        );
      }
    } catch (error) {
      console.error(`[scenario-recipe] FAILED ${entry.set}/${entry.file}:`, error);
      throw error;
    }
  }

  const manifestPath = path.join(outDir, 'manifest.json');
  // With --only keep unprocessed entries from a prior full manifest so partial runs don't shrink it.
  if (options.only && existsSync(manifestPath)) {
    try {
      const previous = JSON.parse(
        readFileSync(manifestPath, 'utf8'),
      ) as ScenarioRecipeManifestEntry[];
      const merged = new Map(previous.map((item) => [item.name, item]));
      for (const item of manifest) merged.set(item.name, item);
      writeFileSync(
        manifestPath,
        JSON.stringify(
          [...merged.values()].sort((a, b) => a.name.localeCompare(b.name)),
          null,
          2,
        ),
      );
    } catch {
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    }
  } else {
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }
  console.log(`[scenario-recipe] wrote ${processed} recipes to ${outDir}`);
  return manifest;
}

export async function main() {
  const args = process.argv.slice(2);
  let only: Set<string> | null = null;
  let outDir = DEFAULT_OUT_DIR;
  let mapsDir = DEFAULT_MAPS_DIR;
  let scenarioRoot = DEFAULT_SCENARIO_ROOT;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--only') {
      only = new Set((args[i + 1] ?? '').split(',').filter(Boolean));
      i += 1;
    } else if (args[i] === '--out') {
      outDir = path.resolve(process.cwd(), args[i + 1] ?? DEFAULT_OUT_DIR);
      i += 1;
    } else if (args[i] === '--maps') {
      mapsDir = path.resolve(process.cwd(), args[i + 1] ?? DEFAULT_MAPS_DIR);
      i += 1;
    } else if (args[i] === '--scenario-root') {
      scenarioRoot = path.resolve(process.cwd(), args[i + 1] ?? DEFAULT_SCENARIO_ROOT);
      i += 1;
    }
  }
  const entries = discoverScenarioEntries(scenarioRoot);
  if (entries.length === 0) {
    console.error(`No scenario JSON files found under ${scenarioRoot}`);
    process.exitCode = 1;
    return;
  }
  const manifest = extractAllScenarioRecipes({
    scenarioRoot,
    mapsDir,
    outDir,
    only: only ?? undefined,
  });
  if (only && manifest.length === 0) {
    console.error(`No scenarios matched --only ${[...only].join(',')}`);
    process.exitCode = 1;
  }
}

const invokedAsCli =
  typeof process.argv[1] === 'string' && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedAsCli) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
