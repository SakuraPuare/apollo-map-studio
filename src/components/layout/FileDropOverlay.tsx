import { useTranslation } from '@/i18n';

/** Full-window visual affordance shown while files are dragged over the app. */
export function FileDropOverlay({ active }: { active: boolean }) {
  const { t } = useTranslation();
  if (!active) return null;

  return (
    <div
      data-testid="file-drop-overlay"
      className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-6"
    >
      <div className="rounded-lg border-2 border-dashed border-cyan-400/70 bg-zinc-950/90 px-6 py-4 text-center shadow-2xl">
        <div className="text-sm font-medium text-cyan-100">{t('layout.fileDrop.title')}</div>
        <div className="mt-1 text-xs text-zinc-400">{t('layout.fileDrop.hint')}</div>
      </div>
    </div>
  );
}
