import type { ScenarioTrafficLight } from '@/types/scenario';

export function buildTrafficLight(tl: ScenarioTrafficLight): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: tl.signalId,
    location: { x: tl.location.x, y: tl.location.y },
    initialState: {
      color: tl.initialColor,
      ...(tl.initialBlink !== undefined ? { blink: tl.initialBlink } : {}),
    },
    stateGroup: tl.stateGroup.map(buildState),
  };
  if (tl.triggerType !== 'NA') out.triggerType = tl.triggerType;
  if (tl.triggerValue !== undefined) out.triggerValue = tl.triggerValue;
  return out;
}

export function buildState(
  st: ScenarioTrafficLight['stateGroup'][number],
): Record<string, unknown> {
  const out: Record<string, unknown> = { color: st.color };
  if (st.keepTime !== undefined) out.keepTime = st.keepTime;
  if (st.blink !== undefined) out.blink = st.blink;
  return out;
}
