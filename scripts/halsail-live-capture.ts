/**
 * Capture a season that is still on the live HalSail site (`halsail.com`)
 * into `sources/<year>/`, in the same shape as the archive seasons, so one
 * emitter serves both:
 *
 *   sources/<year>/_public-<id>.html     the page shell, verbatim
 *   sources/<year>/catalog.json          class → series, normalised
 *   sources/<year>/results/series-<id>.html   one results fragment per series
 *
 * Live HalSail renders in the browser: `/Result/Public/{seriesId}` is a shell,
 * and the results arrive from `/Result/_Boat/{seriesId}`. Any series' shell
 * carries the club's whole catalog — a `#ddRacingClasses` select of classes,
 * and per class a `select#dd{classId}` of its series, grouped by whether they
 * have results. Only series with results are captured.
 *
 * HalSail writes finished seasons to `archive.halsail.com`, and there is no
 * telling how long the live pages last after that, so capture a season from
 * here as soon as it is finished.
 *
 *   pnpm capture:live --year=2026             # skip files already on disk
 *   pnpm capture:live --year=2026 --refresh   # re-fetch everything
 *
 * Single-threaded with a delay between requests. Files are written as
 * received — bytes, not re-encoded.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { JSDOM } from 'jsdom';

const BASE = 'https://halsail.com';
const OUT_DIR = join(__dirname, '..', 'sources');
const DELAY_MS = 750;
const HEADERS = {
  // Some HalSail front-ends refuse the default fetch agent.
  'User-Agent': 'Mozilla/5.0 (sailscoring dbsc-archive capture)',
  Accept: 'text/html,*/*',
};

/** Per season, the series whose page shell is read for the catalog — any
 *  DBSC series of that season will do. */
const SEASONS: Record<string, { name: string; shellSeriesId: string }> = {
  '2026': { name: 'DBSC Summer Series 2026', shellSeriesId: '95476' },
};

interface SeriesEntry {
  key: string;
  name: string;
  resultsPath: string;
}
interface ClassEntry {
  key: string;
  name: string;
  series: SeriesEntry[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const text = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** Fetch `url` to `path` unless it is already on disk. */
async function capture(url: string, path: string, refresh: boolean): Promise<void> {
  const rel = path.replace(OUT_DIR + '/', '');
  if (!refresh && existsSync(path)) {
    console.log(`  = ${rel}`);
    return;
  }
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = Buffer.from(await res.arrayBuffer());
      // An error or placeholder page is short; never write one over good data.
      if (body.length < 1024) throw new Error(`suspiciously short (${body.length} bytes)`);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, body);
      console.log(`  + ${rel} (${body.length} bytes)`);
      await sleep(DELAY_MS);
      return;
    } catch (err) {
      if (attempt >= 4) throw new Error(`${url}: ${(err as Error).message}`);
      const backoff = DELAY_MS * 2 ** attempt;
      console.warn(`  retry ${attempt} after ${backoff}ms: ${url} (${(err as Error).message})`);
      await sleep(backoff);
    }
  }
}

/** The classes in a page shell, each with the series that have results. */
function readCatalog(shell: string): ClassEntry[] {
  const doc = JSDOM.fragment(shell);
  const classes: ClassEntry[] = [];
  for (const option of doc.querySelectorAll('#ddRacingClasses option')) {
    const key = option.getAttribute('value') ?? '';
    if (!key || key === '0') continue;
    const series: SeriesEntry[] = [];
    const select = doc.querySelector(`select#dd${key}`);
    for (const group of select?.querySelectorAll('optgroup.optWithResults') ?? []) {
      for (const s of group.querySelectorAll('option')) {
        const id = s.getAttribute('value') ?? '';
        if (!id) continue;
        series.push({ key: id, name: text(s.textContent), resultsPath: `results/series-${id}.html` });
      }
    }
    classes.push({ key, name: text(option.textContent), series });
  }
  return classes;
}

async function main(): Promise<void> {
  const year = process.argv.find((a) => a.startsWith('--year='))?.split('=')[1];
  const refresh = process.argv.includes('--refresh');
  const season = year ? SEASONS[year] : undefined;
  if (!year || !season) {
    console.error(`Usage: pnpm capture:live --year=<${Object.keys(SEASONS).join('|')}> [--refresh]`);
    process.exit(1);
  }
  const yearDir = join(OUT_DIR, year);

  const shellPath = join(yearDir, `_public-${season.shellSeriesId}.html`);
  await capture(`${BASE}/Result/Public/${season.shellSeriesId}`, shellPath, refresh);
  const classes = readCatalog(readFileSync(shellPath, 'utf8'));

  const pairs = classes.reduce((n, c) => n + c.series.length, 0);
  const distinctSeriesNames = new Set(classes.flatMap((c) => c.series.map((s) => s.name))).size;
  const catalog = {
    name: season.name,
    year,
    source: BASE,
    shellSeriesId: season.shellSeriesId,
    fetchedAt: new Date().toISOString(),
    counts: { classes: classes.length, pairs, distinctSeriesNames },
    classes,
  };
  writeFileSync(join(yearDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
  console.log(`catalog.json: ${classes.length} classes, ${pairs} series with results`);

  for (const s of classes.flatMap((c) => c.series)) {
    await capture(`${BASE}/Result/_Boat/${s.key}`, join(yearDir, s.resultsPath), refresh);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
