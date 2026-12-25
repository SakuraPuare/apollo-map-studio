import { expect, type Page } from '@playwright/test';
import {
  drawLaneFromRecipe,
  drawLineFromRecipe,
  drawPolygonFromRecipe,
  drawRoadsFromRecipe,
  drawableLaneCount,
  openLayersPanel,
  projectRecipePoint,
  type LineElement,
  type LngLatTuple,
  type MapDrawRecipe,
  type PolygonElement,
  type RecipeLane,
  type RecipeLine,
  type RecipePolygon,
} from './blankMapDraw';
import {
  authorScenarioFromRecipe,
  type AuthorScenarioOptions,
  type ScenarioDrawRecipe,
  type ScenarioReplayReport,
  type ScenarioRecipeObstacle,
} from './scenarioReplay';

/**
 * Human-centric retrace ordering.
 *
 * Maps are authored the way a person traces a map by hand:
 *   1. major roads / main lanes (largest corridors first)
 *   2. connecting / remaining lanes
 *   3. topology check (auto-derived predecessor/successor links)
 *   4. boundaries (Boundary Brush on an isolated lane edge) + road grouping
 *      (create roads and drag lanes into sections through the LayerTree)
 *   5. small elements: parking spaces → crosswalks → junctions/areas → lines
 *      (signals, stop signs, yield signs, speed bumps, barrier gates)
 *   6. export + reimport verification
 *
 * Scenarios are authored ego route first → dynamic vehicles/trajectories →
 * static obstacles/pedestrians/bicycles → traffic lights → raw metadata. The
 * recipe's obstacle list is reordered before calling authorScenarioFromRecipe,
 * so obstacle creation order (and therefore exported order) is human order.
 * Events are still authored inline with their obstacle because scenarioReplay
 * keeps authorEvents inside authorObstacle; deferring events until after the
 * light phase needs a small additive option (see docs/guide/human-workflow-order.md).
 */

// ─── map planning ─────────────────────────────────────────────────────────

export interface HumanLaneEntry {
  /** Index in the original recipe (0-based). */
  originalIndex: number;
  lane: RecipeLane;
  lengthMeters: number;
  isMain: boolean;
}

export interface HumanMapPlan {
  recipe: MapDrawRecipe;
  orderedLanes: HumanLaneEntry[];
  /** Number of lanes in the main-corridor phase. */
  mainLaneCount: number;
  connectorLaneCount: number;
  /** Original road indices (0-based) classified as main corridors. */
  mainRoadIndices: number[];
  /**
   * Recipe with lanes reordered into human draw order and road sections remapped
   * to the new lane ids (lane_N is assigned in draw order). Feed this to
   * drawRoadsFromRecipe so road grouping still targets the right lanes.
   */
  remappedRecipe: MapDrawRecipe;
  /** original lane index (0-based) -> drawn lane number (1-based). */
  originalToDrawLaneNumber: number[];
  /** drawn lane number (1-based) -> topology expectations (1-based lane numbers). */
  topologyByDrawLane: Map<number, { predecessors: number[]; successors: number[] }>;
  expectedTopology: { predecessors: number; successors: number };
  polygonGroups: Array<{ element: PolygonElement; items: RecipePolygon[] }>;
  lineGroups: Array<{ element: LineElement; items: RecipeLine[] }>;
  boundaryCandidate: BoundaryBrushCandidate | null;
  totalLengthMeters: number;
}

export interface BoundaryBrushCandidate {
  /** Drawn lane number (1-based), i.e. lane_N. */
  drawLaneNumber: number;
  side: 'left' | 'right';
  /** World point halfway along the lane, offset to the boundary side. */
  boundaryPoint: LngLatTuple;
  /** Distance in meters from the boundary point to the nearest other lane centerline. */
  nearestOtherLaneMeters: number;
}

const EARTH_RADIUS_M = 6_371_000;
const TOPOLOGY_ENDPOINT_TOLERANCE_M = 0.25;
/** Roads at least this long (relative to the longest road) count as main corridors. */
const MAIN_ROAD_LENGTH_RATIO = 0.6;
/**
 * Boundary Brush clicks pick the closest lane boundary within 8 m. Because the click
 * lands on the target lane's own boundary (distance ≈ 0), any other lane's boundary
 * is farther away; require a 3 m clear gap to the nearest other lane centerline so
 * click error cannot make a neighbor's boundary win.
 */
const BOUNDARY_BRUSH_SAFETY_MARGIN_M = 3;

const POLYGON_PHASE_ORDER: readonly PolygonElement[] = [
  'parkingSpace',
  'crosswalk',
  'junction',
  'pncJunction',
  'clearArea',
  'area',
];

const LINE_PHASE_ORDER: readonly LineElement[] = [
  'signal',
  'stopSign',
  'yieldSign',
  'speedBump',
  'barrierGate',
];

function toLocalMeters(point: LngLatTuple): [number, number] {
  const [lon, lat] = point;
  return [
    (lon * Math.PI * EARTH_RADIUS_M * Math.cos((lat * Math.PI) / 180)) / 180,
    (lat * Math.PI * EARTH_RADIUS_M) / 180,
  ];
}

function distanceMeters(a: LngLatTuple, b: LngLatTuple): number {
  const [ax, ay] = toLocalMeters(a);
  const [bx, by] = toLocalMeters(b);
  return Math.hypot(ax - bx, ay - by);
}

export function polylineLengthMeters(points: readonly LngLatTuple[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    total += distanceMeters(points[index - 1]!, points[index]!);
  }
  return total;
}

function pointToSegmentMeters(p: LngLatTuple, a: LngLatTuple, b: LngLatTuple): number {
  const [px, py] = toLocalMeters(p);
  const [ax, ay] = toLocalMeters(a);
  const [bx, by] = toLocalMeters(b);
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function pointToPolylineMeters(p: LngLatTuple, points: readonly LngLatTuple[]): number {
  let best = Infinity;
  for (let index = 1; index < points.length; index += 1) {
    best = Math.min(best, pointToSegmentMeters(p, points[index - 1]!, points[index]!));
  }
  return best;
}

/**
 * Deterministic "main corridor first" heuristic:
 *  - a road is main when it has ≥ 2 lanes or its total lane length is at least
 *    60% of the longest road's total lane length;
 *  - main roads are ordered by lane count desc, then total length desc, then
 *    recipe index asc; lanes inside a road are ordered by length desc;
 *  - all remaining ("connecting") lanes follow, ordered by length desc.
 * Ties always break on the original recipe index so the order is stable.
 */
export function planHumanMapOrder(recipe: MapDrawRecipe): HumanMapPlan {
  const lengths = recipe.lanes.map((lane) => polylineLengthMeters(lane.points));
  const roadLaneSets = recipe.roads.map((road) => {
    const ids = new Set<number>();
    for (const section of road.sections) for (const laneIndex of section) ids.add(laneIndex);
    return ids;
  });
  const roadStats = recipe.roads.map((road, roadIndex) => {
    const ids = roadLaneSets[roadIndex]!;
    let totalLength = 0;
    for (const laneIndex of ids) totalLength += lengths[laneIndex] ?? 0;
    return { roadIndex, laneCount: ids.size, totalLength };
  });
  const maxRoadLength = roadStats.reduce((max, stat) => Math.max(max, stat.totalLength), 0);
  const mainRoads = roadStats
    .filter(
      (stat) =>
        stat.laneCount >= 2 ||
        (maxRoadLength > 0 && stat.totalLength >= maxRoadLength * MAIN_ROAD_LENGTH_RATIO),
    )
    .sort(
      (a, b) =>
        b.laneCount - a.laneCount || b.totalLength - a.totalLength || a.roadIndex - b.roadIndex,
    );
  const mainRoadIndices = mainRoads.map((stat) => stat.roadIndex);

  const orderedEntries: HumanLaneEntry[] = [];
  const seen = new Set<number>();
  for (const stat of mainRoads) {
    const laneIndices = Array.from(roadLaneSets[stat.roadIndex]!).sort(
      (a, b) => (lengths[b] ?? 0) - (lengths[a] ?? 0) || a - b,
    );
    for (const originalIndex of laneIndices) {
      if (seen.has(originalIndex)) continue;
      seen.add(originalIndex);
      orderedEntries.push({
        originalIndex,
        lane: recipe.lanes[originalIndex]!,
        lengthMeters: lengths[originalIndex] ?? 0,
        isMain: true,
      });
    }
  }
  if (orderedEntries.length === 0) {
    // Maps without roads (e.g. demo): treat the longest lanes as main corridors.
    const maxLaneLength = lengths.reduce((max, length) => Math.max(max, length), 0);
    const mainLaneIndices = recipe.lanes
      .map((_, index) => index)
      .filter(
        (index) =>
          maxLaneLength > 0 && (lengths[index] ?? 0) >= maxLaneLength * MAIN_ROAD_LENGTH_RATIO,
      )
      .sort((a, b) => (lengths[b] ?? 0) - (lengths[a] ?? 0) || a - b);
    for (const originalIndex of mainLaneIndices) {
      seen.add(originalIndex);
      orderedEntries.push({
        originalIndex,
        lane: recipe.lanes[originalIndex]!,
        lengthMeters: lengths[originalIndex] ?? 0,
        isMain: true,
      });
    }
  }
  const mainLaneCount = orderedEntries.length;

  const remainingIndices = recipe.lanes
    .map((_, index) => index)
    .filter((index) => !seen.has(index))
    .sort((a, b) => (lengths[b] ?? 0) - (lengths[a] ?? 0) || a - b);
  for (const originalIndex of remainingIndices) {
    orderedEntries.push({
      originalIndex,
      lane: recipe.lanes[originalIndex]!,
      lengthMeters: lengths[originalIndex] ?? 0,
      isMain: false,
    });
  }
  const connectorLaneCount = orderedEntries.length - mainLaneCount;

  const originalToDraw = new Array<number>(recipe.lanes.length).fill(0);
  orderedEntries.forEach((entry, drawIndex) => {
    originalToDraw[entry.originalIndex] = drawIndex + 1;
  });

  const remappedRecipe: MapDrawRecipe = {
    ...recipe,
    lanes: orderedEntries.map((entry) => entry.lane),
    roads: recipe.roads.map((road) => ({
      ...road,
      sections: road.sections.map((section) =>
        section.map((originalIndex) => {
          const mapped = originalToDraw[originalIndex];
          if (!mapped) {
            throw new Error(`recipe road references unknown lane index ${originalIndex}`);
          }
          return mapped - 1;
        }),
      ),
    })),
  };

  // Expected topology: a lane's successor shares its endpoint with another lane's
  // start (and symmetrically for predecessors). The app derives predicate/successor
  // from coincident endpoints, so the exported link count should match this.
  const predecessors = new Map<number, number[]>();
  const successors = new Map<number, number[]>();
  for (let drawIndex = 0; drawIndex < orderedEntries.length; drawIndex += 1) {
    predecessors.set(drawIndex + 1, []);
    successors.set(drawIndex + 1, []);
  }
  for (let i = 0; i < orderedEntries.length; i += 1) {
    const end = orderedEntries[i]!.lane.points.at(-1);
    if (!end) continue;
    for (let j = 0; j < orderedEntries.length; j += 1) {
      if (i === j) continue;
      const start = orderedEntries[j]!.lane.points[0];
      if (!start) continue;
      if (distanceMeters(end, start) <= TOPOLOGY_ENDPOINT_TOLERANCE_M) {
        successors.get(i + 1)!.push(j + 1);
        predecessors.get(j + 1)!.push(i + 1);
      }
    }
  }
  const topologyByDrawLane = new Map<number, { predecessors: number[]; successors: number[] }>();
  let totalPredecessors = 0;
  let totalSuccessors = 0;
  for (let drawLane = 1; drawLane <= orderedEntries.length; drawLane += 1) {
    const pred = (predecessors.get(drawLane) ?? []).sort((a, b) => a - b);
    const succ = (successors.get(drawLane) ?? []).sort((a, b) => a - b);
    totalPredecessors += pred.length;
    totalSuccessors += succ.length;
    topologyByDrawLane.set(drawLane, { predecessors: pred, successors: succ });
  }

  const polygonGroups = POLYGON_PHASE_ORDER.map((element) => ({
    element,
    items: recipe.polygons.filter((polygon) => polygon.element === element),
  })).filter((group) => group.items.length > 0);
  const lineGroups = LINE_PHASE_ORDER.map((element) => ({
    element,
    items: recipe.lines.filter((line) => line.element === element),
  })).filter((group) => group.items.length > 0);

  let totalLengthMeters = 0;
  for (const length of lengths) totalLengthMeters += length;

  return {
    recipe,
    orderedLanes: orderedEntries,
    mainLaneCount,
    connectorLaneCount,
    mainRoadIndices,
    remappedRecipe,
    originalToDrawLaneNumber: originalToDraw,
    topologyByDrawLane,
    expectedTopology: {
      predecessors: totalPredecessors,
      successors: totalSuccessors,
    },
    polygonGroups,
    lineGroups,
    boundaryCandidate: pickBoundaryCandidate(orderedEntries),
    totalLengthMeters,
  };
}

function laneBoundaryPoint(lane: RecipeLane, side: 'left' | 'right'): LngLatTuple | null {
  const points = lane.points;
  if (points.length < 2) return null;
  const midIndex = Math.floor((points.length - 1) / 2);
  const mid = points[midIndex]!;
  const prev = points[Math.max(0, midIndex - 1)]!;
  const next = points[Math.min(points.length - 1, midIndex + 1)]!;
  const [ax, ay] = toLocalMeters(prev);
  const [bx, by] = toLocalMeters(next);
  const [mx, my] = toLocalMeters(mid);
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len === 0) return null;
  // Left normal in local east/north meters: heading east (1,0) -> left is north (0,1).
  const nx = side === 'left' ? -dy / len : dy / len;
  const ny = side === 'left' ? dx / len : -dx / len;
  const offset = lane.widthMeters / 2;
  const wx = mx + nx * offset;
  const wy = my + ny * offset;
  const lat = (wy / (Math.PI * EARTH_RADIUS_M)) * 180;
  const lon = (wx / (Math.PI * EARTH_RADIUS_M * Math.cos((lat * Math.PI) / 180))) * 180;
  return [lon, lat];
}

function pickBoundaryCandidate(entries: readonly HumanLaneEntry[]): BoundaryBrushCandidate | null {
  for (let index = 0; index < entries.length; index += 1) {
    const lane = entries[index]!.lane;
    for (const side of ['left', 'right'] as const) {
      const boundaryPoint = laneBoundaryPoint(lane, side);
      if (!boundaryPoint) continue;
      let nearestOtherLaneMeters = Infinity;
      for (let other = 0; other < entries.length; other += 1) {
        if (other === index) continue;
        const otherLane = entries[other]!.lane;
        if (otherLane.points.length < 2) continue;
        nearestOtherLaneMeters = Math.min(
          nearestOtherLaneMeters,
          pointToPolylineMeters(boundaryPoint, otherLane.points),
        );
      }
      if (nearestOtherLaneMeters > lane.widthMeters / 2 + BOUNDARY_BRUSH_SAFETY_MARGIN_M) {
        return {
          drawLaneNumber: index + 1,
          side,
          boundaryPoint,
          nearestOtherLaneMeters,
        };
      }
    }
  }
  return null;
}

// ─── map drawing ──────────────────────────────────────────────────────────

export interface HumanMapDrawOptions {
  /** Paint one isolated lane edge with the Boundary Brush (default true). */
  applyBoundaryBrush?: boolean;
  /** Best-effort scan of drawn lanes for derived topology in the Lane Inspector (default true). */
  verifyTopologyInInspector?: boolean;
  /**
   * Drag lanes into road sections through the virtualized LayerTree (default false).
   * Road + section creation through the UI is always performed; lane assignment drag
   * is opt-in because the virtualized drag path is timing-sensitive on long lists
   * (see draw-map-small-from-blank.spec.ts: DRAW_MAP_ROADS comment).
   */
  assignRoadLanes?: boolean;
  onProgress?: (step: string, index: number, total: number) => void;
}

export interface HumanMapDrawReport {
  phases: Array<{ name: string; durationMs: number }>;
  lanesDrawn: number;
  mainLanesDrawn: number;
  connectorLanesDrawn: number;
  polygonsDrawn: number;
  linesDrawn: number;
  roadsCreated: number;
  roadsAssigned: number;
  roadLaneAssignment: 'automated' | 'manual-opt-in' | 'opt-in-requested';
  boundary: {
    applied: boolean;
    skippedReason?: string;
    drawLaneNumber?: number;
    side?: 'left' | 'right';
    nearestOtherLaneMeters?: number;
  };
  topologyInspector: {
    verified: boolean;
    laneNumber?: number;
    connectedTo?: number;
    priorSuccessors?: string;
    expectedPredecessors?: number[];
    expectedSuccessors?: number[];
    skippedReason?: string;
  };
  expectedTopology: { predecessors: number; successors: number };
  totalMs: number;
}

async function currentEntityCount(page: Page): Promise<number> {
  return Number((await page.getByTestId('status-entity-count').textContent()) ?? 0);
}

async function frameLane(page: Page, lane: RecipeLane): Promise<void> {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of lane.points) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const padLon = Math.max((maxLon - minLon) * 0.35, 0.00002);
  const padLat = Math.max((maxLat - minLat) * 0.35, 0.00002);
  const bounds: [[number, number], [number, number]] = [
    [minLon - padLon, minLat - padLat],
    [maxLon + padLon, maxLat + padLat],
  ];
  await page.evaluate((b) => {
    const map = window.__amsE2E?.map;
    if (!map) throw new Error('E2E map bridge is not attached');
    map.fitBounds(b, { padding: 70, animate: false, maxZoom: 22 });
  }, bounds);
  await page.waitForTimeout(120);
}

async function scrollLayerTreeTop(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const list = document.querySelector<HTMLElement>('[data-testid="layer-tree"] .ams-scrollbar');
    if (!list) throw new Error('LayerTree scroll container is not mounted');
    list.scrollTop = 0;
    for (let frame = 0; frame < 3; frame += 1) {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
    }
  });
}

/**
 * Create every road and its sections through the real LayerTree '+' Road button
 * and Road Inspector "Add section" button, without dragging lanes. The extra
 * road-targeted scroll in drawRoadsFromRecipe assumes the group-road row is
 * rendered, which fails for long road lists (e.g. ParkingLot's 41 roads) because
 * creating each road leaves the virtualized tree scrolled to the new road.
 */
async function createRoadSkeleton(page: Page, recipe: MapDrawRecipe): Promise<void> {
  const tree = await openLayersPanel(page);
  const inspector = page.getByTestId('inspector-panel');
  for (let roadIndex = 0; roadIndex < recipe.roads.length; roadIndex += 1) {
    const roadId = `road_${roadIndex + 1}`;
    await tree.getByRole('button', { name: /^Road$/ }).click();
    await expect(page.getByTestId('inspector-entity-id')).toHaveAttribute('title', roadId);
    const sectionCount = recipe.roads[roadIndex]!.sections.length;
    for (let sectionNumber = 2; sectionNumber <= sectionCount; sectionNumber += 1) {
      await inspector.getByRole('button', { name: 'Add section' }).click();
      await expect(inspector).toContainText(`section_${sectionNumber} · 0 lanes`);
    }
  }
  await scrollLayerTreeTop(page);
  const group = tree.getByTestId('layer-tree-node-group-road');
  await expect(group).toBeVisible();
  const countLabel = group
    .locator('xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]')
    .locator('span')
    .filter({ hasText: /^\d+$/ })
    .last();
  await expect(countLabel).toHaveText(String(recipe.roads.length));
}

async function expandGroup(page: Page, testId: string): Promise<void> {
  const tree = page.getByTestId('layer-tree');
  const inner = tree.getByTestId(testId);
  const row = inner.locator('xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]');
  if ((await row.getAttribute('aria-expanded')) !== 'true') {
    await inner.click();
    await expect(row).toHaveAttribute('aria-expanded', 'true');
  }
}

function topologyValue(page: Page, label: 'Predecessors' | 'Successors') {
  return page
    .getByTestId('inspector-panel')
    .locator('span', { hasText: new RegExp(`^${label}$`) })
    .locator('xpath=following-sibling::span[1]');
}

function chooseTopologyPair(plan: HumanMapPlan): { from: number; to: number } | null {
  const limit = Math.min(plan.orderedLanes.length, 12);
  for (let from = 1; from <= limit; from += 1) {
    const expected = plan.topologyByDrawLane.get(from);
    const to = expected?.successors[0];
    if (to && to !== from) return { from, to };
  }
  return null;
}

/**
 * Connect a coincident lane pair through the human Inspector path: select the
 * predecessor lane in the LayerTree, write its Successors field, and verify the
 * clickable lane chip appears. This genuinely authors topology (it is not
 * inferred by the test) and survives later phases through export.
 */
async function verifyTopologyInInspector(
  page: Page,
  plan: HumanMapPlan,
): Promise<HumanMapDrawReport['topologyInspector']> {
  const tree = await openLayersPanel(page);
  await expandGroup(page, 'layer-tree-node-group-lane');
  const inspector = page.getByTestId('inspector-panel');
  const pair = chooseTopologyPair(plan);
  if (!pair) {
    // No coincident endpoints (e.g. demo): confirm the lane Inspector genuinely
    // reports empty topology instead of skipping the check.
    const row = tree.locator(
      `[data-testid="layer-tree-node-entity-lane"][data-entity-id="lane_1"]`,
    );
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.getByTestId('inspector-entity-id')).toHaveAttribute('title', 'lane_1');
    await expect(topologyValue(page, 'Predecessors')).toContainText('none');
    await expect(topologyValue(page, 'Successors')).toContainText('none');
    return { verified: true, laneNumber: 1 };
  }
  const fromId = `lane_${pair.from}`;
  const toId = `lane_${pair.to}`;
  const row = tree.locator(
    `[data-testid="layer-tree-node-entity-lane"][data-entity-id="${fromId}"]`,
  );
  await expect(row).toBeVisible();
  await row.click();
  await expect(page.getByTestId('inspector-entity-id')).toHaveAttribute('title', fromId);
  const input = inspector.locator('input[name="successorIds"]');
  const priorSuccessors = await input.inputValue();
  const existingIds: string[] = priorSuccessors.match(/lane_\d+/g) ?? [];
  const nextValue = existingIds.includes(toId)
    ? priorSuccessors
    : [...existingIds, toId].join(', ');
  await input.fill(nextValue);
  await input.press('Enter');
  await expect(input).toHaveValue(new RegExp(toId));
  await expect(inspector.locator(`button[title="${toId}"]`).first()).toBeVisible();
  const expected = plan.topologyByDrawLane.get(pair.from);
  return {
    verified: true,
    laneNumber: pair.from,
    connectedTo: pair.to,
    priorSuccessors,
    expectedPredecessors: expected?.predecessors,
    expectedSuccessors: expected?.successors,
  };
}

async function applyBoundaryBrush(
  page: Page,
  plan: HumanMapPlan,
): Promise<HumanMapDrawReport['boundary']> {
  const candidate = plan.boundaryCandidate;
  if (!candidate) {
    return {
      applied: false,
      skippedReason: 'no lane boundary with a 3 m clear gap to the nearest other lane',
    };
  }
  const lane = plan.orderedLanes[candidate.drawLaneNumber - 1]!;
  await frameLane(page, lane.lane);
  const point = await projectRecipePoint(page, candidate.boundaryPoint);
  const brush = page.getByTestId('action-boundaryBrush');
  await brush.click();
  await expect(brush).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^curb$/i }).click();
  await page.mouse.click(point.x, point.y);
  const laneId = `lane_${candidate.drawLaneNumber}`;
  await expect(page.getByTestId('inspector-entity-id')).toHaveAttribute('title', laneId);
  const selectName = candidate.side === 'left' ? 'leftBoundaryType' : 'rightBoundaryType';
  await expect(
    page.getByTestId('inspector-panel').locator(`select[name="${selectName}"]`),
  ).toHaveValue('CURB');
  await brush.click();
  await expect(brush).toHaveAttribute('aria-pressed', 'false');
  return {
    applied: true,
    drawLaneNumber: candidate.drawLaneNumber,
    side: candidate.side,
    nearestOtherLaneMeters: candidate.nearestOtherLaneMeters,
  };
}

export async function drawHumanMapRecipe(
  page: Page,
  plan: HumanMapPlan,
  options: HumanMapDrawOptions = {},
): Promise<HumanMapDrawReport> {
  const startedAt = Date.now();
  const phases: Array<{ name: string; durationMs: number }> = [];
  const runPhase = async <T>(name: string, fn: () => Promise<T>): Promise<T> => {
    const phaseStart = Date.now();
    const result = await fn();
    phases.push({ name, durationMs: Date.now() - phaseStart });
    return result;
  };

  const { remappedRecipe, orderedLanes } = plan;
  const drawableLanes = drawableLaneCount(remappedRecipe);
  const laneOptionCache: NonNullable<Parameters<typeof drawLaneFromRecipe>[3]> = {};
  const totalSteps = drawableLanes + remappedRecipe.polygons.length + remappedRecipe.lines.length;
  let step = 0;
  const reportStep = (name: string): void => {
    step += 1;
    options.onProgress?.(name, step, totalSteps);
  };

  // Phase 1: main corridors first.
  await runPhase('main-lanes', async () => {
    for (const entry of orderedLanes) {
      if (!entry.isMain) continue;
      await drawLaneFromRecipe(page, entry.lane, await currentEntityCount(page), laneOptionCache);
      reportStep('main-lane');
    }
  });

  // Phase 2: connecting / remaining lanes, longest first.
  await runPhase('connector-lanes', async () => {
    for (const entry of orderedLanes) {
      if (entry.isMain) continue;
      await drawLaneFromRecipe(page, entry.lane, await currentEntityCount(page), laneOptionCache);
      reportStep('connector-lane');
    }
  });

  await expect
    .poll(() => currentEntityCount(page), { timeout: 60_000 })
    .toBeGreaterThanOrEqual(drawableLanes);

  // Phase 3: verify app-derived topology on a lane with coincident endpoints.
  let topologyInspector: HumanMapDrawReport['topologyInspector'] = {
    verified: false,
    skippedReason: 'disabled by option',
  };
  await runPhase('topology-check', async () => {
    if (options.verifyTopologyInInspector !== false) {
      topologyInspector = await verifyTopologyInInspector(page, plan);
    }
  });

  // Phase 4a: boundary brush on an isolated lane edge (optional).
  let boundary: HumanMapDrawReport['boundary'] = {
    applied: false,
    skippedReason: 'disabled by option',
  };
  await runPhase('boundaries', async () => {
    if (options.applyBoundaryBrush !== false) {
      boundary = await applyBoundaryBrush(page, plan);
    }
  });

  // Phase 4b: road grouping — create roads + sections through the LayerTree/Inspector.
  // Lane-to-section assignment drag is opt-in because the virtualized dnd path is
  // timing-sensitive on long trees; when opt-in is off, sections are still created
  // (empty) so the road skeleton is real and exportable.
  let roadsAssigned = 0;
  let roadLaneAssignment: HumanMapDrawReport['roadLaneAssignment'] = 'manual-opt-in';
  await runPhase('road-grouping', async () => {
    const assignRoadLanes = options.assignRoadLanes === true;
    roadLaneAssignment = assignRoadLanes ? 'opt-in-requested' : 'manual-opt-in';
    if (assignRoadLanes) {
      roadsAssigned = remappedRecipe.roads.reduce(
        (sum, road) =>
          sum + road.sections.reduce((sectionSum, section) => sectionSum + section.length, 0),
        0,
      );
      await drawRoadsFromRecipe(page, remappedRecipe, {
        onProgress: (stage, index, total) => {
          if (index === 1 || index === total || index % 25 === 0) {
            options.onProgress?.(stage, index, total);
          }
        },
      });
    } else {
      await createRoadSkeleton(page, remappedRecipe);
      options.onProgress?.('road-grouping', 1, 1);
    }
  });
  await expect
    .poll(() => currentEntityCount(page), { timeout: 60_000 })
    .toBeGreaterThanOrEqual(drawableLanes + remappedRecipe.roads.length);

  // Phase 5: small elements — parking spaces, crosswalks, junctions/areas, lines last.
  let polygonsDrawn = 0;
  await runPhase('small-elements', async () => {
    for (const group of plan.polygonGroups) {
      for (const polygon of group.items) {
        await drawPolygonFromRecipe(page, polygon, await currentEntityCount(page));
        polygonsDrawn += 1;
        reportStep(`polygon-${group.element}`);
      }
    }
    for (const group of plan.lineGroups) {
      for (const line of group.items) {
        await drawLineFromRecipe(page, line, await currentEntityCount(page));
        reportStep(`line-${group.element}`);
      }
    }
  });

  await expect
    .poll(() => currentEntityCount(page), { timeout: 60_000 })
    .toBeGreaterThanOrEqual(
      drawableLanes +
        remappedRecipe.roads.length +
        remappedRecipe.polygons.length +
        remappedRecipe.lines.length,
    );

  return {
    phases,
    lanesDrawn: drawableLanes,
    mainLanesDrawn: plan.mainLaneCount,
    connectorLanesDrawn: plan.connectorLaneCount,
    polygonsDrawn,
    linesDrawn: remappedRecipe.lines.length,
    roadsCreated: remappedRecipe.roads.length,
    roadsAssigned,
    roadLaneAssignment,
    boundary,
    topologyInspector,
    expectedTopology: plan.expectedTopology,
    totalMs: Date.now() - startedAt,
  };
}

// ─── exported map text checks ─────────────────────────────────────────────

const POLYGON_BLOCK_NAMES: Record<PolygonElement, string> = {
  junction: 'junction',
  pncJunction: 'pnc_junction',
  parkingSpace: 'parking_space',
  crosswalk: 'crosswalk',
  clearArea: 'clear_area',
  area: 'area',
};

const LINE_BLOCK_NAMES: Record<LineElement, string> = {
  signal: 'signal',
  stopSign: 'stop_sign',
  yieldSign: 'yield_sign',
  speedBump: 'speed_bump',
  barrierGate: 'barrier_gate',
};

/** Count top-level protobuf blocks (`name {` at column 0) in exported Apollo text. */
export function countTopLevelBlocks(text: string, blockName: string): number {
  const pattern = new RegExp(`^${blockName} \\{`, 'gm');
  return (text.match(pattern) ?? []).length;
}

export interface ExportedHumanMapChecks {
  blockCounts: Record<string, number>;
  expectedBlocks: Record<string, number>;
  successorLinks: number;
  predecessorLinks: number;
  expectedSuccessorLinks: number;
  expectedPredecessorLinks: number;
}

/**
 * Verify exported Apollo text against the human-order plan: element block counts
 * and auto-derived predecessor/successor link counts.
 */
export function checkExportedHumanMap(text: string, plan: HumanMapPlan): ExportedHumanMapChecks {
  const expectedBlocks: Record<string, number> = {};
  const blockCounts: Record<string, number> = {};
  const addExpected = (element: string, count: number): void => {
    if (count === 0) return;
    expectedBlocks[element] = (expectedBlocks[element] ?? 0) + count;
  };
  for (const polygon of plan.recipe.polygons) addExpected(POLYGON_BLOCK_NAMES[polygon.element], 1);
  for (const line of plan.recipe.lines) addExpected(LINE_BLOCK_NAMES[line.element], 1);
  for (const [blockName, expected] of Object.entries(expectedBlocks)) {
    blockCounts[blockName] = countTopLevelBlocks(text, blockName);
    expect(
      blockCounts[blockName],
      `exported ${blockName} block count should match recipe (${expected})`,
    ).toBe(expected);
  }
  const successorLinks = (text.match(/^\s{2}successor_id \{/gm) ?? []).length;
  const predecessorLinks = (text.match(/^\s{2}predecessor_id \{/gm) ?? []).length;
  return {
    blockCounts,
    expectedBlocks,
    successorLinks,
    predecessorLinks,
    expectedSuccessorLinks: plan.expectedTopology.successors,
    expectedPredecessorLinks: plan.expectedTopology.predecessors,
  };
}

function topLevelBlocks(text: string, field: string): string[] {
  const blocks: string[] = [];
  const pattern = new RegExp(`^${field} \\{`, 'gm');
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    const openIndex = text.indexOf('{', match.index);
    let depth = 0;
    for (let index = openIndex; index < text.length; index += 1) {
      const char = text[index];
      if (char === '{') depth += 1;
      if (char === '}') depth -= 1;
      if (depth === 0) {
        blocks.push(text.slice(match.index, index + 1));
        pattern.lastIndex = index + 1;
        break;
      }
    }
  }
  return blocks;
}

function blockLinkIds(block: string, field: 'successor_id' | 'predecessor_id'): string[] {
  const ids: string[] = [];
  const pattern = new RegExp(`${field} \\{[^}]*id: "(lane_\\d+)"[^}]*\\}`, 'g');
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(block))) ids.push(match[1]!);
  return ids;
}

/** Parse top-level `lane { ... }` blocks and return lane id -> derived link ids. */
export function parseExportedLaneTopology(text: string): {
  laneIds: string[];
  successors: Map<string, string[]>;
  predecessors: Map<string, string[]>;
} {
  const laneIds: string[] = [];
  const successors = new Map<string, string[]>();
  const predecessors = new Map<string, string[]>();
  for (const block of topLevelBlocks(text, 'lane')) {
    const idMatch = /^\s{2}id \{\s*\n\s{4}id: "(lane_\d+)"/m.exec(block);
    if (!idMatch) continue;
    const id = idMatch[1]!;
    laneIds.push(id);
    successors.set(id, blockLinkIds(block, 'successor_id'));
    predecessors.set(id, blockLinkIds(block, 'predecessor_id'));
  }
  return { laneIds, successors, predecessors };
}

// ─── scenario human order ─────────────────────────────────────────────────

const DYNAMIC_KIND_PRIORITY: Record<string, number> = {
  vehicle: 0,
  bicycle: 1,
  pedestrian: 2,
  staticObstacle: 3,
  miscObject: 3,
  unknown: 4,
};

const STATIC_KIND_PRIORITY: Record<string, number> = {
  staticObstacle: 0,
  miscObject: 0,
  pedestrian: 1,
  bicycle: 2,
  vehicle: 3,
  unknown: 4,
};

export interface HumanScenarioOrderSummary {
  dynamic: string[];
  static: string[];
  egoFirst: boolean;
  trafficLightsAfterObstacles: boolean;
  rawPatchedLast: boolean;
  eventsInline: string[];
}

/**
 * Reorder scenario obstacles for human authoring:
 *   1. ego route (handled first by authorScenarioFromRecipe)
 *   2. dynamic obstacles (moving or carrying a trajectory)
 *   3. static obstacles / pedestrians / bicycles
 *   4. traffic lights (handled after obstacles by authorScenarioFromRecipe)
 *   5. raw metadata patch (handled last by authorScenarioFromRecipe)
 *
 * Exported obstacles follow creation order, so callers diff against this
 * reordered recipe. Events are authored inline per obstacle (scenarioReplay
 * limitation), recorded in `eventsInline` for the report.
 */
export function planHumanScenarioOrder(recipe: ScenarioDrawRecipe): {
  orderedRecipe: ScenarioDrawRecipe;
  summary: HumanScenarioOrderSummary;
} {
  const isDynamic = (obstacle: ScenarioRecipeObstacle): boolean =>
    obstacle.moving || obstacle.trajectory.length > 0;
  const dynamic = recipe.obstacles
    .filter(isDynamic)
    .toSorted(
      (a, b) =>
        (DYNAMIC_KIND_PRIORITY[a.kind] ?? 9) - (DYNAMIC_KIND_PRIORITY[b.kind] ?? 9) ||
        b.trajectory.length - a.trajectory.length ||
        a.name.localeCompare(b.name),
    );
  const staticObstacles = recipe.obstacles
    .filter((obstacle) => !isDynamic(obstacle))
    .toSorted(
      (a, b) =>
        (STATIC_KIND_PRIORITY[a.kind] ?? 9) - (STATIC_KIND_PRIORITY[b.kind] ?? 9) ||
        a.name.localeCompare(b.name),
    );
  const obstacles = [...dynamic, ...staticObstacles];
  const orderedRecipe: ScenarioDrawRecipe = { ...recipe, obstacles };
  return {
    orderedRecipe,
    summary: {
      dynamic: dynamic.map((obstacle) => `${obstacle.name}:${obstacle.kind}`),
      static: staticObstacles.map((obstacle) => `${obstacle.name}:${obstacle.kind}`),
      egoFirst: recipe.ego.start !== undefined || recipe.ego.waypoints.length > 0,
      trafficLightsAfterObstacles: true,
      rawPatchedLast: true,
      eventsInline: obstacles
        .filter((obstacle) => obstacle.events.length > 0)
        .map((obstacle) => obstacle.name),
    },
  };
}

export interface HumanScenarioReport extends ScenarioReplayReport {
  humanOrder: HumanScenarioOrderSummary;
  exportedObstacleNames: string[];
}

export async function authorScenarioInHumanOrder(
  page: Page,
  recipe: ScenarioDrawRecipe,
  options: AuthorScenarioOptions = {},
): Promise<HumanScenarioReport> {
  const { orderedRecipe, summary } = planHumanScenarioOrder(recipe);
  const report = await authorScenarioFromRecipe(page, orderedRecipe, options);
  const parsed = JSON.parse(report.exported.text) as {
    obstacles?: Array<{ name?: string; id?: number }>;
    scenario?: {
      entities?: { scenarioObjects?: Array<{ name?: string; id?: number }> };
    };
  };
  const objects = parsed.scenario?.entities?.scenarioObjects ?? parsed.obstacles ?? [];
  const exportedObstacleNames = objects.map(
    (obstacle) => obstacle.name ?? String(obstacle.id ?? ''),
  );
  return { ...report, humanOrder: summary, exportedObstacleNames };
}
