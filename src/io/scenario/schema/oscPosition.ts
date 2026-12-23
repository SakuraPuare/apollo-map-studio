import { arr, bool, int, num, anyNode, protoObject, protoOneOf, refNode, str } from './builders';
import type { SchemaRegistry } from './types';

/**
 * scenario.proto 的 Position / TrajectoryRef 系列。
 *
 * Apollo proto 只启用 worldPosition；按用户决定，schema 同时建模 ASAM
 * OpenSCENARIO 1.x 其余 Position 变体（需要 xosc 导入 + OpenDRIVE resolver）。
 * routePosition / trajectoryPosition 的嵌套引用结构过于复杂，以 `any`
 * 保留并标注（仍可整体编辑 JSON）。
 */

const WorldPosition = protoObject(
  {
    x: num({ required: true }),
    y: num({ required: true }),
    z: num({ default: 0 }),
    h: num({ default: 0, description: 'heading (rad)' }),
    p: num({ default: 0, description: 'pitch (rad)' }),
    r: num({ default: 0, description: 'roll (rad)' }),
    v: num({ default: 0, description: 'velocity (m/s) — Apollo extension' }),
  },
  { description: 'scenario.proto Position.WorldPosition' },
);

const RelativeWorldPosition = protoObject({
  entity_ref: refNode('EntityRef', { required: true }),
  dx: num({ required: true }),
  dy: num({ required: true }),
  dz: num({ required: true }),
  orientation: refNode('Orientation'),
});

const RelativeObjectPosition = protoObject({
  entity_ref: refNode('EntityRef', { required: true }),
  dx: num({ required: true }),
  dy: num({ required: true }),
  dz: num({ required: true }),
  orientation: refNode('Orientation'),
});

const RoadPosition = protoObject({
  road_id: str({ required: true }),
  s: num({ required: true }),
  t: num({ required: true }),
  orientation: refNode('Orientation'),
});

const RelativeRoadPosition = protoObject({
  entity_ref: refNode('EntityRef', { required: true }),
  ds: num({ required: true }),
  dt: num({ required: true }),
  orientation: refNode('Orientation'),
});

const LanePosition = protoObject({
  road_id: str({ required: true }),
  lane_id: str({ required: true }),
  s: num({ required: true }),
  offset: num({ default: 0 }),
  orientation: refNode('Orientation'),
});

const RelativeLanePosition = protoObject({
  entity_ref: refNode('EntityRef', { required: true }),
  d_lane: int({ required: true }),
  ds: num(),
  offset: num({ default: 0 }),
  orientation: refNode('Orientation'),
});

const GeoPosition = protoObject({
  latitude: num({ required: true }),
  longitude: num({ required: true }),
  altitude: num({ required: true }),
  orientation: refNode('Orientation'),
});

const RoutePosition = protoObject(
  {
    route_ref: anyNode({
      description:
        'OpenSCENARIO RouteRef (routeId / catalogReference). Kept opaque: shape depends on xosc version + route catalog.',
    }),
    in_route_position: anyNode({
      description:
        'OpenSCENARIO InRoutePosition ({from|current|to} PositionInLaneCoordinates / PositionRoadMapCoordinates). Kept opaque.',
    }),
    orientation: refNode('Orientation'),
  },
  { description: 'OpenSCENARIO RoutePosition (requires OpenDRIVE route resolver)' },
);

const TrajectoryPosition = protoObject(
  {
    trajectory_ref: anyNode({
      description: 'OpenSCENARIO TrajectoryRef (trajectory / catalogReference). Kept opaque.',
    }),
    s: num({ required: true }),
    t: num(),
    orientation: refNode('Orientation'),
  },
  { description: 'OpenSCENARIO TrajectoryPosition (requires trajectory resolver)' },
);

const Position = protoOneOf(
  {
    world_position: refNode('WorldPosition'),
    relative_world_position: refNode('RelativeWorldPosition'),
    relative_object_position: refNode('RelativeObjectPosition'),
    road_position: refNode('RoadPosition'),
    relative_road_position: refNode('RelativeRoadPosition'),
    lane_position: refNode('LanePosition'),
    relative_lane_position: refNode('RelativeLanePosition'),
    route_position: refNode('RoutePosition'),
    geo_position: refNode('GeoPosition'),
    trajectory_position: refNode('TrajectoryPosition'),
  },
  {
    description: 'OpenSCENARIO Position oneof; Apollo only emits worldPosition',
    defaultVariant: 'worldPosition',
  },
);

const PolylineVertex = protoObject({
  time: num(),
  position: refNode('Position', { required: true }),
});

const Polyline = protoObject({
  vertices: arr(refNode('PolylineVertex'), {
    required: true,
    description: 'proto requires >= 2 vertices',
  }),
});

const Shape = protoOneOf(
  {
    polyline: refNode('Polyline'),
  },
  { defaultVariant: 'polyline' },
);

const Trajectory = protoObject({
  name: str(),
  closed: bool({ default: false }),
  parameter_declarations: arr(refNode('ParameterDeclaration')),
  shape: refNode('Shape', { required: true }),
});

const TrajectoryRef = protoOneOf({
  trajectory: refNode('Trajectory'),
});

const TimeReferenceNone = protoObject({});

const TimeReference = protoOneOf(
  {
    none: refNode('TimeReferenceNone'),
  },
  { defaultVariant: 'none' },
);

export const OSC_POSITION_REGISTRY: SchemaRegistry = {
  WorldPosition,
  RelativeWorldPosition,
  RelativeObjectPosition,
  RoadPosition,
  RelativeRoadPosition,
  LanePosition,
  RelativeLanePosition,
  GeoPosition,
  RoutePosition,
  TrajectoryPosition,
  Position,
  PolylineVertex,
  Polyline,
  Shape,
  Trajectory,
  TrajectoryRef,
  TimeReferenceNone,
  TimeReference,
};
