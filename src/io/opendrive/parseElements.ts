import type {
  Junction,
  JunctionConnection,
  JunctionLaneLink,
  LaneBorderRecord,
  LaneHeightRecord,
  LaneLink,
  LaneOffsetRecord,
  LaneRoadMark,
  LaneSection,
  LaneSpeedRecord,
  LaneWidthRecord,
  OpenDriveControl,
  OpenDriveController,
  OpenDriveLane,
  RoadLink,
  RoadLinkEnd,
  RoadObject,
  RoadObjectCorner,
  RoadObjectOutline,
  RoadObjectRepeat,
  RoadSignal,
  RoadSignalReference,
  RoadTypeRecord,
  RoadTypeSpeed,
  SignalValidity,
} from './types';
import {
  asRecord,
  attrBoolean,
  attrNumber,
  attrOptionalNumber,
  attrOptionalString,
  attrString,
  isRecord,
  toRecordArray,
} from './parseHelpers';

function parseOffsetCubic(node: unknown): LaneWidthRecord & LaneBorderRecord {
  return {
    sOffset: attrNumber(node, 'sOffset'),
    a: attrNumber(node, 'a'),
    b: attrNumber(node, 'b'),
    c: attrNumber(node, 'c'),
    d: attrNumber(node, 'd'),
  };
}

/** `<laneOffset>` uses `s` (absolute road coordinate) in the spec; legacy files use `sOffset`. */
function parseLaneOffsetRecord(node: unknown): LaneOffsetRecord {
  return {
    sOffset: attrOptionalNumber(node, 's') ?? attrNumber(node, 'sOffset'),
    a: attrNumber(node, 'a'),
    b: attrNumber(node, 'b'),
    c: attrNumber(node, 'c'),
    d: attrNumber(node, 'd'),
  };
}

function parseLaneRef(link: Record<string, unknown>, key: 'predecessor' | 'successor') {
  const direct = attrOptionalNumber(link, key);
  if (direct !== undefined) return direct;
  const child = link[key];
  return isRecord(child) ? attrOptionalNumber(child, 'id') : undefined;
}

function parseLaneLink(raw: unknown): LaneLink | undefined {
  const link = asRecord(raw);
  const predecessor = parseLaneRef(link, 'predecessor');
  const successor = parseLaneRef(link, 'successor');
  if (predecessor === undefined && successor === undefined) return undefined;
  const result: LaneLink = {};
  if (predecessor !== undefined) result.predecessor = predecessor;
  if (successor !== undefined) result.successor = successor;
  return result;
}

function parseLaneHeights(raw: unknown): LaneHeightRecord[] {
  return toRecordArray(raw)
    .map((node) => ({
      sOffset: attrNumber(node, 'sOffset'),
      inner: attrNumber(node, 'inner'),
      outer: attrNumber(node, 'outer'),
    }))
    .sort((a, b) => a.sOffset - b.sOffset);
}

function parseLaneSpeed(raw: unknown): LaneSpeedRecord[] {
  return toRecordArray(raw)
    .map((node) => {
      const rec: LaneSpeedRecord = { sOffset: attrNumber(node, 'sOffset') };
      const max = attrOptionalNumber(node, 'max');
      const unit = attrOptionalString(node, 'unit');
      if (max !== undefined) rec.max = max;
      if (unit !== undefined) rec.unit = unit;
      return rec;
    })
    .sort((a, b) => a.sOffset - b.sOffset);
}

function parseRoadMarks(raw: unknown): LaneRoadMark[] {
  return toRecordArray(raw)
    .map((node) => {
      const mark: LaneRoadMark = {
        sOffset: attrNumber(node, 'sOffset'),
        type: attrString(node, 'type'),
      };
      const color = attrOptionalString(node, 'color');
      const weight = attrOptionalString(node, 'weight');
      const width = attrOptionalNumber(node, 'width');
      const laneChange = attrOptionalString(node, 'laneChange');
      if (color !== undefined) mark.color = color;
      if (weight !== undefined) mark.weight = weight;
      if (width !== undefined) mark.width = width;
      if (laneChange !== undefined) mark.laneChange = laneChange;
      return mark;
    })
    .sort((a, b) => a.sOffset - b.sOffset);
}

export function parseLane(raw: unknown, sectionS: number): OpenDriveLane {
  const node = asRecord(raw);
  const lane: OpenDriveLane = {
    id: attrNumber(node, 'id'),
    type: attrString(node, 'type', 'driving'),
    sectionS,
    width: toRecordArray(node.width)
      .map(parseOffsetCubic)
      .sort((a, b) => a.sOffset - b.sOffset),
    border: toRecordArray(node.border)
      .map(parseOffsetCubic)
      .sort((a, b) => a.sOffset - b.sOffset),
    speed: parseLaneSpeed(node.speed),
  };
  const link = parseLaneLink(node.link);
  if (link) lane.link = link;
  const roadMarks = parseRoadMarks(node.roadMark);
  if (roadMarks.length > 0) lane.roadMarks = roadMarks;
  const heights = parseLaneHeights(node.height);
  if (heights.length > 0) lane.height = heights;
  return lane;
}

function parseLaneList(raw: unknown, sectionS: number): OpenDriveLane[] {
  return toRecordArray(raw).map((lane) => parseLane(lane, sectionS));
}

function parseLaneSection(raw: unknown): LaneSection {
  const node = asRecord(raw);
  const s = attrNumber(node, 's');
  const centerRecords = parseLaneList(asRecord(node.center).lane, s);
  const section: LaneSection = {
    s,
    left: parseLaneList(asRecord(node.left).lane, s).sort((a, b) => a.id - b.id),
    right: parseLaneList(asRecord(node.right).lane, s).sort((a, b) => b.id - a.id),
  };
  const singleSide = attrBoolean(node, 'singleSide');
  if (singleSide !== undefined) section.singleSide = singleSide;
  section.center = centerRecords[0] ?? {
    id: 0,
    type: 'none',
    sectionS: s,
    width: [],
    border: [],
    speed: [],
  };
  return section;
}

export function parseLaneSections(raw: unknown): LaneSection[] {
  return toRecordArray(asRecord(raw).laneSection)
    .map(parseLaneSection)
    .sort((a, b) => a.s - b.s);
}

export function parseLaneOffsets(raw: unknown): LaneOffsetRecord[] {
  return toRecordArray(raw)
    .map(parseLaneOffsetRecord)
    .sort((a, b) => a.sOffset - b.sOffset);
}

function parseRoadTypeSpeed(raw: unknown): RoadTypeSpeed | undefined {
  const node = toRecordArray(raw)[0];
  if (!node) return undefined;
  const max = attrOptionalNumber(node, 'max');
  if (max === undefined) return undefined;
  const speed: RoadTypeSpeed = { max };
  const unit = attrOptionalString(node, 'unit');
  if (unit !== undefined) speed.unit = unit;
  return speed;
}

export function parseRoadTypes(raw: unknown): RoadTypeRecord[] {
  return toRecordArray(raw)
    .map((node) => {
      const record: RoadTypeRecord = {
        s: attrNumber(node, 's'),
        type: attrString(node, 'type'),
      };
      const speed = parseRoadTypeSpeed(node.speed);
      if (speed) record.speed = speed;
      return record;
    })
    .sort((a, b) => a.s - b.s);
}

function parseLinkEnd(raw: unknown): RoadLinkEnd | undefined {
  if (!isRecord(raw)) return undefined;
  const end: RoadLinkEnd = {};
  const elementType = attrOptionalString(raw, 'elementType');
  const elementId = attrOptionalString(raw, 'elementId');
  const contactPoint = attrOptionalString(raw, 'contactPoint');
  if (elementType !== undefined) end.elementType = elementType;
  if (elementId !== undefined) end.elementId = elementId;
  if (contactPoint !== undefined) end.contactPoint = contactPoint;
  return end;
}

export function parseRoadLink(raw: unknown): RoadLink | undefined {
  const node = asRecord(raw);
  const predecessor = parseLinkEnd(node.predecessor);
  const successor = parseLinkEnd(node.successor);
  if (!predecessor && !successor) return undefined;
  const link: RoadLink = {};
  if (predecessor) link.predecessor = predecessor;
  if (successor) link.successor = successor;
  return link;
}

const REPEAT_NUMBER_KEYS = [
  's',
  'length',
  'distance',
  'tStart',
  'tEnd',
  'widthStart',
  'widthEnd',
  'heightStart',
  'heightEnd',
  'zOffsetStart',
  'zOffsetEnd',
  'lengthStart',
  'lengthEnd',
] as const satisfies readonly (keyof RoadObjectRepeat)[];

function parseObjectRepeat(raw: unknown): RoadObjectRepeat | undefined {
  const node = toRecordArray(raw)[0];
  if (!node) return undefined;
  const repeat: RoadObjectRepeat = {};
  for (const key of REPEAT_NUMBER_KEYS) {
    const value = attrOptionalNumber(node, key);
    if (value !== undefined) repeat[key] = value;
  }
  return Object.keys(repeat).length > 0 ? repeat : undefined;
}

function parseOutlineCorner(node: unknown, kind: 'road' | 'local'): RoadObjectCorner | null {
  const record = asRecord(node);
  if (kind === 'road') {
    const corner: RoadObjectCorner = {
      kind: 'road',
      s: attrNumber(record, 's'),
      t: attrNumber(record, 't'),
    };
    const dz = attrOptionalNumber(record, 'dz');
    const height = attrOptionalNumber(record, 'height');
    if (dz !== undefined) corner.dz = dz;
    if (height !== undefined) corner.height = height;
    return corner;
  }
  const corner: RoadObjectCorner = {
    kind: 'local',
    u: attrNumber(record, 'u'),
    v: attrNumber(record, 'v'),
  };
  const z = attrOptionalNumber(record, 'z');
  const height = attrOptionalNumber(record, 'height');
  if (z !== undefined) corner.z = z;
  if (height !== undefined) corner.height = height;
  return corner;
}

function parseObjectOutlines(raw: unknown): RoadObjectOutline[] {
  const container = toRecordArray(raw)[0];
  if (!container) return [];
  return toRecordArray(container.outline).map((node) => {
    const outline: RoadObjectOutline = {
      closed: attrBoolean(node, 'closed') ?? true,
      corners: [
        ...toRecordArray(node.cornerRoad).map((corner) => parseOutlineCorner(corner, 'road')),
        ...toRecordArray(node.cornerLocal).map((corner) => parseOutlineCorner(corner, 'local')),
      ].filter((corner): corner is RoadObjectCorner => corner !== null),
    };
    const id = attrOptionalString(node, 'id');
    if (id !== undefined) outline.id = id;
    return outline;
  });
}

const OBJECT_NUMBER_KEYS = [
  'z',
  'zOffset',
  'hdg',
  'length',
  'width',
  'height',
  'radius',
  'validLength',
  'pitch',
  'roll',
] as const satisfies readonly (keyof RoadObject)[];
const OBJECT_STRING_KEYS = [
  'name',
  'subtype',
  'orientation',
] as const satisfies readonly (keyof RoadObject)[];

export function parseObjects(raw: unknown): RoadObject[] {
  return toRecordArray(raw).map((node) => {
    const object: RoadObject = {
      id: attrString(node, 'id'),
      type: attrString(node, 'type'),
      s: attrNumber(node, 's'),
      t: attrNumber(node, 't'),
    };
    for (const key of OBJECT_NUMBER_KEYS) {
      const value = attrOptionalNumber(node, key);
      if (value !== undefined) object[key] = value;
    }
    for (const key of OBJECT_STRING_KEYS) {
      const value = attrOptionalString(node, key);
      if (value !== undefined) object[key] = value;
    }
    const dynamic = attrBoolean(node, 'dynamic');
    const repeat = parseObjectRepeat(node.repeat);
    const outlines = parseObjectOutlines(node.outlines);
    if (dynamic !== undefined) object.dynamic = dynamic;
    if (repeat) object.repeat = repeat;
    if (outlines.length > 0) object.outlines = outlines;
    return object;
  });
}

function parseSignalValidity(raw: unknown): SignalValidity[] {
  return toRecordArray(raw).map((node) => {
    const validity: SignalValidity = {};
    const fromLane = attrOptionalNumber(node, 'fromLane');
    const toLane = attrOptionalNumber(node, 'toLane');
    if (fromLane !== undefined) validity.fromLane = fromLane;
    if (toLane !== undefined) validity.toLane = toLane;
    return validity;
  });
}

const SIGNAL_NUMBER_KEYS = [
  'z',
  'zOffset',
  'hdg',
  'hOffset',
  'width',
  'height',
  'value',
  'validLength',
  'pitch',
  'roll',
] as const satisfies readonly (keyof RoadSignal)[];
const SIGNAL_STRING_KEYS = [
  'name',
  'type',
  'subtype',
  'country',
  'orientation',
  'unit',
] as const satisfies readonly (keyof RoadSignal)[];

const SIGNAL_REFERENCE_NUMBER_KEYS = [
  'z',
  'zOffset',
  'hdg',
  'hOffset',
  'width',
  'height',
  'pitch',
  'roll',
  'validLength',
] as const satisfies readonly (keyof RoadSignalReference)[];

export function parseSignalReferences(raw: unknown): RoadSignalReference[] {
  return toRecordArray(raw).map((node) => {
    const reference: RoadSignalReference = {
      id: attrString(node, 'id'),
      s: attrNumber(node, 's'),
      t: attrNumber(node, 't'),
    };
    for (const key of SIGNAL_REFERENCE_NUMBER_KEYS) {
      const value = attrOptionalNumber(node, key);
      if (value !== undefined) reference[key] = value;
    }
    const orientation = attrOptionalString(node, 'orientation');
    if (orientation !== undefined) reference.orientation = orientation;
    return reference;
  });
}

export function parseSignals(raw: unknown): RoadSignal[] {
  return toRecordArray(raw).map((node) => {
    const signal: RoadSignal = {
      id: attrString(node, 'id'),
      s: attrNumber(node, 's'),
      t: attrNumber(node, 't'),
    };
    for (const key of SIGNAL_NUMBER_KEYS) {
      const value = attrOptionalNumber(node, key);
      if (value !== undefined) signal[key] = value;
    }
    for (const key of SIGNAL_STRING_KEYS) {
      const value = attrOptionalString(node, key);
      if (value !== undefined) signal[key] = value;
    }
    const dynamic = attrBoolean(node, 'dynamic');
    const validity = parseSignalValidity(node.validity);
    if (dynamic !== undefined) signal.dynamic = dynamic;
    if (validity.length > 0) signal.validity = validity;
    return signal;
  });
}

function parseControl(raw: unknown): OpenDriveControl | null {
  const node = asRecord(raw);
  const signalId = attrOptionalString(node, 'signalId');
  if (signalId === undefined) return null;
  const control: OpenDriveControl = { signalId };
  const type = attrOptionalString(node, 'type');
  if (type !== undefined) control.type = type;
  return control;
}

export function parseController(raw: unknown): OpenDriveController {
  const node = asRecord(raw);
  const controller: OpenDriveController = {
    id: attrString(node, 'id'),
    controls: toRecordArray(node.control)
      .map(parseControl)
      .filter((control): control is OpenDriveControl => control !== null),
  };
  const name = attrOptionalString(node, 'name');
  const type = attrOptionalString(node, 'type');
  if (name !== undefined) controller.name = name;
  if (type !== undefined) controller.type = type;
  return controller;
}

function parseJunctionConnection(raw: unknown): JunctionConnection {
  const node = asRecord(raw);
  const contactPoint = attrString(node, 'contactPoint', 'start') === 'end' ? 'end' : 'start';
  const laneLinks: JunctionLaneLink[] = toRecordArray(node.laneLink).map((link) => ({
    from: attrNumber(link, 'from'),
    to: attrNumber(link, 'to'),
  }));
  return {
    id: attrString(node, 'id'),
    incomingRoad: attrString(node, 'incomingRoad'),
    // Legacy/direct junctions name the linked road `linkedRoad` instead of `connectingRoad`.
    connectingRoad: attrString(node, 'connectingRoad') || attrString(node, 'linkedRoad'),
    contactPoint,
    laneLinks,
  };
}

export function parseJunction(raw: unknown): Junction {
  const node = asRecord(raw);
  const junction: Junction = {
    id: attrString(node, 'id'),
    connections: toRecordArray(node.connection).map(parseJunctionConnection),
  };
  const name = attrOptionalString(node, 'name');
  const type = attrOptionalString(node, 'type');
  if (name !== undefined) junction.name = name;
  if (type !== undefined) junction.type = type;
  const controllers = toRecordArray(node.controller).map(parseController);
  if (controllers.length > 0) junction.controllers = controllers;
  return junction;
}
