import { describe, expect, it } from 'vitest';
import { applyBlankHeaderPatch, applyHeaderPatch, pickEditableHeaderPatch } from '../headerPatch';

describe('applyHeaderPatch', () => {
  it('encodes textual metadata and preserves projection and bounds', () => {
    const map: Record<string, unknown> = {
      header: {
        projection: { proj: '+proj=utm +zone=10' },
        left: 1,
        right: 2,
      },
    };

    applyHeaderPatch(map, {
      version: '2.0',
      date: '2026-12-24',
      district: 'sunnyvale',
      rev_major: '3',
      vendor: '',
    });

    const header = map.header as Record<string, unknown>;
    expect(new TextDecoder().decode(header.version as Uint8Array)).toBe('2.0');
    expect(new TextDecoder().decode(header.date as Uint8Array)).toBe('2026-12-24');
    expect(new TextDecoder().decode(header.district as Uint8Array)).toBe('sunnyvale');
    expect(new TextDecoder().decode(header.rev_major as Uint8Array)).toBe('3');
    expect(header.vendor).toBeUndefined();
    expect(header.projection).toEqual({ proj: '+proj=utm +zone=10' });
    expect(header.left).toBe(1);
    expect(header.right).toBe(2);
  });

  it('creates a header when the raw map has none', () => {
    const map: Record<string, unknown> = {};
    applyHeaderPatch(map, { generation: 'manual' });
    const header = map.header as Record<string, unknown>;
    expect(new TextDecoder().decode(header.generation as Uint8Array)).toBe('manual');
  });

  it('leaves unknown header fields untouched and keeps absent fields absent', () => {
    const map: Record<string, unknown> = {
      header: {
        version: new TextEncoder().encode('1'),
        projection: { proj: '+proj=utm +zone=10', extra: 'keep' },
        custom_extension: { flag: true },
      },
    };
    const patch = pickEditableHeaderPatch(map.header as Record<string, unknown>);
    expect(patch).toEqual({
      version: new TextEncoder().encode('1'),
      projection: { proj: '+proj=utm +zone=10', extra: 'keep' },
    });

    applyHeaderPatch(map, patch);
    const header = map.header as Record<string, unknown>;
    expect(header.projection).toEqual({ proj: '+proj=utm +zone=10', extra: 'keep' });
    expect(header.custom_extension).toEqual({ flag: true });
    expect(header.left).toBeUndefined();
    expect(header.version).toBeInstanceOf(Uint8Array);
  });

  it('does not create a header when there is no patch and the map has none', () => {
    const map: Record<string, unknown> = { lane: [] };
    applyHeaderPatch(map, null);
    expect(map.header).toBeUndefined();
  });

  it('picks projection and finite bounds alongside textual fields', () => {
    const patch = pickEditableHeaderPatch({
      projection: { proj: '+proj=utm +zone=10' },
      left: 1.5,
      top: 2,
      right: Number.NaN,
      bottom: 4,
    });
    expect(patch).toEqual({
      projection: { proj: '+proj=utm +zone=10' },
      left: 1.5,
      top: 2,
      bottom: 4,
    });
  });

  it('drops projection and bounds for imported-map patches', () => {
    const patch = pickEditableHeaderPatch(
      {
        version: '1',
        projection: { proj: '+proj=utm +zone=10' },
        left: 1,
        top: 2,
        right: 3,
        bottom: 4,
      },
      { includeProjectionAndBounds: false },
    );
    expect(patch).toEqual({ version: '1' });
  });

  it('applies projection and bounds carried by created/blank export patches', () => {
    const map: Record<string, unknown> = {
      header: { projection: { proj: '+proj=old', extra: 'keep' }, custom_extension: true },
    };

    applyHeaderPatch(map, {
      projection: { proj: '+proj=utm +zone=10' },
      left: 10,
      bottom: 20,
    });

    const header = map.header as Record<string, unknown>;
    expect(header.projection).toEqual({ proj: '+proj=utm +zone=10' });
    expect(header.left).toBe(10);
    expect(header.bottom).toBe(20);
    expect(header.custom_extension).toBe(true);
  });
});

describe('applyBlankHeaderPatch', () => {
  it('writes exactly the explicit fields and drops stale projection/bounds', () => {
    const map: Record<string, unknown> = {
      header: {
        projection: { proj: '+proj=stale' },
        left: 9,
        bottom: 9,
        custom_extension: { keep: false },
      },
    };

    applyBlankHeaderPatch(map, {
      version: '1.0',
      projection: { proj: '+proj=utm +zone=10' },
      left: 100,
      top: 200,
      right: 300,
      bottom: 400,
    });

    const header = map.header as Record<string, unknown>;
    expect(new TextDecoder().decode(header.version as Uint8Array)).toBe('1.0');
    expect(header.projection).toEqual({ proj: '+proj=utm +zone=10' });
    expect(header.left).toBe(100);
    expect(header.top).toBe(200);
    expect(header.right).toBe(300);
    expect(header.bottom).toBe(400);
    expect(header.custom_extension).toBeUndefined();
  });

  it('keeps projection/bounds absent when the patch omits them', () => {
    const map: Record<string, unknown> = {
      header: { projection: { proj: '+proj=stale' }, left: 1, top: 2, right: 3, bottom: 4 },
    };

    applyBlankHeaderPatch(map, { date: '2026-12-26' });

    const header = map.header as Record<string, unknown>;
    expect(new TextDecoder().decode(header.date as Uint8Array)).toBe('2026-12-26');
    expect(header.projection).toBeUndefined();
    expect(header.left).toBeUndefined();
    expect(header.top).toBeUndefined();
    expect(header.right).toBeUndefined();
    expect(header.bottom).toBeUndefined();
  });

  it('removes the header entirely when the patch is empty or null', () => {
    const map: Record<string, unknown> = { header: { left: 1 }, lane: [] };
    applyBlankHeaderPatch(map, null);
    expect(map.header).toBeUndefined();
    expect(map.lane).toEqual([]);

    map.header = { left: 1 };
    applyBlankHeaderPatch(map, {});
    expect(map.header).toBeUndefined();
  });
});
