import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './index.css';
import './themes.css';
import { startsDark } from './hooks/usePreferences';
import { keepFresh } from './fresh';
import { listenForInstall } from './install';
import { isApp } from './phone/is';
import { listenForTouch } from './services/sounds';
import { followViewport } from './viewport';

document.documentElement.classList.toggle('dark', startsDark());
followViewport();
listenForTouch();
listenForInstall();

if (isApp) import('./phone/start').then(({ startPhone }) => startPhone());
else if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    keepFresh();
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/service-worker.js')
        .catch((error) => console.error('Service worker registration failed:', error));
    });
  } else {
    // A worker left over from an earlier run would serve stale pages in development.
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => registrations.forEach((r) => r.unregister()));
  }
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
