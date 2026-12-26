import { useMemo } from 'react';
import type { FC } from 'react';
import type {
  ApolloMapDocument,
  ApolloRouteResult,
  ApolloSceneDocument,
  ApolloSelection,
} from '@apollo-map-studio/core';
import { GridLayer } from './map/canvas/GridLayer';
import { MapLayer } from './map/canvas/MapLayer';
import { RouteLayer } from './map/canvas/RouteLayer';
import { ScenarioLayer } from './map/canvas/ScenarioLayer';
import { useCanvasViewport } from './map/canvas/useCanvasViewport';
import { clamp, niceStep } from './map/canvas/view';

const CANVAS_CHIP =
  'inline-flex h-7 items-center gap-[5px] rounded-[8px] border border-[rgba(190,204,222,0.9)] bg-[rgba(255,255,255,0.92)] px-[9px] text-[10px] [font-weight:750] text-[#46556c] shadow-[0_4px_12px_rgba(27,43,70,0.08)] backdrop-blur-[5px]';
const ZOOM_BTN_BASE =
  'h-[30px] cursor-pointer border-y-0 border-l-0 border-r border-[#dbe4ef] bg-transparent font-bold text-[#35455e] [font-family:inherit] hover:bg-[#eef4ff] hover:text-[#246bfd] last:border-r-0';
const ZOOM_BTN = `${ZOOM_BTN_BASE} w-[31px] text-[16px]`;
const ZOOM_BTN_TEXT = `${ZOOM_BTN_BASE} w-auto px-[9px] text-[10px]`;
const LEGEND_SWATCH_CENTER = 'h-[3px] w-[13px] rounded-full bg-[#2d6cdf]';
const LEGEND_SWATCH_BOUNDARY = 'h-[3px] w-[13px] rounded-full bg-[#19a2c4]';
const LEGEND_SWATCH_JUNCTION = 'h-2 w-[13px] rounded-[2px] bg-[rgba(124,58,237,0.25)]';
const LEGEND_SWATCH_CROSSWALK =
  'h-2 w-[13px] rounded-[2px] [background:repeating-linear-gradient(90deg,#f5b82e_0_2px,transparent_2px_4px)]';

export interface ApolloMapViewerProps {
  documentKey: string;
  mapDocument: ApolloMapDocument | null;
  sceneDocument?: ApolloSceneDocument | null;
  mode: 'map' | 'scene';
  selection: ApolloSelection | null;
  route?: ApolloRouteResult | null;
  readOnly: boolean;
  onSelect: (selection: ApolloSelection | null) => void;
}

export const ApolloMapViewer: FC<ApolloMapViewerProps> = ({
  documentKey,
  mapDocument,
  sceneDocument,
  mode,
  selection,
  route,
  readOnly,
  onSelect,
}) => {
  const {
    containerRef,
    svgRef,
    size,
    view,
    panning,
    fit,
    zoomAt,
    handleWheel,
    startPan,
    handlePointerMove,
    handlePointerUp,
  } = useCanvasViewport({ documentKey, mapDocument, onSelect });

  const scaleBar = useMemo(() => {
    const meters = niceStep(90 / Math.max(view.scale, 0.000001));
    return { meters, pixels: meters * view.scale };
  }, [view.scale]);

  const isEmpty = !mapDocument;

  return (
    <div
      className="relative min-h-[470px] flex-auto overflow-hidden [background:radial-gradient(circle_at_50%_35%,rgba(36,107,253,0.06),transparent_44%),#f8fafc] max-[980px]:min-h-[430px]"
      ref={containerRef}
    >
      <svg
        ref={svgRef}
        className={`block h-full w-full min-h-[470px] touch-none select-none ${
          panning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        data-testid="apollo-v3-map-canvas"
        onPointerDown={startPan}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        role="img"
        aria-label="Apollo 地图工作台画布"
      >
        <GridLayer view={view} size={size} />
        {mode === 'scene' && (
          <MapLayer
            mapDocument={mapDocument}
            selection={selection}
            view={view}
            onSelect={onSelect}
          />
        )}
        {mode === 'scene' ? (
          <ScenarioLayer
            sceneDocument={sceneDocument ?? null}
            selection={selection}
            view={view}
            onSelect={onSelect}
          />
        ) : (
          <MapLayer
            mapDocument={mapDocument}
            selection={selection}
            view={view}
            onSelect={onSelect}
          />
        )}
        <RouteLayer route={route} view={view} />
      </svg>

      {isEmpty && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8 text-center text-[#66758d]">
          <div className="max-w-[340px] rounded-[14px] border border-dashed border-[#c6d3e4] bg-[rgba(255,255,255,0.84)] px-[26px] py-[22px]">
            <div className="mb-1.5 text-[14px] font-extrabold text-[#172033]">
              尚未选择 Apollo 地图
            </div>
            <div>请从左侧只读地图库选择已内置的 Apollo 地图资产。</div>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute left-[10px] top-[10px] z-[2] flex items-center gap-[6px]">
        <span className={CANVAS_CHIP}>{mode === 'scene' ? '场景模式' : '地图模式'} · ENU 米</span>
        {readOnly && <span className={CANVAS_CHIP}>只读</span>}
      </div>

      <div className="pointer-events-none absolute right-[10px] top-[10px] z-[2] flex items-center gap-[6px]">
        <div className="pointer-events-auto inline-flex overflow-hidden rounded-[9px] border border-[rgba(190,204,222,0.9)] bg-[rgba(255,255,255,0.94)] shadow-[0_4px_12px_rgba(27,43,70,0.08)]">
          <button
            type="button"
            className={ZOOM_BTN}
            aria-label="缩小地图"
            onClick={() => zoomAt(0.82, size.width / 2, size.height / 2)}
          >
            −
          </button>
          <button
            type="button"
            className={ZOOM_BTN}
            aria-label="放大地图"
            onClick={() => zoomAt(1.22, size.width / 2, size.height / 2)}
          >
            +
          </button>
          <button
            type="button"
            className={ZOOM_BTN_TEXT}
            data-testid="apollo-v3-fit-bounds"
            onClick={fit}
          >
            适配
          </button>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-[10px] left-[10px] z-[2] flex items-center gap-[6px]">
        <div className="flex flex-wrap gap-2 rounded-[8px] border border-[rgba(190,204,222,0.9)] bg-[rgba(255,255,255,0.92)] px-2 py-[5px] text-[9px] font-bold text-[#536078] shadow-[0_4px_12px_rgba(27,43,70,0.08)]">
          <span className="inline-flex items-center gap-1">
            <i className={LEGEND_SWATCH_CENTER} /> 中心线
          </span>
          <span className="inline-flex items-center gap-1">
            <i className={LEGEND_SWATCH_BOUNDARY} /> 车道边界
          </span>
          <span className="inline-flex items-center gap-1">
            <i className={LEGEND_SWATCH_JUNCTION} /> 路口
          </span>
          <span className="inline-flex items-center gap-1">
            <i className={LEGEND_SWATCH_CROSSWALK} /> 斑马线
          </span>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-[10px] right-[10px] z-[2] flex items-center gap-[6px]">
        <span className={CANVAS_CHIP} data-testid="apollo-v3-scale-bar">
          <span
            style={{
              display: 'inline-block',
              width: clamp(scaleBar.pixels, 26, 120),
              height: 3,
              borderLeft: '1px solid #536078',
              borderRight: '1px solid #536078',
              borderBottom: '1px solid #536078',
            }}
          />
          {scaleBar.meters >= 1000 ? `${scaleBar.meters / 1000} km` : `${scaleBar.meters} m`}
        </span>
      </div>
    </div>
  );
};

export const ApolloCanvas = ApolloMapViewer;
