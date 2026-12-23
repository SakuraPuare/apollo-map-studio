import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseOpenDrive } from '@/io/opendrive/parse';
import { convertOpenDriveToApolloEntities } from '@/io/opendrive/toApollo';
import { makeProjection } from '@/io/proto/projection';
import type { MapEntity } from '@/types/entities';

const FALLBACK_PROJ = '+proj=utm +zone=32 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';

const FIXTURE_NAMES = [
  'esmini-velodrome.xodr',
  'esmini-curve_r100.xodr',
  'esmini-straight_500m_signs.xodr',
  'esmini-straight_500m_roadmarks.xodr',
  'esmini-parking_demo.xodr',
  'esmini-roadworks_layers.xodr',
  'esmini-soderleden.xodr',
] as const;

function load(name: (typeof FIXTURE_NAMES)[number]) {
  const xml = readFileSync(new URL(`../__fixtures__/${name}`, import.meta.url), 'utf8');
  const doc = parseOpenDrive(xml);
  const result = convertOpenDriveToApolloEntities(doc, { projString: FALLBACK_PROJ });
  return { doc, result };
}

function ofType<T extends MapEntity['entityType']>(
  entities: MapEntity[],
  type: T,
): Extract<MapEntity, { entityType: T }>[] {
  return entities.filter(
    (entity): entity is Extract<MapEntity, { entityType: T }> => entity.entityType === type,
  );
}

function diagnosticCodes(result: ReturnType<typeof convertOpenDriveToApolloEntities>) {
  return result.diagnostics.map((diag) => diag.code);
}

function countCode(result: ReturnType<typeof convertOpenDriveToApolloEntities>, code: string) {
  return result.diagnostics.filter((diag) => diag.code === code).length;
}

function enuBbox(
  projString: string,
  points: readonly { x: number; y: number }[],
): [number, number, number, number] {
  const proj = makeProjection(projString);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    const enu = proj.fromLonLat(point);
    minX = Math.min(minX, enu.x);
    minY = Math.min(minY, enu.y);
    maxX = Math.max(maxX, enu.x);
    maxY = Math.max(maxY, enu.y);
  }
  return [minX, minY, maxX, maxY];
}

describe('OpenDRIVE real-world fixtures', () => {
  it('parses and converts every curated fixture with unique ids and finite geometry', () => {
    for (const name of FIXTURE_NAMES) {
      const { result } = load(name);
      expect(result.entities.length, name).toBeGreaterThan(0);
      const ids = result.entities.map((entity) => entity.id);
      expect(new Set(ids).size, `${name}: duplicate entity ids`).toBe(ids.length);
      for (const lane of ofType(result.entities, 'lane')) {
        expect(lane.centralCurve.segments.length, `${name} ${lane.id}`).toBeGreaterThan(0);
        for (const segment of lane.centralCurve.segments) {
          expect(segment.lineSegment.points.length).toBeGreaterThanOrEqual(2);
          for (const point of segment.lineSegment.points) {
            expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBe(true);
          }
        }
      }
      for (const diag of result.diagnostics) {
        expect(['warning', 'info']).toContain(diag.severity);
      }
    }
  });

  it('converts velodrome spiral geometry into three closed-loop lanes', () => {
    const { doc, result } = load('esmini-velodrome.xodr');
    expect(doc.roads).toHaveLength(1);
    expect(doc.roads[0]!.planView.some((geometry) => geometry.kind === 'spiral')).toBe(true);
    expect(result.diagnostics).toEqual([]);
    const lanes = ofType(result.entities, 'lane');
    expect(lanes.map((lane) => lane.id)).toEqual(['1:-1', '1:-2', '1:-3']);
    for (const lane of lanes) {
      expect(lane.type).toBe('CITY_DRIVING');
      expect(lane.length ?? 0).toBeGreaterThan(1000);
      expect(lane.centralCurve.segments.length).toBeGreaterThan(0);
    }
  });

  it('converts curve_r100 arc geometry and diagnoses unsupported road objects', () => {
    const { doc, result } = load('esmini-curve_r100.xodr');
    expect(doc.roads[0]!.planView.some((geometry) => geometry.kind === 'arc')).toBe(true);
    expect(doc.roads[0]!.objects).toHaveLength(2);
    const lanes = ofType(result.entities, 'lane');
    expect(lanes).toHaveLength(4);
    expect(lanes.map((lane) => lane.type)).toEqual([
      'CITY_DRIVING',
      'SHOULDER',
      'CITY_DRIVING',
      'SHOULDER',
    ]);
    expect(countCode(result, 'unsupported-object')).toBe(0);
    const guidePosts = ofType(result.entities, 'area');
    // Two guide-post objects, each repeated every 50 m over ~757 m → 16 instances each.
    expect(guidePosts).toHaveLength(32);
    expect(guidePosts.every((area) => area.type === 'UnDriveable')).toBe(true);
  });

  it('parses signals and objects wrappers, road-type speed limits and duplicate signal ids', () => {
    const { doc, result } = load('esmini-straight_500m_signs.xodr');
    const road = doc.roads[0]!;
    expect(road.signals).toHaveLength(19);
    expect(road.objects).toHaveLength(15);
    expect(road.signals[0]!.dynamic).toBe(false);
    expect(road.types).toEqual([
      { s: 0, type: 'rural', speed: { max: 50, unit: 'km/h' } },
      { s: 100, type: 'town', speed: { max: 30, unit: 'km/h' } },
      { s: 200, type: 'town', speed: { max: 50, unit: 'km/h' } },
    ]);

    const lanes = ofType(result.entities, 'lane');
    expect(lanes).toHaveLength(6);
    for (const lane of lanes) {
      expect(lane.speedLimit).toBeCloseTo(50 / 3.6, 9);
    }

    const signals = ofType(result.entities, 'signal');
    expect(signals).toHaveLength(19);
    expect(signals.some((signal) => signal.id.endsWith('#2'))).toBe(true);
    expect(countCode(result, 'duplicate-signal-id')).toBe(2);
    expect(countCode(result, 'unsupported-object')).toBe(0);
    expect(ofType(result.entities, 'area')).toHaveLength(15);
    for (const signal of signals) {
      expect(signal.subsignals).toHaveLength(1);
      expect(signal.stopLines).toHaveLength(1);
    }
  });

  it('maps roadMark records onto Apollo lane boundary types', () => {
    const { result } = load('esmini-straight_500m_roadmarks.xodr');
    expect(result.diagnostics).toEqual([]);
    const lane = ofType(result.entities, 'lane').find((candidate) => candidate.id === '1:1');
    expect(lane).toBeDefined();
    const types = new Set(lane!.leftBoundary.boundaryType.flatMap((entry) => entry.types));
    expect(types.has('DOTTED_WHITE')).toBe(true);
    expect(types.has('SOLID_WHITE')).toBe(true);
    expect(lane!.leftBoundary.boundaryType.length).toBeGreaterThan(2);
  });

  it('expands parking_demo outlines and repeats into crosswalks, parking spaces and a junction', () => {
    const { doc, result } = load('esmini-parking_demo.xodr');
    const road = doc.roads[0]!;
    expect(doc.roads.reduce((count, candidate) => count + candidate.objects.length, 0)).toBe(12);
    expect(road.objects).toHaveLength(10);
    expect(road.objects.find((object) => object.id === '1')?.outlines?.[0]?.corners).toHaveLength(
      4,
    );
    expect(road.objects.find((object) => object.id === '4')?.repeat).toMatchObject({
      distance: 3.53,
      length: 45,
    });

    const crosswalks = ofType(result.entities, 'crosswalk');
    expect(crosswalks).toHaveLength(3);
    const firstCrosswalk = crosswalks.find((crosswalk) => crosswalk.id === 'crosswalk:1:1');
    expect(firstCrosswalk).toBeDefined();
    const [minX, minY, maxX, maxY] = enuBbox(result.projString, firstCrosswalk!.polygon.points);
    expect(minX).toBeCloseTo(7, 1);
    expect(minY).toBeCloseTo(-3.2, 1);
    expect(maxX).toBeCloseTo(12, 1);
    expect(maxY).toBeCloseTo(3.2, 1);

    const parkingSpaces = ofType(result.entities, 'parkingSpace');
    expect(parkingSpaces).toHaveLength(64);
    const firstRepeat = parkingSpaces.find((space) => space.id === 'parkingSpace:1:4');
    const secondRepeat = parkingSpaces.find((space) => space.id === 'parkingSpace:1:4:1');
    expect(firstRepeat).toBeDefined();
    expect(secondRepeat).toBeDefined();
    const [firstMinX, firstMinY, firstMaxX, firstMaxY] = enuBbox(
      result.projString,
      firstRepeat!.polygon.points,
    );
    expect(firstMinX).toBeCloseTo(16.97, 1);
    expect(firstMinY).toBeCloseTo(3.25, 1);
    expect(firstMaxX).toBeCloseTo(24.03, 1);
    expect(firstMaxY).toBeCloseTo(8.55, 1);
    const [secondMinX] = enuBbox(result.projString, secondRepeat!.polygon.points);
    expect(secondMinX).toBeCloseTo(20.5, 1);

    const lanes = ofType(result.entities, 'lane');
    const lowSpeedLanes = lanes.filter((lane) => lane.id.startsWith('3:'));
    expect(lowSpeedLanes).toHaveLength(4);
    for (const lane of lowSpeedLanes) {
      expect(lane.speedLimit).toBeCloseTo(10, 9);
    }

    const junctions = ofType(result.entities, 'junction');
    expect(junctions).toHaveLength(1);
    expect(junctions[0]!.polygon.points.length).toBeGreaterThanOrEqual(3);
    const pncJunctions = ofType(result.entities, 'pncJunction');
    expect(pncJunctions).toHaveLength(1);
    expect(pncJunctions[0]!.passageGroups.length).toBeGreaterThan(0);
    expect(countCode(result, 'unsupported-object')).toBe(0);
    const trees = ofType(result.entities, 'area');
    // Two tree objects repeated every 40 m over 200 m → 6 instances each.
    expect(trees).toHaveLength(12);
    expect(trees.every((area) => area.type === 'UnDriveable')).toBe(true);
  });

  it('selects the permanent lane layer in roadworks_layers and diagnoses dropped layers and obstacles', () => {
    const { doc, result } = load('esmini-roadworks_layers.xodr');
    const road = doc.roads[0]!;
    expect(road.laneLayer).toBe('permanent');
    expect(road.droppedLaneLayers).toEqual(['temporary']);
    expect(road.laneSections).toHaveLength(5);
    expect(road.objects).toHaveLength(10);

    const lanes = ofType(result.entities, 'lane');
    expect(lanes).toHaveLength(70);
    const types = new Set(lanes.map((lane) => lane.type));
    expect(types.has('CITY_DRIVING')).toBe(true);
    expect(types.has('SHOULDER')).toBe(true);
    expect(diagnosticCodes(result)).toContain('lane-layers-dropped');
    expect(diagnosticCodes(result)).not.toContain('unsupported-lane-type');
    expect(countCode(result, 'unsupported-object')).toBe(0);
    // 8 single obstacles plus two 280 m / 10 m repeats (29 each).
    expect(ofType(result.entities, 'area')).toHaveLength(66);
  });

  it('resolves soderleden direct-junction linkedRoad connections and laneOffset s coordinates', () => {
    const { doc, result } = load('esmini-soderleden.xodr');
    const junction = doc.junctions[0]!;
    expect(junction.id).toBe('8');
    expect(junction.connections[0]!.connectingRoad).toBe('0');
    expect(doc.roads.find((road) => road.id === '2')!.laneOffsets).toEqual([
      { sOffset: 0, a: 3.5, b: 0, c: 0, d: 0 },
      { sOffset: 173.67401648759011, a: 3.5, b: 0, c: 0, d: -0 },
    ]);

    expect(result.diagnostics).toEqual([]);
    expect(ofType(result.entities, 'road')).toHaveLength(5);
    expect(ofType(result.entities, 'lane')).toHaveLength(33);
    const junctions = ofType(result.entities, 'junction');
    expect(junctions).toHaveLength(1);
    expect(junctions[0]!.polygon.points.length).toBeGreaterThanOrEqual(3);
    expect(ofType(result.entities, 'pncJunction')).toHaveLength(1);

    const lanes = ofType(result.entities, 'lane');
    const road0Lane = lanes.find((lane) => lane.id === '0:0:-1');
    expect(road0Lane?.predecessorIds).toEqual(['2:0:-1']);
    const road0Lane3 = lanes.find((lane) => lane.id === '0:0:-3');
    expect(road0Lane3?.predecessorIds).toEqual(['5:-1']);
  });
});
