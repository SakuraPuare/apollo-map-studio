/**
 * Bulk non-geometry attribute TSV parser.
 *
 * Parsing is pure and never touches the store, so a malformed paste cannot
 * partially mutate the map. Header validation checks the exact column layout
 * and applicability up front; column indices are computed once per parse and
 * every row is parsed from those indices without rebuilding a record or
 * rescanning the header.
 */
import {
  boundaryTypeOptions,
  laneDirectionOptions,
  laneTurnOptions,
  laneTypeOptions,
  roadTypeOptions,
  signalTypeOptions,
  signInfoTypeOptions,
  subsignalTypeOptions,
} from '@/utils/schemas';
import type {
  ApolloPolygon,
  BoundaryLineType,
  LaneBoundaryTypeEntry,
  ObjectOverlapInfo,
} from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import {
  LANE_COLUMNS,
  LANE_FULL_COLUMNS,
  OTHER_COLUMNS,
  OTHER_TYPE_SPECS,
  OVERLAP_COLUMNS,
  OVERLAP_FULL_COLUMNS,
  ROAD_COLUMNS,
  ROAD_EDGE_TYPES,
  ROAD_FULL_COLUMNS,
  SIGNAL_COLUMNS,
  SIGNAL_FULL_COLUMNS,
  SIMPLE_OVERLAP_OBJECT_TYPES,
  type BoundaryEdgeType,
  type MapAttributesType,
  type OtherAttributeEntityType,
  type OtherFieldSpec,
  type OtherTypeSpec,
  type SimpleOverlapObjectType,
} from './spec';
import type {
  AttributeRow,
  LaneAttributeRow,
  OtherAttributeFields,
  OtherAttributeRow,
  OverlapAttributeRow,
  ParseAttributesResult,
  RoadAttributeRow,
  RoadBoundaryEdgeTypesRow,
  RoadSectionRow,
  SignalAttributeRow,
  SignalStopLineRow,
  SignalSubsignalRow,
} from './types';

type ColumnIndex = ReadonlyMap<string, number>;

interface NonEmptyLine {
  line: number;
  cells: string[];
}

interface PresentOtherField {
  field: OtherFieldSpec;
  index: number;
}

interface OtherColumns {
  entityType: OtherAttributeEntityType;
  idIndex: number;
  fields: PresentOtherField[];
}

type LaneOverlapInfoValue = Extract<ObjectOverlapInfo, { objectType: 'lane' }>['laneOverlapInfo'];

class RowError extends Error {}

function rowError(line: number, message: string): never {
  throw new RowError(`Line ${line}: ${message}`);
}

function readCell(cells: readonly string[], columns: ColumnIndex, column: string): string {
  const index = columns.get(column);
  return index === undefined ? '' : (cells[index] ?? '');
}

function requireEnum<T extends string>(
  value: string,
  allowed: readonly T[],
  label: string,
  line: number,
): T {
  if (!(allowed as readonly string[]).includes(value)) {
    rowError(line, `invalid ${label} "${value}" (expected one of: ${allowed.join(', ')})`);
  }
  return value as T;
}

function parseFiniteNumber(value: string, label: string, line: number): number {
  if (value === '') rowError(line, `${label} must not be empty`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    rowError(line, `invalid ${label} "${value}" (expected a finite number)`);
  }
  return parsed;
}

function parseBoolean(value: string, label: string, line: number): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  rowError(line, `invalid ${label} "${value}" (expected true or false)`);
}

function parseIdList(value: string): string[] {
  if (value === '') return [];
  const out: string[] = [];
  for (const raw of value.split(',')) {
    const id = raw.trim();
    if (id !== '') out.push(id);
  }
  return out;
}

/**
 * Parse boundary-type entries: `|`-separated entries, each `s:type1+type2`
 * or `type1+type2` when `s` is omitted. An empty cell yields `[]`.
 */
function parseBoundaryTypes(value: string, label: string, line: number): LaneBoundaryTypeEntry[] {
  if (value === '') return [];
  const entries: LaneBoundaryTypeEntry[] = [];
  for (const raw of value.split('|')) {
    const entry = raw.trim();
    if (entry === '') continue;
    const colon = entry.indexOf(':');
    let s: number | undefined;
    let typesPart = entry;
    if (colon >= 0) {
      const sRaw = entry.slice(0, colon).trim();
      if (sRaw === '') rowError(line, `invalid ${label} entry "${entry}": s must not be empty`);
      s = parseFiniteNumber(sRaw, `${label} s`, line);
      typesPart = entry.slice(colon + 1).trim();
    }
    if (typesPart === '') {
      rowError(line, `invalid ${label} entry "${entry}": at least one boundary type is required`);
    }
    const types: BoundaryLineType[] = [];
    for (const rawType of typesPart.split('+')) {
      const boundaryType = rawType.trim();
      if (boundaryType === '') {
        rowError(line, `invalid ${label} entry "${entry}": empty boundary type`);
      }
      types.push(requireEnum(boundaryType, boundaryTypeOptions, `${label} type`, line));
    }
    entries.push(s !== undefined ? { s, types } : { types });
  }
  return entries;
}

/**
 * Virtual flag cell: empty clears the optional `virtual` field, `true`/`false`
 * set it explicitly.
 */
function parseOptionalVirtual(value: string, label: string, line: number): boolean | null {
  if (value === '') return null;
  if (value === 'true') return true;
  if (value === 'false') return false;
  rowError(line, `invalid ${label} "${value}" (expected true, false, or empty)`);
}

function parseLaneRow(
  cells: readonly string[],
  columns: ColumnIndex,
  line: number,
): LaneAttributeRow {
  const id = readCell(cells, columns, 'id');
  if (id === '') rowError(line, 'id must not be empty');
  const type = requireEnum(readCell(cells, columns, 'type'), laneTypeOptions, 'type', line);
  const turn = requireEnum(readCell(cells, columns, 'turn'), laneTurnOptions, 'turn', line);
  const direction = requireEnum(
    readCell(cells, columns, 'direction'),
    laneDirectionOptions,
    'direction',
    line,
  );
  const speedRaw = readCell(cells, columns, 'speedLimit');
  let speedLimit: number | undefined;
  if (speedRaw !== '') {
    speedLimit = parseFiniteNumber(speedRaw, 'speedLimit', line);
    if (speedLimit < 0) rowError(line, 'speedLimit must be >= 0');
  }
  const junctionRaw = readCell(cells, columns, 'junctionId');
  const hasLeftTypes = columns.has('leftBoundaryTypes');
  const hasRightTypes = columns.has('rightBoundaryTypes');
  const hasLeftVirtual = columns.has('leftVirtual');
  const hasRightVirtual = columns.has('rightVirtual');
  return {
    kind: 'lane',
    line,
    id,
    type,
    turn,
    direction,
    ...(speedLimit !== undefined ? { speedLimit } : {}),
    junctionId: junctionRaw === '' ? null : junctionRaw,
    predecessorIds: parseIdList(readCell(cells, columns, 'predecessorIds')),
    successorIds: parseIdList(readCell(cells, columns, 'successorIds')),
    leftNeighborForwardIds: parseIdList(readCell(cells, columns, 'leftNeighborForwardIds')),
    rightNeighborForwardIds: parseIdList(readCell(cells, columns, 'rightNeighborForwardIds')),
    leftNeighborReverseIds: parseIdList(readCell(cells, columns, 'leftNeighborReverseIds')),
    rightNeighborReverseIds: parseIdList(readCell(cells, columns, 'rightNeighborReverseIds')),
    selfReverseLaneIds: parseIdList(readCell(cells, columns, 'selfReverseLaneIds')),
    overlapIds: parseIdList(readCell(cells, columns, 'overlapIds')),
    ...(hasLeftTypes
      ? {
          leftBoundaryTypes: parseBoundaryTypes(
            readCell(cells, columns, 'leftBoundaryTypes'),
            'leftBoundaryTypes',
            line,
          ),
        }
      : {}),
    ...(hasRightTypes
      ? {
          rightBoundaryTypes: parseBoundaryTypes(
            readCell(cells, columns, 'rightBoundaryTypes'),
            'rightBoundaryTypes',
            line,
          ),
        }
      : {}),
    ...(hasLeftVirtual
      ? {
          leftVirtual: parseOptionalVirtual(
            readCell(cells, columns, 'leftVirtual'),
            'leftVirtual',
            line,
          ),
        }
      : {}),
    ...(hasRightVirtual
      ? {
          rightVirtual: parseOptionalVirtual(
            readCell(cells, columns, 'rightVirtual'),
            'rightVirtual',
            line,
          ),
        }
      : {}),
  };
}

function parseRoadSections(value: string, line: number): RoadSectionRow[] {
  if (value === '') rowError(line, 'sections must not be empty');
  const sections: RoadSectionRow[] = [];
  const seen = new Set<string>();
  for (const raw of value.split(';')) {
    const part = raw.trim();
    if (part === '') continue;
    const colon = part.indexOf(':');
    if (colon < 0) {
      rowError(line, `invalid section "${part}" (expected sectionId:lane1,lane2)`);
    }
    const sectionId = part.slice(0, colon).trim();
    if (sectionId === '') {
      rowError(line, `invalid section "${part}": section id must not be empty`);
    }
    if (seen.has(sectionId)) rowError(line, `duplicate section id "${sectionId}"`);
    seen.add(sectionId);
    sections.push({ id: sectionId, laneIds: parseIdList(part.slice(colon + 1)) });
  }
  if (sections.length === 0) rowError(line, 'sections must not be empty');
  return sections;
}

function parseBoundaryEdgeTypeList(value: string, line: number, entry: string): BoundaryEdgeType[] {
  if (value === '') return [];
  const types: BoundaryEdgeType[] = [];
  for (const raw of value.split(',')) {
    const type = raw.trim();
    if (type === '') {
      rowError(line, `invalid boundaryEdgeTypes entry "${entry}": empty boundary edge type`);
    }
    types.push(requireEnum(type, ROAD_EDGE_TYPES, 'boundaryEdgeTypes type', line));
  }
  return types;
}

/**
 * Parse `sectionId:outer:type,type|hole0:type,type;sectionId2:...`. An empty
 * cell yields `[]`; an empty type list (e.g. `outer:`) leaves that polygon's
 * derived edge types untouched.
 */
function parseRoadBoundaryEdgeTypes(value: string, line: number): RoadBoundaryEdgeTypesRow[] {
  if (value === '') return [];
  const specs: RoadBoundaryEdgeTypesRow[] = [];
  const seenSections = new Set<string>();
  for (const rawSpec of value.split(';')) {
    const specText = rawSpec.trim();
    if (specText === '') continue;
    const colon = specText.indexOf(':');
    if (colon < 0) {
      rowError(
        line,
        `invalid boundaryEdgeTypes entry "${specText}" (expected sectionId:outer:type,type|hole0:type,type)`,
      );
    }
    const sectionId = specText.slice(0, colon).trim();
    if (sectionId === '') {
      rowError(line, `invalid boundaryEdgeTypes entry "${specText}": section id must not be empty`);
    }
    if (seenSections.has(sectionId)) {
      rowError(line, `duplicate boundaryEdgeTypes section "${sectionId}"`);
    }
    seenSections.add(sectionId);
    const spec: RoadBoundaryEdgeTypesRow = { sectionId, holes: {} };
    const seenTargets = new Set<string>();
    for (const rawEntry of specText.slice(colon + 1).split('|')) {
      const entryText = rawEntry.trim();
      if (entryText === '') continue;
      const entryColon = entryText.indexOf(':');
      if (entryColon < 0) {
        rowError(
          line,
          `invalid boundaryEdgeTypes target "${entryText}" (expected outer:types or holeN:types)`,
        );
      }
      const target = entryText.slice(0, entryColon).trim();
      const types = parseBoundaryEdgeTypeList(
        entryText.slice(entryColon + 1).trim(),
        line,
        entryText,
      );
      if (target === 'outer') {
        if (seenTargets.has('outer')) {
          rowError(line, `duplicate outer target in section "${sectionId}"`);
        }
        seenTargets.add('outer');
        spec.outer = types;
        continue;
      }
      const match = /^hole(\d+)$/.exec(target);
      if (!match) {
        rowError(line, `invalid boundaryEdgeTypes target "${target}" (expected outer or holeN)`);
      }
      const holeIndex = Number(match[1]);
      if (seenTargets.has(`hole${holeIndex}`)) {
        rowError(line, `duplicate hole${holeIndex} target in section "${sectionId}"`);
      }
      seenTargets.add(`hole${holeIndex}`);
      spec.holes[holeIndex] = types;
    }
    specs.push(spec);
  }
  return specs;
}

function parseRoadRow(
  cells: readonly string[],
  columns: ColumnIndex,
  line: number,
): RoadAttributeRow {
  const id = readCell(cells, columns, 'id');
  if (id === '') rowError(line, 'id must not be empty');
  const typeRaw = readCell(cells, columns, 'type');
  const type = typeRaw === '' ? undefined : requireEnum(typeRaw, roadTypeOptions, 'type', line);
  const junctionRaw = readCell(cells, columns, 'junctionId');
  return {
    kind: 'road',
    line,
    id,
    ...(type !== undefined ? { type } : {}),
    junctionId: junctionRaw === '' ? null : junctionRaw,
    sections: parseRoadSections(readCell(cells, columns, 'sections'), line),
    ...(columns.has('boundaryEdgeTypes')
      ? {
          boundaryEdgeTypes: parseRoadBoundaryEdgeTypes(
            readCell(cells, columns, 'boundaryEdgeTypes'),
            line,
          ),
        }
      : {}),
  };
}

function isSimpleOverlapObjectType(value: string): value is SimpleOverlapObjectType {
  return (SIMPLE_OVERLAP_OBJECT_TYPES as readonly string[]).includes(value);
}

function parseOverlapObject(token: string, line: number): ObjectOverlapInfo {
  const parts = token.split(':').map((part) => part.trim());
  const objectType = parts[0] ?? '';
  if (objectType === '') rowError(line, 'overlap object is missing a type');
  const objectId = parts[1] ?? '';
  if (objectId === '') rowError(line, `overlap object "${token}" is missing an id`);
  if (objectType === 'lane') {
    if (parts.length > 6) {
      rowError(
        line,
        `lane overlap "${token}" has too many fields (expected lane:id:startS:endS:isMerge:regionId)`,
      );
    }
    const info: LaneOverlapInfoValue = {};
    const startS = parts[2] ?? '';
    const endS = parts[3] ?? '';
    const isMerge = parts[4] ?? '';
    const regionId = parts[5] ?? '';
    if (startS !== '') info.startS = parseFiniteNumber(startS, 'startS', line);
    if (endS !== '') info.endS = parseFiniteNumber(endS, 'endS', line);
    if (isMerge !== '') info.isMerge = parseBoolean(isMerge, 'isMerge', line);
    if (regionId !== '') info.regionOverlapId = regionId;
    return { objectType: 'lane', objectId, laneOverlapInfo: info };
  }
  if (objectType === 'crosswalk') {
    if (parts.length > 3) rowError(line, `crosswalk overlap "${token}" has too many fields`);
    const regionId = parts[2] ?? '';
    return regionId === ''
      ? { objectType: 'crosswalk', objectId }
      : { objectType: 'crosswalk', objectId, regionOverlapId: regionId };
  }
  if (isSimpleOverlapObjectType(objectType)) {
    if (parts.length > 2) rowError(line, `overlap object "${token}" has too many fields`);
    return { objectType, objectId };
  }
  // Unknown object types fall through to the `unknown` pass-through variant.
  if (parts.length > 2) rowError(line, `overlap object "${token}" has too many fields`);
  return { objectType: 'unknown', objectId };
}

function parseRegionPoint(token: string, line: number, entry: string): GeoPoint {
  const parts = token.split(':').map((part) => part.trim());
  if (parts.length < 2 || parts.length > 3) {
    rowError(line, `invalid regionPolygons point "${token}" in "${entry}" (expected x:y or x:y:z)`);
  }
  const x = parseFiniteNumber(parts[0] ?? '', 'regionPolygons x', line);
  const y = parseFiniteNumber(parts[1] ?? '', 'regionPolygons y', line);
  if (parts.length === 2) return { x, y };
  const zRaw = parts[2] ?? '';
  if (zRaw === '') {
    rowError(line, `invalid regionPolygons point "${token}" in "${entry}": z must not be empty`);
  }
  return { x, y, z: parseFiniteNumber(zRaw, 'regionPolygons z', line) };
}

/**
 * Parse region polygons: `;` separates regions (aligned with `regionIds`
 * order), `^` separates polygons, `+` separates points, and each point is
 * `x:y` or `x:y:z`. Points are stored as provided (no polygon closure is
 * invented).
 */
function parseRegionPolygons(
  value: string,
  regionIds: readonly string[],
  line: number,
): ApolloPolygon[][] {
  const regionTexts = value.split(';');
  if (regionTexts.length !== regionIds.length) {
    rowError(
      line,
      `regionPolygons has ${regionTexts.length} region(s) but regionIds has ${regionIds.length}.`,
    );
  }
  return regionTexts.map((rawRegion, regionIndex) => {
    const regionText = rawRegion.trim();
    if (regionText === '') return [];
    return regionText.split('^').map((rawPolygon) => {
      const polygonText = rawPolygon.trim();
      if (polygonText === '') {
        rowError(
          line,
          `invalid regionPolygons entry for region "${regionIds[regionIndex]}": empty polygon.`,
        );
      }
      const points: GeoPoint[] = [];
      for (const rawPoint of polygonText.split('+')) {
        const pointText = rawPoint.trim();
        if (pointText === '') {
          rowError(line, `invalid regionPolygons polygon "${polygonText}": empty point.`);
        }
        points.push(parseRegionPoint(pointText, line, polygonText));
      }
      return { points };
    });
  });
}

function parseOverlapRow(
  cells: readonly string[],
  columns: ColumnIndex,
  line: number,
): OverlapAttributeRow {
  const id = readCell(cells, columns, 'id');
  if (id === '') rowError(line, 'id must not be empty');
  const objectsRaw = readCell(cells, columns, 'objects');
  if (objectsRaw === '') rowError(line, 'objects must not be empty');
  const objects: ObjectOverlapInfo[] = [];
  for (const raw of objectsRaw.split('|')) {
    const token = raw.trim();
    if (token === '') continue;
    objects.push(parseOverlapObject(token, line));
  }
  if (objects.length === 0) rowError(line, 'objects must not be empty');
  const regionIds = parseIdList(readCell(cells, columns, 'regionIds'));
  const seenRegions = new Set<string>();
  for (const regionId of regionIds) {
    if (seenRegions.has(regionId)) rowError(line, `duplicate region id "${regionId}"`);
    seenRegions.add(regionId);
  }
  const regionPolygonsRaw = readCell(cells, columns, 'regionPolygons');
  const regionPolygons =
    columns.has('regionPolygons') && regionPolygonsRaw !== ''
      ? parseRegionPolygons(regionPolygonsRaw, regionIds, line)
      : undefined;
  return {
    kind: 'overlap',
    line,
    id,
    objects,
    regionIds,
    ...(regionPolygons !== undefined ? { regionPolygons } : {}),
  };
}

function parseStopLinesCell(raw: string, line: number): SignalStopLineRow[] | undefined {
  if (raw === '') return undefined;
  const curves: SignalStopLineRow[] = [];
  for (const rawCurve of raw.split('^')) {
    const entry = rawCurve.trim();
    if (entry === '') rowError(line, 'invalid stopLines: empty curve');
    const points: GeoPoint[] = [];
    for (const rawPoint of entry.split('+')) {
      const token = rawPoint.trim();
      const parts = token.split(':').map((part) => part.trim());
      if (parts.length !== 2 && parts.length !== 3) {
        rowError(line, `invalid stopLine point "${token}" (expected x:y[:z])`);
      }
      const x = parseFiniteNumber(parts[0] ?? '', 'stopLine x', line);
      const y = parseFiniteNumber(parts[1] ?? '', 'stopLine y', line);
      const zRaw = parts[2] ?? '';
      points.push(
        parts.length === 3 && zRaw !== ''
          ? { x, y, z: parseFiniteNumber(zRaw, 'stopLine z', line) }
          : { x, y },
      );
    }
    if (points.length < 2) rowError(line, 'stopLines curve needs at least 2 points');
    curves.push({ points });
  }
  if (curves.length === 0) rowError(line, 'stopLines needs at least one curve');
  return curves;
}

function parseSignalRow(
  cells: readonly string[],
  columns: ColumnIndex,
  line: number,
): SignalAttributeRow {
  const id = readCell(cells, columns, 'id');
  if (id === '') rowError(line, 'id must not be empty');
  const type = requireEnum(readCell(cells, columns, 'type'), signalTypeOptions, 'type', line);
  const signInfo = parseIdList(readCell(cells, columns, 'signInfo')).map((raw) =>
    requireEnum(raw, signInfoTypeOptions, 'signInfo', line),
  );
  const subsignals: SignalSubsignalRow[] = [];
  const seen = new Set<string>();
  for (const raw of readCell(cells, columns, 'subsignals').split(',')) {
    const entry = raw.trim();
    if (entry === '') continue;
    const parts = entry.split(':').map((part) => part.trim());
    if (parts.length < 2 || parts.length > 5 || parts.length === 3) {
      rowError(line, `invalid subsignal "${entry}" (expected id:type[:x:y[:z]])`);
    }
    const subId = parts[0] ?? '';
    if (subId === '') rowError(line, `invalid subsignal "${entry}": id must not be empty`);
    if (seen.has(subId)) rowError(line, `duplicate subsignal id "${subId}"`);
    seen.add(subId);
    const subType = requireEnum(parts[1] ?? '', subsignalTypeOptions, 'subsignal type', line);
    let location: GeoPoint | undefined;
    if (parts.length >= 4) {
      const x = parseFiniteNumber(parts[2] ?? '', 'subsignal x', line);
      const y = parseFiniteNumber(parts[3] ?? '', 'subsignal y', line);
      const zRaw = parts[4] ?? '';
      location = zRaw === '' ? { x, y } : { x, y, z: parseFiniteNumber(zRaw, 'subsignal z', line) };
    }
    subsignals.push({
      id: subId,
      type: subType,
      ...(location !== undefined ? { location } : {}),
    });
  }
  const stopLines = columns.has('stopLines')
    ? parseStopLinesCell(readCell(cells, columns, 'stopLines'), line)
    : undefined;
  return {
    kind: 'signal',
    line,
    id,
    type,
    signInfo,
    subsignals,
    ...(columns.has('overlapIds')
      ? { overlapIds: parseIdList(readCell(cells, columns, 'overlapIds')) }
      : {}),
    ...(stopLines !== undefined ? { stopLines } : {}),
  };
}

function buildOtherColumns(
  entityType: OtherAttributeEntityType,
  columns: ColumnIndex,
): OtherColumns {
  const idIndex = columns.get('id');
  if (idIndex === undefined) throw new Error('validated header must include id');
  const spec: OtherTypeSpec = OTHER_TYPE_SPECS[entityType];
  const fields: PresentOtherField[] = [];
  for (const field of spec.fields) {
    const index = columns.get(field.column);
    if (index === undefined) continue;
    fields.push({ field, index });
  }
  return { entityType, idIndex, fields };
}

function parseOtherRow(
  cells: readonly string[],
  layout: OtherColumns,
  line: number,
): OtherAttributeRow {
  const id = cells[layout.idIndex] ?? '';
  if (id === '') rowError(line, 'id must not be empty');
  const fields: OtherAttributeFields = {};
  for (const { field, index } of layout.fields) {
    const raw = cells[index] ?? '';
    switch (field.column) {
      case 'type':
        if (raw === '') {
          if (field.required) rowError(line, `type is required for ${layout.entityType}`);
          fields.type = null;
        } else {
          fields.type = requireEnum(raw, field.enumValues, 'type', line);
        }
        break;
      case 'heading':
        if (raw === '') rowError(line, 'heading is required for parkingSpace');
        fields.heading = parseFiniteNumber(raw, 'heading', line);
        break;
      case 'junctionId':
        fields.junctionId = raw === '' ? null : raw;
        break;
      case 'name':
        fields.name = raw === '' ? null : raw === '""' ? '' : raw;
        break;
      case 'overlapIds':
        fields.overlapIds = parseIdList(raw);
        break;
    }
  }
  return { kind: 'other', line, entityType: layout.entityType, id, fields };
}

function splitNonEmptyLines(text: string): NonEmptyLine[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const out: NonEmptyLine[] = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? '';
    if (raw.trim() === '') continue;
    out.push({ line: i + 1, cells: raw.split('\t').map((cell) => cell.trim()) });
  }
  return out;
}

function validateOverlapHeader(header: NonEmptyLine): string | null {
  const cells = header.cells;
  const isPrefix =
    cells.length >= OVERLAP_COLUMNS.length &&
    cells.length <= OVERLAP_FULL_COLUMNS.length &&
    cells.every((column, index) => column === OVERLAP_FULL_COLUMNS[index]);
  if (isPrefix) return null;
  return `Line ${header.line}: invalid header for overlap; expected "${OVERLAP_COLUMNS.join('\t')}" optionally followed by "regionPolygons", got "${cells.join('\t')}".`;
}

function validateRoadHeader(header: NonEmptyLine): string | null {
  const cells = header.cells;
  const isPrefix =
    cells.length >= ROAD_COLUMNS.length &&
    cells.length <= ROAD_FULL_COLUMNS.length &&
    cells.every((column, index) => column === ROAD_FULL_COLUMNS[index]);
  if (isPrefix) return null;
  return `Line ${header.line}: invalid header for road; expected "${ROAD_COLUMNS.join('\t')}" optionally followed by "boundaryEdgeTypes", got "${cells.join('\t')}".`;
}

function validateLaneHeader(header: NonEmptyLine): string | null {
  const cells = header.cells;
  const isPrefix =
    cells.length >= LANE_COLUMNS.length &&
    cells.length <= LANE_FULL_COLUMNS.length &&
    cells.every((column, index) => column === LANE_FULL_COLUMNS[index]);
  if (isPrefix) return null;
  return `Line ${header.line}: invalid header for lane; expected the ${LANE_COLUMNS.length} core columns "${LANE_COLUMNS.join('\t')}" optionally followed by "${LANE_FULL_COLUMNS.slice(LANE_COLUMNS.length).join('\t')}", got "${cells.join('\t')}".`;
}

function validateSignalHeader(header: NonEmptyLine): string | null {
  const cells = header.cells;
  const coreMatches =
    cells.length >= SIGNAL_COLUMNS.length &&
    cells.length <= SIGNAL_FULL_COLUMNS.length &&
    SIGNAL_COLUMNS.every((column, index) => cells[index] === column);
  const tail = cells.slice(SIGNAL_COLUMNS.length).join('\t');
  const tailValid =
    tail === '' ||
    tail === 'overlapIds' ||
    tail === 'stopLines' ||
    tail === 'overlapIds\tstopLines';
  if (coreMatches && tailValid) return null;
  return `Line ${header.line}: invalid header for signal; expected "${SIGNAL_COLUMNS.join('\t')}" optionally followed by "overlapIds" and/or "stopLines", got "${cells.join('\t')}".`;
}

function validateOtherHeader(type: OtherAttributeEntityType, header: NonEmptyLine): string | null {
  const cells = header.cells;
  const allowed = ['id', ...OTHER_TYPE_SPECS[type].fields.map((field) => field.column)];
  if (!cells.includes('id')) {
    return `Line ${header.line}: header must include "id" (allowed columns: ${allowed.join(', ')}).`;
  }
  const seen = new Set<string>();
  for (const column of cells) {
    if (seen.has(column)) {
      return `Line ${header.line}: header contains duplicate columns.`;
    }
    seen.add(column);
    if (column === 'id') continue;
    if (allowed.includes(column)) continue;
    if ((OTHER_COLUMNS as readonly string[]).includes(column)) {
      return `Line ${header.line}: column "${column}" is not applicable to ${type} (allowed columns: ${allowed.join(', ')}).`;
    }
    return `Line ${header.line}: unknown column "${column}" for ${type} (allowed: ${allowed.join(', ')}).`;
  }
  return null;
}

function validateHeader(type: MapAttributesType, header: NonEmptyLine): string | null {
  if (type === 'lane') return validateLaneHeader(header);
  if (type === 'road') return validateRoadHeader(header);
  if (type === 'overlap') return validateOverlapHeader(header);
  if (type === 'signal') return validateSignalHeader(header);
  return validateOtherHeader(type, header);
}

function parseDataRow(
  type: MapAttributesType,
  columns: ColumnIndex,
  otherColumns: OtherColumns | null,
  cells: readonly string[],
  line: number,
): AttributeRow {
  switch (type) {
    case 'lane':
      return parseLaneRow(cells, columns, line);
    case 'road':
      return parseRoadRow(cells, columns, line);
    case 'overlap':
      return parseOverlapRow(cells, columns, line);
    case 'signal':
      return parseSignalRow(cells, columns, line);
    default:
      return parseOtherRow(cells, otherColumns!, line);
  }
}

/**
 * Parse a bulk-attributes TSV paste for the selected entity type. Returns a
 * clear, line-numbered error on any header/row problem.
 */
export function parseAttributesTsv(type: MapAttributesType, text: string): ParseAttributesResult {
  const lines = splitNonEmptyLines(text);
  const headerLine = lines[0];
  if (!headerLine) return { ok: false, error: 'TSV is empty: a header row is required.' };
  const headerError = validateHeader(type, headerLine);
  if (headerError) return { ok: false, error: headerError };
  const header = headerLine.cells;
  const columns: ColumnIndex = new Map(header.map((column, index) => [column, index]));
  const otherColumns =
    type === 'lane' || type === 'road' || type === 'overlap' || type === 'signal'
      ? null
      : buildOtherColumns(type, columns);
  const dataLines = lines.slice(1);
  if (dataLines.length === 0) return { ok: false, error: 'TSV has no data rows.' };

  const rows: AttributeRow[] = [];
  const seenIds = new Map<string, number>();
  try {
    for (const dataLine of dataLines) {
      if (dataLine.cells.length !== header.length) {
        return {
          ok: false,
          error: `Line ${dataLine.line}: expected ${header.length} columns, got ${dataLine.cells.length}.`,
        };
      }
      const row = parseDataRow(type, columns, otherColumns, dataLine.cells, dataLine.line);
      const firstLine = seenIds.get(row.id);
      if (firstLine !== undefined) {
        return {
          ok: false,
          error: `Line ${dataLine.line}: duplicate id "${row.id}" (first seen on line ${firstLine}).`,
        };
      }
      seenIds.set(row.id, dataLine.line);
      rows.push(row);
    }
  } catch (cause) {
    if (cause instanceof RowError) return { ok: false, error: cause.message };
    throw cause;
  }
  return { ok: true, rows };
}
