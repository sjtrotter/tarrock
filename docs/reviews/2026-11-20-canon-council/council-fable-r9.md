<!-- Saved verbatim by the lead from the Fable seat's agent report, 2026-11-25. -->
SEAT: Claude Fable

Method note. I read the brief, the final rulings, the r8b replies, the ledger's TBD list, GDD.md, and the owning sections of world.md, technical.md, arcana.md, callings.md and combat.md. I ran climate.js headless (scratch copy, outside the repo). I did not audit the Godot or Unity code beyond counting it, and I did not open the browser page. Person-month figures below are my judgement by analogy to small-studio work, not measurements.

---

## Q1. Is it doable, as written, by this team?

**ASSESSMENT.** Not as written. The design is coherent and the 2D form of it is plausibly finishable; the 3D form at the ruled globe scale, with 21 fully bespoke animated characters and no artist or animator, is not, on the evidence so far.

**WHY.**

Size, counted from the docs:

| Item | Count | Source |
|---|---|---|
| Regions | 22 | GDD §Project Scope |
| Arcana encounters | 21 (4 tier L, 14 M, 3 S) | arcana.md §Index |
| Finale phases | up to 20 more, "never a copy of its moves" | arcana.md §Index, XXI row |
| Trump effects | 20 cards × 6 expressions = 120 | arcana.md rule 5 |
| Main quests | 22, all at script status | frontmatter grep: 23 script, 68 outline |
| Side quests | 68 outlines | same |
| Callings | 20 roles on 5 loop archetypes | callings.md:118 |
| Fool animation rows | about 55, before bosses, Pip, horses | fool-animation-manifest.md |
| Ambiences | 22 regions × 2 states, plus 22 leitmotifs | GDD §Assets |

The finale row matters: 21 encounters plus 20 bespoke finale phases is 41 boss-design units, not 21.

World size follows from the travel ruling (E.2, world.md:211). Pole to pole in 1 to 1.5 hours on foot, at an assumed 6 m/s run, is a half-circumference of 22 to 32 km, a radius of 7 to 10 km and a sphere surface of 600 to 1,300 km². If paths wind by 1.5×, that is still 270 to 600 km². At a quarter land, 65 to 150 km² of authored ground. From memory, Skyrim is about 37 km² and Breath of the Wild about 80. The same ruling puts neighbours 10 to 15 minutes apart: 20 hops is about 4 hours of pure walking inside a 12 to 20 hour main journey (GDD §Playtime).

What has been built, for throughput:
- Unity: 95 C# files, about 28k lines, one shipped greybox scene (the Cliff).
- Godot: 274 GDScript files, about 64.5k lines, 24 scenes, running on a vendored CC0 stand-in art pack.
- shared/: 176 lines.
- The hero sculpt, started in July, has not reached retopology.
- The last commit is dated 2026-08-20. The working tree holds 92 changed files (+4,639 / −2,743) uncommitted.

So in about 19 weeks the project has one greybox region, no finished character and, as far as the brief and the tree show, no playable Arcanum.

My estimate of the whole, in skilled person-months of equivalent work:
- **3D at the ruled scale:** 250 to 400. Bosses 60 to 100, regions 80 to 150, systems 50 to 70, quests and NPC text 30 to 40, audio 20 to 30.
- **2D top-down:** 100 to 180.

Code and text are perhaps a third of either figure. The rest is art, animation, audio and tuning, where this team has no demonstrated output yet.

**The single hardest thing:** 21 bespoke characters with their own animation sets (arcana.md rule 7), made to one consistent style by agents that cannot see the game run. The desktop's GPU has no display path and the build host has none at all.

**Most likely to sink it:** not a system. It is canon growing faster than anything playable. Rounds 4 to 8 added the sky, the climate, wind, the wake, the memory, water, horses and passage, touching 92 files, while the playable game did not change. Every ripple round rewrites 22 scripts that no player has tested.

**What the staffing makes easy:** quest scripts, bark pools, order-independence variants, the Reading, data definitions, pure-function systems (the sky query), tests, lints, save migrations, doc consistency.

**What it makes hard:** style consistency across hundreds of assets; animation; combat feel; tuning; playtesting (one human, who is also the author); anything needing a real-time rendered frame judged by eye.

**OPTIONS.**
- A. Build as written in 3D. I do not think it finishes.
- B. **(lean)** Keep the whole story and all 21 Arcana; pick the form by a test (Q4 T1); shrink the globe; simplify the simulation layer (Q2).
- C. 2D now, by decision rather than test. Faster, but the director has said they want 3D, so a test is worth two weeks.

**DISAGREE.** GDD §Project Scope says the binding constraint is "iteration count and coherence, not headcount or asset budget". I think the binding constraints are the director's review hours and the team's lack of eyes and hands on a running game. More agents do not relieve either.

---

## Q2. Is it too complicated?

**ASSESSMENT.** Yes, in one layer. The story, the Arcana, the Pocket Spread and the Reading are not too complicated. The simulation layer added in rounds 4 to 7 is: it multiplies what must be authored and checked by roughly 100×, mostly for effects a player cannot tell from hand-authored ones.

**WHY.**

Ranking, cost against what a player feels:

| System | Cost | Felt | Call |
|---|---|---|---|
| 21 encounters | very high | it is the game | keep, pay for it |
| Analytic sky (spin, orbit, moon) | low to medium: one pure function | very high: the first sunset | keep |
| Reading and ending styling | medium, all text | high at the end | keep; plays to the team's strength |
| Tableau (held act) | medium | high: it is the look of the Stall | keep |
| The wake | low for free things, medium for spring-back | medium, if noticed | keep; test it |
| Passage (carter, ferry) | low | medium | keep |
| Renown | low to medium | medium | keep |
| Callings | medium: 5 loops, 20 data sets | medium to high, theme-bearing | keep; 5 roles first, seasons later |
| Wind as physics (relief, sea breezes) | high | low: nobody can tell from an authored wind field | simplify |
| Climate model, baked tables, modelled state | high | low | simplify |
| Aftermath stages at days 3, 15, 40 | high: up to 60 authored stage sets | low at day 40 | simplify |
| Water kit (float, sail, tides, flow maps) | high | medium; sailing may not be fun | keep swim, coracle, ferries; defer the rest |
| Memory of past Fools | medium | seen only on a second run | keep carving, Dancer, fire; drop old roads |
| Horses | medium to high | overlaps the Chariot mount | defer (already ruled); likely cut |
| Dual form | every doc, two engines | zero | end it |

Three specifics:

1. **Day 40 is 16 real hours after a release** (24 minutes a day). In a 12 to 20 hour game most releases never reach it; day 15 is 6 hours. A third of the stage content is authored for almost nobody.

2. **The climate solver is not a stable source for baked tables.** My headless run, using the draft placements in index.html (which are not canon):
   - Same world at 2,000, 3,000 and 4,000 cells: about half the 25 sites change biome in the locked state, and temperatures move 10 to 20 °C (Bower 35 / 45 / 56 °C; Noonlands 45 / 57 / 66 °C). The solver is not grid-converged.
   - Moving every region by 1°: 2 sites change biome locked, 5 spinning.
   - It solves an equilibrium per declination, with no thermal lag. Between the two solstices at the ruled 8° tilt, 23 of 25 sites change biome; the Bastion swings from 23 °C savanna to −26 °C ice. That swing would repeat every 11 real hours.

   So what a region feels like through the year will be set by the "response rates" that technical.md:72 leaves TBD, which means by hand. The model then adds a table bake, a saved state per region, catch-up stepping, table-version migrations and a test surface, without deciding anything.

3. **State count.** Before the sky, a region had 2 looks (bound, unbound) plus named cross-variants. Now, per region: own state (bound, or released at stage 0 / 3 / 15 / 40) 5 × sun band (held, or day / twilight / night) 4 × moon (pinned, orbiting) 2 × year (none, or four seasons) 5 = **200 looks, 4,400 across 22 regions**, before weather, tide, wind direction, CONFESSED or the second form. The underlying space is about 786,000 legal bound/free subsets of 20 Arcana (Judgement needs Death). The design handles that well by keeping flags local; the sky is the one layer that is global, so it multiplies everything.

Other places where systems multiply each other:
- clock hold × noon gate × rest wake times × retreat mid-encounter;
- coracle × hit-snaps-the-Bindle × currents × Pip;
- rest catch-up × once-only climate events × save and load;
- memory file × run ID × Early Shuffle then True Shuffle from a reload;
- finale phases × any subset of 20.

**OPTIONS (cuts).**

- **Simplify, lean:**
  - Replace the modelled state and threshold events with climate events authored at day offsets from the release stamps, plus a hand-written climate table per region (22 regions × a few sky states × 4 seasons). Still order-independent, still derived, still unflagged. Keep climate.js as a placement sketching tool.
  - Wind is one authored vector field per region and sky state, with gusts. No transport stage, no relief solver.
  - Stages at days 1, 3 and 7 (24 minutes, 72 minutes, 2.8 hours), or two stages.
  - Halve the travel targets, or more: 4 to 6 minutes between neighbours, 25 to 35 pole to pole. T2 decides.
  - Finale phases: 20 short pattern overlays on one Dancer moveset, each 60 to 90 seconds, budgeted as one L-tier job.
- **Defer (keep in docs):** sail, float, tides, horses, seasonal Calling variants, Minor carvers, the Almanack forecast, weather-and-body animations beyond three (shiver, brow wipe, lean into wind).
- **Drop:** old roads entering the wind (D.12); the second form, once T1 reports.
- **Untouched:** the twist, three endings, card meanings, all 21 Arcana, the sky's three motions, the tableau, the carving and the last Fool as Dancer.

**DISAGREE.**
- A.10: day 40 is beyond most play.
- A.11 and A.12: modelled state and baked tables cost more than they show.
- D.12: old roads in the wind are unnoticeable, and already forced into a "must not change travel" TBD (world.md:726-729).
- E.2: the travel times imply a world larger than this team can fill.
- F.2: sailing by real wind with a downwind-only coracle may strand players. Test before building.
- The standing "both forms side by side" ruling: it has served its purpose and now doubles the doc load.

---

## Q3. Is the canon in shape to build from?

**ASSESSMENT.** Consistent enough, yes: the r8b seats scored it 9/10 and only nits remain. The canon is not what blocks building; five open decisions are, and so is the fact that the canon is not committed.

**WHY.** A grep finds 191 TBD-carrying lines across design, quests, GDD and glossary; the ledger lists 148 as added by this edit. Most are correctly parked "at the prototype" or "at the greybox". They are a queue for experiments, and no experiment is scheduled.

**Blocks building:**
1. **Form and engine** (GDD §Form; technical.md:15-36). Everything downstream forks on it.
2. **World scale and travel times** (world.md:211). Sets how much ground exists.
3. **The Prestige's band and light** (MQ01:482, world.md:43). The first slice region cannot be lit until it is placed.
4. **Fool customisation scope** (characters.md:18-21). It decides the hero pipeline, the Moon's Anti-Fool and the Dancer's appearance.
5. **Combat feel numbers.** combat.md has never been played against a boss.

**Can wait:** the other 13 region tableaux (each with its quest); moon distance and eclipse width; polar light; the names for hot and cold country; tides before the Moon; horses; the sail's mast; the carvers; memory storage format; passage fares; the Almanack layout; most quest staging TBDs.

**Docs ahead of code:** 23 quests at script status and none implemented. Each council round that changes a system rewrites them. The scripts are an asset, but they are untested, and feel tests will change them again.

**OPTIONS.**
- A. **(lean)** Commit the working tree now in the J-order units. Then freeze: no new canon system until the slice passes. New ideas go to an "after the slice" list.
- B. Keep running council rounds. I think this is the failure path named in Q1.

**DISAGREE.** None with the rulings. One process point: 92 uncommitted files have sat for days on a machine that lost a faulty memory module in August. That is the most avoidable risk in the project.

---

## Q4. How do we test it?

**ASSESSMENT.** Five small experiments, about seven weeks in total, would answer the director's question better than another council round. Two can run in parallel because one needs no GPU and no director time.

**T1. One Arcanum, both forms, to a finished look (art and animation volume). Run first.**
- Builds: the Magician as a 3D rigged character and as a 2D sprite set, each with about 10 animations (idle, walk, three attacks, hit, stagger, two stage tricks, the release), in engine, beside the Fool. Then one Blank in each form.
- Pass: the director would ship it without more than a day of hand repair; it matches the Fool's style in a blind side-by-side; the Blank costs under a third of the Magician's time. Record hours and rounds.
- Timebox: two weeks per form, four in total.
- Unlocks: the form decision, and a measured cost per character to multiply by 21.
- Why first: it is the one test that can return "no" to the whole 3D plan, and every other test is cheaper once the form is known.

**T2. The walk (feel, engine greybox).**
- Builds: a strip from the Cliff to the Prestige at ruled scale, with an authored wind on grass and cloth, one held tableau, the wake, one carter ride with barks, the coracle on a short river, and one Calling shift (carry-and-place) that pays the fare. No combat.
- Pass: three people who are not the director play 45 minutes. Do they walk the second leg or ask for a shortcut? Do they notice held-against-free unprompted? Do they notice the wake? Do they take a second shift without being asked? The director then picks travel times from a slider.
- Timebox: three weeks.
- Unlocks: E.2 travel targets, the wake's numbers, whether horses fill a real gap, the Calling loop, the tableau contract.

**T3. Headless sky (no engine; parallel with T1).**
- Builds: the sky query as a pure function in shared/, with golden vectors from the browser page, and property tests over all six Sun/Death/Moon orders and eight combinations (technical.md test surfaces).
- Pass: continuity across every release, the noon gate and red hour correct, vectors checked in.
- Timebox: one week.
- Unlocks: the sky is done for either engine. It is also the cleanest check that the AI team can finish a system end to end.

**T4. The existing browser globe (now, days).**
- Place all 22 regions and freeze bands.
- Add a contact sheet of each region's looks across the sky states. If two neighbouring states cannot be told apart at a glance, they do not need separate art.
- Try hand-authored day-offset events against the solver's.
- Pass: placement ruled; a count of looks that are actually distinct.

**T5. One fight (after T1).**
- Builds: the Magician encounter with one Trump in three slots.
- Pass: the GDD's own M2 criterion, "a stranger can play 90 minutes and want more".
- Timebox: four weeks.

**OPTIONS.** Order T1 with T3 and T4 alongside, then T2, then T5 (lean). The alternative is T2 first, which is cheaper, but its result changes with the form.

**DISAGREE.** None.

---

## Q5. Verdict and the next step

**ASSESSMENT.** GO WITH CUTS.

**WHY.** The premise, the 21 Arcana, the Pocket Spread, the Reading and the sky's three motions are strong, and the parts made of text, data and pure functions suit this team. The game fails as written on three counts: the ruled world is too large to fill, the simulation layer multiplies the checking load by about 100× for little a player can see, and nothing has yet shown that the team can make one finished character.

**Next step, tomorrow.** Commit the working tree in the J-order units. Declare a canon freeze until a slice passes. Start T1 (the Magician in both forms, four weeks) with T3 and T4 beside it. Bring the form decision, the simplifications in Q2 and the travel-time question back for ruling when T1 reports, with its measured hours per character in hand. If T1 fails in 3D, go 2D without regret; if it fails in both, the question is the art pipeline, not the design.

**OPTIONS.** As above (lean), or RETHINK now on the 3D evidence already in hand (four months without a retopologised hero). I would rather spend four weeks and know.

**DISAGREE.** None.

---

**ONE-LINE VERDICT:** GO WITH CUTS: the story and the 21 Arcana are buildable; the globe's size, the climate simulation and the second form are not worth their cost, and one character test should decide the form before any more canon is written.

**TOP 5 CUTS OR SIMPLIFICATIONS**
1. End the dual form after T1; one engine, one set of docs.
2. Replace the climate model, baked tables and threshold events with hand-written regional climate tables and day-offset events; wind becomes an authored field.
3. Shrink the globe: travel times to about a third to a half of E.2, set by T2.
4. Aftermath stages at days 1, 3 and 7 instead of 3, 15 and 40.
5. Defer sail, float, tides and horses; drop old roads in the wind; make finale phases short overlays on one Dancer moveset.

**TOP 3 TESTS (in order)**
1. T1: the Magician in 3D and 2D to a finished look, plus one Blank (four weeks).
2. T2: the Cliff-to-Prestige walk with wind, tableau, wake, carter, coracle and one shift, played by three outsiders (three weeks).
3. T3 with T4: the headless sky query with golden vectors, and placement plus a looks contact sheet in the browser globe (one week, parallel with T1).

**TOP 3 RISKS**
1. Canon keeps growing while nothing new becomes playable; 92 uncommitted files and no commit since August are the visible symptom.
2. Art and animation: 21 bespoke characters (41 boss-design units with the finale) from a team with no finished character and no way to watch the game run.
3. Scale and state: a world of 65 to 150 km² of land and about 200 looks per region, checked by one human.
