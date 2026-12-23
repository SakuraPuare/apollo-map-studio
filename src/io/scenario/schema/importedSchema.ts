import { anyNode, arr, bool, enumOf, num, protoObject, refNode, str } from './builders';
import type { SchemaRegistry } from './types';

/** apollo.planning.PadMessage.DrivingAction（DriveActionConfig.driveAction）。 */
export const PAD_DRIVING_ACTIONS = [
  'NONE',
  'FOLLOW',
  'CHANGE_LEFT',
  'CHANGE_RIGHT',
  'PULL_OVER',
  'STOP',
  'RESUME_CRUISE',
  'CLEAR_PLANNING',
  'ENTER_MISSION',
  'EXIT_MISSION',
] as const;

const HEADER_NOTE =
  'apollo.common.Header (opaque JSON: timestampSec, moduleName, sequenceNum, lidarTimestamp, cameraTimestamp, radarTimestamp, version, status, frameId). Not used by the simulator scenario logic.';

const LaneWaypoint = protoObject({
  id: str(),
  s: num(),
  pose: refNode('PointEnu'),
  heading: num(),
});

const LaneSegment = protoObject({
  id: str(),
  start_s: num(),
  end_s: num(),
});

const ParkingInfo = protoObject({
  parking_space_id: str(),
  parking_point: refNode('PointEnu'),
  parking_space_type: enumOf(['VERTICAL_PLOT', 'PARALLEL_PARKING']),
  corner_point: refNode('HdMapPolygon'),
});

/** modules/common_msgs/routing_msgs/routing.proto RoutingRequest。 */
const RoutingRequest = protoObject({
  header: anyNode({ description: HEADER_NOTE }),
  waypoint: arr(refNode('LaneWaypoint'), { description: 'At least 2 points: start ... end' }),
  blacklisted_lane: arr(refNode('LaneSegment')),
  blacklisted_road: arr(str()),
  broadcast: bool({ default: true }),
  parking_info: refNode('ParkingInfo', { description: 'deprecated in routing.proto' }),
  is_start_pose_set: bool({ default: false }),
});

/** external_command_msgs/geometry.proto Point（仅 x/y）。 */
const ExternalPoint = protoObject({
  x: num({ required: true }),
  y: num({ required: true }),
});

/** external_command_msgs/geometry.proto Pose。 */
const ExternalPose = protoObject({
  x: num({ required: true }),
  y: num({ required: true }),
  heading: num(),
});

const RoiPolygon = protoObject({
  point: arr(refNode('ExternalPoint')),
});

/** external_command_msgs/zone_cover_command.proto ZoneCoverCommand。 */
const ZoneCoverCommand = protoObject({
  header: anyNode({ description: HEADER_NOTE }),
  command_id: anyNode({
    description: 'int64 commandId (protobuf JSON may encode as string or number); default -1',
  }),
  is_start_pose_set: bool({ default: false }),
  zone_cover_area_id: str({ required: true }),
  target_speed: num(),
  non_drivable_roi: arr(refNode('RoiPolygon')),
  drivable_roi: refNode('RoiPolygon'),
});

/** external_command_msgs/precise_parking_command.proto PreciseParkingCommand。 */
const PreciseParkingCommand = protoObject({
  header: anyNode({ description: HEADER_NOTE }),
  command_id: anyNode({
    description: 'int64 commandId (protobuf JSON may encode as string or number); default -1',
  }),
  is_start_pose_set: bool({ default: false }),
  parking_spot_pose: refNode('ExternalPose', { required: true }),
  parking_inwards: bool({ required: true }),
  mission_type: enumOf(['CHARGE', 'DUMP'], { required: true }),
  target_speed: num(),
});

export const IMPORTED_SCHEMA_REGISTRY: SchemaRegistry = {
  LaneWaypoint,
  LaneSegment,
  ParkingInfo,
  RoutingRequest,
  ExternalPoint,
  ExternalPose,
  RoiPolygon,
  ZoneCoverCommand,
  PreciseParkingCommand,
};
