import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { platformOfPath, Shell } from './index.ts';

// R-NINJASKELETON-62
describe('platformOfPath', () => {
  it.each([
    ['/', 'forums'],
    ['', 'forums'],
    ['/forums', 'forums'],
    ['/reddit', 'reddit'],
    ['/x', 'x'],
    ['/reddit/', 'reddit'],
    ['/inconnu', 'forums'],
    ['/x/y', 'forums'],
  ])('%j reads %s', (path, platform) => {
    expect(platformOfPath(path)).toBe(platform);
  });
});

// R-NINJASKELETON-61, 62
describe('Shell', () => {
  const today = new Date(2026, 11, 3);
  const html = (platform: 'forums' | 'reddit' | 'x') =>
    renderToStaticMarkup(<Shell platform={platform} today={today} onSelect={() => {}} />);

  it('shows the header with the French date and the three tabs', () => {
    const markup = html('forums');
    expect(markup).toContain('Ninja');
    expect(markup).toContain('jeudi 3 décembre');
    for (const label of ['Forums', 'Reddit', 'X']) {
      expect(markup).toContain(`>${label}</a>`);
    }
    expect(markup).not.toContain('connecté');
  });

  it('marks only the current tab with aria-current="page"', () => {
    const markup = html('reddit');
    expect(markup.match(/aria-current="page"/g)).toHaveLength(1);
    expect(markup).toMatch(/href="\/reddit"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/reddit"/);
  });

  // R-FORUMREPLY-121
  it('renders its children in the content area', () => {
    const markup = renderToStaticMarkup(
      <Shell platform="forums" today={today} onSelect={() => {}}>
        <p>tab content</p>
      </Shell>,
    );
    expect(markup).toMatch(/<main[^>]*><p>tab content<\/p><\/main>/);
  });

  it('carries no style prop', () => {
    expect(html('x')).not.toContain('style=');
  });
});
