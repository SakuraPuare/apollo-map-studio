/**
 * 场景编辑器的 2D/3D 视角相机参数。
 *
 * 3D 视角以固定俯仰角与方位角呈现，不改变地图坐标系；关闭时回到正北朝上的
 * 平面视角（pitch 0 / bearing 0）。
 */
export const SCENE_VIEW_3D_PITCH = 55;
export const SCENE_VIEW_3D_BEARING = -20;

const DEFAULT_ANIMATION_DURATION = 450;

export interface SceneViewCameraOptions {
  animate?: boolean;
  duration?: number;
}

export interface SceneViewCameraState {
  pitch: number;
  bearing: number;
}

/** 只依赖相机方法的 MapLibre `Map` 结构子集，方便在测试里传入假对象。 */
export interface SceneViewCameraMap {
  easeTo(options: { pitch: number; bearing: number; duration: number }): unknown;
  jumpTo(options: { pitch: number; bearing: number }): unknown;
}

export function sceneViewCameraState(enabled: boolean): SceneViewCameraState {
  return enabled
    ? { pitch: SCENE_VIEW_3D_PITCH, bearing: SCENE_VIEW_3D_BEARING }
    : { pitch: 0, bearing: 0 };
}

export function applySceneViewCamera(
  map: SceneViewCameraMap,
  enabled: boolean,
  options?: SceneViewCameraOptions,
): void {
  const camera = sceneViewCameraState(enabled);
  if (options?.animate === false) {
    map.jumpTo(camera);
    return;
  }
  map.easeTo({ ...camera, duration: options?.duration ?? DEFAULT_ANIMATION_DURATION });
}
