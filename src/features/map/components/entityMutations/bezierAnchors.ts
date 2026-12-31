import type { DragPointType } from '@/types/editor';
import type { BezierAnchorData } from '@/types/entities';
import { mirrorPoint, type LngLat } from '@/core/geometry/interpolate';
import { toGeoPoint } from '@/core/geometry/coords';

/** Alt+点击锚点：尖角 ↔ 平滑，返回新的锚点数据。 */
function toggledSmoothAnchor(
  anchor: BezierAnchorData,
  prev: BezierAnchorData | null,
  next: BezierAnchorData | null,
): BezierAnchorData {
  if (anchor.handleIn !== null || anchor.handleOut !== null) {
    return { ...anchor, handleIn: null, handleOut: null };
  }
  const px = anchor.point.x;
  const py = anchor.point.y;
  let dx = 0;
  let dy = 0;
  if (prev && next) {
    dx = next.point.x - prev.point.x;
    dy = next.point.y - prev.point.y;
  } else if (next) {
    dx = next.point.x - px;
    dy = next.point.y - py;
  } else if (prev) {
    dx = px - prev.point.x;
    dy = py - prev.point.y;
  }
  const len = Math.hypot(dx, dy);
  if (len <= 0) return { ...anchor };
  const scale = prev && next ? len / 6 : len / 3;
  const nx = dx / len;
  const ny = dy / len;
  return {
    ...anchor,
    handleOut: { x: px + nx * scale, y: py + ny * scale },
    handleIn: { x: px - nx * scale, y: py - ny * scale },
  };
}

/** 复制锚点列表并切换第 index 个锚点的尖角/平滑状态。 */
export function toggleSmoothAnchors(
  anchors: readonly BezierAnchorData[],
  index: number,
): BezierAnchorData[] {
  const next = anchors.map((anchor) => ({ ...anchor }));
  const prev = index > 0 ? next[index - 1]! : null;
  const after = index < next.length - 1 ? next[index + 1]! : null;
  next[index] = toggledSmoothAnchor(next[index]!, prev, after);
  return next;
}

/** 拖拽贝塞尔锚点/控制柄，Alt 时解除镜像，返回新的锚点数据。 */
export function draggedBezierAnchor(
  anchor: BezierAnchorData,
  pointType: DragPointType,
  newPoint: LngLat,
  altKey: boolean,
): BezierAnchorData {
  if (pointType === 'vertex') {
    const dx = newPoint[0] - anchor.point.x;
    const dy = newPoint[1] - anchor.point.y;
    const next = { ...anchor, point: toGeoPoint(newPoint) };
    if (anchor.handleIn) next.handleIn = { x: anchor.handleIn.x + dx, y: anchor.handleIn.y + dy };
    if (anchor.handleOut) {
      next.handleOut = { x: anchor.handleOut.x + dx, y: anchor.handleOut.y + dy };
    }
    return next;
  }
  if (pointType === 'handleOut') {
    return {
      ...anchor,
      handleOut: toGeoPoint(newPoint),
      handleIn: altKey
        ? anchor.handleIn
        : toGeoPoint(mirrorPoint([anchor.point.x, anchor.point.y], newPoint)),
    };
  }
  if (pointType === 'handleIn') {
    return {
      ...anchor,
      handleIn: toGeoPoint(newPoint),
      handleOut: altKey
        ? anchor.handleOut
        : toGeoPoint(mirrorPoint([anchor.point.x, anchor.point.y], newPoint)),
    };
  }
  return { ...anchor };
}
