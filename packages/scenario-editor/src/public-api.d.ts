import type * as React from 'react';

/** Base map payload passed to the embedded scenario editor. */
export interface ScenarioEditorMap {
  id: string;
  name: string;
  format: 'bin' | 'txt';
  /** Raw Apollo base_map bytes (binary proto or text proto). */
  baseMap: ArrayBuffer | Uint8Array;
  /** Optional Apollo map directory (`modules/map/data/<map>`). */
  mapDir?: string;
}

/** Scenario payload passed to the embedded scenario editor. */
export interface ScenarioEditorScenario {
  name: string;
  description?: string;
  /** Raw Apollo scenario JSON object (classic or openscenario). */
  raw: unknown;
  format?: 'classic' | 'openscenario';
}

/** Payload delivered to `onSave` when the user clicks the save button. */
export interface ScenarioEditorSavePayload {
  name: string;
  description?: string;
  raw: Record<string, unknown>;
  format: 'classic' | 'openscenario';
}

export interface ScenarioEditorProps {
  /** Base map bytes to render as the read-only map background. */
  map: ScenarioEditorMap;
  /** Existing scenario to edit, or null/undefined to author a new blank one. */
  scenario?: ScenarioEditorScenario | null;
  /** Format used for a new blank scenario (default: 'openscenario'). */
  defaultFormat?: 'classic' | 'openscenario';
  /** Disable authoring and saving. */
  readOnly?: boolean;
  /** UI locale (default: detected app locale). */
  locale?: 'zh' | 'en';
  /** Called with the serialized scenario when the user saves. */
  onSave?: (p: ScenarioEditorSavePayload) => Promise<void> | void;
  /** Called whenever the editor's dirty state changes. */
  onDirtyChange?: (dirty: boolean) => void;
  className?: string;
  headerExtra?: React.ReactNode;
}

export declare function ScenarioEditor(props: ScenarioEditorProps): React.JSX.Element;
