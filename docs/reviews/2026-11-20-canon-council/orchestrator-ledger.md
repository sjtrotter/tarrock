# Orchestrator ledger — canon edit of 2026-11-23

Spec: `director-rulings-final.md` (sections A–I rulings, J edit order). Nothing here is
committed. This ledger maps every hunk to a PR unit (section J numbering) so the work can
be split into one-system-per-PR commits.

**Baseline.** A text-only snapshot of `docs/` taken before the first edit lives at
`/tmp/claude-1000/-home-betty-Projects-tarrock/e8879d1d-20ea-46b6-91c6-9f02393b4f58/scratchpad/orch-baseline-docs`
(`.md .html .js .json .svg .sh .py` only: `docs/` holds ~4.9 GB of `.blend`/image
binaries, and a full copy overran the tmpfs quota on the first attempt; that failed copy
was removed and replaced by this one, verified identical to `docs/` for every text file).
The change set is `diff -ru <baseline> docs` restricted to text files (with
`git diff --no-index` the binaries show as "only in docs" noise; ignore them).

Row format: `| unit | file:line (post-edit) | ruling | what changed | source |`.
Line numbers are as of the unit's completion; later units may shift them.

## How the work was run

Each unit was drafted by an Opus sub-agent under a written brief (rulings verbatim or by
section, file ownership, TBD-not-invent), one writer per file at a time, then validated
by the orchestrator against the rulings and the CLAUDE.md checklist. Each agent wrote the
fragment reproduced below. Because several units share files (world.md most of all), the
unit label on each row is what maps a hunk to its PR. Rows labelled with another unit's
number inside a later fragment are that unit's ripples, applied by whoever held the file.

Order run: 1 → 6 (phase 1: narrative, MQ21, characters) in parallel → 2, with MQ00 in
parallel → 3+5 and 7 in parallel → 4 and 6 (phase 2) in parallel → pending design-doc
needs and unit 8 (four quest groups) in parallel → council.

Orchestrator's own edits (validation fixes), not in any fragment:

| unit | file | what | why |
|---|---|---|---|
| 6 | quests/main/MQ21-the-shuffle.md:~156 | dropped "travel-worn" from the Dancer's-look note | invented detail; D.2 says appearance only |
| 6 | design/narrative.md:~194 | pristine state: the canon predecessor "is the Dancer at the Axis" (was "with the canon Dancer") | read as two people; the Dancer is the previous Fool |
| 4 | design/characters.md:~603 | Isolde Fenn: "the marsh beyond the hills" | match SQ-MERE-01 after unit 8-A dropped the compass word (Mere placement TBD) |
| 8-SLATE | quests/side/SLATE.md:~752 | same wording | same |
| 2 | quests/README.md:~57 | climate/season variants are written in plain words against the modelled state | unit 8-B's MQ20 snow variants needed a convention (A.11: derived state, never a flag) |


---

## Fragment: ledger-unit1

### Ledger fragment — unit 1 (Round-6 timing contract)

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 1 | docs/design/world.md:112 | A.7 | Mirrormarsh gate row: "or the Sun unbound" -> the Sun's Daybreak, carried; reads the Trump in hand (slotted or not, no Fortune), never the sky; Bindle lantern never counts; dated 2026-11-23 reversal note | rulings text; sol-r6:96, astra-r6:111, opus-r6:32 (Q3), fable-r6:34; ownership converged in r1/r2 (opus-r1:249, sol-r2:272, fable-r2:438) |
| 1 | docs/design/world.md:286-289 | A.5, A.6 | §Time clock bullet: clock keeps the Noonlands' hour (clock noon = Mirrormarsh midnight); rest sleeps to next morning, noon or midnight by the clock | rulings text; astra-r6:87, sol-r6:82 |
| 1 | docs/design/world.md:295-307 | A.4, A.5, A.6, A.8 | New paragraph in the clock bullet, "The office holds its moment": every encounter holds the clock; release lands at the held hour; unfinished encounter lets the clock run on, new attempt keeps its hour; noon gate (Sun, Moon); Star at night at the Mere; nothing skips the clock; two TBDs | rulings text; sol-r6:94, astra-r6:105, opus-r6:32, fable-r6:34 |
| 1 | docs/design/progression.md:137-140 | A.6 | §Waystations Rest: sleeps to next morning, noon or midnight by the clock; clock noon is the Sun's/Moon's hour | rulings text; opus-r6:32, fable-r6:34 |
| 1 | docs/design/technical.md:246 | A.5 | GameClock paragraph: "held through an Arcanum's encounter" | rulings text |
| 1 | docs/design/technical.md:261-267 | A.5, A.8 | New bullet "An encounter holds the clock": no advance during encounter; release stamps the start hour; admission checked once (Sun/Moon read clock noon; Star reads the sun query); admission never moves the clock | rulings text; astra-r6:105, sol-r6:94 |
| 1 | docs/design/technical.md:268-269 | A.6 | "Rest sleeps to morning" -> "Rest sleeps to a chosen hour" (morning, noon or midnight) | rulings text |
| 1 | docs/design/arcana.md:44-48 | A.5, A.8 | New design rule 9 "The office holds its moment" (links world.md §Time as owner) | rulings text |
| 1 | docs/design/arcana.md:52-55 | A.7, A.5 | Index gate line: XVIII "a true light the Fool carries"; XVII/XVIII/XIX wait for their hour | rulings text |
| 1 | docs/design/arcana.md:447-449 | A.8 | §XVII: vigil begins only at night at the Mere; the night holds; no dawn ends it | rulings text; fable-r6:34 |
| 1 | docs/design/arcana.md:469-470 | A.7 | §XVIII: hard-gated on a true light the Fool carries (Lantern, Wish, Daybreak), never the sky | rulings text |
| 1 | docs/design/arcana.md:476-477 | A.5, A.1 | §XVIII: Anti-Fool rises only at the Mirrormarsh's midnight (clock noon); release lands at that midnight | rulings text; opus-r6:28 (MQ18 :368) |
| 1 | docs/design/arcana.md:501-505 | A.5 | §XIX: lists open only at clock noon; clock holds through the bout; release at exactly noon; sunset at the clock's pace | rulings text; sol-r6:100, astra-r6:109 |
| 1 | docs/GLOSSARY.md:60 | A.5 | New row: Noon gate (incl. the clock hold) | rulings text |
| 1 | docs/GLOSSARY.md:61 | A.7 | New row: True light (carried Trump; never the sky; Bindle lantern never) | rulings text; combat.md:81 |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:26-30 | A.7 | Intro: "or the Sun unbound" -> "the Sun's Daybreak … never the sky itself"; arrival textures count updated (Daybreak by day/by night) | rulings text |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:42-43 | A.5, A.1 | Intro: reflection rises only at the Mirrormarsh's midnight (clock noon); Moon let go then | rulings text |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:184-185 | A.6 | Border Waystation tutorial: rest wakes at morning/noon/midnight by the clock; clock noon is the black water's hour | rulings text; sol-r6:265 |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:222-225 | A.7 | Arrival-texture precedence: admission reads the carried light, never the sky; Daybreak > Wish > Lantern | rulings text |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:227-236 | A.7 | Sun variant split: Daybreak by day (existing daylit text) and Daybreak by night (new carried-gold text) | sol-r6:96, astra-r6:111 (converged) |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:304 | A.1 | Querent "by morning" -> "before this night's out" | astra-r6:245 |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:390-397 | A.5 | New GATE block before the reflection rises: noon gate, wait or rest to clock noon, clock hold, release at that midnight, fall/turn-back lets clock run; wait-at-water TBD | rulings text; opus-r6:28, sol-r6:265 |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:539 | A.1 | Slugline Fog Lifting — DAWN -> MIDNIGHT | rulings text ("its dawn lines go"); opus-r6:28, astra-r6:72, sol-r6:63 |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:543-545 | A.5, A.1 | New note: release lands at the held hour (marsh midnight, clock noon); no dawn comes with the Moon | rulings text |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:549 | A.1 | "a low grey dawn" -> "under a plain midnight sky" | rulings text |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:588 | A.1 | Slugline Cleared Reeds — MORNING -> NIGHT | sol-r6:265, astra-r6:72 |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:680 | A.5 | WS table trigger: release lands at the Mirrormarsh's midnight, clock noon | rulings text |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:701-707 | A.5, A.6, A.7 | Consistency refs: gate read as Trump carried; world.md §Time noon gate/clock hold; progression.md §Waystations | rulings text |
| 1 | docs/quests/main/MQ18-the-path-that-lies.md:748 | A.7 | Open question precedence "(Sun > Wish > Lantern)" -> "(Daybreak > Wish > Lantern)" | rulings text |
| 1 | docs/quests/main/MQ19-the-first-sunset.md:28-30 | A.5 | Intro: lists open only at clock noon, clock holds through the bout, Sun let go at exactly noon, afternoon/sunset/night at the clock's pace | rulings text |
| 1 | docs/quests/main/MQ19-the-first-sunset.md:160-172 | A.5, A.6 | New GATE block at the challenge gate (noon bell; steward bars off the hour; wait or rest to noon; clock holds through lists and duel; fall/turn-back lets clock run; wait-at-gate TBD) + one Querent off-hour line (not a wink) | astra-r6 Q6 table / sol-r6:266 (gate at 158-160), opus-r6:28 (noon bell :143-145) |
| 1 | docs/quests/main/MQ19-the-first-sunset.md:362-366 | A.5 | New note at Aurel's loss: release lands here at exactly 12:00; hold ends; office crack is the release made visible | sol-r6:266 ("release before movement at 346-369"), fable-r6:28 |
| 1 | docs/quests/main/MQ19-the-first-sunset.md:397-399 | A.5 | Sunset set-piece note: clock runs from 12:00 at ordinary rate; ~six real minutes to sundown; cut scenes pause the clock | sol-r6:100, astra-r6:107 |
| 1 | docs/quests/main/MQ19-the-first-sunset.md:466-473 | A.5 | First Night note: post-release light is the clock's; gameplay between cut scenes plays in whatever light; full-dark readings of twilight lines TBD | sol-r6:100 |
| 1 | docs/quests/main/MQ19-the-first-sunset.md:619 | A.5 | WS table trigger: release lands at exactly clock noon; sunset plays on from it | rulings text |
| 1 | docs/quests/main/MQ19-the-first-sunset.md:629-633 | A.5, A.6 | Consistency refs: world.md §Time noon gate; progression.md §Waystations | rulings text |
| 1 | docs/quests/main/MQ19-the-first-sunset.md:674-679 | A.5 | New Open question: TBD when Aurel hands over Daybreak (two seats lean to the noon release; not ruled; stays at sundown until ruled) | sol-r6:100/266, astra-r6:109/278; opus/fable silent |
| 1 | docs/quests/main/MQ17-the-vigil.md:22-25 | A.8, A.5 | Intro: vigil begins only at night at the Mere; night holds until vigil ends; no dawn in either order | rulings text; fable-r6:34 |
| 1 | docs/quests/main/MQ17-the-vigil.md:46-48 | A.8 | Shoreline: `[If WS_SUN_UNBOUND]` variant for "the Mere has always been night" (sun sets here now; night arrival) | rulings text (needed by local-night rule in Sun-first order) |
| 1 | docs/quests/main/MQ17-the-vigil.md:94-104 | A.8, A.6 | New GATE block at the Jetty Head: vigil only at night; by day after the Sun the invitation waits for dark; wait or rest; one Warden by-day line | rulings text; sol-r6:62 ("After Sun, offer an evening invitation; the committed vigil holds its night") |
| 1 | docs/quests/main/MQ17-the-vigil.md:154 | A.5, A.8 | Warden: "there's no dawn here" -> "no dawn comes while a vigil's kept" (true in both orders) | fable-r6:34, opus-r6:28 (:152-153) |
| 1 | docs/quests/main/MQ17-the-vigil.md:379-381 | A.5 | Vigil's end: `[If WS_SUN_UNBOUND]` variant — the night the vigil began in has held, gives no dawn | fable-r6:34 (MQ17:362), sol-r6:264 |
| 1 | docs/quests/main/MQ17-the-vigil.md:656-659 | A.5, A.6, A.8 | Consistency refs: world.md §Time (Star's hour, clock hold); progression.md §Waystations | rulings text |

#### Ripple searches run

- `true light|true-light|Sun unbound|sun is unbound` over docs/ (excl. reviews, gauntlet*): fixed world.md:112, arcana.md Index + §XVIII, MQ18 intro/arrival/open question. arcana.md:260 (Lantern "counts as true light"), arcana.md:556 synergy note (Lantern/Wish/Daybreak), combat.md:81 (lantern never a true light), MQ09:414, fool-animation-manifest.md:126, SLATE.md:798, MQ18 frontmatter :8-13 (already says Daybreak) — all consistent, left. SQ-MIRRORMARSH-01 :19-20, :39-40, :66-67 still say "the Sun unbound"/"plain daylight"/"Sun" — not my file -> cross-unit. characters.md:586 — consistent (generic "true light").
- `next morning|sleeps to|sleep to|to morning|wake at|wakes at|until morning`: fixed world.md §Time, progression.md:137, technical.md:268. combat.md:244 (defeat wakes at last Waystation) — no clock claim, left. SQ-BASTION-01:46, SQ-MAW-03:18, SLATE.md:374, MQ09:43 — narrative "morning", not rest rules, left.
- `dawn|morning` with Mirrormarsh/MQ18/Moon: only MQ18 :292, :518, :524, :563 — all fixed.
- `midnight|clock noon|at noon|noon bell|12:00`: art-audio.md:144, combat.md:76, world.md:217, GLOSSARY Noonlands row, SLATE.md:828 — held-noon descriptions, consistent, left.
- `first sunset|one night|paused by|clock stops|hold.*clock`: technical.md:245 updated; arcana.md:69 (Index "Keep one night's vigil") consistent; characters.md:621/627, GDD.md:127, world.md:138/259/342, SQ-NOONLANDS-01:47, SQ-NOONLANDS-02:16/39, SLATE.md:829/848 — consistent with a noon release, left (SQ-NOONLANDS-02 needs a later-evening version -> cross-unit).
- `clock` in MQ17/18/19 and `night|dawn|morning|hour|wait|rest` in MQ17: handled lines listed above.

#### TBDs introduced

- docs/design/world.md:305-307 — how a noon-gated arena puts the Fool at its door on the stroke (a Waystation by the gate vs a place there to sit and wait: Opus vs Sol/Astra); and whether a rest names its wake hour by the clock or by the place (Sol: clock hour with local meaning shown; others silent).
- docs/quests/main/MQ18-the-path-that-lies.md:394-395 — how the wait is offered at the black water's edge (defers to the world.md TBD).
- docs/quests/main/MQ19-the-first-sunset.md:165-166 — how the wait is offered at the challenge gate (defers to the world.md TBD).
- docs/quests/main/MQ19-the-first-sunset.md:471-473 — full-dark readings for the Bramble and grain-road twilight lines when the Fool lingers.
- docs/quests/main/MQ19-the-first-sunset.md:674-679 — when Aurel hands over Daybreak (noon release vs sundown; Sol/Astra lean noon; director has not ruled).
- docs/quests/main/MQ17-the-vigil.md:98-100 — which clock hour is night at the Mere (waits on the Mere's placement, world.md:23 TBD).

#### Cross-unit needs

- docs/quests/side/SQ-MIRRORMARSH-01-the-one-truth-in-the-fog.md:19-20: "the Hermit's Lantern, the Star's Wish, or the Sun unbound, per `world.md`" -> "the Hermit's Lantern, the Star's Wish, or the Sun's Daybreak, carried (never the sky), per `world.md`". :39 "(Lantern raised, Wish's guiding glow, or plain daylight)" -> "(Lantern raised, Wish's guiding glow, or Daybreak's carried gold)". :66-67 "Lantern, Wish, or Sun" -> "Lantern, Wish, or Daybreak". (A.7; unit 8 or whoever owns the SQ.)
- docs/quests/side/SQ-NOONLANDS-02-the-reveller-afraid-of-the-dark.md:16-48: Sunny's scene is written for "the first night" only; with the sunset now in real clock time a player can miss it — add a later-evening version (sol-r6 Q6 smallest-PR list, astra-r6 Q6 manifest). Unit 8.
- MQ19:445 "the Spread's first true night since the Stall", :543-550 (one simultaneous worldwide sundown montage), :573-580 and :588 (global day/night begins world-wide) — globe/sky facts, not timing; unit 2/8.
- MQ17:476-496 and :623 star-visibility variants ("other regions have no night yet") — the night side has night before the Sun; sky model, unit 2/8.
- MQ17:16, :42-43 region identity ("night-locked", "always been night") and a day-at-the-Mere arrival presentation (Sun-first, by day) — unit 4/8 (frozen Mere). I added only a minimal Sun-first night variant and the day gate block.
- MQ18:50, :110, :171 sluglines DUSK at the border/fog-line — held-hour presentation at the antipode is unit 2/4/8, not timing.
- world.md §Time `WS_SUN_UNBOUND` bullet (:345-350 area) "The clock does not reset or jump at the unbinding" — still true; unit 2 may want to add that the release lands at exactly noon when it rewrites the sun bullets (I put that fact in the clock bullet instead).
- technical.md Unity half has no §Time mirror; unit 2's technical mirror should carry the encounter clock hold too.
- arcana.md:556 synergy note already names Lantern/Wish/Daybreak — no change needed; noted for completeness.

#### Could not implement cleanly

- Nothing blocked. The MQ19 handover timing is genuinely unruled (TBD above); the script keeps the handover at sundown, so between the noon release and sundown the flag is fired but the Trump is not yet handed over.

---

## Fragment: ledger-unit2

### Ledger fragment — unit 2 (Sky)

Files edited: docs/design/world.md, docs/design/technical.md, docs/design/npc-system.md,
docs/design/callings.md, docs/design/art-audio.md, docs/design/arcana.md, docs/GLOSSARY.md.
Not touched: progression.md (its only sky line, :137-140, is unit 1's and still true), GDD.md
(:212 "the sun joins it only when XIX is unbound" is still true as a summary). Line numbers
are post-edit.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 2 | world.md:50-52 | A.2, I (MQ00 Cliff sun) | §Layout: "on the twilight ring in permanent dawn" -> held sky keeps the sun on the horizon, a dawn that holds while the world is held at its equinox | rulings text; sol-r6:115, astra-r6:121, fable-r6 Q3 (:47-51) |
| 2 | world.md:155-157 | A.2 | Cliff sketch: "permanent dawn" -> while held at its equinox the pole is on the twilight ring; a dawn that holds | sol-r6:115, astra-r6:121 |
| 2 | world.md:255 | A.2, A.3 | Matrix Death row: mortality returns "and the year with it": orbit from the equinox, N spring / S autumn, seasons cycle | rulings text; sol-r6:117, astra-r6:120, opus-r6 Q3 |
| 2 | world.md:259 | A.9 | Matrix Star row: night "at that place (the sky query)" | rulings text; astra-r6:124 |
| 2 | world.md:260 | A.2 | Matrix Moon row: let go at Mirrormarsh midnight into an orbit starting where it hangs (no jump); tides at tide sites added | rulings text; sol-r6:88, astra-r6:97, opus-r6 Q5 |
| 2 | world.md:261 | A.2, A.9, A.11 | Matrix Sun row: "the sun begins to circle the world" -> the world turns (spin); night side's first dawn; days everywhere by the sky query; nocturnal content wherever night comes; drought side quests become resolvable as the drought breaks (climate event) | rulings text; sol-r6:94, astra-r6:95, astra-r6:257 (Sun never auto-completes the culvert) |
| 2 | world.md:272 | A.9 | Interaction rule: "the sun query plus any pall" -> "the sky query, pall included" | rulings text |
| 2 | world.md:277-279 | A.2 | Interaction rule: "WS_SUN_UNBOUND is the one row that changes what the sun does" -> three rows change the sky (Sun spin, Death orbit, Moon orbit) | rulings text; opus-r6 Q3 (:275-276), astra-r6:120 |
| 2 | world.md:280-281 | A.11 | New interaction rule: seasons, tides, weather, stages, climate events are derived state, never flags | rulings text |
| 2 | world.md:283-286 | A.2 | §Time retitled "the clock and the sky"; intro names the two facts | — |
| 2 | world.md:314-328 | A.2 | New bullet "The held sky": tidally locked, stopped at an equinox; office/motion table (Sun spin, Death orbit, Moon orbit); any order; nothing jumps | rulings text; fable-r6 Q3, sol-r6:84, astra-r6:89 |
| 2 | world.md:329-343 | A.2 | "Held hours" (replaces "One sun, stalled"): twilight ring runs through both poles only while held at the equinox; held hour is held in the day, not the year — after Death its sun climbs/sinks with the season | sol-r6:86, astra-r6:93, fable-r6 Q3 ("held in the day, not the year") |
| 2 | world.md:344-357 | A.2 | New bullet "The tilt and the poles": ~8°; dated reversal of "no tilt" (2026-11-20); poles before/after Sun/Death; never high day, never fully dark; look TBD | rulings text; opus-r6 Q3 (never full dark), fable-r6 Q3, sol-r6:86, astra-r6:91 |
| 2 | world.md:358-367 | A.2, A.3 | New bullet "Death and the year": orbit from the equinox, N spring / S autumn, 28 days, four 7-day seasons, ~2.8 h / ~11 h, reason on record, counts from Death's stamp, seasons before or after days | rulings text (A.3) |
| 2 | world.md:368-379 | A.2, A.5 | New bullet "The Sun and the days" (replaces the old WS_SUN bullet): spin, each place its own hour, release at clock noon, first sunset at clock pace, night side's first dawn, keeps the season; "does not reset or jump" kept verbatim | rulings text; sol-r6:94, astra-r6:95/105 |
| 2 | world.md:399-416 | A.2 | "The moon" rewritten: near, bound over the Mirrormarsh turning with the world; red whenever in the shadow (shadow wider than tilt); Sun bound = red moon; Sun turning = red hour at Mirrormarsh midnight, daily phases; release orbit built through its position, slides out, red again only at lunar eclipses; numbers TBD | rulings text; opus-r6 Q3 (red hour, umbra wider than tilt), fable-r6 Q3 (every phase in a day), sol-r6:88/109, astra-r6:97 |
| 2 | world.md:417-428 | A.2 | "Eclipses": existing each-light-eclipses-the-other kept; Sun-first daily eclipse total while year held; after Death TBD (partial vs eclipse seasons); Moon-first cycles TBD; eclipses are local | sol-r6:90, astra-r6:99, opus-r6 Q3, fable-r6 Q3 (disagree after Death -> TBD) |
| 2 | world.md:433-439 | A.12 | New bullet "Tides": none while both still; small sun tide after the Sun; moon tides after the Moon; named tide sites; sites/amplitudes/sun-tide visibility TBD; safe exit; no quest needs a tide | opus-r6 Q3/Q5, sol-r6:209-211, astra-r6:202-204; fable-r6 Q5 dissents on sun tide -> TBD |
| 2 | world.md:440-452 | A.9 | New bullet "The sky query": the only time-of-day gate; WS_SUN_UNBOUND = days exist, never day here; quest variants against the query; noon gate is the one clock-read rule | rulings text; opus-r6 Q3 ([If DAY HERE]), sol-r6:94, astra-r6:124 |
| 2 | world.md:453-485 | A.10 | New §Time as reward: stages at days 3/15/40 per release (content TBD per region); world goes on without the Fool; witnessed vs heard; NPC life beats; seasonal Callings; sky recurs; nothing gated, no meters, rushing fine, waits pay no shifts | rulings text; sol-r6:152/187-191, astra-r6:160/172, opus-r6 Q4, fable-r6 Q4 |
| 2 | world.md:487-516 | A.11, A.12 | New §The world underneath: model runs for all regions, keeps clock rules; climate events (thaw, first frost, ice retreat, meltwater flood, drought breaking) keyed off state, once + seasonal versions, list TBD; derived state never a flag / never in requires; never removes access; seeded weather (storms after Tower); runtime list; solver offline advisory, never SSOT | rulings text; sol-r6:207/219, astra-r6:200, opus-r6 Q5, fable-r6 Q5 |
| 2 | world.md:526 | A.10 | §Global states: new `RELEASE_STAMPS` save value (READING_ORDER precedent), clock day+hour per release; sky, stages and life beats read it | rulings text; opus-r6 Q6 ("§Global states day stamps"), fable-r6 Q4 ("three day stamps") |
| 2 | world.md:544 | A.2 | Motif "Sun unbound before Moon": adds the red hour each midnight | rulings text |
| 2 | world.md:545 | A.2 | New motif "Death unbound before Sun": seasons before days | opus-r6 Q3 (new motif), fable-r6 Q3 ("seasons before days") |
| 2 | technical.md:39-110 | A.9, A.11, A.12 | New engine-neutral section "The sky and the world underneath (both forms)": inputs, pure sky query, offline bake (advisory), modelled regional state, ClimateEventDefinition + ledger, derived stages, seeded WeatherTable, TideSiteDefinition, golden vectors, save values, lints, test surfaces | rulings text; sol-r6:205-219, astra-r6:198-213, opus-r6 Q5, fable-r6 Q5 |
| 2 | technical.md:246 | A.12 | Godot data-model table: row for SkyDefinition / ClimateEventDefinition / WeatherTable / TideSiteDefinition | opus-r6 Q6 (definition names) |
| 2 | technical.md:325-337 | A.9 | Godot §Time: "The sun is not the clock" -> "The sky is not the clock": sky query by place, season drift; TimeBand after the Sun from the sky query at the NPC's place; **owed** note on shipped ScheduleService.band_at | rulings text |
| 2 | technical.md:343 | A.9 | Unit 1's "the Star's reads the sun query" -> "sky query" (term rename) | — |
| 2 | technical.md:349-353 | A.11 | Godot §Time: sky query and world model are RefCounted services; model steps from GameClock, not a region's _process | sol-r6:201, astra-r6:192 |
| 2 | technical.md:384-385 | A.12 | Godot save IDs-only list: adds sky and world-model values | — |
| 2 | technical.md:465 | A.12 | Godot testing table: "Sky and world model" row (once built) | — |
| 2 | technical.md:656-657 | A.12 | Unity RegionDefinition gains globe place and pall; Unity row for the sky definitions | — |
| 2 | technical.md:692-713 | A.5, A.6, A.9 | New Unity "### Time": game clock, encounter clock hold (carried from unit 1), rest to chosen hour, sky/world-model services in the core scene | unit-1 ledger cross-unit note; rulings A.5/A.6 |
| 2 | technical.md:761-764 | A.12 | Unity save system: clock and sky values bullet | — |
| 2 | technical.md:821 | A.12 | Unity testing table: "Sky and world model" row | — |
| 2 | npc-system.md:43 | A.9, A.2 | Layer 6 row: day/night and season *here* (sky query); pool also exists after WS_DEATH_UNBOUND (seasons) | rulings text; astra-r6:127, fable-r6 Q3 (npc-system:43) |
| 2 | npc-system.md:58-66 | A.9 | Layer 6 note: season lines wait on Death; which line plays reads the sky query at the NPC's place, never the flag | rulings text; sol-r6:128 |
| 2 | npc-system.md:110-113 | A.10 | New para: memory keeps witnessed or heard | rulings text; astra-r6:174, opus-r6 Q4 |
| 2 | npc-system.md:115-126 | A.10 | New para "Life beats": authored beats due at stages; not an aging sim; deaths scripted; no thread lost to absence (continuation); count and which release they count from TBD | rulings text; sol-r6:179, astra-r6:180, opus-r6 Q4 vs fable-r6 Q4 (release key differs -> TBD) |
| 2 | npc-system.md:153-156 | A.9 | §Daily life: schedules read the sky query at the NPC's place; each place its own hour after the Sun | rulings text |
| 2 | callings.md:80-94 | A.10 | New §Seasons and the work: after Death, work follows the local season via data, same archetype, every role open in every season, two examples, per-role TBD; waits pay no shifts | rulings text; sol-r6:165/190, astra-r6:176 (examples converged: winter stores, Groundskeeper paths) |
| 2 | callings.md:137 | A.2, A.10 | Noonlands row: Sun-only "seasonal" -> day's work can finish and evenings come; seasonal once Death is unbound too | sol-r6:167-173, opus-r6 Q3 (callings:121), fable-r6 Q3 |
| 2 | art-audio.md:148-151 | A.2, A.9 | Light bullet: vector is the sky query's; after Death a held hour's shadows drift with the season before days; 3D takes the same vector | sol-r6:126, astra-r6:127, opus-r6 Q3 (art-audio:147-148) |
| 2 | art-audio.md:206-212 | A.10 | Almanack: firsts witnessed (sketched) vs heard of (written as told); season/weather/tides/eclipses ahead; page names, layout, forecast reach TBD; a diary, no percentages/streaks | rulings text; opus-r6 Q4, fable-r6 Q4, sol-r6:175, astra-r6:178 |
| 2 | arcana.md:369-372 | A.2 | §XIII Unbinding: mortality "and with it the year" (card defence: a thing that cannot end cannot have an autumn) | rulings text |
| 2 | arcana.md:494-495 | A.2 | §XVIII Unbinding: the moon leaves its place and keeps its own month | rulings text |
| 2 | arcana.md:514 | A.9 | Daybreak Past: daylight = day here by the sky query | rulings text |
| 2 | arcana.md:521-522 | A.2 | §XIX Unbinding: "day and night begin" -> the world turns again; days begin everywhere | rulings text |
| 2 | GLOSSARY.md:55 | A.2 | The day: clock keeps the Noonlands' hour; WS_SUN_UNBOUND sets the world turning | — |
| 2 | GLOSSARY.md:56 | A.2 | Held hour: held in the day, not the year | fable-r6 Q3 |
| 2 | GLOSSARY.md:58 | A.2 | Twilight ring: through both poles only while held at the equinox; tilts with seasons; sweeps with the Sun | astra-r6:93 |
| 2 | GLOSSARY.md:59 | A.2 | Red moon: red while Sun bound; red hour after; lunar eclipses after the Moon | rulings text |
| 2 | GLOSSARY.md:60-64 | A.2, A.3, A.9, A.10, A.11 | New rows: Red hour, The year, Sky query, Aftermath stages, Climate event | rulings text |

#### Ripple searches run

- `no tilt|permanent dawn|permanent low|twilight ring|red moon|stalled moon|sun begins to circle|circling|circle the world|day/night cycle|seasons begin|seasonal` over docs/ (excl. reviews, gauntlet): fixed world.md :50, :155, :253, :259, :313-322, :342-363; GLOSSARY :55-59; callings :121. Left: world.md:22-23 "stalled sun/moon" (Layout fixed points, true of the bound sky, unit 4's section); callings.md:148 "stalled sun" (true); MQ13:754 "the Stillmarsh's first autumn" (consistent with S autumn); MQ19:619/647 and SQ-NOONLANDS-02:65/71 -> cross-unit.
- `sun query|sky query|time band|TimeBand`: renamed in world.md:272, technical.md:325, :343. npc-system.md:148/166 "time bands" (shape only, consistent). Godot code `systems/npc/time_band.gd` / `schedule_service.gd` reads the clock hour after WS_SUN_UNBOUND: now disagrees with the doc; recorded as an owed item in technical.md:335 (cannot edit godot/).
- `WS_SUN_UNBOUND` in design docs not mine (combat, characters, art-bible, narrative, progression, README, quests/README, TEMPLATE): only quests/README.md:47 (variant convention example) -> cross-unit (sky-query variant convention).
- `eclipse|red moon|tilt|equinox|first true night|first night|world-wide|season|no night|night yet|frozen moon|moon.*fixed` over quests/: findings listed under Cross-unit needs. "tilt(ed)" hits are body language/props, irrelevant; "world-wide" hits are non-sky flag effects, consistent.
- `[If WS_SUN_UNBOUND` / `[If NOT WS_SUN_UNBOUND` over quests/: 30 sites; the ones that assert a particular hour *here* from the flag are listed below (flag-as-day). MQ04:53, MQ10:52, MQ02:51, MQ05:48/68/549, MQ09:431, SQ-NOONLANDS-01:47, MQ18:227/233 (unit 1 already reads "and it is day/night over the marsh") are consistent (they say days exist, not which hour) and were left.
- `stars|real stars|starlight` with `WS_SUN_UNBOUND`: MQ16:53, MQ03:377 claim stars from the Sun flag alone -> cross-unit.
- arcana.md §XVI "Visible from every region" and world.md:256 Tower row "visible from everywhere" (rulings §I): not a sky fact and not my rows/sections -> left for unit 4.

#### TBDs introduced

- world.md:355-357 — how polar light looks before/after Sun and Death (geometry stated; presentation TBD at the globe prototype).
- world.md:345 — exact tilt figure "about 8°", tuned at the globe prototype (ruling says ~8°).
- world.md:415-416 — the moon's distance and size, its month, its orbit's tilt, the red hour's length.
- world.md:419-420 — which Moon-first cycles eclipse the frozen sun (orbit-dependent; opus's "always at its first new moon" is single-seat).
- world.md:423-426 — after Death, whether the Sun-first daily eclipse thins to partial at the solstices (opus) or comes only in eclipse seasons (sol, astra, fable).
- world.md:436-438 — tide sites (which, how many: seats proposed 3, 3-5, 4, 6), amplitudes, and whether the sun tide alone shows (fable said tides constant while the Moon is bound).
- world.md:460-462 — what each aftermath stage holds and which regions get stage art (seats' day-by-day calendars not canonised).
- world.md:497-498 — which climate events each region has and their thresholds.
- technical.md:53 — moon distance/size/month in SkyDefinition (mirrors world.md TBD).
- technical.md:61 — climate-table sample counts and layout.
- technical.md:66 — world-step size and response rates (seats: game hour / hourly / day tick).
- npc-system.md:124-126 — how many named NPCs carry life beats; whether a beat counts from Death's release (fable) or the NPC's own region's release (opus).
- callings.md:89 — which roles change with the season, and how (per role, content pass).
- art-audio.md:210-211 — Almanack page names, layout, forecast reach (opus: Sky/Firsts/Weather/Tides/The Year; fable: Sky/Year/Firsts, 3-day forecast).

#### Cross-unit needs

General (owner of quests/README.md and quests/TEMPLATE.md):
- quests/README.md:45-47 — add the sky-query variant convention: "A scene that differs by the hour *here* marks `[If DAY HERE: …]` / `[If NIGHT HERE: …]` (world.md §Time, the sky query) — never `[If WS_SUN_UNBOUND]` for an hour; `WS_SUN_UNBOUND` only says days exist." And: "`requires` may not name an aftermath stage, season, tide, weather or climate event (world.md §The world underneath)." TEMPLATE.md:60 likewise gains the `[If DAY HERE]` / `[If NIGHT HERE]` form.

Quest lines the sky makes false (unit 8 unless noted):
- MQ17-the-vigil.md:505-510 — `[If NOT WS_SUN_UNBOUND — the Spread is still sunless…]` "Elsewhere … the other regions have no night yet to show it in … When WS_SUN_UNBOUND fires later, they arrive all at once" -> "Elsewhere on the night side the stars come in at once; on the day side they wait for the Sun's turning to bring a night there, and arrive with each place's first dusk." (night side has night before the Sun: world.md §Time Stars).
- MQ17-the-vigil.md:642 — "otherwise set now and fully visible once WS_SUN_UNBOUND fires" -> "otherwise at once on the night side, and on the day side once the Sun's turning brings night there".
- MQ18-the-path-that-lies.md:385 — "hangs the Moon, fixed, full," -> "hangs the Moon, fixed and red," (the bound moon at the Mirrormarsh's midnight is always in the shadow: red moon or red hour).
- MQ19-the-first-sunset.md:476 — "the Spread's first true night since the Stall" -> "the Noonlands' first night since the Stall".
- MQ19-the-first-sunset.md:574-581 — montage "As the first dusk rolls out from the Noonlands … the whole Spread feeling one sundown at once" -> "As the world turns, each region registers it at its own hour: dusk spreading from the Noonlands on one side, the night side's first dawn on the other, a low sun beginning to circle the poles. One bark each … the whole Spread feeling the same turning." (individual region bark examples depend on placement: unit 4).
- MQ19-the-first-sunset.md:605-606 — "the first night of the rest of the world settles in for good" -> "the Noonlands' first night settles in, and the world turns on under it".
- MQ19-the-first-sunset.md:610-611 — "the wider night now falling over the whole Spread" -> "the wider world, turning now, day on one side and night on the other".
- MQ19-the-first-sunset.md:619 — "the global day/night cycle begins world-wide; nocturnal content unlocks everywhere" -> "days begin everywhere, each place at its own hour; nocturnal content unlocks wherever night comes".
- MQ19-the-first-sunset.md:647 and SQ-NOONLANDS-02:71 — callings quote "post-MQ19 becomes seasonal" -> "post-MQ19: the day's work can finish and evenings come; seasonal once Death is unbound too".
- SQ-NOONLANDS-03-the-harvest-hands-wager.md:44 — "With real days and seasons returned" -> "With real days returned (and, once Death is unbound, real seasons)".
- MQ16-already-falling.md:53-55 — `[If WS_SUN_UNBOUND: night has been let back … against real stars]` -> `[If NIGHT HERE: …a black silhouette against the night]` plus `[If WS_STAR_UNBOUND: …against real stars]` (stars are the Star's, not the Sun's).
- MQ03-the-endless-harvest.md:377-379 — `[If WS_SUN_UNBOUND: it is a night when the Fool finishes — … first honest starlight]` -> `[If NIGHT HERE: …]`, and the starlight only `[If WS_STAR_UNBOUND]`.
- MQ13-an-ending.md:49-50 and :153 — `[If WS_SUN_UNBOUND: the marsh lies under a genuine night now…]` / "First night I've felt the cold of" -> `[If WS_SUN_UNBOUND and NIGHT HERE: …]` with a by-day reading (the Stillmarsh's hour after the Sun is the sky query's; its placement is unit 4).
- MQ15-terms-and-conditions.md:52-53 ("a real dusk") and :516-517 ("a real dawn is breaking") -> sky-query variants (day/dusk/night here); a fixed hour cannot follow from the flag.
- MQ10-round-and-round.md:481-482 — "the gaslamps dim as real evening comes on" -> reads the hour here (`[If NIGHT HERE]` / by day: "as the real day shows through").
- MQ09-the-light-on-the-mountain.md:47-49 — "a real evening tries to gather at the ridgelines" -> "the real day tries to turn at the ridgelines" (no particular hour from the flag).
- MQ05-the-same-old-song.md:445-447 — "the Chantry gets its first evening in three hundred years" asserts the hour at release; -> "its first turning hour" or a sky-query variant. (The Chantry's own held hour after the Sun, MQ05:48-50, is a tableau/pall question: unit 3/4.)
- MQ20-the-last-trumpet.md:75-78 and :619-622 — `[Else: the light here never changes …]` is false: MQ20 requires WS_DEATH_UNBOUND, so the year turns and the Hollows' light changes with the season even while the Sun is bound. The `[If WS_SUN_UNBOUND: a real dusk … first night]` reading must also follow the sky query (near the pole the sun circles low and may not set). Needs a seasonal (Death-bound-Sun) reading. Unit 8 (and unit 4 for Hollows latitude).
- MQ02-between-the-pillars.md:43, :163, :201, :211, :312, :351-354, :580 — "frozen moon(light)" is still true of the bound moon's *place* in both Sun states, but the bound moon is red (dim, coppery), not silver; :354 "frozen where it is, never will" is false once WS_MOON_UNBOUND fires. Whether the Veil's silver light is its pall's own light is region identity: unit 4, then unit 8.
- SQ-MERE-01-what-the-lake-holds.md:51-52 — "year's coin-worth becomes a season's" uses year/season as measures before Death may have unbound; low priority, unit 8 (sol-r6:277).

Other docs:
- godot/systems/npc/schedule_service.gd `band_at` and time_band.gd: derive the band from the sky query at the NPC's place, not the clock hour (technical.md:335 owed note). A Systems Gauntlet item; not a docs unit.
- Unit 3 (real wind): world.md §The world underneath's "Weather" bullet (world.md:508-509) says only that weather is seeded per region/season/sky state; unit 3 should link its tableau/wind section from there and settle what weather a bound region's air carries before the Sun (seats: standing weather before the Sun, travelling weather after). npc-system.md layer 6 still gates weather lines on WS_TOWER_UNBOUND (storms) only; unit 3 decides whether non-storm weather lines exist before it.
- Unit 4 (regions): the Tower row (world.md:258) and arcana.md §XVI "visible from every region" (rulings §I); region climate bands that technical.md:62-68's bake asserts; the Hollows' latitude for polar light; which regions get aftermath-stage art.
- GDD.md: no change needed (summary at :212 still true).

#### Could not implement cleanly

- The Godot code (TimeBand / ScheduleService) now disagrees with technical.md §Time (Godot): it reads the clock hour after WS_SUN_UNBOUND where the doc now says the sky query at the NPC's place. I may not edit godot/; recorded as an owed item at technical.md:335.
- Weather before the Sun is half-owned by unit 3 (wind/tableau); I wrote only the seeded-table contract and the Tower storm rule, no statement about what bound-region air does.

---

## Fragment: ledger-unit3-5

### Ledger fragment: units 3 (real wind, tableau contract) and 5 (the Fool's wake)

Unit 3 and unit 5 hunks are kept apart: in world.md the wake is its own `### The Fool's wake`
subsection (world.md:583-623) appended after the unit-3 section (a contiguous added block, split
at the `###` heading); in art-audio.md it is a separate `## The Fool's wake` H2 (art-audio.md:213-231)
after the Region color scripts table, far from the unit-3 hunks at 120-176; in GLOSSARY.md the wake
row is at :46, away from the unit-3 rows at :12 and :59.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 3 | docs/design/world.md:385-390 | B.3, B.1 | Palls bullet: a pall is the office's, not the weather's; wind blows through/under, free cloud and rain cross it, no wind thins/shreds/clears it, only the unbinding lifts it; TBD whether its visible body drifts (renewed in place) or stands unmoved; Mirrormarsh against-the-wind fog as candidate | sol-r7:35, astra-r7:17-19, opus-r7:31, fable-r7:23 (converged core); body-drift split sol/astra vs opus/fable; against-wind opus-r7:31 |
| 3 | docs/design/world.md:516-520 | B.1, A.12 | Weather bullet: weather blows in bound regions (office holds only its tableau); before the Sun it stands (steady winds, local weather, cloud/rain moving, no travelling fronts); after the Sun it travels. Tower storms line kept | rulings text; sol-r6:208, astra-r6:201, opus-r6:34, fable-r7:27 (all four: standing before Sun, travelling after) |
| 3 | docs/design/world.md:528-581 | B.1, B.2, D.12 | New `## What the Stall holds (the office holds its act; the air moves around it)`: tableau defined (act, people, cloth, things, held water surface; pose or loop; named per region); air by physics (heat/cold, relief, sea/land breezes held one way until the Sun, tides once they exist, cloud/rain/snow/dust/unheld water); shelter and the Axis exception; place left for region climates (§Regions, unit 4); held thing does not answer, air goes round; unbinding is not the first wind; old roads in wind only, never heat, prototype TBD; card defence; reversal of 2026-07-31 recorded with link to history; TBD list | rulings text; tableau/loop: sol-r7:9-11, astra-r7:11, opus-r7:21, fable-r7:21-24; breezes: opus-r7:25; shelter: sol-r7:71-73, astra-r7:44; not-first-wind: sol-r7:15, astra-r7:15, fable-r7:30; card defence opus-r7:86-90, fable-r7:68-70, narrative.md §Between deals |
| 3 | docs/design/art-audio.md:120-134 | B.1, B.2 | "Bound regions hold their breath" rewritten as "The office holds its breath; the land breathes": live wind/weather from the first hour; only tableau assets posed/looped, take no weather; contrast shots; held cloth never flutters or flaps audibly; held water glassy, unheld water laps; motes tableau-only; tableau sound loops over a varying weather bed; living drift TBD | sol-r7:19-21, astra-r7:23-25, opus-r7:61, fable-r7:27 |
| 3 | docs/design/art-audio.md:135-141 | B.1 | New "Where held cloth meets the wind": converged read (no answer; free grass/grit agree on the wind; carried things go round) + TBD list (old-wind lean, lee calm vs no still pocket, hum vs silence, wet/snow) | sol-r7:31, astra-r7:27,42, opus-r7:44-49, fable-r7:42-47 |
| 3 | docs/design/art-audio.md:142-147 | B.2 (C.2 compatible) | Touch bullet rescoped to "A tableau still yields to touch": Fool and Pip displace, held things settle back; "nothing moves on its own / the one motion allowed / still frame has no moving thing" removed; marked narrowed 2026-11-23 | opus-r7:62, fable-r7:56, sol-r7:101, astra-r7:110 (touch kept by all four) |
| 3 | docs/design/art-audio.md:148-156 | B.2 | New "Superseded 2026-11-23 (kept for the record)" bullet: summarises the old no-wind rule, the displacement-only rule and the 2026-07-31 "wind-combed is a shape, not a movement" ruling, and records the reversal | rulings text |
| 3 | docs/design/art-audio.md:170-176 | B.1 | "Unbound regions gain motion" -> "Unbinding gives the tableau to the weather": held things answer the wind already blowing (banner swings round, held grass bends, held pool's first ripple); loop dissolves; weather does not switch on (Tower storms still wait) | sol-r7:21, astra-r7:27, opus-r7:65, fable-r7:30 |
| 3 | docs/design/npc-system.md:158-164 | B.1 | "Bound regions are deliberately static" -> "Bound regions hold their routines": tableau-still routines kept, wind and weather move around them; "posed mid-flutter" parenthetical replaced by link to world.md; cloth question pointed at world.md TBD | sol-r7:69-70 (npc row), opus-r7:73, fable-r7:59 |
| 3 | docs/GLOSSARY.md:12 | B.1 | New term **Tableau** | rulings text; opus-r7:71, fable-r7:58 |
| 3 | docs/GLOSSARY.md:59 | B.3 | **Pall** row: office's, not the weather's; wind through/under never thins or clears it; only the unbinding lifts it | opus-r7:70, fable-r7:57, astra-r7:66 |
| 3 | docs/quests/main/MQ01-the-greatest-trick.md:42-43 | B.3 | Checked, no edit: "snap crisp in a wind that never quite stops" carries no posed/illegal caveat; legal as written | sol-r7:72, opus-r7:79, fable-r7:66 |
| 3 | docs/quests/main/MQ06-the-longest-engagement.md:48 | B.3 | Checked, no edit (also :54, :56 "faint on the wind", "the bunting snaps on"): no caveat; legal | sol-r7:72, opus-r7:79, fable-r7:66 |
| 3 | docs/quests/main/MQ08-the-gentlest-hand.md:270 | B.3 | Checked, no edit (also :301 "barely above the wind"): no caveat; legal | sol-r7:72, astra-r7:69, opus-r7:79 |
| 5 | docs/design/world.md:583-623 | C.1, C.2, C.3, B.4 | New `### The Fool's wake`: stirs grass, cloth, hair, embers, ash, dust, leaves, snow; grows with movement, never above a light breeze; Pip has no wake; free things stay moved; held things move inside the tableau and spring back; office's own effects never move (pall, lying fog, pour, held mechanism, hung masonry); "other things... do not move on purpose" verbatim; never clears a pall or gate, never true light, no combat/stealth/traversal/fire/clue effect, no button/meter; play use atmosphere first, candidate tells (also Seek-findable) TBD; both forms; numbers TBD with draft range; flame/ember TBD; card defence | rulings text; sol-r7:83-106, astra-r7:86-118, opus-r7:100-158, fable-r7:89-131 |
| 5 | docs/design/art-audio.md:213-231 | C.1, C.3 | New `## The Fool's wake` (look): one field added to the world's wind, free things take both, tableau assets take only the wake and settle back; shape (push ahead, short trail, nothing at rest, no aura, no fight clutter); 3D form (shaders + particle forces, no cloth/fluid sim, walls cut it); 2D form (ground-plane field, grass shader, particles, cloth skew/stir frames, same reach in side-view); Pip touch only | sol-r7:93-95, astra-r7:98-99, opus-r7:131-137, fable-r7:104-108 |
| 5 | docs/GLOSSARY.md:46 | C.1, C.2, B.4 | New term **The Fool's wake** (disambiguated from "wake spot") | rulings text |

#### Ripple searches run

Terms (over docs/ excluding reviews/, gauntlet*, godot): `no wind|still air|airless|wind-combed|hold their breath|holds its breath|hold its breath|motionless|nothing moves|windless|breeze`; then `rippl|unmoving|hanging in the light|posed mid|mid-flutter|weather never|no weather|without disturbing|stillness|has moved|not one mote|still as|perfectly still`; then `weather rotation|wind returns|weather returns|first wind|no weather`; then `wind|breeze|posed|shape, not|stiff|flutter|snap` in MQ01/MQ06/MQ08; `wind|weather|cloud|rain` in MQ16/MQ07/MQ18/MQ19/MQ03.

Fixed (my files): art-audio.md:120-141 (all three bullets), :155-158 (unbound bullet), npc-system.md:158-162, GLOSSARY Pall row.

Made false by the new rule, not my files (see Cross-unit needs): narrative.md:20, MQ21:553, world.md:160 (§Regions, Cliff), MQ09:71, art-bible.md:124-129 and :282-284, MQ16:420/:429/:480 (conditional), npc-system.md:43/:187 (layer 6, outside my licence).

Left, legitimately still (held tableaux, held water, shelter, figures of speech, the Axis):
- art-audio.md:191 Noonlands "a sun nailed motionless" (the held sun); art-audio.md color-script rows Prestige (confetti frozen mid-fall), Longroad (banners stiff), Stillmarsh (water that never ripples), Mere (glass-still water) — tableau signatures; Veil "mist ... never drifts" waits on the pall-body TBD (world.md:387).
- art-bible.md:84, :87 (Justice stillness, Temperance mid-pour) — tableau poses.
- world.md:62 and MQ21:45, :107, :347 — the Axis, weather never touches it (named exception).
- world.md:92 (§Hydrology) "the Mere's held-breath stillness" — held water.
- MQ02:164 dust hanging motionless in the scriptorium shaft, MQ02:313 owl "unmoving as everything else" (indoor tableau; see need 9 on "everything else").
- MQ04:300, MQ10:106, :315, MQ11:274, MQ16:50, SQ-SPIRE-01:42, :76 — held figures, mechanisms, masonry.
- MQ10:293 "cold, still air" under the Wheel — shelter.
- MQ05:259 "The town holds its breath", MQ18:410 "the fog holds its breath" — figures of speech.
- MQ13:41-45, :53, MQ17:45-50, MQ18:384, :484-485 — held water surfaces/reflections; their extent is region identity (unit 4, unit 8; need 6).
- MQ20:93 "Wind moves along the terraces without disturbing a single blade of the trimmed grass" — the model held/free contrast; legal if the Hollows' sketch names the trimmed terraces as tableau (need 7).
- MQ07:333-337 banners fold when "the wind that kept them flying" stops — the train's own wind, legal (optional polish, need 8).
- MQ00 — not touched (unit 6 handled; :79 wind-combed grass and :226 "a wind that isn't there" stand).
- MQ01:42-43, :183-191, :215; MQ06:48, :54-56; MQ08:270, :301 — checked, no edit; no posed/illegal caveat existed in those files.

#### TBDs introduced

- world.md:387-390 — pall's visible body: drifts with the wind while renewed in place (sol, astra) vs stands unmoved like a held thing (opus, fable); Mirrormarsh fog against the wind (opus only) as a candidate.
- world.md:562-566 — old roads: wind/transport stage, region-scale local wind model, road storage and strength cap (D.12; prototype).
- world.md:574-581 — (a) every hem of a tableau's people held vs some free (opus/fable held; sol/astra free hems); (b) bound region's ordinary people in the act (cloth held) or outside (cloth free) (sol/astra/opus outside; fable reads npc-system's static NPCs as the office's people); (c) rain wets / snow settles on held things (sol: rain strikes and runs off; opus/fable: neither; astra silent); (d) living drift before unbinding, and leaf-fall while Death is bound (opus/fable keep drift for unbinding/Death; sol/astra let loose matter, pollen drift).
- world.md:603-607 — which wake tells ship (card corner lifting: fable; brushing cover off finds: opus; sol/astra atmosphere/observation only). All must also be Seek-findable.
- world.md:612-615 — wake numbers (draft range from the four seats, marked not canon).
- world.md:617-619 — held flame leans to the wake and settles (opus) vs office effect that never moves (sol/astra on Corse's flame); cold embers glow briefly (opus, fable) vs only live embers stir (sol, astra).
- art-audio.md:132-134 — living drift (points at world.md).
- art-audio.md:137-141 — old-wind lean (opus, fable) / lee calm (opus) vs no still-air pocket (astra) / hum (opus) vs silence (fable, astra: no flutter sound) / wet and snow (as world.md).

#### Cross-unit needs

1. docs/design/narrative.md:20 — "The land lives in a golden, airless *pause*." is literally false now. Proposed: "The offices hold the land in a golden *pause*; only the air was never held." Seats: sol/astra/opus replace; fable-r7:63 would keep it as a figure of speech ("director's call"). Owner: narrative.md's unit.
2. docs/quests/main/MQ21-the-shuffle.md:553 — "Golden, and airless, and pretending." Proposed: "Golden, and held, and pretending." (or keep as figure per fable-r7:63). Unit 6/8.
3. docs/design/world.md:160 (§Regions, the Cliff; unit 4) — "a bright, motionless cloud deck below the lip" -> "a bright cloud deck drifting slowly below the lip" (sol-r7:54, astra-r7:58, opus-r7:68). The Cliff holds no office.
4. docs/quests/main/MQ09-the-light-on-the-mountain.md:71 — "smoke standing straight up from its chimney in the windless cold" -> "smoke standing straight up from its chimney in the sheltered cold of its hollow" (shelter: sol-r7:57, astra-r7:60; matches MQ09:302 "a hollow out of the wind"). Fable-r7:64 would instead make the smoke held; seats differ, shelter reading needs no new tableau. Unit 8.
5. docs/design/art-bible.md:124-129 ("all aging is three hundred years old and *frozen* ... dust hanging in the light rather than settling") -> scope to tableaux: "In bound regions, a tableau's wear is three hundred years old and *frozen* ... its dust hanging in the light rather than settling; outside the tableau, three hundred years of real weather have weathered the land" (sol-r7:55, opus-r7:65, astra-r7:53). And :282-284 "if it would move, flutter, drip, or settle, its bound pose is the held-breath version (motes, mid-gesture, glassy water)" -> "Every tableau asset ships bound-state-aware ... its bound pose is the held-breath version; free assets answer the wind in both states" (fable-r7:57). Owner of art-bible.md.
6. Region identity (unit 4, then unit 8): each region sketch should name its tableau's subjects and extent (world.md:528-536 now says the sketches do). Specifically the Stillmarsh's held vigil water and candles (MQ13:41-45, :53: marsh-wide unrippled water vs named vigil surfaces — opus keeps as held vigil water with a reed-margin contrast line; sol/astra narrow it), the Mere (MQ17:45-50, A.1's frozen lake + held pool), the Hollows' trimmed terraces (need 7), the Veil's mist (pall-body TBD).
7. docs/design/world.md §Regions, the Hollows (unit 4): if MQ20:93 stands, name the trimmed terrace grass as part of Judgement's tableau (opus-r7:51, fable-r7:49 call it the model case; sol-r7:65 and astra-r7:64 would let it move).
8. docs/quests/main/MQ07-the-triumph.md:333-337 (optional, unit 8): banners fold when the train's own wind stops — legal; sol-r7:66/astra-r7:59 suggest the fallen banners still answer ambient wind afterwards.
9. docs/quests/main/MQ02-between-the-pillars.md:313 "unmoving as everything else" and MQ03:231 "pollen ... hangs in visible gold drifts" (unit 8): "everything else" is too broad under real wind (astra-r7:58); MQ03's pollen waits on the living-drift TBD.
10. docs/quests/main/MQ16-already-falling.md:420, :429, :480 (unit 8, conditional on the pall-body TBD): "for the first time in three hundred years, ordinary sky — grey, moving, weather in it" and Sorrel's "We've got weather now" read as weather arriving; under B.1 weather and wind blew under the storm lid all along. If the lid stands unmoved, these read as the *sky* moving for the first time — consider "the first open sky in three hundred years" (sol-r7:65).
11. docs/design/npc-system.md:43 and :187 (layer 6 time/weather; outside my licence) — the pool still exists only after WS_SUN/WS_DEATH/WS_TOWER. Weather now exists before the Sun; whether non-storm weather lines exist before it, and whether held tableau NPCs ever remark on weather (opus-r7:73: they never do; unheld and released NPCs may), is **TBD** — owner of npc-system's layer table.
12. docs/design/characters.md (Pip and the Fool; another agent holds it): add a one-line link: the current Fool stirs a little air (the wake, world.md §What the Stall holds, The Fool's wake); Pip has no wake, touch displacement only.
13. docs/design/combat.md (another agent): §Unfoldings Sail row (:76) and §Traversal (:226-227) link "world.md's real wind" — point them at `world.md` §What the Stall holds. Optional, fable-r7:65 only: "wind never pushes the feather-fall glide or any jump" — not converged, so only as a TBD if wanted. Also note the wake never changes traversal (world.md:601-602).
14. GLOSSARY "wake spot": the Fool's wake row (GLOSSARY.md:46) disambiguates against "wake spot", which unit 6 proposed but GLOSSARY does not yet carry (ledger-unit6a need 6). If unit 6's row does not land, drop the last sentence of that row.
15. Code records (not docs; gauntlet excluded from edits): docs/gauntlet/STATUS.md:12 "Standing director rulings: wind OFF — the bound world holds its breath" is superseded by B.2; the Godot/Unity builds still implement wind-off. For the Gauntlet owners.
16. Not wind, noticed in passing: MQ08:340 "Stamina wrestling" vs no stamina ever (same family as rulings I.1, arcana.md:60). Unit 8.

#### Could not implement cleanly

- C.2's sentence "Other things within an Arcanum's influence do not move on purpose" is ambiguous (of their own accord? not deliberately by the wake?). Kept verbatim at world.md:598 rather than interpreting it.
- B.1 lists "the tides" among the air's drivers, but world.md §Time (unit 2) has no tides while both lights stand still. Written as "the tides move the shore once there are tides" (world.md:545), which honours both; fable-r7:83 flagged the same tension.
- "Sea and land breezes hold one way until the Sun turns" is one seat's statement (opus-r7:25) that follows from the converged "weather stands before the Sun" (all four seats); included as a physical consequence, not a new choice. If the orchestrator reads it as unconverged, cut the second and third sentences of world.md:543-544.

---

## Fragment: ledger-unit4

### Ledger fragment — Unit 4 (regions and climate) + other units' needs in world.md / GLOSSARY.md

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 4 | docs/design/world.md:3-5 | A.1 | Owns header adds "placement and climate bands" | rulings text |
| 4 | docs/design/world.md:26-46 | A.1 | New "Placement bands" table: Noonlands, Bower, Gallowwood, Stillmarsh, Confluence, Veil, Mere, Mirrormarsh, Undervault with band / latitude / TBD column; every other region TBD; wheel stays pre-globe, retiring it TBD | rulings A.1; sol-r6:45-66, astra-r6:52-75, opus-r6 Q2 (lines 51-72), fable-r6:9-31 |
| 4 | docs/design/world.md:62-71 | A.1 | Placement guide: bands win over the draft card guide (Veil at ice edge, Stillmarsh/Gallowwood off the twilight ring); rewrapped | rulings A.1 |
| 4 | docs/design/world.md:83-84 | A.1 | Undervault: "entered from the western regions" -> under the night side, entered by its three descents | rulings A.1; all four seats (under night side); fable-r6:25 ("western" -> night side) |
| 4 | docs/design/world.md:103-108 | A.1 | New flag: Stillmarsh–Mere, Mirrormarsh–Gallowwood borders, Gallowwood→Undervault descent, Veil on the Longroad ring strained; TBD at prototype, no new border | sol-r6:152, astra-r6:233 (adjacency waits on prototype) |
| 4 | docs/design/world.md:110-142 | A.1 | New §Climate bands: sunward / living band / ice edge / night side (looks, no temperatures); after the Sun: drought breaks, Mere ice goes out, mirror-ice opens, thaw is the Sun's not the Moon's, poles colder with winter snow after Death; band place-names TBD; card defence (scorch) | sol-r6:13, :19; astra-r6:15, :33, :75; opus-r6:49, :47; fable-r6:5-7 |
| 4 | docs/design/world.md:146-163 | A.1, F.5 | Hydrology: the ice as a river source (Confluence); "Springs come from warm ground" (night-side fissures, small open waters, steam); "Stall may pause water" sentence -> rivers run from day one, only Temperance's pour is held, delta flooded till MQ14; Mere's "held-breath stillness" dropped | rulings A.1/F.5; sol-r6:68, opus-r6:66, astra-r6:62 |
| 4 | docs/design/world.md:184 | F.5 | Delta caves gate rationale: rivers run into the held pour, delta flooded until MQ14 finishes the pour | rulings F.5 (also ledger-unit7 proposal) |
| 4 | docs/design/world.md:220-224 | A.1, B.1 | Regions intro: placement is §Layout's, bands §Climate bands'; each sketch names its tableau; extents TBD at greybox | rulings B.1; world.md §What the Stall holds |
| 3 | docs/design/world.md:230-231 | B.1 | Cliff: "motionless cloud deck" -> "a bright cloud deck drifting" | ledger-unit3-5 need 3 (sol-r7:54, astra-r7:58, opus-r7:68) |
| 3 | docs/design/world.md:235 | B.1 | Cliff: no office, no tableau | ledger-unit3-5 need 3 |
| 6 | docs/design/world.md:236-248 | D.5, D.9, D.10 | Cliff: same Cliff every deal (links narrative §Between deals); 4–5 wake spots (count TBD), each with fire/Bindle/Pip place; fixed landmarks never move; camps capped at 5; pristine = canon predecessor's road/fire/camps; TBDs: cap counts authored camps?, how a spot is picked, sightline layout need | ledger-unit6a need 2, ledger-unit6-mq00 need 2; sol-r7:206-210, astra-r7:237-243, opus-r7:276-280, fable-r7:239-245 |
| 3 | docs/design/world.md:250-251 | B.1 | Prestige tableau: the show and its seated audience | existing sketch |
| 4 | docs/design/world.md:252-260 | A.1 | Veil at the night-side ice edge; mist = ice fog lit silver by the office (pall); true moon red and low beyond pillars; TBD office light as a disc vs lit mist, moon-dial task; tableau TBD | rulings A.1; fable-r6:12, opus-r6:53, astra-r6:56, sol-r6:47 |
| 4 | docs/design/world.md:263-265 | A.1 | Bower: living band, never scorched (card clause); tableau = the harvest that cannot be gathered | rulings A.1; sol-r6:48, astra-r6:57; technical.md:66 bake check |
| 3 | docs/design/world.md:268, :271, :274, :284, :288, :291, :315, :351-352, :355 | B.1 | Tableau **TBD** for Bastion, Chantry, Divide, Dim, Wheelhouse, Assize, Undervault, Hollows (trimmed grass held?), Axis | brief: do not invent; ledger-unit3-5 need 7 (Hollows) |
| 3 | docs/design/world.md:277-278, :281 | B.1 | Longroad tableau: the procession; Maw tableau: the woman and the lion | existing sketches; world.md §What the Stall holds |
| 4 | docs/design/world.md:294-296 | A.1 | Gallowwood: living wood near the cold, moved sunward (card clause); tableau = the hanging figure | rulings A.1; sol-r6:57 |
| 4 | docs/design/world.md:300-303 | A.1 | Stillmarsh: south, so first season after Death is autumn (MQ13); tableau = the waiting (vigil, candles); TBD marsh-wide vs vigil-surface held water | rulings A.1; ledger-unit3-5 need 6 |
| 4 | docs/design/world.md:304-310 | A.1, F.5 | Confluence: two rivers, one warm off the sunward country, one from the ice, run into the held pour; delta flooded till MQ14; card clause; tableau = the Mixer's pour | rulings A.1/F.5; all four seats (sol-r6:59, astra-r6:66, opus-r6:65, fable-r6:24) |
| 4 | docs/design/world.md:313-315 | A.1 | Undervault: under the night side, warm (comfortable cage offers real comfort) | all four seats; astra-r6:67 card clause |
| 3 | docs/design/world.md:319 | B.1 | Spire tableau: the collapse held mid-fall | existing sketch; world.md wake section |
| 4 | docs/design/world.md:320-327 | A.1 | Mere: frozen lake, clear black ice, jetties over it; open spring-fed pool at heart; dive under the ice at the spring; ice goes out after the Sun; card clause; tableau = Warden pouring at the jetty head; TBD pool surface held or open | rulings A.1; fable-r6:27, opus-r6:68, sol-r6:62, astra-r6:69 |
| 4 | docs/design/world.md:328-337 | A.1 | Mirrormarsh: far point under red moon, mirror-ice with thin-ice lies, fog = spring steam made to lie (pall), release at its midnight not a dawn, thaw is the Sun's; tableau = black glass water under the Moon; TBD glass held water vs ice, steam after the pall | rulings A.1; sol-r6:63, astra-r6:70, opus-r6:69, fable-r6:28 |
| 4 | docs/design/world.md:338-345 | A.1 | Noonlands: held golden festival heart (festival + Sunflower Coliseum) in a ring of scorch; drought breaks after Sun; card clause; tableau = the golden heart | rulings A.1; all four seats |
| 4 (I) | docs/design/world.md:384 | I | WS_TOWER_UNBOUND row: "visible from everywhere" -> skyline changes wherever the Spire could be seen; sightlines TBD | rulings I; sol-r6:61, astra-r6:68, opus-r6:67 |
| 4 | docs/design/world.md:523 | A.1 | Pall table, Mirrormarsh: "Night fog that lies: steam off its springs, made to lie" | rulings A.1 |
| 4 | docs/design/world.md:525 | A.1 | Pall table, Veil: "Moonlit mist: ice fog lit silver by the office, not by the red moon" | rulings A.1; seats as Veil row above |
| 6 | docs/GLOSSARY.md:10 | D.1 | The Great Reading: "— one Arcanum to an age" | ledger-unit6a need 6 |
| 6 | docs/GLOSSARY.md:13 | D | New row: The memory of past Fools | ledger-unit6a need 6; narrative.md §Between deals |
| 6 | docs/GLOSSARY.md:34 | D.1, D.2 | The Dancer: last Fool to finish a journey, since the last Shuffle, appearance only | ledger-unit6a need 6 |
| 6 | docs/GLOSSARY.md:35 | D.8 | New row: Minor carvers | ledger-unit6a need 6; characters.md §The Minors |
| 6 | docs/GLOSSARY.md:47 | D.6, D.8 | New row: The carving | ledger-unit6a need 6 |
| 6 | docs/GLOSSARY.md:53 | D.9 | New row: Wake spot (4–5, count TBD; not the Fool's wake) | ledger-unit6a need 6; ledger-unit3-5 need 14 |
| 4 | docs/GLOSSARY.md:65-66 | A.1 | New rows: Living band, Ice edge (band terms used by the ruling and all four seats) | rulings A.1 |
| 6 | docs/GLOSSARY.md:88 | D.5 | The Cliff: "The same Cliff every deal; no Shuffle gathers it." | ledger-unit6a need 6 |
| 4 | docs/GLOSSARY.md:90 | A.1 | Veil sketch: misted cloister-library at the night side's ice edge | rulings A.1 |
| 4 | docs/GLOSSARY.md:102 | A.1 | Confluence sketch: a warm river and a river from the ice run into one eternal pour | rulings A.1 |
| 4 | docs/GLOSSARY.md:105 | A.1 | Mere sketch: night-locked frozen lake, open only at its spring-fed heart | rulings A.1 |
| 4 | docs/GLOSSARY.md:106 | A.1 | Mirrormarsh sketch: mirror-ice wetlands under the red moon, the fog and the thin ice lie | rulings A.1 |
| 4 | docs/GLOSSARY.md:107 | A.1 | Noonlands sketch: a golden festival heart in a ring of scorch | rulings A.1 |

#### Ripple searches run

- `night-locked|golden grain|drought creeping|at the edges|black, unmoving water|lakeland|western spur|western regions|western hills|fog wetlands|motionless cloud` over docs/ (excl. reviews): fixed world.md (Mere, Mirrormarsh, Noonlands sketches, Undervault bullet, cloud deck) and GLOSSARY (Mere, Mirrormarsh, Noonlands rows). Other files -> cross-unit (art-audio:209, MQ02:16/:40, MQ13:41, MQ15:41/:649, MQ17:16/:45/:653, MQ18:701, MQ19:16-18/:629, SQ-NOONLANDS-01:16, SQ-MERE-01:66). MQ01:45, MQ20:112, MQ00:242, MQ08:390, MQ15:107 "at the edges": figures of speech, left.
- `visible from|from everywhere|every region|from anywhere|seen from|whole spread|skyline` over design/, GLOSSARY, GDD, MQ00/MQ16/MQ21, SQ-AXIS-01: world.md Tower row fixed. world.md:245-247 (deferred Cliff callback vantage, "not current canon") left. art-audio.md:318 (dance music "audible from everywhere") left: opus-r3:5 and fable-r3:5 both say keep. Other hits -> cross-unit (section I list). "Every region" hits about Callings/roads/NPCs: not visibility, left.
- `tableau` over design/ and quests/main: used to name tableaux only where an existing sketch or quest states the act (Prestige, Bower, Longroad, Maw, Gallowwood, Stillmarsh, Confluence, Spire, Mere via MQ17:76, Mirrormarsh via arcana §XVIII "black glass water", Noonlands); others TBD.
- `Mere|Mirrormarsh|Noonlands|Bower|Veil|Stillmarsh|Gallowwood|Confluence|Undervault` over callings.md, art-audio.md, art-bible.md, characters.md: findings under Cross-unit needs. characters.md suit-cultures (:236-246): no change (sol-r6 Q6: suit identity stays cultural); art-bible.md: no A.1-specific line (its :124-129 wear rule already scoped to tableaux).
- `drought|scorch|edges|golden|grain road|canal|coliseum|horizon` in MQ19; `night-locked|lake|shore|jett|cold|ice|spring|pool|dive|still water|glass` in MQ17; `mud|water|ice|fog|reed|glass|dusk|steam|spring` in MQ18; `autumn|cold|candle|water|season` in MQ13; `river|ice|glacier|cold|warm|sea|drain` in MQ14; `moon|mist|frost|cold` in MQ02; `heat|afternoon|sun|scorch|haze` in MQ03; MQ12 :38-50 and :436-455; MQ15 :36-54 and `warm|west`; MQ20 `dusk|snow|green`: findings under Cross-unit needs.
- Did NOT touch: world.md §Time sky bullets (unit 2), §What the Stall holds / wake (units 3, 5), matrix rows other than Tower, the `WS_TEMPERANCE_UNBOUND` row (see unit 7 below).

#### TBDs introduced

- world.md:31-39 (Placement table, "Still open" column): Bower latitude (three seats lean south); Gallowwood living band vs twilight edge (sol/astra/fable vs opus); Stillmarsh living band vs cold edge (sol/astra/fable vs opus ice edge); Confluence band (sol ice-edge living band / astra living band / fable twilight ring / opus day band); Veil latitude and so whether it is on the Longroad ring (fable/opus 55°N on the ring vs sol/astra low north); Mere north or south of the Mirrormarsh (existing TBD; sol/astra/opus north, fable silent); Undervault's warmth = the springs' warm ground? (opus yes, sol "potentially", fable against a geothermal province, astra silent).
- world.md:41-46: every other region's band and latitude; whether to retire the wheel picture.
- world.md:103-108: strained borders (Stillmarsh–Mere, Mirrormarsh–Gallowwood, Gallowwood descent, Veil on the ring) — at the globe prototype.
- world.md:135-137: when each climate event lands (the model's, globe prototype).
- world.md:138-139: names for the hot/cold extremes as places (fable *the Glare*/*the Rime* vs opus *the scorch*/*rime*).
- world.md:223-224: every tableau's extent (greybox).
- world.md:238 and :242-246: wake-spot count 4 or 5; whether the cap of 5 counts the authored old campsites; how a deal picks its wake spot (sol/astra avoid the last, opus lowest free, fable fixed cycle); the sightline layout need (Cliff greybox).
- world.md:258-260: Veil — office light as its own moon-disc (opus) vs lit mist only (astra, fable, sol lamp); how the moon-dial task reads (sol lamp / astra sky-blind recess / opus kept moonlight / fable pall-light); Veil tableau.
- world.md:302-303: Stillmarsh held water marsh-wide vs named vigil surfaces (opus vs sol/astra).
- world.md:326-327: Mere pool surface held in the tableau (fable) or simply open water (others silent/unclear).
- world.md:335-337: Mirrormarsh black glass held water (fable "heart") vs the mirror-ice itself (sol); whether plain spring steam stays once the fog's lie and pall lift (no seat).
- world.md:268, :271, :274, :284, :288, :291, :315, :351-352, :355: tableau subjects for Bastion, Chantry, Divide, Dim, Wheelhouse, Assize, Undervault, Hollows (trimmed grass: opus/fable held vs sol/astra free), Axis.
- world.md:384: Spire sightlines.
- GLOSSARY.md:53: wake-spot count.

#### Cross-unit needs

Seats key: S = sol-r6, A = astra-r6, O = opus-r6, F = fable-r6 (Q2 tables unless noted). "4/4" = all four seats.

### docs/quests/main/MQ19-the-first-sunset.md (A.1 Noonlands, 4/4)
- :16-18 "golden grain country under a sun nailed at noon … a drought creeping in at the fields' edges" -> "a golden festival country held at the heart of a ring of scorch, under a sun nailed at noon … a drought that rings the festival round, though nobody at the festival will look at it".
- :41-60 Grain Road arrival: the road crosses the scorch ring before it reaches the gold (S, A "rewrite the arrival panorama", F "add the Glare crossing", O :43-57). :45-46 "opens out flat and gold to a horizon" -> the gold heart seen across bleached, cracked country; :57-60 "browning fringe" becomes the ring the Fool has just walked through, not a fringe at the field's edge.
- :47 "up and slightly south, toward a sun … at the exact top of the sky" — the Noonlands lie directly under the sun at the equinox: "straight up" (sky fact; unit 2/8).
- :619 "the Noonlands cool and the drought/sunstroke sidequests become resolvable" — consistent with world.md §Climate bands; the drought breaking is a climate event over days, not at the release (S, A, O, F). Optional rewording: "and in the days after, the drought breaks".
- :628-629 Consistency refs "drought at the edges" -> "a held golden heart in a ring of scorch".

### docs/quests/side/SQ-NOONLANDS-01-the-canal-that-ran-dry.md (A.1 Noonlands; S Q6, A Q6)
- :16 "the drought creeping in at their western edge" and :28 "western fields are browning while the rest of the Noonlands still stands gold" -> Thatch's farm lies in the scorch ring just outside the held gold (A: "one repair restores an irrigated farm within the broader scorch"; S: local repair now, broader recovery later). Compass "western" retired.
- :41, :60 "western field(s)" -> "his field(s)". The quest premise ("not the sun, a culvert") stands.
- SQ-NOONLANDS-02 / -03: no A.1 change (their needs are unit 1/2's: later-evening version, "days and seasons").

### docs/quests/main/MQ17-the-vigil.md (A.1 Mere, 4/4)
- :16 "a night-locked lakeland" -> "a night-locked frozen lake"; :653 consistency ref likewise ("frozen lake, open spring-fed pool at its heart").
- :44-51 "black, unmoving water … its twin lies perfectly still on the water" -> clear black ice to the horizon; the star doubles in the ice and again in the one open pool at the lake's heart (F, O, S, A).
- :56-59 jetties "reach out over the Mere" -> out over the ice; wish-wells: F/O make them holes kept open in the ice, S/A silent -> TBD.
- :76 the Warden pours "at the head of the longest jetty" — put the open spring-fed pool there (F "at the jetty head", S "beside the open pool", O "the Warden's pool at its heart").
- :169-170, :344, :382-383 "still water", "black water" at the jetty's end -> the pool's water (if the jetty's end reaches the pool) or ice; placement TBD with the greybox.
- :305 "a cold that isn't there" -> the cold is real now (S, A, O cite it).
- :46-48 unit-1 Sun-first variant stays; whether the vigil has a by-day presentation is unit 1's.
- Card defence for the quest owner: hope is the one water that never froze; removing her liquid water or requiring the Sun first would betray the encounter (S, A).

### docs/quests/side/SQ-MERE-01-what-the-lake-holds.md (A.1 "the dive goes under the ice at the spring", 4/4)
- :27-29 "the lake is one long held breath" -> "the lake lies frozen but for its one spring-fed pool".
- :30-33 the dive: the Fool goes in at the open pool and dives under the ice at the spring (A.1 verbatim); keep the marked, gentle dive grammar (A: "a dangerous compulsory ice dive would betray the sanctuary"; combat.md §Traversal marked dive sites).
- :34-38 the outlet seep runs under the ice; "toward a marsh three days south" -> direction waits on the Mere N/S TBD (world.md:37), and "three days" conflicts with ruling E.2's draft travel times (~10–15 min between neighbouring regions) — reword without distance, e.g. "toward the marsh beyond the hills".
- :49-51 (unit 2's need) "year's coin-worth becomes a season's" stands as noted there.
- :66 "§Layout (the Mere sits south-west)" -> "§Layout (the Mere lies on the night side, near the Mirrormarsh)".
- SQ-MERE-03:38 (A only): the coin retrieval works at the open pool in every ice state.

### docs/design/characters.md
- :601-604 (Isolde Fenn) "to a marsh three days south" -> same rewording as SQ-MERE-01:34-38.

### docs/quests/main/MQ18-the-path-that-lies.md (A.1 Mirrormarsh)
- :52, :112, :173 sluglines "DUSK" at the fog-line/border/Waystation: the Mirrormarsh is the night side's far point; while the Sun is bound it is deep night there (unit 1 already flagged for unit 2/4/8). Proposed: "NIGHT (STATE-DEPENDENT)". The border settlement's own band is TBD with placement.
- :56 "a wall of fog": optional staging note that the fog rises as steam off the springs (A.1).
- :259-260 "painted fog with nothing under them but a long drop into the marsh" and :279-281 "the narrow reed-shelf … the low mud beneath the floating lamp … opens under them into cold water and puts them back a stretch, wet and no worse" -> thin-ice lies: the false path is ice that will not bear the Fool; it gives under them into cold water and puts them back, wet and no worse (A.1 "thin-ice lies"; S "lies expose cold slush or return the Fool to an honest ledge", A "harmless slips/loop-backs when frozen", O "lying paths are thin ice"). No damage (G.1; combat.md water rules).
- :314-315 "black water … flat as poured glass", :364 "a spit of mud", :384-386 "flat black mere, still as poured glass" -> frozen reeds and mirror-ice; whether the black glass at the bottom is held water or ice is world.md's TBD (:334-335). :385 "fixed, full" -> "fixed and red" is unit 2's need.
- :701 consistency ref "fog wetlands where paths, lights, and faces lie" -> "mirror-ice marsh where the fog and the thin ice lie".
- Release at midnight / dawn lines: already fixed by unit 1 (:292, :518, :524, :563).

### docs/quests/side/SQ-MIRRORMARSH-01-the-one-truth-in-the-fog.md (A.1; S Q6, A Q6 only)
- :25, :42-51 "water doesn't lie … follow a puddle downhill": the springs' water runs under clear ice; the transect follows it through the ice, by sound and by the openings, before the thaw, and the same drainage after (S, A). The deduction stays.
- :54 `[If WS_MOON_UNBOUND: the fog is gone …]` — consistent; whether steam stays is world.md's TBD.
- (:19-20, :39, :66-67 true-light wording: unit 1's need.)

### docs/quests/side/SQ-MIRRORMARSH-03-the-fog-wardens-rope.md (S, A only)
- :27-28, :45 "solid ground", "a bog": the rope-line runs over frozen margins as well as thawed ones; "a bog" -> "the thin ice" optional. Low priority.
- SQ-MIRRORMARSH-02: no A.1 change.

### docs/quests/main/MQ02-between-the-pillars.md (A.1 Veil)
- :16, :40 "the Longroad's western spur" -> "a spur of the Longroad" (compass retired, world.md §Layout).
- :43-44 "The moon hangs at one fixed angle above them, bright and cold and utterly still" and :52 -> the silver is the Veil's own light, lit in the ice fog (its pall); the true moon hangs low and red beyond the pillars (F, O, S, A all make the silver the office's, not the sky's). Whether the office light shows as a moon-disc over the pillars is world.md's TBD (:257-259; O yes, A no).
- :163, :201, :211-213, :312, :350-354 "frozen moonlight", the moon-dial: wait on the same TBD; seat options for "stand where the moon can't see": S a fixed lunar examination lamp; A a sky-blind recess under the pillar's stone hood; O the kept moonlight works as written; F pall-light. :354 "frozen where it is, never will" is false once WS_MOON_UNBOUND fires (unit 2 noted).
- Cold dressing: frost/rime on the pillars and cloister, ice fog (4/4).

### docs/design/arcana.md
- :108-110 §II "stand where the moon can't see": stands; mechanism waits on the MQ02 TBD above.
- :431 §XVI "Visible from every region in the game: the skyline loses its broken tooth." -> "Wherever the Spire can be seen, the skyline loses its broken tooth." (section I; S, A, O).
- §XIV, §XVII (:449-452 "pours her waters"), §XVIII (:483 "black glass water"), §XIX: consistent; no change.

### docs/quests/main/MQ14-the-perfect-measure.md (A.1 Confluence, 4/4)
- :45-48 "two rivers braid through a wide delta" -> name their sources: "one warm off the sunward country, one cold from the ice". The hot river / cold river at :226-229, :334 already match. Otherwise consistent with F.5.

### docs/quests/main/MQ15-terms-and-conditions.md (A.1 Undervault)
- :41 "a long stone stair sunk into the western hills" -> "sunk into the hills" (compass retired); which descent this is (Mirrormarsh, Gallowwood or Dim) decides its sky, so the slugline "DUSK (LAST SKY)" (:36) is TBD by descent.
- :649 consistency ref "the western regions" -> "its three descents".
- :44 warm gaslight: consistent (the Undervault is warm under the cold, 4/4).

### docs/quests/main/MQ13-an-ending.md (A.1 Stillmarsh)
- No A.1 edit needed: south confirmed, so :632 / :754 "the season turns … first leaves" (southern autumn) stand. :41-45, :53 held water extent is world.md's TBD (:301-302). (:49-50, :153 are unit 2's sky needs.)

### docs/quests/main/MQ12-a-change-of-perspective.md
- No change required (F, O: none). S: make the evening explicitly the pall (world.md's pall table already names it); A: liquid/frozen brook presentations (single seat, not converged).

### docs/quests/main/MQ03-the-endless-harvest.md
- No forced change. "ENDLESS AFTERNOON" (:38 and sluglines) — whether that is the Bower's held hour in the living band or its golden-haze pall: TBD (O, F: no edits; S, A: rewrite to pall/state-dependent light). (:377-379 is unit 2's sky need.)

### docs/quests/main/MQ20-the-last-trumpet.md (climate after the Sun; 4/4, not an A.1 bullet)
- :75-78, :612-622: the bloom also comes up through snow once the Hollows have winters (S "frost-born flowers", A "bloom through snow", O, F "bloom up through snow"); world.md §Climate bands now says the poles grow colder after the Sun and get snowy winters after Death. Combine with unit 2's seasonal-reading need at the same lines.

### docs/quests/main/MQ16-already-falling.md (section I)
- :33 "the skyline changes for every region in the game", :504 "Skyline change visible from every region", :527 "skyline change visible from every region in the game", :534 and :538 consistency refs ("visible from every region"; :538 cites "§Layout" for it, which never said so) -> "the skyline changes wherever the Spire could be seen" (S, A, O; world.md:384).

### docs/quests/main/MQ21-the-shuffle.md (section I)
- :16-18 "the lone figure dancing at its center has been visible, too far to see clearly, from every region of the game" -> "the column of silver light at the north pole has stood in the northern sky of every region that can see it, climbing higher the nearer one comes (`world.md` §Layout, the Axis); the figure dancing at its foot is too far to see clearly" (F-r3:5, O-r3:5).

### docs/quests/main/MQ00-the-leap.md (section I)
- :347-353 skydive "a wheel of regions around one still, silver point at the very centre … Off to the north … Off to the east" -> from the south pole the Axis is the antipode (below the horizon) and every way is north; replace with a cloud passage and a globe-credible landing reveal (S-r6:45, A-r6:54, F-r3:5, O-r3:5; also ledger-unit6-mq00 need 6). :355-357 Querent "The Spread, entire — the Axis at its heart" likewise.

### docs/quests/side/SQ-AXIS-01-the-telescope-makers.md (section I)
- :71-72 consistency ref "the lone dancing figure visible from everywhere" -> "the column of silver light, visible in the northern sky".

### docs/design/art-audio.md (color-script table)
- :209 Noonlands "high-noon gold, drought brown at the edges" -> "high-noon gold at the heart, drought brown in the scorch ring".
- :207 Mere "one impossible star, whole, in glass-still water" -> "one impossible star, doubled in black ice and the one open pool".
- :208 Mirrormarsh palette "fog white, wrong-colored murk" -> add mirror-ice ("fog white, mirror-ice black").
- :192 Veil "mist that clings to the pillars but never drifts": pall-body TBD stands (world.md §Time palls); palette may add frost.

### docs/design/callings.md
- :77-78 "the Bower's farmhand can work an 'hour' under a noon that never moves" -> "the Noonlands' harvest hand can work an 'hour' under a noon that never moves" (the Bower is in the living band, not under the noon; 4/4).
- Region table (:141-158): no A.1 change.

### docs/design/combat.md (unit 7's file)
- :200 "Diving happens only at marked dive sites (the Mere is one)" -> "(the Mere's, under the ice at its spring, is one)" (A.1).

### Unit 7's world.md / GLOSSARY needs — NOT applied (ledger-unit7 not in my brief's list)
- world.md:3 Owns split (traversal verbs to combat.md), :118-122 soft-gates water line, the `WS_TEMPERANCE_UNBOUND` row ("Rivers flow to sea" -> "The pour finishes: the rivers, which have run all along, reach the sea"), a new "### Travel on the globe" subsection, §The world underneath G.1 line; and the flow-map sentence of its Hydrology proposal. GLOSSARY :27 Knights, :43 Bindle, :44 Unfoldings, new rows Coracle/Float/Sail/Passage/Horses. Applied from its list only what my brief covered: the delta-caves row (world.md:184) and the "Stall may pause water" sentence (my wording, world.md:157-161, without the flow-map method).

#### Could not implement cleanly

- Placement can only be partial: the rulings settle bands for nine regions; latitude and band for the rest, and all coordinates, wait on the globe prototype. The wheel diagram and the adjacency SSOT stay pre-globe and are now visibly strained (world.md:103-108).
- A.1's "steam fog from springs" makes the `WS_MOON_UNBOUND` row's "Mirrormarsh fog lifts" depend on whether plain steam stays once the lie lifts; left the row and marked the TBD in the sketch (world.md:336-337).
- The Mere's pool: A.1 makes it spring-fed (physics); whether its stillness is also held by the Star's tableau is not converged (world.md:326-327). The Hydrology rule therefore no longer cites the Mere as held water.

---

## Fragment: ledger-unit6a

### Ledger fragment — unit 6, phase 1 (the memory of past Fools)

Files edited: docs/design/narrative.md, docs/design/characters.md,
docs/quests/main/MQ21-the-shuffle.md. Line numbers are post-edit.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 6 | narrative.md:3 | D (ownership) | Owns header adds "what passes between deals (the memory of past Fools)" | rulings text (unit brief: narrative.md owns it) |
| 6 | narrative.md:15-17 | D.1 | §Premise: world dealt after the last Shuffle, age by age, one Arcanum to an age, twenty ages, lengths never stated; stalled 300 years ago | rulings text |
| 6 | narrative.md:46-49 | D.1, D.2 | §The Twist: the Dancer has held this world since the last Shuffle (all twenty ages and the Stall); only ever one World, the last Fool to finish | rulings text |
| 6 | narrative.md:144-148 | D.5, D.6, D.8 | §Endings 1: final scene on the same Cliff; the finished carving beside the player's Fool's old fire replaces "wearing one small detail" | rulings text |
| 6 | narrative.md:152-156 | D.3 | §Endings 2: Early Shuffle tone listed (frozen folds, no Reading, Querent unrevealed, grey dawn); completes the deal and passes everything except the carving is half-whittled | rulings text |
| 6 | narrative.md:160-161 | D.4 | §Endings 3: Refusal passes nothing; a later Shuffle from the same journey does | rulings text; all four r7 seats (sol-r7:136-142, astra-r7:152-156, opus-r7:194-199, fable-r7:160-164) |
| 6 | narrative.md:163-207 | D.1-D.13 | New §Between deals: fiction (Shuffle doesn't gather the Cliff, Pip, the air); card defence; one World/last Fool, appearance only; same Cliff, wake spots, last Fool's fire; the carving; Pip's bone; old roads in wind only; which endings pass it on; pristine state; ambient/no WS/presentation only; TBD on why the next deal stalls | rulings text; fiction from sol-r7:114-118, astra-r7:128-134, opus-r7:167-172, fable-r7:139-150 (all four put the Cliff outside the Spread; Excuse-trick defence opus-r7:167, fable-r7:149) |
| 6 | characters.md:20-23 | D.2 | §The Fool Appearance: TBD — customisation scope open; it decides what the last Fool hands on as the next Dancer | rulings text (D.2) |
| 6 | characters.md:35-36 | D.11 | §The Fool Not an amnesiac: what earlier Fools left is found, never remembered | rulings text; sol-r7:146, astra-r7:164 |
| 6 | characters.md:37-45 | D.8 | §The Fool new bullet "Whittles": carves at each rest, no meter/UI; carving is a wooden dog (follows from the locked keepsake image); techniques from Minor carvers show on it; becomes next Fool's keepsake; TBD campfire rest undefined | rulings text; MQ21 locked image |
| 6 | characters.md:74-76 | D.7 | §Pip new bullet "Pip remembers": digs up a bone he buried himself last deal; honest beat; shown once, never explained | rulings text |
| 6 | characters.md:251-256 | D.8 | §The Minors new para "Minor carvers": optional Wands carvers each teach one technique shown on the carving; TBD who/how many/where/which/how taught | rulings text |
| 6 | MQ21:154-157 | D.2 | Dance Floor: staging note — canon Dancer in a never-played world, player's last Fool after a finished run; appearance only | rulings text |
| 6 | MQ21:542-543 | D.1 | Querent's "this whole three-hundred-year reading" -> "this whole long reading, every age of it" | rulings text (ripple of D.1) |
| 6 | MQ21:686 | D.1 | "the bindle they set down three hundred years ago" -> "set down ages ago" | rulings text |
| 6 | MQ21:712 | D.5 | Slugline "EXT. A NEW CLIFF: A New High Meadow" -> "EXT. THE CLIFF: The High Meadow" (10a) | rulings text |
| 6 | MQ21:719-727 | D.1, D.5 | 10a new deal: dealt age by age, new Fool at the far end of its ages; unmeasured cut forward; same Cliff; dawn note "new cliff" -> "the new deal's dawn on the Cliff" | rulings text; unmeasured cut from sol-r7:131, astra-r7:146 |
| 6 | MQ21:739-741 | D.6 | 10a: our Fool's old fire, cold, where they woke, with the finished carving beside it | rulings text; last Fool's fire at their wake spot converged (sol-r7:212, astra-r7:247, opus-r7:291, fable-r7:249) |
| 6 | MQ21:743-753 | D.6, D.8 | LOCKED note amended (dated 2026-11-23): keepsake = the wooden dog our Fool whittled, crude/fine; placed by our Fool's old fire, not the new campfire; superseded 2026-07-23 staging recorded | rulings text |
| 6 | MQ21:809-813 | D.3 | 10b: deal complete; previous Fool relieved; our Fool takes the center and is the next Dancer; TBD how much of the 10a relief beat plays | rulings text; opus-r7:197 flagged the gap |
| 6 | MQ21:817 | D.5 | Slugline "EXT. A NEW CLIFF" -> "EXT. THE CLIFF: The High Meadow" (10b) | rulings text |
| 6 | MQ21:821-834 | D.3, D.5, D.6 | 10b new deal: same Cliff; "no persisting keepsake" removed; half-whittled carving beside our Fool's old fire (MQ00 owns its look) | rulings text |
| 6 | MQ21:896 | D.5, D.6, D.2 | World-state table 10a: same Cliff; finished carving by our Fool's old fire; our Fool is next Dancer | rulings text |
| 6 | MQ21:897 | D.3 | World-state table 10b: deal complete, our Fool next Dancer, same Cliff, grey dawn, half-whittled carving ("no persisting keepsake" gone) | rulings text |
| 6 | MQ21:898 | D.4 | World-state table 10c: nothing passes to a next deal | rulings text |
| 6 | MQ21:920-922 | D.7 | Withheld-name note: "the dog is the one continuity across every deal" -> "the one who remembers across every deal" (the carving and Cliff now also continue) | rulings text (D.7 honest beat) |
| 6 | MQ21:947-950 | D | Consistency refs: add narrative.md §Premise and §Between deals | — |
| 6 | MQ21:957-960 | I (MQ21:931) | arcana ref "borrowed movesets compressed" -> imbued into the Dancer's own dance, never a copy; long either way | arcana.md:535-541 (current canon) |
| 6 | MQ21:972-973 | D.8 | Consistency refs: add characters.md §The Fool (Whittles) | — |
| 6 | MQ21:980-982 | I (MQ21:950) | MQ00 ref "persisting-keepsake candidate is MQ00's whittled wooden dog" -> keepsake is the carving; MQ00 finds the last Fool's; our Fool's left finished/half-whittled | rulings text |
| 6 | MQ21:1003-1009 | D.6, D.8 | Open questions resolved note: dated amendment 2026-11-23 recorded beside the 2026-07-23 lock | rulings text |

#### Ripple searches run

- `new cliff|persisting|keepsake|wooden dog|whittl|one small detail|cliff's edge` over docs/ (excl. reviews):
  - MQ21: all "A NEW CLIFF", "new cliff", "persisting keepsake", "no persisting keepsake", "candidate" fixed (now zero hits for `new cliff|no persisting|persisting keepsake|compressed|candidate`).
  - narrative.md:145 "one small detail" replaced.
  - MQ00:96-123, :365 (dig yields the carving; Almanack-curio open question) — NOT MY FILE, see cross-unit need 1.
  - design/3d-models-inwork/fool-animation-manifest.md:117 (Pip digs up the wooden dog) — not my file, cross-unit need 9.
  - gauntlet-systems/OWED.md:86-88, gauntlet/STATUS.md:35, gauntlet-systems/STATUS.md:296/311 (`MQ00_KEEPSAKE_FOUND`, keepsake via Seek) — code records; left; cross-unit need 10.
  - Other "keepsake" hits (SQ cosmetic keepsakes, SQ-SPREAD-02, characters.md:701) are unrelated ordinary keepsakes; left.
- `three hundred|300|centur` in MQ21: :683 fixed (D.1), :542 Querent "three-hundred-year reading" fixed (the Reading is twenty ages plus the Stall). Left as correct-by-D.1 (they count the Stall, which is 300 years): :62, :151, :165, :180-182, :204, :206, :299, :313, :318, :358, :550 ("Three hundred years ago I saw the last card coming" = the flinch, right), :675, :797, :856.
- `three hundred|ages` in narrative.md: §Premise/§Twist updated; §The Querent "waiting three hundred years for its answer" left (true of the Stall).
- `Dancer` across docs: GLOSSARY.md:32 needs update (need 6); arcana.md:531 confirmed right by D.1 (not edited); arcana.md:73 summary row still says "their movesets, compressed" (need 3).
- `campfire` across design docs: zero hits — no campfire-rest canon exists anywhere; D.8 names "campfire or Waystation" rests -> TBD at characters.md:43-45 and need 5.
- `customi` in characters.md: only :18 — TBD added at :20-23.

#### TBDs introduced

- narrative.md:174-175 — what "appearance" carries to the next Dancer waits on the customisation scope.
- narrative.md:185-186 (old roads bullet) — how old roads enter the wind (real wind/transport stage, region-scale local wind model) is prototype work (D.12); owned by world.md.
- narrative.md:204-207 — why the next deal stalls in its turn and whether canon says (three seats: each world its own querent/flinch — sol-r7:124-132, astra-r7:140-148, opus-r7:174-178; Fable: leave unanswered, fable-r7:152-160).
- characters.md:20-23 — Fool customisation scope (body/face/hair vs authored Fool + cosmetic outfits).
- characters.md:43-45 — what a campfire rest is and where one can be made (canon rests only at Waystations).
- characters.md:254-256 — Minor carvers: who, how many, where, which techniques, how teaching plays.
- MQ21:811-813 — how much of 10a's relief beat (last line, step upward, Rose bloom) plays in 10b.

#### Cross-unit needs

Owner rule for this unit: **narrative.md §Between deals owns** what passes between deals,
which endings pass it, the pristine state, and the ambient rule. **characters.md owns**
the whittling habit, the Minor carvers, and Pip's remembering. Everything below LINKS to
those and owns only its own layer.

1. **docs/quests/main/MQ00-the-leap.md** (owns the opening script and the carving's look; status: script):
   - a. :47-61 High Meadow — add a production/staging note after :53: "The wake spot is one of the Cliff's authored wake spots (`world.md` §Regions, the Cliff); a new deal wakes the Fool at a different one from the last. Every prompt here hangs off the fire, the Bindle and the landmarks, never a coordinate." Prose unchanged (D.9). Add: "A little way off, cold, the last Fool's fire — the canon predecessor's in a never-played world, the player's last Fool's after a finished run (`narrative.md` §Between deals)." Use a plain staging bracket, not `[If WS_…]` (no WS flag, D.13). Tag name for memory-keyed staging variants is **TBD** (Fable proposed `[If the deck remembers]`, fable-r7:299; not ruled; owners quests/README.md + TEMPLATE.md).
   - b. :80-91 Old Campsites — the Cliff holds at most 5 camps (world.md owns the cap, D.9); MQ00:368's open question ("is three enough?") is answered by the cap. :89 "woke up exactly where you did" must survive a moved spawn: proposed "woke up up here, same as you" or "woke up right about where you did" (Querent line; astra-r7:255). :85-86 "recent enough that the ash hasn't fully greyed" sits oddly against ages of no Fool (fable-r7:181) — flag for MQ00's owner; proposed: in pristine the overhang camp is the canon predecessor's fire (D.10), its ash long cold.
   - c. :96-110 the dig — D.7: Pip digs at the disturbed earth and comes up with **a bone he buried himself last deal** (not a card, not the carving). Comic beat: his businesslike pride over an old bone. Honest beat: the dog remembers what the Fool can't — shown, not said (D.11; MQ00's one wink is already spent at :248-250). The Seek tutorial prompt (:98) stays on this dig.
   - d. :92-94 + :100-110 the carving — D.6: the carving is found **beside the last Fool's fire** (the existing "interact with a fire-ring to inspect it" prompt can carry the find), not dug up. MQ00 owns three descriptions: pristine = the existing canon predecessor's carving (crude, palm-sized, one ear worn to a stub, smooth and dark with handling); after a True Shuffle = the player's last Fool's finished carving, its details set by the techniques they learned; after an Early Shuffle = half-whittled ("a dog only half freed from the wood, set down mid-cut" is MQ21:830's wording; MQ00 owns the final look). The choice table (:112-120) still reads true in all three; a half-whittled variant line is MQ00's call. :122 "The wooden dog goes into the Bindle" stays.
   - e. :189-212 First Waystation — the first rest is the Fool's first whittling beat (characters.md §The Fool — Whittles): a short visible beat, no prompt, no meter, no UI (D.8).
   - f. :365 open question (Almanack curio for the dog) now concerns the carving; keep open.
   - g. Consistency refs (:349-361): add `narrative.md` §Between deals; `characters.md` §The Fool (Whittles), §Pip (Pip remembers); `world.md` the Cliff's wake spots and camp cap.

2. **docs/design/world.md** §Regions, the Cliff bullet (:153-163) — owns the Cliff layout:
   - Add: "The same Cliff every deal; no Shuffle gathers it (`narrative.md` §Between deals). **4–5 authored wake spots**, each with its own dead campfire, a stone for the Bindle, a place for Pip, an intro camera and a sightline to the Old Campsites; all join the one tutorial route, whose tree, stones gate, Waystation and leap never move. **Camps on the Cliff are capped at 5.** Pristine (never-played) state: the canon predecessor's own road, fire and camps, all authored." (D.5, D.9, D.10; fixed-landmark and per-spot set converged: sol-r7:206-210, astra-r7:237-243, opus-r7:276-280, fable-r7:239-245.)
   - **TBD** to write there: whether the cap of 5 counts the authored old campsites with the last Fool's camp (only the most recent run passes on, D.2); how a new deal picks its wake spot (seats: avoid the last — sol/astra; lowest free — opus; fixed cycle — fable); exact count 4 or 5 at the Cliff greybox.
   - world.md real-wind section (unit 3's owning section): "The roads the last Fool walked enter the next deal's **wind only, never heat** (heat nudges flip biomes). Pristine: the canon predecessor's road. **TBD (prototype):** the prototype's wind does not yet drive moisture; a real wind/transport stage and a region-scale local wind model, the route representation (seats: strokes / cells with direction bins / edges) and the strength cap." (D.12)

3. **docs/design/arcana.md** §XXI (:527-550) — owns the fight:
   - Add after :533: "**The Dancer's look.** In a never-played world, the authored canon Dancer; after a finished run, the player's last Fool ([`narrative.md`](narrative.md) §Between deals). Appearance only: the moveset, the imbued phases (keyed to this run's still-bound offices) and the tuning never read it." (D.2; all four seats agree moveset unchanged: sol-r7:224-230, astra-r7:268-272, opus-r7:299-302, fable-r7:258-262.)
   - :531-533 "has been waiting three hundred years for the Stall to break" — right by D.1, leave.
   - :73 summary-table row "One full phase per still-bound Arcana (their movesets, compressed)" — stale against :536-541 (same class as section I's MQ21:931). Proposed: "One full phase per still-bound Arcana (each office imbued into the Dancer's own dance), then a long duel with the Dancer. Unbind all twenty first and it's *only* the duel." (May belong to whichever unit owns arcana.md section-I fixes.)

4. **docs/design/technical.md** — owns the memory file (D.13). Add an engine-independent rule, linked from Godot §Save system (:291-307) and Unity §Save system (:622-653):
   - "**The memory of past Fools** ([`narrative.md`](narrative.md) §Between deals). A profile-level file beside the save slots, never inside one. New Game snapshots it into the new save; the save never reads the file again, so continuing a slot is untouched by other slots finishing or by the file being deleted. Written **once per run ID** when a Shuffle (True or Early) completes, never on the Refusal; a second Shuffle from a reloaded save replaces that run's entry. Atomic writes (temp file then rename). It holds one predecessor: the most recent finished run. IDs only: run ID, ending (true | early), wake spot ID, the Fool's appearance IDs, carving state (finished + technique IDs | half-whittled), first card ID (True only, for the dawn), the old road (representation **TBD**). No `WS_*` flag; presentation only — WorldState, quests, the Reading, NPC memory, barks, Renown and combat tuning never read it. Missing, corrupt or future-version file = the pristine definition; deleting it loses nothing."
   - **TBD** there: exact paths (seats: `user://memory.json` / `persistentDataPath`, or per-profile folders); several players on one machine (per-profile file; Fable's "fresh deck" option) — not ruled.
   - Test surfaces (Godot :375-381, Unity :704-709): Save migrations — the memory file's own schema/migration chain with fixtures; missing/corrupt -> pristine; snapshot stability. Quest state machines — True and Early write once per run ID, Refusal writes nothing; MQ00 completes from every wake spot. World-state transitions — identical flag transitions under pristine and fixture memory; memory fires no flag. Definition drift — every wake spot, appearance and technique ID resolves. (Climate invariance — non-wind outputs unchanged with any road — belongs to the climate tool's tests, TBD with D.12.)

5. **docs/design/progression.md** §Waystations (:132-145) — owns rest:
   - Add to the Rest bullet (:137-138): "Each rest also plays the Fool's whittling beat ([`characters.md`](characters.md) §The Fool — Whittles): short, visible, no meter, no UI; it never changes what the rest does."
   - D.8 names "campfire or Waystation" rests; canon has no campfire rest anywhere. Add **TBD**: "Campfire rests: where a campfire can be made, and what such a rest does (regrow, sleep to a wake time, respawn) — undefined." (Coordinate with unit 1's rest-wake-time edit at :137-138.)

6. **docs/GLOSSARY.md** (owner of terms):
   - :10 The Great Reading — append "one Arcanum to an age."
   - :32 The Dancer -> "The World as met at the Axis — the last Fool to finish a journey, holding the world together since the last Shuffle. After a finished run, wears the player's last Fool's appearance. See `design/narrative.md` §The Twist, §Between deals."
   - :73 The Cliff -> add "The same Cliff every deal; no Shuffle gathers it. See `design/world.md` §Regions."
   - New: **The carving** — "The wooden dog every Fool whittles at their rests. Finished, it waits beside the Fool's old fire on the Cliff as the next Fool's keepsake; an Early Shuffle leaves it half-whittled. See `design/characters.md` §The Fool, `design/narrative.md` §Between deals."
   - New: **Minor carvers** — "Optional Wands craftsfolk who each teach the Fool one whittling technique, shown as a detail on the finished carving. See `design/characters.md` §The Minors."
   - New: **The memory of past Fools** — "What a finished journey leaves in the next deal: the last Fool as the next Dancer (appearance only), their fire and carving on the Cliff, Pip's bone, their old roads in the wind. Ambient, never spoken; no world-state flag. See `design/narrative.md` §Between deals."
   - New: **Wake spot** — "One of the Cliff's 4–5 authored places where a new deal wakes the Fool. See `design/world.md` §Regions."

7. **docs/design/art-audio.md** (owns visual/sound direction) — short linked lines, details TBD at art pass: the whittling beat (knife, chips, the Fool's sit); the carving's technique details as visible features, and its half-whittled form; the cold last-Fool fire vs the new waking fire; the Dancer rendered from the player's last Fool under the Axis's travel-worn silver treatment (cf. art-bible.md:94 "flawless from afar, travel-worn and human up close"). Link `narrative.md` §Between deals.

8. **docs/design/combat.md** — none required by D (the fight is arcana.md's; D.2 changes nothing in the kit).

9. **docs/design/3d-models-inwork/fool-animation-manifest.md:117** — "Pip digs up the whittled wooden dog" -> "Pip digs up a bone he buried last deal; the carving is found beside the last Fool's fire"; add a new clip need: sit-and-whittle at rest (D.8).

10. **Code records / godot/** (do NOT edit in a docs pass; flag for the Systems Gauntlet): gauntlet-systems/OWED.md:86-88 and gauntlet-systems/STATUS.md:296/311 wire `MQ00_KEEPSAKE_FOUND` to Pip's Seek; under D.6/D.7 Seek yields the bone and the carving is found at the last Fool's fire.

11. **docs/quests/README.md / TEMPLATE.md** — if MQ00/MQ21 carry memory-keyed staging variants, a tag distinct from `[If WS_…]`/`[If CONFESSED]` is needed; name **TBD** (see 1a).

#### Could not implement cleanly

- "Campfire" rests (D.8) have no mechanic in canon; recorded as TBD (characters.md:43-45, need 5) rather than invented.
- The carving's subject: D.8 does not name it; I kept it a wooden dog because the LOCKED keepsake image (MQ21) is a whittled wooden dog and D.8 makes the finished carving that keepsake. Flag for the validator if the director meant a free subject.
- Which fire is "the last Fool's fire": D.6 does not say; I used the fire the last Fool woke beside (their wake spot), which all four r7 seats converged on.
- The cap of 5 camps vs "only the most recent finished run counts": left as a world.md TBD (need 2), not resolved here.

---

## Fragment: ledger-unit6-mq00

### Ledger fragment — unit 6, MQ00 ripple (+ section I / B.3 in MQ00)

File edited: docs/quests/main/MQ00-the-leap.md only. Line numbers are post-edit.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 6 | MQ00:55-60 | D.9, D.5 | Staging note: Fool wakes at one of the Cliff's authored wake spots; each carries fire/stone/Pip spot; prompts hang off those and the fixed landmarks (tree, stones, Waystation, leap); count + pick rule TBD (world.md) | rulings text; fixed-landmark set converged sol-r7:206-210, astra-r7:237-245, opus-r7:276-280, fable-r7:239-245 |
| 8-MQ00 | MQ00:62-64 | I (Cliff sun), A.2 | Light note: bound sun lies on the Cliff's horizon, dawn holds the whole quest; MQ00 plays only at a journey's start; clock still runs; all sluglines DAWN | rulings text; world.md §Time:319-322; sol-r6:45 ("one held dawn throughout"), sol-r6:259, astra-r6:54 |
| 8-MQ00 | MQ00:79 | I | "under a lightening sky" -> "under a pale dawn sky" (light does not progress) | astra-r6:54 ("fixed initially, not gradually brightening") |
| 6 | MQ00:96-97 | D.6, D.10 | Cut the overhang camp "recent enough that the ash hasn't fully greyed" (contradicts a cold last-Fool fire / ages of no Fool); campsites now "decades gone; some older" | rulings text; fable-r7:181, opus-r1:291, astra-r7:255 |
| 6 | MQ00:100-101 | D.9 | Querent "woke up exactly where you did" -> "woke up on this meadow, same as you" (survives a moved spawn) | rulings text; astra-r7:255 |
| 6 | MQ00:107-109 | D.7 | Pip goes straight to the spot, no sniffing (honest beat shown: the dog remembers) | rulings text; characters.md §Pip — Pip remembers |
| 6 | MQ00:113-119 | D.7 | The dig now yields Pip's own old bone (comic: shown off, then not for sharing); new short Querent line, no memory said; Seek prompt kept on this dig | rulings text |
| 6 | MQ00:121-131 | D.6, D.10, D.13 | New scene "The Last Fool's Fire": the fire the last Fool woke beside, at their wake spot; pristine = canon predecessor's, authored; route-sightline layout need TBD; variants are memory presentation states, not WS flags | rulings text; narrative.md §Between deals |
| 6 | MQ00:133-150 | D.6, D.8, D.3 | Carving found beside the cold fire; three variants `[Memory: pristine]` (existing crude dog, one ear a stub, kept), `[Memory: after a True Shuffle]` (finished, crude or fine by Minor-carver techniques), `[Memory: after an Early Shuffle]` (half freed from the wood, set down mid-cut) | rulings text; MQ21:830 wording for the half-whittled form |
| 8-MQ00 | MQ00:153 | I | Querent "the nights up here are long" -> "the hours up here are long" (no night on the Cliff under a horizon sun) | world.md §Time:319-322 |
| 6 | MQ00:156-158 | D.3, D.6 | Early-Shuffle variant of the Querent's carving line ("Someone started that, and stopped partway…"); describes the object only | rulings text (MQ00 owns the half-whittled look; ledger-unit6a need 1d) |
| 8-MQ00 | MQ00:164 | I | Choice response "too much night to fill" -> "too long a dawn to fill" | world.md §Time |
| 6 | MQ00:170-171 | D.9 | Pick-up: Pip "bone and all" trots toward the knoll (fixed landmark) instead of "the meadow's far side" (position-relative) | rulings text |
| 8-MQ00 | MQ00:173, :200, :237, :268, :323 | I | Sluglines MORNING/MORNING/MIDDAY/AFTERNOON/DUSK -> DAWN | sol-r6:45, sol-r6:259 |
| 6 | MQ00:248-252 | D.8 | First whittling beat at the Cliff Waystation rest: the Fool sits, a few shavings, the first rough line of a back and head; Pip watches; no prompt/meter/UI; plays at every rest | rulings text; characters.md §The Fool — Whittles |
| 8-MQ00 | MQ00:320 | I | Querent "honesty for one afternoon" -> "for one dawn" | world.md §Time |
| 8-MQ00 | MQ00:327-330 | I | "The light goes long and gold" -> "The light lies long and gold across the grass, as it has since the Fool woke" | world.md §Time |
| 6 | MQ00:402 | D.13, D.11 | World-state table: new row — opening reads the memory of past Fools; presentation only, no flag read or fired | rulings text; narrative.md §Between deals |
| 6 | MQ00:408-410, :412-413, :414-415, :417-420 | D, I | Consistency refs: + narrative.md §Between deals; world.md wake spots/camp cap; world.md §Time held dawn; characters.md Whittles + Pip remembers | — |
| 6 | MQ00:427-429 | D.6 | Almanack-curio question now about "the carving the Fool finds" | — |
| 6 | MQ00:430-448 | D.9, D.6, D.3, D.13 | Open questions: campsite count answered by cap 5 with TBDs; wake-spot pick TBD; memory-variant tag TBD; post-run dawn styling TBD; fate of the found carving TBD | rulings text |

#### Ripple searches run

- Wind (B.3): `wind|shape, not` in MQ00 -> :39, :79 ("wind-combed"), :179 ("windblown"), :195 ("Wind in the dead branches"), :226 ("a wind that isn't there"). All legal now; no edit. MQ00 carried no "shape, not a movement" caveat, so nothing to remove there. :226 kept: the card rising on no wind stays supernatural and distinct from real air (astra-r7:56). The caveat itself lives at art-audio.md:136-141 (unit 3's file; see cross-unit needs).
- Sun (I): `DAWN|MORNING|MIDDAY|AFTERNOON|DUSK|night|lightening|light goes` in MQ00 -> fixed as tabled. Left as holding: :51 "screen brightens" (a fade-in), "robin's egg" sky, intro "disguised as a morning", bark "Nice morning for it", :101 "stayed a night" (a unit of stay, not a claim about the sky), :260-ish "a sun that won't set" (the Noonlands).
- `wooden dog|whittl|carving|keepsake|KEEPSAKE|ear worn|exactly where you did|ash hasn't|wake spot|lightening sky` over docs/ (excl. reviews/, godot/): hits outside MQ00/MQ21/narrative/characters listed under cross-unit needs; ordinary SQ keepsakes unrelated, left.
- `Seek` over design/ + gauntlet records: combat.md:220 ("points toward something hidden nearby — a trap, a secret…") still fits the bone dig; no change needed there.
- `Cliff` in art-audio.md / art-bible.md: art-audio.md:169 palette "pale dawn gold" agrees with the held dawn; left.

#### TBDs introduced

- MQ00:55-60 — number of wake spots and how a deal picks one (world.md).
- MQ00:128-129 — layout need: from any wake spot the Old Campsites -> dead tree route passes within sight of the last Fool's fire (world.md, Cliff greybox).
- MQ00:430-435 — whether the cap of 5 counts the authored old campsites with the last Fool's camp; what a Fool's "camps" are beyond their wake fire (campfire rest undefined); 4 or 5 wake spots.
- MQ00:436-438 — whether a new deal can wake at the last Fool's own spot.
- MQ00:439-442 — the tag convention for memory-keyed variants (quests/README.md + TEMPLATE.md).
- MQ00:443-446 — whether MQ00's opening dawn after a finished run carries MQ21 10a/10b's first-card styling / grey.
- MQ00:447-448 — what becomes of the carving the Fool found when they leave their own.

#### Cross-unit needs

1. docs/quests/README.md + docs/quests/TEMPLATE.md: define a memory-keyed presentation-variant tag (MQ00 uses `[Memory: pristine]`, `[Memory: after a True Shuffle]`, `[Memory: after an Early Shuffle]`); no flag read, no dialogue gate beyond presentation. MQ21 10a/10b may want the same tag.
2. docs/design/world.md §Regions, the Cliff (:153-163): as ledger-unit6a need 2 (same Cliff, 4–5 wake spots each with fire/stone/Pip spot, fixed landmarks, cap of 5, pristine authored predecessor fire/camps), plus MQ00's layout need: the route from the Old Campsites to the dead tree passes within sight of every wake spot (where the last Fool's fire can lie). world.md:319-322 still says "The globe has no tilt"; A.2 rules ~8° (unit 2). The Cliff's permanent dawn under the tilt is what MQ00 now assumes.
3. docs/design/art-audio.md:136-141 — the "'Wind-combed' is a shape, not a movement" bullet naming MQ00's "wind-combed grass" is reversed by B.2/B.3 (unit 3's rewrite); record the 2026-11-23 reversal there.
4. docs/design/3d-models-inwork/fool-animation-manifest.md:117 — "MQ00: Pip digs up the whittled wooden dog" -> "MQ00: Pip digs up a bone he buried last deal; the Fool finds the carving beside the last Fool's fire (inspect, crouch)". New clip need: sit-and-whittle at rest (MQ00:248-252, every rest). Old :118/:120 note (Waystation rest staging unspecified) is now specified by the whittling sit.
5. Code records (do not edit in a docs pass; for the Systems Gauntlet / MQ00 Gauntlet): docs/gauntlet-systems/STATUS.md:296 ("MQ00's keepsake now goes through Seek"), :311, :469 (wooden-dog beat order), docs/gauntlet-systems/OWED.md:63, :86, :88 (`MQ00_KEEPSAKE_FOUND` on the dig / Seek), docs/gauntlet/STATUS.md:35 (beat order "wake → Bindle → keepsake → tree"), and the godot/ + unity/ MQ00 graphs: Seek now yields the bone; `MQ00_KEEPSAKE_FOUND` must move to the inspect at the last Fool's fire, a new beat between the campsites and the tree.
6. Skydive geography (section I, "visible from everywhere" bullet; not this brief): MQ00:347-355 still shows "a wheel of regions around one still, silver point at the very centre" (the Axis is the antipode of the Cliff), "Off to the north… Off to the east" (from the south pole every way is north, world.md:51). Flagged by fable-r3:5, sol-r3:19, sol-r6:45, astra-r6:54, opus-r3:5. Left untouched; needs its own owner.
7. GLOSSARY.md: no new term added by this file beyond those ledger-unit6a need 6 lists ("The carving", "Wake spot", "The memory of past Fools"). The slugline "The Last Fool's Fire" uses narrative.md's phrase, not a new term.

#### Could not implement cleanly

- Lost dependency (D.7): the implemented MQ00 graphs (godot/ and the Unity scene, recorded in gauntlet-systems/STATUS.md:296 and OWED.md:86-88) fire `MQ00_KEEPSAKE_FOUND` from Pip's Seek dig. The docs now give the Seek dig the bone and move the keepsake to a fire-ring inspect. The Seek tutorial still works mechanically; the keepsake event needs re-wiring in code (need 5). CLAUDE.md wants doc/code agreement in the same PR; this docs pass cannot touch code.
- The order of the carving beat against the wake spot: the last Fool's fire moves with the last Fool's wake spot, so the script requires a layout (every wake spot within sight of the campsites -> tree route) that world.md has not yet set. Marked TBD rather than resolved.
- Pristine "camps" (D.10): canon has no campfire rest, so what a Fool's "camps" on the Cliff are beyond their wake fire is undefined; folded into the campsite-count TBD.

---

## Fragment: ledger-unit6b

### Ledger fragment — unit 6, phase 2 (the memory of past Fools) + sibling-unit needs in held design docs

Files edited: docs/design/arcana.md, technical.md, progression.md, art-bible.md, npc-system.md,
characters.md, combat.md; docs/quests/README.md, TEMPLATE.md. **Not edited:** art-audio.md (no
line there is made false by the needs; see "Could not implement cleanly"). Line numbers are post-edit.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| I | docs/design/arcana.md:79 | I (stale "compressed", same class as MQ21:931) | Index XXI row: "their movesets, compressed … pure duel" -> each office imbued into the Dancer's own dance, never a copy of its moves; duel; long either way | arcana.md §XXI :560-570 (current canon) |
| 6 | docs/design/arcana.md:556-559 | D.2 | §XXI new para "The Dancer's look": pristine = authored canon Dancer; after a finished run = the player's last Fool; appearance only, the fight (moveset, imbued phases, tuning) never reads it | rulings text; sol-r7:224-230, astra-r7:268-272, opus-r7:299-302, fable-r7:258-262 (moveset unchanged, converged) |
| 6 | docs/design/progression.md:140-142 | D.8 | §Waystations Rest: each rest also plays the whittling beat, changes nothing the rest does; link characters.md Whittles, where the campfire-rest TBD lives (not duplicated) | rulings text; characters.md:43-45 |
| 3 | docs/design/art-bible.md:124-130 | B.1 | "The Stall wears the wear": frozen wear scoped to a tableau (link world.md §What the Stall holds); outside the tableau 300 years of real weather have weathered the land | sol-r7:55, astra-r7:53, opus-r7:65, fable-r7 (art-bible:124 row) — all four scope it |
| 3, 7 | docs/design/art-bible.md:287-290 | B.1, F.5 | Production standard: "Every asset" -> "Every tableau asset"; glassy water only "where the office holds the water"; free assets answer the wind in both states | astra-r7:53, fable-r7:57 (unit 3 need 5); unit 7 art-bible:287 need |
| 5 | docs/design/characters.md:77-78 | C.1 | §Pip new bullet "No wake of his own": stirred air is the Fool's alone; Pip moves things only by touch; link world.md §The Fool's wake | rulings text (C.1 "the current Fool"); world.md §The Fool's wake |
| 5 | docs/design/combat.md:145-146 | C, B.4 | §Traversal intro: the Fool's wake is not a verb; changes no traversal, no part in a fight; link world.md §The Fool's wake | world.md §The Fool's wake (unit 5) |
| 3 | docs/design/npc-system.md:67-70 | B.1 | Layer-6 notes: new bullet "Weather before the Sun": weather blows in bound regions from the first hour, layer 6 still opens only on its unbindings; TBD non-storm lines before them / held people remarking on weather | rulings text; opus-r7:73 (held never remark) vs others silent -> TBD |
| 7-G | docs/design/npc-system.md:71-72 | G.1 | Layer-6 notes: "Weather extremes" change how people treat the Fool (link combat.md §Weather and the body); pool TBD | rulings text |
| 7 | docs/design/npc-system.md:176-178 | E.3 | §Daily life: "People talk aboard a passage" (carters, ferry hands, passengers); pool TBD | rulings text ("people talk") |
| 2 | docs/quests/README.md:49-53 | A.9 | Rule: day/night variants written against the sky query, `[If DAY HERE: …]` / `[If NIGHT HERE: …]`; never `[If WS_SUN_UNBOUND]` for an hour | rulings text; world.md §Time, the sky query; unit 2 need |
| 2 | docs/quests/README.md:54-57 | A.11 | Rule: `requires` names only flags and quests; never an aftermath stage, season, tide, weather or climate event; react with a variant | world.md §The world underneath ("Derived state, never a flag") |
| 6 | docs/quests/README.md:58-63 | D.11, D.13 | Rule: memory variants `[Memory: pristine]` / `[Memory: after a True Shuffle]` / `[Memory: after an Early Shuffle]`; change what is shown and at most a line about it; never a flag, never in requires/fires/branches, no gate/reward/consequence; every variant reaches the same pickup | rulings text; MQ00:131-158 usage; fable-r7:299 (staging-only variant tag; name not ruled -> MQ00's existing name adopted) |
| 2, 6 | docs/quests/TEMPLATE.md:61-62 | A.9, D.13 | Scene example gains the `[If DAY HERE]`/`[If NIGHT HERE]` and `[Memory: …]` forms, pointing to README | — |
| 7 | docs/design/technical.md:91-97 | F.4, F.5 | Engine-neutral sky/world section: new "Rivers" bullet — flow computed offline from sculpted terrain, versioned flow maps before/after `WS_TEMPERANCE_UNBOUND`; swimming/float/boats read the baked current; live water sim only near the Fool; terrain is the source | rulings text F.4 |
| 7-G | docs/design/technical.md:98-100 | G.2 | New bullet: body weather reactions read local temperature and wind from the world model and the wind; animation only, never speed or a number | rulings text G.2 |
| 6 | docs/design/technical.md:120-195 | D.13 (+D.2, D.3, D.4, D.6, D.8, D.10, D.12) | New engine-neutral section "The memory of past Fools (both forms)": D.13 verbatim in the lead; where it lives (path / multi-player TBD); contents of the last finished run (run ID, ending, wake spot, appearance IDs TBD-scope, carving state + technique IDs, first card True-only with use TBD, roads with storage TBD); older-entries TBD; pristine default = authored definition, bad file -> pristine set aside, field-by-field fallback; New Game snapshot; written once per run ID, temp-file+rename; Refusal/quit/abandon write nothing; replace-vs-ignore TBD; in-run slot values; no flag, presentation only, readers listed, lint; deleting loses nothing; test surfaces mapped to save migrations / quest state machines / world-state transitions / definition drift / climate invariance once roads exist | rulings text D.13; Q6 of sol-r7:243-290, astra-r7:281-330, opus-r7:313-366, fable-r7:273-316 (converged: profile file beside slots, snapshot at New Game, once per run, Refusal writes nothing, atomic, pristine on missing/corrupt, unknown-ID fallback, presentation-only lint, MQ00 from every wake spot, invariance tests) |
| 6, 7 | docs/design/technical.md:332-334 | D.13, E.3-E.4, E.6 | Godot data-model rows: `PristineMemoryDefinition`/`WakeSpotDefinition`/`CarvingTechniqueDefinition`; `PassageRouteDefinition` (route, vehicle, stops, fare, worked role); `StableDefinition` marked not yet built (after the 3D prototype) | rulings text; unit 7 need |
| 7 | docs/design/technical.md:442-444 | F.1 | Godot Known unfoldings: a new game starts with the coracle in the set (innate) | rulings text F.1 |
| 6, 7 | docs/design/technical.md:472-475 | D.13, E.6 | Godot save IDs-only list: adds the run's memory values and, once built, horses owned and where stabled | — |
| 6 | docs/design/technical.md:478-479 | D.13 | Godot save: memory file is profile-level beside `user://saves/`, never in a slot; snapshot at New Game | rulings text |
| 6 | docs/design/technical.md:558 | D.13 | Godot testing table: "Memory of past Fools" row (headless unit, once built) | rulings text ("with tests") |
| 6, 7 | docs/design/technical.md:751-753 | D.13, E | Unity data-model rows mirroring the Godot ones (stable not yet built) | — |
| 7, 6 | docs/design/technical.md:861-867 | F.1, D.13, E.6 | Unity save system: known unfoldings (coracle from a new game); memory file beside slots + snapshot; horses once built | — |
| 6 | docs/design/technical.md:925 | D.13 | Unity testing table: "Memory of past Fools" row (EditMode, once built) | — |

#### Ripple searches run

- `compressed|movesets` over docs/ (excl. reviews/, gauntlet): only arcana.md:79 (fixed). MQ21 already clean (phase 1). Other hits (asset README, animation manifest "time-compressed") unrelated.
- `keepsake|wooden dog|carv|curio|dancer|whittl|previous fool|new cliff|campfire|fire-ring` in my files: arcana.md §XXI (edited), art-bible.md:94 Dancer shape row ("flawless from afar, travel-worn and human up close": still true of any Dancer, left), art-audio.md:211 / :318 ("one dancer, alone"; still true, left), npc-system.md:110 (Dancer remembers a Fool who left unfought: true, left). No line in art-audio.md is made false; no edit.
- `glassy|still air|no wind|motionless|held-breath|frozen` in art-bible / art-audio / npc-system / characters / combat / progression / technical: art-bible.md:124, :287 fixed; art-bible.md:87 (Temperance "mid-pour, even motionless"), art-audio color-script rows (Prestige confetti, Longroad procession, Confluence bridge, Noonlands sun), characters.md:147/:202/:318/:590 — tableau signatures or held Arcana, left.
- `airless`: narrative.md:20 and MQ21:553 — deliberately left (see unresolved disagreement below).
- `wind|wake` in combat.md: sail row :76 and §Water :226-227 already link world.md §What the Stall holds (unit 7 did it); added the wake line at :145. No other wind reference to relink.
- `WS_SUN_UNBOUND` example in quests/README.md:47 kept (a legitimate world-state variant: days exist); the new bullet below it forbids it for an hour.
- `requires` rule: world.md:508-511 ("no quest `requires` may name one") matches the new README bullet; technical.md:110-112 lint matches.
- `Known unfoldings|unfoldings` in technical.md: Godot :442 (edited), Unity half had none (mirror added in save system).

#### TBDs introduced

- technical.md:129-131 — memory file's exact path per engine; how several players on one machine are kept apart (in-game profiles: sol, astra; one profile + "fresh deck" choice: opus, fable).
- technical.md:139 — what the appearance IDs cover (waits on customisation scope, characters.md:20-23).
- technical.md:143 — whether the next deal's opening reads the stored first card (links MQ00's open question).
- technical.md:144-146 — how old roads are stored (strokes: sol; cells + direction bins: opus, astra-ish; edges: fable) and capped (D.12 prototype).
- technical.md:148-149 — whether the file keeps older runs (opus 5, fable 21, sol/astra one), tied to world.md's camp-cap TBD.
- technical.md:164-166 — whether a second Shuffle from a reloaded save of the same run replaces its entry (opus, fable) or is ignored (astra's reading), and whether an Early may replace a True (fable: never).
- npc-system.md:69-70 — non-storm weather lines before their unbindings; whether held tableau people ever remark on weather.
- npc-system.md:71-72 — which pool carries how people treat the Fool in weather extremes.
- npc-system.md:177-178 — which pool talk aboard a passage draws on.
- (Linked, not new) progression.md:141-142 points at the existing characters.md campfire-rest TBD.

#### Unresolved disagreement (recorded, not edited)

- **narrative.md:20 "The land lives in a golden, airless *pause*."** (and MQ21:553 "Golden, and airless, and pretending." for the quest pass). Seats split: sol-r7:53, astra-r7:50, opus-r7:66 replace it as literally false under B.1; fable-r7:63 keeps both as figures of speech ("director's call"). The director did not rule. **Word left unchanged in both files; nothing added.** Needs a director call.

#### Cross-unit needs

None new beyond the two lists below. CLAUDE.md's summary of mandatory test surfaces (world-state transitions, quest state machines, save migrations) stays true: the memory tests sit under those surfaces.

#### Still-open needs for world.md / GLOSSARY.md (deduplicated; line numbers as the originating ledgers gave them — re-locate against the current file)

### world.md

1. **§Regions, the Cliff (~:154-163)** — unit 6 (6a need 2 + 6-mq00 need 2); D.5, D.9, D.10. Add: "The same Cliff every deal; no Shuffle gathers it (`narrative.md` §Between deals). **4–5 authored wake spots**, each with its own dead campfire, a stone for the Bindle, a place for Pip, an intro camera and a sightline to the Old Campsites; all join the one tutorial route, whose tree, stones gate, Waystation and leap never move. **Camps on the Cliff are capped at 5.** Pristine (never-played) state: the canon predecessor's own road, fire and camps, all authored." Plus MQ00's layout need: from any wake spot the Old Campsites -> dead tree route passes within sight of the last Fool's fire. **TBD** to write: whether the cap of 5 counts the authored old campsites with the last Fool's camp; how a new deal picks its wake spot (sol/astra avoid the last; opus lowest free; fable fixed cycle); 4 or 5 at the Cliff greybox; whether a deal can wake at the last Fool's own spot. technical.md now links "world.md §Regions, the Cliff" for wake spots and the cap.
2. **world.md:160 (Cliff)** — unit 3 need 3; B.1. "a bright, motionless cloud deck below the lip" -> "a bright cloud deck drifting slowly below the lip" (the Cliff holds no office; sol-r7:54, astra-r7:58, opus-r7:68).
3. **world.md:3 Owns** — unit 7; E/F. "gating, traversal" -> "gating, routes and travel times (traversal verbs, water craft, passage and riding: `combat.md` §Traversal)".
4. **world.md:91-93 §Hydrology rule** — unit 7; F.4, F.5. Replace "The Stall may *pause* water (the Confluence's eternal pour, the Mere's held-breath stillness)…" with: rivers flow from day one; the Stall holds no river; water held only where an office's act holds it (§What the Stall holds): Temperance's pour, which the rivers run into and never pass (delta flooded until MQ14), and a named held surface such as the Mere's pool; a held shape must still be one water could have had; flow is real physics on crafted land, sculpted, computed, baked before/after MQ14 (`technical.md` §The sky and the world underneath, Rivers — now exists); currents carry swimmers, floats and boats (`combat.md` §Water); live water sim only near the Fool.
5. **world.md:116 delta caves row** — unit 7; F.5. "Physically underwater until the rivers drain." -> "Physically underwater: the rivers run into Temperance's held pour and never reach the sea, so the delta stays flooded until MQ14 finishes the pour and it drains."
6. **world.md:256 `WS_TEMPERANCE_UNBOUND`** — unit 7; F.5. "Rivers flow to sea;" -> "The pour finishes: the rivers, which have run all along, reach the sea;".
7. **world.md:118-122 soft gates** — unit 7; E.1. After "sheer living rock refuses)" add "; open water is a route, not a gate, since swimming and the Bindle's coracle cross it from the start (`combat.md` §Water)".
8. **New "### Travel on the globe"** (after §Layout or §Hard and soft gates) — unit 7; E.2, E.3, E.6. Travel takes real time, "almost boring" but balanced; **draft targets, TBD at the globe prototype:** ~10–15 min on foot between neighbouring regions, ~1–1.5 h pole to pole (three or four in-game days); passage routes TBD with placement; stables TBD. Report the final heading so combat.md:143 can name it.
9. **world.md:512 (§The world underneath, "It never takes a route away")** — unit 7-G; G.1. Add: "Heat and cold never harm the Fool and there is no meter; extremes change how a route reads and how people treat the Fool (`combat.md` §Weather and the body)."
10. **Region identity (unit 4, then quests)** — units 2/3 needs; I (visible-from-everywhere), B.1, A.1: Tower row (world.md:256-258) and arcana.md §XVI "visible from every region" (rulings I); each region sketch names its tableau subjects and extent (Stillmarsh vigil water and candles, Mere frozen lake + held pool, Hollows trimmed terraces if MQ20:93 stands, Veil mist pending the pall-body TBD); region climate bands technical.md's bake asserts; Hollows latitude for polar light; which regions get aftermath-stage art.
11. Already applied by units 2/3/5 (verify only, no action expected): old roads in wind only + D.12 TBD (world.md §What the Stall holds :562-566); "no tilt" reversal (§Time); weather bullet linking the tableau (:516-520); release at clock noon in the Sun bullet.

### GLOSSARY.md

1. **:10 The Great Reading** — unit 6; D.1. Append "one Arcanum to an age."
2. **:33 The Dancer** — unit 6; D.1, D.2. -> "The World as met at the Axis — the last Fool to finish a journey, holding the world together since the last Shuffle. After a finished run, wears the player's last Fool's appearance. See `design/narrative.md` §The Twist, §Between deals."
3. **:82 The Cliff** — unit 6; D.5. Add "The same Cliff every deal; no Shuffle gathers it. See `design/world.md` §Regions."
4. **New: The carving** — unit 6; D.6, D.8. "The wooden dog every Fool whittles at their rests. Finished, it waits beside the Fool's old fire on the Cliff as the next Fool's keepsake; an Early Shuffle leaves it half-whittled. See `design/characters.md` §The Fool, `design/narrative.md` §Between deals."
5. **New: Minor carvers** — unit 6; D.8. "Optional Wands craftsfolk who each teach the Fool one whittling technique, shown as a detail on the finished carving. See `design/characters.md` §The Minors."
6. **New: The memory of past Fools** — unit 6; D.2-D.13. "What a finished journey leaves in the next deal: the last Fool as the next Dancer (appearance only), their fire and carving on the Cliff, Pip's bone, their old roads in the wind. Ambient, never spoken; no world-state flag; stored in a profile-level file (`design/technical.md`). See `design/narrative.md` §Between deals."
7. **New: Wake spot** — unit 6; D.9. "One of the Cliff's 4–5 authored places where a new deal wakes the Fool. See `design/world.md` §Regions." (Unit 5 need 14: the Fool's wake row at :46 disambiguates against "wake spot"; if this row does not land, drop that sentence.)
8. **:27 Courts row** — unit 7; E.6. "**Knights** (wanderers, fighters)" -> "**Knights** (wanderers, fighters; the horse-folk)".
9. **:43 The Bindle** — unit 7; F.1. "once each knot is learned, into its **unfoldings**" -> "into its **unfoldings** (the coracle known from the start, the rest learned)".
10. **:44 Unfoldings** — unit 7; F.1. "the lantern, the rod, and the few more the Fool learns" -> "the lantern, the rod, the coracle (innate), the float and the sail, and the few more the Fool learns"; "usable anywhere once learned" -> "usable anywhere once known".
11. **New: Coracle, Float, Sail, Passage, Horses** — unit 7; E.3-E.6, F.1-F.2. Coracle (innate unfolding: round one-person hull, staff its paddle; lakes, upstream; `combat.md` §Unfoldings); Float (unfolding: hands-free drift on the current, Pip rides; acquisition TBD); Sail (learned knot rigged on the coracle, taught by Minors; downwind only); Passage (travel sense, lowercase: carter / ferry / boat seat, paid in Coins or worked as a shift; never faster than the Chariot; `combat.md` §Passage, `callings.md` §Working your passage — **disambiguate from Trump XIII Passage**); Horses (bought at a stable or calmed from the wild; whistle range; slower than the Chariot; Knights are the horse-folk; built after the 3D prototype; `combat.md` §Horses).

#### Still-open needs per quest file (deduplicated)

**MQ00-the-leap.md**
- :439-442 open question "tag convention for memory-keyed variants" — now answered by quests/README.md:58-63 (`[Memory: …]`, the name MQ00 already uses); close it. Unit 6b; D.13.
- :347-355 skydive geography (wheel round a silver point at the centre; "Off to the north… Off to the east" from the south pole) — rulings I (visible-from-everywhere family); flagged by 6-mq00 need 6; needs an owner (unit 8 with unit 4's placement).
- Code records, not a docs pass: `MQ00_KEEPSAKE_FOUND` moves from Pip's Seek dig to the inspect at the last Fool's fire (gauntlet-systems/STATUS.md:296/:311/:469, OWED.md:63/:86/:88, gauntlet/STATUS.md:35, godot/ + unity/ MQ00 graphs). Units 6a need 10 / 6-mq00 need 5; D.6, D.7. Also gauntlet/STATUS.md:12 "wind OFF" superseded by B.2 (unit 3 need 15).

**MQ02-between-the-pillars.md** — unit 2; A.2: :43, :163, :201, :211, :312, :351-354, :580 "frozen moon(light)": the bound moon is red (dim, coppery), not silver; :354 "frozen where it is, never will" false once `WS_MOON_UNBOUND` fires; Veil's silver light as pall light is region identity (unit 4 first). Unit 3 need 9; B.1: :313 "unmoving as everything else" too broad under real wind.

**MQ03-the-endless-harvest.md** — unit 2; A.9: :377-379 `[If WS_SUN_UNBOUND: it is a night…first honest starlight]` -> `[If NIGHT HERE: …]`, starlight only `[If WS_STAR_UNBOUND]`. Unit 3; B.1: :231 pollen "hangs in visible gold drifts" waits on the living-drift TBD.

**MQ04-set-in-stone.md** — unit 7; standing no-stamina rule: :295 "a stamina meter drains and refills at rest-ledges" -> "rest-ledges break the climb into stages".

**MQ05-the-same-old-song.md** — unit 2; A.9: :445-447 "the Chantry gets its first evening in three hundred years" -> "its first turning hour" or a sky-query variant; :48-50 held hour after the Sun is tableau/pall (unit 3/4).

**MQ07-the-triumph.md** — unit 7; E.6: :21-22 "(no mounts exist yet — the Chariot itself is the game's first mount)" -> "(no horse born could keep pace with it — the Chariot itself is the game's first mount that answers a call anywhere)"; :118 Pike "there's no mount in the world yet — you'd have to catch its tail and leap" -> "Nothing on this road is faster than the column — no horse born could catch it — so you'd have to catch its tail and leap."; :421 "the first mount in the game" -> "the first mount that comes when called from anywhere". Unit 3 need 8 (optional; B.1): :333-337 fallen banners could still answer ambient wind afterwards.

**MQ08-the-gentlest-hand.md** — unit 7 + unit 3 need 16; standing no-stamina rule / rulings I: :25 "stamina wrestling and gentleness prompts" -> "holding against its surges and gentleness prompts"; :340-341 "**[Stamina wrestling: …(a stamina contest)…" -> "**[Holding: … The Fool holds against each surge and must break away …" (drop "(a stamina contest)"); :549 "(stamina wrestling, break-away timing," -> "(holding against the surges, break-away timing,"; :591 "stamina/break-away" -> "surge-holding/break-away".

**MQ09-the-light-on-the-mountain.md** — unit 2; A.9: :47-49 "a real evening tries to gather at the ridgelines" -> "the real day tries to turn at the ridgelines". Unit 3 need 4; B.1: :71 "smoke standing straight up … in the windless cold" -> "… in the sheltered cold of its hollow" (shelter reading; fable-r7:64 would make the smoke held instead — seats differ, shelter needs no new tableau).

**MQ10-round-and-round.md** — unit 2; A.9: :481-482 "the gaslamps dim as real evening comes on" -> `[If NIGHT HERE]` / by day "as the real day shows through".

**MQ13-an-ending.md** — unit 2; A.9: :49-50 and :153 `[If WS_SUN_UNBOUND: the marsh lies under a genuine night now…]` / "First night I've felt the cold of" -> `[If WS_SUN_UNBOUND]` + `[If NIGHT HERE]` with a by-day reading. Unit 3 need 6; B.1: :41-45, :53 held vigil water extent waits on the Stillmarsh sketch (unit 4).

**MQ15-terms-and-conditions.md** — unit 2; A.9: :52-53 "a real dusk", :516-517 "a real dawn is breaking" -> sky-query variants.

**MQ16-already-falling.md** — unit 2; A.9: :53-55 `[If WS_SUN_UNBOUND: … against real stars]` -> `[If NIGHT HERE: …a black silhouette against the night]` + `[If WS_STAR_UNBOUND: …against real stars]`. Unit 3 need 10 (conditional on pall-body TBD); B.1: :420, :429, :480 "ordinary sky — grey, moving, weather in it" / "We've got weather now" -> e.g. "the first open sky in three hundred years".

**MQ17-the-vigil.md** — unit 2; A.2: :505-510 `[If NOT WS_SUN_UNBOUND …the other regions have no night yet…]` -> night-side stars at once, day side with each place's first dusk; :642 likewise. Units 1/4; A.1, A.8: :16, :42-43 "night-locked", "always been night" and a day-at-the-Mere arrival (Sun-first, by day); :45-50 Mere held water (frozen lake + held pool, unit 4 first).

**MQ18-the-path-that-lies.md** — unit 2; A.2: :385 "hangs the Moon, fixed, full," -> "hangs the Moon, fixed and red,". Unit 1; A.2: :50, :110, :171 DUSK sluglines at the border/fog-line (held-hour presentation, after unit 2/4 placement).

**MQ19-the-first-sunset.md** — unit 2; A.2, A.9: :476 "the Spread's first true night since the Stall" -> "the Noonlands' first night since the Stall"; :574-581 one-sundown montage -> each region at its own hour (dusk from the Noonlands, night side's first dawn, low sun circling the poles; bark examples wait on unit 4 placement); :605-606 -> "the Noonlands' first night settles in, and the world turns on under it"; :610-611 -> "the wider world, turning now, day on one side and night on the other"; :619 -> "days begin everywhere, each place at its own hour; nocturnal content unlocks wherever night comes"; :647 callings quote -> "post-MQ19: the day's work can finish and evenings come; seasonal once Death is unbound too".

**MQ20-the-last-trumpet.md** — unit 2; A.2, A.9: :75-78 and :619-622 `[Else: the light here never changes …]` false (MQ20 requires `WS_DEATH_UNBOUND`, so the season turns the light); the `[If WS_SUN_UNBOUND: a real dusk … first night]` reading must follow the sky query; needs a seasonal reading. Unit 3 need 7; B.1: :93 trimmed terrace grass stands if the Hollows sketch names it as Judgement's tableau.

**MQ21-the-shuffle.md** — unit 3 need 2 / unit 6b: :553 "Golden, and airless, and pretending." — **unresolved disagreement, director to rule; do not change until then** (see above). Unit 6-mq00 need 1: 10a/10b staging may adopt the `[Memory: …]` tag (README now defines it) where it varies by memory.

**SQ-MERE-01-what-the-lake-holds.md** — unit 2; A.3 (low priority): :51-52 "year's coin-worth becomes a season's" uses year/season before Death may be unbound.

**SQ-MIRRORMARSH-01-the-one-truth-in-the-fog.md** — unit 1; A.7: :19-20 "or the Sun unbound, per `world.md`" -> "or the Sun's Daybreak, carried (never the sky), per `world.md`"; :39 "or plain daylight" -> "or Daybreak's carried gold"; :66-67 "Lantern, Wish, or Sun" -> "Lantern, Wish, or Daybreak".

**SQ-NOONLANDS-02-the-reveller-afraid-of-the-dark.md** — unit 1; A.5: :16-48 add a later-evening version (the first night can be missed now the sunset runs in clock time). Unit 2; A.2: :71 callings quote as MQ19:647.

**SQ-NOONLANDS-03-the-harvest-hands-wager.md** — unit 2; A.3: :44 "With real days and seasons returned" -> "With real days returned (and, once Death is unbound, real seasons)".

**Other docs (not quests, not world/GLOSSARY), for the record:** godot/systems/npc/schedule_service.gd `band_at` + time_band.gd read the clock, must read the sky query (unit 2; owed note at technical.md §Time (Godot)). Unit 6a need 7 (art-audio.md short lines on the whittling beat, the carving's technique details and half-whittled form, the cold last-Fool fire, the Dancer under the Axis's silver treatment): additions, not false lines; left for the art pass by brief.

#### Could not implement cleanly

- **Presentation-only vs the wind.** D.12 sends the old roads into the next deal's wind, and F.2 makes sailing run on the real wind with no cap. A road-shaped wind could, in principle, change a sail's speed, which is more than presentation. technical.md lists "the old roads' share of the wind" as a presentation reader and leaves the cap TBD with D.12; the orchestrator may want the cap (or "never measurable at a sail") stated when the prototype settles it.
- **First card stored, use undecided.** All four seats store the first card; D.13's list does not name it, and whether MQ00 reads it is an open question in MQ00. Stored with its use marked TBD.
- **Carving techniques on a half-whittled carving.** D.3 says the Early Shuffle's one difference is the half-whittled carving; the file stores technique IDs for both endings, and whether any show on a half-whittled carving is MQ00's look (MQ00's Early variant shows none).
- **art-audio.md:** no line there is now false (Dancer "one dancer, alone" still true; no keepsake/curio line exists in it), so the brief's condition for editing it was not met.
- **Definition names** (`PristineMemoryDefinition`, `WakeSpotDefinition`, `CarvingTechniqueDefinition`, `PassageRouteDefinition`, `StableDefinition`) are technical.md's own naming, not canon terms; no glossary row needed.

---

## Fragment: ledger-unit7

### Ledger fragment: unit 7 (travel and water; climate and the body; Bindle note; Strength stamina; two memory-unit manifest rows)

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 7 | docs/design/combat.md:3-6 | E, F (SSOT) | Owns header now names traversal verbs, water craft, passage, riding and unfoldings; routes, rivers and travel times sent to world.md | brief lean; world.md:3 Owns overlap (see cross-unit) |
| 7 | docs/design/combat.md:60-67 | F.1 | Unfoldings intro: the first knot, known since the Cliff, opens the sack into a hull | rulings text F.1 |
| 7 | docs/design/combat.md:73 | F.5 / B.1 | Rod row: dropped "nothing in it has moved"; withheld catch kept as an explicit rule (water running or held) | astra-r7:54; rulings F.5 |
| 7 | docs/design/combat.md:74 | F.1 | New Coracle row: innate; round one-person hull, staff as paddle; lakes, rivers, upstream | rulings F.1; opus-r4:21 (hide hull, staff as paddle) |
| 7 | docs/design/combat.md:75 | F.1 | New Float row: hands-free drift on current, Pip rides; acquisition TBD (lean learned) | rulings F.1; sol-r4:86 |
| 7 | docs/design/combat.md:76 | F.1, F.2 | New Sail row: learned knot on the coracle; real wind; downwind only; rig TBD | rulings F.1-F.2 |
| 7 | docs/design/combat.md:81 | F.1 | Rule "Once learned" -> "Once known" (coracle is not learned) | rulings F.1 |
| 7 | docs/design/combat.md:97-98 | F.3 | New rule: staff snaps back on the water too; a hit afloat drops the Fool in | rulings F.3 |
| 7 | docs/design/combat.md:99-106 | F.1 | Acquisition rule: coracle innate; sail taught by Minors, never Major, never Calling reward; others TBD under same nevers | rulings F.1; callings.md rule 3 |
| 7 | docs/design/combat.md:143-145 | E.1, E.2 | Traversal intro: travel takes real time; targets and passage routes are world.md's; both-form subsections signposted | rulings E.1-E.2 |
| 7 | docs/design/combat.md:162-163 | F (both forms) | 2D form: water plays on the ground plane; 2D reading TBD | common brief (both forms) |
| 7 | docs/design/combat.md:201 | F.1 | 3D swimming bullet points to §Water | rulings F.1 |
| 7 | docs/design/combat.md:209-240 | F.1-F.5 | New §Water (both forms): five water options; rivers flow from day one, currents carry all; only held water is an act's (Temperance's pour); sailing real, no cap, coracle downwind only, keeled boats tack; hit drops Fool in, reads deliberate, never drowns, Pip paddles beside; Pip on float; water opens no hard gate | rulings F.1-F.5; sol-r4:97 (interruption), :75 (any-vector refusal) |
| 7 | docs/design/combat.md:242-255 | E.3-E.5 | New §Passage (both forms): carter/ferry/boat seat, real time, never faster than the Chariot; paid or worked; never a key; Chariot stays the turning point | rulings E.3-E.5 |
| 7 | docs/design/combat.md:257-270 | E.6 | New §Horses (both forms): canon now, built after 3D prototype; bought or calmed (Pip, no stamina); slower than Chariot; whistle range or stable, never summoned; ground-bound; Knights horse-folk | rulings E.6 |
| 7-G | docs/design/combat.md:272-287 | G.1, G.2 | New §Weather and the body: no damage, no meter; whiteout/ice/shimmer change routes; treatment by people (TBD npc-system); reaction list look-only incl. Pip; clips in manifest, Pip manifest future | rulings G.1-G.2 |
| 7-H | docs/design/combat.md:513-516 | H | Open question: everything a player might try with the Bindle (possibly TotK-like crafting, place unknown); note only | rulings H |
| 7 | docs/design/combat.md:517-520 | E.6, F | Open question collecting the water/riding TBDs | rulings E/F TBDs |
| 7 | docs/design/callings.md:96-115 | E.4 | New §Working your passage: crossing is the shift, passage is the wage; archetypes/one-at-a-time/stamps hold; Ferry hand is the Divide's worked crossing; coin-only fare earnable at any Calling; never a key; sail never a Calling reward | rulings E.4; callings.md rules 1-3 |
| 7 | docs/design/progression.md:25-27 | F.1 | Growth-vector line: "a lantern, a rod or the coracle is a verb the Fool knows or learns" | rulings F.1 |
| 7 | docs/design/progression.md:161-165 | E.3, E.4, E.6 | Currency bullet: passage seats and stable horses cost Coins at local price; rules linked; prices TBD | rulings E.3-E.6 |
| 7 | docs/design/characters.md:258-261 | F.1 | New "Minor sail teachers" paragraph: Minors, never a Major; lean Cups coastfolk and fishers, several teachers; TBD who/where/how | rulings F.1 |
| 7 | docs/design/characters.md:273 | E.6 | Courts table: Knight row adds "the horse-folk" | rulings E.6 |
| 7 | docs/design/characters.md:277-278 | E.6 | "Knights are the horse-folk, in every suit" (card: the mounted court) | rulings E.6 |
| I | docs/design/arcana.md:66 | I | Index VIII: "stamina grappling" -> hold against surges, break away, gentleness prompts | arcana §VIII; MQ08:335-346 |
| I | docs/design/arcana.md:237-240 | I | §VIII: "stamina wrestling" -> holding against its surges; notes no stamina, the fight tracks the lion's calm | MQ08:335-346 (the only tracked state is the lion's calm/terror) |
| 7 | docs/design/arcana.md:376-383 | F.5 | §XIV: her pour is the one held act in the rivers; rivers run free but into her pour, none past it; delta stays flooded | rulings F.5 |
| 7 | docs/GDD.md:195-205 | E, F | Pillar 4 summary: rivers run, coracle from the start, slow passage and horses between walking and the Chariot | rulings E/F |
| 7 | docs/GDD.md:212-216 | F.1 | Pillar 7: unfoldings list adds coracle (known from the start), float, sail; "once known" | rulings F.1 |
| 7-G | docs/design/art-bible.md:200-201 | G.2 | §Animation principle: the body answers the weather in posture/gait/idle, never speed or number | rulings G.2 |
| 7 | docs/design/3d-models-inwork/fool-animation-manifest.md:84-104 | E.6, F.1-F.3 | New Tier 1b water and riding: Swim, Dive, CoraclePaddle, FloatDrift, SailRun, KnockedIntoWater, Horse mount/ride/dismount, HorseCalmApproach (all proposed, P2; horses after prototype) | combat.md §Traversal (this unit) |
| 6 | docs/design/3d-models-inwork/fool-animation-manifest.md:131-133 | D (memory) | Tier 3 count 11 -> 12, sources add characters.md Whittles | characters.md §The Fool Whittles |
| 6 | docs/design/3d-models-inwork/fool-animation-manifest.md:139 | D (memory) | CrouchInspect: Pip digs up his own old bone; the carving is found beside the last Fool's fire | MQ00:113-136; characters.md §Pip |
| 6 | docs/design/3d-models-inwork/fool-animation-manifest.md:142 | D (memory) | New SitWhittle rest clip (P0, MQ00 first rest) | characters.md Whittles; MQ00:248-252 |
| 7-G | docs/design/3d-models-inwork/fool-animation-manifest.md:154-174 | G.2 | New Tier 3b weather and the body: ColdBreath (VFX), ColdHunch, ColdRubHands, ColdShiverIdle, WarmYourHands (shared with emote), HotFan/BrowWipe, HotHeavyWalk, SquintBlizzard/LeanIntoWind; look only | rulings G.2 |
| I | docs/design/3d-models-inwork/fool-animation-manifest.md:189 | I | GrappleHold row: "stamina-wrestling loop" -> holding against surges, no stamina resource | arcana §VIII (this unit) |
| 7-G | docs/design/3d-models-inwork/fool-animation-manifest.md:252-258 | G.2 | Open questions: future Pip manifest now also owes his weather, float, paddle and horse-calming clips | rulings G.2, F.1, E.6 |

#### Ripple searches run

- `grep -rn -i stamina` over docs/design, GDD, GLOSSARY, quests: arcana.md:66, :237 fixed (I); manifest:143 (now :189) fixed; combat.md:139 ("rather than a stamina minigame") and :167-168 ("no stamina bar") left, they state the rule. Quests left for the quest units: MQ04:295, MQ08:25, :340-341, :549, :591 (cross-unit).
- `swim|ferry|raft|boat|horse|mount|river|sail|coracle|drown|current|held breath|bound water|nothing moves|still water` over quests: MQ07:21-22, :118, :421 now false ("no mounts exist yet", "first mount"): cross-unit. MQ06 ferry, MQ13 ferry, SQ-DIVIDE-02/-03 ferries, SQ-STILLMARSH-01: world-owned boats, consistent with F.1; left. MQ14:226, :647 and SQ-CONFLUENCE-01/-02 ("rivers reach the sea") consistent with F.5; left. MQ16:398-401 mounted feather-fall: existing TBD (arcana.md:576), left. MQ19:195, :240 Knight-Blank horse and Aurel's warhorse: consistent with Knights as horse-folk; left. "Held breath" lines (MQ17, SQ-MERE-01 etc.): tableau unit's (B), left.
- `first mount|no mount|mounts exist|carter|caravan|stable` over docs: only MQ07 (above) and world.md:249 caravans (consistent with E.5).
- `rivers carry|after Temperance|flow map|water sim`: no canon line says "rivers carry you after Temperance"; nothing to retract. No flow-map text exists yet (technical.md cross-unit).
- `lantern, the rod|a lantern, a rod|lantern or a rod`: GDD.md:210 (fixed), progression.md:26 (fixed), GLOSSARY.md:43 (cross-unit).
- `Knight` over characters/GLOSSARY: characters.md Courts row (fixed); GLOSSARY.md:27 (cross-unit).
- `whittl|wooden dog|bone` in the manifest: the ~:117 row fixed (6); no other stale line.
- `climate|temperature|whiteout|shimmer|slick` over design: no conflicting canon; world.md:512 "never takes a route away" is consistent with G.1 and linked from combat.md.
- `animat|idle` in art-bible.md: added one principle line under §Animation; art-bible.md:287 "glassy water" left (tableau unit; cross-unit).

#### TBDs introduced

- combat.md:75 how the Float knot is learned (lean: learned like the other knots) (F.1 says TBD).
- combat.md:76 how the Bindle rigs as mast and cloth for the Sail (not ruled; prototype).
- combat.md:104-106 how every knot other than coracle and sail is learned (existing TBD, narrowed).
- combat.md:163 how water reads in the 2D form (swimmer, current, sail in wind).
- combat.md:229 whether the Fool can helm a keeled world boat (F.2 says world boats tack; who sails them not ruled).
- combat.md:235 whether an unfolding can be made again while swimming (prototype).
- combat.md:237 where Pip goes while the Fool paddles a one-person coracle (not ruled; F.3 only says Pip paddles beside once the Fool is in the water).
- combat.md:264 how calming a wild horse plays (prototype).
- combat.md:270 what Pip does while the Fool rides; how many horses the Fool keeps.
- combat.md:277 how people treat the Fool in weather extremes (bark pools, npc-system.md).
- callings.md:107-109 which role each route offers; whether a worked crossing also pays Renown; how a crossing of any length counts against the one-hour shift unit and the daily cap.
- progression.md:165 passage and horse prices (content pass).
- characters.md:261 who the sail teachers are, where, how many, how the teaching plays.
- manifest:104 HorseCalmApproach clip list follows combat.md's TBD.

#### Cross-unit needs

world.md (not mine):
- world.md:3 Owns "gating, traversal" -> "gating, routes and travel times (traversal verbs, water craft, passage and riding: `combat.md` §Traversal)".
- world.md:91-93 (Hydrology rule) "The Stall may *pause* water (the Confluence's eternal pour, the Mere's held-breath stillness) — stasis is fiction — but the frozen shape must still be a shape water could have had." -> "Rivers flow from day one; the Stall holds no river. Water is held only where an office's act holds it (§What the Stall holds): Temperance's eternal pour at the Confluence, which the rivers run into and never pass, so none reaches the sea and the delta stays flooded until MQ14 finishes the pour; and a named held surface such as the Mere's pool. A held shape must still be a shape water could have had. Flow is real physics on crafted land: sculpt the terrain, compute flow from it, bake flow maps for before and after MQ14 (`technical.md`); currents carry swimmers, floats and boats (`combat.md` §Water); live water simulation runs only near the Fool." (F.4, F.5; whether the Mere's pool stays held is the tableau unit's to confirm.)
- world.md:116 delta caves row rationale "Physically underwater until the rivers drain." -> "Physically underwater: the rivers run into Temperance's held pour and never reach the sea, so the delta stays flooded until MQ14 finishes the pour and it drains." (F.5)
- world.md:256 `WS_TEMPERANCE_UNBOUND` effect "Rivers flow to sea;" -> "The pour finishes: the rivers, which have run all along, reach the sea;" (F.5; rivers did not start flowing at MQ14)
- world.md:118-122 soft-gates paragraph: after "sheer living rock refuses)" add "; open water is a route, not a gate, since swimming and the Bindle's coracle cross it from the start (`combat.md` §Water)"; the traversal-Trumps list stays (E.1).
- world.md new subsection (lean: under §The Spread after §Layout, or after §Hard and soft gates), "### Travel on the globe": "Travel takes real time and is meant to: almost boring, but balanced. **Draft targets, TBD at the globe prototype:** about 10–15 minutes on foot between neighbouring regions, and about 1–1.5 hours pole to pole (three or four in-game days). Slow passage (`combat.md` §Passage) runs on [routes TBD with placement]; horses are bought at stables [placement TBD]." combat.md:143 links to world.md for these without a section name; please tell the orchestrator the final heading so the link can name it. (E.2, E.3, E.6)
- world.md:512 (§The world underneath, "It never takes a route away") add: "Heat and cold never harm the Fool and there is no meter; extremes change how a route reads and how people treat the Fool (`combat.md` §Weather and the body)." (G.1)

GLOSSARY.md (not mine):
- :27 Courts row "**Knights** (wanderers, fighters)" -> "**Knights** (wanderers, fighters; the horse-folk)".
- :42 Bindle row "once each knot is learned, into its **unfoldings**" -> "into its **unfoldings** (the coracle known from the start, the rest learned)".
- :43 Unfoldings row "the lantern, the rod, and the few more the Fool learns" -> "the lantern, the rod, the coracle (innate), the float and the sail, and the few more the Fool learns"; "usable anywhere once learned" -> "usable anywhere once known".
- New rows: **Coracle** (the Bindle's innate unfolding: a round one-person hull, the staff its paddle; crosses lakes, goes upstream; `combat.md` §Unfoldings); **Float** (an unfolding: hands-free drift on the current, Pip rides on it; acquisition TBD); **Sail** (a learned knot rigged on the coracle, taught by Minors; downwind only); **Passage** (lowercase, travel sense: a ride with a carter, a ferry or a boat seat, paid in Coins or worked as a shift; never faster than the Chariot; `combat.md` §Passage, `callings.md` §Working your passage) — flag the collision with Trump XIII **Passage** (Death) and disambiguate in the row; **Horses** (bought at a stable or calmed from the wild; called by whistle; slower than the Chariot; Knights are the horse-folk; built after the 3D prototype; `combat.md` §Horses).

technical.md (not mine):
- :354 Known unfoldings: add "the coracle is in the set from a new game (innate, `combat.md` §Unfoldings)".
- Hydrology runtime (new bullet near the tide sites, ~:87): flow maps baked offline from the sculpted terrain, two sets (before and after `WS_TEMPERANCE_UNBOUND`), read by swimming, float and boat movement; live water simulation only near the Fool.
- Data: passage route definitions (route, vehicle, stops, fare, worked role), horse/stable definitions; save model: owned horses and where each is stabled (horses build after the 3D prototype). Weather-reaction animator parameters read the local temperature and wind from the world model (look only, no gameplay effect).

npc-system.md (not mine):
- Bark condition for weather extremes (how people treat the Fool in a whiteout, deep cold or heat), TBD pool (G.1); ambient talk aboard a passage ("people talk", E.3).

art-bible.md:287 (mine only for animation; this line is the tableau unit's): "(motes, mid-gesture, glassy water)" -> "(motes, mid-gesture, glassy water where the office holds it)" so it no longer implies all bound water is glassy (B.1, F.5).

Quests (not mine):
- MQ04:295 "a stamina meter drains and refills at rest-ledges" -> "rest-ledges break the climb into stages" (no stamina, ever). Note that MQ04 is a separate unit.
- MQ07:21-22 "(no mounts exist yet — the Chariot itself is the game's first mount)" -> "(no horse born could keep pace with it — the Chariot itself is the game's first mount that answers a call anywhere)".
- MQ07:118 "Nothing on this road is faster than the column, and there's no mount in the world yet — you'd have to catch its tail and leap." -> "Nothing on this road is faster than the column — no horse born could catch it — so you'd have to catch its tail and leap." (Pike's line: no slang; register kept.)
- MQ07:421 "the first mount in the game" -> "the first mount that comes when called from anywhere".
- MQ08:25 "stamina wrestling and gentleness prompts" -> "holding against its surges and gentleness prompts"; MQ08:340-341 "**[Stamina wrestling: ... The Fool holds against each surge (a stamina contest) and must break away ..." -> "**[Holding: ... The Fool holds against each surge and must break away ..." (drop "(a stamina contest)"); MQ08:549 "(stamina wrestling, break-away timing," -> "(holding against the surges, break-away timing,"; MQ08:591 "stamina/break-away" -> "surge-holding/break-away".
- MQ14: none (its "rivers reach the sea" lines match F.5). MQ06, MQ13, SQ ferries: none (world-owned boats).

#### Could not implement cleanly

- Nothing blocked. Strength's fight (I) does not depend on a stamina resource: §VIII and MQ08:335-346 track only the lion's calm/terror, so the wording fix is clean.
- Inference to confirm: callings.md:106-107 treats an existing Calling that works a crossing (the Divide's Ferry hand) as that crossing's worked passage. It follows from E.4 but is not stated by the ruling.
- characters.md §Pip was not edited: Pip's water and horse behaviour went to combat.md, which characters.md §Pip says owns his behaviour.
- combat.md:143 links world.md for travel times and passage routes without a section name, because that section does not exist yet (cross-unit above).

---

## Fragment: ledger-pending-design

### Ledger fragment: pending design-doc ripples (units 7, 7-G, 4, 6, 3 needs applied after their units landed)

Line numbers are post-edit.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 7 | docs/design/world.md:3-8 | E, F (SSOT) | Owns: "traversal" -> "routes, rivers and travel times"; traversal verbs, water craft, passage and riding sent to combat.md §Traversal | ledger-unit7 cross-unit; combat.md:3-6 |
| 7 | docs/design/world.md:163-166 | F.4 | Hydrology rule: flow method (sculpt terrain, compute flow, bake flow maps before/after MQ14, link technical.md §The sky and the world underneath; currents carry swimmers, floats, boats, link combat.md §Water; live sim only near the Fool). Unit 4's "rivers run from day one / only the pour is held" not duplicated | rulings F.4; technical.md:91-97 |
| 7 | docs/design/world.md:197-200 | E.1, F.1 | Soft gates: open water is a route, never a gate (swimming + coracle from the start); water kit, slow passage, horses linked to combat.md §Water/§Passage/§Horses, open nothing | rulings E.1, F.1 |
| 7 | docs/design/world.md:202-218 | E.1, E.2, E.3, E.6 | New `## Travel on the globe`: founding rule; travel takes real time, "almost boring" but balanced; **draft targets TBD at the globe prototype** (10–15 min between neighbours, 1–1.5 h pole to pole, roughly three or four in-game days); slow passage routes, fares, roles aboard and stable sites TBD with placement; links combat.md §Passage/§Horses and callings.md §Working your passage, does not restate them; Chariot fast travel stays the WS_CHARIOT_UNBOUND row's | rulings E.1-E.3, E.6 |
| 7 | docs/design/world.md:409 | F.5 | `WS_TEMPERANCE_UNBOUND`: "Rivers flow to sea; … drains exposing new explorable land" -> "The pour finishes: the rivers, which have run all along, reach the sea; the Confluence delta drains and new land surfaces to explore" (no new flag) | rulings F.5 |
| 7-G | docs/design/world.md:666-668 | G.1 | §The world underneath, "It never takes a route away": heat and cold never harm the Fool, no meter; extremes change how a route reads and how people treat the Fool (link combat.md §Weather and the body) | rulings G.1 |
| 7 | docs/design/combat.md:144 | E.2 | Link line names the section: world.md's "(§Travel on the globe)" | this unit's new heading |
| 4 | docs/design/combat.md:200-203 | A.1, F.5 | Diving: "the Mere is one" -> "the Mere's, under the ice at its spring, is one"; same bullet: delta caves underwater "until the rivers drain" -> "until MQ14 finishes the pour and the delta drains" | rulings A.1, F.5; ledger-unit4 combat.md need |
| 7 | docs/design/callings.md:108-110 | E.3 | Link to world.md names §Travel on the globe (which role each route offers) | this unit's new heading |
| 4 | docs/design/callings.md:78 | A.1 | "the Bower's farmhand … under a noon that never moves" -> "the Noonlands' harvest hand" (the Bower is in the living band, not under the noon) | rulings A.1; callings table Noonlands row |
| 4 (I) | docs/design/arcana.md:431 | I | §XVI: "Visible from every region in the game" -> "Wherever the Spire can be seen" | rulings I; world.md:411 Tower row |
| 4 | docs/design/characters.md:601-604 | A.1, E.2 | Isolde Fenn: "a dive" -> "a dive under the ice at the spring"; "a marsh three days south" -> "a marsh beyond the hills" (Mere N/S TBD; three days conflicts with E.2 draft times) | rulings A.1; ledger-unit4 |
| 4 | docs/design/art-audio.md:207 | A.1 | Mere signature: "in glass-still water" -> "doubled in black ice and in the one open pool" | rulings A.1; world.md:347-350 |
| 4 | docs/design/art-audio.md:208 | A.1 | Mirrormarsh palette adds "mirror-ice black" | rulings A.1 |
| 4 | docs/design/art-audio.md:209 | A.1 | Noonlands palette: "drought brown at the edges" -> "high-noon gold at the heart, drought brown in the ring of scorch" | rulings A.1; world.md Noonlands sketch |
| 7 | docs/GLOSSARY.md:29 | E.6 | Courts: Knights "(wanderers, fighters; the horse-folk)" | rulings E.6; characters.md:275-279 |
| 7 | docs/GLOSSARY.md:45 | F.1 | The Bindle: unfoldings, "the coracle known from the start, the rest once each knot is learned" | rulings F.1 |
| 7 | docs/GLOSSARY.md:46 | F.1 | Unfoldings: list adds coracle (innate), float, sail; "once learned" -> "once known" | rulings F.1; combat.md:81 |
| 7 | docs/GLOSSARY.md:47 | F.1, F.3 | New row Coracle (innate; round one-person hull, staff paddle; lakes, rivers, upstream; a hit drops the Fool in) | combat.md:74, :97-98 |
| 7 | docs/GLOSSARY.md:48 | F.1 | New row Float (hands-free drift on current, Pip rides; learning TBD) | combat.md:75 |
| 7 | docs/GLOSSARY.md:49 | F.1, F.2 | New row Sail (learned knot on the coracle, taught by Minors, never a Major/Calling reward; real wind; downwind only) | combat.md:76, :99-105 |
| 7 | docs/GLOSSARY.md:56 | E.3, E.4 | New row **Slow passage** ("working your passage" folded in); disambiguated from Trump XIII **Passage** (Death's): "Written 'passage' in running text; not Trump XIII Passage" | combat.md §Passage; callings.md §Working your passage |
| 7 | docs/GLOSSARY.md:57 | E.6 | New row Horses (bought/calmed with Pip; slower than the Chariot; whistle range or stable, never summoned; ground-bound; Knights the horse-folk; built after the 3D prototype) | combat.md §Horses |
| 5 | docs/GLOSSARY.md:52 | C | The Fool's wake: link "§What the Stall holds" -> "§The Fool's wake" (the subsection now exists) | world.md:738 |
| 2 | docs/GLOSSARY.md:66 | A.2, A.3 | The day: "the sun does not move until WS_SUN_UNBOUND" -> "does not cross the sky until" (after Death the held sun drifts with the seasons, world.md §Time held hours) | world.md:493-496 |
| 4 | docs/GLOSSARY.md:70 | A.1 | New row Sunward (band term used in world.md §Climate bands) | world.md:120-121 |
| 4 | docs/GLOSSARY.md:73 | A.1 | New row Night side (band term; springs from warm ground keep a little water open) | world.md:126-128, :153-156 |
| 2 | docs/GLOSSARY.md:80 | A.12 | New row Tide site (authored shores; every level leaves a way out; no quest needs a tide) | world.md §Time, Tides |

#### Ripple searches run

- `Rivers flow to sea|rivers drain|lantern, the rod, and|wanderers, fighters\)|three days south|Visible from every region|Bower.s farmhand|glass-still|drought brown at the edges|once each knot is learned|usable anywhere once learned` over docs/ (excl. reviews): fixed in my files (above). Left: SQ-MERE-01:41, :75 and SLATE.md:748 "three days south" (quests, cross-unit); MQ13:447 "The water goes glass-still" (a held-scene beat, true).
- `traversal` in docs/README.md: no ownership line to fix (and README is off limits anyway).
- arcana.md `mere|mirrormarsh|noonlands|veil|confluence|bower|gallowwood|stillmarsh|visible from|lake|drought|fog|ice|pool|golden|scorch|western`: only :431 false. §II "stand where the moon can't see" stands (waits on world.md Veil TBD); §XIV "astride the two rivers" and its unit-7 pour text match A.1/F.5; §XVII "pours her waters … on the jetty" matches the Mere sketch; §XVIII "black glass water" matches the world.md TBD; §XII, §XIII, §XV, §XIX: nothing made false. No edit.
- characters.md / art-audio.md / callings.md / combat.md / GDD.md `three days|western|eastern|night-locked|drought|glass-still|lakeland`: fixed as above. characters.md:633 Thatch Corley (culvert, one farm) stands under the scorch ring.
- GDD.md `river|mere|…|travel|ferry|horse|mount|coracle|passage|stamina|wind|sky|moon`: no summary line false (pillar 4 and 7 already carry unit 7's text; :227 "waiting three hundred years to be relieved" matches arcana.md §XXI, which D.1 says is right). No edit.
- GLOSSARY sanity pass: every listed term has a row (Tableau, The Fool's wake, Noon gate, True light, Red hour, The year, Sky query, Aftermath stages, Climate event, Living band, Ice edge, Wake spot, The carving, Minor carvers, The memory of past Fools, plus the new Coracle/Float/Sail/Horses/Slow passage). Rows checked against world.md: only "The day" was false (fixed). Region table: Veil, Mere, Mirrormarsh, Noonlands, Confluence already match; Bower, Gallowwood, Stillmarsh rows state no placement or climate, so nothing in them contradicts the moves; left.
- Mere "night-locked" in the GLOSSARY region table: true while the Sun is bound (the table sketches the bound state, like "perpetual showtime"); left.

#### Declined / not applied (and why)

- Unit 7's Hydrology wording "and a named held surface such as the Mere's pool": declined. Whether the Mere pool's surface is in the Star's tableau is an open TBD (world.md Mere sketch); unit 4 already dropped the Mere from the held-water list. Only the flow method was added.
- Unit 4 art-audio.md:192 Veil "mist that clings to the pillars but never drifts": left. It takes one side of world.md's pall-body TBD (drifts while renewed, or stands unmoved), but nothing ruled makes it false. Adding frost to the palette is optional and was not added (no ruling asks for it).
- `WS_MOON_UNBOUND` "Mirrormarsh fog lifts": kept, nothing added (per brief; steam-after-pall is world.md's TBD).
- Unit 6b list items 1, 2, 10, 11 and GLOSSARY items 1-7: already applied by unit 4 (verified in the current files). Item 10 "region climate bands technical.md's bake asserts" and "which regions get aftermath-stage art": already TBD in world.md (§Climate bands, §Time as reward); nothing to add.

#### TBDs introduced

- world.md:208-211 — travel-time targets are draft, TBD at the globe prototype (the ruling's own TBD).
- world.md:213-217 — which passage routes exist, their stops, fares and roles aboard; where the stables stand (TBD with placement).
- GLOSSARY.md:48 — how the Float is learned (mirrors combat.md:75).

#### Cross-unit needs

- combat.md:140-141 and world.md:204-206 both state the founding rule (every region and main quest on foot with the starting kit). The brief asked for it in world.md; combat.md's copy predates this pass. Suggest combat.md:140-142 keep its one-line statement and link "world.md §Travel on the globe", or drop to a link. Orchestrator's call; one sentence, not a contradiction.
- combat.md:144 now runs past the wrap width ("[`world.md`](world.md)'s (§Travel on the globe). Water, passage, horses, and weather and the body hold in both"). Cosmetic; I was allowed only the link line, so I did not reflow :143-146.
- Quests (not mine): SQ-MERE-01:41 and :75, SLATE.md:748 "a marsh three days south" -> "a marsh beyond the hills" (Mere N/S is TBD, world.md:39; "three days" conflicts with E.2's draft times); the dive at SQ-MERE-01 goes under the ice at the spring (already in ledger-unit4).
- combat.md, callings.md links now name world.md §Travel on the globe; no other doc links the section yet. technical.md's passage-route and stable data rows (:332-334, :751-753) could link it too (optional).

#### Could not implement cleanly

- E.2's arithmetic: 1–1.5 hours at 24 real minutes a day is 2.5–3.75 in-game days; the ruling says "three or four". Kept the ruling's words with "roughly" (world.md:210-211); flag for the prototype.

---

## Fragment: ledger-unit8-A

### Ledger fragment — unit 8, group A (MQ17, MQ18, MQ19, SQ-MERE-*, SQ-MIRRORMARSH-*, SQ-NOONLANDS-*)

Unit 1's timing-contract hunks in MQ17/18/19 were kept as they stood. Line numbers are post-edit.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 8-MQ17 | docs/quests/main/MQ17-the-vigil.md:16-18 | A.1 (unit 4) | Intro: "night-locked lakeland" -> frozen lake on the night side, open only at its spring-fed heart | rulings text; world.md §Regions, the Mere; ledger-unit4 MQ17 |
| 8-MQ17 | MQ17:41, :88 | A.9 (unit 1/4) | Shoreline and Jetty Head sluglines NIGHT -> NIGHT (STATE-DEPENDENT) (a by-day arrival exists after the Sun) | TEMPLATE.md:52; ledger-unit1 cross-unit (day-at-the-Mere arrival) |
| 8-MQ17 | MQ17:45-53 | A.1, A.11 (unit 4) | New staging note: lake is clear black ice with only the spring-fed pool open; after the Sun the ice goes out over days (climate event, timing TBD); scenes read region state, never a flag; after the thaw "ice" reads as open water | world.md §Climate bands ("Mere's ice going out", "when each lands is TBD"); §The world underneath |
| 8-MQ17 | MQ17:55 | A.1 (unit 4) | "edge of black, unmoving water" -> "edge of clear black ice that runs out flat into the dark" | ledger-unit4 MQ17 :44-51 (F, O, S, A) |
| 8-MQ17 | MQ17:57-58 | A.9 | Unit 1's `[If WS_SUN_UNBOUND: …]` night line -> `[If WS_SUN_UNBOUND and NIGHT HERE: …]` | quests/README.md (day and night are the sky's) |
| 8-MQ17 | MQ17:59-62 | A.1 (unit 4) | Star's twin "perfectly still on the water" -> doubled in the black ice and again in the one open pool | ledger-unit4 MQ17 :44-51 |
| 8-MQ17 | MQ17:64-67 | A.9 (unit 1) | New `[If DAY HERE (only after the Sun)]` arrival reading: low sun on the ice, the one star pale over the lake's heart | ledger-unit1 cross-unit ("day-at-the-Mere arrival"); world.md §Time sky query |
| 8-MQ17 | MQ17:74-75 | A.1 (unit 4) | Jetties reach out "over the Mere" -> "over the ice" | ledger-unit4 MQ17 :56-59 |
| 8-MQ17 | MQ17:92-93 | A.1 (unit 4) | Warden stands at the head of the longest jetty "out where the ice gives way to the one open pool" | world.md §Regions, the Mere (tableau at the head of the longest jetty; pool at the heart); F "at the jetty head", S "beside the open pool", O "the Warden's pool at its heart" |
| 8-MQ17 | MQ17:112-113 | A.9 | Unit 1's gate condition `[If WS_SUN_UNBOUND and it is day at the Mere:]` -> `[If DAY HERE (only after the Sun):]` (same meaning, README tag) | quests/README.md |
| 8-MQ17 | MQ17:205-206, :286, :399 | A.1 (unit 4) | Shore flames double "on the flat/black water" -> "in the black ice" (shore is ice; staging note covers the thawed reading) | ledger-unit4 MQ17 :169-170, :344, :382-383 |
| 8-MQ17 | MQ17:321-322 | A.1 (unit 4) | Soldier's coat "against a cold that isn't there" -> "high against the cold off the ice" | ledger-unit4 MQ17 :305 (S, A, O) |
| 8-MQ17 | MQ17:337 | A.1 | "Neither does the water, which holds his reflection" -> "Neither does the ice" (he stands at the shore) | follows :55 |
| 8-MQ17 | MQ17:512-515 | A.2, A.9 (unit 2) | `[If WS_SUN_UNBOUND]` stars: "everywhere at once … every region that has a night" -> at once where it is night this hour (sky query), elsewhere at each place's next dusk | world.md §Time Stars; matrix WS_STAR_UNBOUND row; ledger-unit2 MQ17:505 |
| 8-MQ17 | MQ17:523-528 | A.2 (unit 2) | `[If NOT WS_SUN_UNBOUND]` stars: "the other regions have no night yet" -> the whole night side fills at once; day side waits for its first dusk once the Sun turns | world.md §Time Stars; ledger-unit2 MQ17:505-510 |
| 8-MQ17 | MQ17:530-533 | A.2 | Star-then-Sun motif note: available only on the day side, where the sun set; never on the night side | world.md §The Fool's Reading (motif bark "When the sun finally set…") + §Time Stars |
| 8-MQ17 | MQ17:629 | A.9 | Pilgrim bark "this morning" -> "today" (a bound Mere has no morning light; true in both orders) | world.md §Time held hours |
| 8-MQ17 | MQ17:662 | A.2 (unit 2) | WS table: star visibility rewritten per sky query, both orders | ledger-unit2 MQ17:642; matrix WS_STAR_UNBOUND row |
| 8-MQ17 | MQ17:673-676 | A.1 (unit 4) | Consistency ref §The Mere -> §Regions, the Mere (frozen lake, spring-fed pool, jetties over the ice, tableau, ice goes out after the Sun) | ledger-unit4 MQ17 :653 |
| 8-MQ18 | docs/quests/main/MQ18-the-path-that-lies.md:52, :116, :177 | A.1, A.2 (units 1/2/4) | Sluglines DUSK -> NIGHT (STATE-DEPENDENT) at fog-line, rope-line, border Waystation | ledger-unit4 MQ18 :52/:112/:173; ledger-unit1 cross-unit |
| 8-MQ18 | MQ18:56-59 | A.1 (unit 4) | Fog wall named as steam off the warm springs that stays; "not rolling, not drifting" (one side of the pall-body TBD) -> "the wind goes into it and it is still just there" | world.md §Regions, the Mirrormarsh; §Time Palls (TBD on body drift) |
| 8-MQ18 | MQ18:67-70 | A.1, B.1 | Environmental note: border's hour (deep night while the Sun is bound, sky query after); pall-body drift TBD; the wall never leaves the line | world.md §Time Palls TBD (sol/astra vs opus/fable) |
| 8-MQ18 | MQ18:220-221 | A.7 (unit 1) | Nettle's gate-loop bark "the sun on your shoulders" -> "a bit of sun you can carry" (daylight never counts) | rulings A.7; world.md §Hard and soft gates |
| 8-MQ18 | MQ18:261-268 | A.1, A.11 (unit 4) | New staging note: mirror-ice and thin-ice lies; the Sun's thaw opens it over days (never the Moon's release, timing TBD); after the thaw the lies are the open marsh's; reads region state | world.md §Regions, the Mirrormarsh; §Climate bands |
| 8-MQ18 | MQ18:270-272 | A.1 (unit 4) | Boardwalk over "still black water … a long drop into the marsh" -> over black mirror-ice, boards of painted fog "laid over ice too thin to bear a cat" | ledger-unit4 MQ18 :259-260 (S, A, O) |
| 8-MQ18 | MQ18:274-276 | A.1 | Tutorial prompt: a lie can be a false plank or ice that will not bear the Fool | follows :270 |
| 8-MQ18 | MQ18:290-294 | A.1, G.1 (unit 4) | Real route = frozen reed-shelf / rough grey ice; trusted path = sound-looking ice that gives into cold water, wet and no worse | ledger-unit4 MQ18 :279-281; rulings G.1 (no damage) |
| 8-MQ18 | MQ18:327-328 | A.1 (unit 4) | "black water shows … flat as poured glass" -> "black mirror-ice" | ledger-unit4 MQ18 :314-315 |
| 8-MQ18 | MQ18:377 | A.1 (unit 4) | "a spit of mud that reaches into the black water" -> "a spit of frozen mud that reaches into the black glass" | ledger-unit4 MQ18 :364 |
| 8-MQ18 | MQ18:398 | A.2 (unit 2) | "the Moon, fixed, full" -> "fixed and red" | rulings A.2; ledger-unit2 MQ18:385 |
| 8-MQ18 | MQ18:403-410 | A.1, A.2 | New staging note: black glass held water vs mirror-ice TBD (script written for held water; ice restaging named); post-thaw reading waits on the same TBD; Moon red here in either order (red moon / red hour) | world.md §Regions, the Mirrormarsh TBD; §Time The moon |
| 8-MQ18 | MQ18:571-574 | A.1, A.2 | Fog lifting: "dark honest water" -> honest black ice with `[once the Sun's thaw has opened the marsh: dark honest water]`; the Moon, let go, begins to slide and pale from red | world.md §Regions ("the Moon clears the lie, never the ice"); matrix WS_MOON_UNBOUND (slides out, brightens from red) |
| 8-MQ18 | MQ18:724-729 | A.1 (unit 4) | Consistency ref §The Mirrormarsh "fog wetlands…" -> §Regions, the Mirrormarsh (far point, red moon, mirror-ice, thin-ice lies, steam fog as pall, ice opens with the Sun's thaw) | ledger-unit4 MQ18 :701 |
| 8-MQ19 | docs/quests/main/MQ19-the-first-sunset.md:16-19 | A.1 (unit 4) | Intro: "golden grain country … drought creeping in at the fields' edges" -> golden festival country held at the heart of a ring of scorch; drought that rings it, which nobody will look at | ledger-unit4 MQ19 :16-18 (4/4) |
| 8-MQ19 | MQ19:33-34 | A.2 | Intro: stars waiting "for a night to shine in, and now one exists" -> "for a night here … and now the Noonlands have one" | world.md §Time Stars |
| 8-MQ19 | MQ19:46-51 | A.1, A.2 (unit 4) | Grain Road arrival crosses the scorch ring before the gold; sunflowers face "straight up" (equator, no "slightly south"/"exact") | ledger-unit4 MQ19 :41-60, :47 |
| 8-MQ19 | MQ19:61-64 | A.1 (unit 4) | "browning fringe at the near edge" -> the ring of scorch the Fool just walked through, behind them | ledger-unit4 MQ19 :57-60 |
| 8-MQ19 | MQ19:100-101 | A.1 | Bramble looks at "the west fields, where the gold goes over to scorch" (was "browning fringe of the west fields") | follows :61 |
| 8-MQ19 | MQ19:210 | A.5 | "for the first time all afternoon" -> "all day" (the clock holds at noon through the lists) | world.md §Time (office holds its moment) |
| 8-MQ19 | MQ19:480 | A.2 (unit 2) | "the Spread's first true night since the Stall" -> "the Noonlands' first night since the Stall" | ledger-unit2 MQ19:476 |
| 8-MQ19 | MQ19:484-486 | A.2 | Star variant: the stars "the night side has had since the Star's release", waiting for a night here | world.md §Time Stars |
| 8-MQ19 | MQ19:521 | A.2 | Querent "First cool anyone's felt" -> "anyone here's" (night side is frozen) | world.md §Climate bands |
| 8-MQ19 | MQ19:528 | A.1 | Bramble's spot "browning edge of the west fields" -> "edge of the gold where the west fields go over to scorch" | follows :61 |
| 8-MQ19 | MQ19:580-591 | A.2, A.9, I (units 2/4) | Montage: one shared sundown -> each region at its own hour (dusk from the Noonlands, night side's first dawn, low polar sun); Spire example dropped (sightlines/placement); Mere first-dawn and Hollows polar-sun examples added; others' light TBD with placement | ledger-unit2 MQ19:574-581; world.md §Time Sun and the days, tilt and poles; §Layout |
| 8-MQ19 | MQ19:615-616 | A.2 (unit 2) | "the first night of the rest of the world settles in for good" -> "the Noonlands' first night settles in, and the world turns on under it" | ledger-unit2 MQ19:605-606 |
| 8-MQ19 | MQ19:620-621 | A.2 (unit 2) | Closing: "the wider night now falling over the whole Spread" -> the wider world turning, day on one side and night on the other | ledger-unit2 MQ19:610-611 |
| 8-MQ19 | MQ19:629 | A.2, A.11 (units 2/4) | WS table: night side's first dawn; days each place at its own hour; nocturnal content wherever night comes; drought breaks in the days after (climate event); SQ-NOONLANDS-02 opens / -03 reframes (was "02/03 unlock"; 03 has no requires) | matrix WS_SUN_UNBOUND row; ledger-unit2 :619; ledger-unit4 :619 |
| 8-MQ19 | MQ19:630 | A.2 | WS table star row: visible over the Noonlands at its first dark; night side has had them since MQ17 | world.md §Time Stars |
| 8-MQ19 | MQ19:638-639 | A.1 (unit 4) | Consistency ref "drought at the edges" -> held golden festival heart in a ring of scorch; drought breaks after the Sun | ledger-unit4 MQ19 :628-629 |
| 8-MQ19 | MQ19:657-658 | A.2, A.10 (unit 2) | Callings ref "post-MQ19 becomes seasonal" -> matches callings.md:159 | callings.md:159; ledger-unit2 MQ19:647 |
| 8-MQ19 | MQ19:672-675 | A.2, I | Open question on montage budget: "every region with Noonlands sightline" -> every region with a sky, each at its own hour | follows :580 |
| 8-SQ-MERE-01 | docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:28-29 | A.1 (unit 4) | Hook: lake "lies frozen but for its one spring-fed pool" | ledger-unit4 SQ-MERE-01 :27-29 |
| 8-SQ-MERE-01 | SQ-MERE-01:31-38 | A.1, F.1 (unit 4) | Dive: in at the open pool, under the ice at the spring, a marked dive site; post-thaw note (timing TBD) | rulings A.1 verbatim; combat.md §Traversal marked dive sites |
| 8-SQ-MERE-01 | SQ-MERE-01:39-43 | A.1, F.4 | Discovery: "western flank … spring-fed seep" -> "far flank … seep under the ice"; spring = inlet, seep = outlet | world.md §Hydrology (springs from warm ground; compass waits on prototype) |
| 8-SQ-MERE-01 | SQ-MERE-01:46 | A.1, E.2 (unit 4) | "a marsh three days south" -> "the marsh beyond the hills" | ledger-unit4 SQ-MERE-01 :34-38 |
| 8-SQ-MERE-01 | SQ-MERE-01:56-57 | A.3 (unit 2) | "year's coin-worth becomes a season's" -> "what took a year to leave now leaves in a few days" (no season before Death) | ledger-unit2 SQ-MERE-01:51-52 |
| 8-SQ-MERE-01 | SQ-MERE-01:68-74 | A.1, F.5 (unit 4) | Consistency refs: Hydrology (springs, Stall stops no water); §Regions, the Mere; §Layout night side near the Mirrormarsh, N/S TBD | ledger-unit4 SQ-MERE-01 :66; world.md §Hydrology |
| 8-SQ-MERE-01 | SQ-MERE-01:83-87 | A.1 | Open question: south-west position removed; terminus Mirrormarsh or (if the strained border survives) Stillmarsh | world.md §Layout placement table + strained borders |
| 8-SQ-MERE-03 | docs/quests/side/SQ-MERE-03-the-pilgrim-who-wished-wrong.md:72-73 | A.1 (unit 4, A only) | Open question: dredge the coin "from the open pool, which is open in every ice state" (was "the shallows", frozen) | world.md §Regions, the Mere ("an open pool that never freezes"); astra-r6 via ledger-unit4 |
| 8-SQ-MIRRORMARSH-01 | docs/quests/side/SQ-MIRRORMARSH-01-the-one-truth-in-the-fog.md:19-21 | A.7 (unit 1) | Gate: "or the Sun unbound" -> "or the Sun's Daybreak, carried — never the sky" | ledger-unit1 cross-unit |
| 8-SQ-MIRRORMARSH-01 | SQ-MIRRORMARSH-01:26-27 | A.1 (unit 4) | "Under the mirror-ice the springs' water still runs." added to the insight | ledger-unit4 SQ-MIRRORMARSH-01 :25 (S, A) |
| 8-SQ-MIRRORMARSH-01 | SQ-MIRRORMARSH-01:40-41 | A.7 (unit 1) | "or plain daylight" -> "or Daybreak's carried gold" | ledger-unit1 cross-unit |
| 8-SQ-MIRRORMARSH-01 | SQ-MIRRORMARSH-01:43-44 | A.1, F.5 | "the Stall paused the marsh but could not make its flow run uphill" -> "the ice and the fog can hide its flow but never turn it uphill" (the Stall stops no water) | world.md §Hydrology ("the Stall stops none of them") |
| 8-SQ-MIRRORMARSH-01 | SQ-MIRRORMARSH-01:48-53 | A.1, A.11 (unit 4) | Staging: transect followed under the mirror-ice by sound and spring openings before the thaw, open channels after (timing TBD) | ledger-unit4 SQ-MIRRORMARSH-01 :42-51 (S, A) |
| 8-SQ-MIRRORMARSH-01 | SQ-MIRRORMARSH-01:71-77 | A.7, A.1 | Consistency refs: "Lantern, Wish, or Sun" -> Daybreak, carried, never the sky; springs; §Regions, the Mirrormarsh identity | ledger-unit1 cross-unit; world.md §Regions |
| 8-SQ-MIRRORMARSH-03 | docs/quests/side/SQ-MIRRORMARSH-03-the-fog-wardens-rope.md:40-41 | A.3 | "re-frays it by hand each season" -> "year on year" (no seasons before Death; quest has no requires) | world.md §Time ("before Death there are no seasons anywhere") |
| 8-SQ-MIRRORMARSH-03 | SQ-MIRRORMARSH-03:63 | A.1 | Consistency ref "§The Mirrormarsh (the fog wetlands" -> "§Regions, the Mirrormarsh (the fog over mirror-ice" | world.md §Regions |
| 8-SQ-NOONLANDS-01 | docs/quests/side/SQ-NOONLANDS-01-the-canal-that-ran-dry.md:16-18 | A.1 (unit 4) | Intro: "drought creeping in at their western edge … it is wrong" -> the scorch ring is the noon's (true for the ring), wrong for one farm at the gold's edge | world.md §Regions, the Noonlands + card defence; ledger-unit4 SQ-NOONLANDS-01 |
| 8-SQ-NOONLANDS-01 | SQ-NOONLANDS-01:27-29 | A.1 (unit 4) | Thatch's fields lie where the held gold gives out to the scorch ring (was "while the rest of the Noonlands still stands gold") | ledger-unit4 SQ-NOONLANDS-01 :28 (A, S) |
| 8-SQ-NOONLANDS-01 | SQ-NOONLANDS-01:48-53 | A.11, A.3 | `[If WS_SUN_UNBOUND]`: drought "already lifting … Sun's unbinding resolves" -> breaks in the days after (climate event, TBD); "seasons ahead" -> "years ahead" | world.md §Climate bands; matrix WS_SUN_UNBOUND row |
| 8-SQ-NOONLANDS-01 | SQ-NOONLANDS-01:66-71 | A.1, A.11 | Consistency refs: §Regions, the Noonlands (golden heart, scorch ring); §Climate bands; matrix row wording | world.md |
| 8-SQ-NOONLANDS-01 | SQ-NOONLANDS-01:81-84 | A.11 | Open question: "internal flag WS_SUN_UNBOUND reads" -> NPC-level farm resolution the drought's breaking (climate event) no-ops | world.md §The world underneath (derived state, never a flag) |
| 8-SQ-NOONLANDS-02 | docs/quests/side/SQ-NOONLANDS-02-the-reveller-afraid-of-the-dark.md:29-34 | A.5 (unit 1) | New later-evening version: if the Fool missed the first evening (sunset in clock time), the quest opens at a later dusk; beats 2-7 unchanged | ledger-unit1 cross-unit (sol-r6 Q6, astra-r6 Q6) |
| 8-SQ-NOONLANDS-02 | SQ-NOONLANDS-02:45-46 | A.5 | Beat 4 notes the later-evening reading | follows :29 |
| 8-SQ-NOONLANDS-02 | SQ-NOONLANDS-02:78-80 | A.2, A.10 (unit 2) | Callings ref matches callings.md:159 | ledger-unit2 SQ-NOONLANDS-02:71 |
| 8-SQ-NOONLANDS-03 | docs/quests/side/SQ-NOONLANDS-03-the-harvest-hands-wager.md:44-45 | A.3 (unit 2) | "real days and seasons returned" -> "real days returned (and, once Death is unbound, real seasons)" | ledger-unit2 SQ-NOONLANDS-03:44 |
| 8-SQ-MERE-02 | — | — | checked, no edit (no ice, sky or season claim) | — |
| 8-SQ-MIRRORMARSH-02 | — | — | checked, no edit (post-Moon; "fog lifts" consistent; ground not described) | ledger-unit4 ("no A.1 change") |

#### Ripple searches run

- `stamina|no mounts|first mount|visible from|everywhere|world-wide|full moon|moon.{0,20}full|silver moon|seasons?|dawn|morning|sundown|first night|night-locked|lakeland|wetlands|western|south-west|three days|held breath|unmoving|still water|windless|no wind|the sun unbound|plain daylight` over all 12 assigned files (post-edit). Remaining hits left on purpose:
  - MQ19:76, :88, :540 Bramble's "this season — well. This *year*" and "thirty-one seasons": her own pre-Stall count and self-correction, in character; left.
  - MQ19 "west fields" / "West culvert" / SQ-NOONLANDS-01 "western fields": kept as a local field name (a real direction on the globe, where the sunset goes; MQ19's culvert bark seeds SQ-NOONLANDS-01). Only the drought's *geography* changed: it's a ring, not a western edge. Unit 4 proposed "his field(s)"; not adopted because the link to MQ19 would break, and world.md retires the wheel's compass of meanings, not compass directions.
  - MQ17:25, :171, :396-398 "no dawn": unit 1's, true in both orders.
  - MQ17 "held breath", MQ18 "held breath"/"the fog holds its breath", SQ-MERE-01 "under the held breath": figures of speech; left (ledger-unit3-5 classed these the same way).
  - MQ17:187, :361 "still water" at the jetty's end: the pool; whether its surface is held is world.md's TBD; left.
  - MQ17:396-397 "the way ice on a pond eases … when the thaw comes" and MQ18 "cracks … like ice going off a pond": similes about the office, not the lake's ice; left. (If the art pass reads them as literal, the staging notes say the thaw is the Sun's.)
  - MQ18:165 "fish out three days later", MQ18:312/:579 "world-wide" (illusion bonus): not sky/sightline claims; left.
  - MQ17/MQ19 "world-wide" wish-wells / matrix rows: consistent.
- `wind|breeze|blow|drift|still|motionless` in the 12 files: MQ18 "not rolling, not drifting" fog (fixed, pall-body TBD); MQ18 "The fog does not blow away" (consistent: the lie thins); MQ19 bunting/flags are the Noonlands tableau (held), left; SQ-NOONLANDS-03 "blaming … the wind" now legal; nothing else.
- `stamina`, `mount`, `horse`: none in these files except Aurel's pony and the Knight-Blank's horse (consistent with horses/Knights canon).
- `[If WS_SUN_UNBOUND` in the 12 files: MQ17 :57 converted to `and NIGHT HERE`, :112 gate converted to `[If DAY HERE (only after the Sun)]`, :397 (unit 1, vigil's end: "has had its dawns since the Sun" — says days exist, not the hour) left; :512 star variant (flag decides whether the world turns; hour read by the sky query inside it) left; MQ18 :227/:233 (unit 1: flag + "day/night over the marsh") left; SQ-NOONLANDS-01/-03 flag variants (days exist) left.
- Querent wink count: no Querent line added in any file (MQ17 one at arrival, MQ18 one at the Anti-Fool, MQ19 one at the sunset: unchanged). No Fool lines added or changed.
- Flags: only `WS_SUN_UNBOUND`, `WS_STAR_UNBOUND`, `WS_MOON_UNBOUND` (existing) referenced in new text; no frontmatter changed; no status changed.

#### TBDs introduced

- MQ17:45-53 — when the Mere's ice goes out after the Sun (climate event; world.md §Climate bands TBD).
- MQ18:67-70 — whether the fog wall's body drifts in the wind or stands unmoved (defers to world.md §Time Palls TBD).
- MQ18:261-268 — when the mirror-ice opens after the Sun (climate event; world.md TBD).
- MQ18:403-410 — whether the black glass is held water or mirror-ice, and how it reads after the thaw (defers to world.md §Regions, the Mirrormarsh TBD).
- MQ19:587-589 — whether each montage example's light is a dusk, dawn or polar sun, for regions §Layout has not placed (Prestige, Confluence band).
- SQ-MERE-01:36 — when the thaw takes the Mere's ice out; SQ-MERE-01:73-74 — Mere north or south of the Mirrormarsh (existing world.md TBD, restated as a pointer).
- SQ-MIRRORMARSH-01:50-51 — when the thaw opens the marsh.
- SQ-NOONLANDS-01:49-50 — when the drought breaks after the Sun.

#### Cross-unit needs

- docs/design/characters.md:602 (Isolde Fenn; its :601 already says "a dive under the ice at the spring") — "outlet that has carried one coin's worth of wish a year to a marsh three days south" -> "… a year to the marsh beyond the hills" (matches SQ-MERE-01:46; "south" waits on the Mere N/S TBD, "three days" conflicts with E.2 draft travel times). Same need as ledger-unit4.
- docs/design/characters.md:634-636 (Thatch Corley) — consistent as written ("his drought … is really a collapsed culvert … if not the region's deeper trouble"): it is his farm's drought, and the deeper trouble is the scorch ring. No change needed; optional: "a farmer at the gold's edge whose drought…".
- docs/design/art-audio.md:207-209 colour-script rows (Noonlands "drought brown at the edges", Mere "glass-still water", Mirrormarsh palette) — already listed in ledger-unit4; the quests now read scorch ring / black ice + open pool / mirror-ice.
- GLOSSARY.md:113 Mere row "A night-locked frozen lake … open only at its spring-fed heart" — consistent with these edits; no change needed.

#### Could not implement cleanly

- MQ17's wish-wells "at the mouths of little inlets … dry and quiet": unit 4 notes F/O make them holes kept open in the ice, S/A silent. The current text (stone rings on the shore, dry) is not made false, so it was left; whether wells are holes in the ice stays undecided (no world.md TBD carries it — the owner may want one).
- MQ19:54-56 "the Fool is the only thing here that arrived from somewhere the sun moves": no sun moves anywhere before MQ19 (true before today's edit too). Not a ripple of this canon edit; left, flagged for the MQ19 owner.
- The thaw readings are written as staging notes, not tagged variants: quests/README.md has no tag for a climate event ("a quest that reacts to one writes a variant instead", no syntax given). If the orchestrator wants a tag (e.g. `[If THAWED HERE: …]`), README.md is the owner.

---

## Fragment: ledger-unit8-B

### Ledger fragment — unit 8, group B (quest ripples)

Files: docs/quests/main/MQ02, MQ13, MQ14, MQ15, MQ20; docs/quests/side/SQ-VEIL-01..03, SQ-STILLMARSH-01..03,
SQ-CONFLUENCE-01..03, SQ-UNDERVAULT-01..03, SQ-HOLLOWS-01..03. Line numbers are post-edit. No status, frontmatter,
`requires`/`fires`, Fool line, Querent wink or bound-Arcanum naming changed or added.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 8-MQ02 | main/MQ02:16 | A.1 (unit 4) | "the Longroad's western spur" -> "a spur of the Longroad" (compass retired) | world.md §Layout :63-65; ledger-unit4 MQ02 |
| 8-MQ02 | main/MQ02:40-47 | A.1, A.2 (units 2, 4) | Causeway: ice fog off the frozen country, rimed edges; the mist's silver is "the Veil's moonlight… its own"; true moon low beyond the pillars, dim and coppery-red, still (was: bright, cold, "above them") | world.md §The Veil :252-259, §Time Palls :525, moon :536-537; 4/4 cold dressing (ledger-unit4) |
| 8-MQ02 | main/MQ02:53-64 | A.2, A.9 (unit 2) | `[If WS_SUN_UNBOUND]` -> `[… and not WS_MOON_UNBOUND]`: sky moves even here, pall brightens toward noon, moon nailed but red only for its daily hour; NEW `[If WS_MOON_UNBOUND]` (moon wanders, silver unchanged); stars -> `[If WS_STAR_UNBOUND and NIGHT HERE]`, dropped "caught like everything else… not permitted to wheel" | world.md §Time: moon :531-545, Palls :509-510, Stars :560-564, sky query :572-583 |
| 8-MQ02 | main/MQ02:209 | A.2 (unit 2) | Bell-Walk "above, the frozen moon" -> "above, the mist's frozen silver" (true moon is low, not overhead) | world.md §The Veil :254-255 |
| 8-MQ02 | main/MQ02:321 | B.1 (unit 3 need 9) | owl "unmoving as everything else" -> "held as still as the sleeping Sisters" | astra-r7:58 (via ledger-unit3-5 need 9); world.md §What the Stall holds :662-663 |
| 8-MQ02 | main/MQ02:362-367 | A.1, A.2 (units 2, 4) | Moon-dial: "frozen where it is, never will" (false after `WS_MOON_UNBOUND`) -> "in three hundred years"; **TBD** staging note: dial lit by office silver vs true moon, and whether the stone stays dark after the Moon moves | world.md §The Veil :258-259 TBD; seat split in ledger-unit4 MQ02 (S lamp / A recess / O kept moonlight / F pall-light) |
| 8-MQ02 | main/MQ02:746 | A.2 | Exit: "a sky that is, at last, only *waiting* to move rather than forbidden to" (false once the Sun turns) -> "a sky the Veil has not shown anyone in three hundred years" | world.md §Time Palls :506-510 |
| 8-MQ02 | main/MQ02:789-797 | — | Consistency refs: §The Veil (ice edge, ice-fog pall lit silver, red moon low, moon-disc/moon-dial TBD); new §Time ref for the moon states and the sky query | — |
| 8-MQ13 | main/MQ13:49-52 | B.1, A.1 (unit 3 need 6, unit 4) | **TBD** staging note: unrippled water held marsh-wide or only at vigil surfaces; if only there, open water ripples in the wind, candles never move | world.md §The Stillmarsh :302-303 TBD; opus vs sol/astra (ledger-unit3-5 need 6) |
| 8-MQ13 | main/MQ13:54-64 | A.9 (unit 2) | `[If WS_SUN_UNBOUND]` night -> split `[… and DAY HERE]` (sun above the candle-dusk, brightens a little toward noon) / `[… and NIGHT HERE]` (original night text); stars -> `[If WS_STAR_UNBOUND and NIGHT HERE]`, "motionless" dropped | world.md §Time sky query :572-583, Palls :509-510; README :49-53 |
| 8-MQ13 | main/MQ13:163-164 | A.9 (unit 2) | Waiting Folk bark "First night I've felt the cold of" -> `[If WS_SUN_UNBOUND and NIGHT HERE]` | README :49-53 |
| 8-MQ13 | main/MQ13:608-613 | A.2, A.3 | Tutorial/world note: the year returns from its equinox, north spring / south autumn ("so autumn here"), seasons turn every seven days, a 28-day year; candle-dusk pall lifts | rulings A.2, A.3; world.md §Time :484-493, Palls :522 |
| 8-MQ13 | main/MQ13:767 | A.2, A.3 | World-state table aligned to world.md's `WS_DEATH_UNBOUND` row (:381): "The year returns… northern spring and southern autumn"; Stillmarsh south -> first autumn; candle-dusk pall lifts | world.md :381, :522 |
| 8-MQ13 | main/MQ13:821-827 | — | Consistency refs: §The Stillmarsh (south, autumn first, tableau, held-water TBD), §Time (year, pall, sky query) | — |
| 8-MQ14 | main/MQ14:45-46 | A.1 (unit 4, 4/4) | Delta: the two rivers named — one warm off the sunward country, one cold from the ice | world.md §The Confluence :304-305, §Hydrology :148-149 |
| 8-MQ14 | main/MQ14:611-621 | A.9 | Overlook slugline DUSK -> DAYS LATER; "lowering light… last of the sun" (false while the Sun is bound) -> "catching the light"; `[If DAY HERE]` / `[If NIGHT HERE]` (wharf-lamps) variants | world.md §Time held hours :455-462, sky query :572-583 |
| 8-MQ14 | main/MQ14:650 | F.5 | World-state table: "The eternal pour stops; the two rivers reach the sea" -> "The eternal pour finishes, and the two rivers, which have run all along, reach the sea" | rulings F.5; world.md §Hydrology :157-160 |
| 8-MQ14 | main/MQ14:659-666 | F.5, A.1 | Consistency refs: Confluence two rivers into the held pour; Hydrology (rivers run from day one, only the pour held, delta flooded until MQ14); §Time sky query; §Layout band **TBD** note (DAY sluglines assume day-side light) | world.md :35 placement row |
| 8-MQ15 | main/MQ15:37-50 | A.1 (unit 4), A.1 "springs/warm" | Slugline "DUSK (LAST SKY)" -> "LAST SKY"; **TBD** staging note: which descent (Mirrormarsh/Gallowwood/Dim) decides the last sky; "western hills" -> "hills"; warm air comes up the stair, "a warm room's breath under the cold country overhead" (source not named) | world.md §Layout :83-84, :92-93; §The Undervault :313-315; placement row :39 (warmth source TBD); ledger-unit4 MQ15 |
| 8-MQ15 | main/MQ15:57-58 | A.9 (unit 2) | `[If WS_SUN_UNBOUND: … a real dusk]` -> "a moving one now, keeping its own hour" (motion only, no hour) | README :49-53 |
| 8-MQ15 | main/MQ15:510, :539 | A.9 | Sluglines "GASLIGHT INTO FIRST LIGHT" -> "GASLIGHT INTO OPEN SKY" (the stairhead may be at night) | world.md §Time sky query |
| 8-MQ15 | main/MQ15:521-529 | A.9 (unit 2) | Stairhead: `[If WS_SUN_UNBOUND: a real dawn]` -> `[… and DAY HERE]` daylight / `[… and NIGHT HERE]` real night; not-Sun variant "colourless not-quite-day" -> "the held sky… its hour where the Stall left it" | world.md §Time held hours :455-466, sky query |
| 8-MQ15 | main/MQ15:599 | A.1 (unit 4) | "The western way out" -> "The way out" | world.md §Layout :63-65 |
| 8-MQ15 | main/MQ15:655-661 | A.1 | Consistency refs: §The Undervault under the night side and warm (warmth source TBD, not named); §Layout three descents, which one **TBD** (was "the western regions"); §Time sky query | world.md :39, :313-315 |
| 8-MQ20 | main/MQ20:75-90 | A.2, A.3, A.9 (units 2, 4) | Approach: `[If WS_SUN_UNBOUND]` "a real dusk… first… proper darkness" -> sun circling low, light going blue where it dips; `[Else]` "the light here never changes" (false: MQ20 requires Death) -> held day whose light the season turns (higher toward summer, twilight toward winter); NEW snow variant (the Hollows' winter); **TBD** polar-light note (never fully dark, never high day) | world.md §Time tilt and poles :470-483, held hours :466-469; §Climate bands :132-136; ledger-unit4 MQ20 (4/4 snow) |
| 8-MQ20 | main/MQ20:107-110 | B.1 (unit 3 need 7) | **TBD** staging note: the "wind… without disturbing a single blade" beat stands only if the trimmed grass is Judgement's tableau | world.md §The Hollows :351-352 TBD; opus-r7:51/fable-r7:49 held vs sol-r7:65/astra-r7:64 free |
| 8-MQ20 | main/MQ20:285 | A.3 | Fennimore "toward the changeless light" -> "toward the low light" | world.md §Time :466-469 |
| 8-MQ20 | main/MQ20:377-378 | A.3 | Trumpet "catches the grey" -> "catches the light" (the light is not fixed grey after Death) | world.md §Time :466-469 |
| 8-MQ20 | main/MQ20:634-641 | A.2, A.3, A.9 | Bloom: `[If WS_SUN_UNBOUND]` "first true dusk… first real night" -> `[If NIGHT HERE]` night-flowers in the half-dark; `[Else]` "held, changeless light… the one thing that ever changed" -> `[If not WS_SUN_UNBOUND]` the season has turned the light, the bloom is the hillside's first change; NEW snow variant (flowers through snow) | world.md as above; ledger-unit4 MQ20 (S frost-born, A/O/F through snow) |
| 8-MQ20 | main/MQ20:763-769 | — | Consistency refs: §Time (year always turning here; tilt/poles; polar light TBD; sky query), §Climate bands (snow), §The Hollows tableau TBD | — |
| 8-SQ-STILLMARSH-03 | side/SQ-STILLMARSH-03:67-71 | B.1, F.5 | Consistency ref "§Hydrology / stasis logic" (Hydrology no longer holds the "Stall may pause" sentence) -> §The Stillmarsh tableau (the candles that never gutter) + §What the Stall holds | world.md :301-302, :656-663 |
| 8-SQ-CONFLUENCE-01 | side/SQ-CONFLUENCE-01:68-72 | F.5, A.1 | Consistency ref quoted the removed "the Stall may *pause* water…" -> one river from the ice, one sunward; rivers run from day one, only the pour held; "a held shape must still be a shape water could have had" | world.md §Hydrology :146-160 |

Checked, no edit: SQ-VEIL-01, SQ-VEIL-02, SQ-VEIL-03, SQ-STILLMARSH-01, SQ-STILLMARSH-02, SQ-CONFLUENCE-02,
SQ-CONFLUENCE-03, SQ-UNDERVAULT-01, SQ-UNDERVAULT-02, SQ-UNDERVAULT-03, SQ-HOLLOWS-01, SQ-HOLLOWS-02, SQ-HOLLOWS-03.

#### Ripple searches run

- Over all assigned files: `stamina|no mount|first mount|visible from|from everywhere|every region|western|eastern|northern|southern|windless|still air|motionless|unmoving|no wind|dawn|sunset|sundown|evening|first night|rivers? (have not|stand|never moved)|true light|daybreak`.
  Fixed: MQ02 western spur, MQ15 western hills/way/regions, MQ15 dawn, MQ13 first night. Left: MQ02:172 dust "motionless" in the scriptorium shaft (indoors; shelter rule, world.md :674-676); MQ13:41 "unmoving water" (covered by the new held-water TBD note); MQ02:709, MQ13:16/:27, MQ14:354, MQ20:575 "every region" (barks, rumour and the goodbye wave, not sightlines); MQ15:315/:357 "evening" (figure of speech); MQ14:440 "dawning" (figure).
- `[If WS_SUN_UNBOUND` / `[If WS_STAR_UNBOUND` / `[Else` in my files: every hour-from-flag use rewritten to `DAY HERE`/`NIGHT HERE`; remaining `[If WS_SUN_UNBOUND …]` (MQ02:53, MQ15:57, MQ20:75, MQ20:636) say only that the sky moves, which the README allows.
- `moon|moonlight|frozen moon` in MQ02: fixed :40-47, :53-61, :209, :362-367. Left as the Veil's own (office) moonlight, now established at :44-45: :172, :217-222, :312 ("the frozen moon is nearest": climbing does bring one nearer; not a position claim), :356-361, :380, :515, :593 ("the frozen moonlight wavers" as the office cracks: apt for office light).
- `river|pour|sea|drain|still|flood` in MQ14: no "rivers do not move" line exists; :492-503 ("toward the sea", "held that water on the very lip of the sea") already match F.5; :121-123 Waystation trickle flows (true); left.
- `season|autumn|year|leaves` in MQ13: :632-634, :641-642, :743 southern autumn consistent; left.
- `DUSK|DAY|DAYS LATER` sluglines: MQ13 "TIMELESS DUSK" (the candle-dusk pall, world.md :522) and :704 "The Far Shore — DUSK" left (after the pall lifts the Stillmarsh's light is its held hour or the query's; a low-sun dusk is not contradicted while its band is TBD); MQ14 "DAY" sluglines flagged via the band TBD in its refs; MQ14:611 fixed; MQ15 fixed.
- `snow|winter|changeless|grey` in MQ20: fixed :285, :377-378, :634-641; snow variants added at :84 and :640.
- `warm|cold` in MQ15/SQ-UNDERVAULT: SQ-UNDERVAULT-02:39 ("the surface is too large and too cold, and the chain is warm") consistent; left.
- `stasis|pause|Hydrology` in SQs: SQ-STILLMARSH-03 and SQ-CONFLUENCE-01 refs fixed; SQ-CONFLUENCE-01:22-23 / :41-43 ("plumbing, paused", "the Stall pausing a confluence mid-arrival") match F.5, left; SQ-CONFLUENCE-02:66 "correct plumbing finally finishing" matches, left.

#### TBDs introduced

- main/MQ02:364-367 — whether the moon-dial's light is the office's silver or the true moon's, and whether the shadowed stone stays dark after `WS_MOON_UNBOUND` (world.md :258-259).
- main/MQ02:793-794 — pointer to the same world.md TBD (moon-disc vs lit mist).
- main/MQ13:49-52 — Stillmarsh held water marsh-wide vs vigil surfaces (world.md :302-303).
- main/MQ14:664-666 — the Confluence's band; the DAY sluglines change if it is placed at the ice's margin (world.md :35).
- main/MQ15:41-43, :659 — which descent the Gate Stair is (decides its last sky).
- main/MQ15:656 — whether the Undervault's warmth is the springs' warm ground (pointer to world.md :39; not named in the scene).
- main/MQ20:88-90, :766 — polar light in each sky state (world.md :483).
- main/MQ20:107-110, :768 — whether the Hollows' trimmed grass is Judgement's tableau (world.md :351-352).

#### Cross-unit needs

1. **docs/quests/README.md (Frontmatter rules, after :53):** the README defines tags only for day/night (`[If DAY HERE]` / `[If NIGHT HERE]`). MQ20:84 and :640 react to modelled state with a plain-words variant, `[If snow lies on the terraces …]`, as world.md :636-637 allows ("a quest that reacts to one writes a variant"). Proposed README line: "A scene that reacts to a season, weather or climate event here writes it in plain words against the sky query or the model, e.g. `[If snow lies here: …]`; never a flag." (Or name a tag form; not ruled, so not invented here.)
2. **docs/design/world.md:382 (`WS_TEMPERANCE_UNBOUND` row):** still reads "Rivers flow to sea;". Already listed by unit 7 and unit 6b (need 6): -> "The pour finishes: the rivers, which have run all along, reach the sea;". MQ14:650 now says this; the matrix row should match.
3. **docs/design/world.md §The Veil (:258-259) / §Time:** MQ02 now stages the Veil's light as the office's silver with the red moon low beyond, per the sketch. If the director rules the office light shows as a moon-disc of its own, MQ02:44-45 ("no lamp anywhere to account for it") and :209 need a pass. No change needed now.

#### Could not implement cleanly

- **MQ02 Task Two (moon-dial) under `WS_MOON_UNBOUND`:** if the dial is lit by the true moon, a moving moon would light the shadowed stone at some hour and the task would break; if it is the office's light, it stands. That waits on world.md's TBD, so the scene carries a staging note and no new mechanic.
- **MQ13 Stillmarsh band:** the Far Shore "DUSK" slugline (:717) and the "TIMELESS DUSK" sluglines were left. After the candle-dusk lifts, what the light looks like there depends on the Stillmarsh's band (living band vs its cold edge, world.md :34, TBD). I added no variant there.
- **MQ20 seasons in a held sky:** the `[Else]` reading says the season lifts the light "toward the Hollows' summer" and sinks it "toward twilight in its winter". That follows world.md :466-481 (a held hour's sun climbs and sinks with the year; a pole's winter is twilight). How it looks is TBD at the globe prototype (noted at :88). Whether snow comes with Death alone, or only after the Sun as well, is ambiguous in world.md :132-136, so the snow variants key off modelled state ("if snow lies"), not off either flag.
- **No new tag invented** for season variants (see cross-unit need 1).

---

## Fragment: ledger-unit8-C

### Ledger fragment: unit 8, group C (quest ripples)

Files: MQ00 (skydive only), MQ03, MQ09, MQ10, MQ12, MQ16, MQ21 (visibility lines only); SQ-AXIS-*, SQ-SPIRE-*, SQ-BOWER-*, SQ-GALLOWWOOD-*, SQ-DIM-*, SQ-WHEELHOUSE-*.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 8-MQ00 | docs/quests/main/MQ00-the-leap.md:348-356 | I (Spire/Axis "visible from everywhere"; unit 4, 6-mq00 need 6) | Skydive vista (wheel of regions round the Axis at the centre; "off to the north/east") cut to a fall through the bright cloud deck, plus a TBD staging note: Cliff = south pole, every way north, Axis below the horizon; what the flight shows waits on the globe prototype; it ends over the Prestige crossroads | world.md §Layout :69-82, :225-231; fable-r3:5, opus-r3:5, sol-r6:45, astra-r6:54 |
| 8-MQ00 | MQ00-the-leap.md:358-361 | I | Querent "The Spread, entire — the Axis at its heart" -> "the Spire somewhere out there … the Axis waiting past the curve of the world" (no view claim) | world.md §Layout :78-82 |
| 8-MQ00 | MQ00-the-leap.md:414-415 | I | Consistency ref: world.md §Layout (south pole, every way north, Axis below horizon, only landing the Prestige crossroads) | world.md :69-72, :97-98 |
| 8-MQ21 | docs/quests/main/MQ21-the-shuffle.md:16-19 (paragraph rewrapped :16-30) | I (unit 4) | "figure … visible … from every region" -> the Axis column in the northern sky wherever the Fool walked north of the equator, climbing as they neared, dancer at its foot too far to see | world.md §Layout :78-82; fable-r3:5, opus-r3:5 |
| 8-MQ21 | MQ21-the-shuffle.md:522-527 | I (ripple of the MQ00 hunk) | Dropped "exactly as it did on the leap from the Cliff" (that vista is now TBD/retired); paragraph rewrapped | MQ00 hunk above |
| 8-MQ21 | MQ21-the-shuffle.md:529-531 | I | TBD staging note: no single globe vantage shows every region; how the outward view holds the whole world settles at the globe prototype | world.md §Layout |
| 8-MQ16 | docs/quests/main/MQ16-already-falling.md:16 | I | "the broken tooth the Fool first saw from the Cliff" -> "a broken tooth on the skyline" (the skydive vista is TBD) | MQ00 hunk above |
| 8-MQ16 | MQ16-already-falling.md:33-34 | I (unit 4) | Intro: "skyline changes for every region in the game" -> "wherever the Spire could be seen" | world.md:384 (WS_TOWER_UNBOUND row) |
| 8-MQ16 | MQ16-already-falling.md:53-54 | A.9 (unit 2) | `[If WS_SUN_UNBOUND: night has been let back … real stars]` -> `[If NIGHT HERE: … black silhouette against the night …]`; stars dropped (see note below) | world.md §Time sky query :572-583, Stars :560-563, palls table :526 |
| 8-MQ16 | MQ16-already-falling.md:419-420 | I | "gone from every horizon; the change reaches as far as anyone can see, and further" -> "gone from every horizon that ever held it" | world.md:384 |
| 8-MQ16 | MQ16-already-falling.md:422-427 | B.1 (unit 3 need 10, conditional) | TBD staging note: wind/rain/free cloud crossed the storm lid all along; whether the lid's body moved is world.md's pall TBD; the "ordinary sky — grey, moving", Balen's "The sky moves", "FIRST REAL WEATHER" slugline and the "We've got weather now" bark are staged to that ruling. Lines themselves left | world.md §Time palls :510-517; §What the Stall holds; sol-r7:65 |
| 8-MQ16 | MQ16-already-falling.md:510-511 | I | Bracket "Skyline change visible from every region" -> "The skyline changes wherever the Spire could be seen (sightlines TBD at the globe prototype)" | world.md:384 |
| 8-MQ16 | MQ16-already-falling.md:515 | A.9 | "in a patch of plain grey daylight" -> "under plain open sky" (the hour here is the sky query's) | world.md :572-583 |
| 8-MQ16 | MQ16-already-falling.md:525-526 | I | "the horizon — everywhere, in every direction … — is one broken tooth lighter" -> "every horizon that ever held the Spire is …" | world.md:384 |
| 8-MQ16 | MQ16-already-falling.md:534 | I | World-state table: "visible from every region in the game" -> "wherever the Spire could be seen (on a globe, not everywhere; sightlines TBD …)" | world.md:384 |
| 8-MQ16 | MQ16-already-falling.md:540-549 | I | Consistency refs: dropped the arcana quote "visible from every region"; §Layout now "a globe: no sightline reaches every region"; matrix ref adds the skyline wording; adds §Time (storm-overcast pall + its TBD; sky query) | world.md:384, :526 |
| 8-MQ03 | docs/quests/main/MQ03-the-endless-harvest.md:377-380 | A.9 (unit 2) | `[If WS_SUN_UNBOUND: it is a night …starlight]` -> `[If NIGHT HERE: … open night …]` with `[If WS_STAR_UNBOUND: starlight, silvered]` / `[Else: a starless dark, greyed]` | world.md :560-563, :572-583; README :49-53 |
| 8-MQ03 | MQ03-the-endless-harvest.md:444 | A.9 (each place its own hour) | "honeyed light is thinning toward an ordinary, mortal evening" -> "honeyed haze is thinning toward ordinary, mortal light" | world.md held hours :470-488, palls :505-509 |
| 8-MQ03 | MQ03-the-endless-harvest.md:446-449 | A.9 / A.1 TBD (unit 4) | Staging note: light under the lifted pall is the sky query's hour (held hour while Sun bound); whether that held hour is itself late afternoon or the "endless afternoon" is the pall's alone is TBD with the Bower's latitude | world.md §Layout :31 (Bower latitude TBD); ledger-unit4 MQ03 item |
| 8-MQ03 | MQ03-the-endless-harvest.md:468 | A.9 | Slugline "The Roadside Stall — EVENING" -> "ORDINARY LIGHT (state-dependent)" | as above |
| 8-MQ03 | MQ03-the-endless-harvest.md:541-542 | — | Consistency ref adds the sky query | — |
| 8-MQ09 | docs/quests/main/MQ09-the-light-on-the-mountain.md:47-48 | A.9 (unit 2) | "a real evening tries to gather at the ridgelines" -> "the real day tries to turn at the ridgelines" | ledger-unit2 :113 |
| 8-MQ09 | MQ09-the-light-on-the-mountain.md:71 | B.1 (unit 3 need 4) | "in the windless cold" -> "in the sheltered cold" (shelter reading; "of its hollow" not added, the shack's hollow is not canon) | sol-r7:57, astra-r7:60 (fable-r7:64 differs: held smoke) |
| 8-MQ09 | MQ09-the-light-on-the-mountain.md:431-436 | A.9 | `[If WS_SUN_UNBOUND: … they take their places among a real night …]` drops the night-from-flag claim; new separate `[If DAY HERE: the lid thins into plain daylight; stars wait for the first real night; the lost come down by day]` | world.md :572-583 |
| 8-MQ09 | MQ09-the-light-on-the-mountain.md:437-439 | A.9 / placement TBD | TBD staging note: main staging assumes it is not day at the Dim when the lid lifts; while the Sun is bound that is the Dim's held hour, waiting on its placement | world.md §Layout :41-42 (unlisted bands TBD) |
| 8-MQ09 | MQ09-the-light-on-the-mountain.md:519-520 | A.9 | "Outside, the new stars hold steady" -> "Outside, the open sky (stars, by night) holds steady" | world.md :572-583 |
| 8-MQ09 | MQ09-the-light-on-the-mountain.md:552-555 | — | Consistency ref adds §Time (the Dim's pall; sky query for the day variant) | — |
| 8-MQ10 | docs/quests/main/MQ10-round-and-round.md:481-484 | A.9 (unit 2) | `[If WS_SUN_UNBOUND: … gaslamps dim as real evening comes on …]` -> gaslamps dim to let the real hour in; `[If DAY HERE: plain daylight …]` / `[If NIGHT HERE: real night …, a morning worth waiting up for]` | ledger-unit2 :112 |
| 8-MQ10 | MQ10-round-and-round.md:504 | A.9 | narration "from this evening on" -> "from today on" | world.md :572-583 |
| 8-MQ10 | MQ10-round-and-round.md:509 | A.9 | Slugline "The Cursed Streets — EVENING" -> "GASLIT, AFTERMATH" (matches the quest's other sluglines; the hour is the sky query's) | as above |
| 8-MQ10 | MQ10-round-and-round.md:518 | A.9 | "at least for one evening" -> "at least for now" | as above |
| 8-MQ10 | MQ10-round-and-round.md:596-597 | — | Consistency ref: world.md §Time sky query (held hour / DAY HERE / NIGHT HERE) | — |
| 8-MQ12 | docs/quests/main/MQ12-a-change-of-perspective.md:498-502 | A.9 / placement TBD (unit 4 "S" seat) | Staging note at "The Ordinary Forest — EVENING (RIGHTED)": stalled evening is the pall and lifts; light under it is the sky query's hour; whether the held hour is itself evening gold is TBD with the Gallowwood's band; slugline and "gold-lit" assume it. Slugline text kept | world.md :35 (Gallowwood band TBD), palls :530 |
| 8-MQ12 | MQ12-a-change-of-perspective.md:585-586 | — | Consistency ref adds §Time (pall; sky query) | — |
| 8-SQ-AXIS-01 | docs/quests/side/SQ-AXIS-01-the-telescope-makers.md:71-73 | I (unit 4) | Ref "lone dancing figure visible from everywhere" -> column of silver light in the northern sky, below the horizon south of the equator; dancer at its foot too far to see | world.md :78-82 |
| 8-SQ-DIM-01 | docs/quests/side/SQ-DIM-01-the-stream-that-starts-in-the-dark.md:40-43 | A.9 | `[If WS_HERMIT_UNBOUND]` "Stars have returned over the Dim" -> lid of dusk gone, slope legible by the hour's own light, `[If NIGHT HERE]` faintly under the Dim's returned stars | world.md :560-563, :572-583 |
| 8-SQ-DIM-01 | SQ-DIM-01-…:71-72 | — | Consistency ref adds §Time sky query | — |
| 8-SQ-DIM-02 | docs/quests/side/SQ-DIM-02-the-one-who-stayed.md:34-37 | A.9 | "With stars back to steer by" -> "With the lid of dusk lifted (and, by night, stars back to steer by)" | as above |
| 8-SQ-DIM-02 | SQ-DIM-02-…:68-70 | — | Consistency ref matches | — |
| 8-SQ-SPIRE-01 | docs/quests/side/SQ-SPIRE-01-the-debris-reader.md:77-80 | C.2 (wake) | Open-question TBD: beat 2's inch of hung masonry moving and beat 4's "the nudge came from the Fool's passing" now meet world.md §The Fool's wake (hung masonry never moves); whether the inch stays (as what) or the beat is restaged is undecided. Beats not rewritten | world.md §The Fool's wake :720-724 |

Checked, no edit: SQ-AXIS-02, SQ-AXIS-03, SQ-SPIRE-02, SQ-SPIRE-03, SQ-BOWER-01, SQ-BOWER-02, SQ-BOWER-03, SQ-GALLOWWOOD-01, SQ-GALLOWWOOD-02, SQ-GALLOWWOOD-03, SQ-DIM-03, SQ-WHEELHOUSE-01, SQ-WHEELHOUSE-02, SQ-WHEELHOUSE-03. MQ12: no A.1 change (the Gallowwood is a living wood; nothing says ice field), confirmed by reading; one A.9 staging note only. MQ03: no A.1 change (the Bower is never scorched; "sun-browned" is a person), confirmed.

Note on MQ16:53: unit 2 proposed a second variant, `[If WS_STAR_UNBOUND: … against real stars]`. Not added: the Spire's pall is storm overcast (world.md:526), so stars behind the tower would need gaps in the lid, which canon does not give. The night variant needs no stars.

#### Ripple searches run

All over the assigned files:
- `visible from|from everywhere|every region|every horizon|from anywhere|seen from|whole spread|first saw`: fixed MQ16:16/:33/:420/:510/:525/:534/:545, MQ21:16, MQ00 skydive, SQ-AXIS-01:71. Left: MQ21:107 "dance rhythm … from every horizon" (sound; art-audio:318 "audible from everywhere" kept by opus-r3:5 and fable-r3:5); MQ21:542 / :550 "every region you woke … every horizon of it" (inside the outward view, now under its TBD staging note); "every region so far", "the whole Spread" as figures (MQ12:16/:49, MQ21:95/:175/:372, MQ03:503, MQ10:64, SQ-BOWER-02:29, MQ00:256) are not sightlines.
- `If WS_SUN_UNBOUND` (reading an hour): fixed MQ09:47, MQ09:431, MQ10:481, MQ16:53, MQ03:377. Left MQ10:52 ("honest day or night now": days exist, no hour claimed; unit 2 listed it consistent).
- `evening|night|tonight|morning|daylight|dusk` in sluglines and narration after unbindings: fixed MQ03:444/:468, MQ10:504/:509/:518, MQ16:515, MQ09:519; MQ12 Ordinary Forest got a staging note. Left: character speech ("tonight", "of an evening", "good morning": Querent MQ12:486, Deuce/crowd MQ10:537/:546, Della MQ10:523, SQ-WHEELHOUSE-01 "worst evenings", SQ-DIM-03 "one companionable evening", Widow Fenner) is social, not the sky. MQ12 "EVENING (STALLED)" sluglines are the pall (world.md:530): left. MQ03 "ENDLESS AFTERNOON" sluglines: the pall, TBD per unit 4: left; the after-pall note covers it.
- `star|starlight` + flag: fixed MQ03:377, MQ16:53, MQ09:431, SQ-DIM-01:40, SQ-DIM-02:34. Left: MQ09:425-429 main star set piece (now with DAY HERE variant and placement TBD note); MQ09:187 (`[If WS_STAR_UNBOUND without WS_HERMIT_UNBOUND]`, consistent: the Dim's lid stays blank); MQ12:219, SQ-DIM-02:16 (summaries of the WS_HERMIT_UNBOUND matrix row).
- `windless|still air|no wind|airless|wind`: fixed MQ09:71. Left: MQ09:302 "a hollow out of the wind" (shelter); MQ10:293 "cold, still air" under the Wheel (shelter, unit 3 left it); MQ21:557 "airless" (seats split, director has not ruled; not changed per brief); MQ03:231 pollen "hangs in visible gold drifts" (under a closed canopy; living-drift TBD per unit 3, left); MQ03:282 Empress "not that there's a draught, I'd never allow one" (her boast, in a sunken bower); MQ00 wind lines are unit 6's (untouched); MQ09:43 "a held breath of a sky, cloudless and starless both" (the lid; pall-body TBD, left).
- `stamina|no mount|first mount|horse`: no hits.
- `true light|true-light`: MQ09:414/:533/:541 (Lantern counts as true light): consistent with A.7, left.
- `season` in the SQs: SQ-BOWER-01:42 "so he lasts the season" (idiom before Death may be unbound; same class as SQ-MERE-01's low-priority item); left.

#### TBDs introduced

- MQ00-the-leap.md:351-355 — what the falling Fool sees on the leap (route, height, whether the Spire or the Noonlands come into view) waits on the globe prototype.
- MQ21-the-shuffle.md:529-531 — how the True Shuffle's outward view shows "the whole living world" when no globe vantage sees every region.
- MQ16-already-falling.md:422-427 — staging of the post-fall sky lines depends on world.md's pall-body TBD (no new TBD in canon; a staging pointer to the existing one).
- MQ03-the-endless-harvest.md:446-449 — whether the Bower's held hour is a late afternoon or the "endless afternoon" is the pall's alone (Bower latitude TBD).
- MQ09-the-light-on-the-mountain.md:437-439 — whether the Dim's held hour, under its lid, is dark enough for the star reveal (Dim band TBD).
- MQ12-a-change-of-perspective.md:498-502 — whether the Gallowwood's held hour is evening gold (living band vs twilight edge TBD).
- SQ-SPIRE-01-the-debris-reader.md:77-80 — Wisp's moving block vs the wake rule that hung masonry never moves.

#### Cross-unit needs

- docs/design/arcana.md:431 (§XVI. The Tower) — "Visible from every region in the game: the skyline loses its broken tooth." -> "The skyline loses its broken tooth wherever the Spire could be seen (on a globe that is not everywhere; sightlines TBD at the globe prototype, `world.md` §World-state matrix)." Section I; world.md:384 already says so.
- GLOSSARY: no new terms.

#### Could not implement cleanly

- MQ00 skydive: the brief forbids inventing a vista, so the scene now has only the cloud-deck passage and a TBD note. The cutscene is thinner until the globe prototype rules what the flight shows. The Querent's line keeps the Spire, the Noonlands and the Axis as things in the world, not things in view.
- MQ16:420/:429/:480 and :413's "FIRST REAL WEATHER" slugline are left as written under a staging TBD. Even if the lid stood unmoved, "We've got *weather* now" over-claims under B.1 (weather blew under the lid all along). The fix waits on the pall-body ruling, as the brief says.
- SQ-GALLOWWOOD-03:51 "feather-fall descents" before the Hanged Man is unbound (feather-fall is his Trump, Overturn). This error predates today's canon and is not part of this edit, so it was left. Flagged for a later pass.

---

## Fragment: ledger-unit8-D

### Ledger fragment — unit 8, group D (quest ripples)

Files edited: MQ01, MQ04, MQ05, MQ06, MQ07, MQ08, MQ11, SQ-CHANTRY-02, SQ-COINS-01, SLATE.md.
Line numbers are post-edit. No status, frontmatter, `requires`/`fires`, scene order, Fool line,
Querent line or NPC was added or changed. Hunks at MQ04:218, MQ05:487, SLATE:567/:877/:921 in
the working-tree diff are earlier passes' edits, not mine.

| unit | file:line (post-edit) | ruling | what changed (one line) | source for detail |
|---|---|---|---|---|
| 8-MQ01 | MQ01:37 | A.9 | Slugline "DUSK" -> "DUSK (STATE-DEPENDENT)" (MQ01 requires nothing, so it can be played after the Sun) | world.md §Time, the sky query; quests/README.md:49-53 |
| 8-MQ01 | MQ01:41-42 | A.9 | Added `[If DAY HERE: …]` for the bruise-coloured sky; held dusk kept (Prestige band TBD) | world.md §Time; brief (do not change the held hour) |
| 8-MQ01 | MQ01:481-483 | A.9 | Consistency ref: the gate's dusk stages the Prestige's held hour (band TBD, §Layout); scene reads the sky query | world.md §Layout, §Time |
| 8-MQ04 | MQ04:295 | standing no-stamina rule (unit 7) | "a stamina meter drains and refills at rest-ledges" -> "rest-ledges break the climb into stages" | combat.md §3D form; ledger-unit7:100 |
| 8-MQ04 | MQ04:694-695 | standing rule | Consistency ref added: `combat.md` §Traversal (Monument Stair = colossus climb in miniature; no stamina for any verb) | combat.md §2D form, §3D form |
| 8-MQ05 | MQ05:48-51 | A.9; brief (Chantry has no pall) | `[If WS_SUN_UNBOUND]` "not here — the Chantry keeps its one hour … refusing the sunset" (false) -> the light turns here too; the bells still ring the one hour | world.md §Time palls table (no Chantry row), held hours |
| 8-MQ05 | MQ05:69-70 | A.9 | Linnet's `[If WS_SUN_UNBOUND]` "out past the walls" -> the sky moves even over the Chantry; the bells ring as if it doesn't | same |
| 8-MQ05 | MQ05:446-451 | A.9 (unit 2 need) | `[If WS_SUN_UNBOUND]` "held afternoon finally tips … first evening in three hundred years" -> the bells may now follow the sky the town has had since the Sun; "The light does move, now" (false while the Sun is bound) -> "Whatever the light is doing, the bells no longer hold the hour" | ledger-unit2:114; world.md §Time |
| 8-MQ05 | MQ05:550-552 | A.9 | Congregant `[If WS_SUN_UNBOUND]` "the sun sets, elsewhere … Here it's always this same kind afternoon" -> it sets here too; she won't look, the bells say it's the sacred hour | world.md §Time |
| 8-MQ05 | MQ05:605 | A.9 | World-state table: "the Chantry's fixed hour ends and time moves here again" -> the bells' fixed hour ends; the light was always the sky's (no pall) | world.md §Time; matrix row `WS_HIEROPHANT_UNBOUND` (bells only) |
| 8-MQ05 | MQ05:617-620 | A.9 | Consistency ref: §Time — no pall; held afternoon is the sky's held hour; Hierophant frees the bells, never the light | world.md §Time |
| 8-MQ05 | MQ05:667-669 | A.9 | Open question (slug convention) gains a dated 2026-11-23 note: the held hour is the bells'; the light is the sky's | world.md §Time |
| 8-MQ06 | MQ06:144-146 | E.3, E.4 (unit 7) | New staging bracket after the first crossing: Pell's ferry is ordinary passage, paid in Coins or worked as the Divide's Ferry hand; never the only way over | combat.md §Passage; callings.md §Working your passage (:106 names the Ferry hand) |
| 8-MQ06 | MQ06:582 | A.9 | Fenn's plank "seats itself in the night" (no night on a held-day Divide before the Sun) -> "while both towns sleep" | world.md §Time held hours |
| 8-MQ06 | MQ06:720-721 | E.3, E.4 | Consistency ref added: combat.md §Passage, §Water; callings.md §Working your passage | — |
| 8-MQ07 | MQ07:21-22 | E.5, E.6 (unit 7) | Intro "(no mounts exist yet — the Chariot itself is the game's first mount)" -> "(no horse born could keep pace with it — the Chariot itself is the game's first summonable mount)"; intro paragraph rewrapped (no other wording change) | ledger-unit7:101; combat.md §Horses, §Passage |
| 8-MQ07 | MQ07:44-45 | I (visible-from family) | "a single silver point turns, turns, turns: the Axis" -> "a column of silver light stands high in the sky: the Axis" | world.md §Layout, the Axis (column, height = latitude; the Longroad rings the pole) |
| 8-MQ07 | MQ07:118 | E.6 (unit 7) | Pike: "there's no mount in the world yet" -> "no horse born could catch it — so you'd have to catch its tail and leap" | ledger-unit7:102 |
| 8-MQ07 | MQ07:421-422 | E.5 (unit 7) | "the first mount in the game" -> "the game's first summonable mount" | ledger-unit7:103 (brief wording: first SUMMONABLE) |
| 8-MQ07 | MQ07:622-625 | E.3-E.6, I | Consistency refs: world.md §Layout, the Axis; combat.md §Passage, §Horses (horses built after the 3D prototype; none faster than the Chariot; the turning point stands) | combat.md §Horses, §Passage |
| 8-MQ08 | MQ08:25-26 | standing no-stamina rule / I (unit 7) | "stamina wrestling and gentleness prompts" -> "holding against its surges and gentleness prompts" (lines 27-31 rewrapped) | arcana.md §VIII :237-239; ledger-unit7:104 |
| 8-MQ08 | MQ08:340-346 | same | "[Stamina wrestling: … (a stamina contest) …" -> "[Holding: … No stamina: the holding tracks only the lion's calm. …" (paragraph rewrapped) | arcana.md §VIII ("no stamina: what the fight tracks is the lion's calm") |
| 8-MQ08 | MQ08:549-552 | same | Consistency ref "(stamina wrestling, …)" -> "(holding against its surges, …; no stamina)" | arcana.md §VIII |
| 8-MQ08 | MQ08:591-592 | same | Open question "stamina/break-away" -> "surge-holding/break-away" | ledger-unit7:104 |
| 8-MQ11 | MQ11:555 | B.1 palls; A.9 | Closing approach slugline "GREY" -> "STATE-DEPENDENT" | world.md §Time, Palls (Assize: perpetual grey, lifted by `WS_JUSTICE_UNBOUND`, the unbinding's first visible change) |
| 8-MQ11 | MQ11:559-562 | same | "The light is the same flat grey … the sun does not come to the Assize until a much later card is turned" (false: the pall lifts with Justice; light read off the Sun) -> the grey has gone with its Arcanum; the fog stays; `[If DAY HERE]` first shadow / `[If NIGHT HERE]` honest dark | world.md §Time, Palls; sky query |
| 8-MQ11 | MQ11:600-603 | same | Consistency ref: §Time, Palls (Assize grey lifts with `WS_JUSTICE_UNBOUND`; approach reads the sky query) | — |
| 8-SQ-CHANTRY-02 | SQ-CHANTRY-02:45-47 | A.9 | Rennick keeps the old rhythm "at dusk" (no dusk under the Chantry's held afternoon before the Sun) -> "at each day's end" | world.md §Time held hours |
| 8-SQ-COINS-01 | SQ-COINS-01:31-33 | A.1 (Noonlands identity) | "nothing in the Noonlands has been allowed to age naturally" (false for the scorch ring) -> "nothing in the Noonlands' golden heart" | world.md §Regions, The Noonlands |
| 8-SQ-COINS-01 | SQ-COINS-01:62-63 | A.1 | Consistency ref "golden-fields harvest-market setting" -> the golden heart's harvest market, inside the scorch ring | same |
| 8-SLATE | SLATE:28-31 | A.1 | Dated status note: region one-liners follow world.md §Regions; premise texts left as pitched; world.md and promoted outlines win | rulings A.1; SLATE's own SSOT rule (:19-26) |
| 8-SLATE | SLATE:743-744 | A.1 | Mere one-liner "Night-locked lakeland" -> frozen lake on the night side, open only at its spring-fed pool | world.md §Regions, The Mere |
| 8-SLATE | SLATE:788-790 | A.1, A.2 | Mirrormarsh one-liner "Illusion-fog wetlands" -> mirror-ice under the red moon in steam fog; paths, lights, faces and thin ice lie | world.md §Regions, The Mirrormarsh |
| 8-SLATE | SLATE:833-834 | A.1 | Noonlands one-liner "Golden fields …; drought creeping in" -> held golden festival heart in a ring of scorch | world.md §Regions, The Noonlands |

#### Checked, no edit

- MQ01 otherwise: :42-43 wind (B.3, stands); Menagerie "wind and wire" legal; interior NIGHT sluglines are the show's night; EXT High Wire / Backstage "NIGHT" left as the show's lantern-lit night (Prestige band TBD; brief: do not change the held hour). "Eastern road(s)" (:457, :466) mirror world.md's own `WS_MAGICIAN_UNBOUND` row (see cross-unit).
- MQ04 otherwise: :53-56 and :561-562 `[If WS_SUN_UNBOUND]` say days exist, not which hour (legal, README:47; unit 2 reached the same reading). Sluglines GONG-HOUR / DUSK-GONG (a gong's name) / DAY left: the Bastion's band is TBD.
- MQ06 otherwise: :48, :54-56 wind stands; Pell's `[If CONFESSED]` "ferry you across for free, the once" and the Querent's "paid Pell to go round it" already imply a fare — consistent with §Passage. The canyon river running is consistent with the Hydrology rule.
- MQ07 otherwise: :219/:250 "into the wind" is the train's own; :333-337 banners fold when the train's own wind stops — legal (unit 3's optional need 8, to have fallen banners answer ambient wind, is an addition, not a fix: not applied). DUSK sluglines at the inn and fort (:448, :504) left: the ring around the pole spans day, twilight and night, held hour TBD. Querent wink "crossed the entire Spread on those two feet" left (figurative; passage is optional).
- MQ08 otherwise: :56-57 "the one thing … not moving at all" is truer under B.1; :270, :301 wind stand. :106 "won't last a winter", :508 "ask me in a season" left as figures of speech. :527 "afternoon light" (DAYS LATER pass beat) left: Maw band TBD, not read off a flag.
- MQ11 otherwise: :37-44 pre-unbinding PERPETUAL GREY is the pall (holds after the Sun too, brightening a little at noon — consistent). Other post-verdict GREY sluglines (:439 Emptying Courts, :476 Prison Yard, :513 INT) left as the region's stone and fog; only the closing exterior states the light.
- SQ-PRESTIGE-01/02/03, SQ-BASTION-01/02/03, SQ-CHANTRY-01/03, SQ-DIVIDE-01/02/03, SQ-LONGROAD-01/02/03, SQ-MAW-01/02/03, SQ-ASSIZE-01/02/03, SQ-CUPS-01, SQ-SWORDS-01, SQ-WANDS-01, SQ-SPREAD-01/02: checked, no edit.

#### Ripple searches run

- Brief trigger terms over all 27 assigned SQs + SLATE: `stamina|mount|horse|ferry|ferries|boat|raft|swim|river|wind|still air|windless|WS_SUN_UNBOUND|night|dawn|dusk|noon|moon|star|visible from|Axis|season|winter|snow` (excluding start/stare/mountain false hits); then `sun|sunset|sunrise|evening|afternoon|daylight|ice|frozen|frost|year|three days|eastern|western|northern|southern`. Found/changed: SQ-CHANTRY-02:45 (dusk), SQ-COINS-01:31/:62 (Noonlands identity), SLATE region one-liners. Left: SQ-MAW-03 "every night / at dusk" and SQ-LONGROAD-03 "every night" (clock's night; Maw band TBD; the Longroad ring spans the light); SQ-SWORDS-01:47 "starts at dawn, tomorrow" (clock dawn, the joke); SQ-DIVIDE-02/-03 ferries (world-owned boats; Sculley's "for free" implies a fare); SQ-SPREAD-01:61 "rewards Chariot mount" (true); SQ-SPREAD-01:66 "a specific moonlit angle" at the Veil (illustrative; waits on world.md's Veil TBD — whether the office's light shows as a moon); SQ-MAW-01 spring (cross-unit below); SLATE premise bodies (Mere "one long held breath", "marsh three days south"; Mirrormarsh "water … always downhill") left as the premise record under the new status note — their promoted outlines are other units' files.
- All seven MQs read in full; same terms plus `light|grey|fog|sky|shadow|evening|morning|sunset` in MQ11.
- `stamina` over my files after edits: none left.

#### TBDs introduced

None new. MQ01:481-483 links the existing world.md TBD (the Prestige's band).

#### SQ-WANDS-01 and the Minor carvers

SQ-WANDS-01 is a natural candidate, not wired: master woodcarver Sorrel Ashgrove (Wands, the Gallowwood) already "taught every technique" her apprentice used, and the quest is about craft passed hand to hand. Note it carves a canopy-totem, not a whittled piece, so wiring it would be a deliberate choice for characters.md's "Minor carvers" TBD.

#### Cross-unit needs

1. **world.md:153-156 §Hydrology rule vs SQ-MAW-01.** "Springs come from warm ground … fissures under the night side" reads as true of every spring, but SQ-MAW-01's find is a cold limestone spring on the Maw's high ground (which world.md:148 names as a river source; Pip smells "the cold, mineral scent"). Proposed: scope the sentence, "**The night side's springs come from warm ground**", or rule that the Maw spring is warm. Rulings A.1 ("Springs come from warm ground (fissures under the night side)") does not settle it; orchestrator call.
2. **world.md:365 `WS_MAGICIAN_UNBOUND` "eastern roads reopen"** (and MQ01:457, :466; MQ11:582 "the eastern road out of the Assize"): the compass is retired (world.md §Layout). Low priority; the world.md row is the owner, so the quests were left to match it.
3. **SQ-MAW-01:20 "punishing limestone climbing", :43 "the last handhold"**: under the standing material climb rule (3D: natural rock is slope plus mantle; broken rock is scrambled) and the 2D form (no climbing verb), this reads as a free climb. Not today's ripple; flag for the SQ-MAW owner.

#### Could not implement cleanly

- MQ06's first crossing stays a free story ride (the script shows no fare); my bracket makes every later crossing paid or worked. If the director wants the first ride charged too, that is a one-line change in that bracket.
- MQ11: whether the Assize's fog is the pall's own body or ordinary weather is not settled (world.md §Time palls TBD). The edit keeps the fog and lifts only the grey of the light.

---

## Council round 8 — findings table

Replies saved verbatim: `council-{sol,astra,opus,fable}-r8.md`. Scores: Sol 7, Astra 7,
Opus 8, Fable 8 — all CHANGES. Judged by the orchestrator; fixes are F1–F17 (fragment
"ledger-fix-r8" below).

| Finding | Seats | Verdict | Fix |
|---|---|---|---|
| Drought quests "resolvable" only after a climate event (A.10/A.11) | Sol S1 (blocker), Fable S4, Astra S2 | holds (consensus) | F1 |
| True-light gate: arcana §IX Present row vs "Trump carried"; MQ18 flags vs Trump; Nettle's "a lantern"; sky thinning the fog | Fable S1 (blocker), S18; Astra S1; Opus S7, S8 | holds | F2 |
| Memory file TBD reopens "once per run ID" / latest run wins | Sol S3, Astra S3 | holds | F3 |
| "airless" in the Premise stands unmarked | Opus S2, Fable S2 | holds as a visible TBD (director has not ruled; word not changed) | F4 |
| Wisp Callow's nudged block vs the wake rule | Opus S1, Fable S10 | holds | F5 |
| "First weather" lines in MQ13/MQ16 vs real wind | Sol S5, Astra S5 | holds | F6 |
| art-audio wake line lets office effects move | Sol S4 | holds | F7 |
| art-audio §Music and signature visuals pre-date the tableau contract / pick TBDs | Fable S5, S9; Astra S6 | holds | F8 |
| Lantern row reads night off the Sun flag; Rod row holds fish region-wide | Opus S3; Fable S6 | holds | F9 |
| MQ00 stale open question; code debt unrecorded; "decades gone" | Opus S4; Fable S7, S17 | holds | F10 |
| GLOSSARY rows missing | Opus S5, Fable S16 | holds in part (life beats, pristine state, old roads, release stamps; not mirror-ice/golden heart) | F11 |
| The Dancer's "three hundred years" vs D.1 | Fable S3 | holds: Axis sketch fixed; MQ21 dialogue left, TBD for the director | F12 |
| MQ12 aftermath light ignores the sky query | Sol S6 | holds | F13 |
| characters.md:18 promises full customisation before its TBD | Sol S8 | holds | F14 |
| Old roads in the wind vs presentation-only memory (sailing) | Astra S4 | holds as TBD (D.12 vs D.13) | F15 |
| Sun-only tide asserted; breezes "hold one way" from one seat | Astra S7; Opus S10 | holds → TBD | F16 |
| Nits: MQ19 cut-scene clock pause; MQ02 owl and belfry moon; compass words; MQ21 drought edges; "or one rest"; hydrology dated note; "never a gate"; no-HUD-compass line | Opus S6, S9, S11; Fable S8, S11–S15 | applied | F17 |
| Poles "never fully dark" should be TBD | Sol S2 | declined: follows from the ruled ~8° tilt; the polar look is already TBD | — |
| SQ-MAW-01 limestone handhold climb vs the material rule | Sol S7 | declined here: predates this edit and is outside its change set; reported to the director | — |
| technical.md "Owed" note needs a tracking issue | Opus S12 | declined here (no issues opened in this pass); reported | — |
| MQ15 "the cold country overhead" | Opus S11 (part) | declined: true (the Undervault lies under the night side) | — |

#### Round-8 fixes: F-number → PR unit (orchestrator's map; overrides the unit column in the fragment below)

| F | unit(s) |
|---|---|
| F1 | 2 (world.md row) + 8-MQ19, 8-SQ-NOONLANDS-01 |
| F2 | 1 (arcana §IX, manifest) + 8-MQ09, 8-MQ18 |
| F3 | 6 |
| F4 | 3 (narrative.md TBD) + 8-MQ21 |
| F5 | 5 (characters.md) + 8-SLATE |
| F6 | 8-MQ13, 8-MQ16 (ruling B.1, unit 3) |
| F7 | 5 |
| F8 | 3 |
| F9 | 2 (Lantern row), 3 (Rod row) |
| F10 | 6 (MQ00) |
| F11 | 2 (life beats, release stamps, Almanack clause), 6 (pristine state, old roads) |
| F12 | 6 (world.md Axis sketch) + 8-MQ21 |
| F13 | 8-MQ12 (ruling A.9, unit 2) |
| F14 | 6 |
| F15 | 6 |
| F16 | 2 (tides), 3 (breezes) |
| F17 | 8-MQ19, 8-MQ02, 8-MQ01, 8-MQ21, 8-MQ11 (orchestrator: "The road out of the Assize"); 4 (Divide sketch, Magician row compass words, hydrology dated note); 1 (world.md "a rest or two", arcana rule 9); art-audio no-HUD-compass line: standing ruling, ship with unit 3's art-audio hunks |

#### Fragment: ledger-fix-r8

##### Ledger fragment — fix-r8 (F1–F17)

| F | unit | file:line (post-edit) | ruling | what changed |
|---|---|---|---|---|
| F1 | 1 | docs/design/world.md:417 | A.10/A.11 | `WS_SUN_UNBOUND` row: drought breaks over following days (climate event) and changes how drought SQs read, never whether finishable; each resolvable per own `requires` |
| F1 | 1 | docs/quests/main/MQ19-the-first-sunset.md:630 | A.10/A.11 | World-state row: same wording; SQ-NOONLANDS-01 resolvable before the Sun too |
| F1 | 1 | docs/quests/side/SQ-NOONLANDS-01-the-canal-that-ran-dry.md:69-72 | A.10/A.11 | Consistency ref: Sun only begins cooling; `requires: []`, resolvable before the Sun |
| F1 | 1 | docs/quests/side/SQ-NOONLANDS-01-the-canal-that-ran-dry.md:83-85 | A.10/A.11 | Auto-resolve open question replaced by a dated resolved note (no climate event resolves a quest) |
| F2 | 2 | docs/design/arcana.md:266-270 | A.7 | Lantern Present row loses "counts as true light"; new line after table: carried, slotted or not, counts as true light, no Fortune (link world.md §Hard and soft gates) |
| F2 | 2 | docs/quests/main/MQ09-the-light-on-the-mountain.md:414-415 | A.7 | Trump receipt: Present raises the lantern; the Trump carried counts as true light |
| F2 | 2 | docs/design/3d-models-inwork/fool-animation-manifest.md:149 | A.7 | LanternRaise quote drops the true-light clause; notes gate needs only the Trump carried |
| F2 | 2 | docs/quests/main/MQ18-the-path-that-lies.md:220 | A.7 | Nettle bark: "a lantern" → "the hermit's lantern" |
| F2 | 2 | docs/quests/main/MQ18-the-path-that-lies.md:229-232 | A.7 | Note: flags stand in for the Trump carried; admission checks possession; Daybreak can differ between noon release and sundown handover (MQ19 TBD) |
| F2 | 2 | docs/quests/main/MQ18-the-path-that-lies.md:234-240 | A.7/A.9 | Daybreak variants retagged `and DAY HERE` / `and NIGHT HERE`; day variant's fog thins before the carried light, not the sky |
| F3 | 8 | docs/design/technical.md:164-167 | D.13/D.2/D.3 | TBD closed: run ID writes once; most recent finished run always replaces what passes on, whatever its ending |
| F3 | 8 | docs/design/technical.md:186-190 | D.13 | Quest-state-machine test surface: reload re-Shuffle writes nothing; later Early replaces earlier True |
| F4 | 8 | docs/design/narrative.md:22-24 | (no ruling) | Visible TBD under §Premise: "airless" vs real wind, director call |
| F4 | 8 | docs/quests/main/MQ21-the-shuffle.md:1040-1043 | (no ruling) | Open question pointer for "Golden, and airless, and pretending" |
| F5 | 3 | docs/design/characters.md:593-596 | C.2 | Wisp Callow: bracketed TBD, inch vs world.md §The Fool's wake (as SQ-SPIRE-01) |
| F5 | 3 | docs/quests/side/SLATE.md:707-710 | C.2 | The Debris Reader: same bracketed TBD |
| F6 | 4 | docs/quests/main/MQ13-an-ending.md:639 | B.1 | "funerals, and weather" → "funerals, and seasons" |
| F6 | 4 | docs/quests/main/MQ16-already-falling.md:412 | B.1 | Slugline "FIRST REAL WEATHER" → "FIRST OPEN SKY" |
| F6 | 4 | docs/quests/main/MQ16-already-falling.md:421-427 | B.1 | Staging note: what's new = lid gone, first open sky, thunderstorms; only pall-body motion stays TBD |
| F6 | 4 | docs/quests/main/MQ16-already-falling.md:486 | B.1 | Bark "Weather! We've got weather now — proper clouds, moving about" → "Sky! We've got sky now — proper sky, no lid on it" |
| F6 | 4 | docs/quests/main/MQ16-already-falling.md:498 | B.1 | "off the new weather" → "thunder and all" |
| F6 | 4 | docs/quests/main/MQ16-already-falling.md:525 | B.1 | "lies open under real weather" → "runs on under open sky" |
| F7 | 3 | docs/design/art-audio.md:220-223 | C.2 | Wake: held dressing takes the wake and settles back; office's own effects never move (link) |
| F8 | 4 | docs/design/art-audio.md:318-321 | B.1/B.2 | Music beds: bound = tableau loop over a varying wind-and-weather bed, not a static region bed |
| F8 | 4 | docs/design/art-audio.md:197 | B.1 | Longroad signature: procession marching and never arriving, banners held (a loop) |
| F8 | 4 | docs/design/art-audio.md:192 | B.2 | Veil signature: drops "never drifts"; pointer to pall-body drift TBD |
| F8 | 4 | docs/design/art-audio.md:203 | B.2 | Stillmarsh signature: "unrippled vigil water", pointer to held-water extent TBD |
| F9 | 1 | docs/design/combat.md:72 | A.9 | Lantern row: "every night once WS_SUN_UNBOUND" → wherever it is night here (sky query) |
| F9 | 4 | docs/design/combat.md:73 | B.2 | Rod row: keeps "does not bite; fish arrive with unbinding"; drops "running or held…"; adds TBD pointer to living-drift TBD |
| F10 | 8 | docs/quests/main/MQ00-the-leap.md:96 | D.1 | "Some look decades gone" → "Some look merely old" |
| F10 | 8 | docs/quests/main/MQ00-the-leap.md:442-443 | D.13 | `[Memory: …]` tag open question → resolved one-liner |
| F10 | 8 | docs/quests/main/MQ00-the-leap.md:444-447 | D.13 | New "Owed (code)": shipped graphs raise keepsake from the Seek dig; disagree until updated |
| F11 | 8 | docs/GLOSSARY.md:14 | D.13 | New row: Pristine state |
| F11 | 8 | docs/GLOSSARY.md:15 | D.12 | New row: Old roads |
| F11 | 1 | docs/GLOSSARY.md:63 | A.11 | Almanack row: + witnessed vs heard-of clause |
| F11 | 1 | docs/GLOSSARY.md:81 | A.11 | New row: Life beats |
| F11 | 1 | docs/GLOSSARY.md:82 | A.11 | New row: Release stamps (`RELEASE_STAMPS`) |
| F12 | 8 | docs/design/world.md:382-384 | D.1 | Axis: dancing since the last Shuffle, 300 years past the hour they should have been relieved (link narrative §The Twist) |
| F12 | 8 | docs/quests/main/MQ21-the-shuffle.md:1044-1049 | D.1 | Open question: Dancer's "three hundred years" — Stall only, or lines change — TBD (director call); dialogue untouched |
| F13 | 1 | docs/quests/main/MQ12-a-change-of-perspective.md:494, 502-510 | A.9 | Slugline + STATE-DEPENDENT; gold-lit → `[If DAY HERE]`/`[If NIGHT HERE]`, held-hour gold TBD kept for bound case |
| F14 | 8 | docs/design/characters.md:18-20 | D.2 | Appearance sentence now says scope is open (TBD below); existing TBD kept |
| F15 | 8 | docs/design/world.md:727-731 | D.12/D.13 | Old roads: memory is presentation only, so a road may not change travel; how (out of sailing wind, or tiny cap) TBD |
| F15 | 8 | docs/design/technical.md:195-197 | D.12/D.13 | Old-roads test bullet: + a sail's speed unchanged by any road |
| F16 | 1 | docs/design/world.md:596-598 | A.x (tides) | Sun-only tide itself TBD (any tide while Moon bound) |
| F16 | 4 | docs/design/world.md:703-706 | B.1 | Sea/land breezes: kept, marked as following from standing weather, exact behaviour TBD |
| F17 | 1 | docs/quests/main/MQ19-the-first-sunset.md:402-405 | A.x (clock) | "cut scenes pause it" → TBD whether clock runs during cut scenes (technical.md lists menus, dialogue, Spread) |
| F17 | 1 | docs/quests/main/MQ19-the-first-sunset.md:473-474 | A.x (clock) | Second mention → points to the TBD above |
| F17 | 4 | docs/quests/main/MQ02-between-the-pillars.md:319 | B.x | "the frozen moon is nearest" → "its silver is brightest" (the mist's) |
| F17 | 4 | docs/quests/main/MQ02-between-the-pillars.md:320 | B.x | "as still as the sleeping Sisters" → "perfectly still" |
| F17 | 6 | docs/design/world.md:301 | placement | Divide: "splitting the southern east" dropped |
| F17 | 6 | docs/design/world.md:395 | placement | `WS_MAGICIAN_UNBOUND`: "eastern roads" → "the roads out of the Prestige" |
| F17 | 6 | docs/quests/main/MQ01-the-greatest-trick.md:457, 466, 481 | placement | Same compass fix in the script prose, world-state row and consistency ref |
| F17 | 1 | docs/quests/main/MQ21-the-shuffle.md:798 | A.1 | "the drought still creeping the edges" → "the scorch ring still round the gold" |
| F17 | 1 | docs/design/world.md:453 | A.x (clock) | "or one rest" → "or a rest or two" |
| F17 | 4 | docs/design/world.md:162-164 | B.2 | Hydrology: dated reversal note (Stall no longer pauses water generally) |
| F17 | 1 | docs/design/arcana.md:47-48 | A.x (clock) | Rule 9: "never a gate" → "never a hard gate (world.md §Hard and soft gates)" |
| F17 | — | docs/design/art-audio.md:264 | standing | UI/UX pillars: "No HUD compass (standing director ruling)." |

Unit numbers are my best mapping from the ruling letter (A→1, B→4, C→3, D→8, placement→6); the orchestrator should correct them if its unit map differs.

##### Ripple searches run
- `eastern road` across docs/design, docs/quests, GLOSSARY: fixed MQ01 (3 places). **Left:** docs/quests/main/MQ11-the-adjourned.md:581 "The eastern road out of the Assize": same retired compass, not named in F17 and not on my list.
- `FIRST REAL WEATHER|real weather|new weather` in MQ16: fixed the slugline, two barks and the closing line. Left :563 (it quotes callings.md's "storm-spotter for real weather" Calling text).
- `true light` in arcana.md: §XVII Wish and §XIX Daybreak never describe the gate (only §XVIII and the synergy note do, and both already read "carried"), so I added no one-liners there.

##### TBDs introduced
- world.md:596 sun-only tide itself; world.md:704 breezes' exact behaviour; world.md:730 how an old road leaves travel unchanged
- narrative.md:22 "airless"; MQ21:1040 (pointer) and MQ21:1044 Dancer's 300 years
- characters.md:593 and SLATE.md:707 the Spire inch
- combat.md:73 Rod fish vs living drift
- MQ19:403 clock during cut scenes; MQ18:231 pointer to the MQ19 handover TBD; MQ12:506 pointer to the existing held-hour TBD

##### Skipped / could not apply
- F2 §XVII / §XIX one-liners: not applicable, since neither section describes the gate.
- F3 wording: "always replaces the file" became "replaces the one that passes on", so it does not contradict technical.md:148's open TBD on whether the file keeps older runs.
- F17 MQ15 "cold country overhead": left as instructed.

---

## Council round 8b — findings table

Replies saved verbatim: `council-{sol,astra,opus,fable}-r8b.md`. Scores: Sol 9 (CHANGES),
Astra 9 (CHANGES), Opus 9 (APPROVE), Fable 9 (APPROVE). All four confirm F1–F17 landed.
Fixes below were applied by the orchestrator directly. No round 8c was run: the one
finding above nit weight was fixed as both seats prescribed, and everything else was nits.

| Finding | Seats | Verdict | Fix (unit) |
|---|---|---|---|
| SQ-MAW-01 handhold climb on natural limestone vs the material rule (declined in r8) | Sol S1, Astra S1 (should) | holds on consensus: fixed minimally | quests/side/SQ-MAW-01:20 "scrambling", :46 staging bracket to combat.md §Traversal (8-SQ-MAW-01; standing ruling) |
| SQ-MIRRORMARSH-01 "Lantern raised"; MQ18 tutorial "raise true light" | Fable S1, S2 | applied | 8-SQ-MIRRORMARSH-01, 8-MQ18 (A.7) |
| Twilight has no variant tag | Fable S3 | applied as TBD | quests/README.md (2) |
| "real weather" after the Spire's fall | Fable S4 | applied | callings.md Spire row (3); MQ16 refs (8-MQ16) |
| Early then True Shuffle from a reload of the same run | Fable S5 | applied (first write stands, D.13) | technical.md memory section (6) |
| MQ19 pointer to the climate event's owner | Fable S6 | applied | 8-MQ19 |
| Whether a campfire rest offers the wake times | Fable S7 | declined: covered by the existing campfire-rest TBD (characters.md §The Fool, Whittles) | — |
| art-audio "take no weather" pre-empts the wet/snow TBD | Opus S1 | applied | art-audio.md (3) |
| Rod TBD pointer led nowhere | Opus S2 | applied: fish added to the living-drift TBD | world.md §What the Stall holds (3) |
| GLOSSARY Tide site row vs the sun-tide TBD | Opus S3 | applied | GLOSSARY.md (2) |
| "can look like anything" vs the customisation TBD | Opus S4 | applied | characters.md (6) |
| SQ-NOONLANDS-01 beat 6 keyed on the flag | Opus S5 | declined: the beat already says the drought breaks "in the days that follow" with its timing TBD | — |
| MQ20 "the Hollows are never fully dark" | Opus S6 | applied: narrowed to the pole, the Hollows' extent on the polar-light TBD | 8-MQ20 |

## Council score table

| Seat | r8 | r8b |
|---|---|---|
| Sol | 7 CHANGES | 9 CHANGES (one finding, since fixed) |
| Astra | 7 CHANGES | 9 CHANGES (same finding, since fixed) |
| Opus | 8 CHANGES | 9 APPROVE |
| Fable | 8 CHANGES | 9 APPROVE |

## TBDs introduced by this edit (final line numbers)

Lines added since the baseline that carry a TBD marker:

- `design/3d-models-inwork/fool-animation-manifest.md:101` | **HorseCalmApproach** *(proposed)* | §Horses: calming a wild horse is a slow, quiet approach with Pip's help, with no stamina. A low, slow walk-in w
- `design/art-audio.md:133` (fireflies, blown pollen, falling leaves) waits for the unbound state is **TBD**
- `design/art-audio.md:137` round it. **TBD** at the greybox: whether a held pose leans along the last wind before
- `design/art-audio.md:192` | The Veil | moonlit silver-blue, ink black | mist that clings to the pillars (whether its body drifts is **TBD**, `world.md` §Time, palls) |
- `design/art-audio.md:203` | The Stillmarsh | candle-flat silver, marsh green | lantern light on unrippled vigil water (marsh-wide or only at the vigil surfaces: **TBD**, `world
- `design/art-audio.md:250` layout and how far ahead a forecast reaches are **TBD**; like Days Lived it is a diary,
- `design/callings.md:89` roles change with the season, and how, is set at the content pass (**TBD** per role).
- `design/callings.md:110` the daily cap, are **TBD**.
- `design/characters.md:18` - **Appearance:** player-customizable, to a scope still open (the **TBD** below).
- `design/characters.md:21` `art-audio.md`), not photoreal. **TBD:** the scope of customisation is still open
- `design/characters.md:43` keepsake (`narrative.md` §Between deals). **TBD:** canon so far rests only at Waystations
- `design/characters.md:256` carving (§The Fool — Whittles). **TBD:** who they are, how many, where they live, which
- `design/characters.md:263` **TBD:** who they are, where they live, how many, and how the teaching plays.
- `design/characters.md:593` inch, to her delight and mild panic. (SLATE — The Debris Reader) [**TBD (2026-11-23):**
- `design/combat.md:72` | **Lantern** | Pull the knot's tail; the sack cinches into a lamp and the staff is its pole — the Fool, for a moment, a small Hermit. The light is th
- `design/combat.md:73` | **Rod** | The sack shrinks to a bobber; the cord string-ifies off the staff's tip; the Fool fly-casts with the staff itself. | Any water's edge. A b
- `design/combat.md:75` | **Float** | The sack becomes a float the Fool rides hands-free; Pip rides on it too. How the knot is learned is **TBD** (lean: learned like the othe
- `design/combat.md:76` | **Sail** | A learned knot, rigged on the coracle. How the Bindle makes mast and cloth is **TBD** at the prototype. | The real wind (`world.md` §What
- `design/combat.md:104` every other knot is learned is **TBD**: the lean is found in the world or shown by a
- `design/combat.md:164` wind on a sail read from the top-down camera is **TBD**.
- `design/combat.md:231` helm is **TBD**.
- `design/combat.md:237` **TBD** at the prototype.
- `design/combat.md:239` goes while the Fool paddles a one-person coracle is **TBD**.
- `design/combat.md:266` approach plays is **TBD** at the prototype.
- `design/combat.md:272` - What Pip does while the Fool rides, and how many horses the Fool can keep, are **TBD**.
- `design/combat.md:279` [`npc-system.md`](npc-system.md), **TBD**). They never take a route away
- `design/combat.md:519` - **The water and riding TBDs** (§Traversal): how the float is learned; how the sail
- `design/narrative.md:22` **TBD (director call):** real wind (2026-11-23, [`world.md`](world.md) §What the Stall
- `design/narrative.md:179` **TBD** ([`characters.md`](characters.md) §The Fool).
- `design/narrative.md:190` never its heat ([`world.md`](world.md) owns the wind; how is prototype work, **TBD**).
- `design/narrative.md:208` **TBD:** why the next deal stalls in its turn, and whether canon ever says. The Fool who
- `design/npc-system.md:69` on the unbindings above. **TBD:** whether non-storm weather lines exist before them,
- `design/npc-system.md:72` body: no damage, no meter); which pool carries those lines is **TBD**.
- `design/npc-system.md:130` **TBD**.
- `design/npc-system.md:169` own art direction. (Whether their cloth is held or answers the wind is **TBD** in
- `design/npc-system.md:178` **TBD**.
- `design/progression.md:142` it names is still **TBD**: no campfire rest is defined yet).
- `design/progression.md:166` [`callings.md`](callings.md) §Working your passage. Prices are **TBD** at the content
- `design/technical.md:52` size and month (**TBD** at the globe prototype, world.md §Time). Nothing else feeds
- `design/technical.md:67` rather than changing canon. Sample counts and table layout: **TBD** at the globe prototype.
- `design/technical.md:72` as playing through it. Step size and response rates: **TBD** at the globe prototype.
- `design/technical.md:129` inside one. **TBD:** the exact path in each engine, and how several players on one
- `design/technical.md:139` customisation scope, **TBD** ([`characters.md`](characters.md) §The Fool);
- `design/technical.md:143` plain grey); whether the next opening reads it is **TBD** (MQ00 Open questions);
- `design/technical.md:145` (strokes, cells with direction bins, or road edges) and capped is **TBD** at the
- `design/technical.md:149` ([`world.md`](world.md) §Regions, the Cliff), is **TBD**; only the newest ever passes on.
- `design/world.md:31` | Region | Band | Latitude | Still open (**TBD**) |
- `design/world.md:43` Every other region's band and latitude is **TBD** at the globe prototype; the draft
- `design/world.md:48` same prototype. Whether to retire the wheel picture is **TBD**.
- `design/world.md:105` **Strained by the placement bands (2026-11-23), TBD at the globe prototype:** the
- `design/world.md:138` in any order; when each lands is the model's, and **TBD** at the globe prototype.
- `design/world.md:141` scorch* and *rime*) are **TBD**; until one is ruled, write plain words.
- `design/world.md:211` balanced. **Draft targets, TBD at the globe prototype:** about 10–15 minutes on foot
- `design/world.md:218` stop, their fares and the role each offers aboard are **TBD** with placement, and so is
- `design/world.md:251` (§What the Stall holds) where canon gives one; where it says **TBD**, the subjects are
- `design/world.md:252` settled with the region's quest. Every tableau's extent is **TBD** at its greybox.
- `design/world.md:267` few authored **wake spots** (4–5; the count is **TBD** at the Cliff greybox), each with
- `design/world.md:271` camps are the canon predecessor's, all authored. **TBD:** whether the cap of 5 counts
- `design/world.md:287` **TBD:** whether the office's light shows as a moon of its own over the pillars or
- `design/world.md:288` only as lit mist; how the moon-dial task (MQ02) reads under it. *Tableau:* **TBD**
- `design/world.md:297` monumental, grey with precise gold. *Tableau:* **TBD** (MQ04).
- `design/world.md:300` *Tableau:* **TBD** (MQ05).
- `design/world.md:302` bridge and an unsealed engagement. Every ferryman is a gossip. Romantic, ridiculous, quietly sad. *Tableau:* **TBD** (MQ06).
- `design/world.md:312` *Tableau:* **TBD** (MQ09).
- `design/world.md:316` *Tableau:* **TBD** (MQ10).
- `design/world.md:319` Ealing comedy. *Tableau:* **TBD** (MQ11).
- `design/world.md:330` at their vigil and the candles that never gutter. **TBD:** whether the marsh's
- `design/world.md:343` comfort. *Tableau:* **TBD** (MQ15).
- `design/world.md:354` pouring water bowl to bowl at the head of the longest jetty (MQ17). **TBD:** whether
- `design/world.md:363` literal. *Tableau:* the black glass water under the Moon (MQ18). **TBD:** whether the
- `design/world.md:379` the long-overdue; after MQ20 it empties, blooming. *Tableau:* **TBD** (MQ20; whether
- `design/world.md:384` open. The end. *Tableau:* **TBD** (MQ21).
- `design/world.md:413` | `WS_TOWER_UNBOUND` | MQ16 | **The Spire finally falls** — the skyline changes wherever the Spire could be seen (on a globe that is not everywhere; s
- `design/world.md:468` the clock or by the place, are **TBD** at the greybox.
- `design/world.md:512` How polar light looks in each of those states is **TBD** at the globe prototype.
- `design/world.md:542` clears it; only the unbinding lifts it. **TBD:** whether a pall's visible body (its
- `design/world.md:577` lasts are **TBD** at the globe prototype.
- `design/world.md:581` which cycles: **TBD** with the orbit). Sun unbound first: once a day, at the
- `design/world.md:586` **TBD** (it waits on the moon's distance and size). Both unbound: eclipses come only
- `design/world.md:595` Sun turns, a small sun tide comes and goes twice a day (**TBD:** whether there is any
- `design/world.md:600` **TBD** at the water prototype. Every tide level leaves a
- `design/world.md:626` (**TBD**); a stage only adds, and never undoes a release.
- `design/world.md:663` thresholds, are **TBD** with each region's sketch and at the globe prototype.
- `design/world.md:703` underneath; the exact behaviour is **TBD** at the globe prototype); once the Sun turns
- `design/world.md:726` road is stored and how strong it may be are prototype work, **TBD**. The memory is
- `design/world.md:729` that drives sailing, or by a cap too small to matter, is **TBD** at the prototype.
- `design/world.md:737` **TBD** (not yet ruled):
- `design/world.md:770` **TBD** at the prototype.
- `design/world.md:775` **Numbers are TBD at the prototype:** reach, strength, trail and how fast a held thing
- `design/world.md:780` **TBD:** whether a held flame leans to the wake and settles back, or counts among the
- `GLOSSARY.md:50` | **Float** | An unfolding the Fool rides hands-free, drifting wherever the current goes; Pip rides on it too. How it is learned is TBD. See `design/c
- `GLOSSARY.md:60` | **Wake spot** | One of the Cliff's few authored places (4–5; count TBD) where a new deal wakes the Fool, each with its own fire. Not the Fool's wake
- `quests/main/MQ00-the-leap.md:57` the Cliff, **TBD**). Every wake spot carries what this scene names: its own dead
- `quests/main/MQ00-the-leap.md:129` passes within sight of it (a layout need for `world.md`, **TBD** at the Cliff greybox).
- `quests/main/MQ00-the-leap.md:351` **[TBD staging (2026-11-23): what the falling Fool sees is not yet ruled. The Cliff is
- `quests/main/MQ00-the-leap.md:434` `world.md` owns the number). **TBD:** whether the cap counts the authored old
- `quests/main/MQ00-the-leap.md:439` - **TBD:** how a new deal picks its wake spot, and whether it can be the last Fool's
- `quests/main/MQ00-the-leap.md:448` - **TBD:** whether this opening's dawn, after a finished run, carries the styling MQ21
- `quests/main/MQ00-the-leap.md:452` - **TBD:** what becomes of the carving this Fool found (it rides in the Bindle) when
- `quests/main/MQ01-the-greatest-trick.md:482` query — the gate's dusk stages the Prestige's held hour (its band is **TBD**, §Layout); the scene
- `quests/main/MQ02-between-the-pillars.md:364` [**TBD** staging (`world.md` §The Veil): whether the dial's light is the office's own
- `quests/main/MQ02-between-the-pillars.md:794` reads under it, are `world.md`'s **TBD** (staged neutrally at Task Two).
- `quests/main/MQ03-the-endless-harvest.md:449` **TBD** with the Bower's latitude (`world.md` §Layout).]**
- `quests/main/MQ08-the-gentlest-hand.md:592` surge-holding/break-away — while marking the raw input scheme TBD in the gameplay blocks. If reviewers require the scheme
- `quests/main/MQ09-the-light-on-the-mountain.md:437` **[TBD staging (2026-11-23): the main staging assumes it is not day at the Dim when the
- `quests/main/MQ09-the-light-on-the-mountain.md:439` placement (`world.md` §Layout; its band is **TBD**).]**
- `quests/main/MQ12-a-change-of-perspective.md:501` itself an evening gold is **TBD** with the Gallowwood's band (`world.md` §Layout: living
- `quests/main/MQ12-a-change-of-perspective.md:506` the held hour's evening gold while the Sun is bound (**TBD**, above), plain day once it
- `quests/main/MQ13-an-ending.md:49` [**TBD** staging (`world.md` §The Stillmarsh): whether this unrippled water is held
- `quests/main/MQ13-an-ending.md:823` **TBD**, staged at the Ferry Landing); §Time (Death and the year: north spring / south
- `quests/main/MQ14-the-perfect-measure.md:664` `DAY HERE` / `NIGHT HERE` variants), §Layout (the Confluence's band is **TBD** — living
- `quests/main/MQ15-terms-and-conditions.md:41` [**TBD** staging (`world.md` §Layout): which of the Undervault's three descents this is —
- `quests/main/MQ15-terms-and-conditions.md:656` is the springs' warm ground is `world.md`'s **TBD**, not named here); §World-state matrix
- `quests/main/MQ15-terms-and-conditions.md:659` from the Mirrormarsh, the Gallowwood and the Dim; which one the Gate Stair is: **TBD**);
- `quests/main/MQ16-already-falling.md:422` **[TBD staging (2026-11-23): wind, rain and free cloud crossed the Spire's storm lid all
- `quests/main/MQ16-already-falling.md:425` the lid's own body moved before the fall is **TBD** in `world.md` §Time (palls); this
- `quests/main/MQ16-already-falling.md:511` be seen (sightlines **TBD** at the globe prototype, `world.md` §World-state matrix);
- `quests/main/MQ16-already-falling.md:534` | Unbinding the Warden (duel + scripted fall) | `WS_TOWER_UNBOUND` | The Spire finally falls — the skyline changes wherever the Spire could be seen (o
- `quests/main/MQ16-already-falling.md:549` pall and its open TBD; the sky query for the night variant on arrival).
- `quests/main/MQ17-the-vigil.md:49` release, and when it lands is TBD at the globe prototype. The scenes read the
- `quests/main/MQ18-the-path-that-lies.md:70` unmoved, is TBD (world.md §Time, Palls); either way the wall never leaves the line.]**
- `quests/main/MQ18-the-path-that-lies.md:231` noon release and its sundown handover (when Aurel hands it over is **TBD**, MQ19 Open
- `quests/main/MQ18-the-path-that-lies.md:267` the Moon's release; when it lands is TBD at the globe prototype. After it, the lies
- `quests/main/MQ18-the-path-that-lies.md:407` surface) or the mirror-ice itself is TBD (world.md §Regions, the Mirrormarsh). The
- `quests/main/MQ18-the-path-that-lies.md:411` round it, wait on the same TBD. The Moon is red here in either order: the red moon while
- `quests/main/MQ18-the-path-that-lies.md:419` wait is offered at the water's edge is TBD with world.md §Time's arena-wait note. From
- `quests/main/MQ19-the-first-sunset.md:169` offered at the gate itself is TBD with world.md §Time's arena-wait note. From the stroke
- `quests/main/MQ19-the-first-sunset.md:403` cut scenes is **TBD**: technical.md §Time lists menus, dialogue and the Spread as what
- `quests/main/MQ19-the-first-sunset.md:474` the clock is **TBD**, above), and the gameplay between them plays in whatever light the
- `quests/main/MQ19-the-first-sunset.md:476` lines ("the last violet", "the last of the light") need full-dark readings — **TBD** at
- `quests/main/MQ19-the-first-sunset.md:590` TBD at the globe prototype (world.md §Layout) except where §Layout already places it.
- `quests/main/MQ19-the-first-sunset.md:686` - **TBD — when Aurel hands over Daybreak.** The release now lands at noon and the sunset
- `quests/main/MQ20-the-last-trumpet.md:88` [**TBD** staging (`world.md` §Time, the tilt and the poles): how polar light looks in each
- `quests/main/MQ20-the-last-trumpet.md:90` the Hollows that holds waits on the same TBD.]
- `quests/main/MQ20-the-last-trumpet.md:107` [**TBD** staging (`world.md` §The Hollows): this beat stands only if the trimmed terrace
- `quests/main/MQ20-the-last-trumpet.md:766` dark, never high day, polar light **TBD**; the sky query behind `NIGHT HERE`), §Climate
- `quests/main/MQ20-the-last-trumpet.md:768` terraces under it), §The Hollows tableau (**TBD** whether the trimmed grass is held,
- `quests/main/MQ21-the-shuffle.md:529` **[TBD staging (2026-11-23): on the globe no single vantage shows every region
- `quests/main/MQ21-the-shuffle.md:815` (`narrative.md` §Between deals). **[TBD: how much of 10a's relief beat plays here — the
- `quests/main/MQ21-the-shuffle.md:1042` is replaced is **TBD**, a director call (`narrative.md` §Premise). The line is unchanged
- `quests/main/MQ21-the-shuffle.md:1049` change is **TBD** (director call). The lines are unchanged meanwhile.
- `quests/README.md:54` **TBD**.
- `quests/side/SLATE.md:707` to her utter delight and mild panic. [**TBD (2026-11-23):** the inch meets `world.md`
- `quests/side/SQ-MERE-01-what-the-lake-holds.md:36` (Once the Sun's thaw has taken the ice out — a climate event whose timing is **TBD**,
- `quests/side/SQ-MERE-01-what-the-lake-holds.md:74` south of it **TBD**).
- `quests/side/SQ-MIRRORMARSH-01-the-one-truth-in-the-fog.md:51` climate event whose timing is **TBD**, `world.md` §Climate bands — the same drainage
- `quests/side/SQ-NOONLANDS-01-the-canal-that-ran-dry.md:50` bands; when it lands is the model's, **TBD** at the globe prototype). The culvert is
- `quests/side/SQ-SPIRE-01-the-debris-reader.md:77` - **TBD (2026-11-23):** beat 2's inch of movement and beat 4's "the nudge came from the
