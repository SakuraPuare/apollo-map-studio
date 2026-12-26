/* global console */
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

await mkdir(path.join(packageDir, 'dist'), { recursive: true });
await copyFile(
  path.join(packageDir, 'src', 'public-api.d.ts'),
  path.join(packageDir, 'dist', 'index.d.ts'),
);
console.log('[scenario-editor] wrote dist/index.d.ts');
