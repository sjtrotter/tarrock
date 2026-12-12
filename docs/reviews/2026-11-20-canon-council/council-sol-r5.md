SEAT: GPT-6 (Codex)

**Viable with cuts.** The celestial model strengthens Tarrock; making its simulated climate authoritative would undermine several of its best encounters.

Reviewed the working tree on `docs/consistency-fixes`, the round 3–4 records, and both prototype files. I ran small CPU probes of the supplied JavaScript. I made no changes, used no subagents, and ignored `godot/` changes. Prototype temperatures below describe the code’s output, not validated physical predictions.

**Q1 — Coherence**

**RECOMMENDATION:** Keep the globe and the three releases: **Sun gives days; Death gives the year; Moon gives its independent cycle.** Describe this as celestial machinery held by offices. Resolve the seasonal geometry and define exactly what the Stall preserves before adopting the eyeball climate.

**WHY:**

| Piece | Judgment and evidence |
|---|---|
| **Sun as spin** | Strong card meaning: vitality becomes livable once noon can end. Technically, say it releases **rotation relative to the sun**. A tidally locked world already rotates once per orbit; Death-first therefore involves rotation without days. The prototype explicitly keeps the Noonlands sunward while the year advances. [index.html:476](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:476), [NASA: tidal locking](https://science.nasa.gov/moon/tidal-locking/). |
| **Death as orbit/year** | Defensible: endings, transition, fallow periods and renewal. Mortality must remain the release’s emotional center, rather than becoming an explanation of astronomy. That matches Mortimer’s existing meaning. [characters.md:166](/home/betty/Projects/tarrock/docs/design/characters.md:166), [arcana.md:363](/home/betty/Projects/tarrock/docs/design/arcana.md:363). |
| **Seasons before days** | Coherent within the magical lock: preserve solar longitude while allowing seasonal declination. But this changes “held hour” from an entirely fixed sun vector into a fixed daily position with seasonal movement. “Spring” needs a hemisphere: northern spring is southern autumn. Conveniently, the draft Stillmarsh is southern, so MQ13’s autumn can survive that placement. [world.md:298](/home/betty/Projects/tarrock/docs/design/world.md:298), [MQ13:632](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:632), [USNO: seasons and orbit](https://aa.usno.navy.mil/faq/seasons_orbit). |
| **Small axial tilt** | It directly contradicts “no tilt” and permanent twilight at both poles. With tilt, the Axis receives seasonal polar light and darkness; the Cliff’s permanent dawn describes the initial state. The prototype’s polar readout still says “Sun on the horizon” regardless of actual altitude. [world.md:303](/home/betty/Projects/tarrock/docs/design/world.md:303), [index.html:553](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:553). |
| **Pinned Moon** | Strong fiction and card meaning: reflected light, deceptive fixity, then phases and uncertainty. But **surface-pinned**, **opposite the sun**, and **red** coincide initially; they are not permanent synonyms. Sun-first changes its illumination daily. Death-first moves the solar shadow away seasonally. The glossary currently promises red until Moon-unbinding. [world.md:325](/home/betty/Projects/tarrock/docs/design/world.md:325), [GLOSSARY.md:59](/home/betty/Projects/tarrock/docs/GLOSSARY.md:59). |
| **Daily eclipse** | Compatible with the zero-tilt initial geometry, not an unconditional promise once Death starts tilted seasons. In the supplied code, an 8° tilt produces approximately an 8° miss near solstice and no eclipse under its own threshold. Change “daily” to a seasonal condition, or explicitly choose magical alignment. [world.md:330](/home/betty/Projects/tarrock/docs/design/world.md:330), [index.html:653](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:653). |
| **Tides** | Two lunar bulges plus weaker solar forcing are a sound conceptual starting point. However, Sun-first moves solar forcing even while lunar bulges remain pinned. “No tides until Moon” therefore needs an explicit magical suppression or an intentional omission of solar tides. Actual coastal tides also depend on basins, rather than simply tracking the overhead moon. [index.html:316](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:316), [NOAA: coastal tide timing](https://oceanservice.noaa.gov/facts/moon-tide.html). |

**“Moments, not land” needs a sharper boundary.** Freezing exposed ground under permanent night makes sense. Deriving three centuries of precipitation, moisture transport and glacier runoff while holding the air and water motionless needs further fiction. The solver uses substantial heat redistribution and computes wind and precipitation in its locked state. Existing canon explicitly prohibits autonomous ambient motion in bound regions. [climate.js:57](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:57), [climate.js:69](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:69), [art-audio.md:120](/home/betty/Projects/tarrock/docs/design/art-audio.md:120).

My lean is: **the sun reshaped exposed terrain, while offices preserve specific unfinished living tableaux.** That can protect a held harvest or a reflective pool without declaring whole material classes immune. It needs a few explicit examples and boundaries. Otherwise every contradiction will acquire its own exception.

The eyeball shape is plausible direction, not a unique physical consequence. Heat transport changes the distribution substantially; the living band’s exact position should remain a design choice. [Yang et al., coupled ocean–atmosphere study](https://arxiv.org/abs/1902.02103).

**Regional consequences:**

| Region / quest | What breaks or improves |
|---|---|
| **Noonlands / MQ19** | Scorching improves the oppressive noon and the relief of sunset. A wholly scorched center breaks golden grain, harvest work and the living sunflower arena. The default solver gives approximately **57°C** here. Preserve the held festival as an explicitly sustained tableau, or approve a substantial regional rewrite. [world.md:217](/home/betty/Projects/tarrock/docs/design/world.md:217), [MQ19:147](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:147). |
| **Bower / MQ03** | An equally serious casualty: the default placement becomes approximately **45°C, scorched waste**. Abundance is this card’s encounter, environment and problem. Move it into a viable band or preserve its office-held abundance; do not let biome classification erase the Empress. [MQ03:16](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:16). |
| **Mere / MQ17** | Clear ice could beautifully preserve the doubled star and suspended wishes. Total freezing breaks pouring, jetties over open water, reflected flames and the existing dive quest. Preserve an accessible open pool or spring-fed margin in every legal order. Requiring the Sun to thaw it would add a main-quest prerequisite. [MQ17:41](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:41), [SQ-MERE-01:31](/home/betty/Projects/tarrock/docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:31). |
| **Mirrormarsh / MQ18** | Mirror-ice strengthens the glass, fracture and reflection imagery. It changes mud paths, cold-water setbacks, ripples and Luned’s emergence. Moon-first must still reveal people and resolve the encounter while the region remains climatically cold. Fog lifting cannot automatically imply thaw or dawn. [MQ18:269](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:269), [MQ18:463](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:463), [MQ18:524](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:524). |
| **Dim, Gallowwood, Stillmarsh** | The Dim benefits: persistent frost already belongs to its sketch. Gallowwood’s living canopy and Stillmarsh’s reed-water ferries fare worse on the cold side. Move their terrain centers sunward and use their existing palls to retain dusk. Placement is still open. [MQ09:41](/home/betty/Projects/tarrock/docs/quests/main/MQ09-the-light-on-the-mountain.md:41), [world.md:196](/home/betty/Projects/tarrock/docs/design/world.md:196), [world.md:316](/home/betty/Projects/tarrock/docs/design/world.md:316). |
| **Veil / MQ02** | An icy cloister is possible, but it becomes a new architectural brief. Its bright fixed moon already contradicts the new red-moon geometry; after Moon-unbinding that moon cannot remain nailed there. [MQ02:43](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:43). |
| **Confluence / MQ14** | Meltwater strengthens the hydrology. Uncontrolled thaw or tides threaten the permanently drained delta and cave gate. Their visibility and access must remain authored consequences of Temperance. [world.md:115](/home/betty/Projects/tarrock/docs/design/world.md:115), [MQ14:497](/home/betty/Projects/tarrock/docs/quests/main/MQ14-the-perfect-measure.md:497). |
| **Hollows / Axis** | The default spinning solution makes these roughly **−46°C**. This is a warning about calibration and placement, not a demand for survival mechanics. Do not let freeing the Sun freeze the open finale behind equipment requirements. [world.md:114](/home/betty/Projects/tarrock/docs/design/world.md:114), [combat.md:129](/home/betty/Projects/tarrock/docs/design/combat.md:129). |

**Three staging corrections are already necessary:**

- **MQ17:** Sun-first allows arrival in daylight. The Mere has no canonical pall guaranteeing a night-long vigil. Supply an evening invitation, a voluntary wait, and continuation across daylight. Also fix its claim that other regions have no night before Sun-unbinding; the current world rule says otherwise. [MQ17:486](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:486), [world.md:269](/home/betty/Projects/tarrock/docs/design/world.md:269).
- **MQ18:** distinguish permission to enter from current illumination. `WS_SUN_UNBOUND` does not mean it is presently daylight. Remove the unconditional dawn/morning aftermath. [MQ18:221](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:221).
- **MQ19:** one globe cannot experience one simultaneous sundown. Other places witness sunrise, changing shadows or seasonal polar light. Keep the Noonlands sunset as the centerpiece and make distant reactions local. [MQ19:543](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:543).

**Noon sync needs correction too.** Advancing to noon aligns the solar clock; it does not restore opposition once the Moon has been freed. In a probe with Moon first and Sun one day later, both releases occurred at 12:00, but the Moon was approximately **52° from opposition**. The code preserves its intervening orbit. [index.html:588](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:588).

Further, MQ19 ends in night. Its entire sequence cannot also end at noon without an additional time skip. Align **before the first solar movement**, then let the sunset happen. This explicitly supersedes the current no-jump rule. [world.md:345](/home/betty/Projects/tarrock/docs/design/world.md:345), [MQ19:573](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:573).

**OPTIONS:** **LEAN:** physically informed globe with protected tableaux and selective ice; stricter eyeball world with approved regional rewrites; climate remaining primarily a visual metaphor.

**DISAGREE:** With treating the complete package as mutually consistent already, or allowing simulated biomes to override card meaning.

---

**Q2 — Player legibility**

**RECOMMENDATION:** Teach releases through **one immediate sight, one practical consequence and one later return visit**. Players need to recognize what changed; understanding orbital mechanics should be optional.

**WHY:** Tarrock’s established loop is to read a place’s stasis, release it and experience its answer. That supports observable consequences much more strongly than hidden numerical accuracy. [GDD.md:225](/home/betty/Projects/tarrock/docs/GDD.md:225).

| Rank by payoff per cost | Piece | What the player receives |
|---|---|---|
| **1** | Sun movement, shadows, first sunset | Immediate, universal evidence that days can end. High staging cost, exceptional payoff. |
| **2** | Local palls, motion and sound releasing | Clear ownership: this person’s office held this place. Reuses the existing two-state production strategy. |
| **3** | Stars returning | A powerful sky transformation using a modest shared system. Preserve visibility by local night. |
| **4** | Regional weather tables | Rain, cloud, wind and sound make revisits feel alive. Forecasting earns its cost where it informs travel or an activity. |
| **5** | Moon changing illumination and beginning its cycle | Visible freedom and a useful contrast with its fixed position. Exact orbital explanation is optional. |
| **6** | One or two authored thaw landmarks | A released stream, opening pool or shrinking ice margin makes climate understandable. |
| **7** | Selected tidal shores | Worthwhile when they expose a secret or change a landing. Weak value on coastlines without interaction. |
| **8** | Globe geography and natural navigation | Potentially strong, but only if the camera, routes and landmarks let players recognize the sphere. An orbital diagram alone does not establish this. |
| **9** | Seasonal presentation after Death | Good thematic reinforcement; slower to encounter and expensive if it changes every region’s geometry. |
| **10** | Recurring eclipse variants | Memorable discoveries, but their frequency must preserve their impact. Daily repetition risks making them routine. |
| **11** | Detailed moisture, glacier and runoff simulation | Useful to the director as a placement diagnostic. Mostly invisible to players. |
| **12** | Live global biome/suit recomputation | Little benefit; risks making recognizable places and cultures unstable. |

Two timing facts matter. The prototype defaults to **one day per fifteen seconds**. At the canonical rate, its six-day climate transition takes **144 minutes** without rests. Its default 28-day year takes **11.2 hours**. A satisfying accelerated globe display therefore does not establish satisfying game pacing. [index.html:119](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:119), [world.md:283](/home/betty/Projects/tarrock/docs/design/world.md:283).

For navigation, keep the proposed landmarks but supply roads, distinctive silhouettes, signs, the cloth map and optional assistance. The Axis is unavailable in the southern sky; palls obscure celestial bearings; freeing the bodies changes their usefulness. The falling staff is a charming **choice ritual**, not sufficient navigation.

**OPTIONS:** **LEAN:** visible transformations plus optional Almanack explanation; a small inspectable orrery; extensive mandatory cosmological exposition.

**DISAGREE:** With assuming physical accuracy automatically becomes player understanding. The strongest explanation is a changed journey.

---

**Q3 — Production viability**

**RECOMMENDATION:** Preserve authored regions. Use the globe and climate model to guide them, while keeping runtime systems bounded. The limiting resource is coherent iteration and review, even with unlimited implementation time—the GDD explicitly identifies this constraint. [GDD.md:72](/home/betty/Projects/tarrock/docs/GDD.md:72).

| Area | Cost / trap | Recommendation |
|---|---|---|
| **Globe versus authored regions** | Spherical coordinates and sky directions are cheap. Continuous traversal adds radial gravity, camera transport, horizon visibility, region boundaries, distant representations and companion navigation. | Keep authored region scenes positioned in a common globe framework. Prototype adjoining regions and distant views before promising seamless travel everywhere. Current Godot documentation describes swapping one region out for another; Unity describes additive neighbors. Neither alone proves the proposed globe. [technical.md:270](/home/betty/Projects/tarrock/docs/design/technical.md:270), [technical.md:599](/home/betty/Projects/tarrock/docs/design/technical.md:599). |
| **Offline climate** | **Cheap enough.** My 3,000-cell probe built the grid and solved locked/spinning equinox states in roughly 0.6 seconds here. One solution’s typed arrays total about 111 KB, excluding overhead. | Run on CPU, export diagnostics and proposed regional tables. Keep overrides. Its memory footprint is not the 16 GB problem. |
| **Climate authority** | The code blends equilibrium fields; it does not evolve glacier mass or conserve a thawing world’s water. Its land also grows around markers, including Courts. | Treat results as suggestions. Author actual mountains, basins and outlets; moving a settlement should not require moving its continent. [index.html:340](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:340), [climate.js:95](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:95). |
| **Art states × climate × seasons** | **Largest trap.** An illustrative 22 regions × 2 office states × 3 climate stages × 4 seasons × 3 tide levels gives **1,584 combinations to inspect**, before quest branches. These need not be separate assets, but their interactions still need review. | Preserve shared geometry and independent material/audio layers. Reserve topology changes for named authored transformations. Existing art direction budgets one asset pass plus one state pass. [art-audio.md:157](/home/betty/Projects/tarrock/docs/design/art-audio.md:157). |
| **Live tides / water levels** | Computing a height is cheap. Making shores, boats, swimming exits, navigation, collectibles and save restoration work at that height is expensive. The prototype currently colors tidal potential; it does not implement moving shorelines. | Use a few tidal locations and authored levels. Keep essential paths and post-Temperance caves safe at every level. [index.html:316](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:316). |
| **Weather tables** | Low-to-moderate cost, high payoff. The trap is assuming seeded randomness alone supplies useful forecasts. | Generate a deterministic regional schedule, with clear eligibility rules. Forecast that schedule. No live climate solver needed. |
| **Eclipses and Moon release** | Sky directions are cheap; readable lighting, pall interactions and cutscene variants require craft. The Moon release currently projects its position into an orbital plane: I reproduced an **8° instantaneous jump** after Death advanced a quarter-year. | Preserve continuity at release and validate the chosen orbital plane. Author one strong release scene; let later eclipses be systemic events. [index.html:487](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:487). |
| **Noon sync** | Cheap arithmetic, substantial timing-contract implications: rumors, timers, weather, seasons and tides advance too. | **Lean: Sun-only alignment before release.** Moon-unbinding preserves the ongoing sky. If both skips remain, define exactly when each occurs and how elapsed-time systems respond. |
| **2D** | Cheaper camera, visibility and region production. Harder to make a literal sphere, distant sky and continuous curved traversal immediately legible. Seasonal snow may still require considerable sprite work. | Viable with local authored views and a globe/map representation. Do not force literal spherical screen geometry into every interaction. |
| **3D** | Best match for the director’s horizon, climbing, sky navigation and globe ambitions. Higher traversal, camera, animation and visibility costs. | **Lean for a literal playable globe**, subject to the prototype. Support one shipping form after that decision. |
| **Engine** | Either can run the proposed celestial calculations. Engine switching and maintaining equivalent implementations are more expensive than those calculations. | **2D: Godot lean. Literal 3D: existing Unity/URP project lean**, because its documented architecture already anticipates additive regional streaming. Godot 3D remains a legitimate challenger if its movement/camera proof is materially better. Engine status correctly remains open. [technical.md:15](/home/betty/Projects/tarrock/docs/design/technical.md:15). |

**Hardware:** 16 GB does not rule out a stylized 3D production. It does require bounded scene residency and a disciplined editor/art workflow. Godot’s documentation lists 4 GB minimum for simple native-editor projects; Unity recommends at least 8 GB. Neither figure estimates Tarrock’s finished workload. [Godot requirements](https://docs.godotengine.org/en/stable/about/system_requirements.html), [Unity requirements](https://docs.unity3d.com/6000.0/Documentation/Manual/system-requirements.html).

The headless server is valuable for climate exports, data validation, quest permutations, save restoration and builds. Both engines support headless operation. It cannot establish that the sunset, reflections, fog or moving-water transitions look right. Unity’s `-nographics` explicitly avoids initializing a graphics device. [Godot command line](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html), [Unity command line](https://docs.unity3d.com/6000.0/Documentation/Manual/EditorCommandLineArguments.html).

**Where order-independence breaks:**

- **Star before Sun:** ice must not prevent the vigil or marked dive.
- **Moon before Sun:** release must work without a general thaw, daylight or sailing wind.
- **Temperance before Sun/Moon:** draining must work without rainfall or tides; later tides must not revoke cave access.
- **Tower before Sun:** decide whether released regions can have local storms before weather travels globally. Existing Spire and Stillmarsh aftermaths already expect weather. [callings.md:118](/home/betty/Projects/tarrock/docs/design/callings.md:118), [MQ13:623](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:623).
- **Sun before another region’s office:** sky changes globally, while local cloth, ambient weather and surface motion remain held.
- **Any order toward the Axis:** climate, frozen crossings and wind-dependent transport must not become additional hard gates.

These are concrete consequences of the existing pair rule and starting-kit access promise. [world.md:263](/home/betty/Projects/tarrock/docs/design/world.md:263), [combat.md:129](/home/betty/Projects/tarrock/docs/design/combat.md:129).

**OPTIONS:** **LEAN:** authored regions with analytical sky and table-driven ambient systems; fully continuous 3D globe after successful proof; comprehensive live environmental simulation.

**DISAGREE:** With calling a “light climate model” cheap merely because its computation is cheap. Its downstream content obligations are the expense.

---

**Q4 — Simplify**

**RECOMMENDATION:** Ship a physically informed **celestial clockwork with authored consequences**.

**WHY:** This preserves the director’s intended causality while retaining the existing scope strategy: the same place answers differently after release.

The smallest version I would approve:

1. **One global sky.** Analytical Sun, Moon and seasonal phase, reconstructed from saved release times. No gravitational integration.
2. **Sun releases days.** Align to noon before its first movement if desired; preserve the uninterrupted sunset afterward. **Cut Moon’s mandatory noon skip.**
3. **Death releases the year.** Keep a small fixed tilt if seasonal sky movement matters. **Cut continuous seasonal climate solving.** Use authored regional season looks, sharing materials and props wherever possible. Accept that this revises permanent polar twilight and unconditional daily eclipses.
4. **Moon releases its orbit.** Preserve its current position. **Cut the promise that it remains red throughout every bound state.**
5. **Climate provides baseline geography.** Export locked and spinning reference maps. **Cut the live six-day global thaw**, glacier simulation and climate-driven terrain replacement. Give selected places a clear authored transition on release or return.
6. **Weather comes from regional tables.** Local release permits ambient motion; Sun enables travelling weather; Tower adds storms. **Cut live moisture and wind-field simulation.**
7. **Tides occur at selected shores.** Use two or three authored levels driven by lunar phase, with safe transitions. **Cut global shoreline deformation and the weaker solar contribution initially.** That is an intentional abstraction.
8. **Keep cultures geographically grounded.** **Cut runtime suit reassignment.** A Cups settlement remains a Cups settlement after the shore or climate changes.
9. **Keep the 56-card hunt.** Place each card around an authored clue after greyboxing. The prototype’s round-robin deal supplies distribution, not finished content. [SQ-SPREAD-01:54](/home/betty/Projects/tarrock/docs/quests/side/SQ-SPREAD-01-the-scattered-deck.md:54).
10. **Contain the additional proposals.** Make four Courts existing-region sublocations before considering four new regional productions. The cloth map can reuse the existing card map. Prototype one paddled crossing before committing to a portable coracle or sail network.

Courts currently mean distributed social ranks and local rulers. Four sovereign suit strongholds would be new political canon, not simply placing existing icons. [characters.md:231](/home/betty/Projects/tarrock/docs/design/characters.md:231).

**OPTIONS:** **LEAN:** this bounded version; add a few authored thaw stages if return visits prove compelling; expand the live environment only after a complete regional slice earns the expansion.

**DISAGREE:** With treating every prototype layer as a shipping-system requirement. The full model is already useful as a director’s instrument.

---

**Q5 — Canon plan**

**RECOMMENDATION:** Canonize causal rules and protected player promises first. Leave numeric tuning and placement provisional. Amend owners and their dependent documents together; do not turn the whole prototype into canon.

**WHY:** The SSOT requires owning documents to establish facts before quests use them. Current layout already distinguishes ruled anchors from draft placement. Preserve that distinction. [docs/README.md:35](/home/betty/Projects/tarrock/docs/README.md:35), [world.md:20](/home/betty/Projects/tarrock/docs/design/world.md:20).

**Order of amendments, after director acceptance:**

1. **`world.md`: establish the contract.** Define what the Stall preserves, what exposed land could change, the three celestial releases, seasonal hemispheres, red-Moon conditions, and the chosen eclipse rule. State whether the initial equinox is the only state with both poles on the terminator.
2. **`narrative.md` and `arcana.md`: preserve meaning and stage the releases.** Keep Death’s mortality/confession central. State the Moon’s visible release and the Sun’s noon-to-sunset sequence. Give the Star a valid encounter under either daily sky. Preserve the ruled long finale and imbued offices.
3. **`world.md` matrix and interaction rules:** amend:
   - `WS_DEATH_UNBOUND`: year/season activation and its epoch.
   - `WS_SUN_UNBOUND`: daily motion, climate presentation and any clock advance.
   - `WS_MOON_UNBOUND`: orbit, illumination and selected tidal effects.
   - `WS_TOWER_UNBOUND`: storm eligibility before/after Sun.
   - `WS_STAR_UNBOUND`: stars wherever local visibility permits.
   - `WS_TEMPERANCE_UNBOUND`: permanent drainage/access protected from ambient variation.

   Add precedence rules for sky, local office holds and authored terrain changes. Seasons and tide phases should be derived state, not a new permanent flag for each phase.
4. **`art-audio.md`, `npc-system.md`, `combat.md`, `progression.md`, `callings.md`:** define ambient eligibility, seasonal presentation, local-light schedules, safe water transitions and elapsed-time behavior. In particular, the Noonlands Calling currently becomes seasonal on Sun alone; it needs a Death-bound form. [callings.md:121](/home/betty/Projects/tarrock/docs/design/callings.md:121).
5. **`technical.md`:** record exported climate data, release epochs, forecast state, restoration after loading, and clock-advance semantics. Commit form-specific streaming architecture only after the prototype.
6. **Quests, glossary and summaries:** complete the ripple in the same canon change.

**Quest ripple priorities:**

- **MQ17–19 first:** day/night staging, ice/open-water versions, Moon illumination, local reactions to solar motion, and precise release/clock timing.
- **MQ13:** distinguish local autumn from a world-wide season; make weather-before-Sun intentional.
- **MQ14:** glacier/runoff presentation, delta states, tide-safe caves.
- **MQ02, MQ03, MQ09, MQ12:** Moon position, protected abundance, twilight placement and living canopy.
- **MQ00, MQ16, MQ20–21:** polar light, globe sightlines, approach conditions.
- **Side quests:** Mere diving/seep; Mirrormarsh fog and water; Noonlands canal and harvest; Confluence drainage; relevant Callings and Scattered Deck placements.
- **`characters.md`:** suit geography and Court politics if adopted.
- **`GLOSSARY.md`:** Stall, held hour, twilight ring, red moon, year/seasons, tides, and map unfolding if approved.
- **`GDD.md` and `README.md`:** scope/form/engine summaries and links after their owners settle.

**Wait on the globe prototype:** coordinates, coastlines, Longroad latitude, planet radius, travel times, glide range, horizon readability, ocean crossings, exact month/year lengths, tide amplitudes and which regions deserve ice or thaw states.

The proof must include a region boundary, a high vantage, one shore, the cold-side sanctuary, and an unrestricted route toward the Axis. Exercise all six Sun–Moon–Death orders, plus Tower/Temperance interactions, and restore saves during transitions.

**OPTIONS:** **LEAN:** small accepted contract followed by complete ripple edits; maintain competing proposals in the review record; canonize prototype values immediately.

**DISAGREE:** With copying the prototype’s current coordinates, temperatures or six-day duration into owning docs before playable evidence.

---

**Q6 — Risks**

**RECOMMENDATION:** Give every environmental feature an explicit player purpose and a bounded authoring contract. Protect the 21 encounters and their consequences from expanding simulation obligations.

**WHY:**

- **A simulator can redefine the game accidentally.** Today’s output scorches the Bower and freezes the polar approach after liberation. Obeying it would rewrite card meanings, quest identities and access rules. The governing rule is already “the card wins.” [arcana.md:11](/home/betty/Projects/tarrock/docs/design/arcana.md:11).
- **State multiplication consumes review capacity.** AI can produce many variants quickly; the director still has to recognize whether they form one convincing world. The two-state art strategy exists to concentrate that attention. [art-audio.md:116](/home/betty/Projects/tarrock/docs/design/art-audio.md:116).
- **Physical obstacles can become undeclared prerequisites.** Frozen dives, unavailable wind, seasonal crossings and reflooded caves can break openness without adding a single `requires` flag.
- **Prototype polish can conceal unresolved design.** Colored biomes are not authored regions; a tidal overlay is not a functioning shore; blending climate solutions is not a thawing ecosystem.
- **Canon churn can become the project’s main activity.** Every new astronomical promise propagates through quests, barks, art, schedules and saves before its play value is known.

The GDD’s quality commitment supports cutting these expanding obligations. It expressly protects boss count and quality while allowing smaller regions. [GDD.md:86](/home/betty/Projects/tarrock/docs/GDD.md:86).

**OPTIONS:** **LEAN:** freeze the bounded contract through one complete playable slice; expand one demonstrated benefit at a time; continue expanding cosmology and production simultaneously.

**DISAGREE:** With treating unlimited time as eliminating scope risk. A system whose dependent work grows faster than completed play can remain permanently unfinished.

**VIABILITY VERDICT: viable with cuts** — Keep the globe and meaningful celestial releases; make climate an authoring aid and bound the runtime weather, water and transformation states.

**TOP 5 DIRECTOR DECISIONS**

1. Does climate preserve the existing living tableaux, or authorize major rewrites of the Noonlands, Bower, Mere and Mirrormarsh?
2. Is the globe literal traversal geometry, and does its playable prototype justify choosing 3D?
3. Keep tilt and revise polar twilight/daily-eclipse promises, or preserve those promises through explicit magical rules?
4. Approve the bounded runtime contract: regional weather tables, selected tide levels, authored climate changes and precisely staged clock advances.
5. Contain Courts, cloth-map presentation and water tools within existing regions until each proves its value.

**TOP 3 RISKS**

1. Environmental state multiplication overwhelms coherent art, quest and save-state review.
2. Climate and water introduce hidden prerequisites that break order-independence.
3. An attractive prototype repeatedly reshapes canon before the core game is playable.