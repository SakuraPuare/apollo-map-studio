import { useEffect, useRef } from 'react';
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type PathValue,
  type UseFormReturn,
} from 'react-hook-form';
import type { ZodType } from 'zod';
import { useMapStore } from '@/stores/mapStore';
import type { MapEntity } from '@/types/entities';
import { zodResolverZ4 } from './resolver';

const SILENT_SYNC_OPTIONS = {
  shouldDirty: false,
  shouldTouch: false,
  shouldValidate: false,
} as const;

type EntityFormDiff<TFormValues extends FieldValues> = ReadonlyArray<
  [keyof TFormValues, TFormValues[keyof TFormValues]]
>;

interface UseEntityFormOptions<TEntity extends MapEntity, TFormValues extends FieldValues> {
  entity: TEntity;
  validation: ZodType<TFormValues, TFormValues>;
  valuesFromEntity: (entity: TEntity) => TFormValues;
  applyToEntity: (entity: TEntity, values: Partial<TFormValues>) => TEntity | null;
  diffValuesFromEntity?: (current: TFormValues, entity: TEntity) => EntityFormDiff<TFormValues>;
}

function useLatestEntity<TEntity>(entity: TEntity) {
  const entityRef = useRef(entity);
  // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- latest-entity ref for the form subscription effect.
  entityRef.current = entity;
  return entityRef;
}

export function useEntityForm<TEntity extends MapEntity, TFormValues extends FieldValues>({
  entity,
  validation,
  valuesFromEntity,
  applyToEntity,
  diffValuesFromEntity,
}: UseEntityFormOptions<TEntity, TFormValues>) {
  const updateEntity = useMapStore((s) => s.updateEntity);
  const methods = useForm<TFormValues>({
    resolver: zodResolverZ4<TFormValues>(validation),
    mode: 'onChange',
    defaultValues: valuesFromEntity(entity) as DefaultValues<TFormValues>,
  });
  const entityRef = useEntityFormSync(entity, methods, valuesFromEntity, diffValuesFromEntity);

  useEffect(() => {
    const subscription = methods.watch((value) => {
      const liveEntity = entityRef.current;
      const next = applyToEntity(liveEntity, value as Partial<TFormValues>);
      if (next) updateEntity(liveEntity.id, next);
    });
    return () => subscription.unsubscribe();
  }, [applyToEntity, entityRef, methods, updateEntity]);

  return { methods, entityRef, updateEntity };
}

function useEntityFormSync<TEntity extends MapEntity, TFormValues extends FieldValues>(
  entity: TEntity,
  methods: UseFormReturn<TFormValues>,
  valuesFromEntity: (entity: TEntity) => TFormValues,
  diffValuesFromEntity?: (current: TFormValues, entity: TEntity) => EntityFormDiff<TFormValues>,
) {
  const entityRef = useLatestEntity(entity);

  /* eslint-disable react-you-might-not-need-an-effect/no-pass-data-to-parent -- react-hook-form reset() re-seeds its external form store, not a parent callback */
  useEffect(() => {
    // react-hook-form imperative reset — re-seeds local form state, not a
    // parent callback. The rule's heuristic misreads RHF mutations.
    // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
    methods.reset(valuesFromEntity(entityRef.current));
    // Reset is intentionally keyed only by identity swaps. Same-id store drift
    // is merged field-by-field below so a canvas update does not clobber focus.
  }, [entity.id, entityRef, methods, valuesFromEntity]);
  /* eslint-enable react-you-might-not-need-an-effect/no-pass-data-to-parent */

  /* eslint-disable react-you-might-not-need-an-effect/no-event-handler, react-you-might-not-need-an-effect/no-pass-data-to-parent -- store-to-RHF drift sync is an external form-store subscription */
  useEffect(() => {
    // Store → form drift sync is intentionally entity-driven; the rule's
    // event-handler heuristic misreads this external subscription.
    // react-doctor-disable-next-line react-doctor/no-event-handler
    if (diffValuesFromEntity) {
      syncFormDiffs(methods, diffValuesFromEntity(methods.getValues(), entity));
      return;
    }
    syncFormValues(methods, valuesFromEntity(entity));
    // The current entity object is the drift signal; methods and mappers are
    // stable for each mounted form instance.
  }, [diffValuesFromEntity, entity, methods, valuesFromEntity]);
  /* eslint-enable react-you-might-not-need-an-effect/no-event-handler, react-you-might-not-need-an-effect/no-pass-data-to-parent */

  return entityRef;
}

export function syncFormValues<TFormValues extends FieldValues>(
  methods: UseFormReturn<TFormValues>,
  desired: TFormValues,
): void {
  for (const [rawName, nextValue] of Object.entries(desired)) {
    const name = rawName as Path<TFormValues>;
    if (Object.is(methods.getValues(name), nextValue)) continue;
    methods.setValue(
      name,
      nextValue as PathValue<TFormValues, Path<TFormValues>>,
      SILENT_SYNC_OPTIONS,
    );
  }
}

function syncFormDiffs<TFormValues extends FieldValues>(
  methods: UseFormReturn<TFormValues>,
  diffs: EntityFormDiff<TFormValues>,
): void {
  for (const [key, value] of diffs) {
    methods.setValue(
      key as Path<TFormValues>,
      value as PathValue<TFormValues, Path<TFormValues>>,
      SILENT_SYNC_OPTIONS,
    );
  }
}

export function shouldSkipOptionalEnumWrite<T extends string>(
  next: T | undefined,
  current: T | undefined,
  fallback: T,
): boolean {
  return next === undefined || next === current || (current === undefined && next === fallback);
}

export function arraysShallowEqual<T>(a: readonly T[], b: readonly T[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
