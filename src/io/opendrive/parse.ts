import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type {
  OpenDriveDocument,
  OpenDriveExtraElement,
  OpenDriveHeader,
  OpenDriveRoad,
  PlanViewGeometry,
  RoadElevationRecord,
  RoadSuperelevationRecord,
} from './types';
import {
  asRecord,
  attrNumber,
  attrOptionalNumber,
  attrOptionalString,
  attrString,
  attributesOf,
  isRecord,
  textOf,
  toRecordArray,
} from './parseHelpers';
import {
  parseController,
  parseJunction,
  parseLaneOffsets,
  parseLaneSections,
  parseObjects,
  parseRoadLink,
  parseRoadTypes,
  parseSignalReferences,
  parseSignals,
} from './parseElements';

const ARRAY_TAGS: Record<string, true> = {
  road: true,
  geometry: true,
  elevation: true,
  superelevation: true,
  laneOffset: true,
  lanes: true,
  laneSection: true,
  lane: true,
  width: true,
  height: true,
  border: true,
  speed: true,
  roadMark: true,
  junction: true,
  connection: true,
  laneLink: true,
  object: true,
  signal: true,
  signalReference: true,
  controller: true,
  control: true,
  CRG: true,
  shape: true,
  validity: true,
  outline: true,
  cornerRoad: true,
  cornerLocal: true,
  repeat: true,
};

/** Collect children from `<objects><object>` / `<signals><signal>` wrappers plus legacy direct children. */
function collectWrapped(
  node: Record<string, unknown>,
  wrapperKey: string,
  childKey: string,
): unknown[] {
  const wrapped = toRecordArray(node[wrapperKey]).flatMap((wrapper) =>
    toRecordArray(wrapper[childKey]),
  );
  return [...wrapped, ...toRecordArray(node[childKey])];
}

const PARSER = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  removeNSPrefix: true,
  isArray: (name) => ARRAY_TAGS[name] === true,
});

function parseHeader(raw: unknown): OpenDriveHeader {
  const node = asRecord(raw);
  const geoReference = textOf(node.geoReference);
  const offset = asRecord(node.offset);
  const header: OpenDriveHeader = {
    revMajor: attrNumber(node, 'revMajor', 1),
    revMinor: attrNumber(node, 'revMinor', 4),
    name: attrString(node, 'name'),
    version: attrString(node, 'version'),
    date: attrString(node, 'date'),
    offset: {
      x: attrNumber(offset, 'x'),
      y: attrNumber(offset, 'y'),
      z: attrNumber(offset, 'z'),
      hdg: attrNumber(offset, 'hdg'),
    },
  };
  if (geoReference !== '') header.geoReference = geoReference;
  return header;
}

function parseGeometry(raw: unknown): PlanViewGeometry {
  const node = asRecord(raw);
  const base: PlanViewGeometry = {
    s: attrNumber(node, 's'),
    x: attrNumber(node, 'x'),
    y: attrNumber(node, 'y'),
    hdg: attrNumber(node, 'hdg'),
    length: attrNumber(node, 'length'),
    kind: 'line',
  };

  if (node.arc !== undefined) {
    const arc = asRecord(node.arc);
    base.kind = 'arc';
    const curvature = attrOptionalNumber(arc, 'curvature');
    const radius = attrOptionalNumber(arc, 'radius');
    if (curvature !== undefined) base.curvature = curvature;
    if (radius !== undefined) base.radius = radius;
    return base;
  }
  if (node.spiral !== undefined) {
    const spiral = asRecord(node.spiral);
    base.kind = 'spiral';
    const curvStart = attrOptionalNumber(spiral, 'curvStart');
    const curvEnd = attrOptionalNumber(spiral, 'curvEnd');
    base.curvStart = curvStart ?? 0;
    base.curvEnd = curvEnd ?? 0;
    return base;
  }
  if (node.poly3 !== undefined) {
    const poly = asRecord(node.poly3);
    base.kind = 'poly3';
    base.a = attrNumber(poly, 'a');
    base.b = attrNumber(poly, 'b');
    base.c = attrNumber(poly, 'c');
    base.d = attrNumber(poly, 'd');
    return base;
  }
  if (node.paramPoly3 !== undefined) {
    const poly = asRecord(node.paramPoly3);
    base.kind = 'paramPoly3';
    base.aU = attrNumber(poly, 'aU');
    base.bU = attrNumber(poly, 'bU');
    base.cU = attrNumber(poly, 'cU');
    base.dU = attrNumber(poly, 'dU');
    base.aV = attrNumber(poly, 'aV');
    base.bV = attrNumber(poly, 'bV');
    base.cV = attrNumber(poly, 'cV');
    base.dV = attrNumber(poly, 'dV');
    const pRange = attrString(poly, 'pRange').toLowerCase();
    base.pRange = pRange === 'arclength' ? 'arcLength' : 'normalized';
    return base;
  }
  return base;
}

function parseElevation(raw: unknown): RoadElevationRecord {
  const node = asRecord(raw);
  return {
    s: attrNumber(node, 's'),
    a: attrNumber(node, 'a'),
    b: attrNumber(node, 'b'),
    c: attrNumber(node, 'c'),
    d: attrNumber(node, 'd'),
  };
}

function parseSuperelevation(raw: unknown): RoadSuperelevationRecord {
  const node = asRecord(raw);
  return {
    s: attrNumber(node, 's'),
    a: attrNumber(node, 'a'),
    b: attrNumber(node, 'b'),
    c: attrNumber(node, 'c'),
    d: attrNumber(node, 'd'),
  };
}

function collectExtraElements(
  node: unknown,
  exclude: readonly string[],
  containerKind: string,
): OpenDriveExtraElement[] {
  const record = asRecord(node);
  const out: OpenDriveExtraElement[] = [];
  const containerAttributes = attributesOf(record);
  if (Object.keys(containerAttributes).length > 0) {
    out.push({ kind: containerKind, attributes: containerAttributes });
  }
  for (const [key, value] of Object.entries(record)) {
    if (key.startsWith('@_') || key === '#text') continue;
    if (exclude.includes(key)) continue;
    for (const element of toRecordArray(value)) {
      out.push({ kind: key, attributes: attributesOf(element) });
    }
  }
  return out;
}

function parseRoad(raw: unknown): OpenDriveRoad {
  const node = asRecord(raw);
  const planView = toRecordArray(asRecord(node.planView).geometry)
    .map(parseGeometry)
    .sort((a, b) => a.s - b.s);
  const elevationProfile = asRecord(node.elevationProfile);
  const lateralProfile = asRecord(node.lateralProfile);
  const superelevationProfile = asRecord(node.superelevationProfile);
  const laneLayers = toRecordArray(node.lanes);
  const primaryLayer =
    laneLayers.find((layer) => {
      const name = attrOptionalString(layer, 'layer');
      return name === undefined || name.toLowerCase() === 'permanent';
    }) ?? laneLayers[0];
  const laneOffsetRecords = [
    ...toRecordArray(node.laneOffset),
    ...(primaryLayer ? toRecordArray(primaryLayer.laneOffset) : []),
  ];
  const road: OpenDriveRoad = {
    id: attrString(node, 'id'),
    name: attrString(node, 'name'),
    length: attrNumber(node, 'length'),
    junction: attrString(node, 'junction', '-1'),
    rule: attrString(node, 'rule', 'RHT'),
    planView,
    elevation: toRecordArray(elevationProfile.elevation)
      .map(parseElevation)
      .sort((a, b) => a.s - b.s),
    superelevation: [
      ...toRecordArray(lateralProfile.superelevation),
      ...toRecordArray(superelevationProfile.superelevation),
    ]
      .map(parseSuperelevation)
      .sort((a, b) => a.s - b.s),
    laneOffsets: parseLaneOffsets(laneOffsetRecords),
    laneSections: primaryLayer ? parseLaneSections(primaryLayer) : [],
    objects: parseObjects(collectWrapped(node, 'objects', 'object')),
    signals: parseSignals(collectWrapped(node, 'signals', 'signal')),
  };

  const signalReferences = parseSignalReferences(
    collectWrapped(node, 'signals', 'signalReference'),
  );
  if (signalReferences.length > 0) road.signalReferences = signalReferences;

  const surface = collectExtraElements(node.surface, [], 'surface');
  if (surface.length > 0) road.surface = surface;

  const lateralProfileExtras = collectExtraElements(
    node.lateralProfile,
    ['superelevation'],
    'lateralProfile',
  );
  if (lateralProfileExtras.length > 0) road.lateralProfileExtras = lateralProfileExtras;

  const controllers = toRecordArray(node.controller).map(parseController);
  if (controllers.length > 0) road.controllers = controllers;

  const roadTypes = parseRoadTypes(node.type);
  if (roadTypes.length > 0) road.types = roadTypes;

  if (primaryLayer) {
    const primaryName = attrOptionalString(primaryLayer, 'layer');
    const dropped = laneLayers
      .filter((layer) => layer !== primaryLayer)
      .map((layer, index) => attrOptionalString(layer, 'layer') ?? `layer-${index + 1}`);
    if (primaryName !== undefined) road.laneLayer = primaryName;
    if (dropped.length > 0) road.droppedLaneLayers = dropped;
  }

  const link = parseRoadLink(node.link);
  if (link) road.link = link;

  if (road.length <= 0) {
    let end = 0;
    for (const geometry of planView) {
      end = Math.max(end, geometry.s + geometry.length);
    }
    road.length = end;
  }
  return road;
}

/** Parse an OpenDRIVE XML document. Throws on malformed XML or a missing root element. */
export function parseOpenDrive(xml: string): OpenDriveDocument {
  if (typeof xml !== 'string' || xml.trim() === '') {
    throw new Error('[opendrive] empty XML input');
  }
  const validation = XMLValidator.validate(xml);
  if (validation !== true) {
    const { msg, line, col } = validation.err;
    throw new Error(`[opendrive] malformed XML: ${msg} (line ${line}, col ${col})`);
  }
  const parsed: unknown = PARSER.parse(xml);
  if (!isRecord(parsed) || !('OpenDRIVE' in parsed)) {
    throw new Error('[opendrive] missing <OpenDRIVE> root element');
  }
  const root = asRecord(parsed.OpenDRIVE);
  const document: OpenDriveDocument = {
    header: parseHeader(root.header),
    roads: toRecordArray(root.road).map(parseRoad),
    junctions: toRecordArray(root.junction).map(parseJunction),
  };
  const controllers = toRecordArray(root.controller).map(parseController);
  if (controllers.length > 0) document.controllers = controllers;
  return document;
}
