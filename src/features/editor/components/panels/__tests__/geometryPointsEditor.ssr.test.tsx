import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { EntityForm } from '../InspectorForms';
import {
  addGeometryPoint,
  applyGeometryPoints,
  closePolygonPoints,
  getGeometryPointsView,
  openPolygonPoints,
  removeGeometryPoint,
} from '../InspectorForms/geometryPointsModel';
import { EditorProvider } from '@/stores/context/EditorContext';
import { useLicenseStore } from '@/stores/licenseStore';
import { useMapStore } from '@/stores/mapStore';
import { useUIStore } from '@/stores/uiStore';
import type { LicenseState } from '@/api/license-bridge';
import type {
  AreaEntity,
  BarrierGateEntity,
  ClearAreaEntity,
  CrosswalkEntity,
  Curve,
  JunctionEntity,
  LaneEntity,
  ParkingSpaceEntity,
  PNCJunctionEntity,
  RoadEntity,
  SpeedBumpEntity,
  StopSignEntity,
  YieldSignEntity,
} from '@/types/apollo';
import type { GeoPoint, MapEntity, PolylineEntity } from '@/types/entities';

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

function maybeCapturedByTestId(testId: string): { props: Record<string, unknown> } | undefined {
  return jsxCapture.elements.find((candidate) => candidate.props['data-testid'] === testId);
}

function changeInput(input: { props: Record<string, unknown> }, value: string) {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
}

function pressKey(input: { props: Record<string, unknown> }, key: string) {
  const onKeyDown = input.props.onKeyDown;
  if (typeof onKeyDown !== 'function') throw new Error('expected input keydown handler');
  onKeyDown({ key, preventDefault: vi.fn(), stopPropagation: vi.fn() });
}

function clickButton(button: { props: Record<string, unknown> }) {
  const onClick = button.props.onClick;
  if (typeof onClick !== 'function') throw new Error('expected button click handler');
  onClick();
}

function seed(entity: MapEntity) {
  useMapStore.setState({ entities: new Map([[entity.id, entity]]) });
}

function live(id: string): MapEntity {
  const entity = useMapStore.getState().entities.get(id);
  if (!entity) throw new Error(`expected entity ${id} in store`);
  return entity;
}

function polygonPoints(entity: MapEntity): GeoPoint[] {
  if (!('polygon' in entity)) throw new Error(`expected polygon entity, got ${entity.entityType}`);
  return entity.polygon.points;
}

function lineCurvesOf(entity: MapEntity): Curve[] {
  if (entity.entityType === 'speedBump') return entity.position;
  if (
    entity.entityType === 'stopSign' ||
    entity.entityType === 'yieldSign' ||
    entity.entityType === 'barrierGate'
  ) {
    return entity.stopLines;
  }
  throw new Error(`expected line entity, got ${entity.entityType}`);
}

// ─── Fixtures ────────────────────────────────────────────────────────────────

function makeCurve(points: GeoPoint[], withStaleMetadata = false): Curve {
  return {
    segments: [
      {
        lineSegment: { points },
        ...(withStaleMetadata
          ? { s: 5, startPosition: { x: 9, y: 9 }, heading: 1.2, length: 99 }
          : {}),
      },
    ],
  };
}

function makeLane(id = 'lane_1'): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: makeCurve([
      { x: 0, y: 0 },
      { x: 0.0001, y: 0.00005 },
      { x: 0.0002, y: 0 },
    ]),
    leftBoundary: {
      curve: { segments: [] },
      length: 0,
      boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
    },
    rightBoundary: {
      curve: { segments: [] },
      length: 0,
      boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
    },
    length: 0,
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
  };
}

function closedSquare(): GeoPoint[] {
  return [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
    { x: 0, y: 0 },
  ];
}

function openSquare(): GeoPoint[] {
  return [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];
}

function makeJunction(): JunctionEntity {
  return {
    id: 'junction_1',
    entityType: 'junction',
    polygon: { points: closedSquare() },
    type: 'CROSS_ROAD',
    overlapIds: [],
  };
}

function makePncJunction(): PNCJunctionEntity {
  return {
    id: 'pnc_junction_1',
    entityType: 'pncJunction',
    polygon: { points: closedSquare() },
    overlapIds: [],
    passageGroups: [],
  };
}

function makeCrosswalk(): CrosswalkEntity {
  return {
    id: 'crosswalk_1',
    entityType: 'crosswalk',
    polygon: { points: closedSquare() },
    overlapIds: [],
  };
}

function makeClearArea(): ClearAreaEntity {
  return {
    id: 'clear_area_1',
    entityType: 'clearArea',
    polygon: { points: closedSquare() },
    overlapIds: [],
  };
}

function makeArea(): AreaEntity {
  return {
    id: 'area_1',
    entityType: 'area',
    type: 'Driveable',
    name: 'Bay',
    polygon: { points: closedSquare() },
    overlapIds: [],
  };
}

function makeParkingSpace(): ParkingSpaceEntity {
  return {
    id: 'parking_space_1',
    entityType: 'parkingSpace',
    polygon: { points: openSquare() },
    heading: 0,
    overlapIds: [],
  };
}

function makeStopSign(): StopSignEntity {
  return {
    id: 'stop_sign_1',
    entityType: 'stopSign',
    type: 'FOUR_WAY',
    stopLines: [
      makeCurve(
        [
          { x: 0, y: 0 },
          { x: 2, y: 0 },
        ],
        true,
      ),
      makeCurve([
        { x: 5, y: 5 },
        { x: 6, y: 5 },
      ]),
    ],
    overlapIds: [],
  };
}

function makeYieldSign(): YieldSignEntity {
  return {
    id: 'yield_sign_1',
    entityType: 'yieldSign',
    stopLines: [
      makeCurve(
        [
          { x: 0, y: 0 },
          { x: 2, y: 0 },
        ],
        true,
      ),
    ],
    overlapIds: [],
  };
}

function makeSpeedBump(): SpeedBumpEntity {
  return {
    id: 'speed_bump_1',
    entityType: 'speedBump',
    position: [
      makeCurve(
        [
          { x: 0, y: 0 },
          { x: 2, y: 0 },
        ],
        true,
      ),
      makeCurve([
        { x: 8, y: 8 },
        { x: 9, y: 8 },
      ]),
    ],
    overlapIds: [],
  };
}

function makeBarrierGate(): BarrierGateEntity {
  return {
    id: 'barrier_gate_1',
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
      makeCurve(
        [
          { x: 0, y: 0 },
          { x: 2, y: 0 },
        ],
        true,
      ),
    ],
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

// ─── Pure model ──────────────────────────────────────────────────────────────

describe('geometryPointsModel', () => {
  it('exposes distinct vertices for closed rings and keeps parking spaces open', () => {
    const junctionView = getGeometryPointsView(makeJunction());
    expect(junctionView).toMatchObject({ kind: 'polygon', closed: true, minPoints: 3 });
    expect(junctionView?.points).toHaveLength(4);

    const parkingView = getGeometryPointsView(makeParkingSpace());
    expect(parkingView).toMatchObject({ kind: 'polygon', closed: false, minPoints: 3 });
    expect(parkingView?.points).toHaveLength(4);

    expect(getGeometryPointsView(makeLane())).toMatchObject({ kind: 'lane', minPoints: 2 });
    expect(getGeometryPointsView(makeLane())?.points).toHaveLength(3);
    expect(getGeometryPointsView(makeStopSign())).toMatchObject({
      kind: 'line',
      minPoints: 2,
      curveCount: 2,
    });
    expect(getGeometryPointsView(makeStopSign())?.points).toHaveLength(2);
    const polyline: PolylineEntity = { id: 'polyline_1', entityType: 'polyline', points: [] };
    expect(getGeometryPointsView(polyline)).toBeNull();
  });

  it('rewrites polygon rings with the per-element closure convention', () => {
    const edited = [{ x: 1, y: 1 }, ...openSquare().slice(1)];
    const junction = applyGeometryPoints(makeJunction(), edited);
    const junctionPoints = polygonPoints(junction);
    expect(junctionPoints).toHaveLength(5);
    expect(junctionPoints[0]).toEqual({ x: 1, y: 1 });
    expect(junctionPoints[4]).toEqual({ x: 1, y: 1 });

    const parking = applyGeometryPoints(makeParkingSpace(), edited);
    const parkingPoints = polygonPoints(parking);
    expect(parkingPoints).toHaveLength(4);
    expect(parkingPoints[0]).toEqual({ x: 1, y: 1 });
    expect(parkingPoints[3]).toEqual({ x: 0, y: 10 });
  });

  it('preserves z on polygon vertices and exposes ring helpers', () => {
    const closed = closePolygonPoints([
      { x: 0, y: 0, z: 3 },
      { x: 1, y: 0, z: 4 },
      { x: 1, y: 1, z: 5 },
    ]);
    expect(closed).toHaveLength(4);
    expect(closed[3]).toEqual({ x: 0, y: 0, z: 3 });
    expect(openPolygonPoints(closed)).toEqual([
      { x: 0, y: 0, z: 3 },
      { x: 1, y: 0, z: 4 },
      { x: 1, y: 1, z: 5 },
    ]);
  });

  it('appends polygon vertices at the closing-edge midpoint and extends lines', () => {
    const polygonPointsNext = addGeometryPoint({
      kind: 'polygon',
      points: openSquare(),
    });
    expect(polygonPointsNext).toHaveLength(5);
    expect(polygonPointsNext[4]).toEqual({ x: 0, y: 5 });

    const linePointsNext = addGeometryPoint({
      kind: 'line',
      points: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
      ],
    });
    expect(linePointsNext[2]).toEqual({ x: 4, y: 0 });
  });

  it('refuses to remove vertices below the minimum count', () => {
    const twoPoints = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];
    expect(removeGeometryPoint(twoPoints, 0, 2)).toBeNull();
    expect(removeGeometryPoint(twoPoints, 5, 2)).toBeNull();
    expect(removeGeometryPoint(openSquare(), 1, 3)).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]);
  });
});

// ─── Lane ────────────────────────────────────────────────────────────────────

describe('lane numeric centerline editing', () => {
  it('updates centralCurve, derived samples, boundaries and length through the store', () => {
    const entity = makeLane();
    const road: RoadEntity = {
      id: 'road_1',
      entityType: 'road',
      sections: [{ id: 'section_1', laneIds: [entity.id] }],
      junctionId: null,
      type: 'CITY_ROAD',
    };
    useMapStore.setState({
      entities: new Map<string, MapEntity>([
        [entity.id, entity],
        [road.id, road],
      ]),
    });

    renderForCapture(<EntityForm entity={entity} />);
    changeInput(capturedByTestId('map-geometry-point-1-x'), '0.00015');

    const stored = live(entity.id) as LaneEntity;
    expect(stored.centralCurve.segments).toHaveLength(1);
    const segment = stored.centralCurve.segments[0]!;
    expect(segment.lineSegment.points[1]).toEqual({ x: 0.00015, y: 0.00005 });
    expect(segment.startPosition).toEqual({ x: 0, y: 0 });
    expect(segment.heading).toBeTypeOf('number');
    expect(segment.length).toBeGreaterThan(0);
    const laneLength = stored.length ?? 0;
    expect(laneLength).toBeGreaterThan(0);

    const leftBoundaryPoints = stored.leftBoundary.curve.segments[0]!.lineSegment.points;
    const rightBoundaryPoints = stored.rightBoundary.curve.segments[0]!.lineSegment.points;
    expect(leftBoundaryPoints).toHaveLength(3);
    expect(rightBoundaryPoints).toHaveLength(3);
    expect(stored.leftSamples).toHaveLength(3);
    expect(stored.rightSamples).toHaveLength(3);
    expect(stored.leftSamples[0]!.s).toBe(0);
    expect(stored.leftSamples[2]!.s).toBeCloseTo(laneLength, 6);
    expect(stored.leftBoundary.length).toBeGreaterThan(0);
    expect(stored.rightBoundary.length).toBeGreaterThan(0);

    const storedRoad = live(road.id) as RoadEntity;
    expect(storedRoad.sections[0]?.boundary).toBeDefined();
  });

  it('adds and removes centerline vertices and stops at the two-point minimum', () => {
    const entity = makeLane();
    seed(entity);
    renderForCapture(<EntityForm entity={entity} />);

    clickButton(capturedByTestId('map-geometry-add-point'));
    const added = live(entity.id) as LaneEntity;
    const addedPoints = added.centralCurve.segments[0]!.lineSegment.points;
    expect(addedPoints).toHaveLength(4);
    expect(addedPoints[3]!.x).toBeCloseTo(0.0003, 12);
    expect(addedPoints[3]!.y).toBeCloseTo(-0.00005, 12);

    renderForCapture(<EntityForm entity={added} />);
    clickButton(capturedByTestId('map-geometry-remove-point-1'));
    const removed = live(entity.id) as LaneEntity;
    expect(removed.centralCurve.segments[0]!.lineSegment.points).toHaveLength(3);

    renderForCapture(<EntityForm entity={removed} />);
    clickButton(capturedByTestId('map-geometry-remove-point-0'));
    const twoPoint = live(entity.id) as LaneEntity;
    expect(twoPoint.centralCurve.segments[0]!.lineSegment.points).toHaveLength(2);

    renderForCapture(<EntityForm entity={twoPoint} />);
    expect(capturedByTestId('map-geometry-remove-point-0').props.disabled).toBe(true);
    clickButton(capturedByTestId('map-geometry-remove-point-0'));
    expect(
      (live(entity.id) as LaneEntity).centralCurve.segments[0]!.lineSegment.points,
    ).toHaveLength(2);
  });

  it('keeps x and y edits when they happen before a re-render', () => {
    const entity = makeLane();
    seed(entity);
    renderForCapture(<EntityForm entity={entity} />);
    changeInput(capturedByTestId('map-geometry-point-2-x'), '0.0004');
    changeInput(capturedByTestId('map-geometry-point-2-y'), '0.0003');
    const stored = live(entity.id) as LaneEntity;
    expect(stored.centralCurve.segments[0]!.lineSegment.points[2]).toEqual({
      x: 0.0004,
      y: 0.0003,
    });
  });

  it('edits derived left/right boundary points numerically and pins the overrides', () => {
    const entity = makeLane();
    seed(entity);
    renderForCapture(<EntityForm entity={entity} />);
    changeInput(capturedByTestId('map-geometry-point-0-x'), '0.00001');
    const derived = live(entity.id) as LaneEntity;
    renderForCapture(<EntityForm entity={derived} />);

    const leftX = capturedByTestId('lane-boundary-left-point-0-x');
    const rightX = capturedByTestId('lane-boundary-right-point-0-x');
    expect(leftX.props.readOnly).toBe(false);
    expect(rightX.props.readOnly).toBe(false);
    expect(typeof leftX.props.value).toBe('number');
    expect(typeof rightX.props.value).toBe('number');

    const originalRight = derived.rightBoundary.curve;
    changeInput(capturedByTestId('lane-boundary-left-point-1-x'), '0.00042');
    const stored = live(entity.id) as LaneEntity;
    expect(stored.leftBoundary.curve.segments[0]!.lineSegment.points[1]!.x).toBe(0.00042);
    expect(stored.leftBoundary.length).toBeGreaterThan(0);
    expect(stored.rightBoundary.curve).toBe(originalRight);
    expect(stored._userOverrides).toEqual(
      expect.arrayContaining(['leftBoundary.curve', 'leftBoundary.length']),
    );

    // A later centerline edit must not clobber the authored boundary curve.
    const authoredLeft = stored.leftBoundary.curve;
    renderForCapture(<EntityForm entity={stored} />);
    changeInput(capturedByTestId('map-geometry-point-0-y'), '0.00002');
    const afterCenterline = live(entity.id) as LaneEntity;
    expect(afterCenterline.leftBoundary.curve).toBe(authoredLeft);
  });

  it('edits the lane overlapIds list through the shared field', () => {
    const entity = makeLane();
    seed(entity);
    renderForCapture(<EntityForm entity={entity} />);
    const input = capturedByTestId('map-overlap-ids');
    expect(input.props.value).toBe('');
    changeInput(input, 'overlap_a, overlap_b');
    expect((live(entity.id) as LaneEntity).overlapIds).toEqual([]);
    pressKey(input, 'Escape');
    expect((live(entity.id) as LaneEntity).overlapIds).toEqual([]);
    changeInput(input, 'overlap_a, overlap_b');
    pressKey(input, 'Enter');
    expect((live(entity.id) as LaneEntity).overlapIds).toEqual(['overlap_a', 'overlap_b']);
  });

  it('adds and removes lane boundary vertices and edits width samples', () => {
    const entity = makeLane();
    seed(entity);
    renderForCapture(<EntityForm entity={entity} />);
    changeInput(capturedByTestId('map-geometry-point-0-x'), '0.00001');
    const derived = live(entity.id) as LaneEntity;
    renderForCapture(<EntityForm entity={derived} />);

    const beforeBoundaryCount = curvePointCount(derived.leftBoundary.curve);
    clickButton(capturedByTestId('lane-boundary-left-add-point'));
    const grown = live(entity.id) as LaneEntity;
    expect(curvePointCount(grown.leftBoundary.curve)).toBe(beforeBoundaryCount + 1);

    renderForCapture(<EntityForm entity={grown} />);
    clickButton(capturedByTestId('lane-boundary-left-remove-point-1'));
    const shrunk = live(entity.id) as LaneEntity;
    expect(curvePointCount(shrunk.leftBoundary.curve)).toBe(beforeBoundaryCount);

    renderForCapture(<EntityForm entity={shrunk} />);
    expect(capturedByTestId('lane-samples-left-width-0').props.value).toBe(1.5);
    changeInput(capturedByTestId('lane-samples-left-width-1'), '2.4');
    const resampled = live(entity.id) as LaneEntity;
    expect(resampled.leftSamples.map((sample) => sample.width)).toEqual([1.5, 2.4, 1.5]);
    expect(resampled._userOverrides).toContain('leftSamples');
    expect(resampled.rightSamples).toEqual(shrunk.rightSamples);

    renderForCapture(<EntityForm entity={resampled} />);
    clickButton(capturedByTestId('lane-samples-right-add'));
    const withRightSample = live(entity.id) as LaneEntity;
    expect(withRightSample.rightSamples).toHaveLength(resampled.rightSamples.length + 1);
    expect(withRightSample._userOverrides).toContain('rightSamples');

    renderForCapture(<EntityForm entity={withRightSample} />);
    clickButton(capturedByTestId('lane-samples-left-remove-0'));
    const withoutFirst = live(entity.id) as LaneEntity;
    expect(withoutFirst.leftSamples).toHaveLength(resampled.leftSamples.length - 1);
  });
});

function curvePointCount(curve: Curve): number {
  return curve.segments.reduce((sum, segment) => sum + segment.lineSegment.points.length, 0);
}

// ─── Polygons ────────────────────────────────────────────────────────────────

describe('polygon numeric vertex editing', () => {
  const cases: Array<[string, MapEntity, boolean]> = [
    ['junction', makeJunction(), true],
    ['pncJunction', makePncJunction(), true],
    ['crosswalk', makeCrosswalk(), true],
    ['clearArea', makeClearArea(), true],
    ['area', makeArea(), true],
    ['parkingSpace', makeParkingSpace(), false],
  ];

  for (const [name, entity, closed] of cases) {
    it(`edits ${name} vertices and keeps the ${closed ? 'closed' : 'open'} ring convention`, () => {
      seed(entity);
      renderForCapture(<EntityForm entity={entity} />);
      expect(capturedByTestId('map-geometry-points')).toBeDefined();
      expect(capturedByTestId('map-geometry-point-0-x').props.value).toBe(0);

      changeInput(capturedByTestId('map-geometry-point-0-x'), '7');
      const edited = polygonPoints(live(entity.id));
      expect(edited[0]!.x).toBe(7);
      if (closed) {
        expect(edited).toHaveLength(5);
        expect(edited[4]).toEqual(edited[0]);
      } else {
        expect(edited).toHaveLength(4);
        expect(edited[0]).not.toEqual(edited[3]);
      }

      renderForCapture(<EntityForm entity={live(entity.id)} />);
      clickButton(capturedByTestId('map-geometry-add-point'));
      const added = polygonPoints(live(entity.id));
      if (closed) {
        expect(added).toHaveLength(6);
        expect(added[5]).toEqual(added[0]);
      } else {
        expect(added).toHaveLength(5);
        expect(added[0]).not.toEqual(added[4]);
      }

      renderForCapture(<EntityForm entity={live(entity.id)} />);
      clickButton(capturedByTestId('map-geometry-remove-point-1'));
      const removed = polygonPoints(live(entity.id));
      if (closed) {
        expect(removed).toHaveLength(5);
        expect(removed[4]).toEqual(removed[0]);
      } else {
        expect(removed).toHaveLength(4);
      }
    });
  }

  it('normalizes a legacy closed parking-space ring to the open 4-point convention', () => {
    const entity: ParkingSpaceEntity = {
      ...makeParkingSpace(),
      polygon: { points: closedSquare() },
    };
    seed(entity);
    renderForCapture(<EntityForm entity={entity} />);
    expect(capturedByTestId('map-geometry-point-3-y').props.value).toBe(10);
    expect(maybeCapturedByTestId('map-geometry-point-4-x')).toBeUndefined();
    changeInput(capturedByTestId('map-geometry-point-0-x'), '2');
    const points = polygonPoints(live(entity.id));
    expect(points).toHaveLength(4);
    expect(points[0]!.x).toBe(2);
  });
});

// ─── Line elements ───────────────────────────────────────────────────────────

describe('line element numeric point editing', () => {
  const cases: Array<[string, MapEntity]> = [
    ['stopSign', makeStopSign()],
    ['yieldSign', makeYieldSign()],
    ['speedBump', makeSpeedBump()],
    ['barrierGate', makeBarrierGate()],
  ];

  for (const [name, entity] of cases) {
    it(`edits ${name} first-curve points and rebuilds curve metadata`, () => {
      seed(entity);
      const originalCurves = lineCurvesOf(entity);
      renderForCapture(<EntityForm entity={entity} />);
      expect(capturedByTestId('map-geometry-points')).toBeDefined();
      expect(capturedByTestId('map-geometry-point-0-x').props.value).toBe(0);

      changeInput(capturedByTestId('map-geometry-point-0-x'), '3');
      const curves = lineCurvesOf(live(entity.id));
      expect(curves).toHaveLength(originalCurves.length);
      const first = curves[0]!;
      expect(first.segments).toHaveLength(1);
      const segment = first.segments[0]!;
      expect(segment.lineSegment.points[0]).toEqual({ x: 3, y: 0 });
      expect(segment.lineSegment.points[1]).toEqual({ x: 2, y: 0 });
      expect(segment.s).toBe(0);
      expect(segment.startPosition).toEqual({ x: 3, y: 0 });
      expect(segment.heading).toBeCloseTo(Math.PI, 6);
      expect(segment.length).toBeGreaterThan(0);
      if (originalCurves.length > 1) {
        expect(curves[1]).toBe(originalCurves[1]);
      }
    });
  }

  it('adds and removes line vertices while preserving other curves', () => {
    const entity = makeStopSign();
    seed(entity);
    const secondCurve = entity.stopLines[1]!;
    renderForCapture(<EntityForm entity={entity} />);

    clickButton(capturedByTestId('map-geometry-add-point'));
    const added = live(entity.id) as StopSignEntity;
    expect(added.stopLines[0]!.segments[0]!.lineSegment.points).toEqual([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 4, y: 0 },
    ]);
    expect(added.stopLines[1]).toBe(secondCurve);

    renderForCapture(<EntityForm entity={added} />);
    clickButton(capturedByTestId('map-geometry-remove-point-1'));
    const removed = live(entity.id) as StopSignEntity;
    expect(removed.stopLines[0]!.segments[0]!.lineSegment.points).toEqual([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ]);

    renderForCapture(<EntityForm entity={removed} />);
    expect(capturedByTestId('map-geometry-remove-point-0').props.disabled).toBe(true);
    clickButton(capturedByTestId('map-geometry-remove-point-0'));
    const stillTwo = live(entity.id) as StopSignEntity;
    expect(stillTwo.stopLines[0]!.segments[0]!.lineSegment.points).toEqual([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ]);
  });

  it('creates a first curve when a line element has no points yet', () => {
    const entity: StopSignEntity = { ...makeStopSign(), stopLines: [] };
    seed(entity);
    renderForCapture(<EntityForm entity={entity} />);
    expect(maybeCapturedByTestId('map-geometry-point-0-x')).toBeUndefined();

    clickButton(capturedByTestId('map-geometry-add-point'));
    const created = live(entity.id) as StopSignEntity;
    expect(created.stopLines).toHaveLength(1);
    expect(created.stopLines[0]!.segments[0]!.lineSegment.points).toEqual([{ x: 0, y: 0 }]);

    renderForCapture(<EntityForm entity={created} />);
    clickButton(capturedByTestId('map-geometry-add-point'));
    const extended = live(entity.id) as StopSignEntity;
    expect(extended.stopLines[0]!.segments[0]!.lineSegment.points).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ]);
  });

  it('falls back to the barrier gate polygon when no stop line exists', () => {
    const entity: BarrierGateEntity = { ...makeBarrierGate(), stopLines: [] };
    seed(entity);
    renderForCapture(<EntityForm entity={entity} />);
    changeInput(capturedByTestId('map-geometry-point-1-x'), '4');
    const stored = live(entity.id) as BarrierGateEntity;
    expect(stored.stopLines).toHaveLength(0);
    expect(stored.polygon.points[1]).toEqual({ x: 4, y: 0 });
  });
});
