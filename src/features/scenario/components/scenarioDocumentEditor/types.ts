import type { SchemaNode, SchemaRegistry } from '@/io/scenario/schema';

export type ScenarioPath = (string | number)[];

export interface ScenarioDocumentEditorProps {
  raw: Record<string, unknown>;
  onSetValue: (path: ScenarioPath, value: unknown) => void;
  onDeleteValue: (path: ScenarioPath) => void;
  /** 搜索过滤（匹配字段 key / 路径 / 值，子串不区分大小写）。 */
  searchQuery?: string;
  /** 对象节点默认展开的最大深度；未设置表示全部展开。 */
  defaultExpandDepth?: number;
}

export interface ScenarioEditorHandlers {
  registry: SchemaRegistry;
  onSetValue: (path: ScenarioPath, value: unknown) => void;
  onDeleteValue: (path: ScenarioPath) => void;
  searchQuery: string;
  defaultExpandDepth?: number;
  /** Field paths hidden from the form; values stay intact in raw. */
  hiddenPaths?: readonly string[];
  /** 当独立区块命中搜索时，避免通用树同时显示「无匹配字段」提示。 */
  suppressEmptySearchNotice?: boolean;
}

export interface ScenarioNodeEditorProps {
  node: SchemaNode;
  value: unknown;
  path: ScenarioPath;
  depth: number;
  handlers: ScenarioEditorHandlers;
  /** 当前字段自身命中搜索时跳过子字段过滤。 */
  showAll?: boolean;
}

export interface ScenarioTypedNodeProps<TNode extends SchemaNode> {
  node: TNode;
  value: unknown;
  path: ScenarioPath;
  handlers: ScenarioEditorHandlers;
}

export interface ScenarioContainerNodeProps<
  TNode extends SchemaNode,
> extends ScenarioTypedNodeProps<TNode> {
  depth: number;
  showAll?: boolean;
}
