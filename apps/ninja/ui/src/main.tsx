/**
 * Package ui — the browser entry of Ninja: reads the path, renders the shell and the Forums tab, pushes the History on a tab change.
 *
 * Design: features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md
 * Requirements: R-NINJASKELETON-61, R-NINJASKELETON-62, R-NINJASKELETON-63, R-NINJASKELETON-65
 *
 * Design: features/ninja-epic/forum-reply/forum-reply.design.md
 * Requirements: R-FORUMREPLY-121
 *
 * Design: features/ninja-epic/reddit-ratio/reddit-ratio.design.md
 * Requirements: R-REDDITRATIO-81
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ForumsTab } from './forums/index.ts';
import { RedditTab } from './reddit/index.ts';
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
      <Shell platform={platform} today={new Date()} onSelect={select}>
        {platform === 'forums' ? <ForumsTab /> : platform === 'reddit' ? <RedditTab /> : null}
      </Shell>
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
