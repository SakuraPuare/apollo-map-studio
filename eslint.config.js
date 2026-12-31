// ESLint 9 flat config for Apollo Map Studio.
// Philosophy: type-aware linting is deliberately OFF — too slow in a
// geometry-heavy codebase, and `tsc --noEmit` already runs in CI. ESLint's
// job here is limited to React hooks correctness + idiomatic TS + basic
// bug-catching. Prettier handles formatting as a separate pipeline.

import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import reactYouMightNotNeedAnEffect from 'eslint-plugin-react-you-might-not-need-an-effect';
import prettierConfig from 'eslint-config-prettier';
import globals from 'globals';

const FAST_REFRESH_ALLOWED_EXPORTS = [
  'EditorContext',
  'SidebarContext',
  'diffLaneFormAgainstEntity',
  'laneFormValuesFromEntity',
  'makeSidebarPanel',
  'shouldPersistLaneForm',
  'useEditorActor',
  'useSidebar',
];

export default tseslint.config(
  {
    ignores: [
      'dist',
      '**/dist',
      'dist-electron',
      'packages/*/dist',
      'packages/*/node_modules',
      'dist-packages',
      'docs/.vitepress/dist',
      'docs/.vitepress/cache',
      'docs/.vitepress/*.timestamp-*',
      'release',
      'node_modules',
      '.tmp',
      '.github',
      'src/proto/**',
      '.husky',
      'pnpm-lock.yaml',
      '.claude/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'react-you-might-not-need-an-effect': reactYouMightNotNeedAnEffect,
    },
    rules: {
      // React 19 — no need to import React. Hooks are the one thing we
      // want locked down.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',

      // React docs: "You Might Not Need an Effect". Every rule is an error so
      // unnecessary derived state / event-as-effect / store subscriptions are a
      // regression gate instead of advisory noise.
      ...reactYouMightNotNeedAnEffect.configs.strict.rules,

      // Fast refresh: only named-export components from files that
      // Dockview discovers.
      'react-refresh/only-export-components': [
        'warn',
        {
          allowConstantExport: true,
          // Stable public helpers intentionally co-located with their providers
          // or component entry points. Keep the exception centralized instead of
          // scattering react-refresh disables across source files.
          allowExportNames: FAST_REFRESH_ALLOWED_EXPORTS,
        },
      ],

      // TypeScript ergonomics — off for things tsc already catches.
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-empty-object-type': 'off',

      // ── AI-friendly size & complexity caps ──────────────────────────
      // 小文件/小函数 = AI agent 能把整个单元装进上下文做局部推理。
      // 超出阈值通常意味着模块责任不单一——拆成兄弟子目录（参考
      // WorkspaceLayout/、mapEventRouter/、mapLibreInit/ 三处既有模式）。
      'max-lines': ['warn', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': [
        'warn',
        { max: 80, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
      complexity: ['warn', 15],
      'max-depth': ['warn', 4],
      'max-params': ['warn', 5],

      // ── 类型/导入卫生 ───────────────────────────────────────────────
      '@typescript-eslint/consistent-type-imports': [
        'warn',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      // 禁掉 `as unknown as X`——AI 卡住时最爱的"让 TS 闭嘴"模式。
      // 强制走类型化访问器/类型守卫/`in` 收敛（参考 2026-04 _source 清理）。
      'no-restricted-syntax': [
        'error',
        {
          selector: "TSAsExpression > TSAsExpression[typeAnnotation.type='TSUnknownKeyword']",
          message:
            'Avoid `as unknown as X`. Use a typed accessor, type guard, or `in` narrowing — see src/types/apollo.ts getSource/getSourceRect.',
        },
      ],
      // 深相对路径 (`../../../`) 文件一移就断，AI 还得数点。强制用 `@/`。
      'no-restricted-imports': [
        'warn',
        {
          patterns: [
            {
              group: ['../../../*', '../../../../*'],
              message: 'Use the `@/` path alias instead of deep relative imports.',
            },
          ],
        },
      ],

      // Plain JS rules we actively use.
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-debugger': 'warn',
      'prefer-const': 'warn',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-template': 'warn',
      'object-shorthand': ['warn', 'always'],
    },
  },
  // 类型定义文件（discriminated union/schema 镜像）天然偏长，
  // 拆开会割裂联合体反而让 AI 导航更糟。豁免行数上限。
  {
    files: ['src/types/**/*.ts', 'src/proto/**/*.ts'],
    rules: { 'max-lines': 'off' },
  },
  // VitePress sidebars are static navigation data. Keep docs/.vitepress/config.ts
  // thin and exempt the data table itself from the logic-oriented file cap.
  {
    files: ['docs/.vitepress/sidebars.ts'],
    rules: { 'max-lines': 'off' },
  },
  {
    // Architecture boundary: core/ is the domain layer and must stay
    // independent of UI/store layers. Tests may import fixtures freely.
    files: ['src/core/**/*.{ts,tsx}'],
    ignores: ['src/core/**/__tests__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/stores', '@/stores/*'],
              message: 'core/ must not import stores/. Keep domain logic pure.',
            },
            {
              group: ['@/components', '@/components/*', '@/layouts', '@/layouts/*'],
              message: 'core/ must not import UI components/layouts/. Move UI wiring to features.',
            },
            {
              group: ['../../../*', '../../../../*'],
              message: 'Use the `@/` path alias instead of deep relative imports.',
            },
          ],
        },
      ],
    },
  },
  {
    // Architecture boundary: io/ owns codecs/ports/adapters. Store and UI
    // orchestration belongs in src/application/.
    files: ['src/io/**/*.{ts,tsx}'],
    ignores: ['src/io/**/__tests__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/stores', '@/stores/*'],
              message: 'io/ must not import stores/. Use an application controller.',
            },
            {
              group: [
                '@/components',
                '@/components/*',
                '@/layouts',
                '@/layouts/*',
                '@/features',
                '@/features/*',
              ],
              message: 'io/ must not import UI layers. Use an application controller.',
            },
            {
              group: ['../../../*', '../../../../*'],
              message: 'Use the `@/` path alias instead of deep relative imports.',
            },
          ],
        },
      ],
    },
  },
  {
    // Playwright specs and fixtures: the `use` fixture callback and
    // empty-object destructuring are Playwright API, not React, so the
    // hook and restricted-syntax caps do not apply here.
    files: ['tests/e2e/**/*.ts', 'e2e/**/*.ts', 'electron-e2e/**/*.ts'],
    rules: {
      'react-hooks/rules-of-hooks': 'off',
      'react-refresh/only-export-components': 'off',
      'no-empty-pattern': 'off',
      'max-params': 'off',
      'no-restricted-syntax': 'off',
    },
  },
  // WorkspaceLayout is the application shell: it wires global stores,
  // Dockview state, shortcuts, dialogs, and top-level chrome in one place.
  // Splitting this component only to satisfy the generic function cap creates
  // prop plumbing without improving ownership, so keep the cap scoped.
  {
    files: ['src/layouts/WorkspaceLayout.tsx'],
    rules: {
      'max-lines-per-function': ['warn', { max: 140, skipBlankLines: true, skipComments: true }],
    },
  },
  // Workspace contribution modules intentionally export registration metadata
  // next to the registrar function. They are plugin descriptors, not refreshable
  // component modules.
  {
    files: ['src/features/editor/components/workspaceContributions/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
  // Existing domain-heavy modules exceed the generic AI-size heuristics in
  // targeted ways. Keep the global caps strict and scope larger thresholds to
  // the current ownership units instead of disabling the rules repo-wide.
  {
    files: ['src/features/editor/components/panels/InspectorForms/ScenarioObstacleForm.tsx'],
    rules: {
      'max-lines-per-function': ['warn', { max: 90, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/features/editor/components/panels/LayerTree.tsx'],
    rules: {
      'max-lines-per-function': ['warn', { max: 100, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/core/geometry/snap.ts'],
    rules: {
      'max-lines': ['warn', { max: 520, skipBlankLines: true, skipComments: true }],
      complexity: ['warn', 20],
    },
  },
  {
    files: ['src/features/map/hooks/mapEventRouter/selectionDrag.ts'],
    rules: {
      complexity: ['warn', 20],
    },
  },
  {
    files: ['src/features/map/hooks/useColdLayer.ts'],
    rules: {
      'max-lines': ['warn', { max: 420, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/io/apolloIOBridge.ts'],
    rules: {
      'max-params': ['warn', 6],
    },
  },
  {
    files: ['src/io/proto/apolloGeoJson.ts'],
    rules: {
      complexity: ['warn', 24],
    },
  },
  {
    files: ['src/io/proto/entityBridge/laneRoad.ts'],
    rules: {
      complexity: ['warn', 30],
    },
  },
  {
    files: ['src/io/scenario/parse.ts'],
    rules: {
      'max-lines': ['warn', { max: 540, skipBlankLines: true, skipComments: true }],
      complexity: ['warn', 30],
    },
  },
  {
    files: ['src/io/scenario/serialize.ts'],
    rules: {
      'max-lines': ['warn', { max: 860, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/stores/scenarioStore.ts'],
    rules: {
      'max-lines-per-function': ['warn', { max: 110, skipBlankLines: true, skipComments: true }],
    },
  },
  // Test files get laxer rules.
  {
    files: [
      '**/*.test.ts',
      '**/*.test.tsx',
      '**/*.spec.ts',
      '**/*.spec.tsx',
      '**/__tests__/**',
      'tests/e2e/**/*.ts',
    ],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'no-console': 'off',
      'max-lines': ['warn', { max: 1500, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': 'off',
      complexity: 'off',
      'max-depth': 'off',
    },
  },
  // editorMachine.ts carries a deliberate @ts-nocheck while the XState 5
  // generic inference bugs land upstream. TODO: remove with Phase 5 TS strict
  // sweep and migrate to the typed setup({}).createMachine(...) pattern.
  {
    files: ['src/core/fsm/editorMachine.ts'],
    rules: {
      '@typescript-eslint/ban-ts-comment': 'off',
    },
  },
  // Workers have a different global set.
  {
    files: ['**/*.worker.ts'],
    languageOptions: {
      globals: {
        ...globals.worker,
      },
    },
  },
  // Node CLI scripts (CI utilities and local tools) need node globals.
  {
    files: ['scripts/**/*.{js,mjs,cjs}', 'tools/**/*.{js,mjs,cjs}'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
  // Must come last — turns off rules that conflict with Prettier.
  prettierConfig,
);
