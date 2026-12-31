import { describe, expect, it } from 'vitest';
import { COLD_LAYER_FILTERS, COLD_LAYER_IDS } from '../coldLayerConfig';

describe('cold layer configuration', () => {
  it('defines exactly one filter for every cold layer id', () => {
    expect(Object.keys(COLD_LAYER_FILTERS).sort()).toEqual([...COLD_LAYER_IDS].sort());
  });

  it('keeps polygon, line, and label filters distinct', () => {
    expect(COLD_LAYER_FILTERS['cold-fill']).toEqual(['==', '$type', 'Polygon']);
    expect(COLD_LAYER_FILTERS['cold-line']).not.toEqual(COLD_LAYER_FILTERS['cold-line-dashed']);
    expect(COLD_LAYER_FILTERS['cold-labels']).toEqual(['==', 'role', 'label']);
  });
});
