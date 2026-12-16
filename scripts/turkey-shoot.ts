/**
 * The hand-written list of Turkey Shoot seasons published as PDFs on dbsc.ie
 * (`sources/turkey-shoot.json`), and where each PDF's capture lives.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface TurkeyShootSeason {
  /** Permanent: the series id is minted from it. */
  key: string;
  season: string;
  name: string;
  /** The page's path under the season, e.g. `turkey-shoot`. Permanent. */
  subPath: string;
  /** The page's name: the YR3 class ("Class : Turkey Shoot"). Permanent —
   *  the fleet's id is minted from it. */
  fleet: string;
  /** What printed the PDFs: YR3, or — in 2024 only — a spreadsheet. YR3
   *  when omitted. */
  scoredWith?: 'yr3' | 'spreadsheet';
  eventUrl?: string;
  sponsors?: Array<{ name: string }>;
  races: Array<{ url: string; date: string }>;
  overall?: string;
}

export const SOURCES_DIR = join(__dirname, '..', 'sources');

export function readTurkeyShootSeasons(): TurkeyShootSeason[] {
  return (
    JSON.parse(readFileSync(join(SOURCES_DIR, 'turkey-shoot.json'), 'utf8')) as {
      series: TurkeyShootSeason[];
    }
  ).series;
}

/** A PDF's capture path under `sources/`, mirroring its URL:
 *  `dbsc.ie/wp-content/uploads/2026/10/Turkey-Shoot-Results-01-Nov.pdf`. */
export function pdfPath(url: string): string {
  const { hostname, pathname } = new URL(url);
  return join(hostname, decodeURIComponent(pathname));
}

/** The PDF's extracted text, beside it. */
export function textPath(url: string): string {
  return pdfPath(url).replace(/\.pdf$/i, '.txt');
}
