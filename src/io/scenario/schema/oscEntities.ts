import { arr, enumOf, int, num, protoObject, protoOneOf, refNode, str } from './builders';
import type { SchemaRegistry } from './types';

export const ROLE_VALUES = [
  'none',
  'ambulance',
  'civil',
  'fire',
  'military',
  'police',
  'publicTransport',
  'roadAssistance',
] as const;

export const VEHICLE_CATEGORY_VALUES = [
  'bicycle',
  'bus',
  'car',
  'motorbike',
  'semitrailer',
  'trailer',
  'train',
  'tram',
  'truck',
  'van',
  'unknow',
] as const;

export const PEDESTRIAN_CATEGORY_VALUES = ['animal', 'pedestrian', 'wheelchair'] as const;

export const MISC_OBJECT_CATEGORY_VALUES = [
  'barrier',
  'building',
  'crosswalk',
  'gantry',
  'none',
  'obstacle',
  'parkingSpace',
  'patch',
  'pole',
  'railing',
  'roadMark',
  'soundBarrier',
  'streetLamp',
  'trafficIsland',
  'tree',
  'vegetation',
  // Apollo/CARLA authoring extensions（非 OpenSCENARIO 标准枚举）：表达停车栏杆/锥桶。
  // 校验器接受这些值，序列化时原样保留在 miscObjectCategory。
  'parkingBarrier',
  'trafficCone',
] as const;

const BoundingBoxCenter = protoObject({
  x: num({ required: true }),
  y: num({ required: true }),
  z: num({ required: true }),
});

const BoundingBoxDimensions = protoObject({
  length: num({ required: true }),
  width: num({ required: true }),
  height: num({ required: true }),
});

const BoundingBox = protoObject({
  center: refNode('BoundingBoxCenter'),
  dimensions: refNode('BoundingBoxDimensions', { required: true }),
});

const Performance = protoObject({
  max_acceleration: num({ required: true }),
  max_deceleration: num({ required: true }),
  max_speed: num({ required: true }),
  max_acceleration_rate: num({ description: 'default +inf (proto [default = inf])' }),
  max_deceleration_rate: num({ description: 'default +inf (proto [default = inf])' }),
});

const Axle = protoObject({
  max_steering: num({ required: true }),
  position_x: num({ required: true }),
  position_z: num({ required: true }),
  track_width: num({ required: true }),
  wheel_diameter: num({ required: true }),
});

const Axles = protoObject({
  front_axle: refNode('Axle', { required: true }),
  rear_axle: refNode('Axle', { required: true }),
  additional_axles: arr(refNode('Axle')),
});

const CustomContent = protoObject({
  content: str({ required: true }),
});

const Property = protoObject({
  name: str({ required: true }),
  value: str({ required: true }),
});

const Properties = protoObject({
  properties: arr(refNode('Property')),
  files: arr(refNode('File')),
  custom_content: arr(refNode('CustomContent')),
});

const Vehicle = protoObject({
  mass: num(),
  model3d: str(),
  name: str(),
  role: enumOf(ROLE_VALUES, { default: 'none' }),
  vehicle_category: enumOf(VEHICLE_CATEGORY_VALUES, { required: true }),
  parameter_declarations: arr(refNode('ParameterDeclaration')),
  bounding_box: refNode('BoundingBox', { required: true }),
  performance: refNode('Performance'),
  axles: refNode('Axles'),
  properties: refNode('Properties'),
});

const Pedestrian = protoObject({
  mass: num(),
  model3d: str(),
  name: str(),
  role: enumOf(ROLE_VALUES, { default: 'none' }),
  pedestrian_category: enumOf(PEDESTRIAN_CATEGORY_VALUES, { required: true }),
  parameter_declarations: arr(refNode('ParameterDeclaration')),
  bounding_box: refNode('BoundingBox', { required: true }),
  properties: refNode('Properties'),
});

const MiscObject = protoObject({
  mass: num(),
  model3d: str(),
  name: str(),
  misc_object_category: enumOf(MISC_OBJECT_CATEGORY_VALUES, { required: true }),
  parameter_declarations: arr(refNode('ParameterDeclaration')),
  bounding_box: refNode('BoundingBox', { required: true }),
  properties: refNode('Properties'),
});

const UnknownUnMovableObject = protoObject({
  bounding_box: refNode('BoundingBox', { required: true }),
});

const EntityObject = protoOneOf(
  {
    vehicle: refNode('Vehicle'),
    pedestrian: refNode('Pedestrian'),
    misc_object: refNode('MiscObject'),
    unknown_unmovable_object: refNode('UnknownUnMovableObject'),
  },
  { description: 'EntityObject oneof: exactly one entity kind' },
);

const ScenarioObject = protoObject({
  name: str({ required: true }),
  id: int({ required: true }),
  entity_object: refNode('EntityObject', { required: true }),
  describe: str(),
});

const Entities = protoObject({
  scenario_objects: arr(refNode('ScenarioObject')),
});

export const OSC_ENTITY_REGISTRY: SchemaRegistry = {
  BoundingBoxCenter,
  BoundingBoxDimensions,
  BoundingBox,
  Performance,
  Axle,
  Axles,
  CustomContent,
  Property,
  Properties,
  Vehicle,
  Pedestrian,
  MiscObject,
  UnknownUnMovableObject,
  EntityObject,
  ScenarioObject,
  Entities,
};
