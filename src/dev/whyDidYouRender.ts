import React from 'react';

// Opt-in via `pnpm dev:wdyr`. Must run before React DOM and App are evaluated,
// so `main.tsx` imports this module as its first side effect; the top-level
// await holds ESM graph evaluation until the patch is applied. The dynamic
// import is required (not runtime-selected coupling): a static import would
// ship wdyr + lodash in the production bundle, while this branch is statically
// dead (`import.meta.env.DEV === false`) and dropped by the production build.
if (import.meta.env.DEV && import.meta.env.VITE_WHY_DID_YOU_RENDER === '1') {
  const { default: whyDidYouRender } = await import('@welldone-software/why-did-you-render');
  whyDidYouRender(React, {
    trackAllPureComponents: true,
    trackHooks: true,
    logOnDifferentValues: true,
    collapseGroups: true,
  });
}
