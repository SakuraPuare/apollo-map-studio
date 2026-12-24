import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { roadSchema, roadTypeOptions } from '@/lib/schemas';
import { nextSubId, SUB_PREFIX } from '@/lib/idGenerator';
import type { RoadEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import { EntityIdField } from './entityIdField';
import { applyRoadFormValuesToEntity, roadFormValuesFromEntity } from './roadFormModel';
import { useTranslation } from '@/i18n';

export function RoadForm({ entity }: { entity: RoadEntity }) {
  const { t } = useTranslation();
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
        <Section title={t('common.attributes')}>
          <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
          <Select
            name="type"
            label={t('common.type')}
            options={roadTypeOptions}
            enumCategory="roadType"
          />
        </Section>
        <Section title={t('inspector.road.sections')}>
          <Value label={t('inspector.road.sections')} value={entity.sections.length || '—'} />
          <Value label={t('inspector.road.totalLanes')} value={totalLaneCount || '—'} />
          {entity.sections.map((section) => (
            <div
              key={section.id}
              className="mt-1 flex items-center justify-between gap-2 text-[11px]"
            >
              <span className="min-w-0 truncate text-zinc-400">
                {t('inspector.road.sectionLanes', {
                  id: section.id,
                  count: section.laneIds.length,
                })}
              </span>
              {section.laneIds.length === 0 && (
                <button
                  type="button"
                  onClick={() => removeSection(section.id)}
                  className="shrink-0 rounded border border-red-800/50 px-1 text-red-300 hover:border-red-600"
                >
                  {t('common.remove')}
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addSection}
            className="mt-1 w-full rounded border border-cyan-700/40 py-1 text-[11px] text-cyan-300 hover:border-cyan-500/60 hover:bg-cyan-900/20"
          >
            {t('inspector.road.addSection')}
          </button>
        </Section>
        <Section title={t('inspector.section.topology')}>
          <Value label={t('common.junction')} value={entity.junctionId ?? '—'} />
        </Section>
      </form>
    </FormProvider>
  );
}
