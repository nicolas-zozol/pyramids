import { describe, expect, it } from 'vitest';
import {
  ageOf,
  commandOf,
  errorText,
  keepAfterRead,
  isAnswered,
  keepByDefault,
  lastVisitLabel,
  neighbour,
  parisDay,
  repliesLabel,
  retouchedLabel,
  shortcutOf,
  verdictText,
  VISIT_SKIP_REASONS,
} from './logic.ts';
import type { TaskResult } from './types.ts';

// R-FORUMREPLY-124
describe('shortcutOf', () => {
  it.each([
    ['j', 'next'],
    ['K', 'previous'],
    ['c', 'copy'],
    ['p', 'publish'],
    ['s', 'skip'],
    ['o', 'reopen'],
  ])('Ctrl+%s is %s', (key, shortcut) => {
    expect(shortcutOf({ ctrlKey: true, key })).toBe(shortcut);
  });

  it('Escape cancels without Ctrl; a letter without Ctrl is typing', () => {
    expect(shortcutOf({ ctrlKey: false, key: 'Escape' })).toBe('cancel');
    expect(shortcutOf({ ctrlKey: false, key: 'j' })).toBeUndefined();
    expect(shortcutOf({ ctrlKey: true, key: 'x' })).toBeUndefined();
  });
});

describe('commandOf', () => {
  it('Ctrl+P publishes while editing and saves while confirming', () => {
    expect(commandOf('publish', 'edit')).toBe('publish');
    expect(commandOf('publish', 'confirm')).toBe('save');
  });

  it('Escape does nothing while editing, goes back from confirm and skip', () => {
    expect(commandOf('cancel', 'edit')).toBeUndefined();
    expect(commandOf('cancel', 'confirm')).toBe('back');
    expect(commandOf('cancel', 'skip')).toBe('back');
  });

  it('maps the other shortcuts to their command', () => {
    expect(commandOf('skip', 'edit')).toBe('askSkip');
    expect(commandOf('next', 'edit')).toBe('next');
    expect(commandOf('reopen', 'edit')).toBe('reopen');
    expect(commandOf('copy', 'edit')).toBe('copy');
  });
});

describe('keepAfterRead', () => {
  it('starts checked from 10 %, unchecked below or without publication', () => {
    expect(keepAfterRead({ diff: { retouchedPct: 10 } })).toBe(true);
    expect(keepAfterRead({ diff: { retouchedPct: 0 } })).toBe(false);
    expect(keepAfterRead(undefined)).toBe(false);
  });
});

describe('neighbour', () => {
  it('gives the next and the previous id, undefined at the ends or for an unknown current', () => {
    expect(neighbour([4, 5, 6], 5, 1)).toBe(6);
    expect(neighbour([4, 5, 6], 5, -1)).toBe(4);
    expect(neighbour([4, 5, 6], 6, 1)).toBeUndefined();
    expect(neighbour([4, 5, 6], 4, -1)).toBeUndefined();
    expect(neighbour([4, 5, 6], 9, 1)).toBeUndefined();
    expect(neighbour([4, 5, 6], undefined, 1)).toBeUndefined();
  });
});

// R-FORUMREPLY-125
describe('isAnswered', () => {
  const result = (actionId: number, kind: 'thread' | 'draft' | 'published', found?: boolean): TaskResult => ({
    actionId,
    body: { kind, found },
    createdAt: '2026-12-03T10:00:00.000Z',
  });

  it('task-open waits for a draft, or a thread that is not found', () => {
    expect(isAnswered('task-open', 3, [result(3, 'thread', true)])).toBe(false);
    expect(isAnswered('task-open', 3, [result(3, 'thread', true), result(3, 'draft')])).toBe(true);
    expect(isAnswered('task-open', 3, [result(3, 'thread', false)])).toBe(true);
  });

  it('draft-request waits for a draft of its own action', () => {
    expect(isAnswered('draft-request', 4, [result(3, 'draft')])).toBe(false);
    expect(isAnswered('draft-request', 4, [result(3, 'draft'), result(4, 'draft')])).toBe(true);
  });

  it('published waits for a version read of its own action, found or not', () => {
    expect(isAnswered('published', 5, [result(4, 'published', true)])).toBe(false);
    expect(isAnswered('published', 5, [result(5, 'published', false)])).toBe(true);
  });
});

// R-FORUMREPLY-123
describe('confirmation helpers', () => {
  it('keeps the example by default from 10 %', () => {
    expect(keepByDefault(9)).toBe(false);
    expect(keepByDefault(10)).toBe(true);
    expect(keepByDefault(0)).toBe(false);
  });

  it('says « tel quel » at 0', () => {
    expect(retouchedLabel(0)).toBe('tel quel');
    expect(retouchedLabel(34)).toBe('34 % retouché');
  });
});

// R-FORUMREPLY-122
describe('verdictText', () => {
  it('names the verdict and its reason', () => {
    expect(verdictText({ allowed: true }, undefined, 3)).toBe('lien permis');
    expect(verdictText({ allowed: false, reason: 'unknown-rule' }, undefined, 3)).toBe(
      'lien interdit, règle du lieu inconnue',
    );
    expect(verdictText({ allowed: false, reason: 'threshold-not-reached' }, { linkAfterMessages: 20 }, 3)).toBe(
      'lien interdit, seuil non atteint (3 sur 20 messages)',
    );
    expect(verdictText({ allowed: false, reason: 'ratio' }, undefined, 0)).toBe('lien interdit, ratio');
  });
});

describe('errorText', () => {
  it('speaks French for the known codes and falls back for the others', () => {
    expect(errorText('invalid-url')).toContain('URL');
    expect(errorText('whatever')).toBe("Le serveur n'a pas répondu.");
  });
});

// R-SOURCEVISIT-101
describe('visit helpers', () => {
  const now = new Date('2026-12-03T12:00:00Z');

  it('ages in minutes, hours and days', () => {
    expect(ageOf('2026-12-03T11:20:00Z', now)).toBe('il y a 40 min');
    expect(ageOf('2026-12-03T09:00:00Z', now)).toBe('il y a 3 h');
    expect(ageOf('2026-12-01T12:00:00Z', now)).toBe('il y a 2 j');
  });

  it('counts the replies', () => {
    expect([0, 1, 6].map(repliesLabel)).toEqual(['0 réponse', '1 réponse', '6 réponses']);
  });

  it('labels the last visit', () => {
    expect(lastVisitLabel(null, '2026-12-03')).toBe('jamais visitée');
    expect(lastVisitLabel('2026-11-28', '2026-12-03')).toBe('il y a 5 jours');
    expect(lastVisitLabel('2026-12-02', '2026-12-03')).toBe('il y a 1 jour');
    expect(lastVisitLabel('2026-12-03', '2026-12-03')).toBe("aujourd'hui");
  });

  it('answers task-open on a visit with a spotted result', () => {
    const results = [{ actionId: 5, body: { kind: 'spotted' as const }, createdAt: '' }];
    expect(isAnswered('task-open', 5, results)).toBe(true);
    expect(isAnswered('task-open', 6, results)).toBe(false);
  });

  it('knows the reasons of a visit', () => {
    expect(VISIT_SKIP_REASONS).toEqual(['forum-asleep', 'visited-this-week', 'tomorrow']);
    expect(errorText('not-spotted')).toContain('déjà');
  });
});

describe('parisDay', () => {
  it('counts the day in Europe/Paris, not in UTC', () => {
    expect(parisDay(new Date('2026-12-03T23:30:00Z'))).toBe('2026-12-04');
    expect(parisDay(new Date('2026-12-03T12:00:00Z'))).toBe('2026-12-03');
  });
});

// R-REDDITRATIO-26, 45
describe('reddit places', () => {
  it('shows a subreddit as r/<name> and any other place as its key', async () => {
    const { placeLabel, errorText } = await import('./logic.ts');
    expect(placeLabel('reddit.com/r/saas')).toBe('r/saas');
    expect(placeLabel('forum.example/forum')).toBe('forum.example/forum');
    expect(errorText('place-paused', '2026-12-18')).toContain('2026-12-18');
    expect(errorText('place-paused')).toContain('en pause');
  });
});
