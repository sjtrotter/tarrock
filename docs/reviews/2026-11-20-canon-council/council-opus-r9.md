<!-- Saved verbatim by the lead from the Opus seat's agent report, 2026-11-25. -->
SEAT: Claude Opus

## Q1. Is it doable, as written, by this team?

**ASSESSMENT:** No, not as written.

- **Size:** as written this is a 3D open world of roughly **600–950 industry person-months (PM)**, about what a 25–35-person studio does in 2.5 years.
- **Where the AI team helps:** it compresses code, data, writing and tests by perhaps 5–10×.
- **Where it doesn't:** the critical path is bespoke characters, animation, cut-scene acting and music. There it compresses by about 1–2× today.
- **A cut version is plausibly doable,** but only if one test passes (Q4, T1). Nobody has run that test yet.

**WHY: sizing** (3D form; in 2D the art lines run at about 50–60%):

| Area | Count in canon | Industry PM | AI leverage |
|---|---|---|---|
| Regions | 22 + the Longroad + the Hollows/Axis; land area is set by the travel targets (below) | 150–250 | High for terrain, scatter and greybox; low for set dressing and the 22 tableaux |
| Encounters | 21 (S3 / M13 / L5, arcana.md:59-79), plus up to 20 imbued Dancer phases (arcana.md:567-570) | 40–80 | High for code; low for tuning |
| Characters | About 25 bespoke boss rigs (Lovers ×2, the lion, the 40-ft colossus, the Chariot team), 8 Courts, the Fool, Pip, about 130 named-NPC bullets (characters.md), 16 Blank variants, fauna | 90–110 | Low |
| Animation | Fool manifest of 55 rows (about 150–250 clips), Pip about 60, bosses 21 × 25–40, Calling loops, tableau poses and loops, cold/heat sets, about 120 main-quest cut scenes (118 `END CUT SCENE` markers) | 80–150 | Low to medium: library mocap covers humans; boss and cut-scene acting is the gap |
| Quests | 22 main (148k words) and 69 side files; 68 at outline status, 23 at script | 60–100 | High for script and data; medium for staging |
| Systems | Combat, 120 Trump expressions plus 20 burdens, AI, quests, world-state, save, sky, climate model, weather, water/boats/sail, passage, horses, Callings, barks, Renown, Almanack, memory file, UI, localization | 120–200 | High for code; low for tuning |
| Audio | Journey theme, 21 motifs × bound/unbound, 44 ambience beds, 21 stingers, foley, a fully voiced Querent (about 7k words in main-quest script blocks alone) | 20–40 | Low: needs a human composer and a voice actor |

**The travel targets set the land area, and nobody has priced that.**
- Pole to pole is half a circumference, ruled at 1–1.5 h (world.md:211).
- A Fool running at 4.5 m/s implies a radius of about 5–8 km and 330–750 km² of surface.
- A Fool walking at 1.5 m/s implies a radius of about 1.7–2.6 km and 37–84 km².
- Fable's r2 estimate of the ground this team can fill was 15–30 km². BotW is about 80 km².
- On a true sphere of any of these sizes, the horizon at eye height is only 75–190 m.

**Throughput so far, from this repo:**
- In 4.5 months (first commit 2026-07-12) the team produced about 275k words of docs, about 64k lines of GDScript, about 28k lines of Unity C#, and one shipped greybox region (the Cliff, 77/77 tests passing).
- M1's exit criterion (MQ00 → MQ01 playable, GDD.md:260) has not been met.
- The Fool sculpt began around 2026-07-27 and is not finished. Agent sculpting hit its quality ceiling, and the director now sculpts by hand.
- A six-frame 2D walk cycle took five preview rounds plus a production bible (godot/art/fool-animation-preview-v2…v5, fool-walk-production-v1/ANIMATION-BIBLE.md).
- The form has flipped twice in four months.

**The single hardest thing** is 21 bespoke Arcana in 3D, each with its own design, silhouette, rig and animation set (GDD.md:91-93; arcana.md rule 7), plus the Dancer's phases. At even 4 weeks per boss, that is about 84 weeks of serial character work before any NPC, creature or cut scene.

**Most likely to sink it: never converging.**
- The director is the single serial bottleneck: every canon call, every art review and the hand-sculpting go through one person.
- Canon is growing faster than anything tests it. The last week (rounds 4–8, on sky, wind and memory) produced an 1,800-line ledger and about 70 changed files, and no code.

**What AI staffing makes easy:**
- prose, quest scripts and bark volume (npc-system.md:183-204);
- systems code and data-driven definitions;
- the analytic sky and its golden test vectors;
- headless state checks and lints;
- procedural terrain and scatter;
- localization.

**What it makes hard:**
- Consistent character art across about 25 designs with no shared hand.
- Animation weight, contact and readable telegraphs.
- Feel: hit-stop, camera, input latency. No agent holds a controller.
- Tuning, and playtesting: agents can't do it, and the director is one person and too close.
- Music and voice.
- The box itself: a 16 GB machine whose NVIDIA card has no display path. That is a poor host for building and profiling a 3D world with a moving sun, realtime GI and instanced grass.

**OPTIONS:**
- **(a) As written, 3D:** 4–6+ years at the current rate, with a real chance of never converging.
- **(b) Lean: 3D with the cuts below, gated on T1:** about 2.5–3.5 years if T1 passes.
- **(c) 2D:** about 2–3 years. Most of the sky, wind and globe canon from rounds 4–7 loses its value there.
- **(d) One contract human character artist/animator.** This is the purchase that most changes option (b).

**DISAGREE:** GDD.md:93 says scope pressure reduces region size, and I agree. Ruling E.2's travel targets push region size up, the opposite direction, and nobody has priced it.

## Q2. Is it too complicated?

**ASSESSMENT:** Yes, in the newest layer.
- The core (encounters, Trumps, world-state, the Reading, Callings) is complicated in ways a player feels.
- The simulation layer from rounds 4–7 is expensive: physical climate, physics-driven wind, rivers computed from the terrain, memory roads in the wind, and three aftermath stages per release.
- Players will mostly feel it as "the wind blows, it's colder here, the river carries me". Authored data delivers that at a fraction of the cost.

**WHY: cost against what a player feels** (cost in S/M/L/XL):

| System | Cost | Felt | Verdict |
|---|---|---|---|
| The 21 encounters | XL | XL | The product; keep. The Dancer's 20 phases cost L and only rushers see them, so simplify those |
| Analytic sky (spin, orbit, moon) | M; a pure function the AI team handles well | XL: first sunset, red moon, eclipse | Best ratio in the design; keep |
| Reading and ending styling | S–M: 3 positions × 20 = 60 variants, plus fold order | L, at the end | Keep |
| The Fool's wake | S–M: standard grass interaction | L for its cost | Keep. Spring-back on held assets is the M part |
| Callings | M: 5 data-driven archetypes (callings.md:118-135) | M–L; a pillar | Keep; defer the seasonal variants and worked passage |
| Renown | S–M | M | Keep |
| Coracle and swimming | M | L | Keep |
| Aftermath stages | L: 20 × 3 = 60 packages, each written as witnessed and as heard | M, and mostly unseen (below) | Simplify |
| Physics wind plus the tableau contract | L–XL | M–L as a look; about 0 as physics | Keep the look, drop the physics |
| Climate model and baked tables | L | L as "it snows now"; 0 as a model | Replace with authored curves |
| No-cap sail, world boats that tack, flow-map rivers | L each | M / L / M | Simplify |
| Passage | M | M | Keep 3–5 routes, on rails |
| Horses | L | M; overlaps the Chariot | Cut from v1 |
| Memory of past Fools | M for the file and tests, L for the roads | About 0 for first-time players; most players finish once | Keep the carving, bone and fire; cut the roads |
| The dual 2D/3D form | XL | 0 | Pick one |

**How much of the stages and seasons a player sees:**
- Day 40 after a release is 16 h of play; day 15 is 6 h.
- A 20 h run is about 50 clock days. With releases spread evenly, only the first 4 or so of 20 releases reach their day-40 stage before MQ21. In a 30 h run, about 9 do.
- The 28-day year is 11.2 h of play. Death is usually unbound mid-game, so most players see one to three seasons.

**The climate solver, run headless** (climate.js, 3,000 cells, the test page's draft placement):
- Under the locked sky, the Bower sits at 45 °C, "scorched", against world.md:34's "never scorched".
- Once the world spins (at equinox), the mid-latitudes freeze: Bastion −5 °C, Assize −15 °C, Spire −28 °C. That contradicts world.md:131's "the extremes ease".
- Between the ±8° solstices, 13 of 19 surface regions swing by more than 30 °C and flip biome every 14 days. The cause is that the solver treats each season as an instant equilibrium, with no seasonal thermal mass.
- technical.md:65-67 makes the bake fail on a breach, so as specified the pipeline fails for most regions. This is tuning, not physics, but the solver is a long way from being a source of baked tables.

**Where systems multiply:**
1. **Travel.** Sail × real wind × season × weather seed × relief × old roads means every route's travel time varies with world state. So "almost boring but balanced" can't be tuned once; it has to be tuned per state.
2. **Timing.** Sky (8 combinations × 6 orders) × palls × the encounter clock-hold × the noon gate × rest wake times. This is now consistent, but it is where most of rounds 6–8 went.
3. **Order.** 2^20 bound/unbound sets (about 786k legal, since Judgement needs Death) × the 2 branch pairs.
4. **Firsts.** Climate events × stages × life beats × witnessed/heard means every "first" is written twice.

**What a tester would have to cover, for one key scene:**
- Its own flags (about 3, so 8 states) × day/twilight/night here (3) × season (5) × CONFESSED (2) × stage (4) = 960 combinations.
- Pairwise covering arrays cut that to about 40 cases per scene, roughly 5k across the ~120 main-quest cut scenes.
- A headless harness can run that; humans can't. Humans can playtest feel on only a handful.

**OPTIONS** (simpler versions; twist, endings and card meanings untouched):
- **One form.** Lean: 3D, but only if T1 passes. Archive the other form's section rather than maintaining it.
- **Climate:** authored per-region curves (bound / Sun-free × 4 seasons, about 6 numbers each, about 1k numbers in all).
  - Climate events become scheduled aftermaths of the release stamps ("the Mere's ice goes out N days after the Sun"). They stay order-independent, derived, and never a flag.
  - Drop the stepped regional model and the bake gate. Keep the solver as a dev visualiser.
- **Wind:** one authored prevailing wind per region × weather state, plus gust noise, driving shaders. The tableau rule becomes a material flag (held means no wind response).
- **Stages:** two, at days 3 and 10, mostly prop and NPC swaps. Witnessed vs heard only for the three sky releases and the unbindings themselves.
- **Water:**
  - rivers as spline currents rather than flow maps computed from the terrain;
  - the sail as a downwind speed bonus along the regional wind;
  - world boats as passage on rails;
  - the float as the coracle's drift mode.
- **Dancer:** four fixed movements. Each still-bound office adds one signature flourish (an attack or an arena tell) instead of its own arena change. That keeps "imbued, never a copy" and keeps the Early Shuffle.
- **Cut scenes:** stage most of the ~120 as Querent-narrated storybook tableaux with a small gesture library, and keep full acting for the unbindings. This is the design's biggest animation lever, and it fits the tone.
- **Defer:** seasonal Callings, worked passage, and most body-weather clips (keep breath fog and the shiver), plus tides beyond one or two sites. **Cut** horses from v1 (ruling E.6 below).

**DISAGREE:**
- A.10: the day-40 stage is mostly unseen.
- A.11–A.12: the stepped model and the baked tables.
- B.1: keep the look, drop "by physics".
- D.12: cut the old roads. That also resolves the D.12 / D.13 conflict at world.md:725-729.
- F.2 / F.4: no-cap sailing and flow maps.
- E.6: cut horses outright rather than defer them.
- The Dancer ruling of 2026-11-21 (arcana.md:565-570).

## Q3. Is the canon itself in shape to build from?

**ASSESSMENT:** Yes for writing; no for production.
- The canon is internally consistent now: round 8b found only nits.
- But it is consistent about things nobody has measured. 26 of the 148 TBD lines wait on "the (globe) prototype", and that prototype does not exist as a game.

**WHY: decisions that block building now:**
1. **Form** (GDD.md §Theme). It blocks the engine, the art pipeline, the camera, combat feel and the side-view list, and it doubles every doc edit.
2. **Topology and scale.** True sphere, bent continent, or region scenes (my r2 options i–iv; Fable's G1–G4) has not been ruled; world.md:18 calls it "unproven". The same goes for radius, on-foot speed and land area. This blocks terrain, streaming, every greybox and the travel targets.
3. **The character bar.** What "bespoke" means in polygons, textures and style, and who makes it. This blocks all character production.
4. **Customisation scope** (characters.md:18-21). It blocks the Fool's rig, the Dancer's look and the memory schema. The council's r1 lean (an authored Fool plus outfits) settles it cheaply.

**Decisions that block per region** (resolve before that region's greybox):
- latitude and band (world.md:31-41);
- tableau subjects and extent (10 "*Tableau:* TBD" lines in §Regions);
- whether its pall drifts;
- its tide site, if any;
- its Calling data.

**Decisions that can wait:**
- moon distance, size and month; eclipse seasons; polar light; red-hour length; the sun tide;
- wake numbers and tells;
- how the float is acquired; the sail's mast;
- everything about horses; prices; seasonal Callings;
- how roads are stored; older runs in the memory file;
- Glare vs Rime; why the next deal stalls; the Bindle crafting note;
- Triumph and Overturn both sitting in the Past slot (arcana.md:586-588).

**Tensions nobody has logged yet:**
- Travel targets vs the ground the team can fill vs the horizon (Q1).
- The solver's output vs the climate canon vs the rule that the bake fails on a breach (Q2).
- "No speed cap" sailing (combat.md:228) vs the Chariot as the turning point. Physics keeps a downwind coracle below wind speed, but a storm-driven wind model makes it a tuning hazard.

**Docs ahead of code is now a cost as well as an asset.** One ruling set touched about 70 files. Each later change ripples further, and quest staging written against an undecided form and scale will be rewritten.

**OPTIONS:** Lean: **a canon freeze.** No new systems canon until T1–T3 report back. Resolve blockers 1–4 from test results, not from council rounds. Dialogue and side-quest writing, which don't depend on the form, can continue.

**DISAGREE:** With the process, not the rulings. Nine council rounds on sky and wind before any engine test is the wrong order; GDD.md:266 already ties timeboxes to M1.

## Q4. How do we test it?

**ASSESSMENT:** Four experiments answer the director's question. Three of them need almost no new canon, and T1 is the go/no-go.

### T1: Two Arcana, end to end, without the director's hands (go/no-go)

- **Which bosses:**
  - Death/Mortimer: a pure duel, so the result is all animation and feel.
  - Justice: humanoid, with a distinct silhouette and a prop mechanic.
- **Pipeline (agents only):**
  1. Concept sheets.
  2. Image-to-3D or kitbash.
  3. Retopo, UV and texture.
  4. Auto-rig.
  5. About 25 clips per boss: library or video mocap, retargeted, then keyframed.
  6. An in-engine duel greybox against the stand-in Fool.
- **Also in scope:** three Minor NPCs from one kit, and one Calling loop.
- **The director only reviews.** Log director hours, agent-days and the number of rounds.
- **Pass:**
  - both bosses reach "first-pass production" by the director's eye and pass the art bible's fill-black silhouette test (art-bible.md:65);
  - they read as one style with each other and with the Fool sheet;
  - two outside players can read the telegraphs;
  - it all takes ≤ 6 weeks of calendar time and ≤ 15 director hours.
- **Fail** means the bespoke-3D rule is out of this team's reach. The choice is then 2D, a stylised low-detail 3D, or a contract artist.
- **Timebox:** 6 weeks.
- **Unlocks:** the form, the character bar, and a real per-boss cost to multiply by 21.

### T2: Walk the globe (browser, agents only)

- **Build:** extend concepts/index.html with an eye-height capsule on the sphere, over a noise heightfield, under the existing sky.
  - Three radii: about 1.5, 3 and 5 km.
  - Two speeds: 1.5 and 4.5 m/s.
  - One bent-flat variant.
  - The director walks one draft neighbour leg at each setting.
- **Same week, headless:**
  - (a) golden sky vectors for all 6 release orders and all 8 combinations, which can be produced now;
  - (b) a placement optimiser that satisfies the ruled bands;
  - (c) authored climate curves, checked against canon, in place of the solver.
- **Pass:**
  - the director picks a radius, speed and topology where a 10–15-minute leg feels "almost boring but balanced";
  - the Axis and the vistas read;
  - the implied land area is no more than T1's rates say the team can fill.
- **Timebox:** 1–2 weeks, about 2 director hours.
- **Unlocks:** blocker 2, the content budget, and whether the solver survives at all.

### T3: The Bower feel slice (engine; the fun test)

- **Build:** a region chunk of about 2 × 2 km, with stand-in characters.
  - A 12-minute walk in from the Prestige edge, with three authored beats: a carter, a Blank skirmish, a vista.
  - The Empress's held harvest as a tableau. Wheat moves in authored wind; the wake parts it; held figures spring back.
  - One Farmhand shift whose row regrows behind you.
- **Pass, with 5 or more outside human testers** (not the director, not agents):
  - median ≥ 4/5 for "pleasant, not tedious" on the walk, with at most one asking for fast travel;
  - at least 4 of 5 spot "what's strange here" unprompted;
  - at least 3 of 5 take a second shift by choice.
- **Timebox:** 4–6 weeks, after T1 and T2.
- **Unlocks:** the travel targets, how simple the wind can be, whether the Callings pillar holds, and whether the wake earns its keep.

### T4: Order-independence harness (headless, in parallel, 1 week)

- **Build:** encode the world-state matrix, each quest's `requires`/`fires`, and the variant tags. Run 10k random legal orders, plus pairwise arrays over sky × season × CONFESSED × memory.
- **Pass:** every reachable state of every scene resolves to a written variant or a convergence line.
- **Unlocks:** a real count of the variant debt.

**Order: T1 first.** It is the only test that can say RETHINK, it has the longest lead time, and its answer (form and character bar) decides what T2 and T3 build. T2 and T4 run alongside it, since they cost agent time, not director time. T3 comes last because it needs the form and the scale.

**DISAGREE:** None with the rulings. But "TBD at the globe prototype" has to mean T2 and T3 with pass criteria, not more canon.

## Q5. Verdict and next step

**ASSESSMENT: GO WITH CUTS, gated on T1.**

The heart of the game is sound, and much of it suits an AI team: 21 card-defended encounters, a world that answers back, the Reading, the twist. The design as written is not doable by this team. Its critical path (art, animation, cut scenes) is where the team is weakest, and its newest layer adds simulation that no player will feel.

**Tomorrow:**
1. Freeze new systems canon.
2. Start T1 on Death and Justice, with a six-week timebox and a log of director hours.
3. Have agents start T2 and T4 the same day.
4. Line up five outside playtesters for T3.
5. Decide the form and the scale from T1 and T2, then apply the five cuts below in one canon pass.

If T1 fails, rethink the medium (2D, stylised 3D, or a contract artist), not the game.

**DISAGREE:** None beyond the items above.

---

**ONE-LINE VERDICT:** GO WITH CUTS. Not as written, and only if a two-boss art test passes within six weeks; if it fails, rethink the medium, not the game.

**TOP 5 CUTS OR SIMPLIFICATIONS:**
1. One form, chosen by T1. Stop maintaining the other.
2. Climate solver and the stepped regional model → authored per-region climate curves, with climate events as scheduled aftermaths of the release stamps.
3. Physics wind, flow-map rivers, no-cap sailing and old roads → authored regional wind driving shaders, spline currents, and a downwind sail bonus. The old roads are cut.
4. Most of the ~120 main-quest cut scenes → Querent-narrated storybook tableaux, with full acting only at the unbindings.
5. The Dancer's 20 imbued phases → four movements plus one flourish per still-bound office. Also cut horses from v1, and move the aftermath stages to days 3 and 10.

**TOP 3 TESTS:**
1. **T1**, the two-Arcana art and animation pipeline: 6 weeks, go/no-go.
2. **T2**, walk the globe in the browser, settling scale, topology and climate curves: 1–2 weeks, in parallel with T1.
3. **T3**, the Bower feel slice with 5+ outside testers: 4–6 weeks, after T1 and T2.

**TOP 3 RISKS:**
1. **Character art and animation volume,** with no artist and the agent sculpting ceiling already hit: about 25 bespoke rigs, 500–850 boss clips, and about 120 cut scenes.
2. **Never converging.** The director is the serial bottleneck, canon keeps running ahead of tests, and the form has flipped twice in four months.
3. **World scale.** Depending on the Fool's speed, the ruled travel times imply 37–750 km² of surface, against the 15–30 km² this team can fill. Any true sphere of that size has a horizon of only about 100–150 m.
