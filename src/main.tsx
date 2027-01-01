import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { I18nProvider } from './i18n';
import '@fontsource/montserrat/300.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/700.css';
import './styles.css';
import { initNative } from './lib/native';

initNative();

// After a release an app that is still open can ask for a file that no longer exists: load the new version, once.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('ps-reloaded') ?? 0) < 60_000) return;
    sessionStorage.setItem('ps-reloaded', String(Date.now()));
  } catch { return; }
  e.preventDefault();
  location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);
