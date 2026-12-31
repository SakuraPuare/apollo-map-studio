/**
 * Editable entity ID row for map-entity Inspector forms.
 *
 * Commits on blur / Enter (never per keystroke) so one rename = one zundo
 * history entry. The store performs atomic validation + key move + reference
 * cascade; this component only handles draft/error UX and moves the editor
 * selection to the renamed id so the Inspector stays on the entity.
 */
import { useState } from 'react';
import { useOptionalEditorActor } from '@/stores/context/EditorContext';
import { useMapStore } from '@/stores/mapStore';
import { useTranslation } from '@/i18n';
import { submitEntityIdChange } from './entityIdFieldModel';

export function EntityIdField({ entityId }: { entityId: string }) {
  const { t } = useTranslation();
  const renameEntity = useMapStore((s) => s.renameEntity);
  const actorRef = useOptionalEditorActor();
  const selectEntity = actorRef
    ? (id: string) => {
        actorRef.send({ type: 'SELECT_ENTITY', id });
      }
    : undefined;
  const [draft, setDraft] = useState(entityId);
  const [error, setError] = useState<string | null>(null);
  const [prevEntityId, setPrevEntityId] = useState(entityId);

  // Adjust state during render when the selected entity changes; an effect
  // would briefly render the previous entity's draft/error.
  if (prevEntityId !== entityId) {
    setPrevEntityId(entityId);
    setDraft(entityId);
    setError(null);
  }

  const commit = () => {
    if (draft === entityId) {
      setError(null);
      return;
    }
    const result = submitEntityIdChange(entityId, draft, {
      rename: (id, nextId) => renameEntity(id, nextId),
      select: (id) => selectEntity?.(id),
    });
    if (result.ok) {
      setDraft(result.id);
      setError(null);
    } else {
      setError(result.error ?? null);
    }
  };

  return (
    <span className="inline-flex min-w-0 w-full flex-col">
      <input
        type="text"
        value={draft}
        aria-label={t('common.id')}
        aria-invalid={error ? true : undefined}
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => {
          setDraft(event.target.value);
          if (error) setError(null);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            commit();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setDraft(entityId);
            setError(null);
          }
        }}
        className="w-full min-w-0 px-1.5 py-0.5 rounded text-[11px] font-mono bg-zinc-800/50 border border-white/10 text-zinc-200 focus:border-cyan-500/50 focus:outline-none transition-colors"
      />
      {error && (
        <span role="alert" className="mt-0.5 text-[10px] text-red-400">
          {error}
        </span>
      )}
    </span>
  );
}
