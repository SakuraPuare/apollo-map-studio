import { FaChevronRight } from 'react-icons/fa6';
import { clsx } from 'clsx';

export function NodeChevron({ isInternal, isOpen }: { isInternal: boolean; isOpen: boolean }) {
  if (!isInternal) return <span className="w-3.5 shrink-0" />;

  return (
    <FaChevronRight
      className={clsx(
        'size-3.5 text-zinc-600 transition-transform shrink-0',
        isOpen && 'rotate-90',
      )}
    />
  );
}
