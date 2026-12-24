import { describe, expect, it } from 'vitest';
import { metersPerPixel } from '../mapScale';

describe('metersPerPixel', () => {
  it('halves for each zoom level at the equator', () => {
    const z10 = metersPerPixel(0, 10);
    expect(z10).toBeCloseTo(156543.03392 / 1024, 9);
    expect(metersPerPixel(0, 11)).toBeCloseTo(z10 / 2, 9);
    expect(metersPerPixel(0, 12)).toBeCloseTo(z10 / 4, 9);
  });

  it('shrinks with latitude by the Web Mercator cos factor', () => {
    const equator = metersPerPixel(0, 15);
    const lat60 = metersPerPixel(60, 15);
    expect(lat60).toBeCloseTo(equator * 0.5, 6);
    expect(lat60).toBeLessThan(equator);
  });

  it('returns a finite fallback for non-finite inputs', () => {
    expect(metersPerPixel(NaN, 10)).toBe(0);
    expect(metersPerPixel(30, NaN)).toBe(0);
    expect(metersPerPixel(Infinity, 10)).toBe(0);
    expect(metersPerPixel(0, Infinity)).toBe(0);
    expect(Number.isFinite(metersPerPixel(0, -2000))).toBe(true);
  });
});
