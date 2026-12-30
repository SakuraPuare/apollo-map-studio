import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ApolloCanvas, ApolloMapViewer } from '../index';
import type { ApolloMapDocument, ApolloRouteResult, ApolloSceneDocument } from '../index';

const mapDocument: ApolloMapDocument = {
  schemaVersion: '1.0',
  bounds: { minX: -10, minY: -10, maxX: 10, maxY: 10 },
  lanes: [
    {
      id: 'lane-1',
      centralCurve: [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
      ],
      leftBoundary: {
        curve: [
          { x: 0, y: 1 },
          { x: 5, y: 1 },
        ],
      },
    },
  ],
  junctions: [
    {
      id: 'junction-1',
      polygon: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
    },
  ],
  signals: [
    {
      id: 'signal-1',
      stopLines: [
        {
          segment: [
            { x: 1, y: 1 },
            { x: 2, y: 1 },
          ],
        },
      ],
    },
  ],
  stopSigns: [
    {
      id: 'stop-sign-1',
      stopLines: [
        {
          segment: [
            { x: 3, y: 3 },
            { x: 4, y: 3 },
          ],
        },
      ],
    },
  ],
};

const sceneDocument: ApolloSceneDocument = {
  schemaVersion: '1.0',
  mapId: 'map-1',
  name: 'scene',
  start: { x: 0, y: 0 },
  end: { x: 4, y: 0 },
  trafficLights: [{ id: 'light-1', location: { x: 2, y: 2 } }],
  objects: [{ id: 'car:1', kind: 'vehicle', x: 3, y: 1 }],
};

const route: ApolloRouteResult = {
  mapId: 'map-1',
  routeVersion: 'v1',
  length: 5,
  lanes: ['lane-1'],
  points: [
    { x: 0, y: 0 },
    { x: 5, y: 0 },
  ],
  segments: [],
  maneuvers: [],
};

describe('ApolloMapViewer', () => {
  it('exposes ApolloCanvas as an alias', () => {
    expect(ApolloCanvas).toBe(ApolloMapViewer);
  });

  it('renders map layers and chrome with the apollo-map contract', () => {
    const html = renderToStaticMarkup(
      <ApolloMapViewer
        documentKey="map-1"
        mapDocument={mapDocument}
        mode="map"
        selection={{ kind: 'lane', id: 'lane-1' }}
        readOnly
        onSelect={() => {}}
      />,
    );

    expect(html).toContain('data-testid="apollo-map-canvas"');
    expect(html).toContain('aria-label="Apollo 地图工作台画布"');
    expect(html).toContain('data-testid="apollo-map-lane-lane-1"');
    expect(html).toContain('data-testid="apollo-map-lane-left-lane-1"');
    expect(html).toContain('data-testid="apollo-map-junction-junction-1"');
    expect(html).toContain('data-testid="apollo-map-signal-signal-1"');
    expect(html).toContain('data-apollo-map-kind="stop-sign"');
    expect(html).toContain('data-testid="apollo-map-stopline-signal-1-0"');
    expect(html).toContain('data-testid="apollo-map-fit-bounds"');
    expect(html).toContain('data-testid="apollo-map-scale-bar"');
    expect(html).toContain('地图模式');
    expect(html).toContain('ENU 米');
    expect(html).toContain('>只读</span>');
    expect(html).toContain('已选择车道');
  });

  it('renders scene overlays and route geometry', () => {
    const html = renderToStaticMarkup(
      <ApolloMapViewer
        documentKey="scene-1"
        mapDocument={mapDocument}
        sceneDocument={sceneDocument}
        mode="scene"
        selection={{ kind: 'start', id: 'start' }}
        route={route}
        readOnly={false}
        onSelect={() => {}}
      />,
    );

    expect(html).toContain('data-testid="apollo-map-scenario-start"');
    expect(html).toContain('data-testid="apollo-map-scenario-end"');
    expect(html).toContain('data-testid="apollo-map-traffic-light-light-1"');
    expect(html).toContain('data-testid="apollo-map-object-car_1"');
    expect(html).toContain('data-testid="apollo-map-route-layer"');
    expect(html).toContain('data-testid="apollo-map-route-path"');
    expect(html).toContain('场景模式');
    expect(html).toContain('ENU 米');
    expect(html).toContain('· 已选');
    expect(html).toContain('路由起点');
    expect(html).not.toContain('>只读</span>');
  });

  it('renders the empty-map message when no map is selected', () => {
    const html = renderToStaticMarkup(
      <ApolloCanvas
        documentKey="empty"
        mapDocument={null}
        mode="map"
        selection={null}
        readOnly
        onSelect={() => {}}
      />,
    );

    expect(html).toContain('尚未选择 Apollo 地图');
    expect(html).toContain('data-testid="apollo-map-canvas"');
  });
});
