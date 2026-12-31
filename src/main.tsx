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

registerBuiltinWorkspaceContributions();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
