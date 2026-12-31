/**
 * Shared visual tokens for edit handles (map hot layer + scenario obstacle
 * handles + drag preview). Single source so the scene handle, the preview
 * copy, and the map editor handle stay visually identical.
 */
export const HANDLE_STYLE = {
  radius: 5,
  vertexRadius: 7,
  fill: '#ffffff',
  vertexFill: '#ff4444',
  stroke: '#ffffff',
  strokeWidth: 2,
  connectorColor: '#ffffff',
  connectorWidth: 1,
  connectorDash: [3, 2],
} as const;

/**
 * Minimum screen-space gap (CSS px) between an obstacle's box edge and its
 * rotate handle. Converted to world meters per zoom so the handle never
 * overlaps the box or steals body-drag clicks at any zoom level.
 */
export const HANDLE_MIN_GAP_PX = 12;
