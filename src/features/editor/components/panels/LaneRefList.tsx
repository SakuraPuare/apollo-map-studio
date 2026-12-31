/**
 * LaneRefList — clickable list of lane IDs in the Inspector.
 *
 * Replaces the bare count ("Successors: 1") with a row of compact pills,
 * each clickable to navigate to that referenced lane. Uses the editor
 * machine's SELECT_ENTITY event so navigation goes through the same
 * codepath as a canvas click — selection state, store updates, and any
 * subsequent inspector mount all happen identically.
 */
import { clsx } from 'clsx';
import { useEditorActor } from '@/stores/context/EditorContext';
import { useMapStore } from '@/stores/mapStore';
import { laneRefDisplayLabel, selectLaneRef } from './laneRefModel';
import { useTranslation } from '@/i18n';

interface LaneRefListProps {
  ids: readonly string[];
  /** Show short prefix only (e.g. last 6 chars) to avoid wrapping the row. */
  short?: boolean;
}

export function LaneRefList({ ids, short = true }: LaneRefListProps) {
  const actorRef = useEditorActor();
  const { t } = useTranslation();

  if (!ids || ids.length === 0) {
    return <span className="text-fg-muted">{t('common.none')}</span>;
  }

  const handleClick = (id: string) => {
    selectLaneRef(id, { send: (event) => actorRef.send(event) });
  };

  return (
    <div className="flex min-w-0 flex-wrap gap-1">
      {ids.map((id) => {
        const exists = useMapStore.getState().entities.has(id);
        const display = laneRefDisplayLabel(id, short);
        return (
          <button
            key={id}
            type="button"
            onClick={() => handleClick(id)}
            disabled={!exists}
            title={id}
            className={clsx(
              'min-w-0 max-w-full truncate px-1.5 py-0.5 rounded font-mono text-[10px] leading-none',
              'border transition-colors',
              exists
                ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer'
                : 'border-border-subtle bg-surface-hover text-fg-muted cursor-not-allowed line-through',
            )}
          >
            {display}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Single-id variant — accepts a possibly-null id and renders nothing
 * special when null (the dash). Used for one-off references like
 * `junctionId`.
 */
export function LaneRef({ id }: { id: string | null | undefined }) {
  const { t } = useTranslation();
  if (!id) return <span className="text-fg-muted">{t('common.none')}</span>;
  return <LaneRefList ids={[id]} />;
}
