import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './app/App';

const radice = document.getElementById('root');
if (!radice) throw new Error('Elemento #root mancante in index.html');

createRoot(radice).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
