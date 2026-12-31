import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import type { ApolloMapHeader, ApolloMapImportInfo } from '@/types/apollo';
import { MapMetadataForm } from '../MapMetadataForm';

function resetApolloMapStore() {
  useApolloMapStore.setState({
    header: null,
    bounds: null,
    info: null,
    lastError: null,
    includeEditorMeta: true,
  });
}

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function importInfo(overrides: Partial<ApolloMapImportInfo> = {}): ApolloMapImportInfo {
  return {
    source: 'imported',
    filename: 'apollo_map.bin',
    counts: { road: 2 },
    projString: '+proj=utm +zone=10',
    importedAt: Date.UTC(2024, 0, 2, 3, 4, 5),
    ...overrides,
  };
}

beforeEach(() => {
  resetApolloMapStore();
  mockClientStoreSnapshot();
});

afterEach(() => {
  vi.restoreAllMocks();
  resetApolloMapStore();
});

describe('MapMetadataForm SSR rendering', () => {
  it('renders the no-import notice when metadata is absent', () => {
    const html = renderToStaticMarkup(<MapMetadataForm />);

    expect(html).toContain('Import an Apollo map');
    expect(html).not.toContain('Source Info');
  });

  it('renders header and bounds edit controls in a blank workspace', () => {
    const html = renderToStaticMarkup(<MapMetadataForm />);

    expect(html).toContain('Edit Header Info');
    expect(html).toContain('Edit Map Bounds');
    expect(html).toContain('data-testid="metadata-header-projection"');
    expect(html).toContain('data-testid="metadata-bounds-left"');
    expect(html).toContain('data-testid="metadata-bounds-bottom"');
  });

  it('renders source info, editable header text, and read-only bounds for imported maps', () => {
    const header: ApolloMapHeader = {
      version: new TextEncoder().encode('v1.5'),
      date: '2026-06-08',
      district: 'sunnyvale',
      generation: 42,
      revMajor: '9',
      revMinor: new TextEncoder().encode('3'),
      vendor: 'Apollo',
      projection: { proj: new TextEncoder().encode('+proj=tmerc') },
      left: '116.125',
      top: 39.75,
      right: '116.5',
      bottom: 39.125,
    };
    useApolloMapStore.getState().setImported(importInfo(), null, header);

    const html = renderToStaticMarkup(<MapMetadataForm />);

    expect(html).toContain('@container');
    expect(html).toContain('@min-[200px]:flex-row');
    expect(html).toContain('max-w-40');
    expect(html).toContain('Source Info');
    expect(html).toContain('apollo_map.bin');
    expect(html).toContain('+proj=utm +zone=10');
    expect(html).toContain('metadata-edit-projection');
    expect(html).toContain('Edit Header Info');
    expect(html).toContain('Map Bounds');
    expect(html).not.toContain('Edit Map Bounds');
    expect(html).toContain('data-testid="metadata-header-version"');
    expect(html).toContain('data-testid="metadata-header-date"');
    expect(html).toContain('value="2026-06-08"');
    expect(html).toContain('value="sunnyvale"');
    expect(html).toContain('value="42"');
    expect(html).toContain('value="9"');
    expect(html).toContain('value="3"');
    expect(html).toContain('value="v1.5"');
    expect(html).toContain('116.125000');
    expect(html).toContain('39.750000');
    expect(html).toContain('116.500000');
    expect(html).toContain('39.125000');
    expect(html).not.toContain('data-testid="metadata-header-projection"');
    expect(html).not.toContain('data-testid="metadata-bounds-left"');
  });

  it('prefers snake-case revisions and formats missing or invalid bounds as dashes', () => {
    const header: ApolloMapHeader = {
      version: '',
      date: null,
      district: undefined,
      generation: { source: 'test' },
      rev_major: 'snake-major',
      revMajor: 'camel-major',
      rev_minor: 'snake-minor',
      revMinor: 'camel-minor',
      projection: null,
      left: '',
      top: Number.POSITIVE_INFINITY,
      right: 'not-a-number',
      bottom: null,
    };
    useApolloMapStore
      .getState()
      .setImported(importInfo({ filename: 'empty.pb.txt' }), null, header);

    const html = renderToStaticMarkup(<MapMetadataForm />);

    expect(html).toContain('empty.pb.txt');
    expect(html).toContain('value="snake-major"');
    expect(html).toContain('value="snake-minor"');
    expect(html).not.toContain('camel-major');
    expect(html).not.toContain('camel-minor');
    expect(html).toContain('[object Object]');
    expect((html.match(/>—</g) ?? []).length).toBe(4);
  });

  it('falls back to a dash when byte decoding throws', () => {
    const decode = vi.spyOn(TextDecoder.prototype, 'decode').mockImplementation(() => {
      throw new TypeError('bad bytes');
    });

    useApolloMapStore.getState().setImported(importInfo(), null, {
      version: new Uint8Array([0xff]),
      projection: { proj: new Uint8Array([0xff]) },
    });

    const html = renderToStaticMarkup(<MapMetadataForm />);

    expect(decode).toHaveBeenCalled();
    expect(html).toContain('data-testid="metadata-header-version"');
    expect((html.match(/>—</g) ?? []).length).toBe(4);
  });

  it('writes created-map header bounds and projection and syncs the coordinate projection', () => {
    useApolloMapStore.getState().setImported(importInfo({ source: 'created' }), null, {
      projection: { proj: '+proj=utm +zone=10', other: 'keep' },
      left: 1,
    });
    const store = useApolloMapStore.getState();
    store.updateHeaderField('left', 116.25);
    store.updateHeaderField('top', 39.75);
    store.updateHeaderField('right', 116.5);
    store.updateHeaderField('bottom', 39.125);
    store.updateHeaderField('projection', '+proj=tmerc +lat_0=37.5');

    const header = useApolloMapStore.getState().header!;
    expect(header.left).toBe(116.25);
    expect(header.top).toBe(39.75);
    expect(header.right).toBe(116.5);
    expect(header.bottom).toBe(39.125);
    expect(typeof header.left).toBe('number');
    expect(header.projection).toEqual({ proj: '+proj=tmerc +lat_0=37.5', other: 'keep' });
    expect(useApolloMapStore.getState().info!.projString).toBe('+proj=tmerc +lat_0=37.5');

    store.updateHeaderField('left', '');
    expect('left' in useApolloMapStore.getState().header!).toBe(false);
    store.updateHeaderField('left', Number.NaN);
    expect('left' in useApolloMapStore.getState().header!).toBe(false);
    store.updateHeaderField('projection', '');
    expect(useApolloMapStore.getState().header!.projection).toEqual({ other: 'keep' });
    expect(useApolloMapStore.getState().info!.projString).toBe('+proj=tmerc +lat_0=37.5');
  });

  it('ignores projection and bounds edits on imported maps while keeping header text editable', () => {
    useApolloMapStore.getState().setImported(importInfo(), null, {
      projection: { proj: '+proj=utm +zone=10' },
      left: 1,
    });
    const store = useApolloMapStore.getState();
    store.updateHeaderField('left', 116.25);
    store.updateHeaderField('projection', '+proj=tmerc +lat_0=37.5');
    store.updateHeaderField('version', 'v2');

    const state = useApolloMapStore.getState();
    expect(state.header!.left).toBe(1);
    expect(state.header!.projection).toEqual({ proj: '+proj=utm +zone=10' });
    expect(state.header!.version).toBe('v2');
    expect(state.info!.projString).toBe('+proj=utm +zone=10');
  });

  it('renders editable bounds and projection inputs for created maps with stable testids', () => {
    useApolloMapStore.getState().setImported(importInfo({ source: 'created' }), null, {
      projection: { proj: '+proj=utm +zone=10' },
      left: 116.125,
      top: 39.75,
      right: 116.5,
      bottom: 39.125,
    });

    const html = renderToStaticMarkup(<MapMetadataForm />);

    expect(html).toContain('data-testid="metadata-bounds-left"');
    expect(html).toContain('data-testid="metadata-bounds-top"');
    expect(html).toContain('data-testid="metadata-bounds-right"');
    expect(html).toContain('data-testid="metadata-bounds-bottom"');
    expect(html).toContain('value="116.125"');
    expect(html).toContain('value="39.75"');
    expect(html).toContain('data-testid="metadata-header-projection"');
    expect(html).toContain('value="+proj=utm +zone=10"');
    expect(html).toContain('Edit Map Bounds');
  });

  it('toggles editor metadata inclusion in the export with default true', () => {
    expect(useApolloMapStore.getState().includeEditorMeta).toBe(true);
    const defaultHtml = renderToStaticMarkup(<MapMetadataForm />);
    expect(defaultHtml).toContain('data-testid="metadata-include-editor-meta"');
    expect(defaultHtml).toContain('Include editor metadata');
    expect(defaultHtml).toMatch(/metadata-include-editor-meta[^>]*checked=""/);

    useApolloMapStore.getState().setIncludeEditorMeta(false);
    expect(useApolloMapStore.getState().includeEditorMeta).toBe(false);
    const offHtml = renderToStaticMarkup(<MapMetadataForm />);
    expect(offHtml).not.toMatch(/metadata-include-editor-meta[^>]*checked=""/);
  });
});
