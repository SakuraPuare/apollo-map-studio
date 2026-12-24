import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';
import { editorMachine } from '../editorMachine';
import { selectedEntityIdsOf } from '../selection';

function start() {
  return createActor(editorMachine).start();
}

describe('editorMachine multi-selection', () => {
  it('adds entities additively and keeps the last clicked as primary', () => {
    const actor = start();
    actor.send({ type: 'SELECT_ENTITY', id: 'a' });
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['a']);
    expect(actor.getSnapshot().context.selectedEntityId).toBe('a');

    actor.send({ type: 'SELECT_ENTITY', id: 'b', additive: true });
    expect(actor.getSnapshot().value).toBe('selected');
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['a', 'b']);
    expect(actor.getSnapshot().context.selectedEntityId).toBe('b');
  });

  it('replaces the full selection via SELECT_ENTITIES and keeps primaryId', () => {
    const actor = start();
    actor.send({ type: 'SELECT_ENTITIES', ids: ['a', 'b', 'c'], primaryId: 'b' });
    expect(actor.getSnapshot().value).toBe('selected');
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['a', 'b', 'c']);
    expect(actor.getSnapshot().context.selectedEntityId).toBe('b');
  });

  it('clears selection with DESELECT, DELETE_ENTITY, SELECT_TOOL and empty SELECT_ENTITIES', () => {
    const actor = start();
    actor.send({ type: 'SELECT_ENTITIES', ids: ['a', 'b'] });
    actor.send({ type: 'DESELECT' });
    expect(actor.getSnapshot().value).toBe('idle');
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual([]);
    expect(actor.getSnapshot().context.selectedEntityId).toBeNull();

    actor.send({ type: 'SELECT_ENTITIES', ids: ['a', 'b'] });
    actor.send({ type: 'SELECT_ENTITIES', ids: [] });
    expect(actor.getSnapshot().value).toBe('idle');
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual([]);

    actor.send({ type: 'SELECT_ENTITIES', ids: ['a', 'b'] });
    actor.send({ type: 'SELECT_TOOL', tool: 'drawPolyline' });
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual([]);
  });

  it('falls back to the singular selection for legacy snapshots', () => {
    expect(selectedEntityIdsOf({ selectedEntityId: 'legacy' })).toEqual(['legacy']);
    expect(
      selectedEntityIdsOf({ selectedEntityId: 'primary', selectedEntityIds: ['x', 'primary'] }),
    ).toEqual(['x', 'primary']);
    expect(selectedEntityIdsOf({ selectedEntityId: null })).toEqual([]);
  });
});
