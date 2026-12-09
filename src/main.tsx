import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PlugoMap } from './components/PlugoMap';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlugoMap />
  </StrictMode>,
);
