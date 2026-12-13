import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { isFirebaseEnabled } from './lib/firebase';
import { seedDemoData } from './lib/seed';

// Demo mode: give the site and the dashboard realistic fictional data on first visit.
if (!isFirebaseEnabled) seedDemoData();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
