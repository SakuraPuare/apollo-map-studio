import { describe, expect, it } from 'vitest';
import { LOCAL_ENU_PROJ } from '@/io/proto/projection';
import {
  composeProjString,
  draftFromProj,
  initialProjDraft,
  projImpact,
  reduceProjDraft,
} from '../projPickerModel';

const UTM10 = '+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';
const UTM50 = '+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';
const TMERC =
  '+proj=tmerc +lat_0=37.413082 +lon_0=-122.013332 +k=0.9999999996 +ellps=WGS84 +no_defs';

describe('draftFromProj / composeProjString', () => {
  it('defaults to UTM 50N for a new map', () => {
    expect(composeProjString(initialProjDraft)).toEqual({ value: UTM50, valid: true });
    expect(composeProjString(draftFromProj(null)).value).toBe(UTM50);
  });

  it('round-trips an existing UTM string without changing it', () => {
    expect(composeProjString(draftFromProj(UTM10))).toEqual({ value: UTM10, valid: true });
  });

  it('round-trips an existing tmerc string and prefills core fields', () => {
    const draft = draftFromProj(TMERC);
    expect(draft.mode).toBe('tmerc');
    expect(draft.lat0).toBe('37.413082');
    expect(draft.lon0).toBe('-122.013332');
    expect(draft.k).toBe('0.9999999996');
    expect(composeProjString(draft)).toEqual({ value: TMERC, valid: true });
  });

  it('routes unknown projections to custom mode', () => {
    const custom = '+proj=merc +lon_0=120 +k=1 +datum=WGS84';
    const draft = draftFromProj(custom);
    expect(draft.mode).toBe('custom');
    expect(composeProjString(draft)).toEqual({ value: custom, valid: true });
  });

  it('maps identity local-ENU tmerc onto the local mode', () => {
    const draft = draftFromProj(LOCAL_ENU_PROJ);
    expect(draft.mode).toBe('local');
    expect(composeProjString(draft)).toEqual({ value: LOCAL_ENU_PROJ, valid: true });

    const shorthand = draftFromProj('+proj=tmerc +lat_0=0 +lon_0=0 +ellps=WGS84');
    expect(shorthand.mode).toBe('local');
    expect(composeProjString(shorthand).value).toBe(LOCAL_ENU_PROJ);
  });

  it('switches to local coordinates from another mode', () => {
    const draft = reduceProjDraft(initialProjDraft, { type: 'setMode', mode: 'local' });
    expect(composeProjString(draft)).toEqual({ value: LOCAL_ENU_PROJ, valid: true });
  });

  it('requires finite tmerc lat_0/lon_0 and optional numeric fields', () => {
    let draft = reduceProjDraft(initialProjDraft, { type: 'setMode', mode: 'tmerc' });
    expect(composeProjString(draft).valid).toBe(false);
    draft = reduceProjDraft(draft, { type: 'setField', field: 'lat0', value: '{37.4}' });
    draft = reduceProjDraft(draft, { type: 'setField', field: 'lon0', value: '-122.1' });
    expect(composeProjString(draft).valid).toBe(true);
    expect(composeProjString(draft).value).toContain('+lat_0=37.4 +lon_0=-122.1');
    draft = reduceProjDraft(draft, { type: 'setField', field: 'k', value: 'abc' });
    expect(composeProjString(draft).valid).toBe(false);
  });

  it('updates UTM zone and hemisphere via reducer', () => {
    let draft = reduceProjDraft(initialProjDraft, { type: 'setZone', zone: 33 });
    draft = reduceProjDraft(draft, { type: 'setHemisphere', hemisphere: 'S' });
    expect(composeProjString(draft).value).toContain('+zone=33 +south');
    draft = reduceProjDraft(draft, { type: 'setZone', zone: 61 });
    expect(composeProjString(draft).valid).toBe(false);
  });
});

describe('projImpact', () => {
  it('is only computed for switch mode', () => {
    expect(projImpact('import', UTM50, { value: UTM10, valid: true })).toBeNull();
    expect(projImpact('switch', null, { value: UTM10, valid: true })).toBeNull();
    expect(projImpact('switch', UTM50, { value: '', valid: false })).toBeNull();
  });

  it('classifies unchanged, equivalent, and reprojecting switches', () => {
    expect(projImpact('switch', UTM50, { value: UTM50, valid: true })).toBe('none');
    expect(
      projImpact('switch', UTM50, {
        value: '+proj=utm +zone=50 +ellps=WGS84 +units=m',
        valid: true,
      }),
    ).toBe('metadata');
    expect(projImpact('switch', UTM50, { value: UTM10, valid: true })).toBe('reproject');
  });
});
