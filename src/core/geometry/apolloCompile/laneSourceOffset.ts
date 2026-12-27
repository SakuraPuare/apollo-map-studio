import type { BezierAnchor, LngLat } from '@/core/geometry/interpolate';
import type { SourceArcInfo, SourceBezierInfo, SourceDrawInfo } from '@/types/apollo';
import type { BezierAnchorData, GeoPoint } from '@/types/entities';
import { DEG_TO_M } from './projection';
import { offsetPolylineDeg } from './offsetPolyline';

export interface LaneSourceDraw {
  drawTool: string;
  points: LngLat[];
  anchors: BezierAnchor[];
}

export interface OffsetLaneGeometry {
  centerPts: GeoPoint[];
  source?: SourceDrawInfo;
}

type Vec = [number, number];

interface OffsetBezierAnchor {
  point: Vec;
  handleIn: Vec | null;
  handleOut: Vec | null;
}

interface CubicFit {
  startIdx: number;
  endIdx: number;
  c1: Vec;
  c2: Vec;
  error: number;
}

const MAX_MITER = 3;
const MIN_HANDLE_SCALE = 0.05;
const MAX_HANDLE_SCALE = 3;
const FIT_TOLERANCE_M = 0.1;
const FIT_MAX_DEPTH = 3;
const STRAIGHT_TOLERANCE_M = 0.01;
const HANDLE_COLLAPSE_M = 0.005;

function subtract(a: Vec, b: Vec): Vec {
  return [a[0] - b[0], a[1] - b[1]];
}

function cross(a: Vec, b: Vec): number {
  return a[0] * b[1] - a[1] * b[0];
}

function magnitude(v: Vec): number {
  return Math.hypot(v[0], v[1]);
}

function leftNormal(v: Vec): Vec {
  const len = magnitude(v);
  return len < 1e-9 ? [0, 1] : [-v[1] / len, v[0] / len];
}

function scaleHandle(signedOffset: number, curvature: number): number {
  const value = signedOffset === 0 ? 1 : 1 - signedOffset * curvature;
  return Math.min(MAX_HANDLE_SCALE, Math.max(MIN_HANDLE_SCALE, value));
}

function miterAtAnchor(nIn: Vec | undefined, nOut: Vec | undefined): Vec {
  if (nIn && nOut) {
    const denom = 1 + nIn[0] * nOut[0] + nIn[1] * nOut[1];
    const raw: Vec = denom > 0.1 ? [(nIn[0] + nOut[0]) / denom, (nIn[1] + nOut[1]) / denom] : nOut;
    const rawLen = magnitude(raw);
    const factor = rawLen > MAX_MITER ? MAX_MITER / rawLen : 1;
    return [raw[0] * factor, raw[1] * factor];
  }
  return nOut ?? nIn ?? [0, 1];
}

interface AnchorOffsetInput {
  point: Vec;
  inHandle: Vec | null;
  outHandle: Vec | null;
  miter: Vec;
  offset: number;
  inScale: number;
  outScale: number;
}

function offsetAnchorGeometry({
  point,
  inHandle,
  outHandle,
  miter,
  offset,
  inScale,
  outScale,
}: AnchorOffsetInput): OffsetBezierAnchor {
  const anchorPoint: Vec = [point[0] + miter[0] * offset, point[1] + miter[1] * offset];
  return {
    point: anchorPoint,
    handleIn: inHandle
      ? [
          anchorPoint[0] + (inHandle[0] - point[0]) * inScale,
          anchorPoint[1] + (inHandle[1] - point[1]) * inScale,
        ]
      : null,
    handleOut: outHandle
      ? [
          anchorPoint[0] + (outHandle[0] - point[0]) * outScale,
          anchorPoint[1] + (outHandle[1] - point[1]) * outScale,
        ]
      : null,
  };
}

/**
 * 以精确偏移折线作为车道中心线（保证相邻车道等距不重叠），
 * 并从偏移折线拟合出与绘制工具一致的 `_source`（Bezier / Arc），
 * 让多车道实体选中后仍按锚点+控制柄编辑，而不是退化成折线顶点。
 * offset 正值为轴线左侧；reverse 表示车道行驶方向与绘制方向相反。
 */
export function buildOffsetLaneGeometry(
  draw: LaneSourceDraw,
  baseCenterPts: GeoPoint[],
  offset: number,
  reverse: boolean,
): OffsetLaneGeometry {
  const forwardCenter =
    offset === 0
      ? baseCenterPts
      : offsetPolylineDeg(baseCenterPts, Math.abs(offset), offset > 0 ? 'left' : 'right');
  const centerPts = reverse ? [...forwardCenter].reverse() : forwardCenter;

  if (draw.drawTool === 'drawBezier' && draw.anchors.length >= 2) {
    const fitted = fitBezierSource(draw.anchors, baseCenterPts, forwardCenter, reverse);
    const source: SourceBezierInfo = {
      drawTool: 'drawBezier',
      anchors: fitted ?? approximateBezierAnchors(draw.anchors, offset, reverse),
    };
    return { centerPts, source };
  }
  if (draw.drawTool === 'drawArc' && draw.points.length >= 3) {
    const source = arcSourceFromSamples(forwardCenter, reverse);
    return source ? { centerPts, source } : { centerPts };
  }
  return { centerPts };
}

function arcSourceFromSamples(forwardCenter: GeoPoint[], reverse: boolean): SourceArcInfo | null {
  if (forwardCenter.length < 3) return null;
  const midIndex = Math.floor((forwardCenter.length - 1) / 2);
  const arc: [GeoPoint, GeoPoint, GeoPoint] = [
    forwardCenter[0]!,
    forwardCenter[midIndex]!,
    forwardCenter[forwardCenter.length - 1]!,
  ];
  const ordered = reverse ? ([arc[2], arc[1], arc[0]] as [GeoPoint, GeoPoint, GeoPoint]) : arc;
  return { drawTool: 'drawArc', arcPoints: ordered };
}

/** 对偏移后的密集采样做最小二乘三次拟合，保持端点固定在采样点上。 */
function fitCubicRange(pts: Vec[], startIdx: number, endIdx: number): CubicFit | null {
  const steps = endIdx - startIdx;
  if (steps < 2) return null;
  const p0 = pts[startIdx]!;
  const p3 = pts[endIdx]!;
  let s11 = 0;
  let s12 = 0;
  let s22 = 0;
  let r1x = 0;
  let r2x = 0;
  let r1y = 0;
  let r2y = 0;

  for (let k = 1; k < steps; k += 1) {
    const t = k / steps;
    const u = 1 - t;
    const b0 = u * u * u;
    const b1 = 3 * u * u * t;
    const b2 = 3 * u * t * t;
    const b3 = t * t * t;
    const point = pts[startIdx + k]!;
    const rx = point[0] - b0 * p0[0] - b3 * p3[0];
    const ry = point[1] - b0 * p0[1] - b3 * p3[1];
    s11 += b1 * b1;
    s12 += b1 * b2;
    s22 += b2 * b2;
    r1x += b1 * rx;
    r2x += b2 * rx;
    r1y += b1 * ry;
    r2y += b2 * ry;
  }

  const det = s11 * s22 - s12 * s12;
  if (Math.abs(det) < 1e-12) return null;
  const c1: Vec = [(r1x * s22 - r2x * s12) / det, (r1y * s22 - r2y * s12) / det];
  const c2: Vec = [(r2x * s11 - r1x * s12) / det, (r2y * s11 - r1y * s12) / det];

  let error = 0;
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    const u = 1 - t;
    const b0 = u * u * u;
    const b1 = 3 * u * u * t;
    const b2 = 3 * u * t * t;
    const b3 = t * t * t;
    const x = b0 * p0[0] + b1 * c1[0] + b2 * c2[0] + b3 * p3[0];
    const y = b0 * p0[1] + b1 * c1[1] + b2 * c2[1] + b3 * p3[1];
    const point = pts[startIdx + k]!;
    error = Math.max(error, Math.hypot(x - point[0], y - point[1]));
  }
  return { startIdx, endIdx, c1, c2, error };
}

function adaptiveFitRanges(
  pts: Vec[],
  startIdx: number,
  endIdx: number,
  depth: number,
): CubicFit[] {
  const fit = fitCubicRange(pts, startIdx, endIdx);
  if (!fit) return [];
  if (fit.error <= FIT_TOLERANCE_M || depth >= FIT_MAX_DEPTH || endIdx - startIdx < 4) {
    return [fit];
  }
  const mid = Math.floor((startIdx + endIdx) / 2);
  return [
    ...adaptiveFitRanges(pts, startIdx, mid, depth + 1),
    ...adaptiveFitRanges(pts, mid, endIdx, depth + 1),
  ];
}

function rangeIsStraight(pts: Vec[], startIdx: number, endIdx: number): boolean {
  const chord = subtract(pts[endIdx]!, pts[startIdx]!);
  const chordLen = magnitude(chord);
  if (chordLen < 1e-9) return false;
  for (let i = startIdx + 1; i < endIdx; i += 1) {
    const distance = Math.abs(cross(chord, subtract(pts[i]!, pts[startIdx]!))) / chordLen;
    if (distance > STRAIGHT_TOLERANCE_M) return false;
  }
  return true;
}

/**
 * 按原始贝塞尔每段的采样顺序拟合偏移曲线；锚点数随曲率自适应增加，
 * 但远少于折线顶点数，且保留 Bezier 控制柄。
 */
function fitBezierSource(
  anchors: BezierAnchor[],
  baseCenterPts: GeoPoint[],
  forwardCenter: GeoPoint[],
  reverse: boolean,
): BezierAnchorData[] | null {
  const segmentCount = anchors.length - 1;
  if (segmentCount < 1 || baseCenterPts.length !== forwardCenter.length) return null;
  const stepsPerSegment = (baseCenterPts.length - 1) / segmentCount;
  if (!Number.isInteger(stepsPerSegment) || stepsPerSegment < 2) return null;

  const midLat = baseCenterPts.reduce((sum, point) => sum + point.y, 0) / baseCenterPts.length;
  const scaleX = Math.cos((midLat * Math.PI) / 180) * DEG_TO_M;
  const toVec = (p: GeoPoint): Vec => [p.x * scaleX, p.y * DEG_TO_M];
  const toGeo = (v: Vec): GeoPoint => ({ x: v[0] / scaleX, y: v[1] / DEG_TO_M });
  const pts = forwardCenter.map(toVec);

  const fittedAnchors: { pointIdx: number; handleIn: Vec | null; handleOut: Vec | null }[] = [];
  for (let segment = 0; segment < segmentCount; segment += 1) {
    const startIdx = segment * stepsPerSegment;
    const endIdx = (segment + 1) * stepsPerSegment;
    const fits = adaptiveFitRanges(pts, startIdx, endIdx, 0);
    if (fits.length === 0) return null;
    for (const fit of fits) {
      const straight = rangeIsStraight(pts, fit.startIdx, fit.endIdx);
      const startPoint = pts[fit.startIdx]!;
      const endPoint = pts[fit.endIdx]!;
      const handleOut =
        straight || magnitude(subtract(fit.c1, startPoint)) <= HANDLE_COLLAPSE_M ? null : fit.c1;
      const handleIn =
        straight || magnitude(subtract(fit.c2, endPoint)) <= HANDLE_COLLAPSE_M ? null : fit.c2;
      let startAnchor = fittedAnchors[fittedAnchors.length - 1];
      if (!startAnchor || startAnchor.pointIdx !== fit.startIdx) {
        startAnchor = { pointIdx: fit.startIdx, handleIn: null, handleOut: null };
        fittedAnchors.push(startAnchor);
      }
      startAnchor.handleOut = handleOut;
      fittedAnchors.push({ pointIdx: fit.endIdx, handleIn, handleOut: null });
    }
  }

  const ordered = reverse
    ? fittedAnchors
        .map((anchor) => ({
          pointIdx: anchor.pointIdx,
          handleIn: anchor.handleOut,
          handleOut: anchor.handleIn,
        }))
        .reverse()
    : fittedAnchors;
  return ordered.map((anchor) => ({
    point: toGeo(pts[anchor.pointIdx]!),
    handleIn: anchor.handleIn ? toGeo(anchor.handleIn) : null,
    handleOut: anchor.handleOut ? toGeo(anchor.handleOut) : null,
  }));
}

/**
 * 兜底：偏移折线发生折叠/倒角导致采样数变化（急弯内侧）时，
 * 用原始锚点法线近似偏移出 Bezier 控制点，保证仍可曲线编辑。
 */
function approximateBezierAnchors(
  anchors: BezierAnchor[],
  offset: number,
  reverse: boolean,
): BezierAnchorData[] {
  const count = anchors.length;
  const midLat = anchors.reduce((sum, anchor) => sum + anchor.point[1], 0) / count;
  const scaleX = Math.cos((midLat * Math.PI) / 180) * DEG_TO_M;
  const toVec = (p: LngLat): Vec => [p[0] * scaleX, p[1] * DEG_TO_M];
  const toGeo = (v: Vec): GeoPoint => ({ x: v[0] / scaleX, y: v[1] / DEG_TO_M });

  const points = anchors.map((anchor) => toVec(anchor.point));
  const handleIns = anchors.map((anchor) => (anchor.handleIn ? toVec(anchor.handleIn) : null));
  const handleOuts = anchors.map((anchor) => (anchor.handleOut ? toVec(anchor.handleOut) : null));

  const inNormals: (Vec | undefined)[] = Array.from({ length: count }, () => undefined);
  const outNormals: (Vec | undefined)[] = Array.from({ length: count }, () => undefined);
  const handleInScales: number[] = Array.from({ length: count }, () => 1);
  const handleOutScales: number[] = Array.from({ length: count }, () => 1);

  for (let i = 0; i < count - 1; i += 1) {
    const p0 = points[i]!;
    const p3 = points[i + 1]!;
    const p1 = handleOuts[i] ?? p0;
    const p2 = handleIns[i + 1] ?? p3;
    const outVec = subtract(p1, p0);
    const endVec = subtract(p3, p2);
    const chord = subtract(p3, p0);
    const outLen = magnitude(outVec);
    const endLen = magnitude(endVec);

    outNormals[i] = leftNormal(outLen > 1e-9 ? outVec : chord);
    inNormals[i + 1] = leftNormal(endLen > 1e-9 ? endVec : chord);

    if (outLen > 1e-9) {
      const curvature = (2 * cross(outVec, subtract(p2, p1))) / (3 * outLen ** 3);
      handleOutScales[i] = scaleHandle(offset, curvature);
    }
    if (endLen > 1e-9) {
      const curvature = (2 * cross(endVec, subtract(p2, p1))) / (3 * endLen ** 3);
      handleInScales[i + 1] = scaleHandle(offset, curvature);
    }
  }

  const offsetAnchors: OffsetBezierAnchor[] = points.map((point, index) =>
    offsetAnchorGeometry({
      point,
      inHandle: handleIns[index] ?? null,
      outHandle: handleOuts[index] ?? null,
      miter: miterAtAnchor(inNormals[index], outNormals[index]),
      offset,
      inScale: handleInScales[index]!,
      outScale: handleOutScales[index]!,
    }),
  );

  const finalAnchors = reverse
    ? offsetAnchors
        .map((anchor) => ({
          point: anchor.point,
          handleIn: anchor.handleOut,
          handleOut: anchor.handleIn,
        }))
        .reverse()
    : offsetAnchors;

  return finalAnchors.map((anchor) => ({
    point: toGeo(anchor.point),
    handleIn: anchor.handleIn ? toGeo(anchor.handleIn) : null,
    handleOut: anchor.handleOut ? toGeo(anchor.handleOut) : null,
  }));
}
