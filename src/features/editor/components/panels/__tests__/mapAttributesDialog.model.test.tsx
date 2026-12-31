import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useMapStore } from '@/stores/mapStore';
import { useLicenseStore } from '@/stores/licenseStore';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import { clearLaneArcLengthCache } from '@/core/elements/overlap/computeLaneS';
import type { LicenseState } from '@/api/license-bridge';
import type {
  AreaEntity,
  BarrierGateEntity,
  Curve,
  JunctionEntity,
  LaneEntity,
  OverlapEntity,
  ParkingSpaceEntity,
  RoadEntity,
  RSUEntity,
  SignalEntity,
  SpeedControlEntity,
  StopSignEntity,
} from '@/types/apollo';
import type { CatmullRomEntity, MapEntity, PolylineEntity } from '@/types/entities';
import { parseAttributesTsv } from '@/core/elements/attributes/parser';
import type { MapAttributesType } from '@/core/elements/attributes/spec';
import type { BulkAttributesApplyResult } from '@/stores/mapStore';

const editableLicenseState: LicenseState = {
  status: 'trial',
  canEdit: true,
  machineCode: '',
  trialStart: 0,
  trialEnd: 0,
  daysRemaining: 7,
  hoursRemaining: 7 * 24,
  license: null,
  checkedAt: 0,
  reason: '',
};

const readOnlyLicenseState: LicenseState = {
  ...editableLicenseState,
  status: 'expired_trial',
  canEdit: false,
  daysRemaining: 0,
  hoursRemaining: 0,
  reason: 'trial expired',
};

function resetStore() {
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  resetSharedSpatialIndex();
  clearLaneArcLengthCache();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: () => {},
  });
}

beforeEach(resetStore);
afterEach(resetStore);

function seedEntities(...items: MapEntity[]) {
  useMapStore.setState({ entities: new Map(items.map((entity) => [entity.id, entity])) });
  useMapStore.temporal.getState().clear();
}

function entities(): ReadonlyMap<string, MapEntity> {
  return useMapStore.getState().entities;
}

function apply(type: MapAttributesType, tsv: string): BulkAttributesApplyResult {
  return useMapStore.getState().applyBulkAttributes(type, tsv);
}

function curve(
  points = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ],
): Curve {
  return { segments: [{ lineSegment: { points } }] };
}

function makeLane(id: string, overrides: Partial<LaneEntity> = {}): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: curve(),
    leftBoundary: { curve: curve(), length: 1, boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }] },
    rightBoundary: { curve: curve(), length: 1, boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }] },
    length: 1,
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    speedLimit: 10,
    predecessorIds: [],
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId: null,
    overlapIds: [],
    leftSamples: [{ s: 0, width: 1.5 }],
    rightSamples: [{ s: 0, width: 1.5 }],
    leftRoadSamples: [],
    rightRoadSamples: [],
    ...overrides,
  };
}

function makeRoad(id: string, laneIds: string[], boundary = false): RoadEntity {
  return {
    id,
    entityType: 'road',
    sections: [
      {
        id: 's0',
        laneIds,
        ...(boundary ? { boundary: { outerPolygon: { edges: [] }, holes: [] } } : {}),
      },
    ],
    junctionId: null,
    type: 'CITY_ROAD',
  };
}

function makeOverlap(
  id: string,
  polygons: Array<{ points: Array<{ x: number; y: number }> }> = [],
): OverlapEntity {
  return {
    id,
    entityType: 'overlap',
    objects: [{ objectType: 'lane', objectId: 'lane_1', laneOverlapInfo: {} }],
    regionOverlaps: polygons.length > 0 ? [{ id: 'reg_1', polygons }] : [],
    _userOverrides: ['regionOverlaps'],
  };
}

function makeSignal(id: string): SignalEntity {
  return {
    id,
    entityType: 'signal',
    boundary: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    subsignals: [{ id: 'sub_1', type: 'CIRCLE', location: { x: 1, y: 2 } }],
    type: 'MIX_3_VERTICAL',
    overlapIds: ['ov_signal'],
    stopLines: [curve()],
    signInfo: [],
  };
}

function makeStopSign(id: string, type: StopSignEntity['type'] = 'ONE_WAY'): StopSignEntity {
  return {
    id,
    entityType: 'stopSign',
    stopLines: [curve()],
    type,
    overlapIds: [],
  };
}

const LANE_HEADER =
  'id\ttype\tturn\tdirection\tspeedLimit\tjunctionId\tpredecessorIds\tsuccessorIds\tleftNeighborForwardIds\trightNeighborForwardIds\tleftNeighborReverseIds\trightNeighborReverseIds\tselfReverseLaneIds\toverlapIds';

describe('parseAttributesTsv', () => {
  it('parses a lane TSV with optional speedLimit/junctionId and comma lists', () => {
    const parsed = parseAttributesTsv(
      'lane',
      `${LANE_HEADER}\nLane_1\tCITY_DRIVING\tLEFT_TURN\tFORWARD\t12.5\tJ_1\tLane_2,Lane_3\t\t\t\t\t\t\tov_1,ov_2\nLane_2\tBIKING\tNO_TURN\tBACKWARD\t\t\t\tLane_1\t\t\t\t\t\t`,
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.rows).toHaveLength(2);
    const [first, second] = parsed.rows;
    expect(first).toMatchObject({
      kind: 'lane',
      id: 'Lane_1',
      type: 'CITY_DRIVING',
      turn: 'LEFT_TURN',
      direction: 'FORWARD',
      speedLimit: 12.5,
      junctionId: 'J_1',
      predecessorIds: ['Lane_2', 'Lane_3'],
      overlapIds: ['ov_1', 'ov_2'],
    });
    expect(second).toMatchObject({ kind: 'lane', id: 'Lane_2', junctionId: null });
    expect('speedLimit' in (second ?? {})).toBe(false);
  });

  it('parses optional trailing lane boundary metadata columns and preserves omission', () => {
    const fullHeader = `${LANE_HEADER}\tleftBoundaryTypes\trightBoundaryTypes\tleftVirtual\trightVirtual`;
    const laneCells = (id: string, extra: string[] = []) =>
      [
        id,
        'CITY_DRIVING',
        'NO_TURN',
        'FORWARD',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        ...extra,
      ].join('\t');

    const parsed = parseAttributesTsv(
      'lane',
      `${fullHeader}\n${laneCells('Lane_1', [
        '0:SOLID_WHITE+DOUBLE_YELLOW|5.5:CURB',
        'SOLID_YELLOW',
        'true',
        '',
      ])}`,
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.rows[0]).toMatchObject({
      leftBoundaryTypes: [
        { s: 0, types: ['SOLID_WHITE', 'DOUBLE_YELLOW'] },
        { s: 5.5, types: ['CURB'] },
      ],
      rightBoundaryTypes: [{ types: ['SOLID_YELLOW'] }],
      leftVirtual: true,
      rightVirtual: null,
    });

    const emptyCells = parseAttributesTsv(
      'lane',
      `${fullHeader}\n${laneCells('Lane_1', ['', '', '', 'false'])}`,
    );
    expect(emptyCells.ok).toBe(true);
    if (emptyCells.ok) {
      expect(emptyCells.rows[0]).toMatchObject({
        leftBoundaryTypes: [],
        rightBoundaryTypes: [],
        leftVirtual: null,
        rightVirtual: false,
      });
    }

    // Partial trailing columns are accepted in order; omitted columns stay absent.
    const partialHeader = `${LANE_HEADER}\tleftBoundaryTypes\trightBoundaryTypes`;
    const partial = parseAttributesTsv(
      'lane',
      `${partialHeader}\n${laneCells('Lane_1', ['CURB', ''])}`,
    );
    expect(partial.ok).toBe(true);
    if (partial.ok) {
      expect(partial.rows[0]).toMatchObject({
        leftBoundaryTypes: [{ types: ['CURB'] }],
        rightBoundaryTypes: [],
      });
      expect(partial.rows[0]).not.toHaveProperty('leftVirtual');
      expect(partial.rows[0]).not.toHaveProperty('rightVirtual');
    }

    const coreOnly = parseAttributesTsv('lane', `${LANE_HEADER}\n${laneCells('Lane_1')}`);
    expect(coreOnly.ok).toBe(true);
    if (coreOnly.ok) {
      expect(coreOnly.rows[0]).not.toHaveProperty('leftBoundaryTypes');
      expect(coreOnly.rows[0]).not.toHaveProperty('rightBoundaryTypes');
      expect(coreOnly.rows[0]).not.toHaveProperty('leftVirtual');
      expect(coreOnly.rows[0]).not.toHaveProperty('rightVirtual');
    }

    const badType = parseAttributesTsv(
      'lane',
      `${fullHeader}\n${laneCells('Lane_1', ['SOLID_PURPLE', '', '', ''])}`,
    );
    expect(badType.ok).toBe(false);
    if (!badType.ok) {
      expect(badType.error).toContain('invalid leftBoundaryTypes type "SOLID_PURPLE"');
    }

    const badS = parseAttributesTsv(
      'lane',
      `${fullHeader}\n${laneCells('Lane_1', ['x:CURB', '', '', ''])}`,
    );
    expect(badS.ok).toBe(false);
    if (!badS.ok) expect(badS.error).toContain('invalid leftBoundaryTypes s "x"');

    const badVirtual = parseAttributesTsv(
      'lane',
      `${fullHeader}\n${laneCells('Lane_1', ['', '', 'yes', ''])}`,
    );
    expect(badVirtual.ok).toBe(false);
    if (!badVirtual.ok) {
      expect(badVirtual.error).toContain('invalid leftVirtual "yes"');
    }

    const swapped = parseAttributesTsv(
      'lane',
      `${LANE_HEADER}\trightBoundaryTypes\tleftBoundaryTypes\n${laneCells('Lane_1', ['', ''])}`,
    );
    expect(swapped.ok).toBe(false);
    if (!swapped.ok) expect(swapped.error).toContain('Line 1: invalid header for lane');
  });

  it('parses road, overlap and signal TSVs', () => {
    const road = parseAttributesTsv(
      'road',
      'id\ttype\tjunctionId\tsections\nroad_1\tCITY_ROAD\tJ_1\ts0:Lane_1,Lane_2;s1:Lane_2',
    );
    expect(road.ok).toBe(true);
    if (road.ok) {
      expect(road.rows[0]).toMatchObject({
        kind: 'road',
        id: 'road_1',
        type: 'CITY_ROAD',
        junctionId: 'J_1',
        sections: [
          { id: 's0', laneIds: ['Lane_1', 'Lane_2'] },
          { id: 's1', laneIds: ['Lane_2'] },
        ],
      });
    }

    const overlap = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\nov_1\tlane:Lane_1:0.5:2.5:true:reg_1|signal:Sig_1|crosswalk:CW_1:reg_2|stopSign:SS_1|weird:W_1\treg_1,reg_2',
    );
    expect(overlap.ok).toBe(true);
    if (overlap.ok) {
      expect(overlap.rows[0]).toMatchObject({
        kind: 'overlap',
        id: 'ov_1',
        regionIds: ['reg_1', 'reg_2'],
        objects: [
          {
            objectType: 'lane',
            objectId: 'Lane_1',
            laneOverlapInfo: {
              startS: 0.5,
              endS: 2.5,
              isMerge: true,
              regionOverlapId: 'reg_1',
            },
          },
          { objectType: 'signal', objectId: 'Sig_1' },
          { objectType: 'crosswalk', objectId: 'CW_1', regionOverlapId: 'reg_2' },
          { objectType: 'stopSign', objectId: 'SS_1' },
          { objectType: 'unknown', objectId: 'W_1' },
        ],
      });
    }

    const signal = parseAttributesTsv(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\tNO_RIGHT_TURN_ON_RED\tsub_1:ARROW_LEFT,sub_2:CIRCLE',
    );
    expect(signal.ok).toBe(true);
    if (signal.ok) {
      expect(signal.rows[0]).toMatchObject({
        kind: 'signal',
        id: 'Signal_1',
        type: 'SINGLE',
        signInfo: ['NO_RIGHT_TURN_ON_RED'],
        subsignals: [
          { id: 'sub_1', type: 'ARROW_LEFT' },
          { id: 'sub_2', type: 'CIRCLE' },
        ],
      });
      expect(signal.rows[0]).not.toHaveProperty('overlapIds');
    }

    // signInfo options match the inspector schema; `None` is not a writable
    // TSV value (absence of an entry expresses it).
    const badSignInfo = parseAttributesTsv(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\tNone\tsub_1:CIRCLE',
    );
    expect(badSignInfo.ok).toBe(false);
    if (!badSignInfo.ok) expect(badSignInfo.error).toContain('invalid signInfo "None"');

    const signalWithOverlap = parseAttributesTsv(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\toverlapIds\nSignal_1\tSINGLE\tNO_RIGHT_TURN_ON_RED\tsub_1:CIRCLE\tov_1,ov_2',
    );
    expect(signalWithOverlap.ok).toBe(true);
    if (signalWithOverlap.ok) {
      expect(signalWithOverlap.rows[0]).toMatchObject({ overlapIds: ['ov_1', 'ov_2'] });
    }
    const signalWithStopLines = parseAttributesTsv(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\toverlapIds\tstopLines\nSignal_1\tSINGLE\t\tsub_1:CIRCLE\tov_1\t1:2+3:4^5:6+7:8:9',
    );
    expect(signalWithStopLines.ok).toBe(true);
    if (signalWithStopLines.ok) {
      expect(signalWithStopLines.rows[0]).toMatchObject({
        stopLines: [
          {
            points: [
              { x: 1, y: 2 },
              { x: 3, y: 4 },
            ],
          },
          {
            points: [
              { x: 5, y: 6 },
              { x: 7, y: 8, z: 9 },
            ],
          },
        ],
      });
    }

    const stopLinesOnly = parseAttributesTsv(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\tstopLines\nSignal_1\tSINGLE\t\tsub_1:CIRCLE\t1:2+3:4',
    );
    expect(stopLinesOnly.ok).toBe(true);
    if (stopLinesOnly.ok) {
      expect(stopLinesOnly.rows[0]).toMatchObject({
        stopLines: [
          {
            points: [
              { x: 1, y: 2 },
              { x: 3, y: 4 },
            ],
          },
        ],
      });
      expect(stopLinesOnly.rows[0]).not.toHaveProperty('overlapIds');
    }

    const areaEmptyName = parseAttributesTsv(
      'area',
      'id\ttype\tname\toverlapIds\nArea_1\tDriveable\t""\t',
    );
    expect(areaEmptyName.ok).toBe(true);
    if (areaEmptyName.ok) {
      expect(areaEmptyName.rows[0]).toMatchObject({
        kind: 'other',
        fields: { name: '' },
      });
    }

    const otherWithOverlap = parseAttributesTsv(
      'stopSign',
      'id\ttype\toverlapIds\nSS_1\tALL_WAY\tov_1,ov_2',
    );
    expect(otherWithOverlap.ok).toBe(true);
    if (otherWithOverlap.ok) {
      expect(otherWithOverlap.rows[0]).toMatchObject({
        kind: 'other',
        fields: { type: 'ALL_WAY', overlapIds: ['ov_1', 'ov_2'] },
      });
    }
    const otherWithoutOverlap = parseAttributesTsv('stopSign', 'id\ttype\nSS_1\tALL_WAY');
    expect(otherWithoutOverlap.ok).toBe(true);
    if (otherWithoutOverlap.ok) {
      expect(otherWithoutOverlap.rows[0]).not.toHaveProperty('fields.overlapIds');
    }
  });

  it('parses road boundaryEdgeTypes and signal subsignal coordinates', () => {
    const road = parseAttributesTsv(
      'road',
      'id\ttype\tjunctionId\tsections\tboundaryEdgeTypes\nroad_1\tCITY_ROAD\tJ_1\ts0:L1\ts0:outer:LEFT_BOUNDARY,RIGHT_BOUNDARY|hole0:NORMAL; s1:outer:',
    );
    expect(road.ok).toBe(true);
    if (road.ok) {
      expect(road.rows[0]).toMatchObject({
        boundaryEdgeTypes: [
          {
            sectionId: 's0',
            outer: ['LEFT_BOUNDARY', 'RIGHT_BOUNDARY'],
            holes: { 0: ['NORMAL'] },
          },
          { sectionId: 's1', outer: [], holes: {} },
        ],
      });
    }
    const roadNoColumn = parseAttributesTsv(
      'road',
      'id\ttype\tjunctionId\tsections\nr1\tCITY_ROAD\t\ts0:L1',
    );
    expect(roadNoColumn.ok).toBe(true);
    if (roadNoColumn.ok) expect(roadNoColumn.rows[0]).not.toHaveProperty('boundaryEdgeTypes');

    const badTarget = parseAttributesTsv(
      'road',
      'id\ttype\tjunctionId\tsections\tboundaryEdgeTypes\nr1\tCITY_ROAD\t\ts0:L1\ts0:top:NORMAL',
    );
    expect(badTarget.ok).toBe(false);
    if (!badTarget.ok) expect(badTarget.error).toContain('invalid boundaryEdgeTypes target "top"');

    const badEdgeType = parseAttributesTsv(
      'road',
      'id\ttype\tjunctionId\tsections\tboundaryEdgeTypes\nr1\tCITY_ROAD\t\ts0:L1\ts0:outer:SIDEWALK',
    );
    expect(badEdgeType.ok).toBe(false);
    if (!badEdgeType.ok) {
      expect(badEdgeType.error).toContain('invalid boundaryEdgeTypes type "SIDEWALK"');
    }

    const badSpec = parseAttributesTsv(
      'road',
      'id\ttype\tjunctionId\tsections\tboundaryEdgeTypes\nr1\tCITY_ROAD\t\ts0:L1\ts0',
    );
    expect(badSpec.ok).toBe(false);
    if (!badSpec.ok) expect(badSpec.error).toContain('invalid boundaryEdgeTypes entry "s0"');

    const signalCoords = parseAttributesTsv(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\t\tsub_1:CIRCLE:1.5:2.5,sub_2:ARROW_LEFT:1:2:3',
    );
    expect(signalCoords.ok).toBe(true);
    if (signalCoords.ok) {
      expect(signalCoords.rows[0]).toMatchObject({
        subsignals: [
          { id: 'sub_1', type: 'CIRCLE', location: { x: 1.5, y: 2.5 } },
          { id: 'sub_2', type: 'ARROW_LEFT', location: { x: 1, y: 2, z: 3 } },
        ],
      });
    }
    const missingY = parseAttributesTsv(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\t\tsub_1:CIRCLE:1',
    );
    expect(missingY.ok).toBe(false);
    if (!missingY.ok) expect(missingY.error).toContain('invalid subsignal "sub_1:CIRCLE:1"');
    const badX = parseAttributesTsv(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\t\tsub_1:CIRCLE:x:2',
    );
    expect(badX.ok).toBe(false);
    if (!badX.ok) expect(badX.error).toContain('invalid subsignal x "x"');
  });

  it('parses overlap regionPolygons and validates alignment/count/points', () => {
    const parsed = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\n' +
        'ov_1\tlane:Lane_1\treg_1,reg_2\t0:0+1:0+1:1^2:2+3:2+3:3:4;4:4+5:4+5:5',
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.rows[0]).toMatchObject({
        regionIds: ['reg_1', 'reg_2'],
        regionPolygons: [
          [
            {
              points: [
                { x: 0, y: 0 },
                { x: 1, y: 0 },
                { x: 1, y: 1 },
              ],
            },
            {
              points: [
                { x: 2, y: 2 },
                { x: 3, y: 2 },
                { x: 3, y: 3, z: 4 },
              ],
            },
          ],
          [
            {
              points: [
                { x: 4, y: 4 },
                { x: 5, y: 4 },
                { x: 5, y: 5 },
              ],
            },
          ],
        ],
      });
    }

    const emptyRegion = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1,reg_2\t0:0+1:0;',
    );
    expect(emptyRegion.ok).toBe(true);
    if (emptyRegion.ok) {
      expect(emptyRegion.rows[0]).toMatchObject({
        regionPolygons: [
          [
            {
              points: [
                { x: 0, y: 0 },
                { x: 1, y: 0 },
              ],
            },
          ],
          [],
        ],
      });
    }

    const emptyCell = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1\t',
    );
    expect(emptyCell.ok).toBe(true);
    if (emptyCell.ok) expect(emptyCell.rows[0]).not.toHaveProperty('regionPolygons');

    const threeColumns = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\nov_1\tlane:Lane_1\treg_1',
    );
    expect(threeColumns.ok).toBe(true);
    if (threeColumns.ok) expect(threeColumns.rows[0]).not.toHaveProperty('regionPolygons');

    const badCount = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1,reg_2\t0:0+1:0',
    );
    expect(badCount.ok).toBe(false);
    if (!badCount.ok) {
      expect(badCount.error).toContain('regionPolygons has 1 region(s) but regionIds has 2');
    }

    const badPoint = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1\tx:1',
    );
    expect(badPoint.ok).toBe(false);
    if (!badPoint.ok) expect(badPoint.error).toContain('invalid regionPolygons x "x"');

    const tooManyCoords = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1\t1:2:3:4',
    );
    expect(tooManyCoords.ok).toBe(false);
    if (!tooManyCoords.ok) {
      expect(tooManyCoords.error).toContain('invalid regionPolygons point "1:2:3:4"');
    }

    const emptyZ = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1\t1:2:',
    );
    expect(emptyZ.ok).toBe(false);
    if (!emptyZ.ok) expect(emptyZ.error).toContain('z must not be empty');

    const emptyPolygon = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1\t0:0+1:0^^2:2+3:2',
    );
    expect(emptyPolygon.ok).toBe(false);
    if (!emptyPolygon.ok) expect(emptyPolygon.error).toContain('empty polygon');

    const emptyPoint = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1\t0:0++1:0',
    );
    expect(emptyPoint.ok).toBe(false);
    if (!emptyPoint.ok) expect(emptyPoint.error).toContain('empty point');

    const badHeader = parseAttributesTsv(
      'overlap',
      'id\tregionPolygons\tobjects\tregionIds\nov_1\t\tlane:Lane_1\treg_1',
    );
    expect(badHeader.ok).toBe(false);
    if (!badHeader.ok) expect(badHeader.error).toContain('Line 1: invalid header for overlap');
  });

  it('returns clear line-numbered errors without mutating anything', () => {
    expect(parseAttributesTsv('lane', '   \n  ')).toEqual({
      ok: false,
      error: 'TSV is empty: a header row is required.',
    });
    expect(parseAttributesTsv('road', 'id\ttype\tjunctionId\tsections')).toEqual({
      ok: false,
      error: 'TSV has no data rows.',
    });
    const badHeader = parseAttributesTsv('road', 'id\ttype\tsections\nr1\tCITY_ROAD\ts0:L1');
    expect(badHeader.ok).toBe(false);
    if (!badHeader.ok) expect(badHeader.error).toContain('Line 1: invalid header for road');

    const badColumns = parseAttributesTsv('road', 'id\ttype\tjunctionId\tsections\nr1\tCITY_ROAD');
    expect(badColumns).toEqual({
      ok: false,
      error: 'Line 2: expected 4 columns, got 2.',
    });

    const badEnum = parseAttributesTsv(
      'lane',
      `${LANE_HEADER}\nLane_1\tFLYING\tNO_TURN\tFORWARD\t\t\t\t\t\t\t\t\t\t`,
    );
    expect(badEnum.ok).toBe(false);
    if (!badEnum.ok) expect(badEnum.error).toContain('Line 2: invalid type "FLYING"');

    const badNumber = parseAttributesTsv(
      'lane',
      `${LANE_HEADER}\nLane_1\tCITY_DRIVING\tNO_TURN\tFORWARD\tnope\t\t\t\t\t\t\t\t\t`,
    );
    expect(badNumber.ok).toBe(false);
    if (!badNumber.ok) expect(badNumber.error).toContain('Line 2: invalid speedLimit "nope"');

    const badBool = parseAttributesTsv(
      'overlap',
      'id\tobjects\tregionIds\nov_1\tlane:L1:0:1:maybe\t',
    );
    expect(badBool.ok).toBe(false);
    if (!badBool.ok) expect(badBool.error).toContain('Line 2: invalid isMerge "maybe"');

    const duplicate = parseAttributesTsv(
      'road',
      'id\ttype\tjunctionId\tsections\nr1\tCITY_ROAD\t\ts0:L1\nr1\tCITY_ROAD\t\ts1:L2',
    );
    expect(duplicate).toEqual({
      ok: false,
      error: 'Line 3: duplicate id "r1" (first seen on line 2).',
    });

    const unknownColumn = parseAttributesTsv('rsu', 'id\tbogus\nr1\tx');
    expect(unknownColumn.ok).toBe(false);
    if (!unknownColumn.ok) expect(unknownColumn.error).toContain('Line 1: unknown column "bogus"');
  });

  it('rejects columns that do not apply to the selected type', () => {
    const inert: Array<[MapAttributesType, string, string]> = [
      ['stopSign', 'id\theading\nSS_1\t1', 'heading'],
      ['junction', 'id\tname\nJ_1\tx', 'name'],
      ['crosswalk', 'id\ttype\nCW_1\tfoo', 'type'],
      ['yieldSign', 'id\tjunctionId\nYS_1\tJ_1', 'junctionId'],
      ['rsu', 'id\tname\nR_1\tx', 'name'],
      ['area', 'id\theading\nA_1\t1', 'heading'],
      ['polyline', 'id\ttype\nP_1\tfoo', 'type'],
      ['rect', 'id\toverlapIds\nR_1\tov_1', 'overlapIds'],
      ['catmullRom', 'id\tname\nC_1\tx', 'name'],
      ['speedControl', 'id\tname\nSC_1\tx', 'name'],
    ];
    for (const [type, tsv, column] of inert) {
      const parsed = parseAttributesTsv(type, tsv);
      expect(parsed.ok).toBe(false);
      if (!parsed.ok) {
        expect(parsed.error).toContain(`Line 1: column "${column}" is not applicable to ${type}`);
      }
    }
    // Rename-only drawing/speedControl types still accept the id column.
    for (const type of ['polyline', 'catmullRom', 'speedControl'] as const) {
      expect(parseAttributesTsv(type, 'id\nX_1')).toEqual({
        ok: true,
        rows: [{ kind: 'other', line: 2, entityType: type, id: 'X_1', fields: {} }],
      });
    }
  });
});

describe('applyAttributeRows / store.applyBulkAttributes', () => {
  it('applies lane attributes positionally, renames ids + references, keeps geometry, and is one undo step', () => {
    const lane1 = makeLane('lane_1', { predecessorIds: ['old_pred'], junctionId: 'J_0' });
    const lane2 = makeLane('lane_2');
    const road = makeRoad('road_1', ['lane_1', 'lane_2']);
    seedEntities(lane1, lane2, road);

    const tsv = `${LANE_HEADER}\nLane_1\tCITY_DRIVING\tLEFT_TURN\tFORWARD\t12.5\tJ_1\tLane_2\tlane_2\t\t\t\t\t\tov_1\nLane_2\tBIKING\tNO_TURN\tBACKWARD\t\t\tlane_1\t\t\t\t\t\t\t`;
    const result = apply('lane', tsv);
    expect(result).toEqual({ ok: true, applied: 2 });

    const nextLane1 = entities().get('Lane_1');
    const nextLane2 = entities().get('Lane_2');
    expect(entities().has('lane_1')).toBe(false);
    expect(nextLane1?.entityType).toBe('lane');
    if (nextLane1?.entityType !== 'lane' || nextLane2?.entityType !== 'lane') return;
    expect(nextLane1).toMatchObject({
      id: 'Lane_1',
      type: 'CITY_DRIVING',
      turn: 'LEFT_TURN',
      direction: 'FORWARD',
      speedLimit: 12.5,
      junctionId: 'J_1',
      predecessorIds: ['Lane_2'],
      successorIds: ['Lane_2'],
      overlapIds: ['ov_1'],
    });
    expect(nextLane1.centralCurve).toBe(lane1.centralCurve);
    expect(nextLane1.leftBoundary).toBe(lane1.leftBoundary);
    expect(nextLane2).toMatchObject({
      id: 'Lane_2',
      type: 'BIKING',
      direction: 'BACKWARD',
      junctionId: null,
      predecessorIds: ['Lane_1'],
    });
    expect('speedLimit' in nextLane2).toBe(false);

    const nextRoad = entities().get('road_1');
    expect(nextRoad?.entityType).toBe('road');
    if (nextRoad?.entityType === 'road') {
      expect(nextRoad.sections[0]?.laneIds).toEqual(['Lane_1', 'Lane_2']);
    }

    // Single undoable mutation: one undo restores the pre-apply ids/values.
    useMapStore.temporal.getState().undo();
    expect(entities().get('lane_1')).toBe(lane1);
    expect(entities().get('lane_2')).toBe(lane2);
    useMapStore.temporal.getState().redo();
    expect(entities().get('Lane_1')?.entityType).toBe('lane');
  });

  it('applies lane boundary metadata while preserving boundary curves and untouched sides', () => {
    const leftCurve = curve();
    const rightCurve = curve([
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]);
    const lane = makeLane('lane_1', {
      leftBoundary: {
        curve: leftCurve,
        length: 3,
        boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
        virtual: true,
      },
      rightBoundary: {
        curve: rightCurve,
        boundaryType: [{ s: 1, types: ['DOTTED_WHITE'] }],
        virtual: false,
      },
    });
    seedEntities(lane);

    const fullHeader = `${LANE_HEADER}\tleftBoundaryTypes\trightBoundaryTypes\tleftVirtual\trightVirtual`;
    const row = [
      'Lane_1',
      'CITY_DRIVING',
      'NO_TURN',
      'FORWARD',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '0:SOLID_WHITE+DOUBLE_YELLOW|2.5:CURB',
      '',
      'false',
      '',
    ].join('\t');
    const result = apply('lane', `${fullHeader}\n${row}`);
    expect(result).toEqual({ ok: true, applied: 1 });

    const next = entities().get('Lane_1');
    expect(next?.entityType).toBe('lane');
    if (next?.entityType !== 'lane') return;
    expect(next.leftBoundary.curve).toBe(leftCurve);
    expect(next.leftBoundary.length).toBe(3);
    expect(next.leftBoundary.boundaryType).toEqual([
      { s: 0, types: ['SOLID_WHITE', 'DOUBLE_YELLOW'] },
      { s: 2.5, types: ['CURB'] },
    ]);
    expect(next.leftBoundary.virtual).toBe(false);
    expect(next.rightBoundary.curve).toBe(rightCurve);
    expect(next.rightBoundary.boundaryType).toEqual([]);
    expect('virtual' in next.rightBoundary).toBe(false);

    // A core-only header preserves existing boundary metadata verbatim.
    const coreRow = [
      'Lane_1',
      'CITY_DRIVING',
      'LEFT_TURN',
      'FORWARD',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
    ].join('\t');
    const coreResult = apply('lane', `${LANE_HEADER}\n${coreRow}`);
    expect(coreResult).toEqual({ ok: true, applied: 1 });
    const afterCore = entities().get('Lane_1');
    if (afterCore?.entityType === 'lane') {
      expect(afterCore.leftBoundary.curve).toBe(leftCurve);
      expect(afterCore.leftBoundary.boundaryType).toEqual([
        { s: 0, types: ['SOLID_WHITE', 'DOUBLE_YELLOW'] },
        { s: 2.5, types: ['CURB'] },
      ]);
      expect(afterCore.leftBoundary.virtual).toBe(false);
      expect(afterCore.rightBoundary.boundaryType).toEqual([]);
      expect('virtual' in afterCore.rightBoundary).toBe(false);
    }

    // Partial trailing columns update only the included side's boundaryType.
    const partialHeader = `${LANE_HEADER}\tleftBoundaryTypes`;
    const partialRow = [
      'Lane_1',
      'CITY_DRIVING',
      'NO_TURN',
      'FORWARD',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'CURB',
    ].join('\t');
    const partialResult = apply('lane', `${partialHeader}\n${partialRow}`);
    expect(partialResult).toEqual({ ok: true, applied: 1 });
    const afterPartial = entities().get('Lane_1');
    if (afterPartial?.entityType === 'lane') {
      expect(afterPartial.leftBoundary.boundaryType).toEqual([{ types: ['CURB'] }]);
      expect(afterPartial.leftBoundary.virtual).toBe(false);
      expect(afterPartial.rightBoundary.curve).toBe(rightCurve);
      expect(afterPartial.rightBoundary.boundaryType).toEqual([]);
    }
  });

  it('creates/replaces roads, deriving non-empty boundaries and preserving equivalent ones', () => {
    const lane1 = makeLane('Lane_1');
    const lane2 = makeLane('Lane_2');
    const existingRoad = makeRoad('road_1', ['Lane_1'], true);
    seedEntities(lane1, lane2, existingRoad);

    const tsv =
      'id\ttype\tjunctionId\tsections\nroad_1\tCITY_ROAD\tJ_1\ts0:Lane_1,Lane_2;s1:Lane_2\nroad_2\t\t\ts0:Lane_1';
    const result = apply('road', tsv);
    expect(result).toEqual({ ok: true, applied: 2 });

    const road1 = entities().get('road_1');
    const road2 = entities().get('road_2');
    expect(road1?.entityType).toBe('road');
    expect(road2?.entityType).toBe('road');
    if (road1?.entityType !== 'road' || road2?.entityType !== 'road') return;
    expect(road1.junctionId).toBe('J_1');
    expect(road1.sections[0]).toMatchObject({ id: 's0', laneIds: ['Lane_1', 'Lane_2'] });
    expect(road1.sections[0]?.boundary?.outerPolygon.edges.length).toBeGreaterThan(0);
    expect(road1.sections[0]?.boundary?.holes).toEqual([]);
    expect(road1.sections[1]?.boundary?.outerPolygon.edges.length).toBeGreaterThan(0);
    expect(road2.sections[0]?.boundary?.outerPolygon.edges.length).toBeGreaterThan(0);

    // Re-applying with equivalent lane membership keeps the derived boundary
    // verbatim (same object identity), while the single mutation stays undoable.
    const preservedBoundary = road1.sections[0]!.boundary;
    const reapplied = apply(
      'road',
      'id\ttype\tjunctionId\tsections\nroad_1\tCITY_ROAD\tJ_2\ts0:Lane_1,Lane_2;s1:Lane_2',
    );
    expect(reapplied).toEqual({ ok: true, applied: 1 });
    const road1After = entities().get('road_1');
    expect(road1After?.entityType).toBe('road');
    if (road1After?.entityType === 'road') {
      expect(road1After.junctionId).toBe('J_2');
      expect(road1After.sections[0]?.boundary).toBe(preservedBoundary);
    }
    useMapStore.temporal.getState().undo();
    const road1Undone = entities().get('road_1');
    if (road1Undone?.entityType === 'road') expect(road1Undone.junctionId).toBe('J_1');

    // A road section whose lanes do not exist keeps no boundary.
    const noLanes = apply(
      'road',
      'id\ttype\tjunctionId\tsections\nroad_empty\tCITY_ROAD\t\ts0:Missing_1',
    );
    expect(noLanes).toEqual({ ok: true, applied: 1 });
    const roadEmpty = entities().get('road_empty');
    expect(roadEmpty?.entityType).toBe('road');
    if (roadEmpty?.entityType === 'road') {
      expect(roadEmpty.sections[0]).toEqual({ id: 's0', laneIds: ['Missing_1'] });
    }

    // Apollo road ids may equal another entity type's id; the editor keeps the
    // lane key intact and stores the road under a disambiguated key + _apolloId.
    const collision = apply(
      'road',
      'id\ttype\tjunctionId\tsections\nLane_1\tCITY_ROAD\t\ts0:Lane_1',
    );
    expect(collision).toEqual({ ok: true, applied: 1 });
    expect(entities().get('Lane_1')?.entityType).toBe('lane');
    const disambiguatedRoad = entities().get('Lane_1__road');
    expect(disambiguatedRoad?.entityType).toBe('road');
    if (disambiguatedRoad?.entityType === 'road') {
      expect(disambiguatedRoad._apolloId).toBe('Lane_1');
    }
  });

  it('overrides derived road boundary edge types and errors on edge-count mismatch', () => {
    const lane1 = makeLane('Lane_1');
    const lane2 = makeLane('Lane_2');
    seedEntities(lane1, lane2);

    const base = apply(
      'road',
      'id\ttype\tjunctionId\tsections\nroad_1\tCITY_ROAD\tJ_1\ts0:Lane_1,Lane_2',
    );
    expect(base).toEqual({ ok: true, applied: 1 });
    const created = entities().get('road_1');
    expect(created?.entityType).toBe('road');
    if (created?.entityType !== 'road') return;
    const derivedBoundary = created.sections[0]!.boundary!;
    expect(derivedBoundary.outerPolygon.edges.length).toBe(2);
    const derivedCurves = derivedBoundary.outerPolygon.edges.map((edge) => edge.curve);

    const overridden = apply(
      'road',
      'id\ttype\tjunctionId\tsections\tboundaryEdgeTypes\nroad_1\tCITY_ROAD\tJ_1\ts0:Lane_1,Lane_2\ts0:outer:RIGHT_BOUNDARY,LEFT_BOUNDARY',
    );
    expect(overridden).toEqual({ ok: true, applied: 1 });
    const road = entities().get('road_1');
    expect(road?.entityType).toBe('road');
    if (road?.entityType !== 'road') return;
    const edges = road.sections[0]!.boundary!.outerPolygon.edges;
    expect(edges.map((edge) => edge.type)).toEqual(['RIGHT_BOUNDARY', 'LEFT_BOUNDARY']);
    edges.forEach((edge, index) => expect(edge.curve).toBe(derivedCurves[index]));

    // Empty type list leaves derived/existing edge types untouched.
    const emptyList = apply(
      'road',
      'id\ttype\tjunctionId\tsections\tboundaryEdgeTypes\nroad_1\tCITY_ROAD\tJ_1\ts0:Lane_1,Lane_2\ts0:outer:',
    );
    expect(emptyList).toEqual({ ok: true, applied: 1 });
    const afterEmpty = entities().get('road_1');
    if (afterEmpty?.entityType === 'road') {
      expect(afterEmpty.sections[0]!.boundary!.outerPolygon.edges.map((edge) => edge.type)).toEqual(
        ['RIGHT_BOUNDARY', 'LEFT_BOUNDARY'],
      );
    }

    // Edge-count mismatch is rejected atomically with a clear error.
    const before = entities();
    const mismatch = apply(
      'road',
      'id\ttype\tjunctionId\tsections\tboundaryEdgeTypes\nroad_1\tCITY_ROAD\tJ_2\ts0:Lane_1,Lane_2\ts0:outer:NORMAL',
    );
    expect(mismatch.ok).toBe(false);
    if (!mismatch.ok) {
      expect(mismatch.error).toContain('outer has 2 edge(s) but 1 type(s) specified');
    }
    expect(entities()).toBe(before);

    const holeError = apply(
      'road',
      'id\ttype\tjunctionId\tsections\tboundaryEdgeTypes\nroad_1\tCITY_ROAD\tJ_1\ts0:Lane_1,Lane_2\ts0:hole0:NORMAL',
    );
    expect(holeError.ok).toBe(false);
    if (!holeError.ok) expect(holeError.error).toContain('has no hole 0');
  });

  it('creates/replaces overlaps, deleting unlisted overlaps and stripping references', () => {
    const polygons = [
      {
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
        ],
      },
    ];
    const existing = makeOverlap('ov_1', polygons);
    const staleOverlap = makeOverlap('ov_old');
    const laneWithOverlaps = makeLane('Lane_1', { overlapIds: ['ov_old', 'ov_1'] });
    seedEntities(existing, staleOverlap, laneWithOverlaps);

    const tsv =
      'id\tobjects\tregionIds\n' +
      'ov_1\tlane:Lane_1:0.5:2.5:true:reg_1|signal:Sig_1|crosswalk:CW_1:reg_2|weird:W_1\treg_1,reg_2\n' +
      'ov_2\tlane:Lane_2::::|stopSign:SS_1\t';
    const result = apply('overlap', tsv);
    expect(result).toEqual({ ok: true, applied: 2 });

    const ov1 = entities().get('ov_1');
    const ov2 = entities().get('ov_2');
    expect(ov1?.entityType).toBe('overlap');
    expect(ov2?.entityType).toBe('overlap');
    if (ov1?.entityType !== 'overlap' || ov2?.entityType !== 'overlap') return;
    expect(ov1._userOverrides).toEqual(['regionOverlaps']);
    expect(ov1.objects).toEqual([
      {
        objectType: 'lane',
        objectId: 'Lane_1',
        laneOverlapInfo: { startS: 0.5, endS: 2.5, isMerge: true, regionOverlapId: 'reg_1' },
      },
      { objectType: 'signal', objectId: 'Sig_1' },
      { objectType: 'crosswalk', objectId: 'CW_1', regionOverlapId: 'reg_2' },
      { objectType: 'unknown', objectId: 'W_1' },
    ]);
    expect(ov1.regionOverlaps).toEqual([
      { id: 'reg_1', polygons },
      { id: 'reg_2', polygons: [] },
    ]);
    expect(ov2.objects).toEqual([
      { objectType: 'lane', objectId: 'Lane_2', laneOverlapInfo: {} },
      { objectType: 'stopSign', objectId: 'SS_1' },
    ]);
    expect(ov2.regionOverlaps).toEqual([]);
    // Unlisted overlap entities are deleted in the same atomic mutation and
    // their ids are stripped from participant overlapIds arrays.
    expect(entities().has('ov_old')).toBe(false);
    const laneAfter = entities().get('Lane_1');
    expect(laneAfter?.entityType).toBe('lane');
    if (laneAfter?.entityType === 'lane') expect(laneAfter.overlapIds).toEqual(['ov_1']);

    // A collision error aborts before deleting any existing overlap.
    const before = entities();
    const collision = apply('overlap', 'id\tobjects\tregionIds\nLane_1\tlane:Lane_2\t');
    expect(collision.ok).toBe(false);
    if (!collision.ok) expect(collision.error).toContain('already exists as lane');
    expect(entities()).toBe(before);
    expect(entities().has('ov_1')).toBe(true);
  });

  it('restores overlap region polygons from regionPolygons and preserves them when empty', () => {
    const existingPolygons = [
      {
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
        ],
      },
    ];
    const existing = makeOverlap('ov_1', existingPolygons);
    seedEntities(existing);

    const tsv =
      'id\tobjects\tregionIds\tregionPolygons\n' +
      'ov_1\tlane:Lane_1\treg_1,reg_2\t10:10+11:10+11:11^12:12+13:12+13:13:5;20:20+21:20+21:21';
    const result = apply('overlap', tsv);
    expect(result).toEqual({ ok: true, applied: 1 });
    const ov = entities().get('ov_1');
    expect(ov?.entityType).toBe('overlap');
    if (ov?.entityType !== 'overlap') return;
    expect(ov.regionOverlaps).toEqual([
      {
        id: 'reg_1',
        polygons: [
          {
            points: [
              { x: 10, y: 10 },
              { x: 11, y: 10 },
              { x: 11, y: 11 },
            ],
          },
          {
            points: [
              { x: 12, y: 12 },
              { x: 13, y: 12 },
              { x: 13, y: 13, z: 5 },
            ],
          },
        ],
      },
      {
        id: 'reg_2',
        polygons: [
          {
            points: [
              { x: 20, y: 20 },
              { x: 21, y: 20 },
              { x: 21, y: 21 },
            ],
          },
        ],
      },
    ]);
    expect(ov._userOverrides).toEqual(['regionOverlaps']);
    expect(ov.objects).toEqual([{ objectType: 'lane', objectId: 'Lane_1', laneOverlapInfo: {} }]);

    // Empty cell preserves existing polygons by region id.
    const preserved = apply(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1,reg_2\t',
    );
    expect(preserved).toEqual({ ok: true, applied: 1 });
    const ovAfter = entities().get('ov_1');
    if (ovAfter?.entityType === 'overlap') {
      expect(ovAfter.regionOverlaps[0]?.polygons).toEqual(ov.regionOverlaps[0]?.polygons);
      expect(ovAfter.regionOverlaps[1]?.polygons).toEqual(ov.regionOverlaps[1]?.polygons);
    }

    // Empty region segments explicitly set zero polygons for that region.
    const emptyRegion = apply(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1,reg_2\t;',
    );
    expect(emptyRegion).toEqual({ ok: true, applied: 1 });
    const ovEmpty = entities().get('ov_1');
    if (ovEmpty?.entityType === 'overlap') {
      expect(ovEmpty.regionOverlaps).toEqual([
        { id: 'reg_1', polygons: [] },
        { id: 'reg_2', polygons: [] },
      ]);
    }

    // Count mismatch rejects atomically without touching existing overlaps.
    const before = entities();
    const bad = apply(
      'overlap',
      'id\tobjects\tregionIds\tregionPolygons\nov_1\tlane:Lane_1\treg_1,reg_2\t0:0+1:0',
    );
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error).toContain('regionPolygons has 1 region(s)');
    expect(entities()).toBe(before);
  });

  it('updates signals positionally, preserving boundary/stopLines and subsignal locations', () => {
    const signal = makeSignal('signal_1');
    seedEntities(signal);

    const result = apply(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\tNO_RIGHT_TURN_ON_RED\tsub_1:ARROW_LEFT,sub_2:CIRCLE',
    );
    expect(result).toEqual({ ok: true, applied: 1 });
    const next = entities().get('Signal_1');
    expect(entities().has('signal_1')).toBe(false);
    expect(next?.entityType).toBe('signal');
    if (next?.entityType !== 'signal') return;
    expect(next.type).toBe('SINGLE');
    expect(next.signInfo).toEqual([{ type: 'NO_RIGHT_TURN_ON_RED' }]);
    expect(next.subsignals).toEqual([
      { id: 'sub_1', type: 'ARROW_LEFT', location: { x: 1, y: 2 } },
      { id: 'sub_2', type: 'CIRCLE' },
    ]);
    expect(next.boundary).toBe(signal.boundary);
    expect(next.stopLines).toBe(signal.stopLines);
    expect(next.overlapIds).toEqual(['ov_signal']);

    // Positional fallback keeps a location even when the subsignal id changes.
    const renamed = apply(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\t\tSub_1:ARROW_RIGHT',
    );
    expect(renamed).toEqual({ ok: true, applied: 1 });
    const afterRename = entities().get('Signal_1');
    if (afterRename?.entityType === 'signal') {
      expect(afterRename.subsignals).toEqual([
        { id: 'Sub_1', type: 'ARROW_RIGHT', location: { x: 1, y: 2 } },
      ]);
    }

    // Optional trailing overlapIds column replaces (empty clears) overlapIds.
    const replaced = apply(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\toverlapIds\nSignal_1\tSINGLE\t\tsub_1:CIRCLE\tov_1,ov_2',
    );
    expect(replaced).toEqual({ ok: true, applied: 1 });
    const afterReplace = entities().get('Signal_1');
    if (afterReplace?.entityType === 'signal') {
      expect(afterReplace.overlapIds).toEqual(['ov_1', 'ov_2']);
    }
    const cleared = apply(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\toverlapIds\nSignal_1\tSINGLE\t\tsub_1:CIRCLE\t',
    );
    expect(cleared).toEqual({ ok: true, applied: 1 });
    const afterClear = entities().get('Signal_1');
    if (afterClear?.entityType === 'signal') expect(afterClear.overlapIds).toEqual([]);

    // Optional trailing stopLines column replaces all curves; empty preserves.
    const withStopLines = apply(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\toverlapIds\tstopLines\nSignal_1\tSINGLE\t\tsub_1:CIRCLE\t\t1:2+3:4^5:6+7:8',
    );
    expect(withStopLines).toEqual({ ok: true, applied: 1 });
    const afterStopLines = entities().get('Signal_1');
    if (afterStopLines?.entityType === 'signal') {
      expect(
        afterStopLines.stopLines.map((curve) =>
          curve.segments.flatMap((segment) => segment.lineSegment.points),
        ),
      ).toEqual([
        [
          { x: 1, y: 2 },
          { x: 3, y: 4 },
        ],
        [
          { x: 5, y: 6 },
          { x: 7, y: 8 },
        ],
      ]);
    }
    const preserveStopLines = apply(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\toverlapIds\tstopLines\nSignal_1\tSINGLE\t\tsub_1:CIRCLE\t\t',
    );
    expect(preserveStopLines).toEqual({ ok: true, applied: 1 });
    const afterPreserve = entities().get('Signal_1');
    if (afterPreserve?.entityType === 'signal' && afterStopLines?.entityType === 'signal') {
      expect(afterPreserve.stopLines).toBe(afterStopLines.stopLines);
    }

    // Explicit subsignal x:y[:z] overrides existing locations; omitted coords
    // fall back to the id/position mapping.
    const withCoords = apply(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\t\tsub_1:CIRCLE:10:20:3.5,sub_2:ARROW_LEFT:7:8',
    );
    expect(withCoords).toEqual({ ok: true, applied: 1 });
    const afterCoords = entities().get('Signal_1');
    if (afterCoords?.entityType === 'signal') {
      expect(afterCoords.subsignals).toEqual([
        { id: 'sub_1', type: 'CIRCLE', location: { x: 10, y: 20, z: 3.5 } },
        { id: 'sub_2', type: 'ARROW_LEFT', location: { x: 7, y: 8 } },
      ]);
    }
    const fallback = apply(
      'signal',
      'id\ttype\tsignInfo\tsubsignals\nSignal_1\tSINGLE\t\tsub_1:CIRCLE,sub_2:ARROW_LEFT',
    );
    expect(fallback).toEqual({ ok: true, applied: 1 });
    const afterFallback = entities().get('Signal_1');
    if (afterFallback?.entityType === 'signal') {
      expect(afterFallback.subsignals).toEqual([
        { id: 'sub_1', type: 'CIRCLE', location: { x: 10, y: 20, z: 3.5 } },
        { id: 'sub_2', type: 'ARROW_LEFT', location: { x: 7, y: 8 } },
      ]);
    }
  });

  it('updates other entities positionally, creates geometry-free rsu, and errors on geometry creation', () => {
    const stop1: StopSignEntity = {
      ...makeStopSign('stopSign_1', 'ONE_WAY'),
      overlapIds: ['ov_a'],
    };
    const stop2: StopSignEntity = {
      ...makeStopSign('stopSign_2', 'TWO_WAY'),
      overlapIds: ['ov_b'],
    };
    const polyline: PolylineEntity = {
      id: 'polyline_1',
      entityType: 'polyline',
      points: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
      ],
    };
    seedEntities(stop1, stop2, polyline);

    const stopResult = apply('stopSign', 'id\ttype\nStopSign_1\tFOUR_WAY\nStopSign_2\t');
    expect(stopResult).toEqual({ ok: true, applied: 2 });
    const next1 = entities().get('StopSign_1');
    const next2 = entities().get('StopSign_2');
    expect(next1?.entityType).toBe('stopSign');
    expect(next2?.entityType).toBe('stopSign');
    if (next1?.entityType !== 'stopSign' || next2?.entityType !== 'stopSign') return;
    expect(next1.type).toBe('FOUR_WAY');
    expect(next1.stopLines).toBe(stop1.stopLines);
    expect('type' in next2).toBe(false);
    expect(next2.stopLines).toBe(stop2.stopLines);
    expect(next1.overlapIds).toEqual(['ov_a']);
    expect(next2.overlapIds).toEqual(['ov_b']);

    const stopOverlap = apply(
      'stopSign',
      'id\ttype\toverlapIds\nStopSign_1\tFOUR_WAY\tov_1,ov_2\nStopSign_2\tTWO_WAY\t',
    );
    expect(stopOverlap).toEqual({ ok: true, applied: 2 });
    const stopAfter1 = entities().get('StopSign_1');
    const stopAfter2 = entities().get('StopSign_2');
    if (stopAfter1?.entityType === 'stopSign')
      expect(stopAfter1.overlapIds).toEqual(['ov_1', 'ov_2']);
    if (stopAfter2?.entityType === 'stopSign') expect(stopAfter2.overlapIds).toEqual([]);

    const polyResult = apply('polyline', 'id\nPolyline_1');
    expect(polyResult).toEqual({ ok: true, applied: 1 });
    const renamedPoly = entities().get('Polyline_1');
    expect(renamedPoly?.entityType).toBe('polyline');
    if (renamedPoly?.entityType === 'polyline') {
      expect(renamedPoly.points).toBe(polyline.points);
    }

    const rsuResult = apply('rsu', 'id\tjunctionId\toverlapIds\nRSU_1\tJ_1\tov_r\nRSU_2\t\t');
    expect(rsuResult).toEqual({ ok: true, applied: 2 });
    expect(entities().get('RSU_1')).toEqual({
      id: 'RSU_1',
      entityType: 'rsu',
      junctionId: 'J_1',
      overlapIds: ['ov_r'],
    } satisfies RSUEntity);
    expect(entities().get('RSU_2')).toEqual({
      id: 'RSU_2',
      entityType: 'rsu',
      junctionId: null,
      overlapIds: [],
    } satisfies RSUEntity);

    // Creating a geometry-requiring entity from attributes alone is a clear error.
    const before = entities();
    const createError = apply('yieldSign', 'id\nYieldSign_1');
    expect(createError.ok).toBe(false);
    if (!createError.ok) {
      expect(createError.error).toContain('Line 2: yieldSign requires geometry');
    }
    expect(entities()).toBe(before);
  });

  it('updates barrierGate, junction, parkingSpace and area scalar attributes', () => {
    const barrier: BarrierGateEntity = {
      id: 'barrierGate_1',
      entityType: 'barrierGate',
      type: 'ROD',
      polygon: { points: [] },
      stopLines: [],
      overlapIds: ['ov_a'],
    };
    const junction: JunctionEntity = {
      id: 'junction_1',
      entityType: 'junction',
      polygon: { points: [] },
      type: 'IN_ROAD',
      overlapIds: [],
    };
    const parking: ParkingSpaceEntity = {
      id: 'parkingSpace_1',
      entityType: 'parkingSpace',
      polygon: { points: [] },
      heading: 10,
      overlapIds: [],
    };
    const area: AreaEntity = {
      id: 'area_1',
      entityType: 'area',
      type: 'Driveable',
      polygon: { points: [] },
      name: 'Old',
      overlapIds: [],
    };
    seedEntities(barrier, junction, parking, area);

    expect(apply('barrierGate', 'id\ttype\toverlapIds\nBarrierGate_1\tFENCE\tov_1')).toEqual({
      ok: true,
      applied: 1,
    });
    expect(entities().get('BarrierGate_1')).toEqual({
      ...barrier,
      id: 'BarrierGate_1',
      type: 'FENCE',
      overlapIds: ['ov_1'],
    });

    expect(apply('junction', 'id\ttype\nJunction_1\tDEAD_END').ok).toBe(true);
    expect(entities().get('Junction_1')).toEqual({
      ...junction,
      id: 'Junction_1',
      type: 'DEAD_END',
    });

    expect(apply('parkingSpace', 'id\theading\nParkingSpace_1\t45')).toEqual({
      ok: true,
      applied: 1,
    });
    expect(entities().get('ParkingSpace_1')).toEqual({
      ...parking,
      id: 'ParkingSpace_1',
      heading: 45,
    });

    expect(apply('area', 'id\ttype\tname\toverlapIds\nArea_1\tCustom2\tNew Name\tov_2')).toEqual({
      ok: true,
      applied: 1,
    });
    expect(entities().get('Area_1')).toEqual({
      ...area,
      id: 'Area_1',
      type: 'Custom2',
      name: 'New Name',
      overlapIds: ['ov_2'],
    });
    expect(apply('area', 'id\ttype\tname\nArea_1\tCustom1\t')).toEqual({
      ok: true,
      applied: 1,
    });
    const clearedArea = entities().get('Area_1');
    expect(clearedArea?.entityType).toBe('area');
    if (clearedArea?.entityType === 'area') {
      expect(clearedArea.type).toBe('Custom1');
      expect('name' in clearedArea).toBe(false);
      expect(clearedArea.overlapIds).toEqual(['ov_2']);
    }
  });

  it('renames geometry-only other entity types (drawing primitives and speedControl)', () => {
    const curveEntity: CatmullRomEntity = {
      id: 'catmullRom_1',
      entityType: 'catmullRom',
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ],
    };
    const speedControl: SpeedControlEntity = {
      id: 'speedControl_1',
      entityType: 'speedControl',
      name: 'Zone',
      speedLimit: 5,
      polygon: {
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
        ],
      },
    };
    seedEntities(curveEntity, speedControl);

    expect(apply('catmullRom', 'id\nCurve_1')).toEqual({ ok: true, applied: 1 });
    expect(entities().has('catmullRom_1')).toBe(false);
    expect(entities().get('Curve_1')).toEqual({ ...curveEntity, id: 'Curve_1' });

    expect(apply('speedControl', 'id\nSpeedControl_A')).toEqual({ ok: true, applied: 1 });
    expect(entities().has('speedControl_1')).toBe(false);
    expect(entities().get('SpeedControl_A')).toEqual({ ...speedControl, id: 'SpeedControl_A' });
  });

  it('applies swap and chain id renames as one atomic batch', () => {
    const laneA = makeLane('lane_a', { speedLimit: 11 });
    const laneB = makeLane('lane_b', { speedLimit: 22 });
    const road = makeRoad('road_1', ['lane_a', 'lane_b']);
    const laneRow = (id: string) => `${id}\tCITY_DRIVING\tNO_TURN\tFORWARD\t\t\t\t\t\t\t\t\t\t`;

    seedEntities(laneA, laneB, road);
    expect(apply('lane', `${LANE_HEADER}\n${laneRow('lane_b')}\n${laneRow('lane_a')}`)).toEqual({
      ok: true,
      applied: 2,
    });
    expect(entities().has('lane_a')).toBe(true);
    expect(entities().has('lane_b')).toBe(true);
    const swappedA = entities().get('lane_a');
    const swappedB = entities().get('lane_b');
    if (swappedA?.entityType !== 'lane' || swappedB?.entityType !== 'lane') return;
    expect(swappedA.centralCurve).toBe(laneB.centralCurve);
    expect(swappedB.centralCurve).toBe(laneA.centralCurve);
    const swappedRoad = entities().get('road_1');
    if (swappedRoad?.entityType === 'road') {
      expect(swappedRoad.sections[0]?.laneIds).toEqual(['lane_b', 'lane_a']);
    }

    // Chain a→b, b→c: first target is occupied by a renamed source and the
    // final c is free; order-independent and committed atomically.
    seedEntities(laneA, laneB, road);
    expect(apply('lane', `${LANE_HEADER}\n${laneRow('lane_b')}\n${laneRow('lane_c')}`)).toEqual({
      ok: true,
      applied: 2,
    });
    expect(entities().has('lane_a')).toBe(false);
    expect(entities().has('lane_b')).toBe(true);
    expect(entities().has('lane_c')).toBe(true);
    const chainedB = entities().get('lane_b');
    const chainedC = entities().get('lane_c');
    if (chainedB?.entityType !== 'lane' || chainedC?.entityType !== 'lane') return;
    expect(chainedB.centralCurve).toBe(laneA.centralCurve);
    expect(chainedC.centralCurve).toBe(laneB.centralCurve);
    const chainedRoad = entities().get('road_1');
    if (chainedRoad?.entityType === 'road') {
      expect(chainedRoad.sections[0]?.laneIds).toEqual(['lane_b', 'lane_c']);
    }

    // Final-mapping collision rejects the whole batch atomically and reports
    // the initiating row line.
    const laneC = makeLane('lane_c');
    seedEntities(laneA, laneB, laneC, road);
    const before = entities();
    const collision = apply('lane', `${LANE_HEADER}\n${laneRow('lane_c')}\n${laneRow('lane_b')}`);
    expect(collision.ok).toBe(false);
    if (!collision.ok) {
      expect(collision.error).toContain('Line 2: cannot rename "lane_a" to "lane_c"');
      expect(collision.error).toContain("id 'lane_c' already exists");
    }
    expect(entities()).toBe(before);
  });

  it('leaves the map untouched on parse/apply errors and respects read-only mode', () => {
    const lane = makeLane('lane_1');
    seedEntities(lane);
    const before = entities();
    useMapStore.temporal.getState().clear();

    const badParse = apply('lane', 'id\tbogus\nx\ty');
    expect(badParse.ok).toBe(false);
    expect(entities()).toBe(before);
    expect(useMapStore.temporal.getState().pastStates).toHaveLength(0);

    const tooMany = apply(
      'lane',
      `${LANE_HEADER}\nL1\tCITY_DRIVING\tNO_TURN\tFORWARD\t\t\t\t\t\t\t\t\t\t\nL2\tCITY_DRIVING\tNO_TURN\tFORWARD\t\t\t\t\t\t\t\t\t\t`,
    );
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) expect(tooMany.error).toContain('exceeds the 1 existing lane(s)');
    expect(entities()).toBe(before);

    useLicenseStore.setState({ state: readOnlyLicenseState });
    const blocked = apply(
      'lane',
      `${LANE_HEADER}\nLane_1\tCITY_DRIVING\tNO_TURN\tFORWARD\t\t\t\t\t\t\t\t\t\t`,
    );
    expect(blocked).toEqual({ ok: false, error: 'editing is disabled in read-only mode' });
    expect(entities()).toBe(before);
  });
});
