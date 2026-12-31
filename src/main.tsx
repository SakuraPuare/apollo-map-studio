// Must precede React DOM / App evaluation so opt-in render diagnostics can
// instrument them; both modules are no-ops unless their VITE_* gate is set.
import './dev/whyDidYouRender';
import './dev/reactScan';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerBuiltinWorkspaceContributions } from '@/features/editor/components/workspaceContributions';
import '@/i18n';
import App from './App';
import './styles/index.css';

// Map Studio is dark-only: shared @apollo-frontend/ui tokens key off this attribute.
document.documentElement.dataset.theme = 'dark';

registerBuiltinWorkspaceContributions();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
