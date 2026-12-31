import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss, { type Plugin } from 'postcss';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const packageDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(packageDir, '../..');
const ROOT_SELECTOR = '[data-testid="apollo-scenario-editor"]';

function insideKeyframes(rule: postcss.Rule): boolean {
  let parent = rule.parent;
  while (parent) {
    if (parent.type === 'atrule' && /keyframes$/i.test(parent.name)) return true;
    parent = parent.parent;
  }
  return false;
}

function scopeSelectors(selectors: readonly string[]): string[] {
  const out: string[] = [];
  const rootOrSelf = `:is(${ROOT_SELECTOR}, ${ROOT_SELECTOR} *)`;
  for (const raw of selectors) {
    const selector = raw.trim();
    if (!selector) continue;
    let scoped: string;
    if (
      selector === ':root' ||
      selector === 'html' ||
      selector === ':host' ||
      selector === 'body'
    ) {
      scoped = ROOT_SELECTOR;
    } else if (
      selector.startsWith(ROOT_SELECTOR) ||
      selector.startsWith('.apollo-scenario-editor')
    ) {
      scoped = selector;
    } else if (selector.startsWith('.')) {
      // Class selectors (Tailwind utilities, component classes) may target the root
      // element itself as well as any descendant of it.
      scoped = `${rootOrSelf}${selector}`;
    } else {
      scoped = `${ROOT_SELECTOR} ${selector}`;
    }
    if (!out.includes(scoped)) out.push(scoped);
  }
  return out;
}

const scopeCssPlugin: Plugin = {
  postcssPlugin: 'apollo-map-studio:scope-scenario-editor-css',
  Once(root) {
    root.walkRules((rule) => {
      if (insideKeyframes(rule)) return;
      const scoped = scopeSelectors(rule.selectors);
      if (scoped.length > 0) rule.selectors = scoped;
    });
    // Unlayered host styles (e.g. a global `button { ... }` in the host app)
    // beat any @layer rule regardless of specificity. Flatten the Tailwind
    // layers so our scoped selectors win by specificity inside the editor.
    root.walkAtRules('layer', (atRule) => {
      if (atRule.nodes && atRule.nodes.length > 0) atRule.replaceWith(...atRule.nodes);
      else atRule.remove();
    });
  },
};

function fixCssAssetNamePlugin(): Plugin {
  return {
    name: 'apollo-map-studio:scenario-editor-css-assets',
    apply: 'build',
    async closeBundle() {
      const outFile = path.join(packageDir, 'dist', 'style.css');
      let source: string;
      try {
        source = await readFile(outFile, 'utf8');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
        throw error;
      }
      const result = await postcss([scopeCssPlugin]).process(source, {
        from: outFile,
        to: outFile,
      });
      await writeFile(outFile, result.css, 'utf8');
      console.log(`[scenario-editor] scoped dist/style.css under ${ROOT_SELECTOR}`);
    },
  };
}

export default defineConfig({
  // Relative asset URLs: emitted worker references become
  // `new URL("assets/...", import.meta.url)`, which resolves against this
  // package chunk when the host bundles it (and lets host Vite copy assets).
  base: './',
  // Root must be the repo root: app modules use root-absolute
  // `import.meta.glob('/src/proto/**/*.proto')`, which Vite resolves against
  // its configured root.
  root: repoRoot,
  publicDir: false,
  plugins: [react(), tailwindcss(), fixCssAssetNamePlugin()],
  resolve: {
    alias: [
      {
        // @xstate/react's selector hook pulls the CJS shim which calls
        // require("react"); point it at our ESM shim over React 19's built-in.
        find: /^use-sync-external-store\/shim\/with-selector$/,
        replacement: path.resolve(packageDir, 'src/vendor/useSyncExternalStoreWithSelector.ts'),
      },
      {
        find: /^use-sync-external-store\/shim$/,
        replacement: path.resolve(packageDir, 'src/vendor/useSyncExternalStoreShim.ts'),
      },
      { find: '@', replacement: path.resolve(repoRoot, 'src') },
    ],
    dedupe: ['react', 'react-dom'],
  },
  define: {
    // Library builds do not replace NODE_ENV automatically; bundled immer/xstate
    // read `process.env.NODE_ENV` at runtime and would throw in a browser.
    'process.env.NODE_ENV': JSON.stringify('production'),
    'import.meta.env.VITE_APOLLO_ELECTRON_E2E': JSON.stringify(''),
    'import.meta.env.VITE_REACT_SCAN': JSON.stringify(''),
    'import.meta.env.VITE_WHY_DID_YOU_RENDER': JSON.stringify(''),
    'import.meta.env.VITE_AMS_WEB_TRIAL_DAYS': 'undefined',
    'import.meta.env.VITE_AMS_WEB_LICENSE_ENDPOINT': 'undefined',
  },
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    outDir: path.resolve(packageDir, 'dist'),
    emptyOutDir: true,
    cssCodeSplit: false,
    sourcemap: false,
    lib: {
      entry: path.resolve(packageDir, 'src/index.ts'),
      name: 'ApolloScenarioEditor',
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rollupOptions: {
      external: (id) =>
        id === 'react' ||
        id === 'react-dom' ||
        id.startsWith('react/') ||
        id.startsWith('react-dom/'),
      output: {
        entryFileNames: 'index.js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo as { names?: string[]; name?: string };
          const name = info.names?.[0] ?? info.name ?? '';
          if (name.endsWith('.css')) return 'style.css';
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
