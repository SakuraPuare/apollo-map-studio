import { beforeEach, describe, expect, it, vi } from 'vitest';

// mapBootstrap imports the Apollo IO worker bridge at module scope; keep the
// worker out of node tests since resetEditorStores never touches it.
vi.mock('@/io/apolloIOBridge', () => ({
  apolloIOBridge: {},
  setDefaultProjectionPrompt: vi.fn(),
}));

import { useSceneToolStore } from '@/stores/sceneToolStore';
import { resetEditorStores } from '../mapBootstrap';

beforeEach(() => {
  useSceneToolStore.getState().setView3D(false);
  useSceneToolStore.getState().setTool('select');
});

describe('useSceneToolStore view3D', () => {
  it('defaults to 2D', () => {
    expect(useSceneToolStore.getState().view3D).toBe(false);
  });

  it('sets and toggles the 3D view flag', () => {
    useSceneToolStore.getState().setView3D(true);
    expect(useSceneToolStore.getState().view3D).toBe(true);

    useSceneToolStore.getState().toggleView3D();
    expect(useSceneToolStore.getState().view3D).toBe(false);

    useSceneToolStore.getState().toggleView3D();
    expect(useSceneToolStore.getState().view3D).toBe(true);

    useSceneToolStore.getState().setView3D(false);
    expect(useSceneToolStore.getState().view3D).toBe(false);
  });

  it('keeps view3D when switching tools', () => {
    useSceneToolStore.getState().setView3D(true);
    useSceneToolStore.getState().setTool('placeVehicle');
    expect(useSceneToolStore.getState().tool).toBe('placeVehicle');
    expect(useSceneToolStore.getState().view3D).toBe(true);
  });
});

describe('resetEditorStores', () => {
  it('returns the view to 2D and the tool to select', () => {
    useSceneToolStore.getState().setView3D(true);
    useSceneToolStore.getState().setTool('drawTrajectory');

    resetEditorStores();

    expect(useSceneToolStore.getState().view3D).toBe(false);
    expect(useSceneToolStore.getState().tool).toBe('select');
  });
});
