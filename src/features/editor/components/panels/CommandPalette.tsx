import { useEffect, useEffectEvent, useRef, useState, useCallback, useMemo } from 'react';
import { Command } from 'cmdk';
import { FaMagnifyingGlass } from 'react-icons/fa6';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  formatShortcut,
  getActionCategoryLabelKey,
  getCommandPaletteActionsForMode,
  type ActionCategory,
  type ActionDef,
  type ActionId,
} from '@/core/actions/registry';
import { useUIStore } from '@/stores/uiStore';
import { useTranslation } from '@/i18n';

// ─── Main Component ────────────────────────────────────────

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Execute action by ID — provided by ActionDispatcher */
  onExecute: (actionId: ActionId) => void;
  /** Get toggle state for toggle actions */
  getToggleState?: (actionId: ActionId) => boolean;
}

export function CommandPalette({
  open,
  onOpenChange,
  onExecute,
  getToggleState,
}: CommandPaletteProps) {
  const [search, setSearch] = useState('');
  const { t } = useTranslation();
  const appMode = useUIStore((s) => s.appMode);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo(() => getCommandPaletteActionsForMode(appMode), [appMode]);
  const grouped = useMemo(() => groupActions(actions), [actions]);
  const closePalette = useEffectEvent(() => onOpenChange(false));

  const runCommand = useCallback(
    (action: ActionDef) => {
      onExecute(action.id);
      onOpenChange(false);
      setSearch('');
    },
    [onExecute, onOpenChange],
  );

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    inputRef.current?.focus();
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePalette();
    };
    document.addEventListener('keydown', down);
    return () => {
      document.removeEventListener('keydown', down);
      if (dialog?.open) dialog.close();
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label={t('layout.commandPalette.title')}
      className="fixed inset-0 z-50 m-0 hidden h-full w-full max-h-none max-w-none items-start justify-center border-0 bg-transparent p-0 px-3 pt-[8vh] text-inherit open:flex backdrop:bg-transparent sm:px-0 sm:pt-[20vh]"
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
        aria-label={t('layout.commandPalette.close')}
      />

      <Command
        className="relative min-w-0 w-full max-w-lg bg-zinc-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden"
        data-testid="command-palette"
        loop
      >
        <div className="flex items-center border-b border-white/10 px-3 sm:px-4">
          <FaMagnifyingGlass className="size-4 shrink-0 text-zinc-500 mr-2 sm:mr-3" />
          <Command.Input
            ref={inputRef}
            value={search}
            onValueChange={setSearch}
            aria-label={t('layout.commandPalette.searchAria')}
            data-testid="command-palette-input"
            placeholder={t('layout.commandPalette.placeholder')}
            className="min-w-0 flex-1 h-12 bg-transparent text-sm text-zinc-100 placeholder-zinc-500 outline-none"
          />
          <kbd className="hidden shrink-0 px-2 py-0.5 text-[10px] font-mono text-zinc-500 bg-zinc-800 rounded sm:inline-block">
            ESC
          </kbd>
        </div>

        <ScrollArea viewportClassName="max-h-[min(300px,50dvh)]">
          <Command.List className="p-2">
            <Command.Empty className="py-6 text-center text-sm text-zinc-500">
              {t('layout.commandPalette.empty')}
            </Command.Empty>

            {grouped.map(({ category, items }) => (
              <CommandActionGroup
                key={category}
                category={category}
                items={items}
                getToggleState={getToggleState}
                onRun={runCommand}
              />
            ))}
          </Command.List>
        </ScrollArea>

        <CommandPaletteFooter />
      </Command>
    </dialog>
  );
}

function CommandPaletteFooter() {
  const { t } = useTranslation();
  return (
    <div className="hidden border-t border-white/10 px-4 py-2 items-center gap-4 text-[10px] text-zinc-600 sm:flex">
      <span>{t('layout.commandPalette.navigate')}</span>
      <span>{t('layout.commandPalette.select')}</span>
      <span>{t('layout.commandPalette.closeHint')}</span>
    </div>
  );
}

function groupActions(actions: ActionDef[]): { category: ActionCategory; items: ActionDef[] }[] {
  const groups = new Map<ActionCategory, ActionDef[]>();
  for (const action of actions) {
    const items = groups.get(action.category);
    if (items) items.push(action);
    else groups.set(action.category, [action]);
  }
  return [...groups].map(([category, items]) => ({ category, items }));
}

interface CommandActionGroupProps {
  category: ActionCategory;
  items: ActionDef[];
  getToggleState?: (actionId: ActionId) => boolean;
  onRun: (action: ActionDef) => void;
}

function CommandActionGroup({ category, items, getToggleState, onRun }: CommandActionGroupProps) {
  const { t } = useTranslation();
  const heading = t(getActionCategoryLabelKey(category));
  return (
    <Command.Group
      heading={heading}
      className="mb-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-zinc-600"
    >
      {items.map((action) => (
        <CommandActionItem
          key={action.id}
          action={action}
          group={heading}
          isChecked={action.isToggle && getToggleState?.(action.id)}
          onRun={onRun}
        />
      ))}
    </Command.Group>
  );
}

function CommandActionItem({
  action,
  group,
  isChecked,
  onRun,
}: {
  action: ActionDef;
  group: string;
  isChecked?: boolean;
  onRun: (action: ActionDef) => void;
}) {
  const { t } = useTranslation();
  const label = t(action.labelKey);
  const Icon = action.icon ?? FaMagnifyingGlass;
  return (
    // Base text-zinc-300 has no background; the cyan background only applies
    // when aria-selected, where text becomes white. Gray text never sits on
    // cyan — the rule can't reason about the state-conditional class pair.
    // react-doctor-disable-next-line react-doctor/no-gray-on-colored-background
    <Command.Item
      value={`${label} ${group}`}
      onSelect={() => onRun(action)}
      className="group flex min-w-0 items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-300 cursor-pointer aria-selected:bg-cyan-500/20 aria-selected:text-white sm:gap-3"
    >
      <Icon className="size-4 shrink-0 text-zinc-500 group-aria-selected:text-white" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {isChecked && <span className="shrink-0 text-cyan-400 text-xs">✓</span>}
      {action.shortcut && (
        <kbd className="hidden shrink-0 px-1.5 py-0.5 text-[10px] font-mono text-zinc-500 group-aria-selected:text-white bg-zinc-800 rounded sm:inline-block">
          {formatShortcut(action.shortcut)}
        </kbd>
      )}
    </Command.Item>
  );
}
