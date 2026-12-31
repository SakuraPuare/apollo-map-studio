import { useId, useMemo, useState } from 'react';
import { Section, Value } from '@/components/ui/form-fields';
import { getEnumLabel } from '@/utils/enumLabels';
import { useMapStore } from '@/stores/mapStore';
import type { Passage, PassageGroup, PassageType, PNCJunctionEntity } from '@/types/apollo';
import {
  addPassageGroup,
  addPassageToGroup,
  collectPassageRefIds,
  filterPassageRefChoices,
  removePassageFromGroup,
  removePassageGroup,
  shortId,
  updatePassageInGroup,
  type AvailablePassageRefs,
} from './pncJunctionModel';
import { EntityIdField } from './entityIdField';
import { DraftTextField } from './draftTextField';
import { MapGeometryPointsEditor, OverlapIdsField } from './geometryPointsEditor';
import { useTranslation } from '@/i18n';

const PASSAGE_TYPES: readonly PassageType[] = ['UNKNOWN_PASSAGE', 'ENTRANCE', 'EXIT'];

interface IdMultiSelectProps {
  label: string;
  currentIds: string[];
  availableIds: string[];
  onChange: (next: string[]) => void;
}

function usePassageRefChoices(availableIds: string[], currentIds: string[]) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const currentSet = useMemo(() => new Set(currentIds), [currentIds]);
  const { visible, total } = useMemo(
    () => filterPassageRefChoices(availableIds, currentSet, query),
    [availableIds, currentSet, query],
  );
  return { query, setQuery, open, setOpen, currentSet, visible, total };
}

function SelectedRefChips({
  currentIds,
  onChange,
}: {
  currentIds: string[];
  onChange: (next: string[]) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {currentIds.length === 0 && (
        <span className="text-[10px] text-zinc-600 italic">{t('common.none')}</span>
      )}
      {currentIds.map((id) => (
        <span
          key={id}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[10px] font-mono border border-cyan-500/20"
          title={id}
        >
          {shortId(id)}
          <button
            type="button"
            onClick={() => onChange(currentIds.filter((x) => x !== id))}
            className="hover:text-red-400 leading-none"
            aria-label={t('inspector.pnc.removeRef', { id })}
          >
            ×
          </button>
        </span>
      ))}
    </>
  );
}

function RefChoiceMenu({
  label,
  listId,
  visible,
  total,
  query,
  onAdd,
}: {
  label: string;
  listId: string;
  visible: string[];
  total: number;
  query: string;
  onAdd: (id: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="absolute left-0 z-20 mt-1 w-64 max-w-[min(16rem,calc(100vw-2rem))] rounded border border-white/10 bg-zinc-900 p-1 shadow-xl">
      <ul
        id={listId}
        aria-label={t('inspector.pnc.refListAria', { label })}
        className="max-h-48 overflow-y-auto"
      >
        {visible.map((id) => (
          <li key={id}>
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onAdd(id)}
              className="block w-full truncate rounded px-1.5 py-0.5 text-left font-mono text-[10px] text-zinc-300 hover:bg-white/10 hover:text-cyan-200"
              title={id}
            >
              {shortId(id)}
            </button>
          </li>
        ))}
      </ul>
      {total > visible.length && (
        <div className="px-1.5 py-1 text-[10px] text-zinc-500">
          {t('inspector.pnc.showingRefs', { visible: visible.length, total })}
        </div>
      )}
      {total === 0 && query.trim().length > 0 && (
        <div className="px-1.5 py-1 text-[10px] text-zinc-500">
          {t('inspector.pnc.enterToAdd', { query: query.trim() })}
        </div>
      )}
      {total === 0 && query.trim().length === 0 && (
        <div className="px-1.5 py-1 text-[10px] text-zinc-600 italic">
          {t('inspector.pnc.noRefs')}
        </div>
      )}
    </div>
  );
}

function IdMultiSelect({ label, currentIds, availableIds, onChange }: IdMultiSelectProps) {
  const { t } = useTranslation();
  const listId = useId();
  const { query, setQuery, open, setOpen, currentSet, visible, total } = usePassageRefChoices(
    availableIds,
    currentIds,
  );

  const addId = (rawId: string) => {
    const id = rawId.trim();
    if (!id || currentSet.has(id)) return;
    onChange([...currentIds, id]);
    setQuery('');
    setOpen(false);
  };

  const submitQuery = () => {
    const trimmed = query.trim();
    if (!trimmed || currentSet.has(trimmed)) return;
    const exact = availableIds.find((id) => id === trimmed);
    if (exact) addId(exact);
    else if (visible.length > 0) addId(visible[0]!);
    else addId(trimmed);
  };

  return (
    <div className="flex flex-col gap-1 py-1 @min-[220px]:flex-row @min-[220px]:items-start @min-[220px]:gap-2">
      <span className="text-[10px] text-zinc-500 @min-[220px]:w-16 @min-[220px]:shrink-0 @min-[220px]:mt-1">
        {label}
      </span>
      <div className="flex-1 min-w-0 flex flex-wrap gap-1 items-center">
        <SelectedRefChips currentIds={currentIds} onChange={onChange} />
        <div className="relative">
          <input
            type="text"
            aria-label={t('inspector.pnc.addRef', { label })}
            aria-controls={open ? listId : undefined}
            aria-autocomplete="list"
            placeholder={t('inspector.pnc.addPlaceholder')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                submitQuery();
              } else if (event.key === 'Escape') {
                setOpen(false);
                setQuery('');
              }
            }}
            className="w-28 min-w-0 max-w-full rounded border border-white/10 bg-zinc-800/50 px-1.5 py-0.5 text-[10px] text-zinc-300 placeholder:text-zinc-600 hover:border-cyan-500/30 focus:border-cyan-500/50 focus:outline-none"
          />
          {open && (
            <RefChoiceMenu
              label={label}
              listId={listId}
              visible={visible}
              total={total}
              query={query}
              onAdd={addId}
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface PassageBlockProps {
  passage: Passage;
  entityId: string;
  groupIndex: number;
  passageIndex: number;
  available: AvailablePassageRefs;
  onChange: (next: Passage) => void;
  onRemove: () => void;
}

function PassageBlock({
  passage,
  entityId,
  groupIndex,
  passageIndex,
  available,
  onChange,
  onRemove,
}: PassageBlockProps) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0 border border-white/5 rounded p-2 mb-2 bg-zinc-900/30">
      <div className="flex flex-wrap items-center gap-2 mb-1">
        <DraftTextField
          ariaLabel={t('common.id')}
          testId={`pnc-group-${groupIndex}-passage-${passageIndex}-id`}
          syncKey={`${entityId}:${groupIndex}:${passageIndex}:passage`}
          value={passage.id}
          onCommit={(id) => onChange({ ...passage, id })}
          className="min-w-0 flex-1 rounded border border-white/10 bg-zinc-800/50 px-1 py-0.5 font-mono text-[10px] text-zinc-400 focus:border-cyan-500/50 focus:outline-none"
        />
        <select
          value={passage.type}
          onChange={(e) => onChange({ ...passage, type: e.target.value as PassageType })}
          className="text-[10px] bg-zinc-800/50 border border-white/10 rounded px-1 py-0.5 text-zinc-300 cursor-pointer focus:border-cyan-500/50 focus:outline-none"
        >
          {PASSAGE_TYPES.map((t) => (
            <option key={t} value={t} className="bg-zinc-900">
              {getEnumLabel('passageType', t)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onRemove}
          className="text-[11px] text-zinc-600 hover:text-red-400 px-1"
          title={t('inspector.pnc.deletePassage')}
        >
          ×
        </button>
      </div>
      <IdMultiSelect
        label={t('inspector.pnc.lanes')}
        currentIds={passage.laneIds}
        availableIds={available.lane}
        onChange={(laneIds) => onChange({ ...passage, laneIds })}
      />
      <IdMultiSelect
        label={t('inspector.pnc.signals')}
        currentIds={passage.signalIds}
        availableIds={available.signal}
        onChange={(signalIds) => onChange({ ...passage, signalIds })}
      />
      <IdMultiSelect
        label={t('inspector.pnc.stop')}
        currentIds={passage.stopSignIds}
        availableIds={available.stopSign}
        onChange={(stopSignIds) => onChange({ ...passage, stopSignIds })}
      />
      <IdMultiSelect
        label={t('inspector.pnc.yield')}
        currentIds={passage.yieldIds}
        availableIds={available.yieldSign}
        onChange={(yieldIds) => onChange({ ...passage, yieldIds })}
      />
    </div>
  );
}

interface PassageGroupsSectionProps {
  groups: PassageGroup[];
  entityId: string;
  available: AvailablePassageRefs;
  onGroupsChange: (groups: PassageGroup[]) => void;
}

function PassageGroupsSection({
  groups,
  entityId,
  available,
  onGroupsChange,
}: PassageGroupsSectionProps) {
  const { t } = useTranslation();
  const updatePassage = (groupIndex: number, passageIndex: number, next: Passage) =>
    onGroupsChange(updatePassageInGroup(groups, groupIndex, passageIndex, next));
  const renameGroup = (groupIndex: number, id: string) =>
    onGroupsChange(groups.map((group, gi) => (gi === groupIndex ? { ...group, id } : group)));
  const addPassage = (groupIndex: number) => {
    const gid = groups[groupIndex]?.id;
    if (gid === undefined) return;
    onGroupsChange(addPassageToGroup(groups, gid));
  };
  const removePassage = (groupIndex: number, passageIndex: number) => {
    const group = groups[groupIndex];
    const passage = group?.passages[passageIndex];
    if (!group || !passage) return;
    onGroupsChange(removePassageFromGroup(groups, group.id, passage.id));
  };

  return (
    <Section title={t('inspector.pnc.passageGroups')}>
      {groups.length === 0 && (
        <div className="text-[10px] text-zinc-600 italic py-1">{t('inspector.pnc.noGroups')}</div>
      )}
      {groups.map((group, groupIndex) => (
        <div
          key={groupIndex}
          className="min-w-0 border border-white/10 rounded p-2 mb-2 bg-zinc-900/40"
        >
          <PassageGroupHeader
            group={group}
            entityId={entityId}
            groupIndex={groupIndex}
            onRename={(id) => renameGroup(groupIndex, id)}
            onRemove={() => onGroupsChange(removePassageGroup(groups, group.id))}
          />
          {group.passages.map((p, passageIndex) => (
            <PassageBlock
              key={passageIndex}
              passage={p}
              entityId={entityId}
              groupIndex={groupIndex}
              passageIndex={passageIndex}
              available={available}
              onChange={(next) => updatePassage(groupIndex, passageIndex, next)}
              onRemove={() => removePassage(groupIndex, passageIndex)}
            />
          ))}
          <button
            type="button"
            onClick={() => addPassage(groupIndex)}
            className="text-[10px] text-zinc-400 hover:text-cyan-300 px-2 py-0.5 rounded hover:bg-white/5 w-full text-left"
          >
            {t('inspector.pnc.addPassage')}
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onGroupsChange(addPassageGroup(groups))}
        className="text-[11px] text-zinc-300 hover:text-cyan-300 px-2 py-1 rounded hover:bg-white/5 w-full text-left border border-dashed border-white/10"
      >
        {t('inspector.pnc.addPassageGroup')}
      </button>
    </Section>
  );
}

function PassageGroupHeader({
  group,
  entityId,
  groupIndex,
  onRename,
  onRemove,
}: {
  group: PassageGroup;
  entityId: string;
  groupIndex: number;
  onRename: (id: string) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2 mb-2">
      <span className="text-[10px] font-mono text-zinc-400 shrink-0" title={group.id}>
        {t('inspector.pnc.group', { id: shortId(group.id) })}
      </span>
      <DraftTextField
        ariaLabel={t('common.id')}
        testId={`pnc-group-${groupIndex}-id`}
        syncKey={`${entityId}:${groupIndex}:group`}
        value={group.id}
        onCommit={(id) => onRename(id)}
        className="min-w-0 flex-1 rounded border border-white/10 bg-zinc-800/50 px-1 py-0.5 font-mono text-[10px] text-zinc-400 focus:border-cyan-500/50 focus:outline-none"
      />
      <span className="text-[10px] text-zinc-600">{group.passages.length}</span>
      <button
        type="button"
        onClick={onRemove}
        className="text-[11px] text-zinc-600 hover:text-red-400 px-1"
        title={t('inspector.pnc.deleteGroup')}
      >
        ×
      </button>
    </div>
  );
}

export function PNCJunctionForm({ entity }: { entity: PNCJunctionEntity }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);
  const entities = useMapStore((s) => s.entities);
  const available = useMemo(() => collectPassageRefIds(entities), [entities]);
  const setGroups = (passageGroups: PassageGroup[]) => {
    const live = useMapStore.getState().entities.get(entity.id);
    const target = live?.entityType === 'pncJunction' ? live : entity;
    updateEntity(target.id, { ...target, passageGroups });
  };

  return (
    <form className="min-w-0">
      <Section title={t('common.attributes')}>
        <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
        <Value label={t('common.vertices')} value={entity.polygon.points.length || '—'} />
        <Value label={t('common.overlaps')} value={entity.overlapIds.length || '—'} />
        <OverlapIdsField entity={entity} />
      </Section>
      <MapGeometryPointsEditor entity={entity} />
      <PassageGroupsSection
        groups={entity.passageGroups}
        entityId={entity.id}
        available={available}
        onGroupsChange={setGroups}
      />
    </form>
  );
}
