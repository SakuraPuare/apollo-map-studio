import { create } from 'zustand';
import type { ScenarioFormat } from '@/types/scenario';

/**
 * Promise-based dialog for choosing a new scenario's format.
 *
 * Flow:
 *   1. File menu / command palette triggers `newScenario` → calls `request()`
 *      which sets `pending = true` and stores the resolver.
 *   2. <NewScenarioDialog /> reads `pending` and opens itself.
 *   3. User picks a format → `resolve(format)`. Cancel → `resolve(null)`.
 *   4. The Promise settles and the caller creates the scenario.
 */
export interface NewScenarioDialogState {
  pending: boolean;
  resolver: ((format: ScenarioFormat | null) => void) | null;
}

interface NewScenarioDialogActions {
  request: () => Promise<ScenarioFormat | null>;
  resolve: (format: ScenarioFormat | null) => void;
}

export const useNewScenarioDialogStore = create<NewScenarioDialogState & NewScenarioDialogActions>(
  (set, get) => ({
    pending: false,
    resolver: null,

    request() {
      // If a request is already in flight, reject it so we don't have stacked dialogs.
      const prev = get().resolver;
      if (prev) prev(null);
      return new Promise<ScenarioFormat | null>((resolve) => {
        set({ pending: true, resolver: resolve });
      });
    },

    resolve(format) {
      const { resolver } = get();
      if (resolver) resolver(format);
      set({ pending: false, resolver: null });
    },
  }),
);
