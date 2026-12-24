import { memo, useEffect, useRef, useState } from 'react';
import { FaXmark } from 'react-icons/fa6';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTranslation } from '@/i18n';
import { getEnumLabel } from '@/lib/enumLabels';
import { cn } from '@/lib/utils';
import { useSettingsStore } from '@/store/settingsStore';
import { registerBuiltinSettingsTabs } from './builtinSettingsTabs';
import {
  getSettingsTabs,
  type ActionSettingEntryDef,
  type BooleanSettingEntryDef,
  type NumberSettingEntryDef,
  type SelectSettingEntryDef,
  type SettingsEntryDef,
  type SettingsSectionDef,
  type SettingsStoreSnapshot,
  type SettingsTabDef,
} from './settingsRegistry';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
}

function formatDraft(entry: NumberSettingEntryDef, value: number): string {
  return entry.format?.(value) ?? String(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function buildInitialDrafts(tabs: readonly SettingsTabDef[], settings: SettingsStoreSnapshot) {
  const drafts: Record<string, string> = {};
  for (const tab of tabs) {
    for (const section of tab.sections) {
      for (const entry of section.entries) {
        if (entry.kind !== 'number') continue;
        drafts[entry.id] = formatDraft(entry, entry.value(settings));
      }
    }
  }
  return drafts;
}

function NumInput({
  id,
  value,
  onChange,
  min,
  max,
  step = 1,
  onCommit,
  onReset,
  ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  step?: number;
  onCommit: (value: number) => void;
  onReset: () => void;
  ariaLabel?: string;
}) {
  const commit = () => {
    const n = Number(value);
    if (Number.isFinite(n)) onCommit(clamp(n, min, max));
    else onReset();
  };

  return (
    <input
      id={id}
      aria-label={ariaLabel}
      type="number"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
      }}
      className="h-7 w-full rounded border border-white/10 bg-zinc-800/50 px-2 text-xs text-zinc-200 outline-none transition-colors focus:border-cyan-500/50"
    />
  );
}

const TabButton = memo(function TabButton({
  tab,
  active,
  onSelect,
}: {
  tab: SettingsTabDef;
  active: boolean;
  onSelect: (tabId: string) => void;
}) {
  const { t } = useTranslation();
  const Icon = tab.icon;
  return (
    <button
      type="button"
      onClick={() => onSelect(tab.id)}
      className={cn(
        'flex h-9 w-auto shrink-0 items-center gap-2 whitespace-nowrap rounded px-3 text-left text-xs transition-colors sm:w-full sm:shrink',
        active
          ? 'bg-cyan-500/15 text-cyan-200'
          : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-200',
      )}
    >
      <Icon className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate">{t(tab.labelKey)}</span>
    </button>
  );
});

function SettingsSection({
  section,
  drafts,
  setDraft,
  settings,
}: {
  section: SettingsSectionDef;
  drafts: Record<string, string>;
  setDraft: (key: string, value: string) => void;
  settings: SettingsStoreSnapshot;
}) {
  const { t } = useTranslation();
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          {t(section.titleKey)}
        </h3>
        {section.noteKey && <span className="text-[10px] text-zinc-600">{t(section.noteKey)}</span>}
      </div>
      <div className="space-y-3">{section.entries.map((entry) => renderEntry(entry))}</div>
    </section>
  );

  function renderEntry(entry: SettingsEntryDef) {
    if (entry.kind === 'number') {
      return (
        <NumberSetting
          key={entry.id}
          entry={entry}
          draftValue={drafts[entry.id] ?? formatDraft(entry, entry.value(settings))}
          setDraft={setDraft}
          settings={settings}
        />
      );
    }
    if (entry.kind === 'boolean') {
      return <BooleanSetting key={entry.id} entry={entry} settings={settings} />;
    }
    if (entry.kind === 'select') {
      return <SelectSetting key={entry.id} entry={entry} settings={settings} />;
    }
    return <ActionSetting key={entry.id} entry={entry} />;
  }
}

function NumberSetting({
  entry,
  draftValue,
  setDraft,
  settings,
}: {
  entry: NumberSettingEntryDef;
  draftValue: string;
  setDraft: (key: string, value: string) => void;
  settings: SettingsStoreSnapshot;
}) {
  const { t } = useTranslation();
  const draftKey = entry.id;
  const currentValue = entry.value(settings);
  const label = t(entry.labelKey);
  const rangeLabel = entry.rangeLabelKey
    ? t(entry.rangeLabelKey)
    : t('settings.range', { min: entry.min, max: entry.max });

  if (entry.slider) {
    return (
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[minmax(7rem,0.9fr)_minmax(8rem,1fr)] sm:items-start sm:gap-3">
        <label htmlFor={`setting-${entry.id}`} className="text-xs text-zinc-400 sm:pt-1.5">
          {label}
        </label>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <input
              id={`setting-${entry.id}`}
              type="range"
              aria-label={label}
              min={entry.min}
              max={entry.max}
              step={entry.step ?? 1}
              value={currentValue}
              onChange={(event) => entry.commit(settings, Number(event.target.value))}
              className="h-7 min-w-0 flex-1 accent-cyan-500"
            />
            <span
              className="w-11 shrink-0 text-right font-mono text-[11px] text-zinc-300"
              data-testid={`setting-${entry.id}-value`}
            >
              {entry.format ? entry.format(currentValue) : currentValue}
            </span>
          </div>
          <p className="mt-1 text-[10px] text-zinc-600">{rangeLabel}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[minmax(7rem,0.9fr)_minmax(8rem,1fr)] sm:items-start sm:gap-3">
      <label htmlFor={`setting-${entry.id}`} className="text-xs text-zinc-400 sm:pt-1.5">
        {label}
      </label>
      <div className="min-w-0">
        <NumInput
          id={`setting-${entry.id}`}
          ariaLabel={label}
          value={draftValue}
          onChange={(value) => setDraft(draftKey, value)}
          min={entry.min}
          max={entry.max}
          step={entry.step}
          onCommit={(value) => {
            entry.commit(settings, value);
            const nextSettings = useSettingsStore.getState();
            setDraft(draftKey, formatDraft(entry, entry.value(nextSettings)));
          }}
          onReset={() => setDraft(draftKey, formatDraft(entry, currentValue))}
        />
        <p className="mt-1 text-[10px] text-zinc-600">{rangeLabel}</p>
      </div>
    </div>
  );
}

function BooleanSetting({
  entry,
  settings,
}: {
  entry: BooleanSettingEntryDef;
  settings: SettingsStoreSnapshot;
}) {
  const { t } = useTranslation();
  const checked = entry.value(settings);
  const label = t(entry.labelKey);
  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[minmax(7rem,0.9fr)_minmax(8rem,1fr)] sm:items-center sm:gap-3">
      <label htmlFor={`setting-${entry.id}`} className="text-xs text-zinc-400">
        {label}
      </label>
      <input
        id={`setting-${entry.id}`}
        type="checkbox"
        aria-label={label}
        checked={checked}
        onChange={(event) => entry.commit(settings, event.target.checked)}
        className="size-4 accent-cyan-500"
      />
    </div>
  );
}

function SelectSetting({
  entry,
  settings,
}: {
  entry: SelectSettingEntryDef;
  settings: SettingsStoreSnapshot;
}) {
  const { t } = useTranslation();
  const hint = entry.hint?.(settings) ?? null;
  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[minmax(7rem,0.9fr)_minmax(8rem,1fr)] sm:items-start sm:gap-3">
      <label htmlFor={`setting-${entry.id}`} className="text-xs text-zinc-400 sm:pt-1.5">
        {t(entry.labelKey)}
      </label>
      <div className="min-w-0">
        <select
          id={`setting-${entry.id}`}
          value={entry.value(settings)}
          onChange={(event) => entry.commit(settings, event.target.value)}
          className="h-7 w-full rounded border border-white/10 bg-zinc-800/50 px-2 text-xs text-zinc-200 outline-none transition-colors focus:border-cyan-500/50"
        >
          {entry.options.map((option) => (
            <option key={option.value} value={option.value} className="bg-zinc-900">
              {option.labelKey
                ? t(option.labelKey)
                : entry.enumCategory
                  ? getEnumLabel(entry.enumCategory, option.value)
                  : (option.label ?? option.value)}
            </option>
          ))}
        </select>
        {hint && (
          <p
            className="mt-1 text-[10px] leading-snug text-zinc-500"
            data-testid={`setting-${entry.id}-hint`}
          >
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

const ActionSetting = memo(function ActionSetting({ entry }: { entry: ActionSettingEntryDef }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={entry.run}
      className={cn(
        'rounded border px-3 py-1.5 text-xs transition-colors',
        entry.tone === 'danger'
          ? 'border-red-400/20 bg-red-500/10 text-red-200 hover:bg-red-500/15'
          : 'border-white/10 bg-zinc-800/50 text-zinc-400 hover:bg-zinc-700/50 hover:text-zinc-200',
      )}
    >
      {t(entry.labelKey)}
    </button>
  );
});

const SettingsPanelHeader = memo(function SettingsPanelHeader({
  label,
  onClose,
}: {
  label: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 sm:px-5">
      <div className="min-w-0">
        <h2 className="truncate text-sm font-medium text-zinc-200">{label}</h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="rounded p-1 text-zinc-500 transition-colors hover:bg-white/10 hover:text-zinc-300"
        aria-label={t('settings.close')}
      >
        <FaXmark className="size-4" />
      </button>
    </div>
  );
});

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  // WorkspaceLayout keeps this mounted and passes `open`; the body mounts fresh
  // per open so drafts/tab state initialize once without re-seed effects.
  if (!open) return null;
  return <SettingsPanelBody onClose={onClose} />;
}

function SettingsPanelBody({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [tabs] = useState(() => {
    registerBuiltinSettingsTabs();
    return getSettingsTabs();
  });
  const settings = useSettingsStore();
  const [activeTabId, setActiveTabId] = useState(() => tabs[0]?.id ?? '');
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    buildInitialDrafts(tabs, settings),
  );
  const dialogRef = useRef<HTMLDialogElement>(null);

  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  if (!activeTab) return null;

  const setDraft = (key: string, value: string) => {
    setDrafts((current) => ({ ...current, [key]: value }));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-dialog-title"
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label={t('settings.dismiss')}
      />
      <div className="relative grid h-[min(34rem,88dvh)] w-[min(44rem,calc(100vw-1rem))] grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-xl border border-white/10 bg-zinc-900 shadow-2xl sm:grid-cols-[10rem_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-white/10 bg-zinc-950/40 px-2 py-3 sm:border-r sm:border-b-0">
          <div
            id="settings-dialog-title"
            className="mb-2 px-2 text-sm font-medium text-zinc-200 sm:mb-3"
          >
            {t('settings.title')}
          </div>
          <div className="flex gap-1 overflow-x-auto pb-1 sm:block sm:space-y-1 sm:overflow-visible sm:pb-0">
            {tabs.map((tab) => (
              <TabButton
                key={tab.id}
                tab={tab}
                active={tab.id === activeTab.id}
                onSelect={setActiveTabId}
              />
            ))}
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-col">
          <SettingsPanelHeader label={t(activeTab.labelKey)} onClose={onClose} />

          <ScrollArea
            className="min-h-0 flex-1"
            viewportClassName="px-3 py-3 sm:px-5 sm:py-4"
          >
            <div className="space-y-5 sm:space-y-6">
              {activeTab.sections.map((section) => (
                <SettingsSection
                  key={section.id}
                  section={section}
                  drafts={drafts}
                  setDraft={setDraft}
                  settings={settings}
                />
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>
    </dialog>
  );
}
