import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { roadSchema, roadTypeOptions } from '@/lib/schemas';
import { nextSubId, SUB_PREFIX } from '@/lib/idGenerator';
import type { RoadEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import { applyRoadFormValuesToEntity, roadFormValuesFromEntity } from './roadFormModel';

export function RoadForm({ entity }: { entity: RoadEntity }) {
  const { methods, entityRef, updateEntity } = useEntityForm({
    entity,
    validation: roadSchema,
    valuesFromEntity: roadFormValuesFromEntity,
    applyToEntity: applyRoadFormValuesToEntity,
  });
  const totalLaneCount = entity.sections.reduce((sum, s) => sum + s.laneIds.length, 0);
  const addSection = () => {
    const live = entityRef.current;
    const existingIds = live.sections.map((section) => section.id);
    const sectionId = nextSubId(SUB_PREFIX.section, existingIds);
    updateEntity(live.id, {
      ...live,
      sections: [...live.sections, { id: sectionId, laneIds: [] }],
    });
  };

  return (
    <FormProvider {...methods}>
      <form>
        <Section title="Attributes">
          <Value label="ID" value={entity.id} />
          <Select name="type" label="Type" options={roadTypeOptions} enumCategory="roadType" />
        </Section>
        <Section title="Sections">
          <Value label="Sections" value={entity.sections.length || '—'} />
          <Value label="Total Lanes" value={totalLaneCount || '—'} />
          <button
            type="button"
            onClick={addSection}
            className="mt-1 w-full rounded border border-cyan-700/40 py-1 text-[11px] text-cyan-300 hover:border-cyan-500/60 hover:bg-cyan-900/20"
          >
            Add section
          </button>
        </Section>
        <Section title="Topology">
          <Value label="Junction" value={entity.junctionId ?? '—'} />
        </Section>
      </form>
    </FormProvider>
  );
}
