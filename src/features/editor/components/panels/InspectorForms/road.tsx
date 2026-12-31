import { FaPlus, FaTrash } from 'react-icons/fa6';
import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { curvePoints } from '@/core/geometry/primitives';
import { roadSchema, roadTypeOptions } from '@/utils/schemas';
import { useMapStore } from '@/stores/mapStore';
import type { BoundaryEdge, RoadEntity } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { useEntityForm } from './formSync';
import { EntityIdField } from './entityIdField';
import { DraftTextField } from './draftTextField';
import { GeometryPointsEditor } from './geometryPointsEditor';
import {
  addGeometryPoint,
  removeGeometryPoint,
  type GeometryPointsView,
} from './geometryPointsModel';
import {
  addRoadHole,
  addRoadHoleEdge,
  addRoadOuterEdge,
  addRoadSection,
  addRoadSectionLane,
  applyRoadFormValuesToEntity,
  removeRoadHole,
  removeRoadHoleEdge,
  removeRoadOuterEdge,
  removeRoadSection,
  removeRoadSectionBoundary,
  removeRoadSectionLane,
  roadEdgeTypeOptions,
  roadFormValuesFromEntity,
  updateRoadHoleEdgePoints,
  updateRoadHoleEdgeType,
  updateRoadJunctionId,
  updateRoadOuterEdgePoints,
  updateRoadOuterEdgeType,
  updateRoadSectionId,
  updateRoadSectionLaneId,
  type RoadEdgeType,
} from './roadFormModel';
import { Row } from './scenarioFormRows';
import { useTranslation } from '@/i18n';

function readLiveRoad(road: RoadEntity): RoadEntity {
  const live = useMapStore.getState().entities.get(road.id);
  return live?.entityType === 'road' ? live : road;
}

interface EdgeEditorProps {
  prefix: string;
  edge: BoundaryEdge;
  onTypeChange: (type: RoadEdgeType) => void;
  onPointsChange: (points: GeoPoint[]) => void;
  onRemove: () => void;
}

function RoadBoundaryEdgeEditor({
  prefix,
  edge,
  onTypeChange,
  onPointsChange,
  onRemove,
}: EdgeEditorProps) {
  const { t } = useTranslation();
  const points = curvePoints(edge.curve);
  const view: GeometryPointsView = {
    kind: 'line',
    points,
    minPoints: 2,
    closed: false,
    curveCount: edge.curve.segments.length,
  };
  return (
    <div
      data-testid={`${prefix}-edge`}
      className="mb-1 min-w-0 rounded border border-border-subtle bg-surface/30"
    >
      <div className="flex items-center gap-2 px-2 pt-1">
        <span className="text-[10px] text-fg-muted">{t('inspector.road.edgeType')}</span>
        <select
          data-testid={`${prefix}-type`}
          value={edge.type}
          onChange={(event) => onTypeChange(event.target.value as RoadEdgeType)}
          className="min-w-0 flex-1 rounded border border-border bg-surface-hover px-1 py-0.5 text-[10px] text-fg"
        >
          {roadEdgeTypeOptions.map((type) => (
            <option key={type} value={type} className="bg-surface">
              {type}
            </option>
          ))}
        </select>
        <button
          type="button"
          data-testid={`${prefix}-remove`}
          onClick={onRemove}
          aria-label={t('inspector.road.removeEdge')}
          className="shrink-0 rounded p-1 text-danger/70 hover:bg-danger/15 hover:text-danger"
        >
          <FaTrash className="size-2.5" />
        </button>
      </div>
      <GeometryPointsEditor
        view={view}
        testIdPrefix={prefix}
        defaultOpen
        onChangePoint={(pointIndex, axis, value) => {
          if (pointIndex < 0 || pointIndex >= points.length) return;
          if (points[pointIndex]![axis] === value) return;
          onPointsChange(
            points.map((point, index) =>
              index === pointIndex ? { ...point, [axis]: value } : point,
            ),
          );
        }}
        onAddPoint={() => onPointsChange(addGeometryPoint(view))}
        onRemovePoint={(pointIndex) => {
          const next = removeGeometryPoint(points, pointIndex, 2);
          if (next) onPointsChange(next);
        }}
      />
    </div>
  );
}

function RoadSectionBoundaryEditor({
  road,
  sectionIndex,
  mutate,
}: {
  road: RoadEntity;
  sectionIndex: number;
  mutate: (mapper: (live: RoadEntity) => RoadEntity) => void;
}) {
  const { t } = useTranslation();
  const section = road.sections[sectionIndex];
  if (!section) return null;
  const boundary = section.boundary;

  if (!boundary) {
    return (
      <div className="mt-1 min-w-0">
        <button
          type="button"
          data-testid={`road-section-${sectionIndex}-add-boundary`}
          onClick={() => mutate((live) => addRoadOuterEdge(live, sectionIndex))}
          className="w-full rounded border border-dashed border-border px-2 py-1 text-left text-[10px] text-fg-secondary hover:border-primary/40 hover:text-primary"
        >
          + {t('inspector.road.addBoundary')}
        </button>
      </div>
    );
  }

  const outerPrefix = (edgeIndex: number) =>
    `road-boundary-${sectionIndex}-outer-edge-${edgeIndex}`;
  const holeEdgePrefix = (holeIndex: number, edgeIndex: number) =>
    `road-boundary-${sectionIndex}-hole-${holeIndex}-edge-${edgeIndex}`;

  return (
    <div
      data-testid={`road-boundary-${sectionIndex}`}
      className="mt-2 min-w-0 rounded border border-border bg-surface/20 p-1.5"
    >
      <div className="mb-1 flex items-center gap-2">
        <span className="min-w-0 flex-1 text-[10px] font-medium uppercase tracking-wider text-fg-muted">
          {t('inspector.road.boundary')}
        </span>
        <button
          type="button"
          data-testid={`road-section-${sectionIndex}-remove-boundary`}
          onClick={() => mutate((live) => removeRoadSectionBoundary(live, sectionIndex))}
          className="text-[10px] text-fg-muted hover:text-danger"
        >
          {t('common.remove')}
        </button>
      </div>

      <div className="text-[10px] text-fg-muted">{t('inspector.road.outerEdges')}</div>
      {boundary.outerPolygon.edges.map((edge, edgeIndex) => (
        <RoadBoundaryEdgeEditor
          key={`${sectionIndex}-outer-${edgeIndex}`}
          prefix={outerPrefix(edgeIndex)}
          edge={edge}
          onTypeChange={(type) =>
            mutate((live) => updateRoadOuterEdgeType(live, sectionIndex, edgeIndex, type))
          }
          onPointsChange={(points) =>
            mutate((live) => updateRoadOuterEdgePoints(live, sectionIndex, edgeIndex, points))
          }
          onRemove={() => mutate((live) => removeRoadOuterEdge(live, sectionIndex, edgeIndex))}
        />
      ))}
      <button
        type="button"
        data-testid={`road-boundary-${sectionIndex}-add-outer-edge`}
        onClick={() => mutate((live) => addRoadOuterEdge(live, sectionIndex))}
        className="mb-1 flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[10px] text-fg hover:bg-surface-active"
      >
        <FaPlus className="size-2.5" />
        {t('inspector.road.addEdge')}
      </button>

      <div className="mt-1 flex items-center gap-2">
        <span className="min-w-0 flex-1 text-[10px] text-fg-muted">
          {t('inspector.road.holes')}
        </span>
        <button
          type="button"
          data-testid={`road-boundary-${sectionIndex}-add-hole`}
          onClick={() => mutate((live) => addRoadHole(live, sectionIndex))}
          className="rounded bg-surface-hover px-1.5 py-0.5 text-[10px] text-fg hover:bg-surface-active"
        >
          + {t('inspector.road.addHole')}
        </button>
      </div>
      {boundary.holes.map((hole, holeIndex) => (
        <div
          key={`${sectionIndex}-hole-${holeIndex}`}
          data-testid={`road-boundary-${sectionIndex}-hole-${holeIndex}`}
          className="mt-1 min-w-0 rounded border border-border-subtle bg-surface/20 p-1"
        >
          <div className="mb-1 flex items-center gap-2">
            <span className="min-w-0 flex-1 text-[10px] text-fg-muted">#{holeIndex}</span>
            <button
              type="button"
              data-testid={`road-boundary-${sectionIndex}-remove-hole-${holeIndex}`}
              onClick={() => mutate((live) => removeRoadHole(live, sectionIndex, holeIndex))}
              className="text-[10px] text-fg-muted hover:text-danger"
            >
              {t('common.remove')}
            </button>
          </div>
          {hole.edges.map((edge, edgeIndex) => (
            <RoadBoundaryEdgeEditor
              key={`${sectionIndex}-hole-${holeIndex}-edge-${edgeIndex}`}
              prefix={holeEdgePrefix(holeIndex, edgeIndex)}
              edge={edge}
              onTypeChange={(type) =>
                mutate((live) =>
                  updateRoadHoleEdgeType(live, sectionIndex, holeIndex, edgeIndex, type),
                )
              }
              onPointsChange={(points) =>
                mutate((live) =>
                  updateRoadHoleEdgePoints(live, sectionIndex, holeIndex, edgeIndex, points),
                )
              }
              onRemove={() =>
                mutate((live) => removeRoadHoleEdge(live, sectionIndex, holeIndex, edgeIndex))
              }
            />
          ))}
          <button
            type="button"
            data-testid={`road-boundary-${sectionIndex}-hole-${holeIndex}-add-edge`}
            onClick={() => mutate((live) => addRoadHoleEdge(live, sectionIndex, holeIndex))}
            className="flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[10px] text-fg hover:bg-surface-active"
          >
            <FaPlus className="size-2.5" />
            {t('inspector.road.addEdge')}
          </button>
        </div>
      ))}
    </div>
  );
}

function RoadSectionsEditor({
  road,
  mutate,
}: {
  road: RoadEntity;
  mutate: (mapper: (live: RoadEntity) => RoadEntity) => void;
}) {
  const { t } = useTranslation();
  const totalLaneCount = road.sections.reduce((sum, section) => sum + section.laneIds.length, 0);
  return (
    <Section title={t('inspector.road.sections')}>
      <Value label={t('inspector.road.sections')} value={road.sections.length || '—'} />
      <Value label={t('inspector.road.totalLanes')} value={totalLaneCount || '—'} />
      {road.sections.map((section, sectionIndex) => (
        <div
          key={sectionIndex}
          data-testid={`road-section-${sectionIndex}`}
          className="mt-2 min-w-0 rounded border border-border bg-surface/30 p-1.5"
        >
          <div className="flex min-w-0 items-center gap-1">
            <span className="shrink-0 text-[10px] text-fg-muted">
              {t('inspector.road.sectionId')}
            </span>
            <DraftTextField
              ariaLabel={t('inspector.road.sectionId')}
              testId={`road-section-${sectionIndex}-id`}
              syncKey={`${road.id}:${sectionIndex}:id`}
              value={section.id}
              onCommit={(id) => mutate((live) => updateRoadSectionId(live, sectionIndex, id))}
            />
            <button
              type="button"
              data-testid={`road-section-${sectionIndex}-remove`}
              onClick={() => mutate((live) => removeRoadSection(live, sectionIndex))}
              aria-label={t('inspector.road.removeSection')}
              className="shrink-0 rounded p-1 text-danger/70 hover:bg-danger/15 hover:text-danger"
            >
              <FaTrash className="size-2.5" />
            </button>
          </div>
          <div className="mt-1 text-[10px] text-fg-muted">
            {t('inspector.road.sectionLanes', {
              id: section.id,
              count: section.laneIds.length,
            })}
          </div>
          {section.laneIds.map((laneId, laneIndex) => (
            <Row key={`${sectionIndex}-${laneIndex}`} label={`#${laneIndex + 1}`}>
              <div className="flex min-w-0 items-center gap-1">
                <DraftTextField
                  ariaLabel={t('inspector.road.laneIds')}
                  testId={`road-section-${sectionIndex}-lane-${laneIndex}`}
                  syncKey={`${road.id}:${sectionIndex}:${laneIndex}:lane`}
                  placeholder={t('inspector.road.laneIdPlaceholder')}
                  value={laneId}
                  onCommit={(nextLaneId) =>
                    mutate((live) =>
                      updateRoadSectionLaneId(live, sectionIndex, laneIndex, nextLaneId),
                    )
                  }
                />
                <button
                  type="button"
                  data-testid={`road-section-${sectionIndex}-remove-lane-${laneIndex}`}
                  onClick={() =>
                    mutate((live) => removeRoadSectionLane(live, sectionIndex, laneIndex))
                  }
                  aria-label={t('inspector.road.removeLane', { id: laneId || laneIndex + 1 })}
                  className="shrink-0 rounded p-1 text-danger/70 hover:bg-danger/15 hover:text-danger"
                >
                  <FaTrash className="size-2.5" />
                </button>
              </div>
            </Row>
          ))}
          <button
            type="button"
            data-testid={`road-section-${sectionIndex}-add-lane`}
            onClick={() => mutate((live) => addRoadSectionLane(live, sectionIndex))}
            className="mt-1 flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[10px] text-fg hover:bg-surface-active"
          >
            <FaPlus className="size-2.5" />
            {t('inspector.road.addLane')}
          </button>
          <RoadSectionBoundaryEditor road={road} sectionIndex={sectionIndex} mutate={mutate} />
        </div>
      ))}
      <button
        type="button"
        data-testid="road-add-section"
        onClick={() => mutate((live) => addRoadSection(live))}
        className="mt-1 w-full rounded border border-primary/40 py-1 text-[11px] text-primary hover:border-primary/60 hover:bg-primary/10"
      >
        {t('inspector.road.addSection')}
      </button>
    </Section>
  );
}

export function RoadForm({ entity }: { entity: RoadEntity }) {
  const { t } = useTranslation();
  const applyEntitiesAsync = useMapStore((s) => s.applyEntitiesAsync);
  const { methods } = useEntityForm({
    entity,
    validation: roadSchema,
    valuesFromEntity: roadFormValuesFromEntity,
    applyToEntity: applyRoadFormValuesToEntity,
  });

  // Road boundary edits/laneIds renames are authored data here: preserveDerived
  // avoids the road-boundary reconcile clobbering authored outer/hole edges
  // (including on a section-id-only rename, which core classifies as membership).
  const mutate = (mapper: (live: RoadEntity) => RoadEntity) => {
    const live = readLiveRoad(entity);
    const next = mapper(live);
    if (next !== live) void applyEntitiesAsync([[live.id, next]], { preserveDerived: true });
  };

  return (
    <FormProvider {...methods}>
      <form className="min-w-0">
        <Section title={t('common.attributes')}>
          <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
          <Select
            name="type"
            label={t('common.type')}
            options={roadTypeOptions}
            enumCategory="roadType"
          />
        </Section>
        <RoadSectionsEditor road={entity} mutate={mutate} />
        <Section title={t('inspector.section.topology')}>
          <Value label={t('common.junction')} value={entity.junctionId ?? '—'} />
          <Row label={t('common.junction')}>
            <DraftTextField
              ariaLabel={t('common.junction')}
              testId="road-junction-id"
              syncKey={entity.id}
              placeholder={t('inspector.road.junctionIdPlaceholder')}
              value={entity.junctionId ?? ''}
              onCommit={(raw) => mutate((live) => updateRoadJunctionId(live, raw))}
            />
          </Row>
        </Section>
      </form>
    </FormProvider>
  );
}
