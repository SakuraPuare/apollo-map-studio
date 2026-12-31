import { useRef } from 'react';

interface StableArrayState {
  scope: string;
  items: readonly unknown[];
  keys: string[];
  nextId: number;
}

/** Keeps React keys stable for schema-driven arrays (objects and primitives) across add/remove/edit. */
export function useStableArrayKeys(scope: string, items: readonly unknown[]): string[] {
  const stateRef = useRef<StableArrayState | null>(null);
  if (stateRef.current === null) {
    // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- stable array-key cache initialized once per hook.
    stateRef.current = { scope, items: [], keys: [], nextId: 0 };
  }
  const state = stateRef.current;
  if (state.scope !== scope) {
    state.scope = scope;
    state.items = [];
    state.keys = [];
    state.nextId = 0;
  }
  const previousItems = state.items;
  const previousKeys = state.keys;
  const used = new Set<number>();
  const keys: string[] = [];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    let matched = -1;
    for (let prev = 0; prev < previousItems.length; prev += 1) {
      if (used.has(prev)) continue;
      if (Object.is(previousItems[prev], item)) {
        matched = prev;
        break;
      }
    }
    if (matched < 0 && previousItems.length === items.length && !used.has(index)) {
      if (index < previousKeys.length) matched = index;
    }
    let key: string;
    if (matched >= 0) {
      used.add(matched);
      const previousKey = previousKeys[matched];
      if (previousKey !== undefined) {
        key = previousKey;
      } else {
        key = `${scope}-${state.nextId}`;
        state.nextId += 1;
      }
    } else {
      key = `${scope}-${state.nextId}`;
      state.nextId += 1;
    }
    keys.push(key);
  }
  state.items = items;
  state.keys = keys;
  return keys;
}
