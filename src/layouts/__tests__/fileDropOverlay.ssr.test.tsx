import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FileDropOverlay } from '../FileDropOverlay';

describe('FileDropOverlay', () => {
  it('renders nothing while no file drag is active', () => {
    expect(renderToStaticMarkup(<FileDropOverlay active={false} />)).toBe('');
  });

  it('renders the import prompt while a file drag is active', () => {
    const html = renderToStaticMarkup(<FileDropOverlay active />);

    expect(html).toContain('data-testid="file-drop-overlay"');
    expect(html).toContain('Drop to import map');
  });
});
