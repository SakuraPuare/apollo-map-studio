import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { LOCAL_ENU_PROJ, utmProjString } from '@/io/proto/projection';
import { ProjPickerDialog } from '../ProjPickerDialog';

const initialStore = useProjDialogStore.getState();

function resetStore() {
  useProjDialogStore.setState({
    ...initialStore,
    pending: false,
    resolver: null,
    purpose: 'import',
    initialValue: null,
    suggestionReason: null,
  });
}

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

beforeEach(() => {
  resetStore();
  mockClientStoreSnapshot();
});

afterEach(() => {
  vi.restoreAllMocks();
  resetStore();
});

describe('ProjPickerDialog suggestion hint SSR', () => {
  it('shows the local-coordinates hint for a Local ENU suggestion', () => {
    useProjDialogStore.setState({
      pending: true,
      resolver: vi.fn(),
      purpose: 'import',
      initialValue: LOCAL_ENU_PROJ,
      suggestionReason: 'local-coordinates',
    });

    const html = renderToStaticMarkup(<ProjPickerDialog />);

    expect(html).toContain('data-testid="projection-suggestion-hint"');
    expect(html).toContain('local coordinates are selected by default');
  });

  it('shows the derived UTM zone in the hint instead of UTM 50N', () => {
    useProjDialogStore.setState({
      pending: true,
      resolver: vi.fn(),
      purpose: 'import',
      initialValue: utmProjString(10, 'N'),
      suggestionReason: 'utm-zone',
    });

    const html = renderToStaticMarkup(<ProjPickerDialog />);

    expect(html).toContain('data-testid="projection-suggestion-hint"');
    expect(html).toContain('UTM 10N is selected by default');
    expect(html).not.toContain('UTM 50N is selected by default');
  });

  it('keeps the legacy import UTM 50N hint unchanged', () => {
    useProjDialogStore.setState({
      pending: true,
      resolver: vi.fn(),
      purpose: 'import',
      initialValue: utmProjString(50, 'N'),
      suggestionReason: 'utm-default',
    });

    const html = renderToStaticMarkup(<ProjPickerDialog />);

    expect(html).toContain('UTM 50N is selected by default');
  });
});
