import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import accessGuard from 'access-guard/vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { createServer as createVitePressServer } from 'vitepress';

const ACCESS_GUARD_BLOCKLIST = ['daohu527', 'wheelos-tools', 'wheelos'];

const VENDOR_CHUNK_GROUPS: Record<string, string[]> = {
  'vendor-react': ['react', 'react-dom', 'scheduler', 'use-sync-external-store'],
  'vendor-map': [
    'maplibre-gl',
    '@maplibre/',
    '@mapbox/',
    'earcut',
    'gl-matrix',
    'kdbush',
    'murmurhash-js',
    'pbf',
    'potpack',
    'quickselect',
    'tinyqueue',
  ],
  'vendor-dockview': ['dockview', 'dockview-react'],
  'vendor-state': ['zustand', 'zundo', 'immer', 'xstate', '@xstate/react'],
  'vendor-forms': ['react-hook-form', '@hookform/resolvers', 'zod'],
  'vendor-tree': ['react-arborist'],
  'vendor-ui': ['@radix-ui/', 'cmdk', 'lucide-react'],
};

function getNodeModulePackageName(id: string) {
  const normalizedId = id.split(path.sep).join('/');
  const lastNodeModulesIndex = normalizedId.lastIndexOf('/node_modules/');

  if (lastNodeModulesIndex === -1) {
    return null;
  }

  let packagePath = normalizedId.slice(lastNodeModulesIndex + '/node_modules/'.length);
  const nestedNodeModulesIndex = packagePath.lastIndexOf('/node_modules/');

  if (nestedNodeModulesIndex !== -1) {
    packagePath = packagePath.slice(nestedNodeModulesIndex + '/node_modules/'.length);
  }

  const segments = packagePath.split('/');

  if (segments[0]?.startsWith('@')) {
    return segments.slice(0, 2).join('/');
  }

  return segments[0] ?? null;
}

function getVendorChunkName(id: string) {
  const packageName = getNodeModulePackageName(id);

  if (!packageName) {
    return undefined;
  }

  for (const [chunkName, packagePatterns] of Object.entries(VENDOR_CHUNK_GROUPS)) {
    if (
      packagePatterns.some((pattern) => packageName === pattern || packageName.startsWith(pattern))
    ) {
      return chunkName;
    }
  }

  return packageName.startsWith('@') ? 'vendor-scoped' : 'vendor-misc';
}

const DOCS_BASE = '/docs/';

function vitePressDocsDevPlugin(): Plugin {
  let docsServer: Awaited<ReturnType<typeof createVitePressServer>> | undefined;

  return {
    name: 'apollo-map-studio:vitepress-docs-dev',
    apply: 'serve',
    async configureServer(server) {
      docsServer = await createVitePressServer('docs', {
        base: DOCS_BASE,
        middlewareMode: server.httpServer ? { server: server.httpServer } : true,
        hmr: server.httpServer ? { server: server.httpServer, path: '/docs-hmr' } : false,
      });

      server.middlewares.use((req, res, next) => {
        const requestUrl = req.url ?? '/';

        if (requestUrl === '/docs' || requestUrl.startsWith(DOCS_BASE)) {
          docsServer?.middlewares(req, res, next);
          return;
        }

        next();
      });

      server.httpServer?.once('close', () => {
        void docsServer?.close();
      });
    },
  };
}

function shouldAttachDocsDevServer(mode: string): boolean {
  return mode !== 'test' && mode !== 'benchmark';
}

function isDevDiagnosticsEnabled(
  command: string,
  mode: string,
  env: Record<string, string>,
  flag: string,
) {
  // Diagnostics are strictly opt-in: only `vite` dev serve with the matching
  // VITE_* flag (never builds, Vitest or benchmarks).
  return (
    command === 'serve' &&
    mode !== 'test' &&
    mode !== 'benchmark' &&
    (env[flag] ?? process.env[flag]) === '1'
  );
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_');
  // why-did-you-render v10 needs the automatic JSX runtime to resolve through
  // its wrapper so function components are patched (`dev:wdyr`).
  const wdyrJsxRuntime = isDevDiagnosticsEnabled(command, mode, env, 'VITE_WHY_DID_YOU_RENDER');
  // Pre-bundle wdyr so the first dev load does not trigger an on-demand
  // dependency optimization reload mid-session.
  const optimizeDepsInclude = wdyrJsxRuntime
    ? [
        '@welldone-software/why-did-you-render',
        '@welldone-software/why-did-you-render/jsx-dev-runtime',
      ]
    : [];

  return {
    plugins: [
      shouldAttachDocsDevServer(mode) ? vitePressDocsDevPlugin() : null,
      accessGuard({ blocklist: ACCESS_GUARD_BLOCKLIST }),
      react(
        wdyrJsxRuntime ? { jsxImportSource: '@welldone-software/why-did-you-render' } : undefined,
      ),
      tailwindcss(),
    ].filter((plugin): plugin is Plugin => Boolean(plugin)),
    ...(optimizeDepsInclude.length > 0 ? { optimizeDeps: { include: optimizeDepsInclude } } : {}),
    base: './',
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    test: {
      setupFiles: ['src/test/setup.ts'],
      server: {
        deps: {
          // @apollo-frontend packages ship extensionless/directory relative ESM
          // imports (`export * from './utils'`), which Node's ESM resolver
          // rejects when Vitest externalizes them. Inline them so Vite resolves.
          inline: ['@apollo-frontend/map-geo', '@apollo-frontend/ui'],
        },
      },
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/dist-electron/**',
        '**/.tmp/**',
        '**/e2e/**',
        '**/tests/e2e/**',
        '**/electron-e2e/**',
        '**/electron/**/*.test.cts',
        '**/electron/**/*.spec.cts',
      ],
    },
    build: {
      // `maplibre-gl` is shipped as a prebuilt monolithic bundle, so once it's
      // isolated into its own vendor chunk there is no finer-grained split left
      // for the bundler to perform inside that package.
      chunkSizeWarningLimit: 1200,
      rolldownOptions: {
        output: {
          // Keep heavy dependencies out of the main entry chunk so the bundle
          // can load in smaller parallel pieces and stay below Vite's warning limit.
          manualChunks(id) {
            if (!id.includes('node_modules')) {
              return undefined;
            }

            return getVendorChunkName(id);
          },
        },
      },
    },
  };
});
