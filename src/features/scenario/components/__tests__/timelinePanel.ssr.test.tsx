import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeBlankScenario } from '@/io/scenario/factory';
import type { ScenarioDoc } from '@/types/scenario';
import { usePlaybackStore } from '@/stores/playbackStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useUIStore } from '@/stores/uiStore';
import { TimelinePanel } from '../TimelinePanel';
import { pointerTimeOnTimeline } from '../timelineTracks';

const jsxCapture = vi.hoisted(() => ({
  elements: [] as Array<{ type: unknown; props: Record<string, unknown> }>,
}));

function recordCapturedElement(type: unknown, props: unknown): void {
  if (typeof type !== 'string' || typeof props !== 'object' || props === null) return;
  jsxCapture.elements.push({ type, props: props as Record<string, unknown> });
}

vi.mock('react/jsx-runtime', async () => {
  const actual = await vi.importActual<typeof JsxRuntime>('react/jsx-runtime');
  const jsx: typeof actual.jsx = (type, props, key) => {
    recordCapturedElement(type, props);
    return actual.jsx(type, props, key);
  };
  const jsxs: typeof actual.jsxs = (type, props, key) => {
    recordCapturedElement(type, props);
    return actual.jsxs(type, props, key);
  };
  return { ...actual, jsx, jsxs };
});

vi.mock('react/jsx-dev-runtime', async () => {
  const actual = await vi.importActual<typeof JsxDevRuntime>('react/jsx-dev-runtime');
  const jsxDEV: typeof actual.jsxDEV = (...args) => {
    const [type, props] = args;
    recordCapturedElement(type, props);
    return actual.jsxDEV(...args);
  };
  return { ...actual, jsxDEV };
});

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function render() {
  jsxCapture.elements = [];
  return renderToStaticMarkup(<TimelinePanel />);
}

function capturedScrubber(): { props: Record<string, unknown> } {
  const element = jsxCapture.elements.find(
    (candidate) =>
      candidate.type === 'div' && candidate.props['data-testid'] === 'timeline-scrubber',
  );
  if (!element) throw new Error('expected timeline scrubber');
  return element;
}

function scenarioDoc(): ScenarioDoc {
  const doc = makeBlankScenario('openscenario', { simulatorTime: 10 });
  doc.ego = { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] };
  doc.obstacles = [
    {
      uid: 'ob1',
      name: 'npc1',
      apolloId: 1,
      kind: 'vehicle',
      dimensions: { length: 4, width: 2, height: 1.5 },
      position: { x: 0, y: 0, h: 0 },
      initialSpeed: 10,
      moving: true,
      trajectory: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      triggerType: 'NA',
      events: [],
      ref: null,
    },
  ];
  return doc;
}

function keyframeButtons(): Array<{ props: Record<string, unknown> }> {
  return jsxCapture.elements.filter(
    (candidate) =>
      candidate.type === 'button' &&
      typeof candidate.props.style === 'object' &&
      String((candidate.props.style as { transform?: string } | null)?.transform ?? '').includes(
        'rotate',
      ),
  );
}

beforeEach(() => {
  mockClientStoreSnapshot();
  usePlaybackStore.setState({ currentTime: 12, duration: 60, isPlaying: false, speed: 1 });
});

afterEach(() => {
  vi.restoreAllMocks();
  usePlaybackStore.setState({ currentTime: 0, duration: 30, isPlaying: false, speed: 1 });
  useScenarioStore.setState({
    current: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
  });
  useUIStore.setState({ focusScenarioRequest: null });
});

describe('TimelinePanel scrubbing', () => {
  it('renders a draggable playhead slider reflecting current time and duration', () => {
    const html = render();

    expect(html).toContain('@container');
    expect(html).toContain('@min-[420px]:w-40');
    expect(html).toContain('@max-[420px]:w-auto');
    expect(html).toContain('data-testid="timeline-track-area"');
    expect(html).toContain('data-testid="timeline-scrubber"');
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="60"');
    expect(html).toContain('aria-valuenow="12"');
    expect(html).toContain('cursor-ew-resize');
  });

  it('maps pointer coordinates to clamped timeline seconds', () => {
    expect(pointerTimeOnTimeline(150, 100, 0, 10, 60)).toBe(5);
    expect(pointerTimeOnTimeline(90, 100, 0, 10, 60)).toBe(0);
    expect(pointerTimeOnTimeline(2000, 100, 0, 10, 60)).toBe(60);
    expect(pointerTimeOnTimeline(50, 100, 200, 10, 60)).toBe(15);
  });

  it('supports keyboard stepping, fine steps, and home/end on the playhead', () => {
    render();
    const scrubber = capturedScrubber();
    const onKeyDown = scrubber.props.onKeyDown;
    if (typeof onKeyDown !== 'function') throw new Error('expected onKeyDown');
    const key = (k: string, shiftKey = false) => {
      onKeyDown({ key: k, shiftKey, preventDefault: vi.fn() });
      return usePlaybackStore.getState().currentTime;
    };

    expect(key('ArrowRight')).toBe(13);
    expect(key('ArrowLeft', true)).toBeCloseTo(12.9, 5);
    expect(key('PageUp')).toBeCloseTo(17.9, 5);
    expect(key('End')).toBe(60);
    expect(key('Home')).toBe(0);
  });

  it('pauses playback when scrubbing with the keyboard', () => {
    usePlaybackStore.setState({ isPlaying: true });
    render();
    const onKeyDown = capturedScrubber().props.onKeyDown;
    if (typeof onKeyDown !== 'function') throw new Error('expected onKeyDown');

    onKeyDown({ key: 'ArrowRight', shiftKey: false, preventDefault: vi.fn() });

    expect(usePlaybackStore.getState().isPlaying).toBe(false);
  });
});

describe('TimelinePanel jumping to scenario entities', () => {
  beforeEach(() => {
    useScenarioStore.setState({
      current: { key: 'scenario-1', filename: 'test.xosc', doc: scenarioDoc() },
    });
  });

  it('keyframe click seeks to its time, selects the entity and focuses the map', () => {
    render();
    const buttons = keyframeButtons();
    // ego(start/end) + obstacle(move/end) → obstacle end keyframe at ~10s.
    expect(buttons.length).toBe(4);
    const keyframe = buttons[3]!;
    const stopPropagation = vi.fn();
    (keyframe.props.onPointerDown as (e: unknown) => void)({ stopPropagation });

    expect(stopPropagation).toHaveBeenCalled();
    usePlaybackStore.setState({ isPlaying: true });
    (keyframe.props.onClick as () => void)();

    expect(usePlaybackStore.getState().isPlaying).toBe(false);
    expect(usePlaybackStore.getState().currentTime).toBeCloseTo(10, 5);
    expect(useScenarioStore.getState().selectedObstacleUid).toBe('ob1');
    expect(useScenarioStore.getState().selectedKind).toBe('obstacle');
    expect(useUIStore.getState().focusScenarioRequest).toMatchObject({
      target: { kind: 'obstacle', uid: 'ob1' },
    });
  });

  it('track header click selects and focuses without changing the playhead', () => {
    render();
    const header = jsxCapture.elements.find(
      (candidate) => candidate.type === 'button' && candidate.props.title === 'npc1 · vehicle',
    );
    if (!header) throw new Error('expected obstacle track header');
    (header.props.onClick as () => void)();

    expect(usePlaybackStore.getState().currentTime).toBe(12);
    expect(useScenarioStore.getState().selectedObstacleUid).toBe('ob1');
    expect(useUIStore.getState().focusScenarioRequest).toMatchObject({
      target: { kind: 'obstacle', uid: 'ob1' },
    });
  });

  it('track row click jumps to the entity, but a drag scrub does not refocus', () => {
    render();
    const area = jsxCapture.elements.find(
      (candidate) => candidate.props['data-testid'] === 'timeline-track-area',
    );
    if (!area) throw new Error('expected track area');
    const row = { getAttribute: () => '1' };
    const rowTarget = {
      closest: (sel: string) => (sel === '[data-timeline-track-index]' ? row : null),
    };
    const makeCurrentTarget = () => ({
      setPointerCapture: vi.fn(),
      hasPointerCapture: () => false,
      releasePointerCapture: vi.fn(),
    });
    const pointerDown = area.props.onPointerDown as (e: unknown) => void;
    const pointerMove = area.props.onPointerMove as (e: unknown) => void;
    const pointerUp = area.props.onPointerUp as (e: unknown) => void;

    pointerDown({
      pointerType: 'mouse',
      button: 0,
      pointerId: 1,
      clientX: 20,
      clientY: 0,
      target: rowTarget,
      currentTarget: makeCurrentTarget(),
    });
    pointerUp({ type: 'pointerup', pointerId: 1, currentTarget: makeCurrentTarget() });

    expect(useScenarioStore.getState().selectedObstacleUid).toBe('ob1');
    expect(useUIStore.getState().focusScenarioRequest).not.toBeNull();

    useScenarioStore.getState().clearSelection();
    useUIStore.setState({ focusScenarioRequest: null });

    pointerDown({
      pointerType: 'mouse',
      button: 0,
      pointerId: 2,
      clientX: 20,
      clientY: 0,
      target: rowTarget,
      currentTarget: makeCurrentTarget(),
    });
    pointerMove({ pointerId: 2, clientX: 40, clientY: 0 });
    pointerUp({ type: 'pointerup', pointerId: 2, currentTarget: makeCurrentTarget() });

    expect(useScenarioStore.getState().selectedKind).toBeNull();
    expect(useUIStore.getState().focusScenarioRequest).toBeNull();
  });
});
