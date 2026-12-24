import proj4, { type Converter } from 'proj4';

const WGS84 = '+proj=longlat +datum=WGS84 +no_defs';

/**
 * Strip Apollo template placeholders like `+lat_0={37.413082}` → `+lat_0=37.413082`.
 * Apollo's reference Sunnyvale/garage maps embed PROJ strings with literal `{}`
 * around the numeric arguments; proj4 rejects them, so we sanitize here.
 */
export function sanitizeProjString(s: string): string {
  return s.replace(/\{([^}]+)\}/g, '$1').trim();
}

export interface ProjParam {
  key: string;
  value: string | null;
}

/** Parse a PROJ.4 string into ordered `+key=value` / `+flag` parameters. */
export function parseProjParams(projString: string): ProjParam[] {
  const params: ProjParam[] = [];
  for (const token of sanitizeProjString(projString).split(/\s+/)) {
    if (!token.startsWith('+') || token.length < 2) continue;
    const body = token.slice(1);
    const eq = body.indexOf('=');
    if (eq < 0) params.push({ key: body.toLowerCase(), value: null });
    else params.push({ key: body.slice(0, eq).toLowerCase(), value: body.slice(eq + 1) });
  }
  return params;
}

/** Last value of a PROJ parameter, or null when absent/flag-only. */
export function getProjParam(params: readonly ProjParam[], key: string): string | null {
  const target = key.toLowerCase();
  for (let i = params.length - 1; i >= 0; i--) {
    const param = params[i]!;
    if (param.key === target && param.value !== null && param.value !== '') return param.value;
  }
  return null;
}

/** Join PROJ parameters into a sanitized PROJ.4 string. */
export function formatProjParams(params: readonly ProjParam[]): string {
  return sanitizeProjString(
    params.map((p) => (p.value === null ? `+${p.key}` : `+${p.key}=${p.value}`)).join(' '),
  );
}

/** Parameters that do not affect the editor's 2D ENU↔WGS84 conversion. */
const PROJ_NOOP_KEYS: Record<string, true> = {
  no_defs: true,
  type: true,
  wktext: true,
  over: true,
  geoidgrids: true,
  vunits: true,
};

function normalizeNumeric(value: string): string {
  const n = Number(value);
  return Number.isFinite(n) ? String(n) : value.trim();
}

function normalizeNumberList(value: string): string {
  return value
    .split(',')
    .map((part) => normalizeNumeric(part))
    .join(',');
}

const CANONICAL_HANDLED_KEYS: Record<string, true> = {
  ...PROJ_NOOP_KEYS,
  proj: true,
  zone: true,
  south: true,
  lat_0: true,
  lon_0: true,
  k: true,
  x_0: true,
  y_0: true,
  ellps: true,
  datum: true,
  towgs84: true,
  units: true,
  to_meter: true,
  axis: true,
};

function rawProjValue(raw: Map<string, string | null>, key: string): string | null {
  const value = raw.get(key);
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function rawProjFlag(raw: Map<string, string | null>, key: string): boolean {
  if (!raw.has(key)) return false;
  const value = raw.get(key);
  if (value === null || value === undefined) return true;
  const trimmed = value.trim().toLowerCase();
  return trimmed === '' || trimmed === 'true';
}

function putMethodParams(
  out: Map<string, string>,
  raw: Map<string, string | null>,
  proj: string,
): void {
  if (proj === 'utm') {
    const zone = rawProjValue(raw, 'zone');
    if (zone !== null) out.set('zone', normalizeNumeric(zone));
    if (rawProjFlag(raw, 'south')) out.set('south', '1');
  }
  for (const key of ['lat_0', 'lon_0', 'k', 'x_0', 'y_0']) {
    const value = rawProjValue(raw, key);
    if (value === null) continue;
    const numeric = normalizeNumeric(value);
    if (key === 'k' ? numeric !== '1' : numeric !== '0') out.set(key, numeric);
  }
  const axis = rawProjValue(raw, 'axis');
  if (axis !== null) out.set('axis', axis);
}

function putDatumParams(out: Map<string, string>, raw: Map<string, string | null>): void {
  const datum = rawProjValue(raw, 'datum');
  const ellps = rawProjValue(raw, 'ellps');
  if (datum === 'WGS84') {
    // +datum=WGS84 implies the WGS84 ellipsoid and a zero datum shift.
    out.set('ellps', 'WGS84');
  } else {
    out.set('ellps', ellps ?? 'WGS84');
    if (datum) out.set('datum', datum);
  }
  const towgs84 = rawProjValue(raw, 'towgs84');
  out.set('towgs84', towgs84 ? normalizeNumberList(towgs84) : '0,0,0');
}

function putUnitParams(out: Map<string, string>, raw: Map<string, string | null>): void {
  const units = rawProjValue(raw, 'units');
  const toMeter = rawProjValue(raw, 'to_meter');
  if (toMeter !== null) {
    const numeric = normalizeNumeric(toMeter);
    if (numeric !== '1') out.set('to_meter', numeric);
  } else if (units !== null && units !== 'm') {
    out.set('units', units);
  }
}

function canonicalProjParams(projString: string): Map<string, string> | null {
  const raw = new Map<string, string | null>();
  for (const p of parseProjParams(projString)) {
    raw.set(p.key === 'k_0' ? 'k' : p.key, p.value);
  }
  const proj = (raw.get('proj') ?? '').toLowerCase();
  if (!proj) return null;

  const out = new Map<string, string>();
  out.set('proj', proj);
  putMethodParams(out, raw, proj);
  putDatumParams(out, raw);
  putUnitParams(out, raw);
  for (const [key, value] of raw) {
    if (CANONICAL_HANDLED_KEYS[key]) continue;
    out.set(key, value === null ? '1' : value.trim());
  }
  return out;
}

/**
 * True when two PROJ.4 strings describe the same 2D ENU↔WGS84 transform.
 * Ignores text-only differences (parameter order, `+no_defs`, braces) and
 * equivalent defaults (`+datum=WGS84` vs `+ellps=WGS84`, `+units=m` vs
 * `+to_meter=1`, implicit `+k=1` / `+x_0=0` / `+y_0=0`).
 */
export function areProjectionsEquivalent(a: string, b: string): boolean {
  const cleanA = sanitizeProjString(a);
  const cleanB = sanitizeProjString(b);
  if (cleanA === cleanB) return true;
  const canonA = canonicalProjParams(cleanA);
  const canonB = canonicalProjParams(cleanB);
  if (!canonA || !canonB || canonA.size !== canonB.size) return false;
  for (const [key, value] of canonA) {
    if (canonB.get(key) !== value) return false;
  }
  return true;
}

export interface PointXY {
  x: number;
  y: number;
  z?: number;
}

export interface Projection {
  /** PROJ.4 string for the source CRS (after sanitization). */
  readonly projString: string;
  /** Convert source CRS (Apollo `PointENU` UTM meters) → WGS84 lon/lat degrees. */
  toLonLat(p: PointXY): PointXY;
  /** Convert source CRS → WGS84 lon/lat in place, avoiding an allocation per point. */
  toLonLatInto(p: PointXY): void;
  /** Convert WGS84 lon/lat degrees → source CRS (Apollo UTM meters). */
  fromLonLat(p: PointXY): PointXY;
}

function convertPoint(transform: Converter, p: PointXY): PointXY {
  const [x, y] = transform.forward([p.x, p.y]);
  return p.z === undefined ? { x, y } : { x, y, z: p.z };
}

/** Build a Projection from a PROJ.4 string (typically the value of Header.projection.proj). */
export function makeProjection(projString: string): Projection {
  const clean = sanitizeProjString(projString);
  const toWgs84 = proj4(clean, WGS84);
  const fromWgs84 = proj4(WGS84, clean);
  return {
    projString: clean,
    toLonLat: (p) => convertPoint(toWgs84, p),
    toLonLatInto: (p) => {
      const projected = convertPoint(toWgs84, p);
      p.x = projected.x;
      p.y = projected.y;
    },
    fromLonLat: (p) => convertPoint(fromWgs84, p),
  };
}

/**
 * Build a UTM PROJ string for a given zone and hemisphere.
 * Used as fallback when an imported map has no `header.projection` set.
 */
export function utmProjString(zone: number, hemisphere: 'N' | 'S' = 'N'): string {
  if (zone < 1 || zone > 60) throw new Error(`UTM zone out of range: ${zone}`);
  const south = hemisphere === 'S' ? ' +south' : '';
  return `+proj=utm +zone=${zone}${south} +ellps=WGS84 +datum=WGS84 +units=m +no_defs`;
}

export interface TmercProjOptions {
  lat0: number;
  lon0: number;
  k?: number;
  x0?: number;
  y0?: number;
  ellps?: string;
  datum?: string;
  units?: string;
}

/** Build a transverse-Mercator PROJ string (Apollo's borregas/garage style). */
export function tmercProjString(options: TmercProjOptions): string {
  const params: ProjParam[] = [
    { key: 'proj', value: 'tmerc' },
    { key: 'lat_0', value: String(options.lat0) },
    { key: 'lon_0', value: String(options.lon0) },
  ];
  if (options.k !== undefined) params.push({ key: 'k', value: String(options.k) });
  if (options.x0 !== undefined) params.push({ key: 'x_0', value: String(options.x0) });
  if (options.y0 !== undefined) params.push({ key: 'y_0', value: String(options.y0) });
  params.push({ key: 'ellps', value: options.ellps ?? 'WGS84' });
  params.push({ key: 'datum', value: options.datum ?? 'WGS84' });
  params.push({ key: 'units', value: options.units ?? 'm' });
  params.push({ key: 'no_defs', value: null });
  return formatProjParams(params);
}

/**
 * Infer UTM zone from a known longitude in degrees.
 * Each UTM zone covers 6° of longitude, starting at -180°.
 */
export function utmZoneFromLon(lonDeg: number): number {
  let lon = lonDeg;
  while (lon < -180) lon += 360;
  while (lon > 180) lon -= 360;
  return Math.min(60, Math.max(1, Math.floor((lon + 180) / 6) + 1));
}

/**
 * Convenience presets for common UTM zones encountered with Apollo maps.
 * (The zone cannot be inferred from `(x, y)` alone — UTM is per-zone local
 * coordinates, so the same easting/northing exists in every zone. Callers
 * must supply zone information from an external source, such as the user
 * pointing at the map's region or reading an existing PROJ string.)
 */
export const UTM_PRESETS = {
  sunnyvale: utmProjString(10, 'N'),
  beijing: utmProjString(50, 'N'),
  shanghai: utmProjString(51, 'N'),
  shenzhen: utmProjString(50, 'N'),
} as const;

export interface UtmProjMatch {
  zone: number;
  hemisphere: 'N' | 'S';
}

/** Parse a UTM PROJ.4 string into its zone/hemisphere, or null if not UTM. */
export function matchUtmProj(projString: string): UtmProjMatch | null {
  const clean = sanitizeProjString(projString);
  if (!/(?:^|\s)\+proj=utm(?:\s|$)/i.test(clean)) return null;
  const zoneMatch = /(?:^|\s)\+zone=(\d+)(?:\s|$)/i.exec(clean);
  if (!zoneMatch) return null;
  const zone = Number(zoneMatch[1]);
  if (!Number.isInteger(zone) || zone < 1 || zone > 60) return null;
  const hemisphere: 'N' | 'S' = /(?:^|\s)\+south(?:\s|$)/i.test(clean) ? 'S' : 'N';
  return { zone, hemisphere };
}

/** Compact label for status-bar/projection chips (full PROJ stays in title). */
export function describeProjection(projString: string): string {
  const clean = sanitizeProjString(projString);
  const utm = matchUtmProj(clean);
  if (utm) return `UTM ${utm.zone}${utm.hemisphere}`;
  const match = /(?:^|\s)\+proj=([^\s]+)/i.exec(clean);
  return match ? match[1]!.toUpperCase() : 'PROJ';
}

/**
 * Identity transverse-Mercator CRS for maps whose coordinates are plain local
 * ENU meters with no georeference (Apollo maps whose Header has no projection,
 * such as the hand-authored `*_V1.0` maps). Forward/inverse round-trips are
 * exact for the local extent; the map renders at the null island (0°, 0°)
 * because there is no geographic anchor to place it elsewhere.
 */
export const LOCAL_ENU_PROJ =
  '+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs';

/** True when `projString` describes the identity local-ENU CRS (modulo spelling). */
export function isLocalProjection(projString: string): boolean {
  return areProjectionsEquivalent(projString, LOCAL_ENU_PROJ);
}

/**
 * Coordinates whose |x| and |y| are both below this are treated as local
 * metric ENU rather than a global projected CRS (UTM eastings are ≥ 100 km).
 */
export const LOCAL_COORDINATE_LIMIT_M = 10_000;

/** True when every sample looks like local metric ENU (not UTM-scale). */
export function isLocalCoordinateSet(points: readonly PointXY[]): boolean {
  if (points.length === 0) return false;
  for (const p of points) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
    if (Math.abs(p.x) > LOCAL_COORDINATE_LIMIT_M) return false;
    if (Math.abs(p.y) > LOCAL_COORDINATE_LIMIT_M) return false;
  }
  return true;
}

export type HeaderlessProjectionReason = 'local-coordinates' | 'utm-default';

export interface HeaderlessProjectionSuggestion {
  projString: string;
  reason: HeaderlessProjectionReason;
}

/**
 * Default CRS heuristic for a map whose Header has no projection: small local
 * coordinates keep their meter values (identity local ENU); UTM-scale
 * coordinates fall back to the historical UTM 50N default. The user can still
 * override the pick in the projection dialog.
 */
export function suggestProjectionForHeaderlessMap(
  points: readonly PointXY[],
): HeaderlessProjectionSuggestion {
  if (isLocalCoordinateSet(points)) {
    return { projString: LOCAL_ENU_PROJ, reason: 'local-coordinates' };
  }
  return { projString: UTM_PRESETS.beijing, reason: 'utm-default' };
}

export interface ImportProjectionResolution {
  /** Projection to use when converting the map's ENU coordinates to lon/lat. */
  projString: string;
  /** Declared header projection that was replaced because it did not fit the data. */
  replacedDeclaredProjString?: string;
}

/** A tmerc map should sit near its own `+lat_0/+lon_0` origin. */
const TMERC_PLAUSIBLE_ORIGIN_DEG = 2;
/** A map re-interpreted in the UTM zone derived from its origin may span a zone. */
const UTM_PLAUSIBLE_ORIGIN_DEG = 3.5;

function longitudeDeltaDeg(a: number, b: number): number {
  let delta = a - b;
  while (delta > 180) delta -= 360;
  while (delta < -180) delta += 360;
  return delta;
}

function lonLatNearOrigin(
  points: readonly PointXY[],
  originLon: number,
  originLat: number,
  maxDeltaDeg: number,
): boolean {
  for (const p of points) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
    if (Math.abs(p.y) > 90 || Math.abs(p.x) > 180) return false;
    if (Math.abs(p.y - originLat) > maxDeltaDeg) return false;
    if (Math.abs(longitudeDeltaDeg(p.x, originLon)) > maxDeltaDeg) return false;
  }
  return true;
}

/**
 * Sanity-check a declared transverse-Mercator header projection against the
 * map's coordinates.
 *
 * Some Apollo maps declare a tmerc string whose origin matches the map's real
 * location but whose coordinates are actually UTM meters (the bundled `demo`
 * map: tmerc at lat 37.413/lon -122.013, coordinates (586392, 4140673)). Using
 * the declared tmerc places such a map thousands of kilometres away (demo lands
 * at -102.94°, 73.76° in Arctic Canada). When the declared tmerc yields a
 * lon/lat implausibly far from its own origin, but the coordinates decode
 * plausibly in the UTM zone implied by that origin, prefer the UTM zone
 * (demo → UTM 10N → Sunnyvale -122.0238°, 37.4088°).
 *
 * Non-tmerc projections, local-ENU projections, and maps with no sample points
 * are returned unchanged.
 */
export function resolveImportProjection(
  declaredProj: string,
  points: readonly PointXY[],
): ImportProjectionResolution {
  const clean = sanitizeProjString(declaredProj);
  if (points.length === 0) return { projString: clean };
  const params = parseProjParams(clean);
  const proj = (getProjParam(params, 'proj') ?? '').toLowerCase();
  if (proj !== 'tmerc' || isLocalProjection(clean)) return { projString: clean };

  const lat0 = Number(getProjParam(params, 'lat_0') ?? '0');
  const lon0 = Number(getProjParam(params, 'lon_0') ?? '0');
  if (!Number.isFinite(lat0) || !Number.isFinite(lon0)) return { projString: clean };

  let declaredLonLat: PointXY[];
  try {
    const declared = makeProjection(clean);
    declaredLonLat = points.map((p) => declared.toLonLat({ x: p.x, y: p.y }));
  } catch {
    return { projString: clean };
  }
  if (lonLatNearOrigin(declaredLonLat, lon0, lat0, TMERC_PLAUSIBLE_ORIGIN_DEG)) {
    return { projString: clean };
  }

  const candidate = utmProjString(utmZoneFromLon(lon0), lat0 >= 0 ? 'N' : 'S');
  try {
    const utm = makeProjection(candidate);
    const utmLonLat = points.map((p) => utm.toLonLat({ x: p.x, y: p.y }));
    if (lonLatNearOrigin(utmLonLat, lon0, lat0, UTM_PLAUSIBLE_ORIGIN_DEG)) {
      return { projString: candidate, replacedDeclaredProjString: clean };
    }
  } catch {
    // Fall through and trust the declared projection.
  }
  return { projString: clean };
}
