import { createContext, useContext } from 'react';
import type { ComponentType } from 'react';
import type { ScenarioNodeEditorProps } from './types';

export type ScenarioNodeRenderer = ComponentType<ScenarioNodeEditorProps>;

export const ScenarioNodeRendererContext = createContext<ScenarioNodeRenderer | null>(null);

export function useScenarioNodeRenderer(): ScenarioNodeRenderer {
  const renderer = useContext(ScenarioNodeRendererContext);
  if (!renderer) {
    throw new Error('ScenarioNodeRendererContext is missing a provider');
  }
  return renderer;
}
