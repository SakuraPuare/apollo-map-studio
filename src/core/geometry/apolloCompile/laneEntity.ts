import {
  DEFAULT_LANE_BOUNDARY_TYPE,
  DEFAULT_LANE_HALF_WIDTH,
  DEFAULT_LANE_SPEED_LIMIT_MPS,
} from '@/config/mapConstants';
import type { LaneTemplateSlot } from '@/core/geometry/laneTemplates';
import { nextEntityId } from '@/utils/idGenerator';
import { polylineLengthMeters } from '@/utils/geo';
import type { BoundaryLineType, LaneEntity, SourceDrawInfo } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { pointsToCurve } from './conversions';
import { inferLaneTurn } from './laneTurn';
import { buildOffsetLaneGeometry, type LaneSourceDraw } from './laneSourceOffset';

interface LaneGeometryParams {
  id: string;
  centerPts: GeoPoint[];
  halfWidth: number;
  speedLimit: number;
  leftBoundaryType: BoundaryLineType;
  rightBoundaryType: BoundaryLineType;
  source?: SourceDrawInfo;
}

export function createLaneFromCenterPoints({
  id,
  centerPts,
  halfWidth,
  speedLimit,
  leftBoundaryType,
  rightBoundaryType,
  source,
}: LaneGeometryParams): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: pointsToCurve(centerPts),
    leftBoundary: {
      curve: { segments: [] },
      length: 0,
      virtual: true,
      boundaryType: [{ s: 0, types: [leftBoundaryType] }],
    },
    rightBoundary: {
      curve: { segments: [] },
      length: 0,
      virtual: true,
      boundaryType: [{ s: 0, types: [rightBoundaryType] }],
    },
    length: polylineLengthMeters(centerPts),
    type: 'CITY_DRIVING',
    turn: inferLaneTurn(centerPts),
    direction: 'FORWARD',
    speedLimit,
    predecessorIds: [],
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId: null,
    overlapIds: [],
    leftSamples: [{ s: 0, width: halfWidth }],
    rightSamples: [{ s: 0, width: halfWidth }],
    leftRoadSamples: [{ s: 0, width: halfWidth }],
    rightRoadSamples: [{ s: 0, width: halfWidth }],
    ...(source ? { _source: source } : {}),
  };
}

export interface LaneTemplateBuildOptions {
  laneHalfWidth?: number;
  laneSpeedLimit?: number;
  laneBoundaryType?: BoundaryLineType;
  entities?: ReadonlyMap<string, MapEntity>;
}

const SAME_DIRECTION_DIVIDER: BoundaryLineType = 'DOTTED_WHITE';
const OPPOSITE_DIRECTION_DIVIDER: BoundaryLineType = 'SOLID_YELLOW';

interface LaneBoundaryPair {
  left: BoundaryLineType;
  right: BoundaryLineType;
}

/**
 * 每条车道左右边界（行驶方向视角）：
 * 外缘沿用默认边界类型；同向分隔线用白虚线；对向分隔线用黄实线。
 */
function templateBoundaryPairs(
  slots: readonly LaneTemplateSlot[],
  edgeType: BoundaryLineType,
): LaneBoundaryPair[] {
  const dividerTypes: BoundaryLineType[] = [];
  for (let i = 0; i <= slots.length; i += 1) {
    if (i === 0 || i === slots.length) {
      dividerTypes.push(edgeType);
    } else {
      const left = slots[i - 1]!;
      const right = slots[i]!;
      dividerTypes.push(
        left.reverse === right.reverse ? SAME_DIRECTION_DIVIDER : OPPOSITE_DIRECTION_DIVIDER,
      );
    }
  }
  return slots.map((slot, index) => {
    const geomLeft = dividerTypes[index]!;
    const geomRight = dividerTypes[index + 1]!;
    return slot.reverse
      ? { left: geomRight, right: geomLeft }
      : { left: geomLeft, right: geomRight };
  });
}

export function createLaneTemplateEntities(
  slots: readonly LaneTemplateSlot[],
  baseCenterPts: GeoPoint[],
  draw: LaneSourceDraw,
  options: LaneTemplateBuildOptions,
): LaneEntity[] {
  const halfWidth = options.laneHalfWidth ?? DEFAULT_LANE_HALF_WIDTH;
  const laneFullWidth = halfWidth * 2;
  const speedLimit = options.laneSpeedLimit ?? DEFAULT_LANE_SPEED_LIMIT_MPS;
  const edgeType = options.laneBoundaryType ?? DEFAULT_LANE_BOUNDARY_TYPE;
  const boundaryPairs = templateBoundaryPairs(slots, edgeType);
  const pool = new Map(options.entities);
  const lanes: LaneEntity[] = [];

  for (let index = 0; index < slots.length; index += 1) {
    const slot = slots[index]!;
    const offset = slot.lateral * laneFullWidth;
    const offsetGeometry = buildOffsetLaneGeometry(draw, baseCenterPts, offset, slot.reverse);
    const id = nextEntityId('lane', pool);
    const boundary = boundaryPairs[index]!;
    const lane = createLaneFromCenterPoints({
      id,
      centerPts: offsetGeometry.centerPts,
      halfWidth,
      speedLimit,
      leftBoundaryType: boundary.left,
      rightBoundaryType: boundary.right,
      source: offsetGeometry.source,
    });
    pool.set(id, lane);
    lanes.push(lane);
  }
  return lanes;
}
