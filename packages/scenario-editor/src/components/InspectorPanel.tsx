import { useScenarioStore } from '@/stores/scenarioStore';
import { ScenarioEgoForm } from '@/features/editor/components/panels/InspectorForms/ScenarioEgoForm';
import { ScenarioObstacleForm } from '@/features/editor/components/panels/InspectorForms/ScenarioObstacleForm';
import { ScenarioTrafficLightForm } from '@/features/editor/components/panels/InspectorForms/ScenarioTrafficLightForm';
import type { EditorStrings } from '../strings';

/** Scene-mode inspector body: obstacle / traffic light / ego forms. */
export function InspectorPanel({ strings }: { strings: EditorStrings }) {
  const selectedKind = useScenarioStore((s) => s.selectedKind);
  const selectedObstacleUid = useScenarioStore((s) => s.selectedObstacleUid);
  const selectedTrafficLightUid = useScenarioStore((s) => s.selectedTrafficLightUid);
  const doc = useScenarioStore((s) => s.current?.doc ?? null);

  let body: React.ReactNode = null;
  if (doc && selectedKind === 'obstacle') {
    const obstacle = doc.obstacles.find((item) => item.uid === selectedObstacleUid);
    if (obstacle) body = <ScenarioObstacleForm key={obstacle.uid} obstacle={obstacle} />;
  } else if (doc && selectedKind === 'trafficLight') {
    const light = doc.trafficLights.find((item) => item.uid === selectedTrafficLightUid);
    if (light) body = <ScenarioTrafficLightForm key={light.uid} light={light} />;
  } else if (doc && selectedKind === 'ego') {
    body = <ScenarioEgoForm ego={doc.ego} />;
  }

  return (
    <div
      className="h-full min-w-0 overflow-auto bg-ams-bg-elevated/50 p-2 sm:p-3 ams-scrollbar"
      data-testid="apollo-scenario-inspector"
    >
      {body ?? (
        <div className="py-8 px-3 text-center text-xs text-ams-text-disabled">
          {strings.noSelection}
        </div>
      )}
    </div>
  );
}
