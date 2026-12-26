// Opt-in render overlay via `pnpm dev:scan`. The dynamic import is required
// (not runtime-selected coupling): a static import would ship `react-scan`
// (and bippy/react-grab) in the production bundle, while this branch is
// statically dead when `import.meta.env.DEV` is false and dropped by the build.
if (import.meta.env.DEV && import.meta.env.VITE_REACT_SCAN === '1') {
  const { scan } = await import('react-scan');
  scan({ enabled: true, log: false });
}
