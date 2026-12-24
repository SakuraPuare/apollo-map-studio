import { describe, it, expect } from 'vitest';
import {
  areProjectionsEquivalent,
  formatProjParams,
  getProjParam,
  makeProjection,
  parseProjParams,
  sanitizeProjString,
  tmercProjString,
  utmProjString,
  utmZoneFromLon,
  UTM_PRESETS,
} from '../projection';

describe('sanitizeProjString', () => {
  it('strips Apollo template braces around numeric values', () => {
    const dirty =
      '+proj=tmerc +lat_0={37.413082} +lon_0={-122.013332} +k={0.9999999996} +ellps=WGS84 +no_defs';
    const clean = sanitizeProjString(dirty);
    expect(clean).toBe(
      '+proj=tmerc +lat_0=37.413082 +lon_0=-122.013332 +k=0.9999999996 +ellps=WGS84 +no_defs',
    );
  });

  it('passes through clean PROJ strings unchanged', () => {
    const s = '+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';
    expect(sanitizeProjString(s)).toBe(s);
  });

  it('trims whitespace', () => {
    expect(sanitizeProjString('  +proj=utm +zone=50 +ellps=WGS84 +no_defs  ')).toBe(
      '+proj=utm +zone=50 +ellps=WGS84 +no_defs',
    );
  });
});

describe('utmZoneFromLon', () => {
  it('Sunnyvale CA (lon=-122) → zone 10', () => {
    expect(utmZoneFromLon(-122.013332)).toBe(10);
  });
  it('Beijing (lon=116) → zone 50', () => {
    expect(utmZoneFromLon(116.4)).toBe(50);
  });
  it('Shanghai (lon=121) → zone 51', () => {
    expect(utmZoneFromLon(121.5)).toBe(51);
  });
  it('Greenwich (lon=0) → zone 31', () => {
    expect(utmZoneFromLon(0)).toBe(31);
  });
});

describe('makeProjection (Apollo borregas — UTM 10N)', () => {
  const projString = '+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';

  it('round-trips an ENU point through lon/lat', () => {
    const proj = makeProjection(projString);
    const enu = { x: 586392.84003, y: 4140673.01232, z: 0 };
    const ll = proj.toLonLat(enu);
    // Borregas is in Sunnyvale, CA: ~lon=-122, lat=37.41
    expect(ll.x).toBeGreaterThan(-122.5);
    expect(ll.x).toBeLessThan(-121.5);
    expect(ll.y).toBeGreaterThan(37);
    expect(ll.y).toBeLessThan(38);

    const back = proj.fromLonLat(ll);
    expect(back.x).toBeCloseTo(enu.x, 4);
    expect(back.y).toBeCloseTo(enu.y, 4);
  });

  it('preserves z when provided', () => {
    const proj = makeProjection(projString);
    const ll = proj.toLonLat({ x: 586392.84003, y: 4140673.01232, z: 12.5 });
    expect(ll.z).toBe(12.5);
  });

  it('projects coordinates in place without dropping z', () => {
    const proj = makeProjection(projString);
    const expected = proj.toLonLat({ x: 586392.84003, y: 4140673.01232, z: 12.5 });
    const point = { x: 586392.84003, y: 4140673.01232, z: 12.5 };

    proj.toLonLatInto(point);

    expect(point.x).toBeCloseTo(expected.x, 12);
    expect(point.y).toBeCloseTo(expected.y, 12);
    expect(point.z).toBe(12.5);
  });
});

describe('makeProjection (sanitizes Apollo demo PROJ string with braces)', () => {
  it('decodes the demo/base_map.txt PROJ string', () => {
    const dirty =
      '+proj=tmerc +lat_0={37.413082} +lon_0={-122.013332} +k={0.9999999996} +ellps=WGS84 +no_defs';
    const proj = makeProjection(dirty);
    // Origin (0,0) in this projection should be near the lat_0/lon_0 anchor.
    const ll = proj.toLonLat({ x: 0, y: 0 });
    expect(ll.x).toBeCloseTo(-122.013332, 3);
    expect(ll.y).toBeCloseTo(37.413082, 3);
  });
});

describe('UTM_PRESETS', () => {
  it('exposes ready-to-use PROJ strings for common Apollo regions', () => {
    expect(UTM_PRESETS.sunnyvale).toContain('+zone=10');
    expect(UTM_PRESETS.beijing).toContain('+zone=50');
    expect(UTM_PRESETS.shanghai).toContain('+zone=51');
  });

  it('Sunnyvale preset round-trips a known borregas ENU point', () => {
    const proj = makeProjection(UTM_PRESETS.sunnyvale);
    const ll = proj.toLonLat({ x: 586392.84003, y: 4140673.01232 });
    expect(ll.x).toBeCloseTo(-122.013, 1);
    expect(ll.y).toBeCloseTo(37.41, 1);
  });

  it('Beijing preset round-trips the user-sample ENU point', () => {
    const proj = makeProjection(UTM_PRESETS.beijing);
    const ll = proj.toLonLat({ x: 423529.538, y: 4438473.0332 });
    expect(ll.x).toBeCloseTo(116.103, 1);
    expect(ll.y).toBeCloseTo(40.093, 1);
  });
});

describe('utmProjString', () => {
  it('builds a valid PROJ string for zone 10N', () => {
    expect(utmProjString(10, 'N')).toContain('+zone=10');
    expect(utmProjString(10, 'N')).not.toContain('+south');
  });
  it('adds +south for southern hemisphere', () => {
    expect(utmProjString(50, 'S')).toContain('+south');
  });
  it('rejects out-of-range zones', () => {
    expect(() => utmProjString(0)).toThrow();
    expect(() => utmProjString(61)).toThrow();
  });
});

describe('parseProjParams / formatProjParams', () => {
  it('parses key/value params and flags, last duplicate wins on lookup', () => {
    const params = parseProjParams('+proj=utm +zone={10} +south +ellps=WGS84 +zone=11 +no_defs');
    expect(params[0]).toEqual({ key: 'proj', value: 'utm' });
    expect(params[2]).toEqual({ key: 'south', value: null });
    expect(getProjParam(params, 'zone')).toBe('11');
    expect(getProjParam(params, 'south')).toBeNull();
    expect(getProjParam(params, 'missing')).toBeNull();
  });

  it('round-trips flags and sanitized values', () => {
    const params = parseProjParams(
      '+proj=tmerc +lat_0={37.413082} +lon_0=-122.013332 +k=1 +no_defs',
    );
    expect(formatProjParams(params)).toBe(
      '+proj=tmerc +lat_0=37.413082 +lon_0=-122.013332 +k=1 +no_defs',
    );
    expect(
      formatProjParams([
        { key: 'proj', value: 'utm' },
        { key: 'south', value: null },
      ]),
    ).toBe('+proj=utm +south');
  });
});

describe('tmercProjString', () => {
  it('builds a transverse-Mercator string and anchors (0,0) at lat_0/lon_0', () => {
    const projString = tmercProjString({
      lat0: 37.413082,
      lon0: -122.013332,
      k: 0.9999999996,
    });
    expect(projString).toBe(
      '+proj=tmerc +lat_0=37.413082 +lon_0=-122.013332 +k=0.9999999996 +ellps=WGS84 +datum=WGS84 +units=m +no_defs',
    );
    const ll = makeProjection(projString).toLonLat({ x: 0, y: 0 });
    expect(ll.x).toBeCloseTo(-122.013332, 6);
    expect(ll.y).toBeCloseTo(37.413082, 6);
  });

  it('includes optional false origin offsets only when provided', () => {
    expect(tmercProjString({ lat0: 0, lon0: 0, x0: 100, y0: 200 })).toContain('+x_0=100 +y_0=200');
    expect(tmercProjString({ lat0: 0, lon0: 0 })).not.toContain('+x_0=');
  });
});

describe('areProjectionsEquivalent', () => {
  const utm10 = '+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';

  it('ignores parameter order, braces, +no_defs and +type=crs', () => {
    expect(areProjectionsEquivalent(utm10, utm10)).toBe(true);
    expect(
      areProjectionsEquivalent(
        utm10,
        '+type=crs +units=m +datum=WGS84 +ellps=WGS84 +zone={10} +proj=utm',
      ),
    ).toBe(true);
  });

  it('treats equivalent defaults as the same transform', () => {
    expect(areProjectionsEquivalent(utm10, '+proj=utm +zone=10')).toBe(true);
    expect(areProjectionsEquivalent(utm10, '+proj=utm +zone=10 +datum=WGS84 +units=m')).toBe(true);
    expect(areProjectionsEquivalent(utm10, '+proj=utm +zone=10 +ellps=WGS84 +to_meter=1')).toBe(
      true,
    );
    expect(
      areProjectionsEquivalent(
        '+proj=tmerc +lat_0=37 +lon_0=-122 +x_0=0 +y_0=0 +k=1',
        '+proj=tmerc +lat_0=37 +lon_0=-122',
      ),
    ).toBe(true);
  });

  it('detects real transform changes', () => {
    expect(areProjectionsEquivalent(utm10, '+proj=utm +zone=50 +ellps=WGS84 +units=m')).toBe(false);
    expect(areProjectionsEquivalent(utm10, '+proj=utm +zone=10 +south +ellps=WGS84 +units=m')).toBe(
      false,
    );
    expect(areProjectionsEquivalent(utm10, '+proj=utm +zone=10 +ellps=GRS80 +units=m')).toBe(false);
    expect(
      areProjectionsEquivalent(
        '+proj=tmerc +lat_0=37 +lon_0=-122',
        '+proj=tmerc +lat_0=38 +lon_0=-122',
      ),
    ).toBe(false);
    expect(areProjectionsEquivalent(utm10, '+proj=tmerc +lat_0=37 +lon_0=-122')).toBe(false);
  });
});
