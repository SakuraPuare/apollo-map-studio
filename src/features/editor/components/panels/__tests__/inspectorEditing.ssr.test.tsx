import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { EntityForm } from '../InspectorForms';
import { EditorProvider } from '@/stores/context/EditorContext';
import { useLicenseStore } from '@/stores/licenseStore';
import { useMapStore } from '@/stores/mapStore';
import { useUIStore } from '@/stores/uiStore';
import type { LicenseState } from '@/api/license-bridge';
import { laneIsMergeOverridePath } from '@/core/elements/overlap/overridePaths';
import { REGION_OVERLAPS_OVERRIDE_PATH } from '../InspectorForms/overlapOverrides';
import {
  addRoadHole,
  addRoadOuterEdge,
  updateRoadJunctionId,
  updateRoadSectionId,
  updateRoadSectionLaneId,
} from '../InspectorForms/roadFormModel';
import { removeOverlapObject } from '../InspectorForms/overlapModel';
import type {
  BarrierGateEntity,
  Curve,
  ObjectOverlapInfo,
  OverlapEntity,
  ParkingLotEntity,
  PNCJunctionEntity,
  RoadEntity,
  RSUEntity,
  SignalEntity,
  SpeedBumpEntity,
  SpeedControlEntity,
  StopSignEntity,
  YieldSignEntity,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';

const jsxCapture = vi.hoisted(() => ({
  elements: [] as Array<{ type: unknown; props: Record<string, unknown> }>,
}));

function recordCapturedElement(type: unknown, props: unknown): void {
  if (typeof type !== 'string' || typeof props !== 'object' || props === null) return;
  jsxCapture.elements.push({ type, props: props as Record<string, unknown> });
}

vi.mock('react/jsx-runtime', async () => {
  const actual = await vi.importActual<typeof JsxRuntime>('react/jsx-runtime');
  const jsx: typeof actual.jsx = (type, props, key) => {
    recordCapturedElement(type, props);
    return actual.jsx(type, props, key);
  };
  const jsxs: typeof actual.jsxs = (type, props, key) => {
    recordCapturedElement(type, props);
    return actual.jsxs(type, props, key);
  };
  return { ...actual, jsx, jsxs };
});

vi.mock('react/jsx-dev-runtime', async () => {
  const actual = await vi.importActual<typeof JsxDevRuntime>('react/jsx-dev-runtime');
  const jsxDEV: typeof actual.jsxDEV = (...args) => {
    const [type, props] = args;
    recordCapturedElement(type, props);
    return actual.jsxDEV(...args);
  };
  return { ...actual, jsxDEV };
});

const EDITABLE_LICENSE: LicenseState = {
  status: 'trial',
  canEdit: true,
  machineCode: '',
  trialStart: 0,
  trialEnd: 0,
  daysRemaining: 7,
  hoursRemaining: 168,
  license: null,
  checkedAt: 0,
  reason: '',
};

const initialUIState = useUIStore.getState();

function renderForCapture(node: React.ReactElement) {
  jsxCapture.elements = [];
  const actorRef = {
    send: vi.fn(),
    getSnapshot: vi.fn(),
    subscribe: vi.fn(() => ({ unsubscribe: vi.fn() })),
  };
  return renderToStaticMarkup(<EditorProvider actorRef={actorRef as never}>{node}</EditorProvider>);
}

function capturedByTestId(testId: string): { props: Record<string, unknown> } {
  const element = jsxCapture.elements.find(
    (candidate) => candidate.props['data-testid'] === testId,
  );
  if (!element) throw new Error(`expected captured element with data-testid="${testId}"`);
  return element;
}

function changeInput(input: { props: Record<string, unknown> }, value: string) {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
}

function blurInput(input: { props: Record<string, unknown> }) {
  const onBlur = input.props.onBlur;
  if (typeof onBlur !== 'function') throw new Error('expected input blur handler');
  onBlur({ preventDefault: vi.fn(), stopPropagation: vi.fn() });
}

function pressKey(input: { props: Record<string, unknown> }, key: string) {
  const onKeyDown = input.props.onKeyDown;
  if (typeof onKeyDown !== 'function') throw new Error('expected input keydown handler');
  onKeyDown({ key, preventDefault: vi.fn(), stopPropagation: vi.fn() });
}

function commitInput(input: { props: Record<string, unknown> }, value: string) {
  changeInput(input, value);
  blurInput(input);
}

function changeSelect(select: { props: Record<string, unknown> }, value: string) {
  const onChange = select.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected select change handler');
  onChange({ target: { value } });
}

function changeCheckbox(input: { props: Record<string, unknown> }, checked: boolean) {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected checkbox change handler');
  onChange({ target: { checked } });
}

function clickButton(button: { props: Record<string, unknown> }) {
  const onClick = button.props.onClick;
  if (typeof onClick !== 'function') throw new Error('expected button click handler');
  onClick();
}

function seed(entity: MapEntity) {
  useMapStore.setState({ entities: new Map([[entity.id, entity]]) });
}

function live<T extends MapEntity>(id: string): T {
  const entity = useMapStore.getState().entities.get(id);
  if (!entity) throw new Error(`expected entity ${id} in store`);
  return entity as T;
}

function curve(points: GeoPoint[]): Curve {
  return {
    segments: [
      {
        lineSegment: { points },
        s: 0,
        startPosition: points[0] ?? { x: 0, y: 0 },
        heading: 0,
        length: 2,
      },
    ],
  };
}

function makeRoad(overrides: Partial<RoadEntity> = {}): RoadEntity {
  return {
    id: 'road_edit_1',
    entityType: 'road',
    sections: [{ id: 'section_1', laneIds: ['lane_1', 'lane_2'] }],
    junctionId: 'junction_1',
    type: 'CITY_ROAD',
    ...overrides,
  };
}

function makeOverlap(): OverlapEntity {
  return {
    id: 'overlap_edit_1',
    entityType: 'overlap',
    objects: [
      {
        objectType: 'lane',
        objectId: 'lane_a',
        laneOverlapInfo: { startS: 1, endS: 4, isMerge: false, regionOverlapId: 'region_a' },
      },
      { objectType: 'signal', objectId: 'signal_a' },
    ],
    regionOverlaps: [
      {
        id: 'region_a',
        polygons: [
          {
            points: [
              { x: 0, y: 0 },
              { x: 1, y: 0 },
              { x: 1, y: 1 },
            ],
          },
        ],
      },
    ],
  };
}

function makeSignal(): SignalEntity {
  return {
    id: 'signal_edit_1',
    entityType: 'signal',
    boundary: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    subsignals: [{ id: 'sub_1', type: 'CIRCLE', location: { x: 0, y: 0, z: 4.25 } }],
    type: 'MIX_3_VERTICAL',
    overlapIds: ['overlap_1'],
    stopLines: [
      curve([
        { x: 0, y: 0 },
        { x: 2, y: 0 },
      ]),
    ],
    signInfo: [],
  };
}

function makeStopSign(): StopSignEntity {
  return {
    id: 'stop_sign_edit_1',
    entityType: 'stopSign',
    type: 'FOUR_WAY',
    stopLines: [
      curve([
        { x: 0, y: 0 },
        { x: 2, y: 0 },
      ]),
      curve([
        { x: 5, y: 5 },
        { x: 6, y: 5 },
      ]),
    ],
    overlapIds: ['overlap_1'],
  };
}

function makeYieldSign(): YieldSignEntity {
  return {
    id: 'yield_sign_edit_1',
    entityType: 'yieldSign',
    stopLines: [
      curve([
        { x: 0, y: 0 },
        { x: 2, y: 0 },
      ]),
    ],
    overlapIds: [],
  };
}

function makeSpeedBump(): SpeedBumpEntity {
  return {
    id: 'speed_bump_edit_1',
    entityType: 'speedBump',
    position: [
      curve([
        { x: 0, y: 0 },
        { x: 2, y: 0 },
      ]),
      curve([
        { x: 8, y: 8 },
        { x: 9, y: 8 },
      ]),
    ],
    overlapIds: [],
  };
}

function makeBarrierGate(): BarrierGateEntity {
  return {
    id: 'barrier_gate_edit_1',
    entityType: 'barrierGate',
    type: 'FENCE',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    stopLines: [
      curve([
        { x: 0, y: 0 },
        { x: 2, y: 0 },
      ]),
    ],
    overlapIds: [],
  };
}

function makeRsu(): RSUEntity {
  return { id: 'rsu_edit_1', entityType: 'rsu', junctionId: null, overlapIds: ['overlap_1'] };
}

function makePncJunction(): PNCJunctionEntity {
  return {
    id: 'pnc_junction_edit_1',
    entityType: 'pncJunction',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 0 },
      ],
    },
    overlapIds: ['overlap_1'],
    passageGroups: [
      {
        id: 'passagegroup_1',
        passages: [
          {
            id: 'passage_1',
            laneIds: [],
            signalIds: [],
            stopSignIds: [],
            yieldIds: [],
            type: 'ENTRANCE',
          },
        ],
      },
    ],
  };
}

function makeSpeedControl(): SpeedControlEntity {
  return {
    id: 'speed_control_edit_1',
    entityType: 'speedControl',
    name: 'zone',
    speedLimit: 8.33,
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 0 },
      ],
    },
  };
}

function makeParkingLot(): ParkingLotEntity {
  return {
    id: 'parking_lot_edit_1',
    entityType: 'parkingLot',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 0 },
      ],
    },
    overlapIds: [],
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
  useUIStore.setState(initialUIState, true);
  useLicenseStore.setState({ state: EDITABLE_LICENSE, initialized: true });
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  jsxCapture.elements = [];
});

describe('RoadForm non-geometry and boundary editing', () => {
  it('edits section ids, exact lane ids, junction id, and persists through the store', () => {
    const road = makeRoad();
    seed(road);
    renderForCapture(<EntityForm entity={road} />);

    commitInput(capturedByTestId('road-section-0-id'), 'section_exact');
    expect(live<RoadEntity>(road.id).sections[0]!.id).toBe('section_exact');

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    commitInput(capturedByTestId('road-section-0-lane-0'), 'lane_exact');
    expect(live<RoadEntity>(road.id).sections[0]!.laneIds[0]).toBe('lane_exact');

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    clickButton(capturedByTestId('road-section-0-add-lane'));
    expect(live<RoadEntity>(road.id).sections[0]!.laneIds).toHaveLength(3);

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    commitInput(capturedByTestId('road-section-0-lane-2'), 'lane_added');
    expect(live<RoadEntity>(road.id).sections[0]!.laneIds[2]).toBe('lane_added');

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    clickButton(capturedByTestId('road-section-0-remove-lane-2'));
    expect(live<RoadEntity>(road.id).sections[0]!.laneIds).toEqual(['lane_exact', 'lane_2']);

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    commitInput(capturedByTestId('road-junction-id'), 'junction_exact');
    expect(live<RoadEntity>(road.id).junctionId).toBe('junction_exact');

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    commitInput(capturedByTestId('road-junction-id'), '   ');
    expect(live<RoadEntity>(road.id).junctionId).toBeNull();

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    clickButton(capturedByTestId('road-add-section'));
    expect(live<RoadEntity>(road.id).sections).toHaveLength(2);

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    clickButton(capturedByTestId('road-section-1-remove'));
    expect(live<RoadEntity>(road.id).sections).toHaveLength(1);
  });

  it('commits ID text on Enter/blur and reverts drafts on Escape', () => {
    const road = makeRoad();
    seed(road);
    renderForCapture(<EntityForm entity={road} />);

    const sectionId = capturedByTestId('road-section-0-id');
    changeInput(sectionId, 'draft_section');
    expect(live<RoadEntity>(road.id).sections[0]!.id).toBe('section_1');
    pressKey(sectionId, 'Escape');
    expect(live<RoadEntity>(road.id).sections[0]!.id).toBe('section_1');
    changeInput(sectionId, 'enter_section');
    pressKey(sectionId, 'Enter');
    expect(live<RoadEntity>(road.id).sections[0]!.id).toBe('enter_section');

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    const junction = capturedByTestId('road-junction-id');
    changeInput(junction, 'blur_junction');
    expect(live<RoadEntity>(road.id).junctionId).toBe('junction_1');
    blurInput(junction);
    expect(live<RoadEntity>(road.id).junctionId).toBe('blur_junction');
  });

  it('edits outer and hole boundary edge types and numeric points', () => {
    const road = makeRoad({ sections: [{ id: 'section_1', laneIds: [] }] });
    seed(road);
    renderForCapture(<EntityForm entity={road} />);
    clickButton(capturedByTestId('road-section-0-add-boundary'));
    let stored = live<RoadEntity>(road.id);
    expect(stored.sections[0]!.boundary?.outerPolygon.edges).toHaveLength(1);

    renderForCapture(<EntityForm entity={stored} />);
    changeSelect(capturedByTestId('road-boundary-0-outer-edge-0-type'), 'LEFT_BOUNDARY');
    stored = live<RoadEntity>(road.id);
    expect(stored.sections[0]!.boundary?.outerPolygon.edges[0]!.type).toBe('LEFT_BOUNDARY');

    renderForCapture(<EntityForm entity={stored} />);
    changeInput(capturedByTestId('road-boundary-0-outer-edge-0-point-0-x'), '12.5');
    stored = live<RoadEntity>(road.id);
    expect(
      stored.sections[0]!.boundary?.outerPolygon.edges[0]!.curve.segments[0]!.lineSegment.points[0]!
        .x,
    ).toBe(12.5);

    renderForCapture(<EntityForm entity={stored} />);
    commitInput(capturedByTestId('road-section-0-id'), 'renamed_section');
    stored = live<RoadEntity>(road.id);
    expect(stored.sections[0]!.id).toBe('renamed_section');
    expect(
      stored.sections[0]!.boundary?.outerPolygon.edges[0]!.curve.segments[0]!.lineSegment.points[0]!
        .x,
    ).toBe(12.5);

    renderForCapture(<EntityForm entity={stored} />);
    clickButton(capturedByTestId('road-boundary-0-add-outer-edge'));
    expect(live<RoadEntity>(road.id).sections[0]!.boundary?.outerPolygon.edges).toHaveLength(2);

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    clickButton(capturedByTestId('road-boundary-0-outer-edge-1-remove'));
    expect(live<RoadEntity>(road.id).sections[0]!.boundary?.outerPolygon.edges).toHaveLength(1);

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    clickButton(capturedByTestId('road-boundary-0-add-hole'));
    expect(live<RoadEntity>(road.id).sections[0]!.boundary?.holes).toHaveLength(1);

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    clickButton(capturedByTestId('road-boundary-0-hole-0-add-edge'));
    stored = live<RoadEntity>(road.id);
    expect(stored.sections[0]!.boundary?.holes[0]!.edges).toHaveLength(1);

    renderForCapture(<EntityForm entity={stored} />);
    changeInput(capturedByTestId('road-boundary-0-hole-0-edge-0-point-1-y'), '7');
    stored = live<RoadEntity>(road.id);
    expect(
      stored.sections[0]!.boundary?.holes[0]!.edges[0]!.curve.segments[0]!.lineSegment.points[1]!.y,
    ).toBe(7);

    renderForCapture(<EntityForm entity={stored} />);
    clickButton(capturedByTestId('road-boundary-0-remove-hole-0'));
    expect(live<RoadEntity>(road.id).sections[0]!.boundary?.holes).toHaveLength(0);

    renderForCapture(<EntityForm entity={live<RoadEntity>(road.id)} />);
    clickButton(capturedByTestId('road-section-0-remove-boundary'));
    expect(live<RoadEntity>(road.id).sections[0]!.boundary).toBeUndefined();
  });

  it('pure road helpers are no-ops for missing sections and out-of-range edges', () => {
    const road = makeRoad();
    expect(updateRoadSectionId(road, 5, 'x')).toBe(road);
    expect(updateRoadSectionLaneId(road, 0, 9, 'x')).toBe(road);
    expect(updateRoadJunctionId(road, ' junction_1 ')).toBe(road);
    expect(addRoadHole(road, 0).sections[0]!.boundary?.holes).toHaveLength(1);
    expect(addRoadOuterEdge(road, 0).sections[0]!.boundary?.outerPolygon.edges).toHaveLength(1);
  });
});

describe('OverlapForm editing and pin semantics', () => {
  it('edits object type/id/lane ranges/isMerge and adds/removes objects', () => {
    const overlap = makeOverlap();
    seed(overlap);
    renderForCapture(<EntityForm entity={overlap} />);

    commitInput(capturedByTestId('overlap-object-0-id'), 'lane_exact');
    expect(live<OverlapEntity>(overlap.id).objects[0]!.objectId).toBe('lane_exact');

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    changeInput(capturedByTestId('overlap-object-0-start-s'), '2.5');
    expect(
      (
        live<OverlapEntity>(overlap.id).objects[0] as Extract<
          ObjectOverlapInfo,
          { objectType: 'lane' }
        >
      ).laneOverlapInfo.startS,
    ).toBe(2.5);

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    changeInput(capturedByTestId('overlap-object-0-end-s'), '');
    const laneObj = live<OverlapEntity>(overlap.id).objects[0] as Extract<
      ObjectOverlapInfo,
      { objectType: 'lane' }
    >;
    expect(laneObj.laneOverlapInfo.endS).toBeUndefined();

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    changeCheckbox(capturedByTestId('overlap-object-0-is-merge'), true);
    expect(live<OverlapEntity>(overlap.id)._userOverrides).toContain(laneIsMergeOverridePath(0));

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    commitInput(capturedByTestId('overlap-object-0-region-overlap-id'), 'region_b');
    const updated = live<OverlapEntity>(overlap.id);
    expect(
      (updated.objects[0] as Extract<ObjectOverlapInfo, { objectType: 'lane' }>).laneOverlapInfo
        .regionOverlapId,
    ).toBe('region_b');
    expect(updated._userOverrides).toContain(REGION_OVERLAPS_OVERRIDE_PATH);

    renderForCapture(<EntityForm entity={updated} />);
    changeSelect(capturedByTestId('overlap-object-1-type'), 'crosswalk');
    expect(live<OverlapEntity>(overlap.id).objects[1]!.objectType).toBe('crosswalk');

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    clickButton(capturedByTestId('overlap-add-object'));
    expect(live<OverlapEntity>(overlap.id).objects).toHaveLength(3);

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    clickButton(capturedByTestId('overlap-object-2-remove'));
    expect(live<OverlapEntity>(overlap.id).objects).toHaveLength(2);
  });

  it('edits region ids and numeric polygon points, auto-pinning regionOverlaps', () => {
    const overlap = makeOverlap();
    seed(overlap);
    renderForCapture(<EntityForm entity={overlap} />);
    expect(capturedByTestId('overlap-region-0-polygon-0-point-0-x').props.value).toBe(0);

    changeInput(capturedByTestId('overlap-region-0-polygon-0-point-0-x'), '3');
    let stored = live<OverlapEntity>(overlap.id);
    expect(stored.regionOverlaps[0]!.polygons[0]!.points[0]).toEqual({ x: 3, y: 0 });
    expect(stored._userOverrides).toContain(REGION_OVERLAPS_OVERRIDE_PATH);

    renderForCapture(<EntityForm entity={stored} />);
    clickButton(capturedByTestId('overlap-region-0-polygon-0-add-point'));
    expect(live<OverlapEntity>(overlap.id).regionOverlaps[0]!.polygons[0]!.points).toHaveLength(4);

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    clickButton(capturedByTestId('overlap-region-0-polygon-0-remove-point-3'));
    expect(live<OverlapEntity>(overlap.id).regionOverlaps[0]!.polygons[0]!.points).toHaveLength(3);

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    clickButton(capturedByTestId('overlap-region-0-add-polygon'));
    expect(live<OverlapEntity>(overlap.id).regionOverlaps[0]!.polygons).toHaveLength(2);

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    clickButton(capturedByTestId('overlap-region-0-polygon-1-remove'));
    expect(live<OverlapEntity>(overlap.id).regionOverlaps[0]!.polygons).toHaveLength(1);

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    commitInput(capturedByTestId('overlap-region-0-id'), 'region_renamed');
    stored = live<OverlapEntity>(overlap.id);
    expect(stored.regionOverlaps[0]!.id).toBe('region_renamed');
    expect(
      (stored.objects[0] as Extract<ObjectOverlapInfo, { objectType: 'lane' }>).laneOverlapInfo
        .regionOverlapId,
    ).toBe('region_renamed');

    renderForCapture(<EntityForm entity={stored} />);
    clickButton(capturedByTestId('overlap-add-region'));
    expect(live<OverlapEntity>(overlap.id).regionOverlaps).toHaveLength(2);

    renderForCapture(<EntityForm entity={live<OverlapEntity>(overlap.id)} />);
    clickButton(capturedByTestId('overlap-region-1-remove'));
    expect(live<OverlapEntity>(overlap.id).regionOverlaps).toHaveLength(1);
  });

  it('removing an object remaps later isMerge pin paths', () => {
    const entity: OverlapEntity = {
      ...makeOverlap(),
      objects: [
        { objectType: 'signal', objectId: 'signal_a' },
        { objectType: 'lane', objectId: 'lane_a', laneOverlapInfo: { isMerge: true } },
      ],
      _userOverrides: [laneIsMergeOverridePath(1)],
    };
    const next = removeOverlapObject(entity, 0);
    expect(next._userOverrides).toEqual([laneIsMergeOverridePath(0)]);
  });
});

describe('PNC junction editing', () => {
  it('edits passage group/passage ids and overlapIds', () => {
    const pnc = makePncJunction();
    seed(pnc);
    renderForCapture(<EntityForm entity={pnc} />);

    commitInput(capturedByTestId('pnc-group-0-id'), 'group_exact');
    let stored = live<PNCJunctionEntity>(pnc.id);
    expect(stored.passageGroups[0]!.id).toBe('group_exact');

    renderForCapture(<EntityForm entity={stored} />);
    commitInput(capturedByTestId('pnc-group-0-passage-0-id'), 'passage_exact');
    stored = live<PNCJunctionEntity>(pnc.id);
    expect(stored.passageGroups[0]!.passages[0]!.id).toBe('passage_exact');

    renderForCapture(<EntityForm entity={stored} />);
    commitInput(capturedByTestId('map-overlap-ids'), 'overlap_a, overlap_b');
    stored = live<PNCJunctionEntity>(pnc.id);
    expect(stored.overlapIds).toEqual(['overlap_a', 'overlap_b']);
  });
});

describe('Signal and simple line forms editing', () => {
  it('edits signal stop-line numeric points and subsignal id/location', () => {
    const signal = makeSignal();
    seed(signal);
    renderForCapture(<EntityForm entity={signal} />);

    changeInput(capturedByTestId('signal-stop-lines-0-point-0-x'), '1.25');
    let stored = live<SignalEntity>(signal.id);
    expect(stored.stopLines[0]!.segments[0]!.lineSegment.points[0]!.x).toBe(1.25);

    renderForCapture(<EntityForm entity={stored} />);
    clickButton(capturedByTestId('signal-stop-lines-add-curve'));
    expect(live<SignalEntity>(signal.id).stopLines).toHaveLength(2);

    renderForCapture(<EntityForm entity={live<SignalEntity>(signal.id)} />);
    clickButton(capturedByTestId('signal-stop-lines-remove-curve-1'));
    expect(live<SignalEntity>(signal.id).stopLines).toHaveLength(1);

    renderForCapture(<EntityForm entity={live<SignalEntity>(signal.id)} />);
    commitInput(capturedByTestId('signal-subsignal-0-id'), 'sub_exact');
    expect(live<SignalEntity>(signal.id).subsignals[0]!.id).toBe('sub_exact');

    renderForCapture(<EntityForm entity={live<SignalEntity>(signal.id)} />);
    changeInput(capturedByTestId('signal-subsignal-0-location-x'), '7');
    changeInput(capturedByTestId('signal-subsignal-0-location-y'), '8');
    changeInput(capturedByTestId('signal-subsignal-0-location-z'), '');
    stored = live<SignalEntity>(signal.id);
    expect(stored.subsignals[0]!.location).toEqual({ x: 7, y: 8 });

    renderForCapture(<EntityForm entity={stored} />);
    changeInput(capturedByTestId('signal-subsignal-0-location-x'), '');
    expect(live<SignalEntity>(signal.id).subsignals[0]!.location).toBeUndefined();
  });

  it('edits stopSign, yieldSign, speedBump, and barrierGate multi-curve points', () => {
    const stopSign = makeStopSign();
    seed(stopSign);
    renderForCapture(<EntityForm entity={stopSign} />);
    changeInput(capturedByTestId('stop-sign-stop-lines-0-point-1-x'), '3');
    expect(
      live<StopSignEntity>(stopSign.id).stopLines[0]!.segments[0]!.lineSegment.points[1]!.x,
    ).toBe(3);
    expect(
      live<StopSignEntity>(stopSign.id).stopLines[1]!.segments[0]!.lineSegment.points[0]!.x,
    ).toBe(5);
    renderForCapture(<EntityForm entity={live<StopSignEntity>(stopSign.id)} />);
    clickButton(capturedByTestId('stop-sign-stop-lines-add-curve'));
    expect(live<StopSignEntity>(stopSign.id).stopLines).toHaveLength(3);
    renderForCapture(<EntityForm entity={live<StopSignEntity>(stopSign.id)} />);
    clickButton(capturedByTestId('stop-sign-stop-lines-remove-curve-2'));
    expect(live<StopSignEntity>(stopSign.id).stopLines).toHaveLength(2);

    const yieldSign = makeYieldSign();
    seed(yieldSign);
    renderForCapture(<EntityForm entity={yieldSign} />);
    changeInput(capturedByTestId('yield-sign-stop-lines-0-point-0-x'), '4');
    expect(
      live<YieldSignEntity>(yieldSign.id).stopLines[0]!.segments[0]!.lineSegment.points[0]!.x,
    ).toBe(4);

    const speedBump = makeSpeedBump();
    seed(speedBump);
    renderForCapture(<EntityForm entity={speedBump} />);
    changeInput(capturedByTestId('speed-bump-position-1-point-0-y'), '9');
    expect(
      live<SpeedBumpEntity>(speedBump.id).position[1]!.segments[0]!.lineSegment.points[0]!.y,
    ).toBe(9);

    const barrierGate = makeBarrierGate();
    seed(barrierGate);
    renderForCapture(<EntityForm entity={barrierGate} />);
    changeInput(capturedByTestId('barrier-gate-stop-lines-0-point-0-x'), '6');
    expect(
      live<BarrierGateEntity>(barrierGate.id).stopLines[0]!.segments[0]!.lineSegment.points[0]!.x,
    ).toBe(6);
  });

  it('edits overlapIds lists and RSU/speedControl/parkingLot attributes', () => {
    const rsu = makeRsu();
    seed(rsu);
    renderForCapture(<EntityForm entity={rsu} />);
    commitInput(capturedByTestId('map-overlap-ids'), 'overlap_1, overlap_2');
    expect(live<RSUEntity>(rsu.id).overlapIds).toEqual(['overlap_1', 'overlap_2']);

    renderForCapture(<EntityForm entity={live<RSUEntity>(rsu.id)} />);
    commitInput(capturedByTestId('rsu-junction-id'), 'junction_rsu');
    expect(live<RSUEntity>(rsu.id).junctionId).toBe('junction_rsu');
    renderForCapture(<EntityForm entity={live<RSUEntity>(rsu.id)} />);
    commitInput(capturedByTestId('rsu-junction-id'), '');
    expect(live<RSUEntity>(rsu.id).junctionId).toBeNull();

    const speedControl = makeSpeedControl();
    seed(speedControl);
    renderForCapture(<EntityForm entity={speedControl} />);
    commitInput(capturedByTestId('speed-control-name'), 'school');
    expect(live<SpeedControlEntity>(speedControl.id).name).toBe('school');
    renderForCapture(<EntityForm entity={live<SpeedControlEntity>(speedControl.id)} />);
    changeInput(capturedByTestId('speed-control-speed-limit'), '11.1');
    expect(live<SpeedControlEntity>(speedControl.id).speedLimit).toBe(11.1);
    renderForCapture(<EntityForm entity={live<SpeedControlEntity>(speedControl.id)} />);
    changeInput(capturedByTestId('map-geometry-point-0-x'), '4');
    expect(live<SpeedControlEntity>(speedControl.id).polygon.points[0]!.x).toBe(4);

    const parkingLot = makeParkingLot();
    seed(parkingLot);
    renderForCapture(<EntityForm entity={parkingLot} />);
    commitInput(capturedByTestId('map-overlap-ids'), 'overlap_lot');
    expect(live<ParkingLotEntity>(parkingLot.id).overlapIds).toEqual(['overlap_lot']);
    renderForCapture(<EntityForm entity={live<ParkingLotEntity>(parkingLot.id)} />);
    changeInput(capturedByTestId('map-geometry-point-0-y'), '2');
    expect(live<ParkingLotEntity>(parkingLot.id).polygon.points[0]!.y).toBe(2);
  });
});
