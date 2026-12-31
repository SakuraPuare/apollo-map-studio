import { clsx } from 'clsx';
import {
  getSidebarViewsByPlacement,
  type SidebarViewDef,
  type SidebarViewId,
} from '@/core/workspaceViews';
import type { AppMode } from '@/stores/uiStore';
import { useTranslation } from '@/i18n';

export type ActivityTab = SidebarViewId;

interface ActivityBarProps {
  activeTab: ActivityTab;
  appMode: AppMode;
  onTabChange: (tab: ActivityTab) => void;
}

export function ActivityBar({ activeTab, appMode, onTabChange }: ActivityBarProps) {
  const { t } = useTranslation();
  const topTabs = getSidebarViewsByPlacement('top', appMode);
  const bottomTabs = getSidebarViewsByPlacement('bottom', appMode);

  return (
    <div
      className="w-10 sm:w-12 min-h-0 bg-ams-bg-base border-r border-ams-border-subtle flex flex-col items-center py-1.5 sm:py-2 shrink-0 overflow-y-auto ams-scrollbar"
      aria-label={t('layout.activityBar.aria')}
      data-testid="activity-bar"
    >
      <ActivityBarGroup tabs={topTabs} activeTab={activeTab} onTabChange={onTabChange} />
      <div className="flex-1" />
      <ActivityBarGroup tabs={bottomTabs} activeTab={activeTab} onTabChange={onTabChange} />
    </div>
  );
}

function ActivityBarGroup({
  tabs,
  activeTab,
  onTabChange,
}: {
  tabs: SidebarViewDef[];
  activeTab: ActivityTab;
  onTabChange: (tab: ActivityTab) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-1">
      {tabs.map(({ id, icon: Icon, labelKey }) => {
        const label = t(labelKey);
        return (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            title={label}
            aria-label={label}
            data-testid={`activity-${id}`}
            className={clsx(
              'relative size-9 sm:size-10 flex items-center justify-center rounded transition-colors shrink-0',
              activeTab === id
                ? 'text-ams-text-primary bg-ams-surface-active'
                : 'text-ams-text-muted hover:text-ams-text-primary hover:bg-ams-surface-hover',
            )}
          >
            {activeTab === id && (
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-5 bg-ams-accent rounded-r" />
            )}
            <Icon className="size-4 sm:size-5" />
          </button>
        );
      })}
    </div>
  );
}
