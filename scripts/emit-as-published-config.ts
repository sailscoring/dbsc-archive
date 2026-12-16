/**
 * Emit `as-published.config.json` from the HalSail captures (ADR-010,
 * sailscoring#283) — the input to the app repo's `pnpm archive-generate`.
 *
 * One as-published series per (class, dataset year); each of the class's
 * HalSail series pages ("2024 Saturday Series A", "Saturday Overall", …)
 * becomes a fleet page under the class's slug. The whole mapping comes from
 * the per-year `catalog.json` the capture step wrote, and each series is
 * dated by the races its captured pages carry, so this needs no network and
 * re-runs deterministically. A season captured from `archive.halsail.com`
 * is read as `halsail`, one captured from the live site as `halsail-live`.
 *
 *   pnpm emit-as-published            # writes ./as-published.config.json
 *
 * Ids are UUIDv5 over the stable per-series key, minted with the archive-kit
 * namespace, so regeneration can never mint duplicates.
 */

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { decodeCapture } from '../../sailscoring/lib/archive-kit/capture-encoding';
import { parseHalsailHtml, type HalsailPage } from '../../sailscoring/lib/archive-kit/halsail-html';
import { parseHalsailLiveHtml } from '../../sailscoring/lib/archive-kit/halsail-live-html';

import { readTurkeyShootSeasons, textPath, type TurkeyShootSeason } from './turkey-shoot';

/**
 * The public URL scheme reuses the reconstruction era's: one shared slug per
 * season year, each fleet page at `{sub-series}/{class}` beneath it
 * (`/p/dbsc/2022/saturday-overall/beneteau-211-echo`). Those original paths
 * are pinned in `published-paths.json` (dumped from production — URL
 * stability is data, never derived); pages the reconstruction never
 * published get derived paths in the same shape. The join is by name, with
 * an alias table for classes the two eras named differently.
 */

/** HalSail catalog class name → the reconstruction's fleet name, where the
 *  normalisation rules below can't bridge them. */
const CLASS_ALIASES: Record<string, string> = {
  'Cruisers 1 - J109': 'J/109',
  'Cruisers 2 - Sigma33': 'Sigma 33',
  Sportsboats: 'Mixed Sportsboats',
  'Cruisers 4A-5A NS VPRS': 'Cruisers 4-5A VPRS',
  'Cruisers 4B-5B NS VPRS': 'Cruisers 4-5B VPRS',
};

/** HalSail series published under the wrong name, keyed `{year}|{series
 *  key}` → the name the page is published under. Each is a judgement call,
 *  recorded with its evidence in CLARIFICATIONS.md. */
const SERIES_NAME_CORRECTIONS: Record<string, string> = {
  // Cruisers 1 - J109: a second "Thursday Series A", whose races follow on
  // from the first's — Thursday Series B.
  '2026|98924': 'Thursday Series B',
};

/** Name-join normalisation: drop a trailing day qualifier, the "(A+B)"
 *  pooling note, the "NS" (non-spinnaker) tag the catalog carries but the
 *  reconstruction didn't, and all punctuation/case. */
function normName(s: string): string {
  return s
    .replace(/\s*\((Sat|Thu|Tue|Wed|Weds|S|T|W)\)\s*$/i, '')
    .replace(/\(\+?A\+B\)/gi, '')
    .replace(/\(\+?5A\)/gi, '5a')
    .replace(/\bNS\b/gi, '')
    .replace(/\bScratch\s*$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

interface PinnedPage {
  year: string;
  subSeries: string;
  fleet: string;
  subPath: string;
}

/** Day qualifier from a catalog class name — "Cruisers 3 Echo (Tue)" → Tue.
 *  A day-qualified class may only claim pages of its own day: a tandem class
 *  carries other days' fleets too, but those pages belong to the dedicated
 *  per-day class. */
function classDay(name: string): string | null {
  const m = /\((Sat|Thu|Tue|Wed|Weds)\)\s*$/i.exec(name);
  return m ? m[1].toLowerCase().slice(0, 3) : null;
}

function subSeriesDay(name: string): string | null {
  const m = /^\s*(?:\d{4}\s+)?(Saturday|Thursday|Tuesday|Wednesday|Weds)/i.exec(name);
  return m ? m[1].toLowerCase().slice(0, 3).replace('wed', 'wed') : null;
}

// Matches lib/archive-kit/ids.ts in the app repo. Fixed forever: the derived
// ids are persisted, and the identity links hang off the competitor rows.
const ARCHIVE_NS = '7c1f9d54-3e82-5b17-9a60-2f4d8c5e0b39';
const REPO_KEY = 'dbsc-archive';

function uuidv5(name: string, namespace: string = ARCHIVE_NS): string {
  const ns = Buffer.from(namespace.replace(/-/g, ''), 'hex');
  const hash = createHash('sha1')
    .update(ns)
    .update(Buffer.from(name, 'utf8'))
    .digest();
  const bytes = hash.subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function kebab(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'series'
  );
}

interface CatalogSeries {
  key: string;
  name: string;
  resultsPath: string;
}

interface CatalogClass {
  key: string;
  name: string;
  series: CatalogSeries[];
}

interface Catalog {
  name: string;
  year: string;
  /** `https://archive.halsail.com` for a season captured from the archive,
   *  `https://halsail.com` for one captured while still on the live site. */
  source: string;
  classes: CatalogClass[];
}

type Source = 'halsail' | 'halsail-live' | 'yr3' | 'dbsc-spreadsheet';

function sourceOf(catalog: Catalog): Source {
  return new URL(catalog.source).hostname === 'archive.halsail.com' ? 'halsail' : 'halsail-live';
}

/** A captured page, read with the same parser `archive-generate` uses. */
function readPage(file: string, source: Source): HalsailPage {
  const parse = source === 'halsail' ? parseHalsailHtml : parseHalsailLiveHtml;
  return parse(decodeCapture(readFileSync(file)).text);
}

/** The first and last race dates a series' pages published. */
function raceDates(pages: HalsailPage[]): { startDate: string; endDate: string } | null {
  const dates = pages
    .flatMap((page) => page.races)
    .flatMap((race) => (race.date ? [race.date] : []))
    .sort();
  return dates.length > 0 ? { startDate: dates[0], endDate: dates[dates.length - 1] } : null;
}

type ConfigFleet =
  | { name: string; subPath: string; file: string }
  | {
      name: string;
      subPath: string;
      races: Array<{ file: string; date: string }>;
      overall?: string;
    };

function loadPins(): Map<string, PinnedPage> {
  const raw = JSON.parse(readFileSync('published-paths.json', 'utf8')) as {
    pages: PinnedPage[];
  };
  const map = new Map<string, PinnedPage>();
  for (const p of raw.pages) {
    map.set(`${p.year}|${normName(p.subSeries)}|${normName(p.fleet)}`, p);
  }
  return map;
}

interface ConfigSeries {
  key: string;
  id: string;
  publishedSlug: string;
  name: string;
  venue: string;
  startDate: string;
  endDate?: string;
  venueUrl: string;
  venueLogoUrl: string;
  eventUrl?: string;
  sponsors?: Array<{ name: string }>;
  seriesNote?: string;
  source: Source;
  /** Publish this event's fleets as race results alone (app #347) — a one-off
   *  event, not a series. Curated in as-published-race-results.json. */
  detail?: 'races';
  fleets: ConfigFleet[];
  /** Pinned display labels for the sub-series folders (app ADR-011), where
   *  title-casing the URL segment would mangle the HalSail name. */
  folders?: Array<{ path: string; label: string }>;
}

/** The capture stores HalSail names HTML-entity-escaped (the fetch never
 *  decodes); decode for every *display* string. Structural uses — keys, ids,
 *  derived sub-paths, pin joins — stay raw: they were minted from the escaped
 *  form and must not move. */
function decodeEntities(name: string): string {
  return name
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

/** The app's derived folder label (humanizeSlug): title-cased words. */
function humanizeSegment(segment: string): string {
  return segment
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Events that publish as a race result rather than a series table (app
 *  #347) — a one-off event, where a standings table would be one race
 *  column, a total equal to that race's score, and meaningless discards.
 *
 *  Curated by hand, never derived from the race count: a DBSC series whose
 *  capture holds one race is a curtailed series, and keeps its standings. */
function loadRaceResults(): Record<string, string> {
  try {
    return JSON.parse(readFileSync('as-published-race-results.json', 'utf8'));
  } catch {
    return {};
  }
}

function run(): number {
  const sourcesDir = 'sources';
  const raceResults = loadRaceResults();
  const raceResultKeys = new Set<string>();
  const years = readdirSync(sourcesDir)
    .filter((d) => /^\d{4}$/.test(d))
    .sort();

  const pins = loadPins();
  const claimed = new Set<string>();
  let pinned = 0;
  let derived = 0;

  // The folder-label authority: each (year, first segment) maps to exactly
  // one HalSail sub-series name across the corpus; collected while building
  // fleets so each series can pin the labels derivation would mangle.
  const folderNames = new Map<string, string>();
  const series: ConfigSeries[] = [];
  for (const year of years) {
    const catalog = JSON.parse(
      readFileSync(join(sourcesDir, year, 'catalog.json'), 'utf8'),
    ) as Catalog;
    const source = sourceOf(catalog);
    for (const cls of catalog.classes) {
      const key = `dbsc-${year}-${kebab(cls.name)}`;
      const clsNorm = normName(CLASS_ALIASES[cls.name] ?? cls.name);
      const usedSubPaths = new Set<string>();
      const day = classDay(cls.name);
      // HalSail can file a series under "with results" when it holds only
      // its race schedule: nothing was published there, so it gets no page.
      const pages = new Map<string, HalsailPage>();
      const published = cls.series.filter((s) => {
        const page = readPage(join(sourcesDir, year, s.resultsPath), source);
        if (!page.overall && page.races.length === 0) {
          console.log(`  - ${year} ${cls.name} / ${s.name}: no results on the page, left out`);
          return false;
        }
        pages.set(s.key, page);
        return true;
      });
      const fleets: ConfigFleet[] = published.map((captured) => {
        const corrected = SERIES_NAME_CORRECTIONS[`${year}|${captured.key}`];
        const s = corrected ? { ...captured, name: corrected } : captured;
        let pin = pins.get(`${year}|${normName(s.name)}|${clsNorm}`);
        if (pin && day) {
          const pageDay = subSeriesDay(pin.subSeries);
          if (pageDay && pageDay !== day) pin = undefined;
        }
        let subPath: string;
        if (pin) {
          subPath = pin.subPath;
          claimed.add(`${pin.year}|${pin.subPath}`);
          pinned++;
        } else {
          // Never published by the reconstruction — a new page, in the
          // same {sub-series}/{class} shape as its pinned neighbours.
          subPath = `${kebab(s.name)}/${kebab(cls.name)}`;
          derived++;
        }
        let n = 2;
        const base = subPath;
        while (usedSubPaths.has(subPath)) subPath = `${base}-${n++}`;
        usedSubPaths.add(subPath);
        const label = decodeEntities(s.name);
        const segment = subPath.split('/')[0];
        const known = folderNames.get(`${year}|${segment}`);
        if (known === undefined) {
          folderNames.set(`${year}|${segment}`, label);
        } else if (known !== label) {
          console.error(
            `  ! folder ${year}/${segment}: names disagree (${JSON.stringify(known)} vs ${JSON.stringify(label)}) — keeping the first`,
          );
        }
        return {
          name: label,
          subPath,
          file: join(sourcesDir, year, s.resultsPath),
        };
      });
      if (fleets.length === 0) continue;
      const dates = raceDates([...pages.values()]);
      if (!dates) console.error(`  ! ${key}: no dated race on any page — dated by the season`);
      series.push({
        key,
        id: uuidv5(`${REPO_KEY}/series/${key}`),
        // One shared slug per season year: /p/dbsc/{year}/{sub-series}/{class}.
        // Seasons derive from the year slug (app ADR-011), so no category
        // filing and no season pin.
        publishedSlug: year,
        // Class + year, the HYC naming shape: the workspace says DBSC, the
        // season says which summer — repeating the catalog title on all ~56
        // series per year just walls every listing with the same suffix.
        name: decodeEntities(`${cls.name} ${year}`),
        venue: 'Dublin Bay',
        venueUrl: 'https://www.dbsc.org',
        venueLogoUrl: 'https://logos.sailscoring.ie/dbsc.png',
        // Dated by the races its pages published; a series with no dated
        // race falls back to the season's year.
        ...(dates ?? { startDate: year }),
        source,
        ...(raceResults[key] ? { detail: 'races' as const } : {}),
        fleets,
      });
      if (raceResults[key]) raceResultKeys.add(key);
    }
  }

  series.push(...readTurkeyShootSeasons().map(turkeyShootConfigSeries));

  // Paths are a per-year namespace shared by every class — a collision
  // across series would make the ingest reject the corpus.
  const seen = new Set<string>();
  for (const s of series) {
    for (const f of s.fleets) {
      const k = `${s.publishedSlug}|${f.subPath}`;
      if (seen.has(k)) {
        console.error(`  ! duplicate page path across classes: /p/dbsc/${s.publishedSlug}/${f.subPath} (${s.key})`);
        return 1;
      }
      seen.add(k);
    }
  }

  // Every original page must be claimed — an unclaimed pin is a URL the
  // rework would break.
  const unclaimed = [...pins.values()].filter(
    (p) => !claimed.has(`${p.year}|${p.subPath}`),
  );
  console.log(`${pinned} pages pinned to original paths, ${derived} new pages derived`);
  if (unclaimed.length > 0) {
    for (const p of unclaimed.slice(0, 20)) {
      console.error(`  ! unclaimed original page: /p/dbsc/${p.year}/${p.subPath} (${p.subSeries} / ${p.fleet})`);
    }
    console.error(`${unclaimed.length} original pages unclaimed — refusing to emit`);
    return 1;
  }

  // Folder labels (app ADR-011): pin the HalSail name on each sub-series
  // folder wherever the app's derived label (title-cased segment words)
  // would mangle it — '&' lost to 'amp', lowercase 'and', acronyms,
  // punctuation. Every series publishing into a folder asserts the same
  // label (pins are re-asserted last-writer-wins per ingest).
  for (const s of series) {
    const segments = [...new Set(s.fleets.map((f) => f.subPath.split('/')[0]))];
    const folders = segments.flatMap((segment) => {
      const label = folderNames.get(`${s.publishedSlug}|${segment}`);
      if (!label || humanizeSegment(segment) === label) return [];
      return [{ path: segment, label }];
    });
    if (folders.length > 0) s.folders = folders;
  }

  for (const s of series) if (!years.includes(s.publishedSlug)) years.push(s.publishedSlug);
  years.sort();

  const config = {
    version: 1,
    out: 'as-published',
    series,
  };
  writeFileSync(
    'as-published.config.json',
    `${JSON.stringify(config, null, 2)}\n`,
  );
  console.log(
    `as-published.config.json: ${series.length} series across ${years.join(', ')}` +
      ` (${raceResultKeys.size} single-race events)`,
  );
  for (const k of Object.keys(raceResults)) {
    if (!raceResultKeys.has(k)) console.error(`  ! stale race-results entry (no such series): ${k}`);
  }
  return 0;
}

/** A Turkey Shoot season: published as a PDF per race, scored with YR3 or,
 *  in 2024, a spreadsheet. */
function turkeyShootConfigSeries(s: TurkeyShootSeason): ConfigSeries {
  const dates = s.races.map((r) => r.date).sort();
  const spreadsheet = s.scoredWith === 'spreadsheet';
  if (spreadsheet && !s.overall) throw new Error(`${s.key}: a spreadsheet season needs its overall sheet`);
  const note = spreadsheet
    ? 'Scored with a spreadsheet, and first published by Dublin Bay Sailing Club as a' +
      ' PDF for each race sailed, with an overall table at the end of the season.'
    : s.overall
    ? 'Scored with YR3, and first published by Dublin Bay Sailing Club as a PDF' +
      ' for each race, with an overall table at the end of the season.'
    : 'Scored with YR3, and first published by Dublin Bay Sailing Club as a PDF' +
      ' for each race, with no overall table. The standings here are put together' +
      " from those results: each race's points as its own result printed them, and" +
      " the nett points and place from the last race's cumulative columns. INL marks" +
      ' a race a boat was not listed in: its points count in the nett, but were never' +
      ' printed.';
  return {
    key: s.key,
    id: uuidv5(`${REPO_KEY}/series/${s.key}`),
    publishedSlug: s.season,
    name: s.name,
    venue: 'Dublin Bay',
    venueUrl: 'https://www.dbsc.org',
    venueLogoUrl: 'https://logos.sailscoring.ie/dbsc.png',
    ...(s.eventUrl ? { eventUrl: s.eventUrl } : {}),
    ...(s.sponsors ? { sponsors: s.sponsors } : {}),
    startDate: dates[0],
    endDate: dates[dates.length - 1],
    source: spreadsheet ? 'dbsc-spreadsheet' : 'yr3',
    seriesNote: note,
    fleets: [
      {
        name: s.fleet,
        subPath: s.subPath,
        races: s.races.map((r) => ({ file: join('sources', textPath(r.url)), date: r.date })),
        ...(s.overall ? { overall: join('sources', textPath(s.overall)) } : {}),
      },
    ],
  };
}

process.exit(run());
