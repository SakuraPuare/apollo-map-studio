import type * as maplibregl from 'maplibre-gl';

/** Selection highlight overlay source (traffic light ring / ego route highlight). */
export const SCENARIO_SELECTION_SOURCE = 'scenario-selection-highlight';

export const SCENARIO_SELECTION_LAYERS: maplibregl.LayerSpecification[] = [
  {
    id: 'scenario-selection-line',
    type: 'line',
    source: SCENARIO_SELECTION_SOURCE,
    filter: ['==', ['get', 'role'], 'selectionLine'],
    paint: {
      'line-color': '#22d3ee',
      'line-width': 2.5,
      'line-opacity': 0.95,
    },
  },
  {
    id: 'scenario-selection-point',
    type: 'circle',
    source: SCENARIO_SELECTION_SOURCE,
    filter: ['in', ['get', 'role'], ['literal', ['selectionRing', 'selectionPoint']]],
    paint: {
      'circle-radius': ['match', ['get', 'role'], 'selectionRing', 11, 9],
      'circle-color': 'rgba(0,0,0,0)',
      'circle-stroke-color': '#22d3ee',
      'circle-stroke-width': 2.5,
    },
  },
];
