import type {
  Junction,
  JunctionConnection,
  JunctionLaneLink,
  LaneBorderRecord,
  LaneLink,
  LaneOffsetRecord,
  LaneSection,
  LaneSpeedRecord,
  LaneWidthRecord,
  OpenDriveLane,
  RoadLink,
  RoadLinkEnd,
  RoadObject,
  RoadSignal,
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
  return lane;
}

function parseLaneList(raw: unknown, sectionS: number): OpenDriveLane[] {
  return toRecordArray(raw).map((lane) => parseLane(lane, sectionS));
}

function parseLaneSection(raw: unknown): LaneSection {
  const node = asRecord(raw);
  const s = attrNumber(node, 's');
  const lanes = asRecord(node.lanes);
  const centerRecords = parseLaneList(asRecord(lanes.center).lane, s);
  const section: LaneSection = {
    s,
    left: parseLaneList(asRecord(lanes.left).lane, s).sort((a, b) => a.id - b.id),
    right: parseLaneList(asRecord(lanes.right).lane, s).sort((a, b) => b.id - a.id),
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
    .map(parseOffsetCubic)
    .sort((a, b) => a.sOffset - b.sOffset);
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

export function parseObjects(raw: unknown): RoadObject[] {
  return toRecordArray(raw).map((node) => {
    const object: RoadObject = {
      id: attrString(node, 'id'),
      type: attrString(node, 'type'),
      s: attrNumber(node, 's'),
      t: attrNumber(node, 't'),
    };
    const name = attrOptionalString(node, 'name');
    const z = attrOptionalNumber(node, 'z');
    const hdg = attrOptionalNumber(node, 'hdg');
    const length = attrOptionalNumber(node, 'length');
    const width = attrOptionalNumber(node, 'width');
    const height = attrOptionalNumber(node, 'height');
    const orientation = attrOptionalString(node, 'orientation');
    if (name !== undefined) object.name = name;
    if (z !== undefined) object.z = z;
    if (hdg !== undefined) object.hdg = hdg;
    if (length !== undefined) object.length = length;
    if (width !== undefined) object.width = width;
    if (height !== undefined) object.height = height;
    if (orientation !== undefined) object.orientation = orientation;
    return object;
  });
}

export function parseSignals(raw: unknown): RoadSignal[] {
  return toRecordArray(raw).map((node) => {
    const signal: RoadSignal = {
      id: attrString(node, 'id'),
      s: attrNumber(node, 's'),
      t: attrNumber(node, 't'),
    };
    const name = attrOptionalString(node, 'name');
    const type = attrOptionalString(node, 'type');
    const subtype = attrOptionalString(node, 'subtype');
    const z = attrOptionalNumber(node, 'z');
    const hdg = attrOptionalNumber(node, 'hdg');
    const width = attrOptionalNumber(node, 'width');
    const height = attrOptionalNumber(node, 'height');
    const orientation = attrOptionalString(node, 'orientation');
    const dynamic = attrBoolean(node, 'dynamic');
    const value = attrOptionalNumber(node, 'value');
    const unit = attrOptionalString(node, 'unit');
    if (name !== undefined) signal.name = name;
    if (type !== undefined) signal.type = type;
    if (subtype !== undefined) signal.subtype = subtype;
    if (z !== undefined) signal.z = z;
    if (hdg !== undefined) signal.hdg = hdg;
    if (width !== undefined) signal.width = width;
    if (height !== undefined) signal.height = height;
    if (orientation !== undefined) signal.orientation = orientation;
    if (dynamic !== undefined) signal.dynamic = dynamic;
    if (value !== undefined) signal.value = value;
    if (unit !== undefined) signal.unit = unit;
    return signal;
  });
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
    connectingRoad: attrString(node, 'connectingRoad'),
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
  return junction;
}
