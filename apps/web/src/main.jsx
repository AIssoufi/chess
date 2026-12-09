import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
// The design system first, so that the stylesheet of each component comes after it and refines its
// ec- classes.
import './design-system/index.css';
import { App } from './App/App.jsx';
import { startServiceWorker } from './service-worker/register.js';
import { initSettings } from './settings/store.js';

/** The id of the element of index.html that the app renders into. */
const ROOT_ELEMENT_ID = 'root';

// The theme and the level of motion of the settings are set on <html> before the screens render
// for the first time, then follow the device and the other tabs.
initSettings();

createRoot(document.getElementById(ROOT_ELEMENT_ID)).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// In a build, the service worker keeps the app, its fonts and the engine for offline play, once
// the page has loaded.
startServiceWorker();
