import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { stopSignSchema, stopSignTypeOptions } from '@/lib/schemas';
import type { StopSignEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import { applyStopSignFormValuesToEntity, stopSignFormValuesFromEntity } from './stopSignFormModel';
import { EntityIdField } from './entityIdField';
import { MapGeometryPointsEditor } from './geometryPointsEditor';
import { useTranslation } from '@/i18n';

export function StopSignForm({ entity }: { entity: StopSignEntity }) {
  const { t } = useTranslation();
  const { methods } = useEntityForm({
    entity,
    validation: stopSignSchema,
    valuesFromEntity: stopSignFormValuesFromEntity,
    applyToEntity: applyStopSignFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title={t('common.attributes')}>
          <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
          <Select
            name="type"
            label={t('common.type')}
            options={stopSignTypeOptions}
            enumCategory="stopSignType"
          />
          <Value label={t('common.stopLines')} value={entity.stopLines.length || '—'} />
          <Value label={t('common.overlaps')} value={entity.overlapIds.length || '—'} />
        </Section>
        <MapGeometryPointsEditor entity={entity} />
      </form>
    </FormProvider>
  );
}
