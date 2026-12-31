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
          ? 'border-white/10 text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
          : 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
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
    'nodrag inline-flex h-8 w-10 items-center justify-center text-zinc-500 hover:bg-white/10 hover:text-zinc-200';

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
        className={`${buttonClass} hover:bg-red-500/80 hover:text-white`}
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
      className={`drag h-9 shrink-0 border-b border-white/[0.07] bg-zinc-950/95 text-zinc-400 ${
        windowState?.isFocused === false ? 'opacity-80' : ''
      }`}
      data-testid="desktop-titlebar"
    >
      <div className="flex h-full min-w-0 items-center gap-2 sm:gap-3 pl-2 sm:pl-3 pr-0 overflow-hidden">
        {platform === 'darwin' ? <div className="w-[68px] shrink-0" /> : null}
        <div className="flex min-w-0 items-center gap-2">
          <img src={logoUrl} alt="" className="size-4 rounded-[3px] shrink-0" aria-hidden="true" />
          <span className="truncate text-xs font-medium tracking-wide text-zinc-200">
            Apollo Map Studio
          </span>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2 text-[11px]">
          <span className="hidden md:inline-flex items-center gap-1 rounded border border-white/10 px-2 py-0.5 text-zinc-500">
            <PlatformIcon className="size-3" />
            {platformLabel(platform, t)}
          </span>
          {windowState?.isFullscreen ? (
            <span className="hidden sm:inline rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-200">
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
