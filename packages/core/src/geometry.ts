import type {
  ApolloBoundary,
  ApolloBounds,
  ApolloCurveValue,
  ApolloMapDocument,
  ApolloPoint,
  ApolloSignal,
  ApolloStopLine,
  ApolloStopSign,
} from './types';

const DEFAULT_BOUNDS: ApolloBounds = { minX: -50, minY: -50, maxX: 50, maxY: 50 };

export function getCurvePoints(curve: ApolloCurveValue | undefined): ApolloPoint[] {
  if (Array.isArray(curve)) return curve;
  return Array.isArray(curve?.points) ? curve.points : [];
}

export function getBoundaryPoints(boundary: ApolloBoundary | undefined): ApolloPoint[] {
  return getCurvePoints(boundary?.curve);
}

export function getStopLinePoints(stopLine: ApolloStopLine | unknown): ApolloPoint[] {
  if (!stopLine || typeof stopLine !== 'object') return [];
  const candidate = stopLine as ApolloStopLine & { line?: ApolloPoint[] };
  if (Array.isArray(candidate.segment)) return candidate.segment;
  if (Array.isArray(candidate.points)) return candidate.points;
  if (Array.isArray(candidate.line)) return candidate.line;
  return [];
}

function finiteBounds(bounds: ApolloBounds | undefined): ApolloBounds | null {
  if (!bounds) return null;
  const values = [bounds.minX, bounds.minY, bounds.maxX, bounds.maxY];
  if (!values.every(Number.isFinite) || bounds.minX > bounds.maxX || bounds.minY > bounds.maxY) {
    return null;
  }
  return { ...bounds };
}

function collectDocumentPoints(document: ApolloMapDocument): ApolloPoint[] {
  const points: ApolloPoint[] = [];
  const add = (items: ApolloPoint[] | undefined) => {
    items?.forEach((point) => {
      if (Number.isFinite(point.x) && Number.isFinite(point.y)) points.push(point);
    });
  };
  document.lanes?.forEach((lane) => {
    add(getCurvePoints(lane.centralCurve));
    add(getBoundaryPoints(lane.leftBoundary));
    add(getBoundaryPoints(lane.rightBoundary));
  });
  document.roads?.forEach((road) => {
    road.sections?.forEach((section) => add(getBoundaryPoints(section.boundary)));
  });
  document.junctions?.forEach((junction) => add(junction.polygon));
  document.crosswalks?.forEach((crosswalk) => add(crosswalk.polygon));
  document.signals?.forEach((signal) => {
    add(getBoundaryPoints(signal.boundary));
    signal.stopLines?.forEach((stopLine) => add(getStopLinePoints(stopLine)));
  });
  document.stopSigns?.forEach((stopSign) => {
    stopSign.stopLines?.forEach((stopLine) => add(getStopLinePoints(stopLine)));
  });
  document.overlaps?.forEach((overlap) => {
    overlap.regionOverlaps?.forEach((region) => add(region.polygon));
  });
  return points;
}

export function getDocumentBounds(document: ApolloMapDocument | null): ApolloBounds {
  if (!document) return { ...DEFAULT_BOUNDS };
  const bounds = finiteBounds(document.bounds);
  if (bounds) return bounds;
  const points = collectDocumentPoints(document);
  if (!points.length) return { ...DEFAULT_BOUNDS };
  return points.reduce<ApolloBounds>(
    (acc, point) => ({
      minX: Math.min(acc.minX, point.x),
      minY: Math.min(acc.minY, point.y),
      maxX: Math.max(acc.maxX, point.x),
      maxY: Math.max(acc.maxY, point.y),
    }),
    { minX: points[0].x, minY: points[0].y, maxX: points[0].x, maxY: points[0].y },
  );
}

export function getSignalLocation(signal: ApolloSignal): ApolloPoint | null {
  const boundaryPoints = getBoundaryPoints(signal.boundary);
  if (boundaryPoints.length) return boundaryPoints[0];
  for (const stopLine of signal.stopLines || []) {
    const points = getStopLinePoints(stopLine);
    if (points.length) {
      return {
        x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
        y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
      };
    }
  }
  return null;
}

export function getStopSignLocation(stopSign: ApolloStopSign): ApolloPoint | null {
  for (const stopLine of stopSign.stopLines || []) {
    const points = getStopLinePoints(stopLine);
    if (points.length) {
      return {
        x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
        y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
      };
    }
  }
  return null;
}
