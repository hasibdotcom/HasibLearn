import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import 'katex/dist/katex.min.css';
import App from './App';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import './index.css';

// Purge legacy CacheStorage entries and register zero-cache notification Service Worker
if (typeof window !== 'undefined') {
  (async () => {
    try {
      if ('caches' in window && typeof caches.keys === 'function') {
        const keys = await caches.keys();
        if (keys.length > 0) {
          await Promise.all(keys.map((key) => caches.delete(key).catch(() => false)));
        }
      }
      if ('serviceWorker' in navigator && typeof navigator.serviceWorker.register === 'function') {
        await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
      }
    } catch {
      // Ignore registration errors on restricted webviews
    }
  })();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary scope="root">
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
