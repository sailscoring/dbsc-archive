# CLAUDE.md

Guidance for Claude Code working in this repo. **Read `README.md` first** —
it has the mission, the sources, the pipeline, and the status. This file
covers the working conventions.

## What this repo is

A data pipeline, not an application. It captures Dublin Bay Sailing Club's
published HalSail results verbatim, and the Turkey Shoot's YR3 PDFs from
dbsc.ie, and emits the **as-published** ingest config (app ADR-010) that
feeds them into Sail Scoring's `dbsc` workspace, where they are shown as
published and never re-scored.

It is a sibling of `bray-archive`, `irish-sailing-archive`, `hyc-archive`,
`iodai-archive` and the other archive repos, and closest in shape to
`bray-archive`, the other HalSail archive. Unlike Bray's hand-curated series
list, DBSC's series are derived from HalSail's own class→series catalog:
one series per (class, year), a page per HalSail series. The Turkey Shoot
seasons are the exception, listed by hand in `sources/yr3-series.json`.
Domain background
lives in the app repo under `../sailscoring/docs/`.

## Commands

```
pnpm install
pnpm capture --year=2025          # a season on archive.halsail.com
pnpm capture:live --year=2026     # a season still on halsail.com
pnpm capture:yr3                  # the Turkey Shoot PDFs on dbsc.ie (needs pdftotext)
pnpm emit-as-published            # catalogs + captures → as-published.config.json
pnpm typecheck
```

Then, from the app checkout:
`pnpm archive-generate ../dbsc-archive/as-published.config.json`.

## Rules that are easy to get wrong

1. **Be a good citizen to the servers.** Keep the single-threaded 0.75 s
   delay in every capture; never parallelise. Files on disk are reused, so
   re-runs are cheap — re-fetch only when there is reason to believe a page
   changed.

2. **Capture a finished season from the live site without waiting.** HalSail
   writes finished seasons to `archive.halsail.com`, and there is no telling
   how long the live pages last after that. A season captured from the live
   site stays a live-site capture; the archive copy is worth checking only
   for post-season corrections.

3. **Source pages are verbatim and third-party.** The `*.html` under
   `sources/` are unmodified HalSail output, and the `*.pdf` unmodified
   dbsc.ie uploads, kept for reproducibility. Do not edit them, transcode
   them, or relicense them (see README "Licensing"). A PDF's `.txt` is
   `pdftotext -layout` output: regenerate it, never edit it.

4. **Archive keys are season-local.** An archive ClassKey or SeriesKey
   (e.g. `13`) means something only within its season's dataset.

5. **Never change an emitted `key`, a page path, or a page's name.** Series
   ids are deterministic UUIDv5 over `dbsc-archive/series/<key>`, and the
   paths are public URLs; 2022–2025 paths are pinned in
   `published-paths.json`, and the emitter refuses to run if a pinned page
   goes unclaimed. Moving one is a migration — a managed 301 (app
   `pnpm redirects`) plus a delete of the orphaned row — not a rename.

6. **Never decode a capture by hand.** The emitter uses the app's
   `decodeCapture` and HalSail parsers — the same readers `archive-generate`
   uses — so the config can never disagree with what gets ingested.

7. **Only real published data.** If a result is missing, leave it missing —
   do not fabricate, interpolate, or guess. Dates come from the races a page
   published, and nothing else.

8. **Record every judgement call in [`CLARIFICATIONS.md`](CLARIFICATIONS.md).**
   State what is verified, mark what is inferred, and put the rest to DBSC as
   a question.

## Relationship to the app repo

This repo assumes the sibling app checkout exists at `../sailscoring`. It
**reuses** the app's parsers and capture decoder by relative import
(`../sailscoring/lib/archive-kit/…`) rather than forking them. `jsdom` is a
direct dependency here because the live capture reads the catalog with it.

The as-published toolkit (parsers, generator, ingest client) stays in the
app; this repo contributes captures and config, not code. Pushing to the
production workspace is CI's job — this repo's job ends at a validated
config. The generic notes on querying HalSail are in the app repo at
`docs/notes/halsail/`.

## Git conventions

- Commit logically (one coherent change per commit). Keep the tree
  consistent.
- Commit as `markbmc@gmail.com`, unsigned (`commit.gpgsign=false`).
- **End every commit message with:**
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- **Do not push unless asked.** Commit locally; let the human review and
  push.
