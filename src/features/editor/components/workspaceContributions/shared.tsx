import { useTranslation, type TranslationKey } from '@/i18n';

export const duplicate = { duplicate: 'ignore' } as const;

export function PanelFallback({ labelKey }: { labelKey: TranslationKey }) {
  const { t } = useTranslation();
  return (
    <div className="h-full w-full flex items-center justify-center text-xs text-zinc-500">
      {t(labelKey)}
    </div>
  );
}
