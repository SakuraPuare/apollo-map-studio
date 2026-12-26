export type ApolloScope = 'system' | 'personal';
export type ApolloScopeFilter = 'all' | 'system' | 'mine';
export type ApolloMapFormat = 'txt' | 'bin';
export type ApolloBoundaryType =
  | 'UNKNOWN'
  | 'DOTTED_YELLOW'
  | 'DOTTED_WHITE'
  | 'SOLID_YELLOW'
  | 'SOLID_WHITE'
  | 'DOUBLE_YELLOW'
  | 'CURB'
  | string;
export type ApolloObjectKind = 'vehicle' | 'pedestrian' | 'obstacle' | string;

export interface ApolloPoint {
  x: number;
  y: number;
  z?: number;
}

export interface ApolloBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ApolloMapStats {
  lanes: number;
  roads: number;
  junctions: number;
  crosswalks: number;
  signals: number;
  stopSigns: number;
  overlaps: number;
}

export interface ApolloValidationIssue {
  code: string;
  message: string;
  element?: string;
  elementId?: string;
}

export interface ApolloValidationReport {
  valid: boolean;
  errors: ApolloValidationIssue[];
  warnings: ApolloValidationIssue[];
  stats?: ApolloMapStats;
}

export interface ApolloCurveObject {
  points?: ApolloPoint[];
  [key: string]: unknown;
}

export type ApolloCurveValue = ApolloPoint[] | ApolloCurveObject;

export interface ApolloBoundary {
  curve?: ApolloCurveValue;
  length?: number;
  virtual?: boolean;
  boundaryTypes?: ApolloBoundaryType[];
  [key: string]: unknown;
}

export interface ApolloLane {
  id: string;
  centralCurve?: ApolloCurveValue;
  leftBoundary?: ApolloBoundary;
  rightBoundary?: ApolloBoundary;
  length?: number;
  speedLimit?: number;
  type?: string;
  turn?: string;
  direction?: string;
  junctionId?: string;
  predecessorIds?: string[];
  successorIds?: string[];
  leftNeighborIds?: string[];
  rightNeighborIds?: string[];
  overlapIds?: string[];
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ApolloRoadSection {
  id?: string;
  laneIds?: string[];
  boundary?: ApolloBoundary;
  overlapIds?: string[];
  [key: string]: unknown;
}

export interface ApolloRoad {
  id: string;
  sections?: ApolloRoadSection[];
  type?: string;
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ApolloJunction {
  id: string;
  polygon?: ApolloPoint[];
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ApolloCrosswalk {
  id: string;
  polygon?: ApolloPoint[];
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ApolloStopLine {
  id?: string;
  segment?: ApolloPoint[];
  points?: ApolloPoint[];
  [key: string]: unknown;
}

export interface ApolloSignal {
  id: string;
  boundary?: ApolloBoundary;
  subsignals?: unknown[];
  stopLines?: ApolloStopLine[] | unknown[];
  type?: string;
  overlapIds?: string[];
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ApolloStopSign {
  id: string;
  stopLines?: ApolloStopLine[] | unknown[];
  type?: string;
  overlapIds?: string[];
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ApolloOverlapObject {
  id?: string;
  type?: string;
  [key: string]: unknown;
}

export interface ApolloRegionOverlap {
  id?: string;
  polygon?: ApolloPoint[];
  [key: string]: unknown;
}

export interface ApolloOverlap {
  id: string;
  objects?: ApolloOverlapObject[];
  regionOverlaps?: ApolloRegionOverlap[];
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ApolloMapDocument {
  schemaVersion: string;
  coordinateSystem?: string;
  header?: Record<string, unknown>;
  bounds: ApolloBounds;
  stats?: ApolloMapStats;
  lanes: ApolloLane[];
  roads?: ApolloRoad[];
  junctions?: ApolloJunction[];
  crosswalks?: ApolloCrosswalk[];
  signals?: ApolloSignal[];
  stopSigns?: ApolloStopSign[];
  overlaps?: ApolloOverlap[];
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ApolloMapSummary {
  id: string;
  name: string;
  description?: string;
  source?: string;
  format?: ApolloMapFormat | string;
  version: number;
  schemaVersion?: string;
  projection?: string;
  bounds?: ApolloBounds;
  stats?: ApolloMapStats;
  checksum?: string;
  scope: ApolloScope;
  ownerId?: string | number | null;
  builtin?: boolean;
  editable?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApolloMapListResponse {
  items: ApolloMapSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApolloMapDetail extends ApolloMapSummary {
  validation?: ApolloValidationReport;
}

export interface ApolloMapDocumentResponse {
  mapId: string;
  version: number;
  checksum?: string;
  document: ApolloMapDocument;
  validation?: ApolloValidationReport;
}

export interface ApolloMapSaveResponse {
  map: ApolloMapSummary;
  document?: ApolloMapDocument;
  validation?: ApolloValidationReport;
}

export interface ApolloSceneEndpoint {
  x: number;
  y: number;
  heading?: number;
  [key: string]: unknown;
}

export interface ApolloTrafficLightState {
  color: string;
  keepTime?: number;
  [key: string]: unknown;
}

export interface ApolloTrafficLight {
  id: string;
  location: ApolloPoint;
  triggerType?: string;
  triggerValue?: number;
  initialState?: ApolloTrafficLightState;
  stateGroup?: ApolloTrafficLightState[];
  [key: string]: unknown;
}

export interface ApolloSceneObject {
  id: string;
  kind: ApolloObjectKind;
  x: number;
  y: number;
  heading?: number;
  speed?: number;
  length?: number;
  width?: number;
  [key: string]: unknown;
}

export interface ApolloSceneEnvelope {
  id?: string;
  authorName?: string;
  type?: string;
  tags?: string[];
  time?: string;
  createTime?: string;
  descriptionEn?: string;
  descriptionEnTokens?: string[];
  [key: string]: unknown;
}

export interface ApolloSceneDocument {
  schemaVersion: string;
  mapId: string;
  name: string;
  description?: string;
  start?: ApolloSceneEndpoint;
  end?: ApolloSceneEndpoint;
  simulatorTime?: number;
  trafficLights?: ApolloTrafficLight[];
  objects?: ApolloSceneObject[];
  apolloEnvelope?: ApolloSceneEnvelope;
  extensions?: Record<string, unknown>;
  [key: string]: unknown;
}

export type ApolloScenarioDocument = ApolloSceneDocument;

export interface ApolloSceneSummary {
  id: string;
  name: string;
  description?: string;
  mapId: string;
  version: number;
  scope: ApolloScope;
  ownerId?: string | number | null;
  editable?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApolloSceneDetail extends ApolloSceneSummary {
  document: ApolloSceneDocument;
  apolloScenario?: Record<string, unknown>;
  classIds?: string[];
}

export interface ApolloSceneListResponse {
  items: ApolloSceneSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApolloSceneSaveResponse {
  id?: string;
  name?: string;
  description?: string;
  mapId?: string;
  version: number;
  scope?: ApolloScope;
  ownerId?: string | number | null;
  editable?: boolean;
  document?: ApolloSceneDocument;
  apolloScenario?: Record<string, unknown>;
  classIds?: string[];
}

export type ApolloSelectionKind =
  | 'lane'
  | 'road'
  | 'junction'
  | 'crosswalk'
  | 'signal'
  | 'stopSign'
  | 'start'
  | 'end'
  | 'trafficLight'
  | 'object';

export interface ApolloSelection {
  kind: ApolloSelectionKind;
  id: string;
  curve?: 'center' | 'left' | 'right';
  pointIndex?: number;
  stopLineIndex?: number;
}

export interface ApolloDeleteResponse {
  id: string;
  deleted: boolean;
}

export interface ApolloRouteRequest {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  heading?: number;
  snapRadius?: number;
}

export interface ApolloRoutePoint extends ApolloPoint {
  heading?: number;
  laneId?: string;
  s?: number;
}

export interface ApolloRouteSegment {
  laneId?: string;
  length?: number;
  points?: ApolloRoutePoint[];
  [key: string]: unknown;
}

export interface ApolloRouteResult {
  mapId: string;
  routeVersion: string;
  length: number;
  lanes: string[];
  points: ApolloRoutePoint[];
  segments: ApolloRouteSegment[];
  maneuvers: string[];
}
