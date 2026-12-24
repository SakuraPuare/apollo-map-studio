import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { estimateEtaSeconds, useTaskProgressStore } from '../taskProgressStore';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(10_000);
  useTaskProgressStore.setState({ activeTask: null });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('task progress stage/counts/ETA', () => {
  it('estimates ETA from elapsed time and completion ratio', () => {
    expect(estimateEtaSeconds(1000, 3000, 0.5)).toBe(2);
    expect(estimateEtaSeconds(1000, 1100, 0.5)).toBe(1);
    expect(estimateEtaSeconds(1000, 3000, 0)).toBeUndefined();
    expect(estimateEtaSeconds(1000, 1000, 0.5)).toBeUndefined();
    expect(estimateEtaSeconds(1000, 3000, 1)).toBe(0);
  });

  it('stores stage, processed/total and ETA on progress updates', () => {
    useTaskProgressStore.getState().beginTask({
      id: 'import',
      label: 'Importing',
      progress: 0.2,
      stage: 'bridge',
      processed: 20,
      total: 100,
      unit: 'entities',
      blocksEditing: true,
    });
    vi.setSystemTime(12_000);
    useTaskProgressStore.getState().updateTask('import', {
      progress: 0.4,
      stage: 'bridge',
      processed: 40,
      total: 100,
      unit: 'entities',
    });
    const task = useTaskProgressStore.getState().activeTask!;
    expect(task.stage).toBe('bridge');
    expect(task.processed).toBe(40);
    expect(task.total).toBe(100);
    expect(task.unit).toBe('entities');
    expect(task.etaSeconds).toBe(3);
    expect(task.blocksEditing).toBe(true);
  });

  it('clears optional counts when an update explicitly nulls them', () => {
    useTaskProgressStore.getState().beginTask({
      id: 'x',
      label: 'X',
      progress: 0.5,
      processed: 1,
      total: 2,
      unit: 'bytes',
      stage: 'decode',
    });
    useTaskProgressStore.getState().updateTask('x', {
      processed: null,
      total: null,
      unit: null,
      stage: null,
    });
    const task = useTaskProgressStore.getState().activeTask!;
    expect(task.processed).toBeUndefined();
    expect(task.total).toBeUndefined();
    expect(task.unit).toBeUndefined();
    expect(task.stage).toBeUndefined();
  });
});
