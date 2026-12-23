import {
  LANE_CENTER_LINE_OPACITY,
  LANE_CENTER_LINE_WIDTH,
  LANE_EDGE_LINE_OPACITY,
  LANE_EDGE_LINE_WIDTH,
  LANE_FILL_OPACITY,
} from '@/config/mapConstants';

/** Serializable lane styling snapshot consumed by the pure Apollo compiler. */
export interface ColdFeatureStyle {
  laneFillOpacity: number;
  laneEdgeLineWidth: number;
  laneEdgeLineOpacity: number;
  laneCenterLineWidth: number;
  laneCenterLineOpacity: number;
}

/** Pure defaults matching settingsStore defaults (mapConstants). */
export const DEFAULT_COLD_FEATURE_STYLE: ColdFeatureStyle = {
  laneFillOpacity: LANE_FILL_OPACITY,
  laneEdgeLineWidth: LANE_EDGE_LINE_WIDTH,
  laneEdgeLineOpacity: LANE_EDGE_LINE_OPACITY,
  laneCenterLineWidth: LANE_CENTER_LINE_WIDTH,
  laneCenterLineOpacity: LANE_CENTER_LINE_OPACITY,
};
