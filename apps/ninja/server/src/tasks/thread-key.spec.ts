import { describe, expect, it } from 'vitest';
import { cleanThreadUrl, threadKey } from './index.ts';

// R-FORUMREPLY-09
describe('threadKey', () => {
  it.each([
    ['https://forum.example/t/12', 'forum.example/t/12'],
    ['http://FORUM.example/t/12', 'forum.example/t/12'],
    ['https://www.forum.example/t/12/', 'forum.example/t/12'],
    ['https://forum.example:443/t/12', 'forum.example/t/12'],
    ['http://forum.example:80/t/12', 'forum.example/t/12'],
    ['https://forum.example:8443/t/12', 'forum.example:8443/t/12'],
    ['https://forum.example/t/12#post-3', 'forum.example/t/12'],
    ['https://forum.example/t/12?utm_source=x&UTM_medium=y&fbclid=1&gclid=2&sid=3&PHPSESSID=4', 'forum.example/t/12'],
    ['https://forum.example/viewtopic.php?t=12&p=3', 'forum.example/viewtopic.php?p=3&t=12'],
    ['https://forum.example/viewtopic.php?p=3&t=12', 'forum.example/viewtopic.php?p=3&t=12'],
    ['https://forum.example/Case/Kept', 'forum.example/Case/Kept'],
    ['https://forum.example/', 'forum.example'],
    ['forum.example/forum', 'forum.example/forum'],
    ['www.forum.example/forum/', 'forum.example/forum'],
  ])('%s -> %s', (url, key) => {
    expect(threadKey(url)).toBe(key);
  });

  it('gives one key to every spelling of the same thread', () => {
    const spellings = [
      'https://forum.example/t/1',
      'https://www.forum.example/t/1/',
      'http://forum.example/t/1?utm_campaign=a#x',
      'https://FORUM.example:443/t/1',
    ];
    expect(new Set(spellings.map(threadKey)).size).toBe(1);
  });

  it('throws invalid-url on an unparsable text', () => {
    expect(() => threadKey('http://')).toThrowError(expect.objectContaining({ code: 'invalid-url' }));
  });
});

// R-FORUMREPLY-01
describe('cleanThreadUrl', () => {
  it('drops the fragment and the tracking parameters, keeps the other parameters in order', () => {
    expect(cleanThreadUrl('https://forum.example/t?b=2&utm_source=x&a=1&fbclid=z#top')).toBe(
      'https://forum.example/t?b=2&a=1',
    );
  });

  it('keeps a url without tracking as it is', () => {
    expect(cleanThreadUrl('https://forum.example/t/1/')).toBe('https://forum.example/t/1/');
  });
});
