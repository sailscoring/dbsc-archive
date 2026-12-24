# dbsc-archive

Dublin Bay Sailing Club's results, 2022 onwards, ingested **as published**
into the `dbsc` workspace of [Sail Scoring](https://app.sailscoring.ie) (app
ADR-010): shown exactly as DBSC published them and never re-scored. They come
from two places:

- the summer series, from the club's [HalSail](https://halsail.com) pages;
- the Turkey Shoot, a winter series scored with YR3 (in 2024, a
  spreadsheet) and published as a PDF per race on [dbsc.ie](https://dbsc.ie).

The published pages are at `app.sailscoring.ie/p/dbsc/<year>`: one page per
class and HalSail series, e.g. `/p/dbsc/2025/thursday-overall/cruisers-0-irc`,
and the Turkey Shoot at `/p/dbsc/<year>/turkey-shoot`.

## What's here

| Path | What it is |
|------|------------|
| `sources/<year>/` | One season's captures. Each has a `catalog.json`, which lists every class and the HalSail series it is scored in, and `results/series-*.html`, one verbatim results page per (class × series). |
| `sources/manifest.json`, `sources/_resultsets.html` | The archive's list of DBSC seasons. |
| `sources/turkey-shoot.json` | The Turkey Shoot seasons, listed by hand: each race's PDF and date, and the overall sheet where there is one. |
| `sources/dbsc.ie/` | The Turkey Shoot PDFs, at their dbsc.ie paths, each with its text extracted beside it (`.txt`). |
| `as-published.config.json` | Emitted from the catalogs and captures; the input to the app's `archive-generate`. |
| `as-published-race-results.json` | The series that publish as a race result rather than a standings table, chosen by hand. |
| `published-paths.json` | Page paths pinned from before the as-published ingest, so that 2022–2025 URLs never move. |
| `yearbook/` | Trophy winners transcribed from the DBSC Yearbook. |
| `scripts/` | The three captures and the config emitter. |
| `CLARIFICATIONS.md` | Judgement calls about the published data, and questions put to DBSC. |

## Commands

```
pnpm install
pnpm capture --year=2025          # a season on archive.halsail.com
pnpm capture:live --year=2026     # a season still on halsail.com
pnpm capture:turkey-shoot         # the Turkey Shoot PDFs on dbsc.ie
pnpm emit-as-published            # catalogs + captures → as-published.config.json
pnpm typecheck
```

The captures are single-threaded with 0.75 s between requests, and reuse any
file already on disk. `capture:turkey-shoot` extracts each PDF's text with
poppler's `pdftotext -layout` (package `poppler-utils`); nothing else needs it.

## The pipeline

1. **Capture.** HalSail writes a club's finished seasons to its archive
   server, `archive.halsail.com`. 2022–2025 were captured from the archive
   (`pnpm capture`), and 2026 from the live site after the season ended,
   before it reached the archive (`pnpm capture:live`). Either
   way, the capture writes `sources/<year>/catalog.json` and one results page
   per (class × series). `SOURCES.md` describes both sites' endpoints. The
   Turkey Shoot PDFs listed in `sources/turkey-shoot.json` are fetched with
   their text extracted (`pnpm capture:turkey-shoot`).
2. **Emit.** `pnpm emit-as-published` turns each (class, year) into one
   as-published series, with a page for each HalSail series that class is
   scored in ("Thursday Overall", "Thursday Series A", …). Each series is
   dated by its races. Pages of 2022–2025 keep the paths pinned in
   `published-paths.json`; any other page's path is `<series>/<class>`. Each
   Turkey Shoot season is one more series, its page at `turkey-shoot`.
3. **Generate.** In the app checkout,
   `pnpm archive-generate ../dbsc-archive/as-published.config.json` builds
   one ingest document per series into `as-published/` (not committed).
4. **Push.** CI runs the same generate step, then
   `pnpm cli as-published push`, on every push to `main` that touches the
   sources or the config (`.github/workflows/as-published.yml`). The ingest
   skips documents that haven't changed.

## How DBSC's HalSail results are organised

DBSC scores each class in several HalSail series at once: the same finishes
re-scored over a different set of races or days (HalSail calls them
"tandem" series). No results page lists which series a class is in. On the
archive that list comes from a per-class request, which the capture saves;
on the live site it is in every page shell. The list settles the season's
shape:

- **One Overall per class per day.** `Cruisers 0 IRC` has a Thursday Overall
  and a Saturday Overall.
- **Fixed and progressive handicaps split differently.** Fixed-handicap
  classes (IRC, VPRS) are one class across several days. Progressive ECHO
  classes are one class per day, e.g. `Cruisers 3 Echo (Thu)`, because the
  handicap chain restarts each day.
- **Named blocks of races.** `Thursday Series A` and `B`, `Tuesday Series
  A`–`C`, and a whole-season `Summer Series` for some classes.
- **Days are pooled only where DBSC names the pool.** `Combined Thursday &
  Saturday` is a series of its own.

## Status

| Season | Source | Series | Pages |
|--------|--------|-------:|------:|
| 2026 | halsail.com | 45 | 212 |
| 2025 | archive.halsail.com | 56 | 252 |
| 2024 | archive.halsail.com | 54 | 245 |
| 2023 | archive.halsail.com | 56 | 241 |
| 2022 | archive.halsail.com | 56 | 245 |

The Turkey Shoot, from dbsc.ie:

| Season | Races | Standings |
|--------|------:|-----------|
| 2026 | 5 so far | put together from the race sheets; 13 December not yet published |
| 2025 | 4 | DBSC's overall sheet |
| 2024 | 5 (and 2 cancelled) | DBSC's overall sheet; scored with a spreadsheet, not YR3 |
| 2023 | 5 | put together from the race sheets |

No competitor-identity manifest yet.

### History

From June to July 2026 this repo took a different approach. It rebuilt each
season as `.sailscoring` files from the HalSail pages and re-scored them with
Sail Scoring's engine, to test the engine against DBSC's published results:
749 of 837 tables matched for 2022–2025, and the 2026 season matched in
full each week up to 29 June. Those findings are in the app repo's
`docs/design/dbsc-parity-plan.md`, and the questions they raised are in
`CLARIFICATIONS.md`. Re-scoring was retired for the as-published ingest in
July 2026 (2022–2025) and December 2026 (2026). The code is in this repo's
history: commit `0233140` is the last that has it.

## Relationship to the app repo

This repo assumes the sibling app checkout exists at `../sailscoring`. The
emitter reuses the app's HalSail parsers and capture decoder by relative
import (`../sailscoring/lib/archive-kit/…`), so the config never disagrees
with what gets ingested. The as-published toolkit (parsers, generator,
ingest client) stays in the app: this repo contributes captures and config,
not code. The generic HalSail notes are in the app repo at
`docs/notes/halsail/`.

## Mirror of what's published on Sail Scoring

`.github/workflows/mirror-published.yml` copies what the `dbsc` workspace
publishes on Sail Scoring into `published/` once a day: each page as stored,
and its `.sailscoring.json` data file, laid out as below `/p/dbsc/`, with a
`manifest.json` of every publication. It leaves out the as-published series,
whose source is already here, and keeps the files of anything later taken down.
Nothing in `published/` is edited by hand or ingested. The app's
`docs/design/as-published-archives.md` describes the job.

## Licensing

This repository contains three kinds of material, licensed separately:

- **Code** — `scripts/`: [MIT](LICENSE).
- **Normalised data & docs** — `sources/**/catalog.json`,
  `sources/manifest.json`, `sources/turkey-shoot.json`, `yearbook/`,
  `README.md`, `SOURCES.md`:
  [CC0 1.0](LICENSE-DATA) (public-domain dedication). These are extractions
  of published facts (series names, keys, structure, trophy winners), and
  facts are not copyrightable.
- **Mirrored results** — `published/`: **not covered by either license**, for
  the same reason as the source pages.
- **Source pages** — the verbatim `*.html` and `*.pdf` under `sources/`, and
  the text extracted from each PDF: **not covered by either license.** These
  are HalSail result pages and dbsc.ie uploads published by DBSC, included
  only for reproducibility. All rights remain with their owners.
