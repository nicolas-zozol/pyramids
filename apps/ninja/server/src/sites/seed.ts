import { readFile } from 'node:fs/promises';
import { isHttpUrl } from '../http-url.ts';
import { SeedError, type Site } from './types.ts';

export interface Seed {
  sites: Site[];
  places: string[];
}

/** The key form of a place: no scheme, no www., no final slash. */
export function isPlaceKey(key: unknown): key is string {
  if (typeof key !== 'string' || key === '' || /\s/.test(key)) {
    return false;
  }
  if (key.includes('://') || key.startsWith('www.') || key.endsWith('/')) {
    return false;
  }
  try {
    return new URL(`https://${key}`).hostname !== '';
  } catch {
    return false;
  }
}

/** The seed file, checked entry by entry; throws a SeedError naming the first bad entry. */
export async function readSeed(path: string): Promise<Seed> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(path, 'utf8'));
  } catch {
    throw new SeedError(`seed unreadable: ${path}`);
  }
  const { sites, places } = (parsed ?? {}) as Record<string, unknown>;
  if (!Array.isArray(sites)) {
    throw new SeedError('seed: sites must be a list');
  }
  if (!Array.isArray(places)) {
    throw new SeedError('seed: places must be a list');
  }
  sites.forEach((entry, index) => {
    const record = (entry ?? {}) as Record<string, unknown>;
    const named = typeof record.id === 'string' && record.id !== '' ? `site "${record.id}"` : `sites[${index}]`;
    for (const field of ['id', 'name', 'profile', 'utmCampaign'] as const) {
      if (typeof record[field] !== 'string' || record[field] === '') {
        throw new SeedError(`seed: ${named}: ${field} is required`);
      }
    }
    if (!isHttpUrl(record.sitemapUrl)) {
      throw new SeedError(`seed: ${named}: sitemapUrl must be an http(s) URL`);
    }
  });
  places.forEach((key) => {
    if (!isPlaceKey(key)) {
      throw new SeedError(
        `seed: place "${String(key)}": write a key like forum.example/forum, without scheme, www. or final slash`,
      );
    }
  });
  return { sites: sites as Site[], places: places as string[] };
}
