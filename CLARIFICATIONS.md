# Clarifications

Judgement calls made about DBSC's published results, what each rests on,
and the questions put to DBSC.

## As published

### A. How the pages are grouped into series

One series per HalSail class and season, with a page for each HalSail series
the class is scored in. A class whose name carries a day, such as `Cruisers 3
Echo (Thu)`, is a series of its own, separate from the same boats' other
days: that is how DBSC sets up its ECHO classes, whose handicaps restart each
day.

*Verified*: HalSail's own class→series catalog, captured each season.

### B. The SB20 Pre-Worlds publish as a race result (2022)

`SB20 Pre-Worlds` (2022) is one race, published as a race result rather than
as a one-race standings table (`as-published-race-results.json`). A DBSC
series whose capture holds a single race is otherwise treated as a curtailed
series and keeps its standings.

*Inferred*: that the Pre-Worlds was a one-off event, from its name and its
single race.

### C. Cruisers 1 - J109 has two "Thursday Series A" pages (2026)

HalSail lists two series named `Thursday Series A` for `Cruisers 1 - J109`,
and both pages carry that title. The first (HalSail series 98923) has the
Thursday races from 23 April to 18 June; the second (98924) has those from 2
July to 20 August. The class has no `Thursday Series B` page, though every
other Thursday class has one, covering the same weeks. The second page is
published as `Thursday Series B`, at
`/p/dbsc/2026/thursday-series-b/cruisers-1-j109`.

*Verified*: the two pages' titles and race dates, and the other classes'
Series B.
*Inferred*: that the second page is Series B under the wrong name.
*Question for DBSC*: was it meant to be Thursday Series B?

### D. Flying Fifteen's Tuesday Overall has no page (2026)

HalSail files `Flying Fifteen, Tuesday Overall` (series 95509) among the
series with results, but the page carries only the Tuesday race schedule, 28
April to 25 August, with no results in any race. No Flying Fifteen result was
published there, so it has no page. The emitter leaves out any page like it
and says so.

*Verified*: the captured page.

### E. Which Turkey Shoot uploads are used (2023–2026)

Several Turkey Shoot results were uploaded to dbsc.ie more than once
(`sources/turkey-shoot.json` lists the copy used):

- 2023, 5 November: `Turkey-Shoot-Results-Week-one.pdf` (7 November) and
  `Turkey-Shoot-Results-5th-November-2023.pdf` (21 November) have the same
  text; the second, named for its date, is used.
- 2023, 19 and 26 November and 3 December: each was uploaded twice, as
  byte-identical files (`…-1-1.pdf`, `…doc-1-1.pdf`); the first is used.
- 2023, 10 December: a `Provisional` sheet (13 December) and an `Amended`
  one (15 December), each twice. The amended sheet is used: it adds a
  disqualification and changes the places that follow from it.
- 2024, 3 and 17 November: each race sheet was uploaded twice, as
  byte-identical files (`…-1.pdf`); the first is used. The overall sheets
  of 10 and 17 November, part-way through the season, are not used: the
  overall sheet of 15 December, uploaded once, is.
- 2025: one upload a race, and the overall sheet of 20 December.
- 2026: one upload a race. No results were posted for 22 November, nor yet
  for 13 December.

*Verified*: the PDFs' text, compared.

### F. Turkey Shoot standings put together from the race sheets (2023, 2026)

DBSC published no overall sheet for 2023 or 2026, only a sheet per race
whose last two columns are the cumulative nett points and place. The
standings table is put together from those sheets, and every figure in it is
one YR3 printed: each race's points from its own sheet, the nett points and
place from the last sheet. The race sheets' worded results are abbreviated
as YR3's own overall sheet abbreviates them (Retired is RAF, Did Not Compete
DNC, and so on).

A boat that isn't listed in a race — a late entry — has points for it in the
nett, but no sheet prints them. Those cells read `INL`, YR3's own code for
it, with no points (Gladiator and Foxtrot, 2026). A boat that drops off the
later sheets has no place (George 6, 2023, listed only on 5 November).

2023 is scored with one discard, but the race sheets don't say which race
was discarded, so no result is marked as one.

*Inferred*: that a missing race is YR3's `INL` (the 2025 overall sheet
prints it, with points, for boats missing from a race sheet).

### G. Where the Turkey Shoot sheets disagree with each other

Each sheet is shown as printed; where they disagree, nothing is reconciled.

- The headers of 15 November and 6 December 2026 are dated 2019. The race
  dates come from `sources/turkey-shoot.json`, and the generator checks only
  the printed day and month against them.
- Two boats' sail numbers were corrected during 2025 (George 3, 311 then
  131; Jay Z, 443 then 433), and one boat's name changes spelling in 2023
  (Blasty / Blast on Chimaera, 2160). YR3 carried each boat's points across,
  so each is one competitor.
- 2025: the 2 November sheet scores Did Not Compete as 75 points; the overall
  sheet, and the cumulative columns of every later sheet, count it as 74.
- 2025: the overall sheet breaks most ties in the series places (George 3 11,
  Re Quest 12, both on 91 points), where the 7 December sheet's cumulative
  place shows them tied (11=).
- 2024, race 3: the race sheet places Aurelia 60th with 60 points, as does
  the overall sheet of 17 November. The final overall sheet gives Aurelia 35
  points for that race, and every boat the race sheet places 35th to 59th one
  point more. A correction after 17 November — redress, or a corrected time —
  that the race sheet was never re-issued for.
- 2024, race 1: The Den is not on the race sheet; the overall sheet scores it
  DNC (63 points).
- 2024, race 7: Derry Girls's row (DNF) is printed twice on the race sheet;
  it is shown twice.

*Verified*: the sheets' text.

### H. How the Turkey Shoot scores a boat that didn't finish (2026)

The 2026 sailing instructions score the series under the Low Point System of
RRS Appendix A, with no discards. Under A5.2 a boat that did not finish, or
did not come to the start, scores the number of entries plus one. YR3 scores
them differently, and the scores change each race:

- Did Not Finish, Retired and Did Not Start score the number of boats that
  came to the start, plus one (60, 60, 57, 62, 59 over the five races).
- Did Not Compete scores the number of boats listed on that race's sheet,
  plus two (71, 72, 73, 73, 73).
- Ties in a race's points are left as ties.

The results are shown as published, not re-scored. Scored under A5.2 with
A8's tie-breaks, 38 of the 71 boats would change places, none by more than
six; the top twelve would not change.

*Question for DBSC*: is the scoring of boats that don't finish intended, or
what YR3 does by default?

## From the reconstruction (June–July 2026)

Until the as-published ingest, this repo rebuilt DBSC's seasons and
re-scored them with Sail Scoring's engine (see README, "History"). Where a
rebuilt table differed from DBSC's and the cause was a decision on DBSC's
side rather than a bug on ours, the question went to DBSC. Nothing
published here depends on these any more; they are kept as a record of how
DBSC scores its season, for anyone scoring it in Sail Scoring. Where they
say Sail Scoring cannot represent something, that was true in June 2026:
sub-series scoped to fleets, with per-fleet race exclusions, have since
covered questions 1–5. The `sailscoring` issue numbers are in the app repo.

### The mechanism behind all of these: per-class tandem series (DBSC, Jun 2026)

In HalSail, DBSC runs a **tandem series per class/fleet**, and each tandem has
**explicit, per-class control over which races it includes**. The results manager
chooses, class by class, exactly which heats land in each (class × tandem) cell.

That single mechanism is behind **every** divergence below:

- **Q1 / Q5** — "flicking" single-competitor heats out of a class's tandem.
- **Q2** — winding up the Sigma 33 one-design at 14 Aug (later heats just not included).
- **Q3** — the abandoned 05 Jun heat included in Cruisers 3 ECHO's Series A but not its Overall.
- **Q4** — one-design classes that share a start placing it in different series.

The per-case *rationale / intent* (deliberate vs oversight) is unclear and not
material; the mechanism is the point. **Implication for Sail Scoring:** a sub-series
here is one **shared** race set scored across all fleets, whereas a HalSail tandem's
race membership is **per-class**. Reproducing these tables exactly therefore needs
**per-fleet (per-class) race membership within a sub-series** — the gap that makes
Q4 unrepresentable today and that the manual single-competitor exclusions (Q1) also
land in.

---

### 1. Single-competitor races — ✅ ANSWERED: manual SI enforcement (2025)

**Answer (Jun 2026).** It is **100% manual enforcement of a DBSC Sailing
Instructions clause** by the results manager — a per-heat human decision, *not* an
automatic rule. Every single-competitor heat is *meant* to be struck. The
"kept" cases below that suggested a "primary class keeps its own start" rule were
a **results-manager miss**: Cruisers 0 ECHO's 26 Jun one-boat heat should have been
excluded too; it simply wasn't. So there is no tandem-vs-primary distinction — just
the SI clause, applied by hand, with the occasional miss.

**What we saw (the evidence that misled us):**

| Fleet | What it is | Its single-boat day(s) |
|---|---|---|
| Cruisers 3 IRC | IRC tandem (the 2 IRC-rated boats of Cruisers 3) | **excluded** (9 of 15 days kept) |
| Cruisers 2 - Sigma 33 | one-design split of Cruisers 2 | **excluded** (12 Jun, 26 Jun, 31 Jul, 28 Aug) |
| Cruisers 5A ECHO | ECHO sub-fleet of the combined 4-5A VPRS pool | **excluded** (05 Jun — only boat 8237 of the 5A boats raced) |
| Cruisers 0 ECHO | the Cruisers 0 class's own series (own start) | **kept** (26 Jun) — ⚠ **this is the error**: should have been excluded |
| Cruisers 3 ECHO | the Cruisers 3 class's own series | **kept** |

We had reverse-engineered a "start-scoped, full-field-keeps" rule to fit the
"kept" row — but it was fitting a mistake. The proposed engine rule
(`sailscoring/sailscoring`#232) is therefore **abandoned** (closed not-planned; the
prototype lives on the local `dbsc-single-competitor-rule-wrong` branch).

**Consequence for reconstruction.** There is no rule to encode. To reproduce these
tables exactly we'd have to replicate the manager's manual exclusions heat-by-heat
(including their misses and inconsistencies) — best modelled as an **explicit
per-heat manual exclusion**, not inferred scoring. Until that exists, the affected
sub-fleets over-score the single-boat days (they count them as DNCs), and Cruisers
0 ECHO's 26 Jun is a published error we won't reproduce.

---

### 2. Sigma 33 one-design — series ends 14 Aug (2025)

Separate from the single-competitor exclusion above (question 1), the **Sigma 33**
one-design table simply **stops at 14 Aug**, even though all three boats keep
racing in Cruisers 2 ECHO through 28 Aug. In particular **21 Aug** is excluded
*despite all three Sigma boats sailing it* (≥2 — so it's not the question-1
exclusion). The one-design split looks like it was wound up mid-August while the
parent class continued.

**Mechanism (Jun 2026).** Per-class tandem race membership (see the overview): the
Sigma 33 tandem simply didn't include the post-14-Aug heats. Whether that wind-up
was deliberate is unclear and not material.

---

### 3. Cruisers 3 ECHO — an abandoned race kept in Series A but dropped from Overall (2025)

On **05 Jun**, the Cruisers 3 race was effectively **abandoned** — all ten boats
are `RET` / `TLE` / `DNC`, **nobody finished**:

> 46 RET · 246 RET · 1038 RET · 2102 RET · 5795 RET · 307 TLE · 11 DNC · 35 DNC · 1792 DNC · 2855 DNC

HalSail's own published Cruisers 3 ECHO tables treat that day **inconsistently**:
- **Overall** doesn't include 05 Jun at all (it runs 29 May → 12 Jun).
- **Series A** *does* include 05 Jun, scoring those boats their RET/TLE points.

So Series A contains a race the Overall excludes, for the same fleet. We drop a
heat that nobody finished, which matches the **Overall** (parity-green) but not
**Series A** (the RET/TLE boats diverge). The two published tables can't both be
matched.

**Mechanism (Jun 2026).** Per-class tandem race membership (see the overview): the
05 Jun heat was included in the Series A tandem but not the Overall tandem. Slip or
intent is unclear and not material; the two tandems just carry different race sets.

---

### 4. One-design classes split the same calendar into Series A/B differently (2025)

On the one-design days (Saturday, Tuesday), each class keeps its **own** Series A
/ Series B boundary, because the sparse classes (ILCA, IDRA, Melges, …) sail only
a handful of races. The split can fall on the **same physical start**: on the **07 Jun 2025** 14:03
start, Fireball scores it **Series A** while IDRA 14 and Melges 15 (who started
alongside it) score it **Series B**.

In Sail Scoring we model a day as one series with the tandems as **sub-series**,
where a sub-series is a single shared set of races scored across every fleet. That
cannot represent two classes assigning the *same* start to different series. The
day's **Overall** reproduces exactly (each fleet scores only the races it sailed);
the per-class **Series A/B cells** diverge for the classes whose boundary differs
from their start-mates'.

Three classes (Dragon, SB20, Sportsboats) additionally have **one race that is in
their Series A/B but not their Overall** — the same Overall-vs-tandem inconsistency
as question 3; our Overall-sourced build can't see those races at all.

**Mechanism (Jun 2026).** Confirmed: the one-design Series A/B *are* independent
per-class race subsets (per-class tandem race membership — see the overview), so
two classes on one start genuinely land it in different series. There is no single
intended A/B calendar boundary.

**Impact / status.** Accepted as a modelling divergence (it is not a scoring bug):
the combined day-file reproduces every Overall and most A/B cells, but cannot
reproduce A/B for classes whose boundary disagrees with their start-mates' — because
our sub-series share one race set across fleets, while HalSail's tandems are
per-class. Closing this gap needs per-fleet race membership in a sub-series (see
the overview's implication). See the Saturday/Tuesday one-design groups.

---

### 5. Single-competitor heats — Thursday excludes, Saturday keeps — ✅ ANSWERED (2025)

**Answer (Jun 2026).** Same resolution as question 1: the exclusion is **manual SI
enforcement**, so the Thursday-vs-Saturday difference for the *same* fleet is just
human inconsistency, not a rule. There is nothing to reverse-engineer.

The evidence, for the record — Cruisers 3 IRC (boats 998, 5795):

- **Thursday**: 15 days sailed, **9 kept** — its single-boat days were struck, and
  all 9 kept heats have both boats finishing.
- **Saturday**: **5 kept**, including two single-finisher heats that were **not**
  struck: 21 Jun (`998` 1st, `5795` DNF) and 20 Sep (`998` 1st, `5795` DNC, scored
  `2/DNC`).

The same fleet's single-boat heats were struck on Thursday but left on Saturday —
a manual application that varied by day. This confirmed question 1's answer (a
hand-applied SI clause with misses) rather than posing a separate puzzle.

**Impact / status.** No engine rule (`sailscoring`#232 closed not-planned). The
Saturday cruiser residuals — Cruisers 3 IRC, Sigma 33, and the small (±1) net
offsets that ripple through the progressive **ECHO** chains (Cruisers 1/5A/5B ECHO)
when a mid-chain heat is or isn't struck — all trace here, and would only resolve
by replicating the manager's manual exclusions heat-by-heat (see question 1).
