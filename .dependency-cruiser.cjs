/* global module */
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'Modules must not form dependency cycles. Break cycles by extracting shared ' +
        'types/helpers into a leaf module or inverting the dependency.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'Imports must resolve to an existing module or installed package.',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'no-orphans',
      severity: 'error',
      comment:
        'Modules must not be completely isolated (no dependencies and no dependents). ' +
        'Test suites, fixtures, the app entry and ambient type files legitimately have ' +
        'no dependents.',
      from: {
        orphan: true,
        pathNot: [
          '__tests__',
          '__fixtures__',
          '\\.(test|spec|bench)\\.(ts|tsx)$',
          '^src/test/',
          '^src/main\\.tsx$',
          '\\.d\\.ts$',
        ],
      },
      to: {},
    },
  ],
  options: {
    // Passing `src` as the CLI entry already scopes initial sources; do not set
    // includeOnly, because it filters dependencies by resolved path and would
    // drop unresolved specifiers before not-to-unresolvable can flag them.
    // External packages resolve into node_modules and are excluded; unresolved
    // specifiers keep their raw name as `resolved`, so they stay in the graph.
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)node_modules/' },
    tsConfig: { fileName: 'tsconfig.json' },
    // Also catch type-only cycles and unresolvable type imports.
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json'],
      mainFields: ['module', 'main', 'types'],
    },
  },
};
