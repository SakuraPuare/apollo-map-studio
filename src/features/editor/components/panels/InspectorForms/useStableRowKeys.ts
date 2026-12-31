import { useRef } from 'react';

export interface StableRow<T extends object> {
  item: T;
  rowKey: string;
  index: number;
}

interface PreviousRow<T extends object> {
  item: T;
  rowKey: string;
  signature: string;
}

export interface StableRowKeyState<T extends object> {
  previousRows: PreviousRow<T>[];
  itemKeys: WeakMap<T, string>;
  keyPrefix: string;
  nextId: number;
}

export function createStableRowKeyState<T extends object>(keyPrefix: string): StableRowKeyState<T> {
  return {
    previousRows: [],
    itemKeys: new WeakMap(),
    keyPrefix,
    nextId: 0,
  };
}

/**
 * Pure row-key reconciliation: remembers keys on item objects and signatures,
 * falls back to positional continuity for same-length arrays, and guarantees
 * uniqueness within one render pass.
 */
export function reconcileStableRowKeys<T extends object>(
  state: StableRowKeyState<T>,
  items: readonly T[],
  keyPrefix: string,
  getSignature: (item: T) => string,
): StableRow<T>[] {
  if (state.keyPrefix !== keyPrefix) {
    state.previousRows = [];
    state.itemKeys = new WeakMap();
    state.keyPrefix = keyPrefix;
    state.nextId = 0;
  }

  const previous = state.previousRows;
  const usedPrevious = new Set<number>();
  const usedKeys = new Set<string>();
  const sameLength = previous.length === items.length;
  const freshKey = (): string => {
    let candidate = `${keyPrefix}-${state.nextId}`;
    state.nextId += 1;
    while (usedKeys.has(candidate)) {
      candidate = `${keyPrefix}-${state.nextId}`;
      state.nextId += 1;
    }
    return candidate;
  };
  const signatures: string[] = Array.from({ length: items.length });

  const rows = items.map((item, index) => {
    const signature = getSignature(item);
    signatures[index] = signature;
    let rowKey = state.itemKeys.get(item);
    let remembered = Boolean(rowKey);

    if (rowKey) {
      const matchingPreviousIndex = previous.findIndex(
        (row, rowIndex) => !usedPrevious.has(rowIndex) && row.rowKey === rowKey,
      );
      if (matchingPreviousIndex >= 0) usedPrevious.add(matchingPreviousIndex);
    } else {
      const matchingPreviousIndex = previous.findIndex(
        (row, rowIndex) => !usedPrevious.has(rowIndex) && row.signature === signature,
      );

      if (matchingPreviousIndex >= 0) {
        usedPrevious.add(matchingPreviousIndex);
        rowKey = previous[matchingPreviousIndex]!.rowKey;
      } else if (sameLength && previous[index] && !usedPrevious.has(index)) {
        usedPrevious.add(index);
        rowKey = previous[index].rowKey;
      } else {
        rowKey = freshKey();
      }
      remembered = true;
    }

    if (usedKeys.has(rowKey)) {
      rowKey = freshKey();
      remembered = true;
    }
    usedKeys.add(rowKey);
    if (remembered) state.itemKeys.set(item, rowKey);

    return { item, rowKey, index };
  });

  state.previousRows = rows.map(({ item, rowKey }, index) => ({
    item,
    rowKey,
    signature: signatures[index]!,
  }));

  return rows;
}

/**
 * Keeps React row identity stable for editable arrays whose persisted model has no row ids.
 */
export function useStableRowKeys<T extends object>(
  items: readonly T[],
  keyPrefix: string,
  getSignature: (item: T) => string,
): StableRow<T>[] {
  const stateRef = useRef<StableRowKeyState<T> | null>(null);
  if (stateRef.current === null) {
    // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- stable row-key cache initialized once per hook.
    stateRef.current = createStableRowKeyState<T>(keyPrefix);
  }
  return reconcileStableRowKeys(stateRef.current, items, keyPrefix, getSignature);
}
