import type { MouseEvent } from 'react';
import { FaLink, FaTrash } from 'react-icons/fa6';
import { clsx } from 'clsx';
import { useTranslation } from '@/i18n';

export function EntityActions({
  disabled,
  onUnparent,
  onDelete,
}: {
  disabled: boolean;
  onUnparent: (e: MouseEvent) => void;
  onDelete: (e: MouseEvent) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={onUnparent}
        className={clsx(
          'p-0.5 rounded',
          disabled ? 'cursor-not-allowed' : 'hover:bg-surface-active',
        )}
        title={disabled ? t('tree.layerLocked') : t('tree.detachFromParent')}
      >
        <FaLink
          className={clsx(
            'size-3',
            disabled ? 'text-fg-disabled' : 'text-fg-disabled hover:text-warning',
          )}
        />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className={clsx('p-0.5 rounded', disabled ? 'cursor-not-allowed' : 'hover:bg-danger/20')}
        title={disabled ? t('tree.layerLocked') : t('tree.deleteEntity')}
      >
        <FaTrash
          className={clsx(
            'size-3',
            disabled ? 'text-fg-disabled' : 'text-fg-disabled hover:text-danger',
          )}
        />
      </button>
    </>
  );
}
