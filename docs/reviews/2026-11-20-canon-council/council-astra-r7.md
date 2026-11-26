SEAT: GPT-6 (Codex)

Reviewed the working tree on `docs/consistency-fixes`, including all four round-6 replies and both prototype files. No files changed, no subagents used, and no `godot/` changes reviewed. References below use current working-tree line numbers; the locked keepsake paragraph now begins at **MQ21:733**.

**Q1 — The Stall rule with real wind**

**RECOMMENDATION**

Adopt this wording in `world.md`, under a new **What the Stall holds** section beside §Time:

> The Stall holds the offices in acts they cannot finish or relinquish. An office may preserve a pose, repeat a movement, or prevent an outcome: the procession moves but never arrives; the harvest grows but cannot be gathered; the pour continues but never completes. Each region names the people, objects and surfaces included in its held act. Standing inside a bound region does not, by itself, make anything motionless.
>
> Around those acts, the air moves. Heat and cold drive it; ridges turn it, valleys channel it, and shores exchange breezes as land, water and tide change. Clouds travel, rain and snow fall, loose dust settles, and unheld water flows and ripples. These processes cannot complete an office’s held act.
>
> Unbinding releases that act and its named subjects. It does not create the region’s first wind. The released subjects begin answering the weather already around them.

Add this to the pall rule:

> A pall is an appearance continually sustained by an office, not a sealed body of air. Wind passes through it and carries its visible wisps; its defining gloom, concealment or deception persists until its owner is unbound. A pall neither moves the heavens nor automatically shelters a region from climate.

Proposed replacement for the bound/unbound direction in `art-audio.md`:

> **Bound acts hold their breath within moving surroundings.** Use the contrast deliberately: loose grass bends beside an arrested gesture; rain passes a suspended cornice; blown dust divides around a banner caught in an impossible fold. Only subjects explicitly included in the office’s hold retain their pose or repeated action.
>
> Held cloth does not flutter in response to wind. Free hems and neighbouring cloth may move where the asset’s authored hold permits it. Do not play fluttering sounds from motionless cloth. Ordinary weather ambience varies; the office’s repeating sounds remain recognizably repetitive.
>
> **Unbinding releases the held subjects.** Their motion, sound and behaviour join their surroundings continuously. Preserve the recognizable release beat without making every other object wait for it.
>
> This supersedes the general motion prohibitions and “wind-combed is a shape, not a movement” rulings of 2026-07-31. Wind-combed growth can retain its established shape while also moving in present wind.

The material boundary should be explicit:

| Subject | Bound behaviour |
|---|---|
| People | Speak, act and repeat routines. Only specifically held gestures remain arrested. The Charioteer’s endless movement is itself the hold. |
| Cloth | Free by default. Cloth essential to an arrested silhouette remains held; author any free hem separately. |
| Water | Flow, surface and reflection are separate authoring decisions. Holding a reflection need not stop the current beneath it. |
| Held water surface | Wind and rain cannot disturb the named surface. Incoming water needs an ordinary outlet or an explicitly sustained tableau boundary. It is not automatically solid ice. |
| Clouds, precipitation, dust, snow | Move normally unless a particular particle or suspended fall belongs to a named act. New snow around the Spire does not release its arrested masonry. |
| Plants | Ordinary foliage answers wind. Wind cannot gather the Empress’s withheld harvest or finish another office’s business. |

At a held banner, the player should see an unmistakable contradiction: surrounding grass and loose grit agree on the wind, but the banner preserves its fold. Avoid a spherical zone of still air around it.

Keep the Axis’s weatherless wreath as its existing, named exception. Keep sheltered still air too: real wind does not require every cellar and hollow to be draughty. [world.md:61](/home/betty/Projects/tarrock/docs/design/world.md:61), [MQ21:45](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:45).

**Replacement and scoping manifest.** These are the current passages that need replacement or explicit qualification; retain the historical council records.

| Working-tree passages | Required treatment |
|---|---|
| [narrative.md:19](/home/betty/Projects/tarrock/docs/design/narrative.md:19); [MQ21:550](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:550) | Replace “airless” as the literal description of the Stall. |
| [art-audio.md:116](/home/betty/Projects/tarrock/docs/design/art-audio.md:116), [120](/home/betty/Projects/tarrock/docs/design/art-audio.md:120), [128](/home/betty/Projects/tarrock/docs/design/art-audio.md:128), [136](/home/betty/Projects/tarrock/docs/design/art-audio.md:136), [152](/home/betty/Projects/tarrock/docs/design/art-audio.md:152), [157](/home/betty/Projects/tarrock/docs/design/art-audio.md:157) | Replace the complete motion-rule blocks, including both July rulings. Describe bound/unbound art layered with shared weather. |
| [art-audio.md:170](/home/betty/Projects/tarrock/docs/design/art-audio.md:170), [171](/home/betty/Projects/tarrock/docs/design/art-audio.md:171), [174](/home/betty/Projects/tarrock/docs/design/art-audio.md:174), [176](/home/betty/Projects/tarrock/docs/design/art-audio.md:176), [182](/home/betty/Projects/tarrock/docs/design/art-audio.md:182), [186](/home/betty/Projects/tarrock/docs/design/art-audio.md:186) | Scope carnival confetti, Veil mist and held reflections. Correct the already-conflicting silent bells and motionless procession. |
| [art-bible.md:124](/home/betty/Projects/tarrock/docs/design/art-bible.md:124), [282](/home/betty/Projects/tarrock/docs/design/art-bible.md:282); [npc-system.md:137](/home/betty/Projects/tarrock/docs/design/npc-system.md:137) | Replace universal frozen wear and asset poses. Preserve office-bound routines within changing surroundings. |
| [combat.md:70](/home/betty/Projects/tarrock/docs/design/combat.md:70) | Remove “nothing in [bound water] has moved.” If retaining the fishing unlock, make the withheld catch an explicit rule rather than a claim about all water and fish. |
| [world.md:90](/home/betty/Projects/tarrock/docs/design/world.md:90), [158](/home/betty/Projects/tarrock/docs/design/world.md:158), [167](/home/betty/Projects/tarrock/docs/design/world.md:167), [182](/home/betty/Projects/tarrock/docs/design/world.md:182), [199](/home/betty/Projects/tarrock/docs/design/world.md:199), [212](/home/betty/Projects/tarrock/docs/design/world.md:212), [306](/home/betty/Projects/tarrock/docs/design/world.md:306) | Name held water, moving Cliff cloud, sustained mist, moving procession, sheltered vigil water and the Star’s reflection. Clarify palls. |
| [MQ00:68](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:68), [131](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:131), [178](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:178) | Grass can actually move. Make the Blank card’s supernatural ascent distinguishable from ambient wind. |
| [MQ01:42](/home/betty/Projects/tarrock/docs/quests/main/MQ01-the-greatest-trick.md:42); [MQ06:48](/home/betty/Projects/tarrock/docs/quests/main/MQ06-the-longest-engagement.md:48) | Replace physically perpetual wind with present prevailing weather, or explicitly identify an office-driven effect. |
| [MQ02:163](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:163), [313](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:313); [MQ03:231](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:231) | Identify any deliberately held dust/owl; remove “everything else” immobility. Let ordinary pollen drift. |
| [MQ07:333](/home/betty/Projects/tarrock/docs/quests/main/MQ07-the-triumph.md:333); [arcana.md:212](/home/betty/Projects/tarrock/docs/design/arcana.md:212) | Banners lose the train’s headwind and fall, while remaining responsive to ambient wind; dust disperses and settles accordingly. |
| [MQ09:71](/home/betty/Projects/tarrock/docs/quests/main/MQ09-the-light-on-the-mountain.md:71) | Make the straight chimney smoke a sheltered condition, with wind visible above the shelter. |
| [MQ13:41](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:41), [53](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:53), [447](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:447) | Replace marsh-wide arrested water with named vigil surfaces; the confession can still still its own candle-ring. |
| [MQ17:42](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:42), [55](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:55), [153](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:153), [172](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:172) | Distinguish physical lake ice, free water and the held reflection/pour. Quietness survives real wind. |
| [MQ18:463](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:463); [MQ20:93](/home/betty/Projects/tarrock/docs/quests/main/MQ20-the-last-trumpet.md:93) | Scope the first ripple to the released black-glass image; let ordinary Hollows grass answer the wind. |
| [SQ-MERE-01:17](/home/betty/Projects/tarrock/docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:17), [28](/home/betty/Projects/tarrock/docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:28), [38](/home/betty/Projects/tarrock/docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:38) | Preserve the discovery of an outlet beneath apparent stillness; qualify its geographical extent. |
| [SQ-SPIRE-01:74](/home/betty/Projects/tarrock/docs/quests/side/SQ-SPIRE-01-the-debris-reader.md:74); [characters.md:559](/home/betty/Projects/tarrock/docs/design/characters.md:559) | “Nothing moves” refers to the arrested collapse. Keep Wisp’s one-inch nudge quest-scoped. |
| [GLOSSARY.md:57](/home/betty/Projects/tarrock/docs/GLOSSARY.md:57) | Link the clarified pall definition. |

Several passages now become **consistent without removal**: MQ00’s wind at [39](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:39) and [147](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:147), and Maud’s wind at [MQ08:270](/home/betty/Projects/tarrock/docs/quests/main/MQ08-the-gentlest-hand.md:270) and [301](/home/betty/Projects/tarrock/docs/quests/main/MQ08-the-gentlest-hand.md:301). Retain the Wheelhouse’s sheltered air at [MQ10:293](/home/betty/Projects/tarrock/docs/quests/main/MQ10-round-and-round.md:293). Retain the Moon’s fog *thinning* on release at [MQ18:522](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:522): that describes the glamour ending.

Corse’s candle remains a specific held act, including its first gutter after Death; ordinary wind must not consume it early. [SQ-STILLMARSH-03:17](/home/betty/Projects/tarrock/docs/quests/side/SQ-STILLMARSH-03-the-candle-that-wont-gutter.md:17), [52](/home/betty/Projects/tarrock/docs/quests/side/SQ-STILLMARSH-03-the-candle-that-wont-gutter.md:52).

**WHY**

The World reversed is incomplete passage. The Chariot’s corruption is movement without arrival; the Empress’s is abundance without fruition. Arresting every air parcel expresses those cards less precisely than arresting their outcomes. The existing encounters already require repeated movement. [arcana.md:208](/home/betty/Projects/tarrock/docs/design/arcana.md:208), [437](/home/betty/Projects/tarrock/docs/design/arcana.md:437).

**OPTIONS:** **LEAN:** named held subjects within ordinary physics. Alternative: larger protected tableaux, used sparingly where an encounter requires them.

**DISAGREE:** With preserving any regional wind ban through an unspoken “heart” exception. The director has settled that split.

---

**Q2 — The Fool’s wake**

**RECOMMENDATION**

Trial a **small, involuntary disturbance in free air**, strongest when the Fool moves or turns.

Initial tuning targets, not locked canon:

| Property | Trial |
|---|---|
| Reach | Strongest within roughly 1 metre; fades completely by 3 metres. |
| Strength | Equivalent to a gentle additional breeze, approximately 0.3–0.6 m/s nearby, capped around 1 m/s during quick movement. |
| Shape | A soft displacement ahead and a short curling wake behind; no visible ring or permanent vortex. |
| Persistence | Settles into ambient wind within roughly two seconds after passage. |
| Standing still | An occasional slight stir of nearby loose material; no continuous leaf orbit. |
| Affected material | Free grass, hems, hair, loose ash, existing embers, dust, powder snow and already-loose seeds. It supplies no heat and creates no particles from nothing. |

In **2D**, evaluate it in ground coordinates and project the response into sprite/foliage deformation and a small particle pool. Side-view scenes use the same physical radius. In **3D**, use a local velocity field, foliage deformation and selected cloth bones or vertices. Walls, shelter and vertical separation limit its reach.

**The wake should not move held subjects.** A sleeve held in the lion’s tableau remains held as loose grass bows around it. Existing touch responses may remain on explicitly permitted cosmetic surfaces, but neither touch nor wake can finish an office’s act. Wisp’s nudge remains its authored exception.

Begin with atmosphere and observation: the wake makes the boundary between a held thing and its surroundings readable. It may stir ordinary mist, carry loose seeds a short distance or make nearby reeds whisper. It must not:

- clear the Mirrormarsh’s lying pall or reveal Priestess-gated doors;
- extinguish Corse’s candle or fail the Star’s lantern tending;
- trigger stealth failures, combat stagger, fire spread or traversal changes;
- become necessary for Pip’s Seek or a required clue.

**WHY**

Card 0 belongs to no position; the Fool’s presence brings possibility without already accomplishing every other card’s release. The director’s Air attribution gives that presence a material expression. [characters.md:14](/home/betty/Projects/tarrock/docs/design/characters.md:14).

Allowing proximity to animate every held tableau would spend the unbindings’ central image repeatedly, before their encounters. The current touch rule provides precedent for small response, not for universal release. [art-audio.md:128](/home/betty/Projects/tarrock/docs/design/art-audio.md:128).

The runtime cost should be modest: one local field, shared material responses and pooled particles. **The significant cost is authoring the held/free boundaries and preserving combat readability.** Avoid per-blade physics and full cloth simulation.

**OPTIONS:** **LEAN:** free-material wake, initially atmospheric. Alternative: a few explicitly authored held details briefly yield and return, after visual testing.

**DISAGREE:** With “the Fool’s passing is the only motion” as a new global rule. Real wind is already moving the surrounding world. Also with turning Air into a free, automatic puzzle-solving power.

---

**Q3 — The memory of past Fools**

**RECOMMENDATION**

The memory fits, provided the canon distinguishes **what passes between Readings** from the previous world continuing intact.

Proposed fiction:

> The Shuffle gathers the world away. The Fool who completed it passes into the World’s office carrying the shape of their journey. In the next Reading, that passage is felt as a slight preference in the air. Its old roads are gone; its habits of passage remain.
>
> The Cliff stands outside the proper Spread. Its old camps are traces at the place where Fools are dealt, renewed around each arrival. The wooden dog is the particular keepsake carried onward by a completed Reading.

That establishes three different continuities: the successor to an office, impressions expressed through Air, and the explicitly permitted keepsake. It does not authorize inherited inventory, settlements or quest outcomes.

**The chronology needs a director ruling.** My lean is literal succession:

1. This Shuffle truly ends this world.
2. The player’s Fool becomes the next World.
3. The next world has its own history.
4. The next **playable** Reading has undergone its own three-century Stall because its Querent flinched.
5. The former Fool holds that world together during the delay; they did not choose its refusal.

Make the final new-Cliff scene an **unmeasured cut forward to the next Fool’s dealing**, not proof that the freshly completed world immediately stalled again. Distinguish the Dancer’s total tenure from the three centuries of this Stall.

This strengthens recognition at the Axis while preserving the two revelations: **the Dancer is a predecessor; the Querent is the world asking for its ending.** Making the previous player’s decision cause the next Stall would undermine both the True Shuffle and the respected Refusal. [narrative.md:43](/home/betty/Projects/tarrock/docs/design/narrative.md:43), [62](/home/betty/Projects/tarrock/docs/design/narrative.md:62), [151](/home/betty/Projects/tarrock/docs/design/narrative.md:151).

My ending policy:

| Ending | What it writes |
|---|---|
| **True Shuffle** | Completed route, predecessor appearance, camp origin and first-card styling; wooden-dog continuity enabled. |
| **Early Shuffle** | Completed route, predecessor appearance and camp origin; **no first-card styling and no carried wooden dog**. |
| **Refusal** | Nothing to the completed-run memory. Its route continues accumulating inside the current save. |

Both Shuffles finish a playthrough and pass the World’s office onward. The ambient trace is neither a keepsake item nor a Reading recital. **That distinction is proposed canon requiring approval**, not something the current Early Shuffle text already specifies.

There is an existing wording conflict to resolve: the locked True ending calls the carving a companion of “every Fool,” while Early explicitly carries no keepsake. Keep the locked object and True-ending staging; qualify that universal claim to respect the Early exception. [MQ21:733](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:733), [806](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:806), [874](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:874).

**Pristine state:** ship a complete authored default—canonical predecessor, ancient camps, the MQ00 carving and a sparse default wind impression attributed to that predecessor. “Never played” still has the world’s fictional history. Do not invent a detailed canonical previous Reading merely to seed the field.

**Dialogue:** keep the personalized memory ambient. No NPC recognizes the current Fool from a previous save; the Fool remains newly dealt, not amnesiac. MQ00 already uses its wink, and MQ21 reserves its sole wink for the director. [characters.md:28](/home/betty/Projects/tarrock/docs/design/characters.md:28), [MQ00:250](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:250), [MQ21:900](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:900).

**WHY**

The strongest card defence is **World as integration of a completed journey**, followed by **Fool as renewed possibility**. Recognition can belong to the player while wonder belongs to the new Fool. The keepsake and predecessor already establish selective continuity across a genuinely new world. [narrative.md:137](/home/betty/Projects/tarrock/docs/design/narrative.md:137).

**OPTIONS:** **LEAN:** literal successor with explicit elapsed history; both Shuffles leave ambient traces. More conservative alternative: True-only personalized traces, with Early restoring an unstyled default. A replay-only visual echo avoids chronology changes but should not be described as literal succession.

**DISAGREE:** With making the last Fool the person who *caused* the Stall, making the current Fool remember playing before, or silently treating the Shuffle as a reset of the same saved world.

---

**Q4 — The old roads through the physics**

**RECOMMENDATION**

Use the route to create a **small directional reduction in aerodynamic resistance**, rather than adding heat or painting wind directly along a spline.

For each accepted route segment, accumulate its tangent direction into nearby cells:

\[
M(x)=\sum w\,K(d)\,tt^\mathsf{T},
\qquad
D(x)=D_0(x)\,[I-\epsilon M(x)].
\]

Normalize and cap the eigenvalues of \(M\). Air can pass slightly more easily along the remembered direction than across it. Pressure, terrain and the existing circulation still determine which way it actually flows.

This has useful consequences:

- Walking back along a road reinforces its orientation instead of cancelling it.
- Grinding circles does not strengthen the memory: cap each cell’s contribution per run.
- No heat source warms a valley or melts an authored ice state.
- No permanent motor blows against the weather.
- In a true calm, the old road can be quiet. The current Fool’s wake may briefly make its preference visible.

Start with at most **10% drag reduction**, then cap the resulting wind difference to roughly **10% of representative local wind**, with an additional small absolute cap after units are calibrated. Limit obvious directional bending in ordinary flow. These are prototype bounds, not promised final numbers.

The route should affect **actual transport**: leaves and seeds follow the resulting airflow; low cloud and mist respond to the appropriate atmospheric layer; weather can shift slightly in timing or local distribution. Keep biome classification, thaw milestones, authored art states, storm eligibility and access guarantees on the approved baseline climate. A tiny numerical change cannot safely guarantee identical biomes if it is fed through a threshold classifier.

**What the prototype presently does:** `W` is derived from temperature differences, with a latitude-dependent rotation. It is not a terrain-aware pressure solve. Moisture transport uses its own temperature-based weights and never reads `W`. [climate.js:69](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:69), [83](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:83).

I tested this headlessly on its 3,000-cell draft: zeroing all computed wind vectors before moisture calculation produced **zero difference in temperature, precipitation, runoff and biome classification**. Merely adding remembered vectors to `W` would currently change the wind display, not the weather.

Required changes:

1. Separate fixed geography from draggable region markers; currently moving a marker regenerates land. [climate.js:31](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:31).
2. Add terrain-aware wind transport, shelter, valley direction and coastal forcing. Sea breezes require a local daily component beyond spinning daily-mean temperatures.
3. Add the route-derived drag field to that calculation.
4. Couple moisture/weather transport to the appropriate flow layer, including a return flow where needed; do not simply substitute warmward surface wind for the existing coldward moisture path.
5. Keep baseline climate and bounded weather perturbations separate in data and tests.
6. Replace frame-dependent tracer movement with delta-based movement. [index.html:405](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:405).

**Solve timing:** retain round 6’s shipped climate tables. At new-game creation, map the inherited route onto current terrain and calculate/cache only its small wind-response tables for the baked climate states. Runtime interpolates those responses and adds local breezes, weather and the current wake. Do not rerun the full nonlinear temperature/ice solver for every new deal.

The global 3,000-cell grid also needs regional wind detail before it can preserve the character of human-scale roads.

**Several runs:** **most recent completed run wins** for the first version. If accumulation proves desirable, cap it at three runs with weights such as \(1,\ 0.35,\ 0.12\), normalized under the same total strength limit. Never let ten playthroughs produce ten times the wind.

**Soft compass:** useful as familiarity, unreliable as navigation. A remembered route may suggest a passage or bend around a ridge; it cannot promise north, the objective or even a useful destination. Keep the sky, terrain and Pip as the dependable cues. Never substitute it for Wish’s explicit guidance. [arcana.md:450](/home/betty/Projects/tarrock/docs/design/arcana.md:450).

**WHY**

The Fool’s passage changes what comes after without commanding it. The World integrates the journey; Air expresses its lingering influence. A faint physical preference suits both cards better than a luminous route replay.

**OPTIONS:** **LEAN:** per-deal wind-response bake over immutable baseline climate. Alternative: a low-frequency live perturbation solve, if moving shores and local weather materially improve the result.

**DISAGREE:** With heat nudges, uncapped pressure sources, or claiming the present wind particles already demonstrate weather coupling. Also with promising a reliable compass from a field deliberately subordinate to real weather.

---

**Q5 — The new deal on the Cliff**

**RECOMMENDATION**

Use **four authored wake sockets within the High Meadow**, with short approaches converging before the common tutorial route. Select a different socket from the immediately previous start where possible; also keep clear of the remembered predecessor camp.

Each socket needs authored positions for the Fool, Pip, rose, bindle, current fire, camera and first movement prompts. The tutorial’s meaningful sequence remains:

**wake → equipment → camps/Seek → tree → combat → Waystation → leap.**

Do not procedurally move the tree, Waystation, combat or sanctioned leap. MQ00 is already a script, and the Cliff has a single legitimate exit. [MQ00:5](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:5), [world.md:153](/home/betty/Projects/tarrock/docs/design/world.md:153), [76](/home/betty/Projects/tarrock/docs/design/world.md:76).

**Campfires:** retain a small authored scatter of ancient camps, and personalize **one** as the last completed Fool’s camp. Do not accumulate a ring for every save or add one stone per completion.

Distinguish:

- the **current waking fire**, newly dealt and just gone grey;
- the **predecessor’s ring**, genuinely cold and weathered;
- the older authored camps.

That prevents three-century-old embers from smoking as though the previous Fool left minutes ago. MQ00 already contains camps of different apparent ages; only “exactly where you did” needs to become “up here” or equivalent. [MQ00:51](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:51), [80](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:80), [89](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:89).

**The carving needs three opening presentations:**

- **Pristine:** retain the authored discovery.
- **After True Shuffle:** the same carving is visibly beside the new waking fire, as locked. Pip can retrieve it during the Seek teaching; do not spawn a second carving in the old dig.
- **After Early Shuffle:** no carried carving. Teach Seek with an ordinary existing campsite prop, such as the bent cup, without adding an exclusive reward.

This requires an authored MQ00 variant; the current unconditional dig cannot simply coexist with the ending beside-the-hand placement. [MQ00:96](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:96), [MQ21:733](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:733).

**The Dancer:** preserve the last completed Fool’s recognizable body, face, hair and suitable cosmetic details. Apply the Dancer’s wear, bearing, lighting and performance. Keep their name withheld and their voice authored.

Their **moveset remains the Dancer’s**. Import no previous equipment statistics, Pocket Spread, skill usage or combat AI. Still-bound offices in the *current* run determine the imbued phases; the pure duel remains long. [characters.md:18](/home/betty/Projects/tarrock/docs/design/characters.md:18), [arcana.md:535](/home/betty/Projects/tarrock/docs/design/arcana.md:535), [MQ21:290](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:290).

On a first playthrough, use a fully authored predecessor. Missing cosmetic assets fall back gracefully. Every supported body must preserve attack readability and the encounter’s combat dimensions in both forms.

**WHY**

The Fool begins anew; the World bears the completed journey. Recognizable appearance strengthens that relationship. Replaying the former player’s build would instead duplicate the Moon’s mirror mechanic.

**OPTIONS:** **LEAN:** four authored starts, one personalized camp, recognizable predecessor with authored performance. Alternatives: three starts for the first trial; appearance limited to a few recognizable details if full retargeting obscures the Dancer.

**DISAGREE:** With procedural tutorial topology, endlessly accumulating camps, or a previous-player moveset.

---

**Q6 — The data and the rules**

**RECOMMENDATION**

Create a **profile-scoped, optional legacy record**, separate from ordinary save slots. In Godot’s documented layout it could live at `user://profiles/<profile-id>/legacy.json`; the other engine uses the equivalent profile save root. This is proposed organization, not an existing implementation.

| Record | Contents |
|---|---|
| Header | Schema version, profile ID, completion generation, source run ID, terrain/mapping version. |
| Completed journey | Ending type, bounded route samples or compressed route field, explicit breaks for teleports/transitions. |
| Cliff | Source wake/camp socket ID. |
| Predecessor | Appearance definition IDs, supported customization values, cosmetic IDs and colours. |
| Reading style | First-card ID where present; explicit True-only styling eligibility and keepsake policy. |
| Reproducibility | Memory-field seed, algorithm version and source hash. |

Store route samples by stable region identity and quantized local coordinates, with mapping information for the globe. Never connect fast-travel endpoints with an invented walked line. Exclude idle time, repeated farming loops, death reloads and cinematic teleports from added strength.

The active save owns its unfinished route recorder. On new-game creation it also receives an **immutable snapshot of inherited memory**. Continuing that save reads the snapshot, not whatever another slot completed yesterday.

Rules:

- Both Shuffle endings export once, identified by run/completion ID; replaying credits or loading the completed save cannot export again.
- Refusal, quitting and abandoning a new game do not export.
- Completion commits atomically; interruption must leave either the old valid record or the new valid record.
- Profile selection separates people sharing a machine. No machine-global “last Fool.”
- A separate small start-selection record can avoid repeated wake sockets across abandoned starts without treating those starts as completed journeys.
- New games reset quests, flags, inventory, Renown and `READING_ORDER`. The inherited first card never enters the new Reading.
- Missing/deleted memory restores the authored pristine presentation. No quest, achievement, reward, route or ending requires the file.
- Deleting it loses personalized traces only; it never damages save progress or earned items.
- Existing slots retain their inherited snapshot. An explicit “forget inherited traces” option may reset that cosmetic snapshot too.
- Unsupported optional memory can fall back independently; do not weaken the existing strict migration contract for actual saves.

Current technical ownership already requires versioned JSON, stable IDs and immutable definitions. Extend that contract rather than writing inherited state into region definitions. [technical.md:158](/home/betty/Projects/tarrock/docs/design/technical.md:158), [285](/home/betty/Projects/tarrock/docs/design/technical.md:285), [616](/home/betty/Projects/tarrock/docs/design/technical.md:616).

**Tests, mapped to the existing surfaces:**

| Surface | Required checks |
|---|---|
| World-state transitions | Memory fires no `WS_*` flags; current unbindings remain permanent; current bound offices determine the finale. |
| Quest state machines | Every opening variant completes MQ00; no memory-dependent prerequisites; wake cannot bypass true light, solve tableaux, fail stealth or extinguish required lights. Star admission uses local night for both encounter branches. |
| Save migrations | Pristine, absent, deleted, malformed and older legacy records; unknown cosmetics; route-map migration; slot snapshot stability; profile isolation; interrupted and duplicate exports. |
| Definition drift | Every held subject, wake socket and appearance ID resolves; climate/wind table versions match their definitions. |
| Environmental determinism | Same inherited snapshot and seed give the same result; loaded/unloaded equivalence; save/load and rest equivalence; all sky-release orders; bounded influence and unchanged biome/art/access states. |
| Region integration | Each Cliff socket reaches all tutorial anchors; no camp obstructs navigation; wind respects shelter; held cloth and water remain held; predecessor appearances preserve telegraphs. |

Encounter holds freeze calendar/sky progression and environmental milestones while action continues. The wake can accompany that action without advancing climate ages or recording imaginary elapsed days. Menus and ordinary pause stop it consistently.

These extend the mandatory headless/EditMode and region integration surfaces already specified. [technical.md:367](/home/betty/Projects/tarrock/docs/design/technical.md:367), [375](/home/betty/Projects/tarrock/docs/design/technical.md:375), [696](/home/betty/Projects/tarrock/docs/design/technical.md:696).

**WHY**

A new Fool receives a new Reading. The preceding journey may colour its world without supplying decisions, power or obligations. Profile isolation also keeps one human’s history from silently becoming another’s predecessor.

**OPTIONS:** **LEAN:** one latest completed record per profile, copied into each new save. Alternative: a bounded three-record history once the visual benefit is demonstrated.

**DISAGREE:** With a mutable global file consulted throughout every active slot, unrestricted route logging, or importing previous quest state.

---

**Q7 — The edit plan**

**RECOMMENDATION**

Keep the round-6 dependency order and insert the new work as separate, complete changes:

1. **Earned-light contract:** settle Daybreak possession and night/eclipse presentation.
2. **Encounter time:** noon admission, clock holds, rest/wait choices, and the newly ruled **Star-at-local-night** admission. Esther stays at the Mere.
3. **Stall and environment owners:** `world.md` defines held acts, free physics and palls; `narrative.md` removes literal airlessness; `art-audio.md`, `art-bible.md`, `npc-system.md`, `combat.md` and the Q1 quest manifest change together.
4. **Round-6 geography and aftermath:** retain the approved regional identities, sky and time-reward work. Add named held-subject boundaries to each regional brief.
5. **Wake trial:** establish the Air trait in `characters.md`, behaviour in `world.md`, presentation in `art-audio.md`, and representation/tests in `technical.md`. Keep its gameplay authority at zero initially.
6. **Memory fiction:** obtain the director’s decisions on succession chronology, Early Shuffle continuity and the carving exception; amend `narrative.md` first, with MQ00/MQ21 in the same change.
7. **Memory data and wind transport:** update `technical.md`, then prototype the field, mappings, saves and appearance handling.
8. **Production follow-through:** update glossary entries and doc-map links; complete the 2D and 3D presentation specifications.

The **additional round-7 ripple**, beyond Q1’s manifest and the already approved round-6 list, is:

| Documents and exact anchors | Addition |
|---|---|
| [narrative.md:10](/home/betty/Projects/tarrock/docs/design/narrative.md:10), [43](/home/betty/Projects/tarrock/docs/design/narrative.md:43), [62](/home/betty/Projects/tarrock/docs/design/narrative.md:62), [119](/home/betty/Projects/tarrock/docs/design/narrative.md:119), [137](/home/betty/Projects/tarrock/docs/design/narrative.md:137), [146](/home/betty/Projects/tarrock/docs/design/narrative.md:146) | Selective continuity, successor chronology, unchanged cause of the Stall, ending-specific inheritance. |
| [characters.md:14](/home/betty/Projects/tarrock/docs/design/characters.md:14), [18](/home/betty/Projects/tarrock/docs/design/characters.md:18), [28](/home/betty/Projects/tarrock/docs/design/characters.md:28), [212](/home/betty/Projects/tarrock/docs/design/characters.md:212) | Air expression, appearance transfer, newly dealt Fool, predecessor presentation. |
| [world.md:153](/home/betty/Projects/tarrock/docs/design/world.md:153), [226](/home/betty/Projects/tarrock/docs/design/world.md:226), [263](/home/betty/Projects/tarrock/docs/design/world.md:263) | Wake sockets, camp continuity, Dancer tenure, memory subordinate to current-world rules. |
| [arcana.md:47](/home/betty/Projects/tarrock/docs/design/arcana.md:47), [437](/home/betty/Projects/tarrock/docs/design/arcana.md:437), [529](/home/betty/Projects/tarrock/docs/design/arcana.md:529) | Separate story gates from admission hours; Star’s night gate; unchanged long, imbued finale despite personalized appearance. |
| [MQ17:71](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:71), [157](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:157), [349](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:349), [362](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:362) | Daytime visiting versus nighttime encounter commitment; attack branch cannot bypass admission; held night explains the ending without dawn. |
| [MQ17:509](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:509), [625](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:625) | Reconcile “Esther is absent” with staying at the Mere: she withdraws from the jetty within the region. Preserve the quiet consequence. |
| [MQ00:51](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:51), [80](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:80), [89](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:89), [96](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:96), [122](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:122), [365](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:365), [368](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:368) | Authored start variants, last camp, conditional carving/Seek staging, resolved campsite questions. |
| [MQ21:150](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:150), [160](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:160), [177](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:177), [201](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:201), [296](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:296), [683](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:683) | Recognizable predecessor; distinguish total tenure from the Stall’s three centuries. |
| [MQ21:716](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:716), [722](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:722), [733](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:733), [743](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:743), [801](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:801), [873](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:873), [874](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:874), [950](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:950) | Temporal cut, inheritance distinctions and new-game staging; replace “keepsake candidate” with the locked decision. |
| [technical.md:169](/home/betty/Projects/tarrock/docs/design/technical.md:169), [244](/home/betty/Projects/tarrock/docs/design/technical.md:244), [283](/home/betty/Projects/tarrock/docs/design/technical.md:283), [361](/home/betty/Projects/tarrock/docs/design/technical.md:361), [614](/home/betty/Projects/tarrock/docs/design/technical.md:614), [694](/home/betty/Projects/tarrock/docs/design/technical.md:694) | Shared environment queries, held/free definitions, profile memory, slot snapshots, migrations and tests in both forms. |

Also fix MQ21’s stale “borrowed movesets compressed” consistency reference at [931](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:931). Its actual fight prose already describes imbued offices; the reference should agree.

**What waits on the globe prototype:** route-to-terrain mapping, local wind resolution, pressure/drag calibration, shelter and coastal breezes, tidal shoreline coupling, perceptibility of weak memory, final wake strength, cloud-layer response, and frame cost. Exact year length remains provisional. Cliff socket staging and Dancer retargeting need local visual prototypes, not final global coordinates.

**Smallest first PR:** retain the round-6 **Daybreak earned-light correction** as the smallest independent change: [world.md:112](/home/betty/Projects/tarrock/docs/design/world.md:112), [arcana.md:556](/home/betty/Projects/tarrock/docs/design/arcana.md:556), and MQ18’s gate/frontmatter/arrival references. It requires no new simulation.

The **first round-7 PR** should be the approved **held-act/real-wind contract plus its complete Q1 ripple**. Keep unresolved legacy fiction out of that change.

**WHY**

Owners must establish the causal rule before scripts or implementation use it. The wind ruling is ready for canon; legacy succession still contains actual director decisions. Keeping those changes distinct makes each review concrete without leaving contradictory dependent prose behind.

**OPTIONS:** **LEAN:** the sequence above, with small complete semantic changes. Alternative: combine encounter timing and Star admission if the timing PR is already underway.

**DISAGREE:** With making all wind work wait for memory, or updating only `world.md` while leaving the July art ruling operative elsewhere.

**ONE-LINE VERDICT:** Approve real wind and trial a restrained Fool’s wake; let completed journeys influence later air, but explicitly settle succession and ending-specific inheritance before making the last player’s Fool the Dancer.

**TOP 5 DIRECTOR DECISIONS**

1. Does the wake affect only free material, or may selected held details briefly yield?
2. Is the next game a literal successor after intervening history and its own independently caused Stall?
3. Do both Shuffles write ambient route memory, with True alone carrying the carving and styled dawn?
4. Approve four authored wake sockets, one personalized camp, and the last completed Fool’s appearance on an otherwise authored Dancer.
5. Choose latest-run-only memory initially, with bounded wind influence and no biome, quest or combat consequences.

**TOP 3 RISKS**

1. Repeated Stalls make the True Shuffle feel futile—or wrongly blame the former player—unless the chronology and Querent’s agency are clear.
2. “Memory through physics” becomes animated tracers only; the current wind field does not drive moisture or weather.
3. Small visual exceptions expand into hidden powers: clearing gates, disturbing held acts, changing encounter readability or importing another save’s state.