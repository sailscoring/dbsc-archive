/**
 * `pnpm capture:turkey-shoot` — fetch every PDF listed in
 * `sources/turkey-shoot.json` and extract its text beside it.
 *
 *   pnpm capture:turkey-shoot              # skip files already on disk
 *   pnpm capture:turkey-shoot --refresh    # re-fetch and re-extract everything
 *
 * DBSC publishes its Turkey Shoot results as PDFs: YR3's text output pasted
 * into a document, or in 2024 a spreadsheet printed to PDF. The PDF is kept
 * verbatim; the text beside it is what the app's parsers read, extracted
 * with poppler's `pdftotext -layout` (install
 * `poppler-utils`). Only the capture needs poppler — the generator reads the
 * committed text.
 *
 * Single-threaded with a delay between requests, never parallelised.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { SOURCES_DIR, pdfPath, readTurkeyShootSeasons, textPath } from './turkey-shoot';

const DELAY_MS = 750;
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (sailscoring dbsc-archive capture)' };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main(): Promise<void> {
  const refresh = process.argv.includes('--refresh');
  const urls = readTurkeyShootSeasons().flatMap((s) => [
    ...s.races.map((r) => r.url),
    ...(s.overall ? [s.overall] : []),
  ]);
  for (const url of urls) {
    const pdf = join(SOURCES_DIR, pdfPath(url));
    if (refresh || !existsSync(pdf)) {
      const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
      if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
      const body = Buffer.from(await res.arrayBuffer());
      if (!body.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
        throw new Error(`${url}: not a PDF`);
      }
      mkdirSync(dirname(pdf), { recursive: true });
      writeFileSync(pdf, body);
      console.log(`  + ${pdfPath(url)} (${body.length} bytes)`);
      await sleep(DELAY_MS);
    } else {
      console.log(`  = ${pdfPath(url)}`);
    }
    const txt = join(SOURCES_DIR, textPath(url));
    if (refresh || !existsSync(txt)) {
      execFileSync('pdftotext', ['-layout', pdf, txt]);
      console.log(`  + ${textPath(url)}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
