import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { decodeMapBin } from '@/io/proto/binCodec';
import { apolloMapToEntities } from '@/io/proto/entityBridge';
import { hasMapBin, resolveMapBin } from '@/io/proto/__tests__/mapDataPaths';
import { parseScenario } from '@/io/scenario/parse';
import {
  getScenarioEventTriggerTimes,
  sampleScenarioAt,
  scenarioDuration,
} from '@/io/scenario/scenarioSampler';
import { buildLaneNetwork, planEgoLaneRoute } from '../laneNetwork';
import { planObstacleAvoidanceRoute } from '../laneAvoidance';
import type { LaneNetwork, LaneObstacle } from '../types';
import type { ScenarioDoc } from '@/types/scenario';

const SCENARIO_DIR = path.resolve(
  import.meta.dirname,
  '../../../../../assets/scenario_sets/6a803b6888402142a8986548/scenarios',
);

function hasScenario(name: string): boolean {
  const file = path.join(SCENARIO_DIR, `${name}.json`);
  return existsSync(file) && statSync(file).size > 1024;
}

async function loadScenario(
  mapName: string,
  scenarioName: string,
): Promise<{ lanes: LaneNetwork; doc: ScenarioDoc }> {
  const bytes = new Uint8Array(readFileSync(resolveMapBin(mapName)));
  const decoded = (await decodeMapBin(bytes)) as Record<string, unknown>;
  const entities = apolloMapToEntities(decoded as never);
  const lanes = buildLaneNetwork(new Map(entities.map((entity) => [entity.id, entity])));
  const doc = parseScenario(
    JSON.parse(readFileSync(path.join(SCENARIO_DIR, `${scenarioName}.json`), 'utf8')),
  );
  return { lanes, doc };
}

function staticObstacles(doc: ScenarioDoc): LaneObstacle[] {
  const out: LaneObstacle[] = [];
  for (const ob of doc.obstacles) {
    if (ob.moving) continue;
    out.push({
      x: ob.position.x,
      y: ob.position.y,
      h: ob.position.h ?? 0,
      length: ob.dimensions.length,
      width: ob.dimensions.width,
    });
  }
  return out;
}

function headingDelta(a: number | undefined, b: number | undefined): number {
  if (a === undefined || b === undefined) return Infinity;
  const twoPi = Math.PI * 2;
  let diff = (a - b) % twoPi;
  if (diff > Math.PI) diff -= twoPi;
  if (diff < -Math.PI) diff += twoPi;
  return Math.abs(diff);
}

const has26 = hasMapBin('Xh_2026_contest');
const has25 = hasMapBin('xh_2025_gs_contest');

describe('real-map scenario simulation regressions', () => {
  it.runIf(has26 && hasScenario('69d520a3b58e96002b6da07c'))(
    '69d U-turn scenario routes through the adjacent U-turn lane instead of a dead-end',
    async () => {
      const { lanes, doc } = await loadScenario('Xh_2026_contest', '69d520a3b58e96002b6da07c');
      const route = planEgoLaneRoute(lanes, doc.ego.start!, doc.ego.end!, doc.ego.waypoints);
      expect(route).not.toBeNull();
      expect(route!.laneIds).toContain('Lane_1955');
      expect(route!.length).toBeGreaterThan(200);
      expect(route!.length).toBeLessThan(400);

      const start = sampleScenarioAt(doc, 0, { lanes }).ego!.position;
      expect(headingDelta(start.h, doc.ego.start!.h)).toBeLessThan(0.05);
      const end = sampleScenarioAt(doc, scenarioDuration(doc), { lanes }).ego!.position;
      expect(Math.hypot(end.x - doc.ego.end!.x, end.y - doc.ego.end!.y)).toBeLessThan(1);
    },
  );

  it.runIf(has25 && hasScenario('68807f68acb664b1d65609c2'))(
    '68807 parking scenario gets a lane route, honors start heading and triggers its event',
    async () => {
      const { lanes, doc } = await loadScenario('xh_2025_gs_contest', '68807f68acb664b1d65609c2');
      const route = planEgoLaneRoute(lanes, doc.ego.start!, doc.ego.end!, doc.ego.waypoints);
      expect(route).not.toBeNull();
      expect(route!.laneIds[0]).toBe('Lane_2066');
      expect(route!.laneIds[route!.laneIds.length - 1]).toBe('Lane_1947');

      const start = sampleScenarioAt(doc, 0, { lanes }).ego!.position;
      expect(headingDelta(start.h, doc.ego.start!.h)).toBeLessThan(0.05);
      const end = sampleScenarioAt(doc, scenarioDuration(doc), { lanes }).ego!.position;
      expect(Math.hypot(end.x - doc.ego.end!.x, end.y - doc.ego.end!.y)).toBeLessThan(2);

      const triggers = getScenarioEventTriggerTimes(doc, { lanes });
      expect(triggers.size).toBe(1);
      expect([...triggers.values()][0]).toBeLessThan(210);
    },
  );

  it.runIf(has25 && hasScenario('6880ae2cc034210021ff8930'))(
    '8930 routes to autoCarInfo.end when the last routing waypoint is inconsistent',
    async () => {
      const { lanes, doc } = await loadScenario('xh_2025_gs_contest', '6880ae2cc034210021ff8930');
      const route = planEgoLaneRoute(lanes, doc.ego.start!, doc.ego.end!, doc.ego.waypoints);
      expect(route).not.toBeNull();
      expect(route!.laneIds[0]).toBe('Lane_2068');
      const last = route!.points[route!.points.length - 1]!;
      expect(Math.hypot(last.x - doc.ego.end!.x, last.y - doc.ego.end!.y)).toBeLessThan(1);

      const start = sampleScenarioAt(doc, 0, { lanes }).ego!.position;
      expect(headingDelta(start.h, doc.ego.start!.h)).toBeLessThan(0.05);
    },
  );

  for (const scenarioName of ['6a31693721269e001ddca12d', '6a31693721269e001ddca12e']) {
    it.runIf(has26 && hasScenario(scenarioName))(
      `${scenarioName} construction zone: ego weaves past cones and barriers keep authored pose`,
      async () => {
        const { lanes, doc } = await loadScenario('Xh_2026_contest', scenarioName);
        const base = planEgoLaneRoute(lanes, doc.ego.start!, doc.ego.end!, doc.ego.waypoints);
        expect(base).not.toBeNull();
        const avoidance = planObstacleAvoidanceRoute(lanes, base!, staticObstacles(doc));
        expect(avoidance).not.toBeNull();

        const end = sampleScenarioAt(doc, scenarioDuration(doc), { lanes }).ego!.position;
        expect(Math.hypot(end.x - doc.ego.end!.x, end.y - doc.ego.end!.y)).toBeLessThan(2);

        // Barrier vehicles (1-vertex stationary vehicles) must not snap to lane centers.
        const barriers = doc.obstacles.filter((ob) => ob.kind === 'vehicle');
        expect(barriers.length).toBe(2);
        for (const t of [0, 50]) {
          const posed = sampleScenarioAt(doc, t, { lanes }).obstacles;
          for (const barrier of barriers) {
            const pose = posed.find((ob) => ob.uid === barrier.uid)!.position;
            expect(pose.x).toBeCloseTo(barrier.position.x, 6);
            expect(pose.y).toBeCloseTo(barrier.position.y, 6);
          }
        }
      },
    );
  }

  it.runIf(has25 && hasScenario('6880ae2cc034210021ff892e'))(
    '892e left-turn scenario follows the lane route from the start heading',
    async () => {
      const { lanes, doc } = await loadScenario('xh_2025_gs_contest', '6880ae2cc034210021ff892e');
      const route = planEgoLaneRoute(lanes, doc.ego.start!, doc.ego.end!, doc.ego.waypoints);
      expect(route).not.toBeNull();
      expect(route!.laneIds.length).toBeGreaterThan(1);

      const start = sampleScenarioAt(doc, 0, { lanes }).ego!.position;
      expect(headingDelta(start.h, doc.ego.start!.h)).toBeLessThan(0.05);
      const moved = sampleScenarioAt(doc, scenarioDuration(doc) / 2, { lanes }).ego!.position;
      expect(moved.y).toBeLessThan(doc.ego.start!.y - 20);
    },
  );
});
