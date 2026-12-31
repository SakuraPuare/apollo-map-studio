import type { LaneEntity } from '@/types/apollo';
import type { LaneFormValues } from '@/utils/schemas';
import {
  LaneInspectorSchema,
  diffFormAgainstEntity,
  formValuesFromEntity,
  shouldPersistForm,
} from '../inspectorSchema';
import { SchemaForm } from '../SchemaForm';
import { MapGeometryPointsEditor, OverlapIdsField } from './geometryPointsEditor';

export function laneFormValuesFromEntity(entity: LaneEntity): LaneFormValues {
  return formValuesFromEntity(LaneInspectorSchema, entity);
}

export function diffLaneFormAgainstEntity(
  current: Partial<LaneFormValues>,
  entity: LaneEntity,
): Array<[keyof LaneFormValues, LaneFormValues[keyof LaneFormValues]]> {
  return diffFormAgainstEntity(LaneInspectorSchema, current, entity);
}

export function shouldPersistLaneForm(
  formValues: Partial<LaneFormValues>,
  entity: LaneEntity,
): boolean {
  return shouldPersistForm(LaneInspectorSchema, formValues, entity);
}

export function LaneForm({ entity }: { entity: LaneEntity }) {
  return (
    <>
      <SchemaForm schema={LaneInspectorSchema} entity={entity} />
      <OverlapIdsField entity={entity} />
      <MapGeometryPointsEditor entity={entity} />
    </>
  );
}
