import {
  areProjectionsEquivalent,
  formatProjParams,
  getProjParam,
  isLocalProjection,
  LOCAL_ENU_PROJ,
  parseProjParams,
  sanitizeProjString,
  suggestProjectionForHeaderlessMap,
  utmProjString,
  utmZoneFromLon,
  type PointXY,
  type ProjParam,
} from '@/io/proto/projection';
import { getEditPoints } from '@/core/entityOps';
import type { ProjDialogSuggestionReason } from '@/stores/projDialogStore';
import type { MapEntity } from '@/types/entities';

export type ProjMode = 'local' | 'utm' | 'tmerc' | 'custom';

export type ProjTextField =
  'lat0' | 'lon0' | 'k' | 'x0' | 'y0' | 'ellps' | 'datum' | 'units' | 'custom';

export interface ProjDraft {
  mode: ProjMode;
  zone: number;
  hemisphere: 'N' | 'S';
  lat0: string;
  lon0: string;
  k: string;
  x0: string;
  y0: string;
  ellps: string;
  datum: string;
  units: string;
  custom: string;
}

export type ProjDraftAction =
  | { type: 'replace'; state: ProjDraft }
  | { type: 'setMode'; mode: ProjMode }
  | { type: 'setField'; field: ProjTextField; value: string }
  | { type: 'setZone'; zone: number }
  | { type: 'setHemisphere'; hemisphere: 'N' | 'S' };

export type ProjectionImpact = 'none' | 'metadata' | 'reproject';

export const initialProjDraft: ProjDraft = {
  mode: 'utm',
  zone: 50,
  hemisphere: 'N',
  lat0: '',
  lon0: '',
  k: '',
  x0: '',
  y0: '',
  ellps: 'WGS84',
  datum: 'WGS84',
  units: 'm',
  custom: '',
};

function utmDraftFromParams(base: ProjDraft, params: readonly ProjParam[]): ProjDraft {
  const zoneParam = getProjParam(params, 'zone');
  const zoneNumber = zoneParam === null ? Number.NaN : Number(zoneParam);
  const zone =
    Number.isInteger(zoneNumber) && zoneNumber >= 1 && zoneNumber <= 60 ? zoneNumber : 50;
  const south = params.some(
    (p) =>
      p.key === 'south' &&
      (p.value === null || p.value.trim() === '' || p.value.trim().toLowerCase() === 'true'),
  );
  return { ...base, mode: 'utm', zone, hemisphere: south ? 'S' : 'N' };
}

function tmercDraftFromParams(base: ProjDraft, params: readonly ProjParam[]): ProjDraft {
  return {
    ...base,
    mode: 'tmerc',
    lat0: getProjParam(params, 'lat_0') ?? '',
    lon0: getProjParam(params, 'lon_0') ?? '',
    k: getProjParam(params, 'k') ?? getProjParam(params, 'k_0') ?? '',
    x0: getProjParam(params, 'x_0') ?? '',
    y0: getProjParam(params, 'y_0') ?? '',
  };
}

export function draftFromProj(projString: string | null): ProjDraft {
  if (!projString) return initialProjDraft;
  const clean = sanitizeProjString(projString);
  const params = parseProjParams(clean);
  const proj = (getProjParam(params, 'proj') ?? '').toLowerCase();
  const base: ProjDraft = {
    ...initialProjDraft,
    ellps: getProjParam(params, 'ellps') ?? '',
    datum: getProjParam(params, 'datum') ?? '',
    units: getProjParam(params, 'units') ?? '',
    custom: clean,
  };
  if (proj === 'utm') return utmDraftFromParams(base, params);
  if (proj === 'tmerc') {
    if (isLocalProjection(clean)) return { ...base, mode: 'local' };
    return tmercDraftFromParams(base, params);
  }
  return { ...base, mode: 'custom' };
}

export function reduceProjDraft(state: ProjDraft, action: ProjDraftAction): ProjDraft {
  switch (action.type) {
    case 'replace':
      return action.state;
    case 'setMode':
      return { ...state, mode: action.mode };
    case 'setField':
      return { ...state, [action.field]: action.value };
    case 'setZone':
      return { ...state, zone: action.zone };
    case 'setHemisphere':
      return { ...state, hemisphere: action.hemisphere };
  }
}

function pushCommonParams(params: ProjParam[], draft: ProjDraft): void {
  const ellps = sanitizeProjString(draft.ellps).trim();
  if (ellps) params.push({ key: 'ellps', value: ellps });
  const datum = sanitizeProjString(draft.datum).trim();
  if (datum) params.push({ key: 'datum', value: datum });
  const units = sanitizeProjString(draft.units).trim();
  if (units) params.push({ key: 'units', value: units });
}

function composeUtmString(draft: ProjDraft): { value: string; valid: boolean } {
  const zoneValid = Number.isInteger(draft.zone) && draft.zone >= 1 && draft.zone <= 60;
  const params: ProjParam[] = [
    { key: 'proj', value: 'utm' },
    { key: 'zone', value: String(draft.zone) },
  ];
  if (draft.hemisphere === 'S') params.push({ key: 'south', value: null });
  pushCommonParams(params, draft);
  params.push({ key: 'no_defs', value: null });
  return { value: formatProjParams(params), valid: zoneValid };
}

function composeTmercString(draft: ProjDraft): { value: string; valid: boolean } {
  const lat0 = sanitizeProjString(draft.lat0).trim();
  const lon0 = sanitizeProjString(draft.lon0).trim();
  const k = sanitizeProjString(draft.k).trim();
  const x0 = sanitizeProjString(draft.x0).trim();
  const y0 = sanitizeProjString(draft.y0).trim();
  const latValid = lat0.length > 0 && Number.isFinite(Number(lat0));
  const lonValid = lon0.length > 0 && Number.isFinite(Number(lon0));
  const optionalValid = [k, x0, y0].every((v) => v.length === 0 || Number.isFinite(Number(v)));
  const params: ProjParam[] = [{ key: 'proj', value: 'tmerc' }];
  if (lat0) params.push({ key: 'lat_0', value: lat0 });
  if (lon0) params.push({ key: 'lon_0', value: lon0 });
  if (k) params.push({ key: 'k', value: k });
  if (x0) params.push({ key: 'x_0', value: x0 });
  if (y0) params.push({ key: 'y_0', value: y0 });
  pushCommonParams(params, draft);
  params.push({ key: 'no_defs', value: null });
  return { value: formatProjParams(params), valid: latValid && lonValid && optionalValid };
}

/** Build the resolved PROJ string from only the fields visible for the active method. */
export function composeProjString(draft: ProjDraft): { value: string; valid: boolean } {
  if (draft.mode === 'local') return { value: LOCAL_ENU_PROJ, valid: true };
  if (draft.mode === 'custom') {
    const value = sanitizeProjString(draft.custom);
    return { value, valid: value.length > 0 };
  }
  return draft.mode === 'utm' ? composeUtmString(draft) : composeTmercString(draft);
}

export interface ExportProjectionSuggestion {
  projString: string;
  reason: ProjDialogSuggestionReason;
}

// Editor entities store WGS84 lon/lat; the header-less CRS heuristic expects
// projected ENU meters, so scale degrees to approximate meters before checking
// the local-ENU extent.
const APPROX_METERS_PER_DEGREE_LAT = 110_540;
const APPROX_METERS_PER_DEGREE_LON = 111_320;
const EXPORT_PROJECTION_SAMPLE_LIMIT = 64;

function sampleEntityLonLatPoints(entities: readonly MapEntity[]): PointXY[] {
  const points: PointXY[] = [];
  for (const entity of entities) {
    if (points.length >= EXPORT_PROJECTION_SAMPLE_LIMIT) break;
    for (const point of getEditPoints(entity)) {
      if (points.length >= EXPORT_PROJECTION_SAMPLE_LIMIT) break;
      if (Number.isFinite(point.x) && Number.isFinite(point.y)) {
        points.push({ x: point.x, y: point.y });
      }
    }
  }
  return points;
}

/**
 * Default CRS suggestion for a created (header-less) map on its first export.
 * Local-ENU maps keep the identity local CRS; georeferenced maps get the UTM
 * zone implied by their sampled location instead of the historical UTM 50N.
 */
export function suggestProjectionForExport(
  entities: readonly MapEntity[],
): ExportProjectionSuggestion {
  const samples = sampleEntityLonLatPoints(entities);
  const approximateMeters = samples.map((point) => ({
    x: point.x * APPROX_METERS_PER_DEGREE_LON,
    y: point.y * APPROX_METERS_PER_DEGREE_LAT,
  }));
  const base = suggestProjectionForHeaderlessMap(approximateMeters);
  if (base.reason === 'local-coordinates' || samples.length === 0) return base;
  let lon = 0;
  let lat = 0;
  for (const point of samples) {
    lon += point.x;
    lat += point.y;
  }
  lon /= samples.length;
  lat /= samples.length;
  return {
    projString: utmProjString(utmZoneFromLon(lon), lat >= 0 ? 'N' : 'S'),
    reason: 'utm-zone',
  };
}

export function projImpact(
  purpose: 'import' | 'switch',
  initialValue: string | null,
  computed: { value: string; valid: boolean },
): ProjectionImpact | null {
  if (purpose !== 'switch' || !initialValue || !computed.valid) return null;
  const initial = sanitizeProjString(initialValue);
  if (computed.value === initial) return 'none';
  return areProjectionsEquivalent(initial, computed.value) ? 'metadata' : 'reproject';
}
