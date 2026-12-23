import { describe, expect, it } from 'vitest';
import { parseOpenDrive } from '../parse';

const SAMPLE_XODR = `<?xml version="1.0" encoding="UTF-8"?>
<OpenDRIVE>
  <header revMajor="1" revMinor="4" name="test-map" version="1.00" date="2026-01-01">
    <geoReference><![CDATA[+proj=tmerc +lat_0=22.5 +lon_0=114.0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m]]></geoReference>
    <offset x="1" y="2" z="3" hdg="0.5"/>
  </header>
  <road id="1" name="main" length="100" junction="-1" rule="RHT">
    <link>
      <predecessor elementType="road" elementId="0" contactPoint="end"/>
      <successor elementType="junction" elementId="10"/>
    </link>
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="50"><line/></geometry>
      <geometry s="50" x="50" y="0" hdg="0" length="50"><arc curvature="0.02"/></geometry>
    </planView>
    <elevationProfile>
      <elevation s="0" a="1" b="0.1" c="0" d="0"/>
    </elevationProfile>
    <laneOffset sOffset="0" a="0.2" b="0" c="0" d="0"/>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"><link><successor id="0"/></link></lane></center>
        <left>
          <lane id="1" type="driving">
            <link><predecessor id="-1"/><successor id="-1"/></link>
            <width sOffset="0" a="3.5" b="0.01" c="0" d="0"/>
            <speed sOffset="0" max="60" unit="km/h"/>
          </lane>
          <lane id="2" type="shoulder">
            <width sOffset="0" a="2" b="0" c="0" d="0"/>
            <border sOffset="0" a="5.5" b="0" c="0" d="0"/>
          </lane>
        </left>
        <right>
          <lane id="-1" type="driving">
            <link><successor id="-1"/></link>
            <width sOffset="0" a="3.25" b="0" c="0" d="0"/>
          </lane>
          <lane id="-2" type="sidewalk">
            <width sOffset="0" a="2.5" b="0" c="0" d="0"/>
          </lane>
        </right>
      </laneSection>
      <laneSection s="50">
        <center><lane id="0" type="none"/></center>
        <left><lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></left>
        <right><lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></right>
      </laneSection>
    </lanes>
    <object id="o1" type="pole" name="lamp" s="10" t="-4" z="0.5" hdg="1" length="0.2" width="0.2" height="6" orientation="+"/>
    <signal id="s1" name="sig" s="20" t="-5" z="0" type="1000001" subtype="-1" hdg="0" dynamic="true" value="1" unit="m"/>
  </road>
  <road id="2" length="20">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="20"><spiral curvStart="0" curvEnd="0.05"/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left><lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></left>
        <right><lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></right>
      </laneSection>
    </lanes>
  </road>
  <road id="3" length="10">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="10"><poly3 a="1" b="0.5" c="0" d="0"/></geometry>
    </planView>
  </road>
  <road id="4" length="4">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="4"><paramPoly3 aU="0" bU="1" cU="0" dU="0" aV="0" bV="0" cV="1" dV="0" pRange="normalized"/></geometry>
    </planView>
  </road>
  <junction id="10" name="j" type="default">
    <connection id="0" incomingRoad="1" connectingRoad="2" contactPoint="start">
      <laneLink from="-1" to="-1"/>
    </connection>
  </junction>
</OpenDRIVE>`;

describe('parseOpenDrive', () => {
  it('parses header, geoReference, offset and roads', () => {
    const doc = parseOpenDrive(SAMPLE_XODR);
    expect(doc.header).toEqual({
      revMajor: 1,
      revMinor: 4,
      name: 'test-map',
      version: '1.00',
      date: '2026-01-01',
      geoReference: '+proj=tmerc +lat_0=22.5 +lon_0=114.0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m',
      offset: { x: 1, y: 2, z: 3, hdg: 0.5 },
    });
    expect(doc.roads.map((r) => r.id)).toEqual(['1', '2', '3', '4']);
  });

  it('parses planView geometry variants', () => {
    const doc = parseOpenDrive(SAMPLE_XODR);
    const main = doc.roads[0]!;
    expect(main.name).toBe('main');
    expect(main.length).toBe(100);
    expect(main.junction).toBe('-1');
    expect(main.rule).toBe('RHT');
    expect(main.planView).toHaveLength(2);
    expect(main.planView[0]).toMatchObject({
      s: 0,
      x: 0,
      y: 0,
      hdg: 0,
      length: 50,
      kind: 'line',
    });
    expect(main.planView[1]).toMatchObject({ s: 50, kind: 'arc', curvature: 0.02 });

    expect(doc.roads[1]!.planView[0]).toMatchObject({
      kind: 'spiral',
      curvStart: 0,
      curvEnd: 0.05,
    });
    expect(doc.roads[2]!.planView[0]).toMatchObject({
      kind: 'poly3',
      a: 1,
      b: 0.5,
      c: 0,
      d: 0,
    });
    expect(doc.roads[3]!.planView[0]).toMatchObject({
      kind: 'paramPoly3',
      aU: 0,
      bU: 1,
      cV: 1,
      dV: 0,
      pRange: 'normalized',
    });
  });

  it('parses lanes, widths, borders, links, speeds and elevation', () => {
    const main = parseOpenDrive(SAMPLE_XODR).roads[0]!;
    expect(main.elevation).toEqual([{ s: 0, a: 1, b: 0.1, c: 0, d: 0 }]);
    expect(main.laneOffsets).toEqual([{ sOffset: 0, a: 0.2, b: 0, c: 0, d: 0 }]);
    expect(main.laneSections).toHaveLength(2);
    const first = main.laneSections[0]!;
    expect(first.s).toBe(0);
    expect(first.center?.id).toBe(0);
    expect(first.left.map((l) => l.id)).toEqual([1, 2]);
    expect(first.right.map((l) => l.id)).toEqual([-1, -2]);

    const lane1 = first.left[0]!;
    expect(lane1.type).toBe('driving');
    expect(lane1.sectionS).toBe(0);
    expect(lane1.width).toEqual([{ sOffset: 0, a: 3.5, b: 0.01, c: 0, d: 0 }]);
    expect(lane1.link).toEqual({ predecessor: -1, successor: -1 });
    expect(lane1.speed).toEqual([{ sOffset: 0, max: 60, unit: 'km/h' }]);

    const lane2 = first.left[1]!;
    expect(lane2.border).toEqual([{ sOffset: 0, a: 5.5, b: 0, c: 0, d: 0 }]);

    expect(main.laneSections[1]!.s).toBe(50);
    expect(main.laneSections[1]!.left[0]!.width[0]!.a).toBe(3);

    expect(main.link?.predecessor).toEqual({
      elementType: 'road',
      elementId: '0',
      contactPoint: 'end',
    });
    expect(main.link?.successor?.elementType).toBe('junction');
  });

  it('parses objects, signals and junctions', () => {
    const doc = parseOpenDrive(SAMPLE_XODR);
    const main = doc.roads[0]!;
    expect(main.objects).toEqual([
      {
        id: 'o1',
        type: 'pole',
        name: 'lamp',
        s: 10,
        t: -4,
        z: 0.5,
        hdg: 1,
        length: 0.2,
        width: 0.2,
        height: 6,
        orientation: '+',
      },
    ]);
    expect(main.signals).toEqual([
      {
        id: 's1',
        name: 'sig',
        s: 20,
        t: -5,
        z: 0,
        type: '1000001',
        subtype: '-1',
        hdg: 0,
        dynamic: true,
        value: 1,
        unit: 'm',
      },
    ]);
    expect(doc.junctions).toHaveLength(1);
    expect(doc.junctions[0]).toEqual({
      id: '10',
      name: 'j',
      type: 'default',
      connections: [
        {
          id: '0',
          incomingRoad: '1',
          connectingRoad: '2',
          contactPoint: 'start',
          laneLinks: [{ from: -1, to: -1 }],
        },
      ],
    });
  });

  it('parses lane heights, superelevation, surface extras, controllers and signal references', () => {
    const xml = `<OpenDRIVE>
  <header revMajor="1" revMinor="4"/>
  <road id="1" length="100" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="100"><line/></geometry>
    </planView>
    <lateralProfile>
      <superelevation s="0" a="0.1" b="0" c="0" d="0"/>
      <shape s="0" left="1" right="2"/>
    </lateralProfile>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left>
          <lane id="1" type="driving">
            <width sOffset="0" a="3" b="0" c="0" d="0"/>
            <height sOffset="0" inner="0.02" outer="0.12"/>
            <height sOffset="2" inner="0.02" outer="0.12"/>
          </lane>
        </left>
      </laneSection>
    </lanes>
    <surface>
      <CRG file="road.crg" sStart="0" sEnd="100"/>
    </surface>
    <signals>
      <signal id="sig1" s="10" t="-2" type="1000001"/>
      <signalReference id="sig1" s="20" t="2" orientation="-"/>
    </signals>
    <controller id="rc1" name="road-controller" type="0">
      <control signalId="sig1" type="0"/>
    </controller>
  </road>
  <controller id="c1" name="ctrl" type="0">
    <control signalId="sig1" type="0"/>
  </controller>
  <junction id="10" type="default">
    <connection id="0" incomingRoad="1" connectingRoad="1" contactPoint="start"/>
    <controller id="c1" type="0"/>
  </junction>
</OpenDRIVE>`;
    const doc = parseOpenDrive(xml);
    const road = doc.roads[0]!;
    expect(road.superelevation).toEqual([{ s: 0, a: 0.1, b: 0, c: 0, d: 0 }]);
    expect(road.lateralProfileExtras).toEqual([
      { kind: 'shape', attributes: { s: '0', left: '1', right: '2' } },
    ]);
    expect(road.laneSections[0]!.left[0]!.height).toEqual([
      { sOffset: 0, inner: 0.02, outer: 0.12 },
      { sOffset: 2, inner: 0.02, outer: 0.12 },
    ]);
    expect(road.surface).toEqual([
      { kind: 'CRG', attributes: { file: 'road.crg', sStart: '0', sEnd: '100' } },
    ]);
    expect(road.signalReferences).toEqual([{ id: 'sig1', s: 20, t: 2, orientation: '-' }]);
    expect(road.controllers).toEqual([
      {
        id: 'rc1',
        name: 'road-controller',
        type: '0',
        controls: [{ signalId: 'sig1', type: '0' }],
      },
    ]);
    expect(doc.controllers).toEqual([
      { id: 'c1', name: 'ctrl', type: '0', controls: [{ signalId: 'sig1', type: '0' }] },
    ]);
    expect(doc.junctions[0]!.controllers).toEqual([{ id: 'c1', type: '0', controls: [] }]);
  });

  it('selects an existing non-permanent lane layer when it is the only layer', () => {
    const xml = `<OpenDRIVE>
  <road id="1" length="10">
    <planView><geometry s="0" x="0" y="0" hdg="0" length="10"><line/></geometry></planView>
    <lanes layer="temporary">
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <right><lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></right>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;
    const road = parseOpenDrive(xml).roads[0]!;
    expect(road.laneLayer).toBe('temporary');
    expect(road.droppedLaneLayers).toBeUndefined();
    expect(road.laneSections).toHaveLength(1);
  });

  it('tolerates minimal and missing optional sections', () => {
    const empty = parseOpenDrive('<OpenDRIVE/>');
    expect(empty.roads).toEqual([]);
    expect(empty.junctions).toEqual([]);
    expect(empty.header.revMajor).toBe(1);
    expect(empty.header.revMinor).toBe(4);
    expect(empty.header.geoReference).toBeUndefined();

    const minimal = parseOpenDrive(
      '<OpenDRIVE><header/><road id="5" length="10"><planView><geometry s="0" x="1" y="2" hdg="0" length="10"><line/></geometry></planView></road></OpenDRIVE>',
    );
    const road = minimal.roads[0]!;
    expect(road.id).toBe('5');
    expect(road.junction).toBe('-1');
    expect(road.rule).toBe('RHT');
    expect(road.laneSections).toEqual([]);
    expect(road.objects).toEqual([]);
    expect(road.signals).toEqual([]);
    expect(road.planView[0]!.x).toBe(1);
  });

  it('derives road length when omitted', () => {
    const doc = parseOpenDrive(
      '<OpenDRIVE><road id="1"><planView><geometry s="0" x="0" y="0" hdg="0" length="12.5"><line/></geometry></planView></road></OpenDRIVE>',
    );
    expect(doc.roads[0]!.length).toBe(12.5);
  });

  it('rejects malformed XML and non-OpenDRIVE documents', () => {
    expect(() => parseOpenDrive('')).toThrow(/empty XML/);
    expect(() => parseOpenDrive('<OpenDRIVE><road></OpenDRIVE>')).toThrow(/malformed XML/);
    expect(() => parseOpenDrive('<foo><bar/></foo>')).toThrow(/missing <OpenDRIVE>/);
  });
});
