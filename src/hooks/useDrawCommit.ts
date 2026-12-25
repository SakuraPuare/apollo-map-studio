import { useEffect } from 'react';
import type { ActorRefFrom } from 'xstate';
import type { editorMachine, DrawTool } from '@/core/fsm/editorMachine';
import { isDrawingState } from '@/core/fsm/editorMachine';
import type { BezierAnchor, LngLat } from '@/core/geometry/interpolate';
import { useMapStore } from '@/store/mapStore';
import { isEntityTypeInteractive, useUIStore } from '@/store/uiStore';
import type { MapElementType } from '@/core/elements';
import { useSettingsStore } from '@/store/settingsStore';
import {
  createDrawnEntities,
  getDrawRejectionReason,
  hasDrawableGeometry,
  type DrawRejectionReason,
} from '@/core/mapEditingApi';
import { t, type TranslationKey } from '@/i18n';

export function hasGeometryForState(
  state: string,
  points: LngLat[],
  anchors: BezierAnchor[],
): boolean {
  return hasDrawableGeometry(state, points, anchors);
}

const DRAW_REJECTION_MESSAGE_KEYS: Record<DrawRejectionReason, TranslationKey> = {
  tooFewAnchors: 'layout.draw.rejected.tooFewAnchors',
  anchorsTooClose: 'layout.draw.rejected.anchorsTooClose',
  tooFewPoints: 'layout.draw.rejected.tooFewPoints',
  pointsTooClose: 'layout.draw.rejected.pointsTooClose',
  polygonSelfIntersect: 'layout.draw.rejected.polygonSelfIntersect',
  invalidGeometry: 'layout.draw.rejected.invalidGeometry',
};

export function notifyDrawRejection(reason: DrawRejectionReason): void {
  useUIStore.getState().showStatusNotice(t(DRAW_REJECTION_MESSAGE_KEYS[reason]), { tone: 'warn' });
}

/** Show a status notice when the current draft cannot commit; returns the reason. */
export function notifyDrawGeometryRejection(
  state: string,
  points: LngLat[],
  anchors: BezierAnchor[],
): DrawRejectionReason | null {
  const reason = getDrawRejectionReason(state, points, anchors);
  if (reason) notifyDrawRejection(reason);
  return reason;
}

export interface DrawCommitResult {
  /** Entities produced from the draft (0 when geometry or element is invalid). */
  created: number;
  /** Entities actually added to the map store (0 when the layer is locked/hidden). */
  added: number;
}

export function commitDrawnEntity(
  state: string,
  points: LngLat[],
  anchors: BezierAnchor[],
  element: MapElementType | null,
): DrawCommitResult {
  const { addEntities, entities } = useMapStore.getState();
  const { laneHalfWidth, laneSpeedLimit, laneBoundaryType } = useSettingsStore.getState();
  const { laneDirection, laneCount, layerStates } = useUIStore.getState();

  const created = createDrawnEntities(state, points, anchors, element, {
    laneHalfWidth,
    laneSpeedLimit,
    laneBoundaryType,
    laneDirection,
    laneCount,
    entities,
  });
  const interactive = created.filter((entity) =>
    isEntityTypeInteractive(layerStates, entity.entityType),
  );
  if (interactive.length > 0) addEntities(interactive);
  return { created: created.length, added: interactive.length };
}

export function installDrawCommitSubscription(
  actorRef: ActorRefFrom<typeof editorMachine>,
): () => void {
  let prevSnapshot = actorRef.getSnapshot();

  const subscription = actorRef.subscribe((snapshot) => {
    const prevState = prevSnapshot.value as string;
    const nextState = snapshot.value as string;
    // Capture BEFORE the RESET / SELECT_TOOL sends below: re-entrant
    // notifications from those sends must not replay this commit.
    prevSnapshot = snapshot;

    if (nextState === 'idle' && isDrawingState(prevState)) {
      // Read the POST-transition snapshot: transition actions (addPoint on the
      // trigger click) mutate context as part of the transition. prevSnapshot
      // was captured before the transition, so it's stale by exactly one
      // action — that's why drawArc / drawRotatedRect commit only by reading
      // the post-snapshot.
      const result = commitDrawnEntity(
        prevState,
        snapshot.context.drawPoints,
        snapshot.context.bezierAnchors,
        snapshot.context.activeElement,
      );
      if (result.created === 0) {
        const reason = getDrawRejectionReason(
          prevState,
          snapshot.context.drawPoints,
          snapshot.context.bezierAnchors,
        );
        notifyDrawRejection(reason ?? 'invalidGeometry');
      } else if (result.added === 0) {
        useUIStore
          .getState()
          .showStatusNotice(t('layout.draw.rejected.layerUnavailable'), { tone: 'warn' });
      }
      // commit 转移没带 resetDraw（否则 post-snapshot 就读不到 drawPoints 了），
      // 提交完后由这里发 RESET 把 activeElement / drawPoints / bezierAnchors
      // 清掉，避免 ToolStrip 元素高亮残留。
      actorRef.send({ type: 'RESET' });

      // Sticky draw mode: only a successful commit re-arms the same tool and
      // element so the user can draw the next entity without re-clicking.
      // Invalid drafts and locked/hidden layers fall back to idle.
      const committed = result.created > 0 && result.added > 0;
      if (committed) {
        const { drawKeepTool, appMode } = useUIStore.getState();
        if (drawKeepTool && appMode === 'drawing') {
          actorRef.send({
            type: 'SELECT_TOOL',
            tool: prevState as DrawTool,
            element: snapshot.context.activeElement ?? undefined,
          });
        }
      }
    }
  });

  return () => {
    subscription.unsubscribe();
  };
}

export function useDrawCommit(actorRef: ActorRefFrom<typeof editorMachine>) {
  useEffect(() => {
    return installDrawCommitSubscription(actorRef);
  }, [actorRef]);
}
