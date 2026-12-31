import type { MouseEvent } from 'react';
import { FaEye, FaEyeSlash, FaLock, FaLockOpen } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';

export function GroupActions({
  isVisible,
  isLocked,
  onVisibilityToggle,
  onLockToggle,
}: {
  isVisible: boolean;
  isLocked: boolean;
  onVisibilityToggle: (e: MouseEvent) => void;
  onLockToggle: (e: MouseEvent) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <button
        type="button"
        onClick={onVisibilityToggle}
        className="p-0.5 hover:bg-surface-active rounded"
        title={isVisible ? t('tree.hideLayer') : t('tree.showLayer')}
      >
        {isVisible ? (
          <FaEye className="size-3 text-fg-muted" />
        ) : (
          <FaEyeSlash className="size-3 text-fg-disabled" />
        )}
      </button>
      <button
        type="button"
        onClick={onLockToggle}
        className="p-0.5 hover:bg-surface-active rounded"
        title={isLocked ? t('tree.unlockLayer') : t('tree.lockLayer')}
      >
        {isLocked ? (
          <FaLock className="size-3 text-warning" />
        ) : (
          <FaLockOpen className="size-3 text-fg-disabled" />
        )}
      </button>
    </>
  );
}
