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
  const removeSection = (sectionId: string) => {
    const live = entityRef.current;
    updateEntity(live.id, {
      ...live,
      sections: live.sections.filter((section) => section.id !== sectionId),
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
          {entity.sections.map((section) => (
            <div
              key={section.id}
              className="mt-1 flex items-center justify-between gap-2 text-[11px]"
            >
              <span className="truncate text-zinc-400">
                {section.id} · {section.laneIds.length} lanes
              </span>
              {section.laneIds.length === 0 && (
                <button
                  type="button"
                  onClick={() => removeSection(section.id)}
                  className="shrink-0 rounded border border-red-800/50 px-1 text-red-300 hover:border-red-600"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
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
