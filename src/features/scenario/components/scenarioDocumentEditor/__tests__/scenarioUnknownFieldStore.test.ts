import { beforeEach, describe, expect, it } from 'vitest';
import { parseScenario } from '@/io/scenario/parse';
import { serializeScenario } from '@/io/scenario/serialize';
import { useScenarioStore } from '@/stores/scenarioStore';

function freshScenario(): void {
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
  });
  useScenarioStore.temporal.getState().clear();
  useScenarioStore.getState().newScenario('openscenario', { mapDir: 'm/x' });
}

describe('unknown raw field store round-trip', () => {
  beforeEach(() => freshScenario());

  it('authors, exports, reparses, and removes a schema-external field', () => {
    useScenarioStore.getState().setDocumentValue(['legacyExtra'], { keep: true });
    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.raw.legacyExtra).toEqual({ keep: true });

    const exported = serializeScenario(doc);
    expect(exported.legacyExtra).toEqual({ keep: true });
    expect(parseScenario(exported).raw.legacyExtra).toEqual({ keep: true });

    useScenarioStore.getState().deleteDocumentValue(['legacyExtra']);
    const afterDelete = useScenarioStore.getState().current!.doc;
    expect(Object.hasOwn(afterDelete.raw, 'legacyExtra')).toBe(false);
    expect(Object.hasOwn(serializeScenario(afterDelete), 'legacyExtra')).toBe(false);
  });
});
