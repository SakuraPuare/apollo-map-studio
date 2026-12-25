import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  diffScenarioJson,
  diffScenarioRawExtras,
  diffScenarioSemantics,
  loadScenarioManifest,
  loadScenarioRecipe,
  loadScenarioSourceRaw,
} from './helpers/scenarioReplay';

/**
 * Verify already-exported scenario replays against their recipes (same semantic +
 * raw-extras comparison as the authoring sweep), without driving the UI again.
 *
 * Usage:
 *   RETRACE_EXPORT_DIR=/abs/or/rel/dir \
 *     PLAYWRIGHT_BASE_URL=http://127.0.0.1:4400 \
 *     pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium
 */
const exportDir = path.resolve(
  process.cwd(),
  process.env.RETRACE_EXPORT_DIR ?? '.tmp/draw-recipes/exported/scenarios',
);
const hasExports = fs.existsSync(exportDir);

test.describe('retrace exports verification', () => {
  test.skip(!hasExports, `No exported scenario directory at ${exportDir}`);

  test('every manifest scenario has an exported JSON matching its recipe', () => {
    const manifest = loadScenarioManifest();
    const failures: string[] = [];
    let verified = 0;
    for (const entry of manifest) {
      const file = path.join(exportDir, `${entry.name}.json`);
      if (!fs.existsSync(file)) {
        failures.push(`${entry.name}: missing export`);
        continue;
      }
      const recipe = loadScenarioRecipe(entry.name);
      let parsed: unknown;
      try {
        parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch (error) {
        failures.push(`${entry.name}: invalid JSON (${(error as Error).message})`);
        continue;
      }
      let sourceRaw: unknown;
      try {
        sourceRaw = loadScenarioSourceRaw(recipe);
      } catch (error) {
        failures.push(`${entry.name}: source JSON unavailable (${(error as Error).message})`);
        continue;
      }
      const semantic = diffScenarioSemantics(recipe, parsed);
      const raw = diffScenarioRawExtras(recipe, parsed);
      const json = diffScenarioJson(sourceRaw, parsed);
      if (semantic.length > 0 || raw.length > 0 || json.length > 0) {
        failures.push(
          `${entry.name}\n  json: ${json.join('; ')}\n  semantic: ${semantic.join('; ')}\n  raw: ${raw.join('; ')}`,
        );
      } else {
        verified += 1;
      }
    }
    console.log(
      `[verify-exports] dir=${exportDir} verified=${verified}/${manifest.length} failures=${failures.length}`,
    );
    if (failures.length > 0) {
      console.log(`[verify-exports] failures:\n${failures.slice(0, 30).join('\n')}`);
    }
    expect(failures, `Export verification failures:\n${failures.slice(0, 30).join('\n')}`).toEqual(
      [],
    );
    expect(verified).toBe(manifest.length);
  });
});
