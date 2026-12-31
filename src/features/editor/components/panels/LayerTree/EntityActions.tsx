import type { MouseEvent } from 'react';
import { Link, Trash2 } from 'lucide-react';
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
        <Link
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
        <Trash2
          className={clsx(
            'size-3',
            disabled ? 'text-fg-disabled' : 'text-fg-disabled hover:text-danger',
          )}
        />
      </button>
    </>
  );
}
