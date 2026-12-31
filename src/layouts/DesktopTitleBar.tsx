import {
  FaMinus,
  FaRegSquare,
  FaSquare,
  FaXmark,
  FaDesktop,
  FaShield,
  FaTriangleExclamation,
} from 'react-icons/fa6';
import logoUrl from '@/assets/logo.svg';
import { appBridge, isDesktopRuntime, type DesktopWindowState } from '@/api/app-bridge';
import { formatLicenseShortStatus } from '@/features/license/lib/licenseDisplay';
import { useLicenseStore } from '@/stores/licenseStore';
import { useTranslation, type TranslationKey } from '@/i18n';

interface DesktopTitleBarProps {
  windowState: DesktopWindowState | null;
}

type Translate = (key: TranslationKey) => string;

function platformLabel(platform: string | undefined, t: Translate): string {
  if (!platform) return t('layout.titlebar.platformWeb');
  if (platform === 'darwin') return t('layout.titlebar.platformMacos');
  if (platform === 'win32') return t('layout.titlebar.platformWindows');
  if (platform === 'linux') return t('layout.titlebar.platformLinux');
  return platform;
}

function LicenseChip() {
  const state = useLicenseStore((s) => s.state);
  const promptActivation = useLicenseStore((s) => s.promptActivation);
  useTranslation();
  const ok = state.canEdit;
  const Icon = ok ? FaShield : FaTriangleExclamation;

  return (
    <button
      type="button"
      onClick={() => promptActivation()}
      data-testid="license-chip"
      className={`nodrag inline-flex h-5 sm:h-6 shrink-0 items-center gap-1 sm:gap-1.5 rounded border px-1.5 sm:px-2 text-[10px] sm:text-[11px] ${
        ok
          ? 'border-border text-fg-secondary hover:bg-surface-hover hover:text-fg'
          : 'border-warning/40 bg-warning/10 text-warning hover:bg-warning/20'
      }`}
      title={state.reason}
    >
      <Icon className="size-3" />
      {formatLicenseShortStatus(state)}
    </button>
  );
}

function WindowControls({ state }: { state: DesktopWindowState }) {
  const { t } = useTranslation();
  if (state.platform === 'darwin') return <div className="w-[78px] shrink-0" />;

  const buttonClass =
    'nodrag inline-flex h-8 w-10 items-center justify-center text-fg-muted hover:bg-surface-active hover:text-fg';

  return (
    <div className="ml-2 flex h-8 items-center">
      <button
        type="button"
        className={buttonClass}
        title={t('layout.titlebar.minimize')}
        aria-label={t('layout.titlebar.minimize')}
        data-testid="window-minimize"
        onClick={() => void appBridge.minimizeWindow()}
      >
        <FaMinus className="size-3" />
      </button>
      <button
        type="button"
        className={buttonClass}
        title={state.isMaximized ? t('layout.titlebar.restore') : t('layout.titlebar.maximize')}
        aria-label={
          state.isMaximized ? t('layout.titlebar.restore') : t('layout.titlebar.maximize')
        }
        data-testid="window-maximize-toggle"
        onClick={() => void appBridge.toggleMaximizeWindow()}
      >
        {state.isMaximized ? <FaSquare className="size-3" /> : <FaRegSquare className="size-3" />}
      </button>
      <button
        type="button"
        className={`${buttonClass} hover:bg-danger/80 hover:text-danger-fg`}
        title={t('layout.titlebar.close')}
        aria-label={t('layout.titlebar.close')}
        data-testid="window-close"
        onClick={() => void appBridge.closeWindow()}
      >
        <FaXmark className="size-3.5" />
      </button>
    </div>
  );
}

export function DesktopTitleBar({ windowState }: DesktopTitleBarProps) {
  const { t } = useTranslation();
  const desktop = isDesktopRuntime();
  if (!desktop) return null;

  const platform = windowState?.platform ?? window.apolloMapStudio?.platform;
  const PlatformIcon = FaDesktop;

  return (
    <div
      className={`drag h-9 shrink-0 border-b border-border-subtle bg-bg/95 text-fg-secondary ${
        windowState?.isFocused === false ? 'opacity-80' : ''
      }`}
      data-testid="desktop-titlebar"
    >
      <div className="flex h-full min-w-0 items-center gap-2 sm:gap-3 pl-2 sm:pl-3 pr-0 overflow-hidden">
        {platform === 'darwin' ? <div className="w-[68px] shrink-0" /> : null}
        <div className="flex min-w-0 items-center gap-2">
          <img src={logoUrl} alt="" className="size-4 rounded-[3px] shrink-0" aria-hidden="true" />
          <span className="truncate text-xs font-medium tracking-wide text-fg">
            Apollo Map Studio
          </span>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2 text-[11px]">
          <span className="hidden md:inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-fg-muted">
            <PlatformIcon className="size-3" />
            {platformLabel(platform, t)}
          </span>
          {windowState?.isFullscreen ? (
            <span className="hidden sm:inline rounded border border-primary/30 bg-primary/10 px-2 py-0.5 text-primary">
              {t('layout.titlebar.fullscreen')}
            </span>
          ) : null}
        </div>

        <LicenseChip />
        {windowState ? <WindowControls state={windowState} /> : null}
      </div>
    </div>
  );
}
