import { DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { curveToCoords, pointsToCoords, toLngLat } from '@/core/geometry/primitives';
import { elementColor, laneTypeColor } from '@/core/elementColors';
import type { ApolloEntity } from '@/types/apollo';
import { curvePoints, explicitLaneBoundaryEdges } from './laneBoundaryGeometry';
import { laneFillGeometry } from './laneFillGeometry';
import { offsetPolylineDeg } from './offsetPolyline';
import { computeSignalHeading, headingToIconRotate } from './signalHeading';
import { DEFAULT_COLD_FEATURE_STYLE, type ColdFeatureStyle } from './featureStyle';
import {
  centroid,
  lineMid,
  mkLine,
  mkPoint,
  mkPolygon,
  mkPolygonGeometry,
  polygonToCoords,
} from './featureGeometry';

type EntityRenderer<E extends ApolloEntity = ApolloEntity> = (
  entity: E,
  base: Record<string, unknown>,
  style: ColdFeatureStyle,
) => GeoJSON.Feature[];

type EntityOfType<T extends ApolloEntity['entityType']> = Extract<ApolloEntity, { entityType: T }>;

function renderLane(
  entity: EntityOfType<'lane'>,
  base: Record<string, unknown>,
  style: ColdFeatureStyle,
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  const centerPts = curvePoints(entity.centralCurve);
  if (centerPts.length < 2) return features;
  const laneColor = laneTypeColor(entity.type);
  const laneBase: Record<string, unknown> = { ...base, color: laneColor };
  const leftW = entity.leftSamples[0]?.width ?? DEFAULT_LANE_HALF_WIDTH;
  const rightW = entity.rightSamples[0]?.width ?? DEFAULT_LANE_HALF_WIDTH;
  const explicitEdges = explicitLaneBoundaryEdges(entity, centerPts);
  const leftEdge = explicitEdges?.left ?? offsetPolylineDeg(centerPts, leftW, 'left');
  const rightEdge = explicitEdges?.right ?? offsetPolylineDeg(centerPts, rightW, 'right');
  const fillGeometry = laneFillGeometry({
    centerPts,
    leftEdge,
    rightEdge,
    leftWidthMeters: leftW,
    rightWidthMeters: rightW,
    syntheticEdges: explicitEdges == null,
  });
  if (fillGeometry) {
    features.push(
      mkPolygonGeometry(fillGeometry, {
        ...laneBase,
        fillOpacity: style.laneFillOpacity,
        noStroke: true,
      }),
    );
  }
  features.push(
    mkLine(leftEdge.map(toLngLat), {
      ...laneBase,
      role: 'laneEdgeLeft',
      boundarySide: 'left',
      boundaryBase: true,
      noStroke: true,
      lineWidth: style.laneEdgeLineWidth,
      lineOpacity: style.laneEdgeLineOpacity,
    }),
  );
  features.push(
    mkLine(rightEdge.map(toLngLat), {
      ...laneBase,
      role: 'laneEdgeRight',
      boundarySide: 'right',
      boundaryBase: true,
      noStroke: true,
      lineWidth: style.laneEdgeLineWidth,
      lineOpacity: style.laneEdgeLineOpacity,
    }),
  );

  const centerCoords = pointsToCoords(centerPts);
  const reversedCoords = [...centerCoords].reverse();
  const centerProps = {
    color: '#ffffff',
    id: entity.id,
    entityType: entity.entityType,
    lineWidth: style.laneCenterLineWidth,
    lineOpacity: style.laneCenterLineOpacity,
    dashed: true,
    role: 'laneCenter',
  };
  if (entity.direction === 'BIDIRECTION') {
    features.push(mkLine(centerCoords, { ...centerProps, laneDirection: 'forward' }));
    features.push(mkLine(reversedCoords, { ...centerProps, laneDirection: 'backward' }));
  } else {
    const dirCoords = entity.direction === 'BACKWARD' ? reversedCoords : centerCoords;
    features.push(
      mkLine(dirCoords, {
        ...centerProps,
        laneDirection: entity.direction === 'BACKWARD' ? 'backward' : 'forward',
      }),
    );
  }
  return features;
}

function renderJunction(
  entity: EntityOfType<'junction'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const coords = polygonToCoords(entity.polygon);
  if (coords.length < 3) return [];
  return [mkPolygon(coords, { ...base, fillOpacity: 0.35, lineWidth: 2 })];
}

function renderPncJunction(
  entity: EntityOfType<'pncJunction'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const coords = polygonToCoords(entity.polygon);
  if (coords.length < 3) return [];
  return [mkPolygon(coords, { ...base, fillOpacity: 0.2, lineWidth: 2, dashed: true })];
}

function renderParkingSpace(
  entity: EntityOfType<'parkingSpace'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const coords = polygonToCoords(entity.polygon);
  if (coords.length < 3) return [];
  return [
    mkPolygon(coords, { ...base, fillOpacity: 0.4, lineWidth: 1.5 }),
    mkPoint(centroid(coords), { ...base, role: 'label', icon: 'icon-parking', labelSize: 22 }),
  ];
}

function renderCrosswalk(
  entity: EntityOfType<'crosswalk'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const coords = polygonToCoords(entity.polygon);
  if (coords.length < 3) return [];
  return [mkPolygon(coords, { ...base, fillOpacity: 0.25, lineWidth: 2.5 })];
}

function renderSignal(
  entity: EntityOfType<'signal'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  entity.stopLines.forEach((curve, stopLineIndex) => {
    const c = curveToCoords(curve);
    if (c.length >= 2) {
      features.push(mkLine(c, { ...base, role: 'stopLine', stopLineIndex, lineWidth: 4 }));
    }
  });
  // Per Dreamview: heading derives from boundary plane normal +
  // stop-line orientation (boundary itself is metadata, not drawable).
  const headingRad = computeSignalHeading(entity);
  const iconRotate = headingRad != null ? headingToIconRotate(headingRad) : undefined;
  const labelProps: Record<string, unknown> = {
    ...base,
    role: 'label',
    icon: 'icon-signal',
    labelSize: 22,
    ...(iconRotate !== undefined ? { iconRotate } : {}),
  };
  const all = entity.stopLines.flatMap(curveToCoords);
  if (all.length > 0) {
    features.push(mkPoint(lineMid(all), labelProps));
  } else {
    // Imported signals sometimes ship only `boundary` (the 3D signal-head
    // hardware) with no stopLines. boundary is a 3D shape and meaningless
    // to render in 2D, but the entity must still be visible & selectable
    // — drop a label icon at the boundary centroid.
    const boundaryCoords = polygonToCoords(entity.boundary);
    if (boundaryCoords.length > 0) {
      features.push(mkPoint(centroid(boundaryCoords), labelProps));
    }
  }
  return features;
}

function renderClearArea(
  entity: EntityOfType<'clearArea'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const coords = polygonToCoords(entity.polygon);
  if (coords.length < 3) return [];
  return [mkPolygon(coords, { ...base, fillOpacity: 0.25, lineWidth: 2 })];
}

function renderBarrierGate(
  entity: EntityOfType<'barrierGate'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  entity.stopLines.forEach((curve, stopLineIndex) => {
    const c = curveToCoords(curve);
    if (c.length >= 2) {
      features.push(
        mkLine(c, { ...base, role: 'stopLine', stopLineIndex, lineWidth: 5, dashed: true }),
      );
    }
  });
  const all = entity.stopLines.flatMap(curveToCoords);
  if (all.length > 0)
    features.push(
      mkPoint(lineMid(all), { ...base, role: 'label', icon: 'icon-barrier', labelSize: 20 }),
    );
  return features;
}

function renderArea(
  entity: EntityOfType<'area'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const coords = polygonToCoords(entity.polygon);
  if (coords.length < 3) return [];
  return [mkPolygon(coords, { ...base, fillOpacity: 0.25, lineWidth: 1.5 })];
}

function renderStopSign(
  entity: EntityOfType<'stopSign'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  entity.stopLines.forEach((curve, stopLineIndex) => {
    const c = curveToCoords(curve);
    if (c.length >= 2) {
      features.push(mkLine(c, { ...base, role: 'stopLine', stopLineIndex, lineWidth: 4 }));
    }
  });
  const all = entity.stopLines.flatMap(curveToCoords);
  if (all.length > 0)
    features.push(
      mkPoint(lineMid(all), { ...base, role: 'label', icon: 'icon-stop', labelSize: 20 }),
    );
  return features;
}

function renderSpeedBump(
  entity: EntityOfType<'speedBump'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  entity.position.forEach((curve, positionIndex) => {
    const c = curveToCoords(curve);
    if (c.length < 2) return;
    features.push(
      mkLine(c, {
        ...base,
        role: 'speedBumpBase',
        positionIndex,
        lineWidth: 10,
        lineOpacity: 0.4,
        color: '#443300',
      }),
    );
    features.push(
      mkLine(c, {
        ...base,
        role: 'speedBumpDashed',
        positionIndex,
        lineWidth: 10,
        lineOpacity: 0.8,
        dashed: true,
      }),
    );
  });
  const all = entity.position.flatMap(curveToCoords);
  if (all.length > 0)
    features.push(
      mkPoint(lineMid(all), { ...base, role: 'label', icon: 'icon-speed-bump', labelSize: 20 }),
    );
  return features;
}

function renderYieldSign(
  entity: EntityOfType<'yieldSign'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  entity.stopLines.forEach((curve, stopLineIndex) => {
    const c = curveToCoords(curve);
    if (c.length >= 2) {
      features.push(
        mkLine(c, { ...base, role: 'stopLine', stopLineIndex, lineWidth: 3, dashed: true }),
      );
    }
  });
  const all = entity.stopLines.flatMap(curveToCoords);
  if (all.length > 0)
    features.push(
      mkPoint(lineMid(all), { ...base, role: 'label', icon: 'icon-yield', labelSize: 20 }),
    );
  return features;
}

function renderRoad(
  entity: EntityOfType<'road'>,
  base: Record<string, unknown>,
): GeoJSON.Feature[] {
  // Road geometry = section[].boundary.outer_polygon.edge[].curve, i.e.
  // the left/right shoulders of the asphalt. Lanes inside the road are
  // already drawn as their own LaneEntity, so the road only contributes
  // the outer boundary edges. Render as polylines (not fill) so they
  // don't compete visually with lanes; subtle dashed grey reads as
  // "context, not editable centerline".
  const features: GeoJSON.Feature[] = [];
  entity.sections.forEach((section, roadSectionIndex) => {
    const outer = section.boundary?.outerPolygon;
    if (!outer) return;
    outer.edges.forEach((edge, roadEdgeIndex) => {
      const c = curveToCoords(edge.curve);
      if (c.length < 2) return;
      features.push(
        mkLine(c, {
          ...base,
          color: '#888888',
          lineWidth: 1.5,
          lineOpacity: 0.7,
          dashed: true,
          role: 'roadBoundary',
          boundaryType: edge.type,
          roadSectionIndex,
          roadEdgeIndex,
        }),
      );
    });
  });
  return features;
}

const RENDERERS: { [K in ApolloEntity['entityType']]?: EntityRenderer } = {
  lane: renderLane as EntityRenderer,
  junction: renderJunction as EntityRenderer,
  pncJunction: renderPncJunction as EntityRenderer,
  parkingSpace: renderParkingSpace as EntityRenderer,
  crosswalk: renderCrosswalk as EntityRenderer,
  signal: renderSignal as EntityRenderer,
  clearArea: renderClearArea as EntityRenderer,
  barrierGate: renderBarrierGate as EntityRenderer,
  area: renderArea as EntityRenderer,
  stopSign: renderStopSign as EntityRenderer,
  speedBump: renderSpeedBump as EntityRenderer,
  yieldSign: renderYieldSign as EntityRenderer,
  road: renderRoad as EntityRenderer,
};

export function hasApolloFeatureRenderer(entityType: ApolloEntity['entityType']): boolean {
  return RENDERERS[entityType] !== undefined;
}

export function compileApolloFeatures(
  entity: ApolloEntity,
  style: ColdFeatureStyle = DEFAULT_COLD_FEATURE_STYLE,
): GeoJSON.Feature[] {
  const color = elementColor(entity.entityType) ?? '#ffffff';
  const base: Record<string, unknown> = { color, id: entity.id, entityType: entity.entityType };
  const renderer = RENDERERS[entity.entityType];
  return renderer ? renderer(entity, base, style) : [];
}
