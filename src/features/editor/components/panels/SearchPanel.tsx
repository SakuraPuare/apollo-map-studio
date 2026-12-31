import { useEffect, useMemo, useRef } from 'react';
import { FaMagnifyingGlass } from 'react-icons/fa6';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useMapStore } from '@/stores/mapStore';
import { useSidebar } from '@/stores/context/SidebarContext';
import { clsx } from 'clsx';
import { getSearchIndex, searchEntityIndex } from './panelData';
import { getEntityLabel } from '@/core/entityRegistry';
import { useTranslation } from '@/i18n';

interface SearchPanelProps {
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
}

// Fast linear scan over `entities` filtered by ID or type substring.
// The result is intentionally a flat list (no hierarchy) so the user
// can locate an entity regardless of where it sits in the layer tree.

export function SearchPanel({ selectedId, onSelect }: SearchPanelProps) {
  const { t } = useTranslation();
  const entities = useMapStore((s) => s.entities);
  const { searchQuery, setSearchQuery } = useSidebar();

  const searchIndex = useMemo(() => getSearchIndex(entities), [entities]);
  const results = useMemo(
    () => searchEntityIndex(searchIndex, searchQuery),
    [searchIndex, searchQuery],
  );

  // Focus the search box when the panel mounts — it mounts in response to the
  // user opening the Search tab, so taking focus here is expected (unlike a
  // page-load autoFocus, which the no-autofocus rule guards against).
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  let resultSummary = t('layout.search.typeToSearch');
  if (searchQuery) {
    const key = results.length === 1 ? 'layout.search.matchOne' : 'layout.search.matchMany';
    resultSummary = t(key, { count: results.length });
  }

  return (
    <div className="h-full min-w-0 flex flex-col @container">
      <div className="min-w-0 p-2 border-b border-white/[0.07] shrink-0">
        <div className="relative min-w-0">
          <FaMagnifyingGlass className="absolute left-2 top-1/2 -translate-y-1/2 size-3 text-zinc-600" />
          <input
            ref={inputRef}
            type="search"
            aria-label={t('layout.search.aria')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('layout.search.placeholder')}
            className="w-full min-w-0 bg-zinc-800/60 border border-white/[0.07] rounded pl-7 pr-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50"
          />
        </div>
        <div className="min-w-0 break-words text-[10px] text-zinc-600 mt-1 px-1">
          {resultSummary}
        </div>
      </div>
      <ScrollArea className="min-w-0 flex-1">
        {results.length === 0 ? (
          <div className="break-words p-4 text-center text-zinc-600 text-xs">
            {searchQuery ? t('layout.search.noMatches') : t('layout.search.emptyHint')}
          </div>
        ) : (
          <ul className="min-w-0 py-1">
            {results.map((r) => (
              <li key={r.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSelect?.(r.id)}
                  className={clsx(
                    'w-full min-w-0 px-3 py-1 cursor-pointer flex justify-between items-center gap-2 hover:bg-white/5',
                    selectedId === r.id && 'bg-cyan-500/15',
                  )}
                >
                  <span
                    className="min-w-0 flex-1 text-xs font-mono text-zinc-300 truncate"
                    title={r.id}
                  >
                    {r.id.length > 22 ? `…${r.id.slice(-18)}` : r.id}
                  </span>
                  <span className="max-w-[45%] shrink-0 truncate text-[10px] tracking-wider text-zinc-500">
                    {getEntityLabel(r.entityType)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
}
