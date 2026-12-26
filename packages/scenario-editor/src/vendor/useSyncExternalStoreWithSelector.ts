import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';

type Subscribe = (onStoreChange: () => void) => () => void;
type GetSnapshot<T> = () => T;
type Selector<T, U> = (snapshot: T) => U;
type IsEqual<U> = (a: U, b: U) => boolean;

/**
 * ESM port of `use-sync-external-store/shim/with-selector` backed by React's
 * built-in `useSyncExternalStore`, so @xstate/react does not pull the CJS
 * shim (which calls `require("react")` and breaks browser ESM bundles).
 */
export function useSyncExternalStoreWithSelector<T, U>(
  subscribe: Subscribe,
  getSnapshot: GetSnapshot<T>,
  getServerSnapshot: GetSnapshot<T> | undefined,
  selector: Selector<T, U>,
  isEqual?: IsEqual<U>,
): U {
  const instRef = useRef<{ hasValue: boolean; value: U | null } | null>(null);
  if (instRef.current === null) {
    instRef.current = { hasValue: false, value: null };
  }
  const inst = instRef.current;
  type SelectorFns = [() => U, (() => U) | undefined];
  const selection = useMemo<SelectorFns>(() => {
    let hasMemo = false;
    let memoizedSnapshot: T;
    let memoizedSelection: U;
    const maybeGetServerSnapshot = getServerSnapshot === undefined ? null : getServerSnapshot;

    function memoizedSelector(nextSnapshot: T): U {
      if (!hasMemo) {
        hasMemo = true;
        memoizedSnapshot = nextSnapshot;
        const nextSelection = selector(nextSnapshot);
        if (isEqual !== undefined && inst.hasValue) {
          const currentSelection = inst.value as U;
          if (isEqual(currentSelection, nextSelection)) {
            memoizedSelection = currentSelection;
            return currentSelection;
          }
        }
        memoizedSelection = nextSelection;
        return nextSelection;
      }
      const currentSelection = memoizedSelection;
      if (Object.is(memoizedSnapshot, nextSnapshot)) return currentSelection;
      const nextSelection = selector(nextSnapshot);
      if (isEqual !== undefined && isEqual(currentSelection, nextSelection)) {
        memoizedSnapshot = nextSnapshot;
        return currentSelection;
      }
      memoizedSnapshot = nextSnapshot;
      memoizedSelection = nextSelection;
      return nextSelection;
    }

    return [
      () => memoizedSelector(getSnapshot()),
      maybeGetServerSnapshot === null
        ? undefined
        : () => memoizedSelector(maybeGetServerSnapshot()),
    ];
  }, [getSnapshot, getServerSnapshot, selector, isEqual, inst]);

  const value = useSyncExternalStore(subscribe, selection[0], selection[1]);
  useEffect(() => {
    inst.hasValue = true;
    inst.value = value;
  }, [value, inst]);
  return value;
}
