import { describe, expect, it } from 'vitest';
import { applyHeaderPatch, pickEditableHeaderPatch } from '../headerPatch';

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
    expect(patch).toEqual({ version: new TextEncoder().encode('1') });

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
});
