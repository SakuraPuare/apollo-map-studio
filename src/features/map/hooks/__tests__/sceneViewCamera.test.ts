import { describe, expect, it, vi } from 'vitest';
import {
  SCENE_VIEW_3D_BEARING,
  SCENE_VIEW_3D_PITCH,
  applySceneViewCamera,
  sceneViewCameraState,
} from '../mapLibreInit/sceneViewCamera';

function makeMap() {
  return {
    easeTo: vi.fn(),
    jumpTo: vi.fn(),
  };
}

describe('sceneViewCameraState', () => {
  it('returns the pitched camera when 3D is enabled', () => {
    expect(sceneViewCameraState(true)).toEqual({
      pitch: SCENE_VIEW_3D_PITCH,
      bearing: SCENE_VIEW_3D_BEARING,
    });
    expect(SCENE_VIEW_3D_PITCH).toBe(55);
    expect(SCENE_VIEW_3D_BEARING).not.toBe(0);
  });

  it('returns a flat north-up camera when 3D is disabled', () => {
    expect(sceneViewCameraState(false)).toEqual({ pitch: 0, bearing: 0 });
  });
});

describe('applySceneViewCamera', () => {
  it('eases to the 3D camera with the default duration', () => {
    const map = makeMap();
    applySceneViewCamera(map, true);
    expect(map.easeTo).toHaveBeenCalledTimes(1);
    expect(map.easeTo).toHaveBeenCalledWith({
      pitch: SCENE_VIEW_3D_PITCH,
      bearing: SCENE_VIEW_3D_BEARING,
      duration: 450,
    });
    expect(map.jumpTo).not.toHaveBeenCalled();
  });

  it('respects a custom animation duration', () => {
    const map = makeMap();
    applySceneViewCamera(map, false, { duration: 120 });
    expect(map.easeTo).toHaveBeenCalledWith({ pitch: 0, bearing: 0, duration: 120 });
  });

  it('jumps immediately when animation is disabled', () => {
    const map = makeMap();
    applySceneViewCamera(map, true, { animate: false });
    expect(map.jumpTo).toHaveBeenCalledTimes(1);
    expect(map.jumpTo).toHaveBeenCalledWith({
      pitch: SCENE_VIEW_3D_PITCH,
      bearing: SCENE_VIEW_3D_BEARING,
    });
    expect(map.easeTo).not.toHaveBeenCalled();
  });

  it('jumps back to 2D without animation', () => {
    const map = makeMap();
    applySceneViewCamera(map, false, { animate: false });
    expect(map.jumpTo).toHaveBeenCalledWith({ pitch: 0, bearing: 0 });
    expect(map.easeTo).not.toHaveBeenCalled();
  });
});
