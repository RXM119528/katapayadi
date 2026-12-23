import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { capturePristineHtml } from './core/pristineHtml.ts';
import './index.css';

// Capture blank pre-mount HTML shell before any user input ever enters the DOM.
capturePristineHtml();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
