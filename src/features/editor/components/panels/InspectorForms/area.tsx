import { FormProvider } from 'react-hook-form';
import { Input, Section, Select, Value } from '@/components/ui/form-fields';
import { areaSchema, areaTypeOptions } from '@/utils/schemas';
import type { AreaEntity } from '@/types/apollo';
import { applyAreaFormValuesToEntity, areaFormValuesFromEntity } from './areaFormModel';
import { useEntityForm } from './formSync';
import { EntityIdField } from './entityIdField';
import { MapGeometryPointsEditor, OverlapIdsField } from './geometryPointsEditor';
import { useTranslation } from '@/i18n';

export function AreaForm({ entity }: { entity: AreaEntity }) {
  const { t } = useTranslation();
  const { methods } = useEntityForm({
    entity,
    validation: areaSchema,
    valuesFromEntity: areaFormValuesFromEntity,
    applyToEntity: applyAreaFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title={t('common.attributes')}>
          <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
          <Select
            name="type"
            label={t('common.type')}
            options={areaTypeOptions}
            enumCategory="areaType"
          />
          <Input name="name" label={t('common.name')} />
          <Value label={t('common.overlaps')} value={entity.overlapIds.length || '—'} />
          <OverlapIdsField entity={entity} />
        </Section>
        <MapGeometryPointsEditor entity={entity} />
      </form>
    </FormProvider>
  );
}
