/**
 * Package ui — the browser entry of Ninja: reads the path, renders the shell, pushes the History on a tab change.
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-61, R-NINJASKELETON-62, R-NINJASKELETON-63, R-NINJASKELETON-65
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { platformOfPath, Shell, type Platform } from './shell/index.ts';
import './styles/ninja.css';

const container = document.getElementById('root');
if (container === null) {
  throw new Error('#root is missing');
}
const root = createRoot(container);

function render(platform: Platform): void {
  root.render(
    <StrictMode>
      <Shell platform={platform} today={new Date()} onSelect={select} />
    </StrictMode>,
  );
}

function select(platform: Platform): void {
  history.pushState(null, '', `/${platform}`);
  render(platform);
}

window.addEventListener('popstate', () => {
  render(platformOfPath(location.pathname));
});

render(platformOfPath(location.pathname));
