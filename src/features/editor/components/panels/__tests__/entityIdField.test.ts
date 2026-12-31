import { describe, expect, it, vi } from 'vitest';
import { submitEntityIdChange } from '../InspectorForms/entityIdFieldModel';
import type { RenameEntityResult } from '@/core/elements/renameEntityId';

function renamed(oldId: string, newId: string): RenameEntityResult {
  return { ok: true, oldId, newId, changed: true };
}

function rejected(oldId: string, newId: string, reason: string): RenameEntityResult {
  return { ok: false, oldId, newId, changed: false, rejected: reason };
}

describe('submitEntityIdChange', () => {
  it('renames through the store and moves selection to the new id', () => {
    const rename = vi.fn(() => renamed('signal_1', 'Signal_5'));
    const select = vi.fn();

    const result = submitEntityIdChange('signal_1', ' Signal_5 ', { rename, select });

    expect(rename).toHaveBeenCalledWith('signal_1', ' Signal_5 ');
    expect(select).toHaveBeenCalledWith('Signal_5');
    expect(result).toEqual({ ok: true, id: 'Signal_5', changed: true });
  });

  it('surfaces store rejection without moving selection', () => {
    const rename = vi.fn(() => rejected('signal_1', 'Signal_5', "id 'Signal_5' already exists"));
    const select = vi.fn();

    const result = submitEntityIdChange('signal_1', 'Signal_5', { rename, select });

    expect(select).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      id: 'signal_1',
      changed: false,
      error: "id 'Signal_5' already exists",
    });
  });

  it('treats an unchanged id as a successful no-op without reselecting', () => {
    const rename = vi.fn(() => ({
      ok: true,
      oldId: 'signal_1',
      newId: 'signal_1',
      changed: false,
    }));
    const select = vi.fn();

    const result = submitEntityIdChange('signal_1', ' signal_1 ', { rename, select });

    expect(select).not.toHaveBeenCalled();
    expect(result).toEqual({ ok: true, id: 'signal_1', changed: false });
  });

  it('falls back to a generic error when the store provides no reason', () => {
    const rename = vi.fn((): RenameEntityResult => ({
      ok: false,
      oldId: 'lane_1',
      newId: '',
      changed: false,
    }));

    const result = submitEntityIdChange('lane_1', '', { rename });
    expect(result.ok).toBe(false);
    expect(result.error).toBe('rename rejected');
  });
});
