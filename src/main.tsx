import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { applyCssTokens } from './theme/tokens';
import { App } from './app/App';
import { MotionGlobalConfig } from 'motion/react';

applyCssTokens();
// ?qa — для автоматизованих перевірок і скриншотів: анімації Motion завершуються миттєво
if (new URLSearchParams(location.search).has('qa')) MotionGlobalConfig.skipAnimations = true;
document.documentElement.classList.add('dark');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
