SEAT: GPT-6 (Codex)

Read-only assessment of the working tree on `docs/consistency-fixes`; `godot/` changes excluded. I ran small, in-memory Node checks; no files were changed.

**Q1. Is it doable, as written, by this team?**

**ASSESSMENT:** Not as a credible production commitment today. The core game is technically feasible. The complete specification assumes an art, animation, tuning and acceptance throughput this team has not demonstrated.

The inventory is substantially larger than “21 bosses”:

| Area | Current obligation / planning magnitude |
|---|---|
| World | 22 regions, shared architecture plus 22 signature kits; bound/unbound presentation, additional terrain changes and seasonal aftermath |
| Encounters | 3 S, 13 M, 5 L encounters; **up to 20 additional Dancer office phases**, then the final duel |
| Quests | 22 main scripts; **69 side-quest files**, of which 68 are outlines and one is scripted. The slate’s 63 excludes additional quests |
| Narrative staging | Main scripts contain 224 location-scene headings, 81 cutscene headings and 78 choice-dialogue headings—not necessarily separate assets, but substantial staging |
| Population | 115 recurring/regional cast entries, including groups and families: order **100 named identities**, beyond the Arcana, plus ambient crowds |
| Abilities | 60 base Trump effects, 120 upright/reversed expressions; 8–10 staff heads; companion commands and traversal |
| Everyday life | 20 Calling roles using five loop archetypes, plus Pip herding; outfits, state variants and seasonal dressing |
| Art allowance | Roughly 300–600 environment/prop assets and 400–800 character clips/variants, assuming disciplined reuse; estimates, not existing manifests |
| Audio | 21 Arcana motifs plus the journey theme, roughly 44 ambience states, 21 release stingers, hundreds of effects/murmurs, full Querent VO and Arcana key lines |

The encounter tiers and extra finale are explicit in [arcana.md:57](/home/betty/Projects/tarrock/docs/design/arcana.md:57) and [MQ21:235](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:235). Audio is a production discipline, not a final asset-generation pass: [art-audio.md:308](/home/betty/Projects/tarrock/docs/design/art-audio.md:308).

A defensible **planning envelope**, assuming full-time director involvement and a functioning asset pipeline:

- Encounter-region packages: 3 small × 2–4 weeks, 13 medium × 4–8, 5 large × 8–16 = **98–196 accepted production weeks**, including their local art and staging.
- Shared systems/pipeline: **20–40 weeks**.
- Side content and remaining population: **20–40 weeks**.
- Integration, accessibility, performance and whole-game polish: **30–60 weeks**.

That is approximately **40–80 director-led production months**, not 40–80 agent subscription months. Some work overlaps; review, revision and playtesting remain serial. These are assumptions to replace with measured throughput, not a delivery forecast.

**Single hardest thing:** establishing a repeatable pipeline from bespoke character design to good animation and a satisfying encounter. Wicke, Mortimer, the Emperor and the Chariot demand different performance and interaction skills. The Emperor alone couples moving-body traversal, collision, camera and combat.

**Most likely project killer:** expanding commitments faster than the director can accept finished work. “Ship later” supplies no stopping rule.

AI staffing helps with data plumbing, test generation, tools, migrations, repetitive content integration and consistency searches. It does not multiply the director’s taste or provide independent evidence that combat, humor, animation or quiet travel works.

3D buys reusable rigs and camera-independent assets but adds camera, collision, deformation and performance work. 2D removes some of that, but bespoke directional animation is substantial: **20 bosses × 10 actions × 4 directions × 8 frames = 6,400 frames**, before the Fool, Pip or transitions. That is an output count, not 6,400 independently painted pictures.

**WHY:** The full-game and bespoke-quality commitments are explicit in [GDD:67](/home/betty/Projects/tarrock/docs/GDD.md:67). Unity has useful foundations and the Cliff, but its animation manifest still identifies the combat set as unimplemented: [manifest:105](/home/betty/Projects/tarrock/docs/design/3d-models-inwork/fool-animation-manifest.md:105).

**OPTIONS:** **LEAN:** retain all 21 Arcana in smaller authored regions; prove one production pipeline before scheduling the remaining twenty. Otherwise accept a multi-year research project with no defensible completion date.

**DISAGREE:** [GDD:75](/home/betty/Projects/tarrock/docs/GDD.md:75): headcount and asset production remain constraints even when agents implement code. Unlimited iteration does not establish feasibility.

**Q2. Is it too complicated?**

**ASSESSMENT:** Yes, in its supporting systems. The central complexity—free encounter order, meaningful releases and the Reading—earns its place. Several supporting simulations duplicate player-visible results obtainable through authored presentation.

Ranked by **player value relative to production effort**; cost includes content and validation, not just code:

| Rank | System | Cost | What the player feels / recommendation |
|---:|---|---|---|
| 1 | Reading and ending styling | Low–medium | Their journey remembered. **Keep** |
| 2 | 21 encounters and releases | Very high | The product itself. **Keep; shrink surrounding regions** |
| 3 | Callings | Medium | A credible reason to stay. Keep five archetypes; stage rollout |
| 4 | Sky/spin/orbit | Medium | First sunset, moving moon, seasons. Keep analytic sky |
| 5 | Renown | Medium | Recognition and cultural differences. Keep simple tiers and sparse reactions |
| 6 | Fool’s wake | Low–medium if visual | Personal contact with stasis. Prototype selective shader/animation responses |
| 7 | Passage | Medium | Companionship and changing scenery. Start with one authored ferry/cart route |
| 8 | Past-Fool memory | Medium | Strong second-playthrough recognition. Keep carving and Dancer appearance |
| 9 | Water kit | High | Pleasant alternatives to walking. Swim + paddle coracle first |
| 10 | Time-reward stages/events | High content cost | Rewarding revisits, often unseen. Select a few consequential aftermaths |
| 11 | Climate model/baked tables | Medium technically; high integration | Thaw and seasonal mood. Small regional state model suffices |
| 12 | Horses | High | Fills a possibly nonexistent travel gap. Defer as already ruled |
| 13 | Physically coupled wind | High | Mostly coherent motion; sailing adds consequences. Use authored regional fields |
| 14 | Maintaining both forms | Very high | No shipping-player benefit. End after the form experiment |

The Reading is already sensibly bounded: **57 reachable recital entries**, rather than a separately written ending for every ordering ([MQ21:1019](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:1019)). That is worthwhile complexity.

The multiplication is elsewhere:

- Twenty pre-finale releases permit up to **1,048,576 subsets** and **20! ≈ 2.43 × 10¹⁸ sequences**, before applying the two encounter gates. Exhaustive playtesting is impossible.
- There are **380 directed pair-precedence cases**. These are assertions to cover, not 380 required full playthroughs.
- Three occupied Trump slots permit **20 × 19 × 18 × 2³ = 54,720 loadouts**, before staff heads and difficulty settings.
- An illustrative traversal screening matrix—6 sky-release orders × 4 seasonal snapshots × 3 light bands × 2 river maps × 4 water modes × 3 memory fixtures × rest/play-through—already contains **3,456 cases per site**. Some collapse or are irrelevant; others require additional save/load boundaries.

Plausible failure paths include a rest crossing a thaw threshold while a character stands on ice; an unloaded region missing an aftermath; a sailing arrival bypassing the Mirrormarsh refusal; and renamed art IDs breaking the previous Fool’s appearance.

A particularly avoidable coupling is **old roads → wind → sailing**, while memory is required to leave sailing unchanged. The docs recognize the conflict: [world.md:722](/home/betty/Projects/tarrock/docs/design/world.md:722). Remove that coupling.

The timing also needs evidence. Day 3/15/40 aftermaths arrive after **1.2/6/16 active hours following each release**, excluding rests and clock holds. Late-game day-40 content will commonly require deliberate waiting or post-finale Refusal play. Twenty 10–15-minute walking crossings consume **3⅓–5 hours**, before detours; Chariot travel can reduce this, but the baseline needs testing.

**WHY:** These obligations are specified in [world.md:615](/home/betty/Projects/tarrock/docs/design/world.md:615), [combat.md:211](/home/betty/Projects/tarrock/docs/design/combat.md:211) and [progression.md:46](/home/betty/Projects/tarrock/docs/design/progression.md:46).

**OPTIONS:** **LEAN:** drop wind inheritance; defer horses, float, sail, player-operated world boats and universal seasonal aftermaths. Use gravity-consistent baked currents and authored wind. Keep all card meanings, but replace twenty full Dancer office phases with remaining-office motifs composed into at most three rounds before the duel.

**DISAGREE:** “Support every water option” and “no trimmed phases” are expensive mandates without demonstrated payoff. Also reject the Anti-Fool’s claimed automatic self-balancing: shop passives, revival effects and burdens do not become fair enemy abilities merely through copying ([MQ18:449](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:449)).

**Q3. Is the canon in shape to build from?**

**ASSESSMENT:** It supports targeted prototypes. It does not yet support handing out production briefs for the whole game.

The ledger’s “148 TBDs” are **148 added lines containing TBD markers**, including repeated references—not 148 independent blocking decisions ([ledger:1646](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/orchestrator-ledger.md:1646)). Round 8b’s high scores concern consistency fixes, not implementation readiness.

**Block production expansion now:**

1. **Form, engine and usable rendering path.** A browser globe cannot decide whether third-person combat or directional sprite production works.
2. **World scale and authoritative route graph.** The old adjacency remains binding while several borders conflict with new climate placements ([world.md:105](/home/betty/Projects/tarrock/docs/design/world.md:105)).
3. **The 3D player contract:** camera, Focus, dodge, launchers and traversal interactions remain partly undecided ([combat.md:512](/home/betty/Projects/tarrock/docs/design/combat.md:512)).
4. **Production scope:** side-quest subset, NPC/outfit customization, animation reuse and viable voice/music sourcing.
5. **For the pilot region:** identify exactly what is held, what responds to weather, and what changes at release.

**Resolve before the affected implementation, not before all work:**

- MQ00’s dig now yields a bone; its shipped quest graphs still connect the dig to the keepsake ([MQ00:444](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:444)).
- Sun release occurs at noon, but Daybreak is handed over around six real minutes later. Leaving, saving and returning need an explicit reward transaction ([MQ19:686](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:686)).
- MQ20 still owes its pre-Death visit, early-Act-I version and a resolution of the waiting souls’ chronology ([MQ20:798](/home/betty/Projects/tarrock/docs/quests/main/MQ20-the-last-trumpet.md:798)).
- Anti-Fool enemy-compatible effects and early-finale checkpointing need contracts.

**Can wait:** exact wages, wake radius, individual barks, carving techniques, optional tide sites, most seasonal dressing and final recital wording.

**WHY:** Routing documents themselves disagree: [README:28](/home/betty/Projects/tarrock/docs/README.md:28) still calls Godot shipping and Unity historical; [technical.md:17](/home/betty/Projects/tarrock/docs/design/technical.md:17) names neither as the target. CLAUDE says both consume `shared/`; technical.md says Godot does not. These are actionable briefing hazards, though not game-design failures.

**OPTIONS:** **LEAN:** freeze new canon, maintain a short decision queue tied to the next executable experiment, and explicitly label production requirements versus deferred candidates.

**DISAGREE:** Neither “finish all TBDs first” nor “the globe chooses the engine” is a sound build strategy.

**Q4. How do we test it?**

**ASSESSMENT:** Run small experiments with rejection criteria. My checks already demonstrate why.

Using the browser’s **source-default placement**, not any browser-saved layout:

- A 3,000-cell climate solve took approximately **0.28–0.32 seconds**; Node RSS was approximately **63 MiB** in this environment.
- The bound Bower sampled **45.2°C, scorched**, contradicting its required identity. The source placement is explicitly noncanonical.
- Executing the existing sky-step code with minimal vector scaffolding produced an **8° Moon jump** when released at clock noon seven days after Death. The orbit initialization projects away its vertical component ([index.html:487](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:487)).
- Moisture transport does not read the wind field; thaw is a fixed six-day interpolation ([climate.js:77](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:77), [index.html:462](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:462)).

These are useful prototype findings, not grounds to abandon the premise.

**OPTIONS — ordered experiments, LEAN:**

1. **Globe contract check — two working days.**  
   Build a headless harness around the existing browser maths; inspect candidate placements in the browser. Cover six release orders, eight bound/free combinations, equinox/solstice releases, light bands and proposed road lengths.  
   **Pass:** release discontinuities below an agreed visual tolerance, suggested 0.1°; required regional identities survive the tested states; every proposed adjacency has an explicit route or proposed revision.  
   **Unlocks:** a provisional map and sky contract. It cannot validate travel pleasure, local wind or combat. **Run first because it cheaply exposes contradictions before terrain production; stop after two days.**

2. **Thirty-minute engine feel slice — ten working days.**  
   Use Unity first, reflecting the director’s preference. Build one route, a held tableau with moving air and optional wake, one Stagehand shift, a simple fight and visible release. Compare a 10–15-minute travel version against a 3–5-minute version.  
   **Pass:** on the actual display/rendering path, three stable 30-minute runs; an agreed baseline such as 720p/30 fps without exhausting 16 GB RAM. Of five fresh players, four understand the held/free contrast unaided; three voluntarily continue the Calling; the long walk earns a specific positive preference rather than mere tolerance.  
   **Fail consequence:** shorten travel, simplify the tableau presentation or reconsider the form.  
   **Unlocks:** camera, movement, pacing and whether “staying” is appealing. A GPU-less server cannot supply this evidence.

3. **Art-and-animation throughput trial — ten working days.**  
   Freeze the hero stand-in. Produce two contrasting character packages—Wicke and Mortimer—with six representative clips each, imported into the selected engine. Make the second package from the same production brief in a separate batch.  
   **Pass:** both match the approved style at gameplay distance; all clips survive transitions, contacts and retargeting; acceptance takes no more than two revision cycles and eight director-hours per package. Log every rejected attempt.  
   **Fail consequence:** simplify visual execution, permit more technical reuse, or acknowledge missing craft capacity.  
   **Unlocks:** the first evidence-based forecast for 21 bespoke characters. Beautiful still renders do not pass.

4. **State and save torture test — five working days.**  
   Build a headless state model for all release IDs, plus a small engine water/threshold fixture. Exercise random legal orders, rests, save/reload, unloaded regions, memory corruption and interrupted completion.  
   **Pass:** no duplicate rewards/events, identical rest-versus-play outcomes, no inaccessible required route, memory cannot change gameplay. Use the 380 precedence assertions where relevant.  
   **Unlocks:** architecture suitable for adding content. This proves contracts, not all final encounters.

5. **Hard-encounter feasibility spike — ten working days.**  
   Greybox one moving Emperor limb with climbing and attacks; separately test a representative Dancer sequence and its projected early-run duration.  
   **Pass:** players can read, climb and recover without camera/collision failures; the early finale fits an explicit endurance/checkpoint budget.  
   **Unlocks:** whether the L-tier encounters need staged traversal or reduced finale structure.

**WHY:** Existing tests demonstrate useful foundations, but cannot certify these experiences. Five fresh players require modest recruitment; without them, label fun unvalidated rather than substituting agent approval.

**DISAGREE:** More canon is not the next experiment. Nor is a full climate simulator.

**Q5. Verdict and tomorrow’s action**

**ASSESSMENT:** **GO WITH CUTS**, conditional on the experiments—not approval of the current specification.

**WHY:** The tarot structure, personal unbindings and ending are coherent enough to preserve. The missing evidence concerns production throughput and play, while optional simulation commitments are already creating additional interfaces and content obligations.

**OPTIONS:** **LEAN:** tomorrow, freeze additions, nominate Unity/3D as the provisional experiment target, and run the two-day globe contract check. Then fund the feel and art trials with director time. Keep all 21 Arcana, the twist and three endings; shrink regions, select side content, simplify transport and remove wind inheritance. Reforecast only from accepted work.

**DISAGREE:** “Iterated until polished” is a quality ambition, not a schedule or a reason to retain every system.

**ONE-LINE VERDICT:** **GO WITH CUTS: preserve the complete tarot journey; prove the production pipeline before committing to the complete world simulation.**

**TOP 5 CUTS OR SIMPLIFICATIONS**

1. One production form and engine after the trial.
2. Drop past-road wind inheritance; keep visible keepsakes and the previous Dancer.
3. Swim and paddle first; defer sail, float, horses and broader boat control.
4. Replace universal late aftermaths and 69-side-quest expectations with a selected shipping set.
5. Simplify Dancer office phases and define fair Anti-Fool mappings; retain every card’s meaning.

**TOP 3 TESTS, IN ORDER**

1. Two-day globe placement and continuity check.
2. Engine travel/tableau/Calling feel slice.
3. Measured character-and-animation production trial.

**TOP 3 RISKS**

1. Bespoke art and animation throughput never reaches the required quality.
2. Scope additions overwhelm the single director’s acceptance capacity.
3. Individually correct systems combine into tedious travel, brittle progression or unfair combat.