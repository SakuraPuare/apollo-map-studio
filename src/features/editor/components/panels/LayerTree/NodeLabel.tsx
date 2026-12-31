import { clsx } from 'clsx';
import type { TreeNode } from './types';

export function NodeLabel({
  data,
  isGroup,
  isSection,
  isEntity,
}: {
  data: TreeNode;
  isGroup: boolean;
  isSection: boolean;
  isEntity: boolean;
}) {
  return (
    <span
      className={clsx(
        'min-w-0 flex-1 text-xs truncate',
        isGroup && 'text-fg font-medium',
        isSection && 'text-fg-secondary font-mono italic',
        isEntity && 'text-fg-secondary font-mono',
      )}
      title={isEntity ? data.entityId : data.name}
    >
      {data.name}
    </span>
  );
}
