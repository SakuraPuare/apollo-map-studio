import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlaybackStore } from '@/store/playbackStore';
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

beforeEach(() => {
  mockClientStoreSnapshot();
  usePlaybackStore.setState({ currentTime: 12, duration: 60, isPlaying: false, speed: 1 });
});

afterEach(() => {
  vi.restoreAllMocks();
  usePlaybackStore.setState({ currentTime: 0, duration: 30, isPlaying: false, speed: 1 });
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
