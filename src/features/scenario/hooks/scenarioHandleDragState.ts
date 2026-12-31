/**
 * Module-level flag for an in-flight scenario obstacle drag (rotate or move).
 *
 * Selection routing reads this to avoid clearing selection on the click that
 * ends a drag. Kept outside React state so mousemove/mouseup handlers can flip
 * it synchronously without re-rendering.
 */
let scenarioHandleDragActive = false;

export function setScenarioHandleDragActive(active: boolean): void {
  scenarioHandleDragActive = active;
}

export function isScenarioHandleDragActive(): boolean {
  return scenarioHandleDragActive;
}
