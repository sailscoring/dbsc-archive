/**
 * The hand-written list of DBSC series scored with YR3 and published as PDFs
 * on dbsc.ie (`sources/yr3-series.json`), and where each PDF's capture lives.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Yr3Series {
  /** Permanent: the series id is minted from it. */
  key: string;
  season: string;
  name: string;
  /** The page's path under the season, e.g. `turkey-shoot`. Permanent. */
  subPath: string;
  /** The page's name: the YR3 class ("Class : Turkey Shoot"). Permanent —
   *  the fleet's id is minted from it. */
  fleet: string;
  eventUrl?: string;
  sponsors?: Array<{ name: string }>;
  races: Array<{ url: string; date: string }>;
  overall?: string;
}

export const SOURCES_DIR = join(__dirname, '..', 'sources');

export function readYr3Series(): Yr3Series[] {
  return (
    JSON.parse(readFileSync(join(SOURCES_DIR, 'yr3-series.json'), 'utf8')) as {
      series: Yr3Series[];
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
