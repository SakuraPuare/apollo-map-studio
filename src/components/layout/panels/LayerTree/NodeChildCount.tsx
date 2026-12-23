import type { TreeNode } from './types';

export function NodeChildCount({ data, isCountable }: { data: TreeNode; isCountable: boolean }) {
  if (!isCountable || !data.children) return null;
  return <span className="text-[10px] font-mono text-zinc-600 px-1">{data.children.length}</span>;
}
