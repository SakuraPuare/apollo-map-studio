import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { EditorProvider, useOptionalEditorActor } from '@/stores/context/EditorContext';
import { EntityIdField } from '../InspectorForms/entityIdField';

function OptionalActorProbe() {
  const actorRef = useOptionalEditorActor();
  return <span data-testid="probe">{actorRef ? 'present' : 'absent'}</span>;
}

describe('EntityIdField without EditorProvider', () => {
  it('renders the id input when no editor context is available', () => {
    const html = renderToStaticMarkup(<EntityIdField entityId="signal_0000000001" />);

    expect(html).toContain('value="signal_0000000001"');
    expect(html).toContain('aria-label="ID"');
  });

  it('returns the actor from useOptionalEditorActor only inside a provider', () => {
    const actorRef = {
      send: vi.fn(),
      getSnapshot: vi.fn(),
      subscribe: vi.fn(() => ({ unsubscribe: vi.fn() })),
    };

    expect(renderToStaticMarkup(<OptionalActorProbe />)).toContain('absent');
    expect(
      renderToStaticMarkup(
        <EditorProvider actorRef={actorRef as never}>
          <OptionalActorProbe />
        </EditorProvider>,
      ),
    ).toContain('present');
  });
});
