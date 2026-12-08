import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App/App.jsx';

/** The id of the element of index.html that the app renders into. */
const ROOT_ELEMENT_ID = 'root';

createRoot(document.getElementById(ROOT_ELEMENT_ID)).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
