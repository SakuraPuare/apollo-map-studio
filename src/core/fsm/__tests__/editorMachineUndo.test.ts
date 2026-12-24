import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';
import { editorMachine } from '../editorMachine';
import type { DrawTool } from '../editorMachine';

function startDrawing(tool: DrawTool) {
  const actor = createActor(editorMachine).start();
  actor.send({
    type: 'SELECT_TOOL',
    tool,
    ...(tool === 'drawPolyline' ? { element: 'lane' } : {}),
  });
  return actor;
}

describe.each(['drawPolyline', 'drawCatmullRom', 'drawPolygon'] as const)(
  'REMOVE_LAST_POINT — %s',
  (tool) => {
    it('removes points one by one and stays in the drawing state at zero points', () => {
      const actor = startDrawing(tool);
      for (const point of [
        [0, 0],
        [1, 0],
        [2, 0],
      ] as [number, number][]) {
        actor.send({ type: 'MOUSE_DOWN', point });
      }
      expect(actor.getSnapshot().context.drawPoints).toEqual([
        [0, 0],
        [1, 0],
        [2, 0],
      ]);

      actor.send({ type: 'REMOVE_LAST_POINT' });
      expect(actor.getSnapshot().value).toBe(tool);
      expect(actor.getSnapshot().context.drawPoints).toEqual([
        [0, 0],
        [1, 0],
      ]);

      actor.send({ type: 'REMOVE_LAST_POINT' });
      actor.send({ type: 'REMOVE_LAST_POINT' });
      expect(actor.getSnapshot().value).toBe(tool);
      expect(actor.getSnapshot().context.drawPoints).toEqual([]);

      actor.send({ type: 'REMOVE_LAST_POINT' });
      expect(actor.getSnapshot().value).toBe(tool);
      expect(actor.getSnapshot().context.drawPoints).toEqual([]);
    });
  },
);

describe.each(['drawArc', 'drawRotatedRect'] as const)('REMOVE_LAST_POINT — %s', (tool) => {
  it('removes laid points and keeps the three-click draw state at zero points', () => {
    const actor = startDrawing(tool);
    actor.send({ type: 'MOUSE_DOWN', point: [0, 0] });
    actor.send({ type: 'MOUSE_DOWN', point: [1, 0] });
    expect(actor.getSnapshot().context.drawPoints).toEqual([
      [0, 0],
      [1, 0],
    ]);

    actor.send({ type: 'REMOVE_LAST_POINT' });
    expect(actor.getSnapshot().value).toBe(tool);
    expect(actor.getSnapshot().context.drawPoints).toEqual([[0, 0]]);

    actor.send({ type: 'REMOVE_LAST_POINT' });
    expect(actor.getSnapshot().value).toBe(tool);
    expect(actor.getSnapshot().context.drawPoints).toEqual([]);
  });
});

describe('REMOVE_LAST_POINT — drawBezier', () => {
  it('removes anchors one by one and stays in drawBezier at zero anchors', () => {
    const actor = startDrawing('drawBezier');
    actor.send({ type: 'MOUSE_DOWN', point: [0, 0] });
    actor.send({ type: 'MOUSE_UP', point: [0, 0] });
    actor.send({ type: 'MOUSE_DOWN', point: [1, 0] });
    actor.send({ type: 'MOUSE_UP', point: [1, 0] });
    expect(actor.getSnapshot().context.bezierAnchors).toHaveLength(2);

    actor.send({ type: 'REMOVE_LAST_POINT' });
    expect(actor.getSnapshot().value).toBe('drawBezier');
    expect(actor.getSnapshot().context.bezierAnchors).toHaveLength(1);
    expect(actor.getSnapshot().context.isDraggingHandle).toBe(false);

    actor.send({ type: 'REMOVE_LAST_POINT' });
    expect(actor.getSnapshot().value).toBe('drawBezier');
    expect(actor.getSnapshot().context.bezierAnchors).toEqual([]);
  });
});
