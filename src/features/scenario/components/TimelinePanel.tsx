import { useRef, useState, useLayoutEffect, useMemo, memo } from 'react';
import { FaPlay, FaPause, FaStop, FaBackwardStep, FaForwardStep } from 'react-icons/fa6';
import { clsx } from 'clsx';
import { useTranslation } from '@/i18n';
import { usePlaybackStore } from '@/stores/playbackStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useMapStore } from '@/stores/mapStore';
import { useUIStore } from '@/stores/uiStore';
import { useSafeProjection } from '@/features/scenario/hooks/useSafeProjection';
import { buildLaneNetwork } from '@/io/scenario/simulation/laneNetwork';
import type { SimulationContext } from '@/io/scenario/simulation/types';
import type { ScenarioTarget } from '@/types/scenario';
import { buildTimelineTracks, pointerTimeOnTimeline, type TimelineTrack } from './timelineTracks';

// The track-header column narrows on compact panels (96px) and keeps the
// classic 160px width from 420px up. Time math measures the track area itself,
// so playhead/seek coordinates stay correct at any header width.
const TRACK_HEADER_WIDTH_CLASS = 'w-24 @min-[420px]:w-40';
// Right-side padding inside the track area so the last ruler label (e.g. "600s")
// and the end keyframe/playhead dot don't overflow and trigger a horizontal scrollbar.
const TRACK_RIGHT_PADDING = 32;
const PLAYBACK_SPEEDS = [0.25, 0.5, 1, 2, 4];
const SCRUB_STEP_SECONDS = 1;
const SCRUB_PAGE_SECONDS = 5;
// Pointer travel (px) below which a press+release on a track row counts as a click.
const TRACK_CLICK_SLOP_PX = 4;

/**
 * 选中时间轴轨道对应的场景实体，并请求地图相机按当前播放时刻聚焦到它
 * （关键帧点击会先把播放头跳到该时刻，因此定位到的是元素当时的位置）。
 */
function activateScenarioTarget(target: ScenarioTarget): void {
  const scenario = useScenarioStore.getState();
  if (target.kind === 'ego') scenario.selectEgo();
  else if (target.kind === 'obstacle') scenario.selectObstacle(target.uid);
  else scenario.selectTrafficLight(target.uid);
  useUIStore.getState().requestFocusScenario(target);
}

// ─── Playhead ──────────────────────────────────────────────

/** 只订阅 currentTime 的叶子组件：每帧仅重渲染这条竖线。 */
const Playhead = function Playhead({ zoom }: { zoom: number }) {
  const time = usePlaybackStore((s) => s.currentTime);
  const left = time * zoom;

  return (
    <div
      className="absolute top-0 bottom-0 w-px bg-primary z-20 pointer-events-none"
      style={{ left: `${left}px` }}
    >
      <div className="absolute -top-1 -translate-x-1/2 size-3 bg-primary rounded-full" />
    </div>
  );
};

// ─── Time Ruler ────────────────────────────────────────────

/**
 * Choose a tick step (seconds) so the ruler stays readable at the current
 * effective zoom. Aims for ~60px between major ticks.
 */
function pickRulerStep(duration: number, zoom: number): number {
  const targetPx = 60;
  const rawStep = targetPx / Math.max(zoom, 1);
  const candidates = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60];
  for (const c of candidates) {
    if (c >= rawStep) return c;
  }
  return Math.max(1, Math.ceil(duration / 10));
}

function buildRulerMarks(duration: number, zoom: number): number[] {
  const marks: number[] = [];
  const step = pickRulerStep(duration, zoom);

  for (let t = 0; t <= duration + 1e-9; t += step) {
    marks.push(Number(t.toFixed(3)));
  }
  return marks;
}

const TimeRuler = memo(function TimeRuler({ duration, zoom }: { duration: number; zoom: number }) {
  const marks = useMemo(() => buildRulerMarks(duration, zoom), [duration, zoom]);

  return (
    <div className="relative h-6 bg-surface/50 border-b border-border-subtle">
      {marks.map((t) => (
        <div
          key={t}
          className="absolute top-0 h-full flex flex-col items-center"
          style={{ left: `${t * zoom}px` }}
        >
          <div className="w-px h-2 bg-border-strong" />
          <span className="text-[9px] font-mono text-fg-disabled mt-0.5">
            {t.toFixed(t % 1 === 0 ? 0 : 1)}s
          </span>
        </div>
      ))}
      <ScrubKeyboardTarget duration={duration} />
    </div>
  );
});

/**
 * Keyboard/a11y surface over the ruler. Pointer drags bubble up to the track
 * area handlers; only this leaf subscribes to currentTime so playback does not
 * re-render the tracks.
 */
function ScrubKeyboardTarget({ duration }: { duration: number }) {
  const { t } = useTranslation();
  const currentTime = usePlaybackStore((s) => s.currentTime);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const state = usePlaybackStore.getState();
    const step = event.shiftKey ? 0.1 : SCRUB_STEP_SECONDS;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = state.currentTime - step;
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        next = state.currentTime + step;
        break;
      case 'PageDown':
        next = state.currentTime - SCRUB_PAGE_SECONDS;
        break;
      case 'PageUp':
        next = state.currentTime + SCRUB_PAGE_SECONDS;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = state.duration;
        break;
      default:
        return;
    }
    event.preventDefault();
    state.pause();
    state.setCurrentTime(next);
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      data-testid="timeline-scrubber"
      aria-label={t('panels.timeline.scrub.aria')}
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={Number(currentTime.toFixed(2))}
      aria-valuetext={formatTime(currentTime)}
      onKeyDown={handleKeyDown}
      className="absolute inset-0 z-30 cursor-ew-resize touch-none focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary/60"
    />
  );
}

function useTrackAreaWidth() {
  const trackAreaRef = useRef<HTMLDivElement>(null);
  const [trackAreaWidth, setTrackAreaWidth] = useState<number>(600);
  // Height of the track area's horizontal scrollbar; the header column mirrors
  // it as bottom slack so both columns hit the same max scrollTop.
  const [horizontalScrollbarHeight, setHorizontalScrollbarHeight] = useState<number>(0);

  useLayoutEffect(() => {
    const el = trackAreaRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setTrackAreaWidth(w);
      setHorizontalScrollbarHeight(Math.max(0, el.offsetHeight - el.clientHeight));
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { trackAreaRef, trackAreaWidth, horizontalScrollbarHeight };
}

function effectiveTimelineZoom(trackAreaWidth: number, duration: number): number {
  return Math.max(
    1,
    Math.max(trackAreaWidth - TRACK_RIGHT_PADDING, 60) / Math.max(duration, 0.001),
  );
}

function formatTime(t: number) {
  const mins = Math.floor(t / 60);
  const secs = Math.floor(t % 60);
  const ms = Math.floor((t % 1) * 100);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

/** 只订阅 currentTime 的叶子组件：每帧仅重渲染时间文本。 */
function PlaybackTimeLabel() {
  const currentTime = usePlaybackStore((s) => s.currentTime);
  return (
    <span className="shrink-0 font-mono text-xs text-primary w-24 @max-[420px]:w-auto">
      {formatTime(currentTime)}
    </span>
  );
}

interface TransportControlsProps {
  duration: number;
}

function skipPlaybackBy(delta: number): void {
  const state = usePlaybackStore.getState();
  state.setCurrentTime(Math.min(Math.max(state.currentTime + delta, 0), state.duration));
}

function TransportControls({ duration }: TransportControlsProps) {
  const { t } = useTranslation();
  // 只订阅非逐帧状态；currentTime 留给叶子组件 / 事件处理按需读取。
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const speed = usePlaybackStore((s) => s.speed);
  const { toggle, stop, setSpeed } = usePlaybackStore.getState();

  return (
    <div className="min-h-9 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1 border-b border-border-subtle shrink-0">
      <IconButton
        ariaLabel={t('panels.timeline.transport.stepBack')}
        onClick={() => skipPlaybackBy(-1)}
      >
        <FaBackwardStep className="size-4" />
      </IconButton>
      <IconButton
        ariaLabel={
          isPlaying ? t('panels.timeline.transport.pause') : t('panels.timeline.transport.play')
        }
        onClick={toggle}
        prominent
      >
        {isPlaying ? <FaPause className="size-4" /> : <FaPlay className="size-4" />}
      </IconButton>
      <IconButton ariaLabel={t('panels.timeline.transport.stop')} onClick={stop}>
        <FaStop className="size-4" />
      </IconButton>
      <IconButton
        ariaLabel={t('panels.timeline.transport.stepForward')}
        onClick={() => skipPlaybackBy(1)}
      >
        <FaForwardStep className="size-4" />
      </IconButton>

      <div className="w-px h-4 shrink-0 bg-surface-active mx-1" />
      <PlaybackTimeLabel />
      <span className="shrink-0 text-fg-disabled text-xs">/</span>
      <span className="shrink-0 font-mono text-xs text-fg-muted w-24 @max-[420px]:w-auto">
        {formatTime(duration)}
      </span>

      <select
        value={speed}
        onChange={(e) => setSpeed(Number(e.target.value))}
        className="ml-auto shrink-0 bg-surface-hover text-xs text-fg rounded px-1.5 py-0.5 border border-border focus:outline-none"
        title={t('panels.timeline.transport.speed')}
      >
        {PLAYBACK_SPEEDS.map((s) => (
          <option key={s} value={s}>
            {s}×
          </option>
        ))}
      </select>
    </div>
  );
}

function IconButton({
  children,
  ariaLabel,
  onClick,
  prominent,
}: {
  children: React.ReactNode;
  ariaLabel: string;
  onClick: () => void;
  prominent?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={onClick}
      className={clsx(
        prominent ? 'p-1.5' : 'p-1',
        'shrink-0 hover:bg-surface-active rounded text-fg-secondary hover:text-fg',
      )}
    >
      {children}
    </button>
  );
}

const TrackHeaders = memo(function TrackHeaders({
  tracks,
  scrollRef,
  bottomSlack,
  onWheel,
}: {
  tracks: TimelineTrack[];
  scrollRef: React.RefObject<HTMLDivElement | null>;
  bottomSlack: number;
  onWheel: (event: React.WheelEvent<HTMLDivElement>) => void;
}) {
  useTranslation();
  return (
    <div
      ref={scrollRef}
      onWheel={onWheel}
      className={clsx(
        'shrink-0 flex flex-col overflow-hidden border-r border-border-subtle bg-surface/30',
        TRACK_HEADER_WIDTH_CLASS,
      )}
    >
      <div className="h-6 shrink-0 border-b border-border-subtle" />
      {tracks.map((track) => (
        <TrackHeader key={track.id} track={track} />
      ))}
      {bottomSlack > 0 && <div aria-hidden className="shrink-0" style={{ height: bottomSlack }} />}
    </div>
  );
});

const TrackHeader = memo(function TrackHeader({ track }: { track: TimelineTrack }) {
  useTranslation();
  return (
    <button
      type="button"
      title={track.name}
      onClick={() => activateScenarioTarget(track.target)}
      className="flex min-w-0 w-full shrink-0 items-center gap-1.5 px-2 h-8 border-b border-border-subtle text-left hover:bg-surface-hover focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary/60"
    >
      <div className="size-2 rounded-full shrink-0" style={{ backgroundColor: track.color }} />
      <span className="min-w-0 flex-1 text-[11px] text-fg-secondary truncate">{track.name}</span>
    </button>
  );
});

const TimelineTracks = memo(function TimelineTracks({
  tracks,
  duration,
  zoom,
  trackAreaRef,
  onScroll,
}: {
  tracks: TimelineTrack[];
  duration: number;
  zoom: number;
  trackAreaRef: React.RefObject<HTMLDivElement | null>;
  onScroll: (event: React.UIEvent<HTMLDivElement>) => void;
}) {
  useTranslation();
  const draggingRef = useRef(false);
  const pendingClickRef = useRef<{
    target: ScenarioTarget;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const seekFromClientX = (clientX: number) => {
    const el = trackAreaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const duration = usePlaybackStore.getState().duration;
    const time = pointerTimeOnTimeline(clientX, rect.left, el.scrollLeft, zoom, duration);
    const store = usePlaybackStore.getState();
    store.pause();
    store.setCurrentTime(time);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    seekFromClientX(event.clientX);

    const row = (event.target as Element | null)?.closest?.('[data-timeline-track-index]');
    const index = row ? Number(row.getAttribute('data-timeline-track-index')) : NaN;
    const track =
      Number.isInteger(index) && index >= 0 && index < tracks.length ? tracks[index] : undefined;
    pendingClickRef.current = track
      ? {
          target: track.target,
          startX: event.clientX,
          startY: event.clientY,
          moved: false,
        }
      : null;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const pending = pendingClickRef.current;
    if (
      pending &&
      !pending.moved &&
      Math.hypot(event.clientX - pending.startX, event.clientY - pending.startY) >
        TRACK_CLICK_SLOP_PX
    ) {
      pending.moved = true;
    }
    seekFromClientX(event.clientX);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const pending = pendingClickRef.current;
    pendingClickRef.current = null;
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (event.type === 'pointerup' && pending && !pending.moved) {
      activateScenarioTarget(pending.target);
    }
  };

  return (
    <div
      ref={trackAreaRef}
      data-testid="timeline-track-area"
      className="flex-1 min-w-0 relative overflow-auto cursor-ew-resize touch-none select-none ams-scrollbar [scrollbar-gutter:stable]"
      onScroll={onScroll}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div
        className="relative h-full pb-2.5"
        style={{ width: `${Math.max(duration * zoom + TRACK_RIGHT_PADDING, 60)}px` }}
      >
        <TimeRuler duration={duration} zoom={zoom} />
        <div className="relative">
          {tracks.map((track, index) => (
            <KeyframeTrack key={track.id} track={track} trackIndex={index} zoom={zoom} />
          ))}
        </div>
        <div className="absolute top-0 bottom-0 left-0 right-0 pointer-events-none">
          <Playhead zoom={zoom} />
        </div>
      </div>
    </div>
  );
});

const KeyframeTrack = memo(function KeyframeTrack({
  track,
  trackIndex,
  zoom,
}: {
  track: TimelineTrack;
  trackIndex: number;
  zoom: number;
}) {
  const { t } = useTranslation();
  return (
    <div
      data-timeline-track-index={trackIndex}
      className="relative h-8 border-b border-border-subtle"
    >
      {track.startTime !== undefined &&
        track.endTime !== undefined &&
        track.endTime > track.startTime && (
          <div
            data-testid="timeline-track-span"
            className="absolute top-1/2 h-1.5 rounded-sm opacity-25 pointer-events-none"
            style={{
              left: `${track.startTime * zoom}px`,
              width: `${(track.endTime - track.startTime) * zoom}px`,
              backgroundColor: track.color,
              transform: 'translateY(-50%)',
            }}
          />
        )}
      {track.keyframes.map((kf, i) => {
        const tooltip = t('panels.timeline.keyframe.tooltip', {
          label: kf.label,
          time: kf.time.toFixed(2),
        });
        return (
          <button
            key={i}
            type="button"
            aria-label={tooltip}
            title={tooltip}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              const store = usePlaybackStore.getState();
              store.pause();
              store.setCurrentTime(kf.time);
              activateScenarioTarget(track.target);
            }}
            className="absolute top-1/2 size-3 rounded-sm border-0 p-0 cursor-pointer hover:scale-125 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            style={{
              left: `${kf.time * zoom}px`,
              backgroundColor: track.color,
              transform: 'translate(-50%, -50%) rotate(45deg)',
            }}
          />
        );
      })}
    </div>
  );
});

// ─── Main Component ────────────────────────────────────────

export function TimelinePanel() {
  const { locale } = useTranslation();
  // 根组件不订阅 currentTime：播放时只有 Playhead / PlaybackTimeLabel 重渲染。
  const duration = usePlaybackStore((s) => s.duration);

  const doc = useScenarioStore((s) => s.current?.doc ?? null);
  const projString = useScenarioStore((s) => s.projString);
  const proj = useSafeProjection(projString);
  const entities = useMapStore((s) => s.entities);
  const lanes = useMemo(() => buildLaneNetwork(entities, proj), [entities, proj]);
  const simContext = useMemo<SimulationContext | undefined>(
    () => (lanes.lanes.size > 0 ? { lanes } : undefined),
    [lanes],
  );
  const tracks = useMemo(
    () => (doc ? buildTimelineTracks(doc, duration, simContext) : []),
    // buildTimelineTracks reads localized labels; locale is the re-translation signal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc, duration, locale, simContext],
  );

  const { trackAreaRef, trackAreaWidth, horizontalScrollbarHeight } = useTrackAreaWidth();
  const effectiveZoom = effectiveTimelineZoom(trackAreaWidth, duration);
  const headerScrollRef = useRef<HTMLDivElement>(null);

  // Header column has no scrollbar of its own; follow the track area's
  // vertical scroll so both sides stay row-aligned.
  const syncHeaderScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const header = headerScrollRef.current;
    if (header) header.scrollTop = event.currentTarget.scrollTop;
  };

  const scrollTracksFromHeaders = (event: React.WheelEvent<HTMLDivElement>) => {
    const el = trackAreaRef.current;
    if (el) el.scrollTop += event.deltaY;
  };

  return (
    <div className="h-full min-w-0 flex flex-col bg-bg @container">
      <TransportControls duration={duration} />
      <div className="flex-1 min-w-0 flex overflow-hidden">
        <TrackHeaders
          tracks={tracks}
          scrollRef={headerScrollRef}
          bottomSlack={horizontalScrollbarHeight}
          onWheel={scrollTracksFromHeaders}
        />
        <TimelineTracks
          tracks={tracks}
          duration={duration}
          zoom={effectiveZoom}
          trackAreaRef={trackAreaRef}
          onScroll={syncHeaderScroll}
        />
      </div>
    </div>
  );
}
