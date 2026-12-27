import { create } from 'zustand';
import type { RoadNetworkResolver } from '@/io/opendrive/resolver';
import type { OpenDriveConversionDiagnostic } from '@/io/opendrive/toApollo';
import type { OpenDriveDocument } from '@/io/opendrive/types';

/**
 * Sidecar for an imported OpenDRIVE (.xodr) map.
 *
 * The editable map entities live in `mapStore` (normalized to Apollo entities);
 * this store keeps the original parsed road network and its resolver so
 * OpenSCENARIO `.xosc` imports can convert RoadPosition/LanePosition/Relative*
 * positions to world coordinates, and so the editor can report conversion
 * diagnostics (provenance).
 */
interface OpenDriveState {
  document: OpenDriveDocument | null;
  resolver: RoadNetworkResolver | null;
  filename: string | null;
  projString: string | null;
  diagnostics: OpenDriveConversionDiagnostic[];
}

interface OpenDriveActions {
  setLoaded: (state: OpenDriveState) => void;
  clear: () => void;
}

const EMPTY_STATE: OpenDriveState = {
  document: null,
  resolver: null,
  filename: null,
  projString: null,
  diagnostics: [],
};

export const useOpenDriveStore = create<OpenDriveState & OpenDriveActions>((set) => ({
  ...EMPTY_STATE,

  setLoaded(state) {
    set({ ...state });
  },

  clear() {
    set({ ...EMPTY_STATE });
  },
}));
