import type { ScenarioTrafficLight } from '@/types/scenario';

export function buildTrafficLight(tl: ScenarioTrafficLight): Record<string, unknown> {
  const location: Record<string, unknown> = { x: tl.location.x, y: tl.location.y };
  if (typeof tl.location.z === 'number') location.z = tl.location.z;
  const out: Record<string, unknown> = {
    id: tl.signalId,
    location,
    initialState: {
      color: tl.initialColor,
      ...(tl.initialBlink !== undefined ? { blink: tl.initialBlink } : {}),
      ...(tl.initialKeepTime !== undefined ? { keepTime: tl.initialKeepTime } : {}),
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
