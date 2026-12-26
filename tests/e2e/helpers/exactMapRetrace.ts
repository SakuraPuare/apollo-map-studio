import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  chooseProjection,
  drawGeometryFast,
  fitRecipe,
  installBlankDrawInit,
  openBlankWorkspace,
  prepareRecordingView,
  summarizeFastDrawable,
  type FastDrawResult,
  type FastDrawableSummary,
  type LineElement,
  type LngLatTuple,
  type MapDrawRecipe,
  type PolygonElement,
  type RecipeLane,
  type RecipeLine,
  type RecipePolygon,
} from './blankMapDraw';
import { readMockState } from './mocks';

/**
 * Exact-map retrace pipeline (pure UI authoring from a blank workspace):
 *   1. draw every entity through real map clicks (lanes/polygons/lines), with
 *      dummy fallbacks for degenerate lanes and rejected commits;
 *   2. apply target non-geometry through Toolbox → Entity attributes (bulk TSV);
 *   3. set the target header/projection/bounds through the metadata form and
 *      uncheck editor metadata;
 *   4. export Apollo text through File → Export Apollo Map (.txt).
 *
 * Artifacts:
 *   .tmp/retrace-targets/<map>/draw.json        drawing recipe (target builder)
 *   .tmp/retrace-targets/<map>/attributes.json  non-geometry attribute sheet
 *   .tmp/retrace-targets/<map>/base_map.txt     verification target
 *   .tmp/retrace-exports/maps/<map>.txt         exported Apollo text
 *   .tmp/retrace-exports/screenshots/<map>.png
 *   .tmp/retrace-reports/exact-maps/<map>.json
 */

export const EXACT_MAP_NAMES = [
  'demo',
  'Straight_Road_V1.0',
  'ParkingLot_V1.0',
  'Curve_Road_V1.0',
  'Junction_V1.0',
  'borregas_ave',
  'xh_2025_gs_contest',
  'apollo_virtual_map',
  'xh_2024_contest',
  'xh_2025_contest',
  'Xh_2026_contest',
  'san_mateo',
  'sunnyvale_loop',
  'sunnyvale_big_loop',
  'sunnyvale_with_two_offices',
  'sunnyvale',
] as const;

export const TARGET_ROOT = path.resolve(process.cwd(), '.tmp/retrace-targets');
export const EXACT_EXPORT_MAP_DIR = path.resolve(process.cwd(), '.tmp/retrace-exports/maps');
export const EXACT_SCREENSHOT_DIR = path.resolve(process.cwd(), '.tmp/retrace-exports/screenshots');
export const EXACT_REPORT_DIR = path.resolve(process.cwd(), '.tmp/retrace-reports/exact-maps');

export interface ExactTargetPaths {
  dir: string;
  drawPath: string;
  attributesPath: string;
  baseMapPath: string;
  targetFilename: string;
  exportPath: string;
  screenshotPath: string;
  reportPath: string;
}

export function exactTargetPaths(mapName: string): ExactTargetPaths {
  const dir = path.join(TARGET_ROOT, mapName);
  const baseMapPath = path.join(dir, 'base_map.txt');
  return {
    dir,
    drawPath: path.join(dir, 'draw.json'),
    attributesPath: path.join(dir, 'attributes.json'),
    baseMapPath,
    targetFilename: path.basename(baseMapPath),
    exportPath: path.join(EXACT_EXPORT_MAP_DIR, `${mapName}.txt`),
    screenshotPath: path.join(EXACT_SCREENSHOT_DIR, `${mapName}.png`),
    reportPath: path.join(EXACT_REPORT_DIR, `${mapName}.json`),
  };
}

export interface ExactTargetAvailability {
  available: boolean;
  missing: string[];
  message: string;
}

export function checkExactTarget(mapName: string): ExactTargetAvailability {
  const paths = exactTargetPaths(mapName);
  const missing: string[] = [];
  if (!fs.existsSync(paths.drawPath)) missing.push(paths.drawPath);
  if (!fs.existsSync(paths.baseMapPath)) missing.push(paths.baseMapPath);
  if (!fs.existsSync(paths.attributesPath)) missing.push(paths.attributesPath);
  return {
    available: missing.length === 0,
    missing,
    message:
      missing.length === 0
        ? ''
        : `Missing exact-map target file(s) for "${mapName}": ${missing.join(', ')}`,
  };
}

/**
 * Canonical 16 map names first, then any extra target dirs / manifest entries.
 * Used by EXACT_RETRACE_ALL=1 and recording defaults so added targets are picked up.
 */
export function discoverExactTargetMaps(): string[] {
  const names: string[] = [...EXACT_MAP_NAMES];
  const seen = new Set(names);
  const add = (value: unknown): void => {
    if (typeof value !== 'string') return;
    const name = value.trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    names.push(name);
  };

  const manifestPath = path.join(TARGET_ROOT, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (typeof entry === 'string') add(entry);
          else if (entry && typeof entry === 'object') {
            const record = entry as Record<string, unknown>;
            add(record.name ?? record.map);
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>;
        const list = Array.isArray(record.maps)
          ? record.maps
          : Array.isArray(record.entries)
            ? record.entries
            : null;
        if (list) {
          for (const entry of list) {
            if (typeof entry === 'string') add(entry);
            else if (entry && typeof entry === 'object') {
              const item = entry as Record<string, unknown>;
              add(item.name ?? item.map);
            }
          }
        }
      }
    } catch {
      // Ignore malformed optional manifest; directory scan still discovers targets.
    }
  }

  if (fs.existsSync(TARGET_ROOT)) {
    for (const dirent of fs.readdirSync(TARGET_ROOT, { withFileTypes: true })) {
      if (!dirent.isDirectory()) continue;
      if (fs.existsSync(path.join(TARGET_ROOT, dirent.name, 'draw.json'))) {
        add(dirent.name);
      }
    }
  }
  return names;
}

// ─── target attributes.json model ──────────────────────────────────────────

export interface ExactTargetAttributesHeader {
  version?: string;
  date?: string;
  district?: string;
  generation?: string;
  rev_major?: string;
  rev_minor?: string;
  vendor?: string;
  projection?: { proj?: string };
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
}

export interface ExactTargetBoundaryTypeEntry {
  s?: number;
  types: string[];
}

export interface ExactTargetAttributesLane {
  id: string;
  type: string;
  turn: string;
  direction: string;
  speedLimit?: number;
  junctionId: string | null;
  predecessorIds: string[];
  successorIds: string[];
  leftNeighborForwardIds: string[];
  rightNeighborForwardIds: string[];
  leftNeighborReverseIds: string[];
  rightNeighborReverseIds: string[];
  selfReverseLaneIds: string[];
  overlapIds: string[];
  leftBoundaryTypes: ExactTargetBoundaryTypeEntry[];
  rightBoundaryTypes: ExactTargetBoundaryTypeEntry[];
  leftVirtual?: boolean;
  rightVirtual?: boolean;
}

export interface ExactTargetAttributesRoadBoundaryEdgeTypes {
  outer: string[];
  holes: string[][];
}

export interface ExactTargetAttributesRoad {
  id: string;
  type?: string;
  junctionId: string | null;
  sections: Array<{
    id: string;
    laneIds: string[];
    boundaryEdgeTypes?: ExactTargetAttributesRoadBoundaryEdgeTypes;
  }>;
}

export interface ExactTargetAttributesOverlapObject {
  objectType: string;
  objectId: string;
  laneOverlapInfo?: {
    startS?: number;
    endS?: number;
    isMerge?: boolean;
    regionOverlapId?: string;
  };
  regionOverlapId?: string;
}

export interface ExactTargetAttributesPoint {
  x: number;
  y: number;
  z?: number;
}

export interface ExactTargetAttributesRegionOverlap {
  id: string;
  polygons: Array<{ points: ExactTargetAttributesPoint[] }>;
}

export interface ExactTargetAttributesOverlap {
  id: string;
  objects: ExactTargetAttributesOverlapObject[];
  regionOverlapIds: string[];
  regionOverlaps?: ExactTargetAttributesRegionOverlap[];
}

export interface ExactTargetAttributesSignalSubsignal {
  id: string;
  type: string;
  location?: { x: number; y: number; z?: number };
}

export interface ExactTargetAttributesSignalStopLine {
  points: ExactTargetAttributesPoint[];
}

export interface ExactTargetAttributesSignal {
  id: string;
  type: string;
  signInfo: Array<{ type: string }>;
  subsignals: ExactTargetAttributesSignalSubsignal[];
  stopLines?: ExactTargetAttributesSignalStopLine[];
  overlapIds: string[];
}

export interface ExactTargetAttributesOther {
  entityType: string;
  id: string;
  type?: string;
  heading?: number;
  junctionId?: string | null;
  name?: string;
  overlapIds: string[];
}

export interface ExactTargetAttributes {
  header: ExactTargetAttributesHeader;
  lanes: ExactTargetAttributesLane[];
  roads: ExactTargetAttributesRoad[];
  overlaps: ExactTargetAttributesOverlap[];
  signals: ExactTargetAttributesSignal[];
  other: ExactTargetAttributesOther[];
}

export interface ExactTarget {
  mapName: string;
  paths: ExactTargetPaths;
  recipe: MapDrawRecipe;
  raw: Record<string, unknown>;
  counts: Record<string, number>;
  roadCount: number;
  drawable: FastDrawableSummary;
  attributesPath: string;
  attributes: ExactTargetAttributes;
}

const HEADER_TEXT_FIELDS = [
  'version',
  'date',
  'district',
  'generation',
  'rev_major',
  'rev_minor',
  'vendor',
] as const;
const BOUNDS_FIELDS = ['left', 'top', 'right', 'bottom'] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

function readOptionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' ? value : undefined;
}

function readNullableString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === 'string' ? value : null;
}

function readNumber(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function readOptionalBoolean(record: Record<string, unknown>, key: string): boolean | undefined {
  if (!Object.hasOwn(record, key)) return undefined;
  const value = record[key];
  return typeof value === 'boolean' ? value : undefined;
}

function readOptionalNullableString(
  record: Record<string, unknown>,
  key: string,
): string | null | undefined {
  if (!Object.hasOwn(record, key)) return undefined;
  const value = record[key];
  if (typeof value === 'string') return value;
  if (value === null) return null;
  return undefined;
}

function readStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') out.push(item);
  }
  return out;
}

function parseBoundaryTypes(value: unknown): ExactTargetBoundaryTypeEntry[] {
  if (!Array.isArray(value)) return [];
  const out: ExactTargetBoundaryTypeEntry[] = [];
  for (const rawEntry of value) {
    const entry = asRecord(rawEntry);
    const types = readStringList(entry.types);
    if (types.length === 0) continue;
    const s = readNumber(entry, 's');
    out.push(s !== undefined ? { s, types } : { types });
  }
  return out;
}

function parseAttributes(
  rawValue: unknown,
  mapName: string,
  attributesPath: string,
): ExactTargetAttributes {
  const fail = (message: string): never => {
    throw new Error(`Invalid attributes.json for "${mapName}" (${attributesPath}): ${message}`);
  };
  const raw = asRecord(rawValue);

  const rawHeader = asRecord(raw.header);
  const header: ExactTargetAttributesHeader = {};
  for (const field of HEADER_TEXT_FIELDS) {
    const value = readOptionalString(rawHeader, field);
    if (value !== undefined) header[field] = value;
  }
  if (Object.hasOwn(rawHeader, 'projection')) {
    const projection = asRecord(rawHeader.projection);
    const proj = readOptionalString(projection, 'proj');
    header.projection = proj !== undefined ? { proj } : {};
  }
  for (const field of BOUNDS_FIELDS) {
    const value = readNumber(rawHeader, field);
    if (value !== undefined) header[field] = value;
  }

  const rawLanes: unknown[] = Array.isArray(raw.lanes) ? raw.lanes : fail('lanes must be an array');
  const lanes: ExactTargetAttributesLane[] = [];
  for (let index = 0; index < rawLanes.length; index += 1) {
    const entry = asRecord(rawLanes[index]);
    const id = readString(entry, 'id');
    if (!id) fail(`lanes[${index}].id must be a non-empty string`);
    const speedLimit = readNumber(entry, 'speedLimit');
    const leftVirtual = readOptionalBoolean(entry, 'leftVirtual');
    const rightVirtual = readOptionalBoolean(entry, 'rightVirtual');
    lanes.push({
      id,
      type: readString(entry, 'type'),
      turn: readString(entry, 'turn'),
      direction: readString(entry, 'direction'),
      ...(speedLimit !== undefined ? { speedLimit } : {}),
      junctionId: readNullableString(entry, 'junctionId'),
      predecessorIds: readStringList(entry.predecessorIds),
      successorIds: readStringList(entry.successorIds),
      leftNeighborForwardIds: readStringList(entry.leftNeighborForwardIds),
      rightNeighborForwardIds: readStringList(entry.rightNeighborForwardIds),
      leftNeighborReverseIds: readStringList(entry.leftNeighborReverseIds),
      rightNeighborReverseIds: readStringList(entry.rightNeighborReverseIds),
      selfReverseLaneIds: readStringList(entry.selfReverseLaneIds),
      overlapIds: readStringList(entry.overlapIds),
      leftBoundaryTypes: parseBoundaryTypes(entry.leftBoundaryTypes),
      rightBoundaryTypes: parseBoundaryTypes(entry.rightBoundaryTypes),
      ...(leftVirtual !== undefined ? { leftVirtual } : {}),
      ...(rightVirtual !== undefined ? { rightVirtual } : {}),
    });
  }

  const rawRoads: unknown[] = Array.isArray(raw.roads) ? raw.roads : fail('roads must be an array');
  const roads: ExactTargetAttributesRoad[] = [];
  for (let index = 0; index < rawRoads.length; index += 1) {
    const entry = asRecord(rawRoads[index]);
    const id = readString(entry, 'id');
    if (!id) fail(`roads[${index}].id must be a non-empty string`);
    const type = readOptionalString(entry, 'type');
    const rawSections = Array.isArray(entry.sections) ? entry.sections : [];
    const sections = rawSections.map((rawSection) => {
      const section = asRecord(rawSection);
      const rawEdgeTypes = section.boundaryEdgeTypes;
      let boundaryEdgeTypes: ExactTargetAttributesRoadBoundaryEdgeTypes | undefined;
      if (rawEdgeTypes !== undefined) {
        const edgeTypes = asRecord(rawEdgeTypes);
        const rawHoles = Array.isArray(edgeTypes.holes) ? edgeTypes.holes : [];
        boundaryEdgeTypes = {
          outer: readStringList(edgeTypes.outer),
          holes: rawHoles.map((hole) => readStringList(hole)),
        };
      }
      return {
        id: readString(section, 'id'),
        laneIds: readStringList(section.laneIds),
        ...(boundaryEdgeTypes !== undefined ? { boundaryEdgeTypes } : {}),
      };
    });
    roads.push({
      id,
      ...(type !== undefined ? { type } : {}),
      junctionId: readNullableString(entry, 'junctionId'),
      sections,
    });
  }

  const rawOverlaps: unknown[] = Array.isArray(raw.overlaps)
    ? raw.overlaps
    : fail('overlaps must be an array');
  const overlaps: ExactTargetAttributesOverlap[] = [];
  for (let index = 0; index < rawOverlaps.length; index += 1) {
    const entry = asRecord(rawOverlaps[index]);
    const id = readString(entry, 'id');
    if (!id) fail(`overlaps[${index}].id must be a non-empty string`);
    const rawObjects = Array.isArray(entry.objects) ? entry.objects : [];
    const objects = rawObjects.map((rawObject) => {
      const object = asRecord(rawObject);
      const objectType = readString(object, 'objectType');
      const objectId = readString(object, 'objectId');
      const parsed: ExactTargetAttributesOverlapObject = { objectType, objectId };
      if (objectType === 'lane' && Object.hasOwn(object, 'laneOverlapInfo')) {
        const infoRecord = asRecord(object.laneOverlapInfo);
        const info: NonNullable<ExactTargetAttributesOverlapObject['laneOverlapInfo']> = {};
        const startS = readNumber(infoRecord, 'startS');
        const endS = readNumber(infoRecord, 'endS');
        const isMerge = readOptionalBoolean(infoRecord, 'isMerge');
        const regionOverlapId = readOptionalString(infoRecord, 'regionOverlapId');
        if (startS !== undefined) info.startS = startS;
        if (endS !== undefined) info.endS = endS;
        if (isMerge !== undefined) info.isMerge = isMerge;
        if (regionOverlapId !== undefined) info.regionOverlapId = regionOverlapId;
        parsed.laneOverlapInfo = info;
      } else {
        const regionOverlapId = readOptionalString(object, 'regionOverlapId');
        if (regionOverlapId !== undefined) parsed.regionOverlapId = regionOverlapId;
      }
      return parsed;
    });
    const rawRegionOverlaps = Array.isArray(entry.regionOverlaps) ? entry.regionOverlaps : [];
    let regionOverlaps: ExactTargetAttributesRegionOverlap[] | undefined;
    if (rawRegionOverlaps.length > 0) {
      regionOverlaps = rawRegionOverlaps.map((rawRegion) => {
        const region = asRecord(rawRegion);
        const rawPolygons = Array.isArray(region.polygons) ? region.polygons : [];
        const polygons = rawPolygons
          .map((rawPolygon) => {
            const polygon = asRecord(rawPolygon);
            const rawPoints = Array.isArray(polygon.points) ? polygon.points : [];
            const points: ExactTargetAttributesPoint[] = [];
            for (const rawPoint of rawPoints) {
              const point = asRecord(rawPoint);
              const x = readNumber(point, 'x');
              const y = readNumber(point, 'y');
              const z = readNumber(point, 'z');
              if (x !== undefined && y !== undefined) {
                points.push(z !== undefined ? { x, y, z } : { x, y });
              }
            }
            return { points };
          })
          .filter((polygon) => polygon.points.length > 0);
        return { id: readString(region, 'id'), polygons };
      });
    }
    overlaps.push({
      id,
      objects,
      regionOverlapIds: readStringList(entry.regionOverlapIds),
      ...(regionOverlaps !== undefined ? { regionOverlaps } : {}),
    });
  }

  const rawSignals: unknown[] = Array.isArray(raw.signals)
    ? raw.signals
    : fail('signals must be an array');
  const signals: ExactTargetAttributesSignal[] = [];
  for (let index = 0; index < rawSignals.length; index += 1) {
    const entry = asRecord(rawSignals[index]);
    const id = readString(entry, 'id');
    if (!id) fail(`signals[${index}].id must be a non-empty string`);
    const rawSignInfo = Array.isArray(entry.signInfo) ? entry.signInfo : [];
    const signInfo = rawSignInfo.map((rawInfo) => ({
      type: readString(asRecord(rawInfo), 'type'),
    }));
    const rawSubsignals = Array.isArray(entry.subsignals) ? entry.subsignals : [];
    const subsignals = rawSubsignals.map((rawSub) => {
      const sub = asRecord(rawSub);
      const rawLocation = sub.location;
      let location: { x: number; y: number; z?: number } | undefined;
      if (rawLocation !== undefined) {
        const point = asRecord(rawLocation);
        const x = readNumber(point, 'x');
        const y = readNumber(point, 'y');
        const z = readNumber(point, 'z');
        if (x !== undefined && y !== undefined) {
          location = z !== undefined ? { x, y, z } : { x, y };
        }
      }
      return {
        id: readString(sub, 'id'),
        type: readString(sub, 'type'),
        ...(location !== undefined ? { location } : {}),
      };
    });
    const rawStopLines = Array.isArray(entry.stopLines) ? entry.stopLines : [];
    const stopLines = rawStopLines
      .map((rawStopLine) => {
        const rawCurve = asRecord(rawStopLine);
        const rawPoints = Array.isArray(rawCurve.points) ? rawCurve.points : [];
        const points: ExactTargetAttributesPoint[] = [];
        for (const rawPoint of rawPoints) {
          const point = asRecord(rawPoint);
          const x = readNumber(point, 'x');
          const y = readNumber(point, 'y');
          if (x !== undefined && y !== undefined) points.push({ x, y });
        }
        return { points };
      })
      .filter((stopLine) => stopLine.points.length >= 2);
    signals.push({
      id,
      type: readString(entry, 'type'),
      signInfo,
      subsignals,
      ...(stopLines.length > 0 ? { stopLines } : {}),
      overlapIds: readStringList(entry.overlapIds),
    });
  }

  const rawOther: unknown[] = Array.isArray(raw.other) ? raw.other : fail('other must be an array');
  const other: ExactTargetAttributesOther[] = [];
  for (let index = 0; index < rawOther.length; index += 1) {
    const entry = asRecord(rawOther[index]);
    const entityType = readString(entry, 'entityType');
    const id = readString(entry, 'id');
    if (!entityType || !id) fail(`other[${index}] must have entityType and id strings`);
    const type = readOptionalString(entry, 'type');
    const heading = readNumber(entry, 'heading');
    const junctionId = readOptionalNullableString(entry, 'junctionId');
    const name = readOptionalString(entry, 'name');
    other.push({
      entityType,
      id,
      ...(type !== undefined ? { type } : {}),
      ...(heading !== undefined ? { heading } : {}),
      ...(junctionId !== undefined ? { junctionId } : {}),
      ...(name !== undefined ? { name } : {}),
      overlapIds: readStringList(entry.overlapIds),
    });
  }

  return { header, lanes, roads, overlaps, signals, other };
}

// ─── draw recipe parsing ────────────────────────────────────────────────────

function parsePoint(value: unknown): LngLatTuple | null {
  if (Array.isArray(value) && value.length >= 2) {
    const lon = Number(value[0]);
    const lat = Number(value[1]);
    if (Number.isFinite(lon) && Number.isFinite(lat)) return [lon, lat];
    return null;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const lon = Number(record.lon ?? record.x);
    const lat = Number(record.lat ?? record.y);
    if (Number.isFinite(lon) && Number.isFinite(lat)) return [lon, lat];
  }
  return null;
}

function parsePoints(value: unknown): LngLatTuple[] {
  if (!Array.isArray(value)) return [];
  const points: LngLatTuple[] = [];
  for (const entry of value) {
    const point = parsePoint(entry);
    if (point) points.push(point);
  }
  return points;
}

function parseBounds(value: unknown): [[number, number], [number, number]] | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const first = parsePoint(value[0]);
  const second = parsePoint(value[1]);
  if (!first || !second) return null;
  return [first, second];
}

function parseCounts(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const counts: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    const numeric = Number(entry);
    if (Number.isFinite(numeric)) counts[key] = numeric;
  }
  return Object.keys(counts).length > 0 ? counts : null;
}

function deriveBounds(
  recipe: Pick<MapDrawRecipe, 'lanes' | 'polygons' | 'lines'>,
): [[number, number], [number, number]] {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  const visit = (points: readonly LngLatTuple[]): void => {
    for (const [lon, lat] of points) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  };
  for (const lane of recipe.lanes) visit(lane.points);
  for (const polygon of recipe.polygons) visit(polygon.points);
  for (const line of recipe.lines) visit(line.points);
  if (!Number.isFinite(minLon))
    return [
      [0, 0],
      [0.0001, 0.0001],
    ];
  const padLon = Math.max((maxLon - minLon) * 0.15, 0.00002);
  const padLat = Math.max((maxLat - minLat) * 0.15, 0.00002);
  return [
    [minLon - padLon, minLat - padLat],
    [maxLon + padLon, maxLat + padLat],
  ];
}

function deriveCounts(
  recipe: Pick<MapDrawRecipe, 'lanes' | 'polygons' | 'lines'>,
): Record<string, number> {
  const counts: Record<string, number> = {};
  const add = (key: string): void => {
    counts[key] = (counts[key] ?? 0) + 1;
  };
  for (const lane of recipe.lanes) {
    if (!lane.degenerate) add('lane');
  }
  for (const polygon of recipe.polygons) add(polygon.element);
  for (const line of recipe.lines) add(line.element);
  return counts;
}

export function loadExactTarget(mapName: string): ExactTarget {
  const availability = checkExactTarget(mapName);
  if (!availability.available) throw new Error(availability.message);
  return loadExactTargetFromDir(mapName, exactTargetPaths(mapName).dir);
}

/**
 * Load a draw.json/attributes.json target pair from an explicit directory
 * (used by sharded retraces whose shard dirs live outside `.tmp/retrace-targets`).
 */
export function loadExactTargetFromDir(mapName: string, dir: string): ExactTarget {
  const baseMapPath = path.join(dir, 'base_map.txt');
  const paths: ExactTargetPaths = {
    dir,
    drawPath: path.join(dir, 'draw.json'),
    attributesPath: path.join(dir, 'attributes.json'),
    baseMapPath,
    targetFilename: path.basename(baseMapPath),
    exportPath: path.join(EXACT_EXPORT_MAP_DIR, `${mapName}.txt`),
    screenshotPath: path.join(EXACT_SCREENSHOT_DIR, `${mapName}.png`),
    reportPath: path.join(EXACT_REPORT_DIR, `${mapName}.json`),
  };
  const raw = asRecord(JSON.parse(fs.readFileSync(paths.drawPath, 'utf8')));

  const lanes: RecipeLane[] = (Array.isArray(raw.lanes) ? raw.lanes : []).map((entry) => {
    const lane = asRecord(entry);
    const width = typeof lane.widthMeters === 'number' ? lane.widthMeters : 3.5;
    return {
      points: parsePoints(lane.points),
      widthMeters: width,
      sourceWidthMeters:
        typeof lane.sourceWidthMeters === 'number' ? lane.sourceWidthMeters : width,
      direction: typeof lane.direction === 'string' ? lane.direction : 'oneWay',
      laneType: typeof lane.laneType === 'string' ? lane.laneType : 'CITY_DRIVING',
      turn: typeof lane.turn === 'string' ? lane.turn : 'NO_TURN',
      speedLimit: typeof lane.speedLimit === 'number' ? lane.speedLimit : undefined,
      roadIndex: typeof lane.roadIndex === 'number' ? lane.roadIndex : null,
      degenerate: Boolean(lane.degenerate),
    };
  });

  const polygons: RecipePolygon[] = (Array.isArray(raw.polygons) ? raw.polygons : []).map(
    (entry) => {
      const polygon = asRecord(entry);
      return {
        element: String(polygon.element ?? '') as PolygonElement,
        points: parsePoints(polygon.points),
      };
    },
  );

  const lines: RecipeLine[] = (Array.isArray(raw.lines) ? raw.lines : []).map((entry) => {
    const line = asRecord(entry);
    return {
      element: String(line.element ?? '') as LineElement,
      points: parsePoints(line.points),
    };
  });

  const counts = parseCounts(raw.counts) ?? deriveCounts({ lanes, polygons, lines });
  const bounds = parseBounds(raw.bounds) ?? deriveBounds({ lanes, polygons, lines });
  const stats = asRecord(raw.stats);
  const normalizedStats: Record<string, number> = {};
  for (const [key, value] of Object.entries(stats)) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) normalizedStats[key] = numeric;
  }

  const recipe: MapDrawRecipe = {
    schemaVersion: 1,
    name: typeof raw.name === 'string' ? raw.name : mapName,
    sourceFile: typeof raw.sourceFile === 'string' ? raw.sourceFile : paths.targetFilename,
    format: 'txt',
    projection: typeof raw.projection === 'string' ? raw.projection : '',
    toleranceMeters: typeof raw.toleranceMeters === 'number' ? raw.toleranceMeters : 0.25,
    bounds,
    counts,
    lanes,
    roads: [],
    polygons,
    lines,
    stats: normalizedStats,
  };

  const attributesRaw: unknown = JSON.parse(fs.readFileSync(paths.attributesPath, 'utf8'));
  const attributes = parseAttributes(attributesRaw, mapName, paths.attributesPath);

  return {
    mapName,
    paths,
    recipe,
    raw,
    counts,
    roadCount: Array.isArray(raw.roads) ? raw.roads.length : 0,
    drawable: summarizeFastDrawable(recipe),
    attributesPath: paths.attributesPath,
    attributes,
  };
}

// ─── UI helpers ─────────────────────────────────────────────────────────────

export async function readEntityCount(page: Page): Promise<number> {
  const text = (await page.getByTestId('status-entity-count').textContent()) ?? '';
  const value = Number(text.trim());
  return Number.isFinite(value) ? value : 0;
}

async function openViewMenu(page: Page): Promise<void> {
  await page.getByTestId('menu-view').click();
  await expect(page.locator('button[data-action-id^="view:"]').first()).toBeVisible();
}

async function clickViewAction(page: Page, actionId: string): Promise<void> {
  await openViewMenu(page);
  const action = page.locator(`button[data-action-id="${actionId}"]`);
  await expect(action).toBeVisible();
  await action.click();
}

async function openOutlinePanel(page: Page): Promise<void> {
  const firstField = page.getByTestId('metadata-header-version');
  if (await firstField.isVisible().catch(() => false)) return;
  await clickViewAction(page, 'view:outline');
  await expect(firstField).toBeVisible({ timeout: 30_000 });
}

async function openLayersPanel(page: Page): Promise<void> {
  const tree = page.getByTestId('layer-tree');
  if (await tree.isVisible().catch(() => false)) return;
  await clickViewAction(page, 'view:layers');
  await expect(tree).toBeVisible({ timeout: 30_000 });
}

/**
 * Drawing geometry lets the editor's overlap reconcile auto-create overlap
 * entities. The target overlap sheet creates the official overlaps by id, so
 * the derived ones are removed first through the Layers panel delete action.
 */
async function deleteAllEntitiesOfTypeViaUi(page: Page, entityType: string): Promise<number> {
  await openLayersPanel(page);
  const group = page.getByTestId(`layer-tree-node-group-${entityType}`);
  const entityRows = page.locator(`[data-testid="layer-tree-node-entity-${entityType}"]`);
  if ((await group.count()) === 0) return 0;
  if ((await entityRows.count()) === 0) {
    await group.first().click();
    await page.waitForTimeout(150);
  }
  let deleted = 0;
  const deadline = Date.now() + 600_000;
  for (;;) {
    if ((await group.count()) === 0) break;
    if ((await entityRows.count()) === 0) {
      // Row virtualization/collapse: try expanding once; stop if still empty.
      await group.first().click();
      await page.waitForTimeout(150);
      if ((await entityRows.count()) === 0) break;
    }
    const totalBefore = await readEntityCount(page);
    const row = entityRows.first();
    await row.scrollIntoViewIfNeeded();
    await row.hover();
    const deleteButton = row.locator('button[title="Delete entity"]');
    await expect(deleteButton).toBeVisible({ timeout: 5_000 });
    await deleteButton.click({ force: true });
    deleted += 1;
    // Virtualized rows keep the rendered row count constant while more exist,
    // so wait on the global status count instead.
    await expect
      .poll(async () => readEntityCount(page), { timeout: 10_000 })
      .toBeLessThan(totalBefore);
    if (Date.now() > deadline) {
      throw new Error(`timed out deleting derived ${entityType} entities`);
    }
  }
  return deleted;
}

export async function openToolboxAttributesDialog(page: Page): Promise<void> {
  const attributesButton = page.getByTestId('toolbox-map-attributes');
  if (!(await attributesButton.isVisible().catch(() => false))) {
    await clickViewAction(page, 'view:toolbox');
    const opened = await attributesButton
      .waitFor({ state: 'visible', timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    if (!opened) {
      // Toolbox existed but was hidden behind an inactive tab; the first action
      // toggled it off, so toggle it back and wait for the lazy panel.
      await clickViewAction(page, 'view:toolbox');
    }
  }
  await expect(attributesButton).toBeVisible({ timeout: 30_000 });
  await expect(attributesButton).toBeEnabled();
  await attributesButton.click();
  await expect(page.getByTestId('map-attributes-dialog')).toBeVisible({ timeout: 15_000 });
}

async function readAttributesDialogOutcome(page: Page): Promise<{ error: string; status: string }> {
  return page.evaluate(() => ({
    error:
      document.querySelector('[data-testid="map-attributes-error"]')?.textContent?.trim() ?? '',
    status:
      document.querySelector('[data-testid="map-attributes-status"]')?.textContent?.trim() ?? '',
  }));
}

export interface AttributesBatchResult {
  type: string;
  rows: number;
  applied: number;
  status: string;
}

export async function waitForEditingUnlocked(
  page: Page,
  timeoutMs = 20 * 60 * 1000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const blocked = await page.evaluate(() => {
      const overlay = document.querySelector<HTMLElement>('[data-testid="task-progress-overlay"]');
      if (overlay && overlay.getClientRects().length > 0) return true;
      return Array.from(document.querySelectorAll('div')).some((element) =>
        (element.textContent ?? '').includes('editing is temporarily locked'),
      );
    });
    if (!blocked) return;
    if (Date.now() > deadline) throw new Error('timed out waiting for editing lock to clear');
    await page.waitForTimeout(250);
  }
}

const EDITING_LOCK_ERROR =
  /editing is disabled in read-only mode|editing is temporarily unavailable/i;

export async function applyAttributesBatch(
  page: Page,
  type: string,
  tsv: string,
  rows: number,
  options: { fillTimeoutMs?: number; applyTimeoutMs?: number } = {},
): Promise<AttributesBatchResult> {
  await expect(page.getByTestId('map-attributes-dialog')).toBeVisible();
  await page.getByTestId('map-attributes-type').selectOption(type);
  const tsvDir = path.resolve(process.cwd(), '.tmp', 'retrace-tsv');
  fs.mkdirSync(tsvDir, { recursive: true });
  const filename = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.tsv`;
  const tsvPath = path.join(tsvDir, filename);
  fs.writeFileSync(tsvPath, tsv);
  await page.getByTestId('map-attributes-file').setInputFiles(tsvPath);
  await expect(page.getByTestId('map-attributes-file-name')).toHaveText(filename, {
    timeout: options.fillTimeoutMs ?? 60_000,
  });
  await waitForEditingUnlocked(page);
  await page.getByTestId('map-attributes-apply').click();
  const deadline = Date.now() + (options.applyTimeoutMs ?? 300_000);
  let lockRetries = 0;
  for (;;) {
    const outcome = await readAttributesDialogOutcome(page);
    if (outcome.error) {
      if (EDITING_LOCK_ERROR.test(outcome.error) && lockRetries < 30) {
        lockRetries += 1;
        await waitForEditingUnlocked(page);
        await page.getByTestId('map-attributes-apply').click();
        continue;
      }
      throw new Error(`attributes apply failed for type "${type}": ${outcome.error}`);
    }
    if (outcome.status) {
      const match = /\((\d+)\)/.exec(outcome.status);
      const applied = match ? Number(match[1]) : rows;
      if (applied !== rows) {
        throw new Error(
          `attributes apply for type "${type}" reported ${applied} applied rows, expected ${rows}`,
        );
      }
      return { type, rows, applied, status: outcome.status };
    }
    if (Date.now() > deadline) {
      throw new Error(`timed out waiting for attributes apply result for type "${type}"`);
    }
    await page.waitForTimeout(50);
  }
}

export async function closeAttributesDialog(page: Page): Promise<void> {
  const cancel = page.getByTestId('map-attributes-cancel');
  if (await cancel.isVisible().catch(() => false)) {
    await cancel.click();
    await expect(page.getByTestId('map-attributes-dialog')).toBeHidden({ timeout: 10_000 });
  }
}

// ─── attribute TSV builders ────────────────────────────────────────────────

const LANE_TSV_COLUMNS = [
  'id',
  'type',
  'turn',
  'direction',
  'speedLimit',
  'junctionId',
  'predecessorIds',
  'successorIds',
  'leftNeighborForwardIds',
  'rightNeighborForwardIds',
  'leftNeighborReverseIds',
  'rightNeighborReverseIds',
  'selfReverseLaneIds',
  'overlapIds',
  'leftBoundaryTypes',
  'rightBoundaryTypes',
  'leftVirtual',
  'rightVirtual',
] as const;

const ROAD_TSV_COLUMNS = ['id', 'type', 'junctionId', 'sections', 'boundaryEdgeTypes'] as const;
const OVERLAP_TSV_COLUMNS = ['id', 'objects', 'regionIds'] as const;
const OVERLAP_POLYGON_COLUMN = 'regionPolygons';
const SIGNAL_TSV_COLUMNS = ['id', 'type', 'signInfo', 'subsignals', 'overlapIds'] as const;

function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\t\r\n]+/g, ' ')
    .trim();
}

function formatBoundaryTypes(entries: readonly ExactTargetBoundaryTypeEntry[]): string {
  return entries
    .filter((entry) => entry.types.length > 0)
    .map((entry) => `${entry.s !== undefined ? `${entry.s}:` : ''}${entry.types.join('+')}`)
    .join('|');
}

function formatVirtual(value: boolean | undefined): string {
  return typeof value === 'boolean' ? String(value) : '';
}

export function buildLaneTsv(lanes: readonly ExactTargetAttributesLane[]): string {
  const lines = [LANE_TSV_COLUMNS.join('\t')];
  for (const lane of lanes) {
    lines.push(
      [
        lane.id,
        lane.type,
        lane.turn,
        lane.direction,
        lane.speedLimit !== undefined ? lane.speedLimit : '',
        lane.junctionId,
        lane.predecessorIds.join(','),
        lane.successorIds.join(','),
        lane.leftNeighborForwardIds.join(','),
        lane.rightNeighborForwardIds.join(','),
        lane.leftNeighborReverseIds.join(','),
        lane.rightNeighborReverseIds.join(','),
        lane.selfReverseLaneIds.join(','),
        lane.overlapIds.join(','),
        formatBoundaryTypes(lane.leftBoundaryTypes),
        formatBoundaryTypes(lane.rightBoundaryTypes),
        formatVirtual(lane.leftVirtual),
        formatVirtual(lane.rightVirtual),
      ]
        .map((value) => cell(value))
        .join('\t'),
    );
  }
  return lines.join('\n');
}

function formatRoadBoundaryEdgeTypes(road: ExactTargetAttributesRoad): string {
  const specs: string[] = [];
  for (const section of road.sections) {
    const edgeTypes = section.boundaryEdgeTypes;
    if (!edgeTypes) continue;
    const entries: string[] = [];
    if (edgeTypes.outer.length > 0) entries.push(`outer:${edgeTypes.outer.join(',')}`);
    edgeTypes.holes.forEach((holeTypes, index) => {
      if (holeTypes.length > 0) entries.push(`hole${index}:${holeTypes.join(',')}`);
    });
    if (entries.length === 0) continue;
    specs.push(`${cell(section.id)}:${entries.join('|')}`);
  }
  return specs.join(';');
}

export function buildRoadTsv(roads: readonly ExactTargetAttributesRoad[]): string {
  const lines = [ROAD_TSV_COLUMNS.join('\t')];
  for (const road of roads) {
    const sections = road.sections
      .map((section) => `${cell(section.id)}:${section.laneIds.map((id) => cell(id)).join(',')}`)
      .join(';');
    lines.push(
      [road.id, road.type ?? '', road.junctionId, sections, formatRoadBoundaryEdgeTypes(road)]
        .map(cell)
        .join('\t'),
    );
  }
  return lines.join('\n');
}

function formatOverlapObject(object: ExactTargetAttributesOverlapObject): string {
  if (object.objectType === 'lane') {
    const info = object.laneOverlapInfo ?? {};
    return [
      'lane',
      object.objectId,
      info.startS !== undefined ? String(info.startS) : '',
      info.endS !== undefined ? String(info.endS) : '',
      info.isMerge !== undefined ? String(info.isMerge) : '',
      info.regionOverlapId ?? '',
    ]
      .map(cell)
      .join(':');
  }
  if (object.objectType === 'crosswalk' && object.regionOverlapId !== undefined) {
    return ['crosswalk', object.objectId, object.regionOverlapId].map(cell).join(':');
  }
  return [object.objectType, object.objectId].map(cell).join(':');
}

function formatRegionPolygons(overlap: ExactTargetAttributesOverlap): string {
  const regions = overlap.regionOverlaps;
  if (!regions || regions.length === 0 || overlap.regionOverlapIds.length === 0) return '';
  const byId = new Map(regions.map((region) => [region.id, region] as const));
  const regionTexts = overlap.regionOverlapIds.map((regionId, index) => {
    const region = byId.get(regionId) ?? regions[index];
    if (!region) return '';
    return region.polygons
      .map((polygon) =>
        polygon.points
          .map((point) =>
            [point.x, point.y, ...(point.z !== undefined ? [point.z] : [])]
              .map((value) => cell(value))
              .join(':'),
          )
          .join('+'),
      )
      .filter((text) => text !== '')
      .join('^');
  });
  if (regionTexts.every((text) => text === '')) return '';
  return regionTexts.join(';');
}

export function buildOverlapTsv(overlaps: readonly ExactTargetAttributesOverlap[]): string {
  const includeRegionPolygons = overlaps.some((overlap) => formatRegionPolygons(overlap) !== '');
  const header = includeRegionPolygons
    ? [...OVERLAP_TSV_COLUMNS, OVERLAP_POLYGON_COLUMN]
    : [...OVERLAP_TSV_COLUMNS];
  const lines = [header.join('\t')];
  for (const overlap of overlaps) {
    const objects = overlap.objects.map(formatOverlapObject).join('|');
    const regionIds = overlap.regionOverlapIds.join(',');
    const cells = [overlap.id, objects, regionIds];
    if (includeRegionPolygons) cells.push(formatRegionPolygons(overlap));
    lines.push(cells.map(cell).join('\t'));
  }
  return lines.join('\n');
}

function formatSubsignal(sub: ExactTargetAttributesSignalSubsignal): string {
  const base = `${cell(sub.id)}:${cell(sub.type)}`;
  if (!sub.location) return base;
  const xyz = [sub.location.x, sub.location.y];
  if (sub.location.z !== undefined) xyz.push(sub.location.z);
  return `${base}:${xyz.map((value) => cell(value)).join(':')}`;
}

function formatSignalStopLines(signal: ExactTargetAttributesSignal): string {
  return (signal.stopLines ?? [])
    .map((curve) => curve.points.map((point) => `${point.x}:${point.y}`).join('+'))
    .join('^');
}

export function buildSignalTsv(signals: readonly ExactTargetAttributesSignal[]): string {
  const includeStopLines = signals.some((signal) => (signal.stopLines?.length ?? 0) > 1);
  const columns = [...SIGNAL_TSV_COLUMNS, ...(includeStopLines ? ['stopLines'] : [])];
  const lines = [columns.join('\t')];
  for (const signal of signals) {
    const signInfo = signal.signInfo.map((info) => info.type).join(',');
    const subsignals = signal.subsignals.map(formatSubsignal).join(',');
    const cells = [signal.id, signal.type, signInfo, subsignals, signal.overlapIds.join(',')];
    if (includeStopLines) {
      cells.push((signal.stopLines?.length ?? 0) > 1 ? formatSignalStopLines(signal) : '');
    }
    lines.push(cells.map(cell).join('\t'));
  }
  return lines.join('\n');
}

const OTHER_TYPE_ENUM_TYPES: Record<string, true> = {
  stopSign: true,
  junction: true,
  barrierGate: true,
  area: true,
};

export function buildOtherTsv(
  entityType: string,
  rows: readonly ExactTargetAttributesOther[],
): string {
  const columns = ['id'];
  if (OTHER_TYPE_ENUM_TYPES[entityType] === true || rows.some((row) => row.type !== undefined)) {
    columns.push('type');
  }
  if (entityType === 'parkingSpace') columns.push('heading');
  if (entityType === 'rsu') columns.push('junctionId');
  if (entityType === 'area') columns.push('name');
  columns.push('overlapIds');
  const lines = [columns.join('\t')];
  for (const row of rows) {
    const cells: string[] = [cell(row.id)];
    if (columns.includes('type')) cells.push(cell(row.type));
    if (columns.includes('heading')) cells.push(cell(row.heading));
    if (columns.includes('junctionId')) cells.push(cell(row.junctionId));
    if (columns.includes('name')) {
      // Empty string is a present proto scalar; `""` distinguishes it from an
      // omitted name (empty TSV cell) without adding quoting to every column.
      cells.push(row.name === undefined ? '' : row.name === '' ? '""' : cell(row.name));
    }
    cells.push(cell(row.overlapIds.join(',')));
    lines.push(cells.join('\t'));
  }
  return lines.join('\n');
}

// ─── header UI ──────────────────────────────────────────────────────────────

export interface HeaderAction {
  field: string;
  value: string;
}

export async function applyHeaderViaUi(
  page: Page,
  targetHeader: ExactTargetAttributesHeader,
): Promise<{ actions: HeaderAction[]; includeEditorMeta: boolean }> {
  await openOutlinePanel(page);
  const actions: HeaderAction[] = [];

  for (const field of HEADER_TEXT_FIELDS) {
    const value = targetHeader[field];
    const input = page.getByTestId(`metadata-header-${field}`);
    if (value !== undefined) {
      await input.fill(value);
      await expect(input).toHaveValue(value);
      actions.push({ field, value });
    } else if ((await input.inputValue().catch(() => '')) !== '') {
      await input.fill('');
      actions.push({ field, value: '' });
    }
  }

  const projection = targetHeader.projection?.proj;
  const projectionInput = page.getByTestId('metadata-header-projection');
  if (projection !== undefined) {
    await projectionInput.fill(projection);
    await expect(projectionInput).toHaveValue(projection);
    actions.push({ field: 'projection', value: projection });
  } else if ((await projectionInput.inputValue().catch(() => '')) !== '') {
    await projectionInput.fill('');
    actions.push({ field: 'projection', value: '' });
  }

  for (const field of BOUNDS_FIELDS) {
    const value = targetHeader[field];
    const input = page.getByTestId(`metadata-bounds-${field}`);
    if (value !== undefined) {
      const text = String(value);
      await input.fill(text);
      await expect(input).toHaveValue(text);
      actions.push({ field, value: text });
    } else if ((await input.inputValue().catch(() => '')) !== '') {
      await input.fill('');
      actions.push({ field, value: '' });
    }
  }

  const includeEditorMetaToggle = page.getByTestId('metadata-include-editor-meta');
  let includeEditorMeta = true;
  if (await includeEditorMetaToggle.isVisible().catch(() => false)) {
    includeEditorMeta = await includeEditorMetaToggle.isChecked();
    if (includeEditorMeta) {
      await includeEditorMetaToggle.click();
      includeEditorMeta = false;
    }
    await expect(includeEditorMetaToggle).not.toBeChecked();
  }
  actions.push({ field: 'includeEditorMeta', value: String(includeEditorMeta) });
  return { actions, includeEditorMeta };
}

// ─── export via UI ──────────────────────────────────────────────────────────

export interface ExportedText {
  filename: string;
  text: string;
  size: number;
}

async function waitForDownloadedText(page: Page, before: number): Promise<ExportedText> {
  const deadline = Date.now() + 300_000;
  for (;;) {
    const downloads = (await readMockState(page)).downloads.length;
    if (downloads > before) break;
    if (Date.now() > deadline) {
      throw new Error(`timed out waiting for export download (before=${before})`);
    }
    await page.waitForTimeout(100);
  }
  const state = await readMockState(page);
  const download = state.downloads.at(-1);
  if (!download) throw new Error('export did not record a download');

  const blobDeadline = Date.now() + 30_000;
  for (;;) {
    const ready = await page.evaluate((href) => {
      const blob = window.__amsE2E.blobByUrl?.get(href);
      return Boolean(blob && blob.size > 0);
    }, download.href);
    if (ready) break;
    if (Date.now() > blobDeadline) {
      throw new Error(`export blob for ${download.href} was not registered`);
    }
    await page.waitForTimeout(50);
  }
  const text = await page.evaluate(async (href) => {
    const blob = window.__amsE2E.blobByUrl?.get(href);
    if (!blob) throw new Error(`missing blob for ${href}`);
    return blob.text();
  }, download.href);
  return { filename: download.filename, text, size: download.size };
}

/**
 * File → Export Apollo Map (.txt). The projection picker appears only when the
 * metadata form has no explicit projection; choose the recipe CRS then.
 */
export async function exportCreatedMapText(page: Page, projection: string): Promise<ExportedText> {
  const before = (await readMockState(page)).downloads.length;
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-exportApolloText').click();

  // Large maps spend tens of seconds serializing/downsampling in the export
  // worker before the download or projection dialog appears.
  const probeDeadline = Date.now() + 300_000;
  let needsProjection = false;
  for (;;) {
    const state = await page.evaluate(() => ({
      downloads: window.__amsE2E.state.downloads.length,
      projectionDialog: Array.from(
        document.querySelectorAll<HTMLElement>('dialog[open], [role="dialog"]'),
      ).some((el) => /Choose Coordinate System/.test(el.textContent ?? '')),
    }));
    if (state.projectionDialog) {
      needsProjection = true;
      break;
    }
    if (state.downloads > before) break;
    if (Date.now() > probeDeadline) {
      throw new Error('export neither opened the projection dialog nor started a download');
    }
    await page.waitForTimeout(100);
  }
  if (needsProjection) {
    if (!projection) throw new Error('export requested a projection but the recipe has none');
    await chooseProjection(page, projection);
  }
  return waitForDownloadedText(page, before);
}

// ─── run ────────────────────────────────────────────────────────────────────

export interface ExactMapRetraceOptions {
  saveScreenshot?: boolean;
  writeReport?: boolean;
  onProgress?: (message: string) => void;
}

export interface ExactMapRetraceReport {
  map: string;
  passed: boolean;
  error: string | null;
  generatedAt: string;
  target: {
    dir: string;
    draw: string;
    attributes: string;
    baseMap: string;
  };
  mapInfo: {
    projection: string;
    bounds: [[number, number], [number, number]];
    roads: number;
  };
  targetCounts: Record<string, number>;
  drawable: {
    lanes: number;
    polygons: number;
    lines: number;
    total: number;
    degenerateLanes: number;
  };
  expectedEntities: number;
  drawn: { lanes: number; polygons: number; lines: number; total: number };
  skippedDegenerate: number;
  skippedUnsupported: FastDrawResult['skipped']['unsupported'];
  skippedRejected: FastDrawResult['skipped']['rejected'];
  fallbacks: FastDrawResult['fallbacks'];
  retried: FastDrawResult['retried'];
  draw: FastDrawResult | null;
  attributesTarget: {
    path: string;
    counts: {
      lanes: number;
      roads: number;
      overlaps: number;
      signals: number;
      other: number;
      otherByType: Record<string, number>;
    };
    header: ExactTargetAttributesHeader;
  };
  attributesApplied: {
    lanes: number;
    signals: number;
    other: Record<string, number>;
    roads: number;
    overlaps: number;
    batches: AttributesBatchResult[];
  };
  removedDerived: {
    overlaps: number;
  };
  skippedOther: Array<{ entityType: string; rows: number; reason: string }>;
  header: {
    actions: HeaderAction[];
    includeEditorMeta: boolean;
  };
  timings: {
    drawMs: number;
    attributesMs: number;
    headerMs: number;
    exportMs: number;
    totalMs: number;
    msPerEntity: number | null;
    entitiesPerSecond: number | null;
  };
  entityCount: {
    initial: number;
    afterDraw: number;
    afterAttributes: number | null;
  };
  export: {
    path: string | null;
    filename: string | null;
    bytes: number;
  };
  exportBytes: number;
  exportPath: string | null;
  screenshot: string | null;
  statusText: string | null;
  statusFilename: string | null;
}

/**
 * Full pure-UI exact-map retrace for one map:
 *   blank workspace → real-UI geometry draw → Toolbox bulk attributes →
 *   metadata form header/projection/bounds → File → Export Apollo text.
 */
export async function runExactMapRetrace(
  page: Page,
  mapName: string,
  options: ExactMapRetraceOptions = {},
): Promise<ExactMapRetraceReport> {
  const startedAt = Date.now();
  const target = loadExactTarget(mapName);
  const { paths, recipe, drawable, attributes } = target;
  const drawOnlyMaps = (process.env.EXACT_MAP_DRAW_ONLY ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  const drawOnly = drawOnlyMaps.includes(mapName);
  const saveScreenshot = options.saveScreenshot !== false;
  const writeReport = options.writeReport !== false;

  const log = (message: string): void => {
    console.log(`[exact-map] ${mapName} ${message}`);
    options.onProgress?.(message);
  };

  const timings = { drawMs: 0, attributesMs: 0, headerMs: 0, exportMs: 0, totalMs: 0 };
  const entityCount = { initial: 0, afterDraw: 0, afterAttributes: null as number | null };
  const attributesApplied: ExactMapRetraceReport['attributesApplied'] = {
    lanes: 0,
    signals: 0,
    other: {},
    roads: 0,
    overlaps: 0,
    batches: [],
  };
  const skippedOther: ExactMapRetraceReport['skippedOther'] = [];
  const removedDerived = { overlaps: 0 };
  let headerActions: HeaderAction[] = [];
  let includeEditorMeta = true;
  let drawResult: FastDrawResult | null = null;
  let exportRecord: { path: string; filename: string; bytes: number } | null = null;
  let statusFilename: string | null = null;
  let statusText: string | null = null;
  let screenshotPath: string | null = null;
  let failure: Error | null = null;
  let finalReport: ExactMapRetraceReport | undefined;

  const otherByType: Record<string, number> = {};
  for (const row of attributes.other) {
    otherByType[row.entityType] = (otherByType[row.entityType] ?? 0) + 1;
  }
  const expectedEntities = recipe.lanes.length + recipe.polygons.length + recipe.lines.length;
  const targetIds = new Set<string>();
  for (const lane of attributes.lanes) targetIds.add(lane.id);
  for (const road of attributes.roads) targetIds.add(road.id);
  for (const overlap of attributes.overlaps) targetIds.add(overlap.id);
  for (const signal of attributes.signals) targetIds.add(signal.id);
  for (const row of attributes.other) targetIds.add(row.id);
  const tempIdFor = (entityType: string, index: number): string => {
    const base = `__ams_tmp_${entityType}_${index + 1}`;
    if (!targetIds.has(base)) return base;
    return `${base}_tmp`;
  };

  log(
    `start target=${paths.drawPath} expected=${expectedEntities} ` +
      `(lanes=${recipe.lanes.length} polygons=${recipe.polygons.length} lines=${recipe.lines.length} ` +
      `degenerate=${drawable.degenerateLanes} unsupported=${drawable.unsupported.length}) ` +
      `attributes=(lanes=${attributes.lanes.length} roads=${attributes.roads.length} ` +
      `overlaps=${attributes.overlaps.length} signals=${attributes.signals.length} ` +
      `other=${attributes.other.length})`,
  );

  try {
    await installBlankDrawInit(page);
    await openBlankWorkspace(page);
    entityCount.initial = await readEntityCount(page);
    if (entityCount.initial !== 0) {
      throw new Error(`expected a blank workspace with 0 entities, got ${entityCount.initial}`);
    }
    await prepareRecordingView(page);
    await fitRecipe(page, recipe);
    log('blank workspace ready; drawing');

    const drawStartedAt = Date.now();
    const milestoneEvery = expectedEntities <= 20 ? 1 : Math.ceil(expectedEntities / 12);
    drawResult = await drawGeometryFast(page, recipe, {
      recordingView: true,
      fallbackDegenerateLanes: true,
      fallbackOnReject: true,
      onProgress: (progress) => {
        if (
          progress.processed === 1 ||
          progress.processed === progress.total ||
          progress.processed % milestoneEvery === 0
        ) {
          log(
            `draw ${progress.kind} ${progress.processed}/${progress.total} ` +
              `(${(progress.elapsedMs / 1000).toFixed(1)}s)`,
          );
        }
      },
    });
    timings.drawMs = Date.now() - drawStartedAt;
    entityCount.afterDraw = await readEntityCount(page);
    if (entityCount.afterDraw < drawResult.drawn.total) {
      throw new Error(
        `status entity count ${entityCount.afterDraw} < drawn ${drawResult.drawn.total} ` +
          `(rejected=${drawResult.skipped.rejected.length}, unsupported=${drawResult.skipped.unsupported.length})`,
      );
    }
    if (drawResult.drawn.total !== expectedEntities) {
      throw new Error(
        `drew ${drawResult.drawn.total}/${expectedEntities} entities ` +
          `(rejected=${JSON.stringify(drawResult.skipped.rejected.slice(0, 5))}, ` +
          `unsupported=${JSON.stringify(drawResult.skipped.unsupported.slice(0, 5))})`,
      );
    }
    log(
      `drawn ${drawResult.drawn.total}/${expectedEntities} entities; status count=${entityCount.afterDraw} ` +
        `in ${(timings.drawMs / 1000).toFixed(1)}s ` +
        `(${drawResult.timings.msPerEntity.toFixed(1)}ms/entity, ` +
        `${drawResult.timings.entitiesPerSecond.toFixed(1)}/s, ` +
        `fallbacks=${drawResult.fallbacks.length}, retried=${drawResult.retried.length})`,
    );

    if (!drawOnly) {
      const derivedOverlaps = entityCount.afterDraw - drawResult.drawn.total;
      if (derivedOverlaps > 0 && attributes.overlaps.length === 0) {
        // Overlap attribute rows replace the complete overlap set; only clear
        // auto-derived overlaps through the Layers panel when the target has
        // no overlap rows at all (an empty TSV is rejected by the parser).
        removedDerived.overlaps = await deleteAllEntitiesOfTypeViaUi(page, 'overlap');
        const afterCleanup = await readEntityCount(page);
        if (afterCleanup !== drawResult.drawn.total) {
          throw new Error(
            `after removing ${removedDerived.overlaps} derived overlap(s), entity count ` +
              `${afterCleanup} != drawn ${drawResult.drawn.total}`,
          );
        }
        log(`removed ${removedDerived.overlaps} auto-derived overlap(s); entities=${afterCleanup}`);
      } else if (derivedOverlaps > 0) {
        log(
          `keeping ${derivedOverlaps} auto-derived overlap(s); overlap sheet replaces all overlaps`,
        );
      }

      // ── attributes via Toolbox dialog ──
      const attributesStartedAt = Date.now();
      await openToolboxAttributesDialog(page);

      const drawnSignals = recipe.lines.filter((line) => line.element === 'signal').length;
      const drawnByType: Record<string, number> = {};
      for (const polygon of recipe.polygons) {
        drawnByType[polygon.element] = (drawnByType[polygon.element] ?? 0) + 1;
      }
      for (const line of recipe.lines) {
        drawnByType[line.element] = (drawnByType[line.element] ?? 0) + 1;
      }
      const otherGroups = new Map<string, ExactTargetAttributesOther[]>();
      for (const row of attributes.other) {
        const bucket = otherGroups.get(row.entityType);
        if (bucket) bucket.push(row);
        else otherGroups.set(row.entityType, [row]);
      }

      // Phase A: rename every positionally-applied entity type to collision-free
      // temporary ids with reference fields cleared. Drawn ids (lane_1..,
      // junction_1..) can collide with target ids (borregas lane_0..), and the
      // bulk rename cascade would otherwise rewrite already-applied target refs.
      const tempRenameBatches: Array<{ type: string; tsv: string; rows: number; label: string }> =
        [];
      if (attributes.lanes.length > 0) {
        if (attributes.lanes.length !== recipe.lanes.length) {
          throw new Error(
            `lane attribute rows ${attributes.lanes.length} != drawn lanes ${recipe.lanes.length}`,
          );
        }
        const tempLanes = attributes.lanes.map((lane, index) => ({
          ...lane,
          id: tempIdFor('lane', index),
          junctionId: null,
          predecessorIds: [],
          successorIds: [],
          leftNeighborForwardIds: [],
          rightNeighborForwardIds: [],
          leftNeighborReverseIds: [],
          rightNeighborReverseIds: [],
          selfReverseLaneIds: [],
          overlapIds: [],
        }));
        tempRenameBatches.push({
          type: 'lane',
          tsv: buildLaneTsv(tempLanes),
          rows: tempLanes.length,
          label: 'lane (temp rename)',
        });
      }
      if (attributes.signals.length > 0) {
        if (attributes.signals.length !== drawnSignals) {
          throw new Error(
            `signal attribute rows ${attributes.signals.length} != drawn signals ${drawnSignals}`,
          );
        }
        const tempSignals = attributes.signals.map((signal, index) => ({
          ...signal,
          id: tempIdFor('signal', index),
          overlapIds: [],
        }));
        tempRenameBatches.push({
          type: 'signal',
          tsv: buildSignalTsv(tempSignals),
          rows: tempSignals.length,
          label: 'signal (temp rename)',
        });
      }
      const otherApplyGroups: Array<{
        entityType: string;
        rows: ExactTargetAttributesOther[];
      }> = [];
      for (const [entityType, rows] of otherGroups) {
        const drawnCount = drawnByType[entityType] ?? 0;
        if (drawnCount === 0 && entityType !== 'rsu') {
          skippedOther.push({
            entityType,
            rows: rows.length,
            reason: 'requires-geometry-not-drawn',
          });
          log(`skip attributes ${entityType} rows=${rows.length} (requires geometry)`);
          continue;
        }
        if (entityType !== 'rsu' && rows.length !== drawnCount) {
          throw new Error(`${entityType} attribute rows ${rows.length} != drawn ${drawnCount}`);
        }
        otherApplyGroups.push({ entityType, rows });
        if (entityType === 'rsu') continue;
        const tempRows = rows.map((row, index) => {
          const tempRow: ExactTargetAttributesOther = {
            ...row,
            id: tempIdFor(entityType, index),
            overlapIds: [],
          };
          delete tempRow.junctionId;
          return tempRow;
        });
        tempRenameBatches.push({
          type: entityType,
          tsv: buildOtherTsv(entityType, tempRows),
          rows: tempRows.length,
          label: `${entityType} (temp rename)`,
        });
      }
      for (const batch of tempRenameBatches) {
        const result = await applyAttributesBatch(page, batch.type, batch.tsv, batch.rows);
        attributesApplied.batches.push({ ...result, type: batch.label });
      }
      if (tempRenameBatches.length > 0) {
        log(`renamed drawn entities to temp ids (${tempRenameBatches.length} batch(es))`);
      }

      // Phase B: apply target rows (final ids, refs, road/overlap creation).
      if (attributes.lanes.length > 0) {
        log(`apply attributes lane rows=${attributes.lanes.length}`);
        const result = await applyAttributesBatch(
          page,
          'lane',
          buildLaneTsv(attributes.lanes),
          attributes.lanes.length,
        );
        attributesApplied.lanes = result.applied;
        attributesApplied.batches.push(result);
      }

      if (attributes.signals.length > 0) {
        log(`apply attributes signal rows=${attributes.signals.length}`);
        const result = await applyAttributesBatch(
          page,
          'signal',
          buildSignalTsv(attributes.signals),
          attributes.signals.length,
        );
        attributesApplied.signals = result.applied;
        attributesApplied.batches.push(result);
      }

      for (const { entityType, rows } of otherApplyGroups) {
        log(`apply attributes ${entityType} rows=${rows.length}`);
        const result = await applyAttributesBatch(
          page,
          entityType,
          buildOtherTsv(entityType, rows),
          rows.length,
        );
        attributesApplied.other[entityType] = result.applied;
        attributesApplied.batches.push(result);
      }

      if (attributes.roads.length > 0) {
        log(`apply attributes road rows=${attributes.roads.length}`);
        const result = await applyAttributesBatch(
          page,
          'road',
          buildRoadTsv(attributes.roads),
          attributes.roads.length,
        );
        attributesApplied.roads = result.applied;
        attributesApplied.batches.push(result);
      }

      if (attributes.overlaps.length > 0) {
        log(`apply attributes overlap rows=${attributes.overlaps.length}`);
        const result = await applyAttributesBatch(
          page,
          'overlap',
          buildOverlapTsv(attributes.overlaps),
          attributes.overlaps.length,
        );
        attributesApplied.overlaps = result.applied;
        attributesApplied.batches.push(result);
      }

      await closeAttributesDialog(page);
      timings.attributesMs = Date.now() - attributesStartedAt;
      entityCount.afterAttributes = await readEntityCount(page);
      const createdRsu = otherByType.rsu ?? 0;
      const expectedAfterAttributes =
        drawResult.drawn.total + attributes.roads.length + attributes.overlaps.length + createdRsu;
      if (entityCount.afterAttributes !== expectedAfterAttributes) {
        throw new Error(
          `entity count after attributes ${entityCount.afterAttributes} != expected ${expectedAfterAttributes}`,
        );
      }
      log(
        `attributes applied in ${(timings.attributesMs / 1000).toFixed(1)}s; ` +
          `entities=${entityCount.afterAttributes}`,
      );

      // ── header via metadata form ──
      const headerStartedAt = Date.now();
      const headerOutcome = await applyHeaderViaUi(page, attributes.header);
      headerActions = headerOutcome.actions;
      includeEditorMeta = headerOutcome.includeEditorMeta;
      timings.headerMs = Date.now() - headerStartedAt;
      log(
        `header applied in ${(timings.headerMs / 1000).toFixed(1)}s ` +
          `(fields=${headerActions.length}, includeEditorMeta=${includeEditorMeta})`,
      );

      if (saveScreenshot) {
        fs.mkdirSync(path.dirname(paths.screenshotPath), { recursive: true });
        screenshotPath = paths.screenshotPath;
        await page.screenshot({ path: screenshotPath });
        log(`screenshot ${screenshotPath}`);
      }

      // ── export via UI ──
      const exportStartedAt = Date.now();
      log('export Apollo map text');
      const exported = await exportCreatedMapText(page, recipe.projection);
      timings.exportMs = Date.now() - exportStartedAt;
      const bytes = Buffer.byteLength(exported.text, 'utf8');
      if (bytes === 0) throw new Error('exported Apollo map text is empty');
      fs.mkdirSync(path.dirname(paths.exportPath), { recursive: true });
      fs.writeFileSync(paths.exportPath, exported.text);
      exportRecord = { path: paths.exportPath, filename: exported.filename, bytes };
      statusFilename =
        (
          await page
            .getByTestId('status-apollo-filename')
            .textContent()
            .catch(() => null)
        )?.trim() ?? null;
      statusText = (
        (await page
          .getByTestId('status-apollo-map')
          .textContent()
          .catch(() => '')) ?? ''
      )
        .replace(/\s+/g, ' ')
        .trim();
      log(
        `exported ${exported.filename} (${bytes} bytes) in ` +
          `${(timings.exportMs / 1000).toFixed(1)}s -> ${paths.exportPath}`,
      );
    } else {
      log('draw-only shard complete (attributes/header/export skipped)');
    }
  } catch (error) {
    failure = error instanceof Error ? error : new Error(String(error));
    log(`failed: ${failure.message}`);
    throw failure;
  } finally {
    timings.totalMs = Date.now() - startedAt;
    const degenerateFallbacks =
      drawResult?.fallbacks.filter((entry) => entry.reason === 'degenerate-lane-dummy').length ?? 0;
    const report: ExactMapRetraceReport = {
      map: mapName,
      passed: failure === null,
      error: failure?.message ?? null,
      generatedAt: new Date().toISOString(),
      target: {
        dir: paths.dir,
        draw: paths.drawPath,
        attributes: paths.attributesPath,
        baseMap: paths.baseMapPath,
      },
      mapInfo: {
        projection: recipe.projection,
        bounds: recipe.bounds,
        roads: target.roadCount,
      },
      targetCounts: target.counts,
      drawable: {
        lanes: drawable.lanes,
        polygons: drawable.polygons,
        lines: drawable.lines,
        total: drawable.total,
        degenerateLanes: drawable.degenerateLanes,
      },
      expectedEntities,
      drawn: drawResult?.drawn ?? { lanes: 0, polygons: 0, lines: 0, total: 0 },
      skippedDegenerate: Math.max(0, drawable.degenerateLanes - degenerateFallbacks),
      skippedUnsupported: drawResult?.skipped.unsupported ?? drawable.unsupported,
      skippedRejected: drawResult?.skipped.rejected ?? [],
      fallbacks: drawResult?.fallbacks ?? [],
      retried: drawResult?.retried ?? [],
      draw: drawResult,
      attributesTarget: {
        path: paths.attributesPath,
        counts: {
          lanes: attributes.lanes.length,
          roads: attributes.roads.length,
          overlaps: attributes.overlaps.length,
          signals: attributes.signals.length,
          other: attributes.other.length,
          otherByType,
        },
        header: attributes.header,
      },
      attributesApplied,
      removedDerived,
      skippedOther,
      header: {
        actions: headerActions,
        includeEditorMeta,
      },
      timings: {
        ...timings,
        msPerEntity: drawResult?.timings.msPerEntity ?? null,
        entitiesPerSecond: drawResult?.timings.entitiesPerSecond ?? null,
      },
      entityCount,
      export: {
        path: exportRecord?.path ?? null,
        filename: exportRecord?.filename ?? null,
        bytes: exportRecord?.bytes ?? 0,
      },
      exportBytes: exportRecord?.bytes ?? 0,
      exportPath: exportRecord?.path ?? null,
      screenshot: screenshotPath,
      statusText,
      statusFilename,
    };
    finalReport = report;
    if (writeReport) {
      fs.mkdirSync(path.dirname(paths.reportPath), { recursive: true });
      fs.writeFileSync(paths.reportPath, `${JSON.stringify(report, null, 2)}\n`);
    }
    log(
      `${failure ? 'FAILED' : 'done'} in ${(timings.totalMs / 1000).toFixed(1)}s ` +
        `(draw ${(timings.drawMs / 1000).toFixed(1)}s, attributes ${(timings.attributesMs / 1000).toFixed(1)}s, ` +
        `header ${(timings.headerMs / 1000).toFixed(1)}s, export ${(timings.exportMs / 1000).toFixed(1)}s) ` +
        `exported=${exportRecord?.bytes ?? 0}B report=${writeReport ? paths.reportPath : 'not-written'}`,
    );
  }

  if (!finalReport) throw new Error(`exact map retrace for "${mapName}" did not produce a report`);
  return finalReport;
}
