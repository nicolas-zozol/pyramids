import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getPageCopy } from '../src/seopyramids.config.ts';
import {
  absoluteLinks,
  llmsFullTxt,
  llmsTxt,
  pageOf,
  rawOf,
  readMarkdown,
} from './emit-llms-files.mjs';

const template = readFileSync(
  new URL('../content/llms.md', import.meta.url),
  'utf8',
);

describe('llmsTxt', () => {
  it('opens on the title and the summary the format asks for, then holds sections of links', () => {
    expect(template).toMatch(/^# Robusta Build\n\n> \S/);
    expect(template.match(/^# /gm)).toHaveLength(1);
  });

  it('gives the license, the price and the install commands of the page of RB Compound', () => {
    const { hero, price, code } = getPageCopy('en').rbCompound;

    expect(template).toContain('RB Compound is not open source.');
    expect(template).toContain('PolyForm Noncommercial 1.0.0');
    expect(template).toContain(`${price.tag.amount} once per developer`);
    expect(template).toContain(hero.install.commands.join('\n'));
    expect(template).toContain(`](${code.href})`);
  });

  it('holds no email address: the site never writes the real one in a file', () => {
    expect(template).not.toMatch(/\S@\S+\.\S/);
  });

  it('lists the articles in place of {articles}, the summary only when there is one', () => {
    expect(
      llmsTxt('## Articles\n\n{articles}\n', [
        { title: 'One', url: 'https://a.test/one', summary: 'Costs $& more.' },
        { title: 'Two', url: 'https://a.test/two', summary: undefined },
      ]),
    ).toBe(
      '## Articles\n\n- [One](https://a.test/one): Costs $& more.\n- [Two](https://a.test/two)\n',
    );
  });

  it('fails on a template without {articles}', () => {
    expect(() => llmsTxt('# Robusta Build\n', [])).toThrow('{articles}');
  });
});

describe('absoluteLinks', () => {
  const page = pageOf('docs/boss.md');

  it.each([
    ['[a](agents.md)', `[a](${pageOf('docs/agents.md')})`],
    ['[a](../README.md)', `[a](${pageOf('README.md')})`],
    ['[a](#pmf)', `[a](${page}#pmf)`],
    ['[a](https://b.test/c)', '[a](https://b.test/c)'],
    [
      '![a](../assets/boss.png)',
      '![a](https://github.com/robusta-build/rb-compound/raw/main/assets/boss.png)',
    ],
    ['`[<slug>](<path>)`', '`[<slug>](<path>)`'],
    ['```\n[a](b.md)\n```', '```\n[a](b.md)\n```'],
  ])('%s', (markdown, expected) => {
    expect(absoluteLinks(markdown, page)).toBe(expected);
  });
});

describe('llmsFullTxt', () => {
  it('is the short file, then each document under its address', () => {
    expect(
      llmsFullTxt('# Short\n', [
        { path: 'README.md', markdown: '# RB Compound\n\n[a](docs/a.md)\n' },
      ]),
    ).toBe(
      `# Short\n\n---\n\nSource: ${pageOf('README.md')}\n\n# RB Compound\n\n[a](${pageOf('docs/a.md')})\n`,
    );
  });
});

describe('readMarkdown', () => {
  const url = rawOf('README.md');
  const answering = (...answers: (Response | Error)[]) => {
    const asked: string[] = [];
    return {
      asked,
      fetchImpl: async (input: URL | RequestInfo) => {
        asked.push(String(input));
        const answer = answers.shift();
        if (answer instanceof Error || answer === undefined)
          throw answer ?? new Error('asked once too often');
        return answer;
      },
    };
  };

  it('asks again after a failure', async () => {
    const { asked, fetchImpl } = answering(
      new Error('offline'),
      new Response('', { status: 503 }),
      new Response('# RB Compound\n'),
    );

    await expect(readMarkdown(url, { fetchImpl, pauseMs: 0 })).resolves.toBe(
      '# RB Compound\n',
    );
    expect(asked).toEqual([url, url, url]);
  });

  it.each([
    ['status 404', () => new Response('404: Not Found', { status: 404 })],
    ['does not open on a title', () => new Response('<!doctype html>')],
  ])('fails with the address and the cause: %s', async (cause, answer) => {
    const { fetchImpl } = answering(answer(), answer());

    await expect(
      readMarkdown(url, { fetchImpl, attempts: 2, pauseMs: 0 }),
    ).rejects.toThrow(new RegExp(`README\\.md did not answer: .*${cause}`));
  });
});
