/**
 * Apollo `routing_map_generator` equivalent (topo_creator).
 *
 * Mirrors modules/routing/topo_creator/{graph_creator,node_creator,edge_creator}.cc:
 *   - nodes = CITY_DRIVING lanes (skip invalid U-turn lanes)
 *   - edges = successor (FORWARD) + dotted-boundary left/right neighbors
 *   - node/edge costs use Apollo RoutingConfig defaults
 *   - output is apollo.routing.Graph (topo_graph.proto)
 *
 * Input is the projected ENU Apollo Map object (same input as Apollo's tool).
 */
import { getGraphType } from './loader';

export interface RoutingConfig {
  baseSpeed: number;
  leftTurnPenalty: number;
  rightTurnPenalty: number;
  uturnPenalty: number;
  changePenalty: number;
  baseChangingLength: number;
  minLengthForLaneChange: number;
  minTurnRadius: number;
}

export const DEFAULT_ROUTING_CONFIG: RoutingConfig = {
  baseSpeed: 4.167,
  leftTurnPenalty: 50,
  rightTurnPenalty: 20,
  uturnPenalty: 100,
  changePenalty: 500,
  baseChangingLength: 50,
  minLengthForLaneChange: 1,
  minTurnRadius: 4.8,
};

interface RawPoint {
  x?: number;
  y?: number;
  z?: number;
}

interface RawCurveSegment {
  line_segment?: { point?: RawPoint[] };
  length?: number;
  [key: string]: unknown;
}

interface RawCurve {
  segment?: RawCurveSegment[];
  [key: string]: unknown;
}

interface RawBoundaryType {
  s?: number;
  types?: number[];
}

interface RawBoundary {
  curve?: RawCurve;
  length?: number;
  boundary_type?: RawBoundaryType[];
  [key: string]: unknown;
}

interface RawId {
  id?: string;
}

interface RawLane {
  id?: RawId;
  central_curve?: RawCurve;
  left_boundary?: RawBoundary;
  right_boundary?: RawBoundary;
  length?: number;
  speed_limit?: number;
  successor_id?: RawId[];
  left_neighbor_forward_lane_id?: RawId[];
  right_neighbor_forward_lane_id?: RawId[];
  junction_id?: RawId;
  type?: number;
  turn?: number;
  [key: string]: unknown;
}

interface RawRoadSection {
  lane_id?: RawId[];
}

interface RawRoad {
  id?: RawId;
  section?: RawRoadSection[];
}

interface RawHeader {
  version?: unknown;
  district?: unknown;
}

interface RawMap {
  header?: RawHeader;
  lane?: RawLane[];
  road?: RawRoad[];
}

interface CurveRange {
  start: { s: number };
  end: { s: number };
}

interface RoutingNode {
  lane_id: string;
  length: number;
  left_out: CurveRange[];
  right_out: CurveRange[];
  cost: number;
  central_curve?: RawCurve;
  is_virtual: boolean;
  road_id: string;
}

interface RoutingEdge {
  from_lane_id: string;
  to_lane_id: string;
  cost: number;
  direction_type: number;
}

interface RoutingGraph {
  hdmap_version: string;
  hdmap_district: string;
  node: RoutingNode[];
  edge: RoutingEdge[];
}

const CITY_DRIVING = 2;
const TURN_LEFT = 2;
const TURN_RIGHT = 3;
const TURN_U_TURN = 4;
const BOUNDARY_DOTTED_YELLOW = 1;
const BOUNDARY_DOTTED_WHITE = 2;
const EDGE_FORWARD = 0;
const EDGE_LEFT = 1;
const EDGE_RIGHT = 2;
const MATH_EPSILON = 1e-6;

function idOf(id: RawId | undefined): string {
  return typeof id?.id === 'string' ? id.id : '';
}

function idsOf(ids: RawId[] | undefined): string[] {
  if (!Array.isArray(ids)) return [];
  const out: string[] = [];
  for (const item of ids) {
    const id = idOf(item);
    if (id) out.push(id);
  }
  return out;
}

function hasId(id: RawId | undefined): boolean {
  return idOf(id).length > 0;
}

function curvePoints(curve: RawCurve | undefined): RawPoint[] {
  const out: RawPoint[] = [];
  for (const segment of curve?.segment ?? []) {
    for (const point of segment.line_segment?.point ?? []) out.push(point);
  }
  return out;
}

function polylineLength(points: readonly RawPoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    total += Math.hypot((b.x ?? 0) - (a.x ?? 0), (b.y ?? 0) - (a.y ?? 0));
  }
  return total;
}

function laneLength(lane: RawLane): number {
  let total = 0;
  for (const segment of lane.central_curve?.segment ?? []) {
    if (typeof segment.length === 'number') total += segment.length;
  }
  if (total > 0) return total;
  if (typeof lane.length === 'number' && lane.length > 0) return lane.length;
  return polylineLength(curvePoints(lane.central_curve));
}

function isAllowedOut(type: RawBoundaryType): boolean {
  const first = type.types?.[0];
  return first === BOUNDARY_DOTTED_YELLOW || first === BOUNDARY_DOTTED_WHITE;
}

function isAllowedToCross(boundary: RawBoundary): boolean {
  for (const type of boundary.boundary_type ?? []) {
    if (!isAllowedOut(type)) return false;
  }
  return true;
}

function getLengthByRate(s: number, totalLength: number, targetLength: number): number {
  if (totalLength <= 0) return 0;
  return Math.min((s / totalLength) * targetLength, targetLength);
}

function boundaryOut(boundary: RawBoundary | undefined, length: number): CurveRange[] {
  const types = boundary?.boundary_type ?? [];
  const boundaryLength = boundary?.length ?? 0;
  const out: CurveRange[] = [];
  for (let i = 0; i < types.length; i++) {
    const entry = types[i]!;
    if (!isAllowedOut(entry)) continue;
    const start = getLengthByRate(entry.s ?? 0, boundaryLength, length);
    const next = types[i + 1];
    const end =
      i !== types.length - 1 && next
        ? getLengthByRate(next.s ?? 0, boundaryLength, length)
        : length;
    out.push({ start: { s: start }, end: { s: end } });
  }
  return out;
}

function rotate90(x: number, y: number): [number, number] {
  return [-y, x];
}

function crossProd(start: [number, number], p1: [number, number], p2: [number, number]): number {
  return (p1[0] - start[0]) * (p2[1] - start[1]) - (p1[1] - start[1]) * (p2[0] - start[0]);
}

function isValidUTurn(lane: RawLane, radius: number): boolean {
  if (lane.turn !== TURN_U_TURN) return false;
  const points = curvePoints(lane.central_curve);
  if (points.length === 0) return false;
  const p1: [number, number] = [points[0]!.x ?? 0, points[0]!.y ?? 0];
  const mid = points[Math.floor(points.length / 2)]!;
  const p2: [number, number] = [mid.x ?? 0, mid.y ?? 0];
  const p3: [number, number] = [
    points[points.length - 1]!.x ?? 0,
    points[points.length - 1]!.y ?? 0,
  ];
  const q1: [number, number] = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const [r1x, r1y] = rotate90(p2[0] - p1[0], p2[1] - p1[1]);
  const q2: [number, number] = [q1[0] + r1x, q1[1] + r1y];
  const q3: [number, number] = [(p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2];
  const [r2x, r2y] = rotate90(p3[0] - p2[0], p3[1] - p2[1]);
  const q4: [number, number] = [q3[0] + r2x, q3[1] + r2y];
  const s1 = crossProd(q3, q1, q2);
  if (Math.abs(s1) < MATH_EPSILON) return Math.hypot(q3[0] - p1[0], q3[1] - p1[1]) >= radius;
  const s2 = crossProd(q4, q1, q2);
  if (Math.abs(s2) < MATH_EPSILON) return Math.hypot(q4[0] - p1[0], q4[1] - p1[1]) >= radius;
  if (Math.abs(s1 - s2) < MATH_EPSILON) return true;
  const t = s1 / (s1 - s2);
  const center: [number, number] = [q3[0] + (q4[0] - q3[0]) * t, q3[1] + (q4[1] - q3[1]) * t];
  return Math.hypot(p1[0] - center[0], p1[1] - center[1]) >= radius;
}

function nodeCost(lane: RawLane, length: number, config: RoutingConfig): number {
  const speedLimit = typeof lane.speed_limit === 'number' ? lane.speed_limit : config.baseSpeed;
  const ratio =
    speedLimit >= config.baseSpeed && speedLimit > 0 ? Math.sqrt(config.baseSpeed / speedLimit) : 1;
  let cost = length * ratio;
  if (lane.turn === TURN_LEFT) cost += config.leftTurnPenalty;
  else if (lane.turn === TURN_RIGHT) cost += config.rightTurnPenalty;
  else if (lane.turn === TURN_U_TURN) cost += config.uturnPenalty;
  return cost;
}

function decodeHeaderString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value instanceof Uint8Array) return new TextDecoder().decode(value);
  if (Array.isArray(value)) {
    return new TextDecoder().decode(new Uint8Array(value as number[]));
  }
  return value == null ? '' : String(value);
}

function buildRoadIdMap(map: RawMap): Map<string, string> {
  const roadIdByLane = new Map<string, string>();
  for (const road of map.road ?? []) {
    const roadId = idOf(road.id);
    for (const section of road.section ?? []) {
      for (const laneId of idsOf(section.lane_id)) roadIdByLane.set(laneId, roadId);
    }
  }
  return roadIdByLane;
}

function collectForbiddenLanes(lanes: readonly RawLane[]): Set<string> {
  const forbidden = new Set<string>();
  for (const lane of lanes) {
    if (lane.type !== CITY_DRIVING) forbidden.add(idOf(lane.id));
  }
  return forbidden;
}

function makeRoutingNode(lane: RawLane, roadId: string, config: RoutingConfig): RoutingNode | null {
  const laneId = idOf(lane.id);
  if (!laneId) return null;
  if (lane.turn === TURN_U_TURN && !isValidUTurn(lane, config.minTurnRadius)) return null;
  const length = laneLength(lane);
  const isVirtual = !(
    !hasId(lane.junction_id) ||
    idsOf(lane.left_neighbor_forward_lane_id).length > 0 ||
    idsOf(lane.right_neighbor_forward_lane_id).length > 0
  );
  return {
    lane_id: laneId,
    length,
    left_out: boundaryOut(lane.left_boundary, length),
    right_out: boundaryOut(lane.right_boundary, length),
    cost: nodeCost(lane, length, config),
    central_curve: lane.central_curve,
    is_virtual: isVirtual,
    road_id: roadId,
  };
}

function buildNodes(
  lanes: readonly RawLane[],
  roadIdByLane: ReadonlyMap<string, string>,
  forbidden: ReadonlySet<string>,
  config: RoutingConfig,
): { nodes: RoutingNode[]; nodeIndex: Map<string, RoutingNode> } {
  const nodes: RoutingNode[] = [];
  const nodeIndex = new Map<string, RoutingNode>();
  for (const lane of lanes) {
    const laneId = idOf(lane.id);
    if (!laneId || forbidden.has(laneId)) continue;
    const node = makeRoutingNode(lane, roadIdByLane.get(laneId) ?? '', config);
    if (!node) continue;
    nodes.push(node);
    nodeIndex.set(laneId, node);
  }
  return { nodes, nodeIndex };
}

function edgeCost(from: RoutingNode, direction: number, config: RoutingConfig): number {
  if (direction !== EDGE_LEFT && direction !== EDGE_RIGHT) return 0;
  const ranges = direction === EDGE_LEFT ? from.left_out : from.right_out;
  let changingAreaLength = 0;
  for (const range of ranges) changingAreaLength += range.end.s - range.start.s;
  const ratio =
    changingAreaLength < config.baseChangingLength
      ? Math.pow(changingAreaLength / config.baseChangingLength, -1.5)
      : 1;
  return config.changePenalty * ratio;
}

interface EdgeBuildContext {
  edges: RoutingEdge[];
  showedEdgeIds: Set<string>;
  forbidden: ReadonlySet<string>;
  nodeIndex: ReadonlyMap<string, RoutingNode>;
  config: RoutingConfig;
}

function addEdge(
  context: EdgeBuildContext,
  from: RoutingNode,
  toIds: readonly string[],
  direction: number,
): void {
  for (const toId of toIds) {
    if (context.forbidden.has(toId)) continue;
    const edgeId = `${from.lane_id}->${toId}`;
    if (context.showedEdgeIds.has(edgeId)) continue;
    context.showedEdgeIds.add(edgeId);
    const toNode = context.nodeIndex.get(toId);
    if (!toNode) continue;
    context.edges.push({
      from_lane_id: from.lane_id,
      to_lane_id: toNode.lane_id,
      cost: edgeCost(from, direction, context.config),
      direction_type: direction,
    });
  }
}

function buildEdges(
  lanes: readonly RawLane[],
  forbidden: ReadonlySet<string>,
  nodeIndex: ReadonlyMap<string, RoutingNode>,
  config: RoutingConfig,
): RoutingEdge[] {
  const context: EdgeBuildContext = {
    edges: [],
    showedEdgeIds: new Set(),
    forbidden,
    nodeIndex,
    config,
  };
  for (const lane of lanes) {
    const laneId = idOf(lane.id);
    if (!laneId || forbidden.has(laneId)) continue;
    const from = nodeIndex.get(laneId);
    if (!from) continue;
    addEdge(context, from, idsOf(lane.successor_id), EDGE_FORWARD);
    if (laneLength(lane) < config.minLengthForLaneChange) continue;
    if (lane.left_boundary && isAllowedToCross(lane.left_boundary)) {
      addEdge(context, from, idsOf(lane.left_neighbor_forward_lane_id), EDGE_LEFT);
    }
    if (lane.right_boundary && isAllowedToCross(lane.right_boundary)) {
      addEdge(context, from, idsOf(lane.right_neighbor_forward_lane_id), EDGE_RIGHT);
    }
  }
  return context.edges;
}

export function buildRoutingGraph(
  enuMap: Record<string, unknown>,
  config: RoutingConfig = DEFAULT_ROUTING_CONFIG,
): RoutingGraph {
  const map = enuMap as RawMap;
  const lanes = Array.isArray(map.lane) ? map.lane : [];
  const roadIdByLane = buildRoadIdMap(map);
  const forbidden = collectForbiddenLanes(lanes);
  const { nodes, nodeIndex } = buildNodes(lanes, roadIdByLane, forbidden, config);
  return {
    hdmap_version: decodeHeaderString(map.header?.version),
    hdmap_district: decodeHeaderString(map.header?.district),
    node: nodes,
    edge: buildEdges(lanes, forbidden, nodeIndex, config),
  };
}

export async function encodeRoutingGraphBin(graph: RoutingGraph): Promise<Uint8Array> {
  const type = await getGraphType();
  const message = type.fromObject(graph);
  return type.encode(message).finish();
}

export async function decodeRoutingGraphBin(bytes: Uint8Array): Promise<RoutingGraph> {
  const type = await getGraphType();
  const message = type.decode(bytes);
  return type.toObject(message, {
    defaults: false,
    arrays: true,
    objects: true,
  }) as RoutingGraph;
}
