import type { MouseEvent } from 'react';
import { FaLink, FaTrash } from 'react-icons/fa6';
import { clsx } from 'clsx';

export function EntityActions({
  disabled,
  onUnparent,
  onDelete,
}: {
  disabled: boolean;
  onUnparent: (e: MouseEvent) => void;
  onDelete: (e: MouseEvent) => void;
}) {
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={onUnparent}
        className={clsx('p-0.5 rounded', disabled ? 'cursor-not-allowed' : 'hover:bg-white/10')}
        title={disabled ? 'Layer is locked' : 'Detach from parent'}
      >
        <FaLink
          className={clsx(
            'size-3',
            disabled ? 'text-zinc-700' : 'text-zinc-600 hover:text-amber-400',
          )}
        />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className={clsx('p-0.5 rounded', disabled ? 'cursor-not-allowed' : 'hover:bg-red-500/20')}
        title={disabled ? 'Layer is locked' : 'Delete entity'}
      >
        <FaTrash
          className={clsx(
            'size-3',
            disabled ? 'text-zinc-700' : 'text-zinc-600 hover:text-red-400',
          )}
        />
      </button>
    </>
  );
}
