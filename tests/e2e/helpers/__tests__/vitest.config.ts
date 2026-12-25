import path from 'node:path';
import { defineConfig } from 'vitest/config';

const repoRoot = path.resolve(import.meta.dirname, '../../../..');

// The app's default vitest config excludes tests/e2e (Playwright owns that tree);
// run these pure helper unit tests with:
//   pnpm exec vitest run --config tests/e2e/helpers/__tests__/vitest.config.ts
export default defineConfig({
  root: repoRoot,
  resolve: { alias: { '@': path.join(repoRoot, 'src') } },
  test: {
    include: ['tests/e2e/helpers/__tests__/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/.tmp/**'],
  },
});
