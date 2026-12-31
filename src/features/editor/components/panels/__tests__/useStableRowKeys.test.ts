import { describe, expect, it, vi } from 'vitest';
import {
  createStableRowKeyState,
  reconcileStableRowKeys,
} from '../InspectorForms/useStableRowKeys';

interface Item {
  id: string;
}

function signature(item: Item): string {
  return item.id;
}

describe('reconcileStableRowKeys', () => {
  it('keeps the same object keyed by item identity across reorders', () => {
    const state = createStableRowKeyState<Item>('rows');
    const a = { id: 'a' };
    const b = { id: 'b' };
    const c = { id: 'c' };

    const first = reconcileStableRowKeys(state, [a, b, c], 'rows', signature);
    const second = reconcileStableRowKeys(state, [c, a, b], 'rows', signature);

    expect(first.map((row) => row.rowKey)).toEqual(['rows-0', 'rows-1', 'rows-2']);
    expect(second.map((row) => [row.item, row.rowKey])).toEqual([
      [c, 'rows-2'],
      [a, 'rows-0'],
      [b, 'rows-1'],
    ]);
  });

  it('calls getSignature once per item per reconciliation', () => {
    const state = createStableRowKeyState<Item>('rows');
    const getSignature = vi.fn(signature);
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

    reconcileStableRowKeys(state, items, 'rows', getSignature);
    expect(getSignature).toHaveBeenCalledTimes(3);

    reconcileStableRowKeys(state, [...items].reverse(), 'rows', getSignature);
    expect(getSignature).toHaveBeenCalledTimes(6);
  });

  it('reassigns a fresh key when a new item takes a remembered item positional key', () => {
    const state = createStableRowKeyState<Item>('rows');
    const a = { id: 'a' };
    const b = { id: 'b' };
    reconcileStableRowKeys(state, [a, b], 'rows', signature);

    const replacement = { id: 'x' };
    const rows = reconcileStableRowKeys(state, [replacement, a], 'rows', signature);

    expect(rows.map((row) => row.item)).toEqual([replacement, a]);
    expect(rows.map((row) => row.rowKey)).toEqual(['rows-0', 'rows-2']);
    expect(new Set(rows.map((row) => row.rowKey)).size).toBe(rows.length);
  });

  it('reuses a same-length positional key for a replaced item', () => {
    const state = createStableRowKeyState<Item>('rows');
    const a = { id: 'a' };
    const b = { id: 'b' };
    reconcileStableRowKeys(state, [a, b], 'rows', signature);

    const bReplacement = { id: 'b2' };
    const rows = reconcileStableRowKeys(state, [a, bReplacement], 'rows', signature);

    expect(rows.map((row) => row.rowKey)).toEqual(['rows-0', 'rows-1']);
  });

  it('starts a fresh key namespace when the prefix changes', () => {
    const state = createStableRowKeyState<Item>('before');
    const a = { id: 'a' };
    reconcileStableRowKeys(state, [a], 'before', signature);

    const rows = reconcileStableRowKeys(state, [a], 'after', signature);

    expect(rows[0]?.rowKey).toBe('after-0');
  });
});
