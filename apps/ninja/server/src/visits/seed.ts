import { readFile } from 'node:fs/promises';
import type { Queryable } from '../db/index.ts';
import { SeedError } from '../sites/index.ts';

interface SeedSource {
  placeKey: string;
  siteId: string;
  sections: string[];
  cadenceDays: number;
}

async function readSources(path: string): Promise<SeedSource[]> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(path, 'utf8'));
  } catch {
    throw new SeedError(`seed unreadable: ${path}`);
  }
  const { sources = [] } = (parsed ?? {}) as { sources?: unknown };
  if (!Array.isArray(sources)) {
    throw new SeedError('seed: sources must be a list');
  }
  return sources.map((entry, index) => {
    const record = (entry ?? {}) as Record<string, unknown>;
    const named = typeof record.placeKey === 'string' ? `source "${record.placeKey}"` : `sources[${index}]`;
    if (typeof record.placeKey !== 'string' || record.placeKey === '') {
      throw new SeedError(`seed: ${named}: placeKey is required`);
    }
    if (typeof record.siteId !== 'string' || record.siteId === '') {
      throw new SeedError(`seed: ${named}: siteId is required`);
    }
    const { sections, cadenceDays } = record;
    if (!Array.isArray(sections) || sections.some((section) => typeof section !== 'string' || section === '')) {
      throw new SeedError(`seed: ${named}: sections must be a list of names`);
    }
    if (typeof cadenceDays !== 'number' || !Number.isInteger(cadenceDays) || cadenceDays < 1) {
      throw new SeedError(`seed: ${named}: cadenceDays must be an integer of 1 or more`);
    }
    return { placeKey: record.placeKey, siteId: record.siteId, sections: sections as string[], cadenceDays };
  });
}

/** Creates the missing sources of the seed file, updates sections and site of the others, keeps cadence and dates. */
export async function loadSeedSources(db: Queryable, path: string): Promise<void> {
  for (const entry of await readSources(path)) {
    const place = await db.query<{ id: number }>('SELECT id FROM place WHERE key = $1', [entry.placeKey]);
    if (place.rows.length === 0) {
      throw new SeedError(`seed: source "${entry.placeKey}": place not in the places list`);
    }
    const site = await db.query('SELECT 1 FROM site WHERE id = $1', [entry.siteId]);
    if (site.rowCount === 0) {
      throw new SeedError(`seed: source "${entry.placeKey}": unknown site "${entry.siteId}"`);
    }
    await db.query(
      `INSERT INTO source (place_id, site_id, sections, cadence_days) VALUES ($1, $2, $3::jsonb, $4)
       ON CONFLICT (place_id) DO UPDATE SET site_id = $2, sections = $3::jsonb`,
      [place.rows[0].id, entry.siteId, JSON.stringify(entry.sections), entry.cadenceDays],
    );
  }
}
