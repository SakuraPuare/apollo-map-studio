import { describe, expect, it } from 'vitest';
import { createApolloEntity } from '@/core/geometry/apolloCompile';
import type { LaneEntity } from '@/types/apollo';
import type { WorkerResponse } from '../protocol';
import { handleRequest } from '../spatialRequests';
import { createSpatialState } from '../spatialState';

function makeLane(id: string): LaneEntity {
  return {
    ...(createApolloEntity(
      'lane',
      'drawPolyline',
      [
        [116.0, 30.0],
        [116.001, 30.0],
      ],
      [],
    ) as LaneEntity),
    id,
  };
}

describe('spatialRequests sync progress', () => {
  it('emits compile/stitch progress when requested and stays silent otherwise', () => {
    const responses: WorkerResponse[] = [];
    const respond = (msg: WorkerResponse) => responses.push(msg);
    const lane = makeLane('a');

    handleRequest(
      createSpatialState(),
      { type: 'SYNC', requestId: 'p1', entities: [lane], progress: true },
      respond,
    );

    const progress = responses.filter(
      (msg): msg is Extract<WorkerResponse, { type: 'SYNC_PROGRESS' }> =>
        msg.type === 'SYNC_PROGRESS',
    );
    expect(progress.some((p) => p.phase === 'compile' && p.processed === 1 && p.total === 1)).toBe(
      true,
    );
    expect(progress.some((p) => p.phase === 'stitch' && p.processed === 1)).toBe(true);
    expect(responses.at(-1)?.type).toBe('COLD_READY');

    const plain: WorkerResponse[] = [];
    handleRequest(
      createSpatialState(),
      { type: 'SYNC', requestId: 'p2', entities: [lane] },
      (msg) => plain.push(msg),
    );
    expect(plain).toHaveLength(1);
    expect(plain[0]?.type).toBe('COLD_READY');
  });
});
