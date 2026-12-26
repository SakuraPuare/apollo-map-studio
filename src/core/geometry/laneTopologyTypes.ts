import type { JunctionEntity, LaneEntity } from '@/types/apollo';
import type { BBoxIndex, BoundsNode } from './bounds';
import type { Endpoint, LaneGeometry, LocalFrame } from './laneTopologyGeometry';

export interface JunctionPolygon {
  id: string;
  polygon: [number, number][];
  order: number;
}

export interface TopologyIndices {
  lanes: LaneEntity[];
  laneGeometry: Map<string, LaneGeometry>;
  frames: Map<string, LocalFrame>;
  startsByKey: Map<string, Endpoint[]>;
  endsByKey: Map<string, Endpoint[]>;
  junctionPolygons: JunctionPolygon[];
  junctionById: Map<string, JunctionPolygon>;
  junctionIndex: BBoxIndex<BoundsNode>;
  junctionsById: Map<string, JunctionEntity>;
  lanesById: Map<string, LaneEntity>;
  laneIndex: BBoxIndex<BoundsNode>;
}
