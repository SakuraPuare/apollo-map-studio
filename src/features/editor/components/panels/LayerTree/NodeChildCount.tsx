import type { TreeNode } from './types';

export function NodeChildCount({ data, isCountable }: { data: TreeNode; isCountable: boolean }) {
  if (!isCountable) return null;
  const count = data.childCount ?? data.children?.length;
  if (count === undefined) return null;
  return <span className="shrink-0 text-[10px] font-mono text-fg-disabled px-1">{count}</span>;
}
