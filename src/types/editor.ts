/** 拖拽点类型 */
export type DragPointType = 'vertex' | 'handleIn' | 'handleOut' | 'rotate' | 'center';

/** 活跃的绘制工具 */
export type DrawTool =
  'drawPolyline' | 'drawCatmullRom' | 'drawBezier' | 'drawArc' | 'drawRotatedRect' | 'drawPolygon';

/** 可绘制地图元素类型的 entityType 判别器 */
export type MapElementType =
  | 'lane'
  | 'junction'
  | 'pncJunction'
  | 'parkingSpace'
  | 'crosswalk'
  | 'signal'
  | 'stopSign'
  | 'speedBump'
  | 'yieldSign'
  | 'clearArea'
  | 'barrierGate'
  | 'area';
