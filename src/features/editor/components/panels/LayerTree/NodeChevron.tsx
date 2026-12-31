import { ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';

export function NodeChevron({ isInternal, isOpen }: { isInternal: boolean; isOpen: boolean }) {
  if (!isInternal) return <span className="w-3.5 shrink-0" />;

  return (
    <ChevronRight
      className={clsx(
        'size-3.5 text-fg-disabled transition-transform shrink-0',
        isOpen && 'rotate-90',
      )}
    />
  );
}
