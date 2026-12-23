import type { SchemaNode, SchemaRegistry } from '@/io/scenario/schema';

export type ScenarioPath = (string | number)[];

export interface ScenarioDocumentEditorProps {
  raw: Record<string, unknown>;
  onSetValue: (path: ScenarioPath, value: unknown) => void;
  onDeleteValue: (path: ScenarioPath) => void;
}

export interface ScenarioEditorHandlers {
  registry: SchemaRegistry;
  onSetValue: (path: ScenarioPath, value: unknown) => void;
  onDeleteValue: (path: ScenarioPath) => void;
}

export interface ScenarioNodeEditorProps {
  node: SchemaNode;
  value: unknown;
  path: ScenarioPath;
  depth: number;
  handlers: ScenarioEditorHandlers;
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
}
