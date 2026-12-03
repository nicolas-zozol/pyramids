import { SiteError } from './types.ts';

const MAX_BYTES = 5 * 1024 * 1024;

/** The <loc> URLs of a sitemap, one level of <sitemapindex> followed, the whole read under one deadline. */
export async function readSitemap(url: string, timeoutMs: number): Promise<string[]> {
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const root = await fetchText(url, signal);
    if (!isIndex(root)) {
      return unique(locsOf(root));
    }
    const children = await Promise.all(
      locsOf(root).map((child) => fetchText(child, signal)),
    );
    return unique(children.filter((body) => !isIndex(body)).flatMap(locsOf));
  } catch {
    throw new SiteError('sitemap-unreachable');
  }
}

async function fetchText(url: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(url, { signal, redirect: 'follow' });
  if (!response.ok || response.body === null) {
    throw new Error('unreachable');
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error('too large');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

const isIndex = (xml: string): boolean => /<sitemapindex[\s>]/i.test(xml);

function locsOf(xml: string): string[] {
  return [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)]
    .map((match) => decode(match[1].trim()))
    .filter((loc) => loc !== '');
}

function decode(text: string): string {
  const unwrapped = text.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1');
  return unwrapped
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&amp;', '&');
}

const unique = (urls: string[]): string[] => [...new Set(urls)];
