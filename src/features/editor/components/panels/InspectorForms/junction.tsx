import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { junctionSchema, junctionTypeOptions } from '@/utils/schemas';
import type { JunctionEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import { EntityIdField } from './entityIdField';
import { MapGeometryPointsEditor, OverlapIdsField } from './geometryPointsEditor';
import { applyJunctionFormValuesToEntity, junctionFormValuesFromEntity } from './junctionFormModel';
import { useTranslation } from '@/i18n';

export function JunctionForm({ entity }: { entity: JunctionEntity }) {
  const { t } = useTranslation();
  const { methods } = useEntityForm({
    entity,
    validation: junctionSchema,
    valuesFromEntity: junctionFormValuesFromEntity,
    applyToEntity: applyJunctionFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title={t('common.attributes')}>
          <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
          <Select
            name="type"
            label={t('common.type')}
            options={junctionTypeOptions}
            enumCategory="junctionType"
          />
          <Value label={t('common.overlaps')} value={entity.overlapIds.length || '—'} />
          <OverlapIdsField entity={entity} />
        </Section>
        <MapGeometryPointsEditor entity={entity} />
      </form>
    </FormProvider>
  );
}
