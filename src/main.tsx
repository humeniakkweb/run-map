import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PlugoMap } from './components/PlugoMap';
import './styles.css';
import { applyCssTokens } from './theme/tokens';

applyCssTokens();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlugoMap />
  </StrictMode>,
);
