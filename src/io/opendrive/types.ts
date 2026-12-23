/** OpenDRIVE 1.x document model. Pure types — no store/UI dependencies. */

export interface OpenDriveOffset {
  x: number;
  y: number;
  z: number;
  hdg: number;
}

export interface OpenDriveHeader {
  revMajor: number;
  revMinor: number;
  name: string;
  version: string;
  date: string;
  /** Raw geoReference text (usually a proj4 string). */
  geoReference?: string;
  offset: OpenDriveOffset;
}

export type GeometryKind = 'line' | 'arc' | 'spiral' | 'poly3' | 'paramPoly3';
export type ParamPolyRange = 'normalized' | 'arcLength';

export interface PlanViewGeometry {
  s: number;
  x: number;
  y: number;
  hdg: number;
  length: number;
  kind: GeometryKind;
  /** arc */
  curvature?: number;
  radius?: number;
  /** spiral */
  curvStart?: number;
  curvEnd?: number;
  /** poly3 (cubic in u) */
  a?: number;
  b?: number;
  c?: number;
  d?: number;
  /** paramPoly3 */
  aU?: number;
  bU?: number;
  cU?: number;
  dU?: number;
  aV?: number;
  bV?: number;
  cV?: number;
  dV?: number;
  pRange?: ParamPolyRange;
}

export interface RoadElevationRecord {
  s: number;
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface RoadSuperelevationRecord {
  s: number;
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface LaneOffsetRecord {
  sOffset: number;
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface LaneWidthRecord {
  sOffset: number;
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface LaneBorderRecord {
  sOffset: number;
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface LaneLink {
  predecessor?: number;
  successor?: number;
}

export interface LaneSpeedRecord {
  sOffset: number;
  max?: number;
  unit?: string;
}

export interface LaneRoadMark {
  sOffset: number;
  type: string;
  color?: string;
  weight?: string;
  width?: number;
  laneChange?: string;
}

export interface OpenDriveLane {
  /** > 0 left of reference line, < 0 right, 0 center. */
  id: number;
  type: string;
  /** Derived: s coordinate of the owning lane section (width polynomials are section-relative). */
  sectionS?: number;
  width: LaneWidthRecord[];
  border: LaneBorderRecord[];
  link?: LaneLink;
  speed: LaneSpeedRecord[];
  roadMarks?: LaneRoadMark[];
}

export interface RoadTypeSpeed {
  max: number;
  unit?: string;
}

export interface RoadTypeRecord {
  s: number;
  type: string;
  speed?: RoadTypeSpeed;
}

export interface LaneSection {
  s: number;
  singleSide?: boolean;
  center?: OpenDriveLane;
  left: OpenDriveLane[];
  right: OpenDriveLane[];
}

export interface RoadLinkEnd {
  elementType?: string;
  elementId?: string;
  contactPoint?: string;
}

export interface RoadLink {
  predecessor?: RoadLinkEnd;
  successor?: RoadLinkEnd;
}

export interface RoadObjectRepeat {
  s?: number;
  length?: number;
  distance?: number;
  tStart?: number;
  tEnd?: number;
  widthStart?: number;
  widthEnd?: number;
  heightStart?: number;
  heightEnd?: number;
  zOffsetStart?: number;
  zOffsetEnd?: number;
  lengthStart?: number;
  lengthEnd?: number;
}

export type RoadObjectCorner =
  | { kind: 'road'; s: number; t: number; dz?: number; height?: number }
  | { kind: 'local'; u: number; v: number; z?: number; height?: number };

export interface RoadObjectOutline {
  id?: string;
  closed: boolean;
  corners: RoadObjectCorner[];
}

export interface RoadObject {
  id: string;
  type: string;
  name?: string;
  s: number;
  t: number;
  z?: number;
  zOffset?: number;
  hdg?: number;
  length?: number;
  width?: number;
  height?: number;
  radius?: number;
  subtype?: string;
  orientation?: string;
  validLength?: number;
  pitch?: number;
  roll?: number;
  dynamic?: boolean;
  repeat?: RoadObjectRepeat;
  outlines?: RoadObjectOutline[];
}

export interface SignalValidity {
  fromLane?: number;
  toLane?: number;
}

export interface RoadSignal {
  id: string;
  name?: string;
  type?: string;
  subtype?: string;
  country?: string;
  s: number;
  t: number;
  z?: number;
  zOffset?: number;
  hdg?: number;
  hOffset?: number;
  width?: number;
  height?: number;
  orientation?: string;
  dynamic?: boolean;
  value?: number;
  unit?: string;
  validLength?: number;
  pitch?: number;
  roll?: number;
  validity?: SignalValidity[];
}

export interface OpenDriveRoad {
  id: string;
  name: string;
  length: number;
  junction: string;
  rule: string;
  link?: RoadLink;
  /** Road type segments (with optional speed limits), sorted by s. */
  types?: RoadTypeRecord[];
  /** Selected lane layer when the XODR contains multiple `<lanes layer=...>` elements. */
  laneLayer?: string;
  /** Additional lane layers present in the source that were not converted. */
  droppedLaneLayers?: string[];
  planView: PlanViewGeometry[];
  elevation: RoadElevationRecord[];
  superelevation: RoadSuperelevationRecord[];
  laneOffsets: LaneOffsetRecord[];
  laneSections: LaneSection[];
  objects: RoadObject[];
  signals: RoadSignal[];
}

export interface JunctionLaneLink {
  from: number;
  to: number;
}

export interface JunctionConnection {
  id: string;
  incomingRoad: string;
  connectingRoad: string;
  contactPoint: 'start' | 'end';
  laneLinks: JunctionLaneLink[];
}

export interface Junction {
  id: string;
  name?: string;
  type?: string;
  connections: JunctionConnection[];
}

export interface OpenDriveDocument {
  header: OpenDriveHeader;
  roads: OpenDriveRoad[];
  junctions: Junction[];
}

// ─── Shared location contract (re-exported by resolver.ts) ──────────────

export interface RoadPose {
  x: number;
  y: number;
  z?: number;
  h: number;
}

export interface RoadLocation {
  roadId: string;
  s: number;
  t: number;
  heading: number;
}

export interface LaneLocation {
  roadId: string;
  laneId: number;
  s: number;
  offset: number;
  heading: number;
}
