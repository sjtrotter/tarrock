SEAT: GPT-6 (Codex)

**Q1 — Is it doable, as written, by this team?**

**ASSESSMENT:** **Not as a credible production commitment today.** A smaller, single-form Tarrock is plausible. The complete specification depends on art, animation, encounter production and human review rates this team has not demonstrated.

The hardest thing is **producing consistently expressive, readable animation and combat across 21 bespoke encounters**. The likeliest project killer is **the director becoming the permanent bottleneck for visual correction, tuning and playtesting while scope continues growing**.

**WHY:** The working tree contains substantially more than “21 bosses”:

| Area | Actual scope / planning magnitude |
|---|---|
| World | 22 regions, shared scenery plus distinct architecture, landmarks and transformations. Assuming 15–30 signature assets per region plus a common kit: approximately **400–800 environment assets**. |
| Encounters | **21 Arcana**, including five L-tier setpieces, plus **up to 20 separately authored Dancer office phases**. Qualifying bouts and approach challenges add more. |
| Quests | **22 main scripts; 69 side-quest files**, comprising 63 regional premises and six additional quests. The shipping side subset remains undecided. |
| Characters | **95 entries after the regional NPC heading**, several containing pairs or groups, plus recurring characters, Courts and Arcana: clearly **over 100 named roles**, before crowds. Modular NPC art can reduce model count. |
| Powers | **20 Trumps × three slots × two orientations = 120 effect expressions**, plus staff heads, Pip commands and contextual traversal. |
| Animation | Planning estimate: **400–800 clips/overlays/interactions** across player, bosses, companion, crowds, enemies and transport. The Fool manifest already has 55 bold table rows; several contain multiple motions. |
| Cards/UI | 22 Major illustrations with reversed/incomplete treatments, Minor collectibles, manuscript UI and Almanack pages. |
| Audio | 21 motifs with bound/unbound treatments, approximately 44 regional ambience configurations, 21 unbinding stingers, hundreds of sound assets, voiced Querent, Arcana key lines and cardspeak. |

The encounter index names the expensive work: Aldric’s climbable colossus, Cassian’s moving procession, Balen’s collapse, Aurel’s shadow duel, and the Dancer. The finale’s additional phases explicitly **cannot reuse the original bosses’ movesets**. ([arcana.md:57](/home/betty/Projects/tarrock/docs/design/arcana.md:57), [MQ21:235](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:235))

For scheduling, I would initially reserve **50–100 coordinated team-months** for the full 3D specification. Here, a month means roughly 20 working days of this director-and-agents setup, not one agent running continuously. The arithmetic assumes:

- 22 regions × 2–4 weeks: roughly 11–22 months.
- 21 encounters × 3–6 weeks: roughly 16–32 months.
- Twenty additional office phases: roughly 3–8 months.
- Foundations, side content, NPC reactivity, audio and whole-game verification: another 20–40 months.

These are **planning assumptions, not measured velocity**; work overlaps, while failed pipelines and repeated redesign can exceed the range. The cut version below might reduce that envelope to **30–60 months**. Unlimited iteration does not supply a completion date. ([GDD.md:86](/home/betty/Projects/tarrock/docs/GDD.md:86))

**2D is not automatically cheaper.** It reduces camera, terrain and rigging problems, but shifts effort into directional consistency and frame cleanup. Illustratively, 500 motions × 4–8 views × eight frames means **16,000–32,000 reviewed sprite frames**. Rigged 3D avoids drawing every view but requires deformation, contact, blending and camera work.

AI staffing helps with scaffolding, data conversion, tooling, tests and generating alternatives. It helps much less with selecting a coherent visual language, repairing temporal animation, judging weight and timing, or experiencing a first playthrough’s fatigue. More agents also produce more material requiring acceptance.

**OPTIONS:** **Lean:** compact 3D regions, one production pipeline, all 21 card encounters and three endings; earn expansion through measured output.

**DISAGREE:** GDD §Scope says coherence and iteration replace headcount or asset-budget constraints. They remain **labour constraints**, concentrated in one human.

---

**Q2 — Is it too complicated?**

**ASSESSMENT:** **Yes, in aggregate.** Several individually reasonable systems compete to express the same idea: the world waking and becoming worth staying in.

**WHY:** Rough production-cost ranking, highest first. Value means what players can perceive.

| System | Cost versus felt value | Recommendation |
|---|---|---|
| Two-form development/parity | Very high duplicated implementation and validation; no additional value in a one-form release | Choose one. Keeping reference docs is cheap; maintaining executable parity is expensive. |
| 21 encounters | Very high / very high | Keep; make regions smaller around them. |
| Full water kit | Very high / medium | Swimming + paddle coracle first; postpone float, sailing and controllable world boats. |
| Terrain/climate-driven wind + wake | High for transport/local wind; low–medium for shader wake / strong tableau contrast | Author wind fields; prototype the wake cheaply. |
| Twenty Callings | High content cost / potentially high emotional value | Five loops first; expand only after voluntary replay evidence. |
| Aftermath stages + climate events | High authoring/QA cost / uneven visibility | A few named transformations and life beats. |
| Climate model and baked tables | Modest numerical runtime; high integration/content cost / mostly indirect | Keep baking; simplify regional state and thresholds. |
| Horses | Medium–high / uncertain marginal value beside coracle, passage and Chariot | Defer as already ruled. |
| Sky/spin/orbit | Medium / high: sunset, moving moon and seasons are legible rewards | Keep analytic sky. |
| Past-Fool memory | Low–medium for appearance/carving; high with road-dependent wind / touching but replay-dependent | Keep keepsake and Dancer appearance; drop road-to-wind coupling. |
| Passage | Medium; higher with moving workspaces / medium | One authored ferry/carter route first. |
| Renown | Low–medium machinery, substantial bark content / medium | Keep four suits; limit consequences initially. |
| Reading/ending styling | Low–medium / high personal payoff | Keep. The recital is **57 reachable cells**, not thousands of endings. |

([MQ21:436](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:436))

The **Pocket Spread is an additional major multiplier**. With distinct cards filling three slots, there are:

**20 × 19 × 18 × 2³ = 54,720 full loadouts.**

That is not 54,720 mandatory manual tests. It means balance requires reusable effect contracts, automated interaction checks and selected human coverage. The Anti-Fool and Devil then require player powers—including player-specific utility and revival behaviour—to make sense when controlled by an enemy.

Likewise, twenty pre-finale unbindings produce **1,048,576 raw bound/unbound masks** before gates, and **20! ≈ 2.43 quintillion raw orders**. Exhaustive playthrough testing is impossible; most systems must depend on small, explicit subsets.

A manageable sky regression sample could be six release orders × four seasonal samples × three clock phases × loaded/unloaded × continuous/rest advancement: **288 scenarios, or 6,336 location checks across 22 regions**. Automation can handle that. Human testing must concentrate on what those checks cannot judge.

Concrete multiplication paths:

- Thaw changes terrain presentation while currents, boat collisions, exits and Pip must still work.
- Rest crosses stages, weather and climate thresholds while regions are unloaded.
- Gravity inversion, mount movement and moving platforms meet scene boundaries.
- NPC deaths and departures must preserve unfinished quest threads.
- Old-road memory changes wind, while the spec requires sailing speed to remain unchanged. That adds a second wind contract for an almost invisible effect. ([world.md:722](/home/betty/Projects/tarrock/docs/design/world.md:722))

The temporal content also has an exposure problem: day 3 is **72 minutes**, day 15 **six hours**, and day 40 **sixteen hours after each release**, excluding paused time. Many late releases’ expensive final stages will mainly be reached through resting. ([world.md:620](/home/betty/Projects/tarrock/docs/design/world.md:620))

**OPTIONS:** **Lean:** retain analytic sky, authored transformations, selected Callings, small memory and Reading styling. Defer horses, elaborate water travel, forecasts, seasonal job variants and widespread life beats. Replace twenty bespoke Dancer office phases with a few reusable dance families carrying card-specific motifs.

**DISAGREE:** Physical sailing without a speed cap and road-dependent wind have not earned their integration cost. Neither is necessary to preserve the twist, endings or card meanings.

---

**Q3 — Is the canon in shape to build from?**

**ASSESSMENT:** **Enough for bounded experiments; insufficient for broad production.** Stop treating “docs complete” as the next gate.

**WHY:** The ledger lists **148 TBD-bearing references**, not 148 independent decisions. Many repeat the same unresolved contract. Round 8b largely validated consistency with rulings, which is useful but does not establish feasibility.

Resolve before committing production:

1. **Form and target engine.** The owning technical document leaves both open; the README still labels Godot shipping. A globe viewed from space cannot decide third-person control or animation feasibility. ([technical.md:15](/home/betty/Projects/tarrock/docs/design/technical.md:15), [README.md:28](/home/betty/Projects/tarrock/docs/README.md:28))
2. **3D combat grammar.** Focus, directional dodges and launcher translation remain explicitly undecided. These affect controls, rigs, animation and encounter layout. ([combat.md:512](/home/betty/Projects/tarrock/docs/design/combat.md:512))
3. **Globe-to-scene geography.** Placement is unsettled and several required borders are strained. Decide how discrete region scenes represent travel distances and global location before building connecting terrain. This is not a requirement to build a seamless planet. ([world.md:105](/home/betty/Projects/tarrock/docs/design/world.md:105))
4. **Tableau asset contract.** Give assets explicit held/free/office-effect tags. Decide ordinary NPC cloth behaviour before producing their animation and wind responses.
5. **Reward/time semantics.** MQ19 currently permits leaving during the six-minute sunset before Daybreak is handed over. That must be resolved before implementing possession-based gates. ([MQ19:686](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:686))

There is genuine implementation debt: Unity’s `RegionWind` still treats bound-region wind strength as canonically zero. Existing code therefore demonstrates the previous rule, not the new tableau system. ([RegionWind.cs:37](/home/betty/Projects/tarrock/unity/Assets/_Project/Scripts/Regions/RegionWind.cs:37))

Safe to wait: exact fares, wages, Renown thresholds, individual card Fortune costs, final recital wording, most NPC recurrence choices and unbuilt regions’ detailed staging.

**OPTIONS:** **Lean:** settle contracts only when an experiment needs them; use explicit provisional values elsewhere. Freeze the rest of canon during the tests.

**DISAGREE:** The globe prototype should inform placement and sky mathematics. **Engine choice needs an engine experiment.**

---

**Q4 — How do we test it?**

**ASSESSMENT:** Run these in order, with a fixed stop date and a decision after each. Failed criteria should remove or simplify features.

**WHY:** I ran the existing `climate.js` in memory at its browser resolution of 3,000 cells. Two equilibrium solves took approximately **0.3 seconds each**, with no non-finite temperature/rain outputs or uphill downstream edges in those runs. The numerical workload is affordable.

But the current draft puts the Bower in the solver’s **scorched** class. Its moisture transport also does not consume its wind array; the browser interpolates equilibrium climates over six days. This is a useful advisory model, not demonstrated regional weather transport. ([climate.js:69](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:69), [index.html:354](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:354))

**1. Browser geography and headless sky audit — two working days.**

Build: use the existing globe to place the ruled climate identities and sketch required roads; make a disposable headless sky harness for eight bound/free combinations and six release orders.

Pass: one placement satisfies the Bower/Stillmarsh/Mere/Mirrormarsh identities and required connections, or produces a short list of borders requiring revision. Sun/moon releases preserve position within a declared tolerance; time does not jump. The current browser advances to noon when toggled, so that behaviour cannot become the reference unchanged. ([index.html:588](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:588))

Unlocks: placement constraints, moon parameters and whether the globe needs simplification. **Run first because it is cheap and can invalidate terrain work immediately.** It cannot establish fun or choose 2D versus 3D.

**2. Unity travel/tableau/Calling feel experiment — seven working days.**

Build: one reusable road with 3-, 10- and 15-minute variants, one held banner/person tableau amid moving grass and dust, a wake toggle, and one carry-and-place Calling. Add a playable rendering check on the actual desktop.

Pass: two hour-long sessions without crashes; a declared playable frame-time target met. With five unbriefed human testers, at least three voluntarily choose another long walk and perform three extra Calling shifts after understanding the wage; four can explain what was held and what changed without being taught the distinction. Compare wake on/off blindly.

Failure decisions: shorten travel, simplify/drop wake, or redesign Callings separately. At an assumed 4 m/s, the proposed neighbouring-region journeys imply **2.4–3.6 km walks**; roughly twenty crossings consume **3⅓–5 hours**, before backtracking.

Unlocks: provisional 3D commitment and travel scale. AI agents cannot supply the human preference results.

**3. Art and animation throughput trial — ten working days.**

Build: production-target Wicke and Pip, using approved briefs and the current Fool as the scale/style reference. Deliver humanoid walk/attack/dodge/hit/release and dog walk/sit/dig/lick motions, imported and playing in the same scene. Log generation, repair and director-review time separately.

Pass: coherent silhouettes/materials at gameplay distance; readable actions; no visible contact or looping defects over ten repetitions; reproducible export/reimport; one requested motion revision completed without breaking the set. Cap director correction at **ten hours** for the trial.

Unlocks: measured asset throughput and whether 3D, a simpler style, or rendered-sprite production is credible. If the result still needs continual hand repair, do not multiply the workflow across 21 Arcana.

**4. Combat and state vertical slice — ten working days after the earlier gates.**

Build: greybox MQ01, one Blank, one actual world transformation, and three difficult effect representatives: Manifest’s object handling, Overturn and a revive-class Future. Add debug Sun/Death/Moon releases, one climate threshold and save/rest/unloaded-region paths.

Pass: every scripted path completes; save/reload and rest match continuous advancement within stated tolerances; revive cannot be reset by loading; effects respect terrain and encounter exits. At least four of five unfamiliar players understand the boss tell and Fool’s Chance; at least three request another attempt voluntarily.

Unlocks: permission to build a five-region act and a revised schedule based on **accepted output**, not generated output.

**OPTIONS:** **Lean:** all prototypes disposable except proven contracts and reusable tooling. A GPU-less server can run the headless checks; it does not validate animation, rendered feel or desktop stability.

**DISAGREE:** None with testing first. I disagree with writing further feature canon before these results.

---

**Q5 — Verdict and next step**

**ASSESSMENT:** **GO WITH CUTS**, authorizing experiments rather than the full specification.

**WHY:** The tarot structure, named unbindings, world transformations and personalized ending provide a concrete game. The surrounding simulation and lifestyle breadth currently have neither demonstrated player demand nor a measured production pipeline.

**OPTIONS:** **Lean:** tomorrow, freeze new canon and run the two-day globe audit; prepare the Unity feel scene immediately afterward. Keep all 21 meanings, the twist and three endings. Commit to full production only after the rendering, feel, asset and combat gates pass.

**DISAGREE:** “Iterate until polished” is a quality policy. It cannot substitute for limiting simultaneous commitments.

**ONE-LINE VERDICT:** **GO WITH CUTS: prove a compact 3D Tarrock; do not greenlight the complete written scope.**

**TOP 5 CUTS OR SIMPLIFICATIONS**

1. Choose one form; stop implementing cross-engine parity.
2. Use authored regional climate/wind; remove old-road wind coupling and universal aftermath stages.
3. Start with swimming, paddle coracle and Chariot; defer horses, float and sailing.
4. Limit first production to five Callings and 6–12 selected side quests.
5. Replace twenty unique Dancer office phases with reusable, card-styled dance families.

**TOP 3 TESTS:** Browser geography/sky audit → engine feel experiment → art/animation throughput trial.

**TOP 3 RISKS:** Director review bottleneck; inconsistent animation/encounter feel; interacting powers and world changes exceeding available human playtesting.