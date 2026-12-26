import { Section, Value } from '@/components/ui/form-fields';
import { useMapStore } from '@/store/mapStore';
import type {
  ClearAreaEntity,
  CrosswalkEntity,
  ParkingLotEntity,
  RSUEntity,
  SpeedBumpEntity,
  SpeedControlEntity,
  YieldSignEntity,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { EntityIdField } from './entityIdField';
import { DraftTextField } from './draftTextField';
import { CurveListEditor, MapGeometryPointsEditor, OverlapIdsField } from './geometryPointsEditor';
import { appendDefaultCurve, removeCurveAt, replaceCurvePoints } from './geometryPointsModel';
import { Row } from './scenarioFormRows';
import { useTranslation } from '@/i18n';

interface SummaryRow {
  label: string;
  value: React.ReactNode;
}

function readLiveEntity<T extends MapEntity>(entity: T): T {
  const live = useMapStore.getState().entities.get(entity.id);
  if (!live || live.entityType !== entity.entityType) return entity;
  return live as T;
}

function ReadOnlyAttributes({
  rows,
  entity,
  children,
}: {
  rows: SummaryRow[];
  entity?: MapEntity;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <form className="min-w-0">
      <Section title={t('common.attributes')}>
        {rows.map((row) => (
          <Value key={row.label} label={row.label} value={row.value} />
        ))}
        {children}
      </Section>
      {entity && <MapGeometryPointsEditor entity={entity} />}
    </form>
  );
}

export function CrosswalkForm({ entity }: { entity: CrosswalkEntity }) {
  const { t } = useTranslation();
  return (
    <ReadOnlyAttributes
      entity={entity}
      rows={[
        { label: t('common.id'), value: <EntityIdField entityId={entity.id} /> },
        { label: t('common.vertices'), value: entity.polygon.points.length || '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    >
      <OverlapIdsField entity={entity} />
    </ReadOnlyAttributes>
  );
}

export function SpeedBumpForm({ entity }: { entity: SpeedBumpEntity }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);
  const totalSegments = entity.position.reduce((sum, c) => sum + c.segments.length, 0);
  const updatePoints = (curveIndex: number, points: GeoPoint[]) => {
    const live = readLiveEntity(entity);
    const position = replaceCurvePoints(live.position, curveIndex, points);
    if (position) updateEntity(live.id, { ...live, position });
  };
  const addCurve = () => {
    const live = readLiveEntity(entity);
    updateEntity(live.id, { ...live, position: appendDefaultCurve(live.position) });
  };
  const removeCurve = (curveIndex: number) => {
    const live = readLiveEntity(entity);
    const position = removeCurveAt(live.position, curveIndex);
    if (position) updateEntity(live.id, { ...live, position });
  };
  return (
    <>
      <ReadOnlyAttributes
        entity={entity}
        rows={[
          { label: t('common.id'), value: <EntityIdField entityId={entity.id} /> },
          { label: t('inspector.readOnly.positionCurves'), value: entity.position.length || '—' },
          { label: t('common.segments'), value: totalSegments || '—' },
          { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
        ]}
      >
        <OverlapIdsField entity={entity} />
      </ReadOnlyAttributes>
      <CurveListEditor
        curves={entity.position}
        testIdPrefix="speed-bump-position"
        label={t('inspector.readOnly.positionCurves')}
        onChangeCurvePoints={updatePoints}
        onAddCurve={addCurve}
        onRemoveCurve={removeCurve}
      />
    </>
  );
}

export function YieldSignForm({ entity }: { entity: YieldSignEntity }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);
  const totalSegments = entity.stopLines.reduce((sum, c) => sum + c.segments.length, 0);
  const updatePoints = (curveIndex: number, points: GeoPoint[]) => {
    const live = readLiveEntity(entity);
    const stopLines = replaceCurvePoints(live.stopLines, curveIndex, points);
    if (stopLines) updateEntity(live.id, { ...live, stopLines });
  };
  const addCurve = () => {
    const live = readLiveEntity(entity);
    updateEntity(live.id, { ...live, stopLines: appendDefaultCurve(live.stopLines) });
  };
  const removeCurve = (curveIndex: number) => {
    const live = readLiveEntity(entity);
    const stopLines = removeCurveAt(live.stopLines, curveIndex);
    if (stopLines) updateEntity(live.id, { ...live, stopLines });
  };
  return (
    <>
      <ReadOnlyAttributes
        entity={entity}
        rows={[
          { label: t('common.id'), value: <EntityIdField entityId={entity.id} /> },
          { label: t('common.stopLines'), value: entity.stopLines.length || '—' },
          { label: t('common.segments'), value: totalSegments || '—' },
          { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
        ]}
      >
        <OverlapIdsField entity={entity} />
      </ReadOnlyAttributes>
      <CurveListEditor
        curves={entity.stopLines}
        testIdPrefix="yield-sign-stop-lines"
        label={t('common.stopLines')}
        onChangeCurvePoints={updatePoints}
        onAddCurve={addCurve}
        onRemoveCurve={removeCurve}
      />
    </>
  );
}

export function ClearAreaForm({ entity }: { entity: ClearAreaEntity }) {
  const { t } = useTranslation();
  return (
    <ReadOnlyAttributes
      entity={entity}
      rows={[
        { label: t('common.id'), value: <EntityIdField entityId={entity.id} /> },
        { label: t('common.vertices'), value: entity.polygon.points.length || '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    >
      <OverlapIdsField entity={entity} />
    </ReadOnlyAttributes>
  );
}

export function RSUForm({ entity }: { entity: RSUEntity }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);
  return (
    <ReadOnlyAttributes
      rows={[
        { label: t('common.id'), value: <EntityIdField entityId={entity.id} /> },
        { label: t('common.junction'), value: entity.junctionId ?? '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    >
      <Row label={t('common.junction')}>
        <DraftTextField
          ariaLabel={t('common.junction')}
          testId="rsu-junction-id"
          syncKey={entity.id}
          value={entity.junctionId ?? ''}
          onCommit={(raw) => {
            const trimmed = raw.trim();
            const live = readLiveEntity(entity);
            const next = trimmed === '' ? null : trimmed;
            if (live.junctionId === next) return;
            updateEntity(live.id, { ...live, junctionId: next });
          }}
        />
      </Row>
      <OverlapIdsField entity={entity} />
    </ReadOnlyAttributes>
  );
}

export function SpeedControlForm({ entity }: { entity: SpeedControlEntity }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);
  return (
    <form className="min-w-0">
      <Section title={t('common.attributes')}>
        <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
        <Row label={t('common.name')}>
          <DraftTextField
            ariaLabel={t('common.name')}
            testId="speed-control-name"
            syncKey={entity.id}
            value={entity.name}
            onCommit={(name) => {
              const live = readLiveEntity(entity);
              if (live.name === name) return;
              updateEntity(live.id, { ...live, name });
            }}
          />
        </Row>
        <Row label={t('inspector.lane.speedLimitMps')}>
          <input
            type="number"
            step="any"
            aria-label={t('inspector.lane.speedLimitMps')}
            data-testid="speed-control-speed-limit"
            value={entity.speedLimit}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (!Number.isFinite(next)) return;
              const live = readLiveEntity(entity);
              if (live.speedLimit === next) return;
              updateEntity(live.id, { ...live, speedLimit: next });
            }}
            className="w-full min-w-0 rounded border border-white/10 bg-zinc-800/50 px-2 py-1 text-xs text-zinc-200 focus:border-cyan-500/50 focus:outline-none"
          />
        </Row>
        <Value label={t('common.vertices')} value={entity.polygon.points.length || '—'} />
      </Section>
      <MapGeometryPointsEditor entity={entity} />
    </form>
  );
}

export function ParkingLotForm({ entity }: { entity: ParkingLotEntity }) {
  const { t } = useTranslation();
  return (
    <ReadOnlyAttributes
      entity={entity}
      rows={[
        { label: t('common.id'), value: <EntityIdField entityId={entity.id} /> },
        { label: t('common.vertices'), value: entity.polygon.points.length || '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    >
      <OverlapIdsField entity={entity} />
    </ReadOnlyAttributes>
  );
}
