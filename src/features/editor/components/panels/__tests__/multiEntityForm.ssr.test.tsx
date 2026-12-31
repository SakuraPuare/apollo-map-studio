import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { setLocale } from '@/i18n';
import type { Curve, LaneEntity, RoadEntity } from '@/types/apollo';
import { MultiEntityForm } from '../InspectorForms/MultiEntityForm';

const CURVE: Curve = {
  segments: [
    {
      lineSegment: {
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
      },
    },
  ],
};

function lane(id: string, turn: LaneEntity['turn']): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: CURVE,
    leftBoundary: { curve: CURVE, length: 10, boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }] },
    rightBoundary: { curve: CURVE, length: 10, boundaryType: [{ s: 0, types: ['DOTTED_WHITE'] }] },
    length: 10,
    type: 'CITY_DRIVING',
    turn,
    direction: 'FORWARD',
    speedLimit: 12.5,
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

const ROAD = {
  id: 'road-1',
  entityType: 'road',
  sections: [],
  junctionId: null,
  type: 'CITY_ROAD',
} as RoadEntity;

beforeEach(() => {
  setLocale('en');
});

describe('MultiEntityForm (SSR)', () => {
  it('renders common and differing sections with mixed placeholder', () => {
    const html = renderToStaticMarkup(
      <MultiEntityForm entities={[lane('a', 'LEFT_TURN'), lane('b', 'RIGHT_TURN')]} />,
    );

    expect(html).toContain('data-testid="multi-inspector"');
    expect(html).toContain('Common properties');
    expect(html).toContain('Different properties');
    expect(html).toContain('Speed Limit (m/s)');
    expect(html).toContain('Turn');
    expect(html).toContain('Multiple values');
    expect(html).toMatch(/data-testid="multi-field-lane\.speedLimit"[^>]*data-mixed="false"/);
    expect(html).toMatch(/data-testid="multi-field-lane\.turn"[^>]*data-mixed="true"/);
    expect(html).toContain('value="12.5"');
  });

  it('shows a mixed-type notice when selection is not same type', () => {
    const html = renderToStaticMarkup(<MultiEntityForm entities={[lane('a', 'NO_TURN'), ROAD]} />);
    expect(html).toContain('Multi-select only supports entities of the same type');
  });
});
