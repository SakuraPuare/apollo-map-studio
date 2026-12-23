import { describe, expect, it } from 'vitest';
import { parseOpenDrive } from '@/io/opendrive/parse';
import { convertOpenDriveToApolloEntities } from '@/io/opendrive/toApollo';
import { roadPointToWorld } from '@/io/opendrive/geometry';
import { makeProjection } from '@/io/proto/projection';
import type { MapEntity } from '@/types/entities';
import type { OpenDriveDocument } from '@/io/opendrive/types';

const GEO_REF =
  '+proj=tmerc +lat_0=22.5 +lon_0=114.0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs';
const UTM50 = '+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';
const IDENTITY = '+proj=longlat +datum=WGS84 +no_defs';

function convert(xodr: string, options?: { projString?: string }) {
  return convertOpenDriveToApolloEntities(parseOpenDrive(xodr), options);
}

function ofType<T extends MapEntity['entityType']>(
  entities: MapEntity[],
  type: T,
): Extract<MapEntity, { entityType: T }>[] {
  return entities.filter(
    (entity): entity is Extract<MapEntity, { entityType: T }> => entity.entityType === type,
  );
}

function byId<T extends MapEntity>(entities: MapEntity[], id: string): T {
  const found = entities.find((entity) => entity.id === id);
  expect(found, `entity ${id} should exist`).toBeDefined();
  return found as T;
}

function back(projString: string, point: { x: number; y: number }) {
  return makeProjection(projString).fromLonLat(point);
}

function bbox(points: readonly { x: number; y: number }[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { minX, minY, maxX, maxY };
}

const BASIC_XODR = `<?xml version="1.0" encoding="UTF-8"?>
<OpenDRIVE>
  <header revMajor="1" revMinor="4" name="basic" version="1.0" date="2026-01-01">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
    <offset x="0" y="0" z="0" hdg="0"/>
  </header>
  <road id="1" name="main" length="100" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="100"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving">
            <width sOffset="0" a="3.5" b="0" c="0" d="0"/>
            <speed sOffset="0" max="60" unit="km/h"/>
          </lane>
        </left>
        <right>
          <lane id="-1" type="driving">
            <width sOffset="0" a="3.25" b="0" c="0" d="0"/>
          </lane>
        </right>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;

describe('convertOpenDriveToApolloEntities — road and lane mapping', () => {
  it('maps a straight road with left/right lanes, boundaries, widths, speed and direction', () => {
    const result = convert(BASIC_XODR);
    expect(result.projString).toBe(GEO_REF);
    expect(result.diagnostics).toEqual([]);

    const roads = ofType(result.entities, 'road');
    expect(roads).toHaveLength(1);
    const road = roads[0]!;
    expect(road.id).toBe('1');
    expect(road.junctionId).toBeNull();
    expect(road.sections).toHaveLength(1);
    expect(road.sections[0]).toMatchObject({
      id: '1:section:0',
      laneIds: ['1:1', '1:-1'],
    });
    const boundary = road.sections[0]!.boundary;
    expect(boundary?.outerPolygon.edges.map((edge) => edge.type)).toEqual([
      'LEFT_BOUNDARY',
      'RIGHT_BOUNDARY',
    ]);
    const projForBoundary = makeProjection(result.projString);
    const leftEdge = projForBoundary.fromLonLat(
      boundary!.outerPolygon.edges[0]!.curve.segments[0]!.lineSegment.points[0]!,
    );
    const rightEdge = projForBoundary.fromLonLat(
      boundary!.outerPolygon.edges[1]!.curve.segments[0]!.lineSegment.points[0]!,
    );
    expect(leftEdge.x).toBeCloseTo(0, 6);
    expect(leftEdge.y).toBeCloseTo(3.5, 6);
    expect(rightEdge.x).toBeCloseTo(0, 6);
    expect(rightEdge.y).toBeCloseTo(-3.25, 6);

    const lanes = ofType(result.entities, 'lane');
    expect(lanes.map((lane) => lane.id)).toEqual(['1:1', '1:-1']);

    const leftLane = lanes[0]!;
    expect(leftLane.type).toBe('CITY_DRIVING');
    expect(leftLane.turn).toBe('NO_TURN');
    expect(leftLane.direction).toBe('BACKWARD');
    expect(leftLane.speedLimit).toBeCloseTo(60 / 3.6, 9);
    expect(leftLane.length).toBeCloseTo(100, 6);
    expect(leftLane.predecessorIds).toEqual([]);
    expect(leftLane.successorIds).toEqual([]);
    expect(leftLane.junctionId).toBeNull();

    expect(leftLane.centralCurve.segments).toHaveLength(1);
    const centerSegment = leftLane.centralCurve.segments[0]!;
    expect(centerSegment.s).toBe(0);
    expect(centerSegment.length).toBeCloseTo(100, 6);
    expect(centerSegment.heading).toBeCloseTo(0, 9);
    expect(centerSegment.lineSegment.points).toHaveLength(2);
    expect(centerSegment.startPosition).toEqual(centerSegment.lineSegment.points[0]);

    const proj = makeProjection(result.projString);
    const centerStart = proj.fromLonLat(centerSegment.lineSegment.points[0]!);
    expect(centerStart.x).toBeCloseTo(0, 6);
    expect(centerStart.y).toBeCloseTo(1.75, 6);
    const centerEnd = proj.fromLonLat(centerSegment.lineSegment.points[1]!);
    expect(centerEnd.x).toBeCloseTo(100, 6);
    expect(centerEnd.y).toBeCloseTo(1.75, 6);

    expect(leftLane.leftBoundary.boundaryType).toEqual([{ s: 0, types: ['SOLID_WHITE'] }]);
    expect(leftLane.leftBoundary.virtual).toBe(false);
    expect(leftLane.leftBoundary.length).toBeCloseTo(100, 6);
    expect(leftLane.rightBoundary.length).toBeCloseTo(100, 6);
    const leftBoundaryStart = proj.fromLonLat(
      leftLane.leftBoundary.curve.segments[0]!.lineSegment.points[0]!,
    );
    expect(leftBoundaryStart.x).toBeCloseTo(0, 6);
    expect(leftBoundaryStart.y).toBeCloseTo(3.5, 6);
    const rightBoundaryStart = proj.fromLonLat(
      leftLane.rightBoundary.curve.segments[0]!.lineSegment.points[0]!,
    );
    expect(rightBoundaryStart.y).toBeCloseTo(0, 6);

    expect(leftLane.leftSamples).toHaveLength(2);
    expect(leftLane.leftSamples[0]).toEqual({ s: 0, width: 1.75 });
    expect(leftLane.leftSamples[1]!.s).toBeCloseTo(100, 6);
    expect(leftLane.leftSamples[1]!.width).toBeCloseTo(1.75, 9);
    expect(leftLane.rightSamples[1]!.width).toBeCloseTo(1.75, 9);
    // Association between lane center and the outer road boundaries.
    expect(leftLane.leftRoadSamples[0]).toEqual({ s: 0, width: 1.75 });
    expect(leftLane.rightRoadSamples[0]).toEqual({ s: 0, width: 1.75 + 3.25 });

    const rightLane = lanes[1]!;
    expect(rightLane.id).toBe('1:-1');
    expect(rightLane.direction).toBe('FORWARD');
    expect(rightLane.speedLimit).toBeUndefined();
    expect(rightLane.length).toBeCloseTo(100, 6);
    const rightCenterStart = proj.fromLonLat(
      rightLane.centralCurve.segments[0]!.lineSegment.points[0]!,
    );
    expect(rightCenterStart.y).toBeCloseTo(-1.625, 6);
    const rightLeftStart = proj.fromLonLat(
      rightLane.leftBoundary.curve.segments[0]!.lineSegment.points[0]!,
    );
    expect(rightLeftStart.y).toBeCloseTo(0, 6);
    const rightRightStart = proj.fromLonLat(
      rightLane.rightBoundary.curve.segments[0]!.lineSegment.points[0]!,
    );
    expect(rightRightStart.y).toBeCloseTo(-3.25, 6);
    expect(rightLane.leftSamples[0]!.width).toBeCloseTo(1.625, 9);
    expect(rightLane.rightSamples[0]!.width).toBeCloseTo(1.625, 9);
    expect(rightLane.leftRoadSamples[0]).toEqual({ s: 0, width: 3.5 + 1.625 });
    expect(rightLane.rightRoadSamples[0]).toEqual({ s: 0, width: 1.625 });

    expect(result.bounds).toBeDefined();
    const expectedMin = proj.toLonLat({ x: 0, y: -3.25 });
    const expectedMax = proj.toLonLat({ x: 100, y: 3.5 });
    expect(result.bounds![0][0]).toBeCloseTo(expectedMin.x, 6);
    expect(result.bounds![0][1]).toBeCloseTo(expectedMin.y, 6);
    expect(result.bounds![1][0]).toBeCloseTo(expectedMax.x, 6);
    expect(result.bounds![1][1]).toBeCloseTo(expectedMax.y, 6);
  });

  it('samples curved geometries into per-geometry segments and width-varying boundaries', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="30" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="10"><line/></geometry>
      <geometry s="10" x="10" y="0" hdg="0" length="20"><arc curvature="0.1"/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving">
            <width sOffset="0" a="3" b="0.05" c="0" d="0"/>
          </lane>
        </left>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;
    const parsed = parseOpenDrive(xodr);
    const result = convertOpenDriveToApolloEntities(parsed);
    expect(result.diagnostics).toEqual([]);
    const lane = ofType(result.entities, 'lane')[0]!;
    expect(lane.id).toBe('1:1');
    expect(lane.centralCurve.segments).toHaveLength(2);
    const [lineSegment, arcSegment] = lane.centralCurve.segments;
    const lineLength = lineSegment!.length ?? 0;
    const arcLength = arcSegment!.length ?? 0;
    const totalLength = lane.length ?? 0;
    expect(lineSegment!.s).toBe(0);
    expect(lineSegment!.lineSegment.points).toHaveLength(6);
    expect(lineLength).toBeGreaterThan(10);
    expect(lineLength).toBeLessThan(10.01);
    expect(arcSegment!.s).toBeCloseTo(lineLength, 9);
    expect(arcSegment!.lineSegment.points).toHaveLength(11);
    // Left lane sits on the inside of a left-curving arc (smaller radius), so its
    // centerline arc is shorter than the 20 m reference-line arc.
    expect(arcLength).toBeGreaterThan(15);
    expect(arcLength).toBeLessThan(17);
    expect(totalLength).toBeCloseTo(lineLength + arcLength, 9);
    expect(lane.leftBoundary.length).toBeLessThan(totalLength);
    expect(lane.rightBoundary.length).toBeGreaterThan(totalLength);

    const proj = makeProjection(result.projString);
    const firstLeft = proj.fromLonLat(lane.leftBoundary.curve.segments[0]!.lineSegment.points[0]!);
    expect(firstLeft.x).toBeCloseTo(0, 6);
    expect(firstLeft.y).toBeCloseTo(3, 6);
    const firstRight = proj.fromLonLat(
      lane.rightBoundary.curve.segments[0]!.lineSegment.points[0]!,
    );
    expect(firstRight.y).toBeCloseTo(0, 6);

    expect(lane.leftSamples).toHaveLength(16);
    expect(lane.rightSamples).toHaveLength(16);
    for (let i = 1; i < lane.leftSamples.length; i += 1) {
      expect(lane.leftSamples[i]!.s).toBeGreaterThan(lane.leftSamples[i - 1]!.s);
    }
    expect(lane.leftSamples[0]!.width).toBeCloseTo(1.5, 9);
    expect(lane.leftSamples[lane.leftSamples.length - 1]!.width).toBeCloseTo(2.25, 9);
    expect(lane.leftSamples[lane.leftSamples.length - 1]!.s).toBeCloseTo(totalLength, 9);

    const lastPoint = arcSegment!.lineSegment.points[arcSegment!.lineSegment.points.length - 1]!;
    const lastEnu = proj.fromLonLat(lastPoint);
    const expectedEnd = roadPointToWorld(parsed.roads[0]!, 30, 2.25);
    expect(lastEnu.x).toBeCloseTo(expectedEnd.x, 5);
    expect(lastEnu.y).toBeCloseTo(expectedEnd.y, 5);
  });

  it('keeps ids unique across multiple lane sections and resolves links and neighbors', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="100" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="100"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving">
            <link><successor id="1"/></link>
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
          </lane>
          <lane id="2" type="driving">
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
          </lane>
        </left>
        <right>
          <lane id="-1" type="driving">
            <link><successor id="-1"/></link>
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
          </lane>
        </right>
      </laneSection>
      <laneSection s="50">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving">
            <link><predecessor id="1"/></link>
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
          </lane>
        </left>
        <right>
          <lane id="-1" type="driving">
            <link><predecessor id="-1"/></link>
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
          </lane>
        </right>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;
    const result = convert(xodr);
    expect(result.diagnostics).toEqual([]);
    const road = ofType(result.entities, 'road')[0]!;
    expect(road.sections.map((section) => ({ id: section.id, laneIds: section.laneIds }))).toEqual([
      { id: '1:section:0', laneIds: ['1:0:1', '1:0:2', '1:0:-1'] },
      { id: '1:section:1', laneIds: ['1:1:1', '1:1:-1'] },
    ]);
    expect(road.sections.every((section) => section.boundary !== undefined)).toBe(true);
    const lanes = ofType(result.entities, 'lane');
    expect(lanes.map((lane) => lane.id)).toEqual(['1:0:1', '1:0:2', '1:0:-1', '1:1:1', '1:1:-1']);

    const lane01 = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '1:0:1');
    expect(lane01.successorIds).toEqual(['1:1:1']);
    expect(lane01.leftNeighborForwardIds).toEqual(['1:0:2']);
    expect(lane01.rightNeighborReverseIds).toEqual(['1:0:-1']);
    expect(lane01.leftNeighborReverseIds).toEqual([]);
    expect(lane01.rightNeighborForwardIds).toEqual([]);

    const lane02 = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '1:0:2');
    expect(lane02.rightNeighborForwardIds).toEqual(['1:0:1']);
    expect(lane02.leftNeighborForwardIds).toEqual([]);

    const lane0Right = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '1:0:-1');
    expect(lane0Right.successorIds).toEqual(['1:1:-1']);
    expect(lane0Right.leftNeighborReverseIds).toEqual(['1:0:1']);
    expect(lane0Right.rightNeighborForwardIds).toEqual([]);

    const lane11 = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '1:1:1');
    expect(lane11.predecessorIds).toEqual(['1:0:1']);
    const lane1Right = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '1:1:-1');
    expect(lane1Right.predecessorIds).toEqual(['1:0:-1']);

    const proj = makeProjection(result.projString);
    const start = proj.fromLonLat(lane11.centralCurve.segments[0]!.lineSegment.points[0]!);
    expect(start.x).toBeCloseTo(50, 6);
    expect(start.y).toBeCloseTo(1.5, 6);
  });

  it('resolves cross-road and junction lane links and builds junction entities', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="20" junction="-1" rule="RHT">
    <link><successor elementType="junction" elementId="10"/></link>
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="20"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
        <right>
          <lane id="-1" type="driving">
            <link><successor id="-1"/></link>
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
          </lane>
        </right>
      </laneSection>
    </lanes>
  </road>
  <road id="2" length="10" junction="10" rule="RHT">
    <link><predecessor elementType="road" elementId="1" contactPoint="end"/></link>
    <planView>
      <geometry s="0" x="20" y="0" hdg="0" length="10"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
        <right>
          <lane id="-1" type="driving">
            <link><predecessor id="-1"/></link>
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
          </lane>
        </right>
      </laneSection>
    </lanes>
  </road>
  <junction id="10" name="j" type="default">
    <connection id="0" incomingRoad="1" connectingRoad="2" contactPoint="start">
      <laneLink from="-1" to="-1"/>
    </connection>
  </junction>
</OpenDRIVE>`;
    const result = convert(xodr);
    expect(result.diagnostics).toEqual([]);

    const road1 = byId<Extract<MapEntity, { entityType: 'road' }>>(result.entities, '1');
    const road2 = byId<Extract<MapEntity, { entityType: 'road' }>>(result.entities, '2');
    expect(road1.junctionId).toBeNull();
    expect(road2.junctionId).toBe('junction:10');

    const lane1Right = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '1:-1');
    expect(lane1Right.successorIds).toEqual(['2:-1']);
    expect(lane1Right.junctionId).toBeNull();
    const lane2Right = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '2:-1');
    expect(lane2Right.predecessorIds).toEqual(['1:-1']);
    expect(lane2Right.junctionId).toBe('junction:10');

    const junctions = ofType(result.entities, 'junction');
    expect(junctions).toHaveLength(1);
    const junction = junctions[0]!;
    expect(junction.id).toBe('junction:10');
    expect(junction.polygon.points.length).toBeGreaterThanOrEqual(3);
    const proj = makeProjection(result.projString);
    const enuPoints = junction.polygon.points.map((point) => proj.fromLonLat(point));
    const bounds = bbox(enuPoints);
    expect(bounds.minX).toBeCloseTo(20, 5);
    expect(bounds.maxX).toBeCloseTo(30, 5);
    expect(bounds.minY).toBeCloseTo(-3, 5);
    expect(bounds.maxY).toBeCloseTo(3, 5);

    const pncJunctions = ofType(result.entities, 'pncJunction');
    expect(pncJunctions).toHaveLength(1);
    const pnc = pncJunctions[0]!;
    expect(pnc.id).toBe('pncJunction:10');
    expect(pnc.passageGroups).toHaveLength(1);
    expect(pnc.passageGroups[0]!.id).toBe('10:group:1');
    expect(pnc.passageGroups[0]!.passages).toHaveLength(1);
    const passage = pnc.passageGroups[0]!.passages[0]!;
    expect(passage.id).toBe('10:0');
    expect(passage.laneIds).toEqual(['1:-1', '2:-1']);
    expect(passage.type).toBe('ENTRANCE');
    expect(passage.signalIds).toEqual([]);
    expect(passage.yieldIds).toEqual([]);
    expect(passage.stopSignIds).toEqual([]);
    expect(pnc.polygon.points).toHaveLength(junction.polygon.points.length);
    expect(pnc.polygon.points).not.toBe(junction.polygon.points);
  });
});

describe('convertOpenDriveToApolloEntities — signals and objects', () => {
  it('maps signals with stop lines and objects by category, diagnosing unsupported objects', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="100" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="100"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
        <right>
          <lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </right>
      </laneSection>
    </lanes>
    <signal id="s1" name="sig" s="20" t="-1.5" z="0" type="1000001" subtype="-1" hdg="0" width="0.6" height="1.2" dynamic="true" value="1" unit="m"/>
    <signal id="s2" s="30" t="1.5" type="arrow_left" hdg="0" width="0.5"/>
    <object id="cw1" type="crosswalk" s="40" t="0" length="4" width="3" hdg="0"/>
    <object id="p1" type="parkingSpace" s="50" t="-2" length="5" width="2.5" hdg="0"/>
    <object id="bump1" type="speedBump" s="10" t="-1.5" length="0.5" width="3"/>
    <object id="bg1" type="barrierGate" s="60" t="1.5" length="1" width="3"/>
    <object id="a1" type="area" name="lot" s="70" t="0" length="10" width="8"/>
    <object id="pole1" type="pole" s="5" t="2"/>
  </road>
</OpenDRIVE>`;
    const result = convert(xodr);
    const proj = makeProjection(result.projString);

    const signals = ofType(result.entities, 'signal');
    expect(signals.map((signal) => signal.id)).toEqual(['signal:1:s1', 'signal:1:s2']);
    const signal1 = signals[0]!;
    expect(signal1.type).toBe('SINGLE');
    expect(signal1.boundary.points).toHaveLength(4);
    expect(signal1.subsignals).toHaveLength(1);
    expect(signal1.subsignals[0]!.type).toBe('CIRCLE');
    expect(signal1.subsignals[0]!.location).toBeDefined();
    const location = proj.fromLonLat(signal1.subsignals[0]!.location!);
    expect(location.x).toBeCloseTo(20, 5);
    expect(location.y).toBeCloseTo(-1.5, 5);
    expect(signal1.stopLines).toHaveLength(1);
    const stopPoints = signal1.stopLines[0]!.segments[0]!.lineSegment.points;
    expect(stopPoints).toHaveLength(2);
    const stop0 = proj.fromLonLat(stopPoints[0]!);
    const stop1 = proj.fromLonLat(stopPoints[1]!);
    expect(stop0.x).toBeCloseTo(20, 5);
    expect(stop0.y).toBeCloseTo(0, 5);
    expect(stop1.x).toBeCloseTo(20, 5);
    expect(stop1.y).toBeCloseTo(-3, 5);

    const signal2 = signals[1]!;
    expect(signal2.subsignals[0]!.type).toBe('ARROW_LEFT');
    const stop2Points = signal2.stopLines[0]!.segments[0]!.lineSegment.points;
    expect(proj.fromLonLat(stop2Points[0]!).y).toBeCloseTo(3, 5);
    expect(proj.fromLonLat(stop2Points[1]!).y).toBeCloseTo(0, 5);

    const dropped = result.diagnostics.filter((diag) => diag.code === 'signal-attributes-dropped');
    expect(dropped).toHaveLength(2);
    expect(dropped[0]!.severity).toBe('info');
    expect(dropped[0]!.message).toContain('dynamic');

    const crosswalk = byId<Extract<MapEntity, { entityType: 'crosswalk' }>>(
      result.entities,
      'crosswalk:1:cw1',
    );
    expect(crosswalk.polygon.points).toHaveLength(4);
    const cwBounds = bbox(crosswalk.polygon.points.map((point) => proj.fromLonLat(point)));
    expect(cwBounds.minX).toBeCloseTo(38, 5);
    expect(cwBounds.maxX).toBeCloseTo(42, 5);
    expect(cwBounds.minY).toBeCloseTo(-1.5, 5);
    expect(cwBounds.maxY).toBeCloseTo(1.5, 5);

    const parking = byId<Extract<MapEntity, { entityType: 'parkingSpace' }>>(
      result.entities,
      'parkingSpace:1:p1',
    );
    expect(parking.heading).toBeCloseTo(0, 9);
    expect(parking.polygon.points).toHaveLength(4);
    const parkingBounds = bbox(parking.polygon.points.map((point) => proj.fromLonLat(point)));
    expect(parkingBounds.minX).toBeCloseTo(47.5, 5);
    expect(parkingBounds.maxX).toBeCloseTo(52.5, 5);
    expect(parkingBounds.minY).toBeCloseTo(-3.25, 5);
    expect(parkingBounds.maxY).toBeCloseTo(-0.75, 5);

    const speedBump = byId<Extract<MapEntity, { entityType: 'speedBump' }>>(
      result.entities,
      'speedBump:1:bump1',
    );
    expect(speedBump.position).toHaveLength(1);
    const bumpPoints = speedBump.position[0]!.segments[0]!.lineSegment.points;
    expect(bumpPoints).toHaveLength(2);
    expect(proj.fromLonLat(bumpPoints[0]!).x).toBeCloseTo(10, 5);
    expect(proj.fromLonLat(bumpPoints[0]!).y).toBeCloseTo(0, 5);
    expect(proj.fromLonLat(bumpPoints[1]!).y).toBeCloseTo(-3, 5);

    const barrier = byId<Extract<MapEntity, { entityType: 'barrierGate' }>>(
      result.entities,
      'barrierGate:1:bg1',
    );
    expect(barrier.type).toBe('ROD');
    expect(barrier.polygon.points).toHaveLength(4);
    expect(barrier.stopLines).toHaveLength(1);
    const barrierStop = barrier.stopLines[0]!.segments[0]!.lineSegment.points;
    expect(proj.fromLonLat(barrierStop[0]!).y).toBeCloseTo(3, 5);
    expect(proj.fromLonLat(barrierStop[1]!).y).toBeCloseTo(0, 5);

    const area = byId<Extract<MapEntity, { entityType: 'area' }>>(result.entities, 'area:1:a1');
    expect(area.type).toBe('Driveable');
    expect(area.name).toBe('lot');
    expect(area.polygon.points).toHaveLength(4);

    const poleArea = byId<Extract<MapEntity, { entityType: 'area' }>>(
      result.entities,
      'area:1:pole1',
    );
    expect(poleArea.type).toBe('UnDriveable');
    expect(poleArea.polygon.points).toHaveLength(4);
    const poleBounds = bbox(poleArea.polygon.points.map((point) => proj.fromLonLat(point)));
    expect(poleBounds.minX).toBeCloseTo(4.9, 5);
    expect(poleBounds.maxX).toBeCloseTo(5.1, 5);
    const unsupported = result.diagnostics.filter((diag) => diag.code === 'unsupported-object');
    expect(unsupported).toHaveLength(0);
  });
});

describe('convertOpenDriveToApolloEntities — projection resolution', () => {
  const noGeoXodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4"/>
  <road id="1" length="10" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="10"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;

  it('uses options.projString when the header has no geoReference', () => {
    const result = convert(noGeoXodr, { projString: UTM50 });
    expect(result.projString).toBe(UTM50);
    expect(result.diagnostics).toEqual([]);
    const lane = ofType(result.entities, 'lane')[0]!;
    const point = lane.centralCurve.segments[0]!.lineSegment.points[0]!;
    const enu = back(result.projString, point);
    expect(enu.x).toBeCloseTo(0, 5);
    expect(enu.y).toBeCloseTo(1.5, 5);
  });

  it('prefers header.geoReference over options.projString and sanitizes braces', () => {
    const preferred = convert(BASIC_XODR, { projString: UTM50 });
    expect(preferred.projString).toBe(GEO_REF);
    const lane = ofType(preferred.entities, 'lane')[0]!;
    const enu = back(preferred.projString, lane.centralCurve.segments[0]!.lineSegment.points[0]!);
    expect(enu.x).toBeCloseTo(0, 5);
    expect(enu.y).toBeCloseTo(1.75, 5);

    const bracedXodr = BASIC_XODR.replace(
      GEO_REF,
      '+proj=tmerc +lat_0={22.5} +lon_0={114.0} +k={1} +x_0={0} +y_0={0} +datum=WGS84 +units=m +no_defs',
    );
    const braced = convert(bracedXodr);
    expect(braced.projString).not.toContain('{');
    expect(braced.projString).toContain('+lat_0=22.5');
    expect(braced.diagnostics).toEqual([]);
  });

  it('falls back to identity with a warning when no projection is available', () => {
    const result = convert(noGeoXodr);
    expect(result.projString).toBe(IDENTITY);
    expect(result.diagnostics).toEqual([
      expect.objectContaining({ severity: 'warning', code: 'projection-missing' }),
    ]);
    const lane = ofType(result.entities, 'lane')[0]!;
    const point = lane.centralCurve.segments[0]!.lineSegment.points[0]!;
    expect(point.x).toBeCloseTo(0, 9);
    expect(point.y).toBeCloseTo(1.5, 9);
  });

  it('warns on an invalid PROJ string and falls back to the next candidate', () => {
    const invalidXodr = noGeoXodr.replace(
      '<header revMajor="1" revMinor="4"/>',
      '<header revMajor="1" revMinor="4"><geoReference>not-a-proj-string</geoReference></header>',
    );
    const withFallback = convert(invalidXodr, { projString: UTM50 });
    expect(withFallback.projString).toBe(UTM50);
    expect(withFallback.diagnostics).toEqual([
      expect.objectContaining({ severity: 'warning', code: 'invalid-projection' }),
    ]);

    const withoutFallback = convert(invalidXodr);
    expect(withoutFallback.projString).toBe(IDENTITY);
    expect(withoutFallback.diagnostics.map((diag) => diag.code)).toEqual([
      'invalid-projection',
      'projection-missing',
    ]);
  });
});

describe('convertOpenDriveToApolloEntities — empty and malformed input', () => {
  it('returns no entities for an empty document', () => {
    const result = convert('<OpenDRIVE><header revMajor="1" revMinor="4"/></OpenDRIVE>');
    expect(result.entities).toEqual([]);
    expect(result.bounds).toBeUndefined();
    expect(result.diagnostics).toEqual([]);
    expect(result.projString).toBe(IDENTITY);
  });

  it('keeps the sanitized projection string for an empty document with geoReference', () => {
    const xodr = `<OpenDRIVE><header revMajor="1" revMinor="4"><geoReference><![CDATA[${GEO_REF}]]></geoReference></header></OpenDRIVE>`;
    const result = convert(xodr);
    expect(result.entities).toEqual([]);
    expect(result.bounds).toBeUndefined();
    expect(result.diagnostics).toEqual([]);
    expect(result.projString).toBe(GEO_REF);
  });

  it('rejects malformed XML in parseOpenDrive and malformed documents in conversion', () => {
    expect(() => parseOpenDrive('<OpenDRIVE><road')).toThrow(/malformed XML/);
    expect(() => parseOpenDrive('   ')).toThrow(/empty XML input/);
    const malformed = {} as OpenDriveDocument;
    const invalid = convertOpenDriveToApolloEntities(malformed);
    expect(invalid.entities).toEqual([]);
    expect(invalid.projString).toBe(IDENTITY);
    expect(invalid.diagnostics).toEqual([
      expect.objectContaining({ severity: 'warning', code: 'invalid-document' }),
    ]);
  });

  it('diagnoses roads without geometry, lane sections or valid extents', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="10" junction="-1" rule="RHT">
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
      </laneSection>
    </lanes>
  </road>
  <road id="2" length="10" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="10"><line/></geometry>
    </planView>
  </road>
  <road id="3" length="10" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="10"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
      </laneSection>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="hovercraft"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;
    const result = convert(xodr);
    const codes = result.diagnostics.map((diag) => diag.code);
    expect(codes).toContain('road-no-geometry');
    expect(codes).toContain('road-no-lane-sections');
    expect(codes).toContain('lane-section-degenerate');
    expect(codes).toContain('unsupported-lane-type');

    const road1 = byId<Extract<MapEntity, { entityType: 'road' }>>(result.entities, '1');
    expect(road1.sections.map((section) => ({ id: section.id, laneIds: section.laneIds }))).toEqual(
      [{ id: '1:section:0', laneIds: [] }],
    );
    const road2 = byId<Extract<MapEntity, { entityType: 'road' }>>(result.entities, '2');
    expect(road2.sections).toEqual([]);
    const road3 = byId<Extract<MapEntity, { entityType: 'road' }>>(result.entities, '3');
    expect(road3.sections.map((section) => ({ id: section.id, laneIds: section.laneIds }))).toEqual(
      [
        { id: '3:section:0', laneIds: [] },
        { id: '3:section:1', laneIds: ['3:1:1'] },
      ],
    );
    expect(road3.sections[1]!.boundary?.outerPolygon.edges).toHaveLength(2);
    const lanes = ofType(result.entities, 'lane');
    expect(lanes.map((lane) => lane.id)).toEqual(['3:1:1']);
    expect(lanes[0]!.type).toBe('NONE');
  });
});

describe('convertOpenDriveToApolloEntities — lateral profiles and surfaces', () => {
  it('applies elevation, superelevation and lane height to lane geometry z', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="20" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="20"><line/></geometry>
    </planView>
    <elevationProfile>
      <elevation s="0" a="5" b="0" c="0" d="0"/>
    </elevationProfile>
    <lateralProfile>
      <superelevation s="0" a="0.5235987755982988" b="0" c="0" d="0"/>
    </lateralProfile>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving">
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
            <height sOffset="0" inner="0.1" outer="0.3"/>
          </lane>
        </left>
        <right>
          <lane id="-1" type="driving">
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
          </lane>
        </right>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;
    const result = convert(xodr);
    expect(result.diagnostics).toEqual([]);
    const lane1 = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '1:1');
    const centerStart = lane1.centralCurve.segments[0]!.lineSegment.points[0]!;
    // 5 (elevation) + 1.5 * sin(π/6) (superelevation at lane center) + 0.2 (lane height center)
    expect(centerStart.z).toBeCloseTo(5 + 1.5 * 0.5 + 0.2, 6);
    const leftStart = lane1.leftBoundary.curve.segments[0]!.lineSegment.points[0]!;
    expect(leftStart.z).toBeCloseTo(5 + 3 * 0.5 + 0.3, 6);
    const rightStart = lane1.rightBoundary.curve.segments[0]!.lineSegment.points[0]!;
    expect(rightStart.z).toBeCloseTo(5 + 0 * 0.5 + 0.1, 6);

    const rightLane = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, '1:-1');
    const rightLaneStart = rightLane.centralCurve.segments[0]!.lineSegment.points[0]!;
    expect(rightLaneStart.z).toBeCloseTo(5 + -1.5 * 0.5, 6);
  });

  it('diagnoses unsupported surface and lateralProfile elements and converts openDRIVE-only temporary layers', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="20" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="20"><line/></geometry>
    </planView>
    <lateralProfile>
      <superelevation s="0" a="0" b="0" c="0" d="0"/>
      <shape s="0" left="1" right="1"/>
    </lateralProfile>
    <lanes layer="temporary">
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
      </laneSection>
    </lanes>
    <surface>
      <CRG file="road.crg" sStart="0" sEnd="20"/>
    </surface>
  </road>
</OpenDRIVE>`;
    const parsed = parseOpenDrive(xodr);
    expect(parsed.roads[0]!.laneLayer).toBe('temporary');
    expect(parsed.roads[0]!.droppedLaneLayers).toBeUndefined();
    expect(parsed.roads[0]!.laneSections).toHaveLength(1);
    expect(parsed.roads[0]!.surface?.[0]).toEqual({
      kind: 'CRG',
      attributes: { file: 'road.crg', sStart: '0', sEnd: '20' },
    });
    expect(parsed.roads[0]!.lateralProfileExtras?.[0]?.kind).toBe('shape');

    const result = convertOpenDriveToApolloEntities(parsed);
    expect(result.diagnostics.map((diag) => diag.code)).toEqual(
      expect.arrayContaining(['road-surface-unsupported', 'lateral-profile-unsupported']),
    );
    const lanes = ofType(result.entities, 'lane');
    expect(lanes.map((lane) => lane.id)).toEqual(['1:1']);
  });
});

describe('convertOpenDriveToApolloEntities — signal grouping, controllers and passages', () => {
  it('groups co-located dynamic traffic-light bulbs into MIX signals and keeps static signs single', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="60" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="60"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
        <right>
          <lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </right>
      </laneSection>
    </lanes>
    <signals>
      <signal id="tb1" s="10" t="2" orientation="-" hOffset="0" dynamic="yes" type="1000001" width="0.45"/>
      <signal id="tb2" s="10" t="2" orientation="-" hOffset="0" dynamic="yes" type="1000002" width="0.35"/>
      <signal id="sign1" s="10" t="2" orientation="-" hOffset="0" dynamic="no" type="306" width="0.8"/>
      <signal id="tri1" s="20" t="-2" orientation="-" hOffset="0" dynamic="yes" type="1000001"/>
      <signal id="tri2" s="20" t="-2" orientation="-" hOffset="0" dynamic="yes" type="1000002"/>
      <signal id="tri3" s="20" t="-2" orientation="-" hOffset="0" dynamic="yes" type="1000002"/>
    </signals>
  </road>
</OpenDRIVE>`;
    const result = convert(xodr);
    const signals = ofType(result.entities, 'signal');
    expect(signals.map((signal) => signal.id)).toEqual([
      'signal:1:tb1',
      'signal:1:sign1',
      'signal:1:tri1',
    ]);
    const mix2 = signals[0]!;
    expect(mix2.type).toBe('MIX_2_VERTICAL');
    expect(mix2.subsignals.map((sub) => sub.type)).toEqual(['CIRCLE', 'ARROW_FORWARD']);
    expect(mix2.subsignals.map((sub) => sub.id)).toEqual(['signal:1:tb1:0', 'signal:1:tb1:1']);
    const sign = signals[1]!;
    expect(sign.type).toBe('SINGLE');
    expect(sign.subsignals).toHaveLength(1);
    const mix3 = signals[2]!;
    expect(mix3.type).toBe('MIX_3_VERTICAL');
    expect(mix3.subsignals).toHaveLength(3);
  });

  it('links junction controllers and objects into passages and derives passage type', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="20" junction="-1" rule="RHT">
    <link><successor elementType="junction" elementId="10"/></link>
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="20"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
        <right>
          <lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </right>
      </laneSection>
    </lanes>
    <signal id="s1" name="light" s="19" t="-1.5" orientation="-" dynamic="yes" type="1000001"/>
    <object id="o1" type="stopSign" s="18" t="-1.5" length="0.5" width="0.5"/>
    <object id="o2" type="yieldSign" s="18" t="1.5" length="0.5" width="0.5"/>
  </road>
  <road id="2" length="10" junction="10" rule="RHT">
    <link><predecessor elementType="road" elementId="1" contactPoint="end"/></link>
    <planView>
      <geometry s="0" x="20" y="0" hdg="0" length="10"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
        <right>
          <lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </right>
      </laneSection>
    </lanes>
  </road>
  <controller id="c1" name="ctrl" type="0">
    <control signalId="s1" type="0"/>
  </controller>
  <junction id="10" name="j" type="default">
    <connection id="0" incomingRoad="1" connectingRoad="2" contactPoint="start">
      <laneLink from="-1" to="-1"/>
    </connection>
    <controller id="c1" type="0"/>
  </junction>
</OpenDRIVE>`;
    const result = convert(xodr);
    expect(
      result.diagnostics.filter((diag) => diag.code === 'junction-controller-unresolved'),
    ).toHaveLength(0);
    const pnc = ofType(result.entities, 'pncJunction')[0]!;
    const passage = pnc.passageGroups[0]!.passages[0]!;
    expect(passage.signalIds).toEqual(['signal:1:s1']);
    expect(passage.stopSignIds).toEqual(['stopSign:1:o1']);
    expect(passage.yieldIds).toEqual(['yieldSign:1:o2']);
    expect(passage.type).toBe('ENTRANCE');
    expect(passage.laneIds).toEqual(['1:-1', '2:-1']);
  });

  it('resolves signalReference across roads and reports unresolved references', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="1" length="30" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="30"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
      </laneSection>
    </lanes>
    <signals>
      <signal id="sig" s="10" t="1.5" orientation="-" dynamic="yes" type="1000001"/>
    </signals>
  </road>
  <road id="2" length="30" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="10" hdg="0" length="30"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
      </laneSection>
    </lanes>
    <signals>
      <signalReference id="sig" s="5" t="2" orientation="-"/>
      <signalReference id="missing" s="6" t="2"/>
    </signals>
  </road>
</OpenDRIVE>`;
    const result = convert(xodr);
    const signals = ofType(result.entities, 'signal');
    expect(signals.map((signal) => signal.id)).toEqual(['signal:1:sig', 'signal:2:sig']);
    expect(result.diagnostics.map((diag) => diag.code)).toContain('signal-reference-unresolved');
  });

  it('populates selfReverseLaneIds for opposite-direction twin lanes and BIDIRECTION for bidirectional lanes', () => {
    const xodr = `<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${GEO_REF}]]></geoReference>
  </header>
  <road id="A" length="10" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="10"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="bidirectional"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </left>
      </laneSection>
    </lanes>
  </road>
  <road id="B" length="10" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="10" y="0" hdg="3.141592653589793" length="10"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <right>
          <lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane>
        </right>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;
    const result = convert(xodr);
    const laneA = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, 'A:1');
    const laneB = byId<Extract<MapEntity, { entityType: 'lane' }>>(result.entities, 'B:-1');
    expect(laneA.direction).toBe('BIDIRECTION');
    expect(laneA.selfReverseLaneIds).toEqual(['B:-1']);
    expect(laneB.selfReverseLaneIds).toEqual(['A:1']);
  });
});
