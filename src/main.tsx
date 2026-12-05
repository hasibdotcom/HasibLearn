import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import 'katex/dist/katex.min.css';
import App from './App';
import './index.css';

// Clean up any legacy Service Workers or CacheStorage entries that could serve stale builds
if (typeof window !== 'undefined') {
  (async () => {
    try {
      const hadController = Boolean(navigator.serviceWorker?.controller);
      if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistrations === 'function') {
        const registrations = await navigator.serviceWorker.getRegistrations();
        if (registrations.length > 0) {
          await Promise.all(registrations.map((reg) => reg.unregister().catch(() => false)));
          if ('caches' in window && typeof caches.keys === 'function') {
            const keys = await caches.keys();
            await Promise.all(keys.map((key) => caches.delete(key).catch(() => false)));
          }
          if (hadController && !sessionStorage.getItem('hasiblearn_sw_cleaned_once')) {
            sessionStorage.setItem('hasiblearn_sw_cleaned_once', '1');
            window.location.reload();
          }
        }
      }
    } catch {
      // Ignore cleanup errors on restricted webviews
    }
  })();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
