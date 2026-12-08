import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
// The design system first, so that the stylesheet of each component comes after it and refines its
// ec- classes.
import './design-system/index.css';
import { App } from './App/App.jsx';
import { initTheme } from './design-system/theme/theme.js';

/** The id of the element of index.html that the app renders into. */
const ROOT_ELEMENT_ID = 'root';

// The theme is set on <html> before the screens render for the first time.
initTheme();

createRoot(document.getElementById(ROOT_ELEMENT_ID)).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
