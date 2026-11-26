SEAT: GPT-6 (Codex)

Reviewed the working tree on `docs/consistency-fixes` at `da5e4ed`, including the round-1 record and `git diff -- docs/`. No edits, commits, external comments, or subagents. Recommendations below remain proposals.

**R1 — The Spread as a wrapping globe**

**RECOMMENDATION:** A globe can preserve the twist and the Reading, but it requires explicit amendments to visibility, geography, and celestial time. My lean is to test a small, authored planet before committing to its production architecture. Preserve freedom of destination and approach even if seamless spherical traversal proves unsuitable.

The smallest coherent **cosmological** amendment is a spherical world carrying the existing continent, with the Axis as the continent’s centre and the Cliff outside the Reading’s jurisdiction. Making that entire sphere traversable is a separate, larger commitment.

**WHY:** The current map specifies both an adjacency graph and physical imagery: a wheel around the Axis, a detached Cliff, and a table of cards. The graph can be embedded on a sphere; neither the twist nor the card display requires a flat planet. The literal claims about edges and universal sightlines cannot survive unchanged. [world.md:10](/home/betty/Projects/tarrock/docs/design/world.md:10), [world.md:47](/home/betty/Projects/tarrock/docs/design/world.md:47)

I would place the landmarks as follows:

- **Axis:** an accessible place on the surface, at the centre of the continental road network. “Centre” means the Reading’s centre, rather than the planet’s interior or necessarily a geographical pole.
- **Cliff:** a detached, cloud-hidden threshold outside the dealt world. Its broken edge is the boundary of the Reading, rather than the termination of planetary ground. The leap crosses that boundary; ordinary circumnavigation cannot reach its underside or return to it.
- **Undervault:** a roofed underground city beneath the western regions, retaining its three descents. This preserves its skyless distinction.
- **Axis visibility:** either permit an explicitly supernatural silver sign visible from every outdoor region, or amend the requirement to visibility from designated regional viewpoints. A finite tower cannot remain physically visible through the planet. The underground exception already needs clarification.
- **Spire visibility:** likewise becomes a shared celestial/Almanack event or a regional skyline change. “Visible from every region” cannot remain an ordinary sightline promise on a globe. [world.md:42](/home/betty/Projects/tarrock/docs/design/world.md:42), [arcana.md:411](/home/betty/Projects/tarrock/docs/design/arcana.md:411)

The table map can remain an intentional projection centred on the Axis, with adjacent cards marking connections across its display boundary. It need not become a globe-shaped UI. Preserve discoverability of those connections.

**The stalled-sun observation is promising, but incomplete.** A non-rotating globe under a fixed sun naturally supplies a daylight hemisphere, twilight boundary, and night hemisphere. It does **not** independently supply arbitrary held hours to named regions.

The necessary constraints are:

1. Noonlands must occupy an appropriate sun-facing longitude; Dim must lie near the evening terminator; Mere must lie on the night side. Veil additionally needs a compatible moon position and its mist.
2. Remaining hours cease to be independent greybox decisions. Prestige already opens at dusk and Bower has held late-afternoon light, despite occupying the broadly “morning” side of the symbolic map. Those placements require reconciliation rather than assuming the compass solves them. [MQ01:37](/home/betty/Projects/tarrock/docs/quests/main/MQ01-the-greatest-trick.md:37), [MQ03:46](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:46)
3. Morning and evening describe the direction in which daylight will progress once rotation resumes. A stationary sky alone does not establish that distinction.
4. Held light varies continuously across geography. It cannot jump between unrelated sky positions at a region boundary.
5. Exact subsolar noon produces extremely short shadows. Aurel’s shadow-reading duel needs a deliberately readable lighting arrangement. [MQ19:303](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:303)

`WS_SUN_UNBOUND` can therefore mean **rotation resumes**. In implementation, keep the terrain in a planet-relative frame and move celestial lighting; physically spinning every terrain collider is unnecessary.

That interpretation also changes the clock contract. Keep one elapsed clock for wages and Days Lived, but derive local solar time from longitude. Record the solar phase at Sun’s unbinding so the Noonlands can progress from noon into its authored sunset without resetting elapsed time. Resting “until morning” then needs a local definition. Current wording promises one global lighting phase and no clock jump; those are distinct questions. [world.md:253](/home/betty/Projects/tarrock/docs/design/world.md:253), [world.md:271](/home/betty/Projects/tarrock/docs/design/world.md:271)

**OPTIONS — DIRECTOR-ONLY:**

| Form | What the player gets | Principal cost | Lean |
|---|---|---|---|
| True small planet | Continuous circumnavigation, curved horizons, radial gravity | Every spatial system must understand changing “up”; distant landmarks disappear | **Test this first** if literal planetary travel matters |
| Flat map with wrapping boundaries | Continuous travel and returning to familiar places | Seams, duplicated vistas, navigation and persistence across boundaries; its topology is not automatically spherical | Viable if wrapping matters more than curvature |
| Connected, streamed regions on a globe | Broad continuous travel through authored terrain, possibly with hidden transitions | Border design and streaming; some planetary geometry is abstracted | **Preferred fallback** |
| Discrete regions selected on a globe map | Open destination order with reliable authored spaces | Least continuous exploration | Strong production option, weakest match for seamlessness |

**Unity versus Godot 4:** neither provides a complete authored spherical-world solution merely by selecting an engine.

Unity supports asynchronous scene loading and additive composition. Its ordinary global physics gravity is one vector, so radial gravity still requires project-specific handling. Its existing 3D work remains useful, but a flat Cliff does not prove the planetary controller, camera, or streaming pipeline. [Unity scene loading](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/SceneManagement.SceneManager.LoadSceneAsync.html), [Unity gravity](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Physics-gravity.html)

Godot supplies background resource loading and a character-body up direction. Those are useful foundations, rather than a spherical navigation solution. Its documentation explicitly warns that large-world double precision adds memory and performance costs; a compact planet may not need it. [Godot background loading](https://docs.godotengine.org/en/stable/tutorials/io/background_loading.html), [CharacterBody3D](https://docs.godotengine.org/en/stable/classes/class_characterbody3d.html), [large-world coordinates](https://docs.godotengine.org/en/stable/tutorials/physics/large_world_coordinates.html)

My engineering lean remains **Unity for a literal planet**, subject to a representative comparison. Godot’s existing service architecture is a substantial counterweight. Current canon loads one region at a time; seamless travel changes that architecture in either engine. [technical.md:59](/home/betty/Projects/tarrock/docs/design/technical.md:59)

The decisive prototype should contain two adjoining curved regions, Pip, a mount, a cave, a moving carriage, an Overturn volume, a changing sky, and save/load across a streamed boundary. Measure editor and runtime memory on the 16 GB machine. Use authored mesh chunks, distant proxies, bounded navigation data, and stable object identities. Avoid loading the entire detailed planet or baking its navigation as one operation; Godot’s navigation guidance specifically identifies large source geometry as a memory hazard. [Godot navigation performance](https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_optimizing_performance.html)

Floating origin is a precision technique, not a prerequisite for “planet.” Introduce it only when measured scale requires it; rebasing must also move particles, physics histories, navigation references, and transient effects.

The AI content pipeline needs a common chunk specification: local up, border connections, water elevations, collision, navigation, distant representation, and persistent identity. Otherwise each generated region will be locally plausible and globally incompatible.

Knock-on decisions:

- **Traversal:** radial jump, fall, swimming, grip, camera and targeting must share the same local frame. The opposite hemisphere is ordinary ground, not an Overturn effect.
- **Chariot:** speed determines streaming look-ahead. A smaller world also lets mounted players follow the terminator and postpone local night.
- **Fast travel:** retain visited-Waystation rules; restore position, orientation and local time correctly. Do not make Chariot mandatory for reaching distant regions.
- **Overturn:** invert the local gravity field within a defined volume, then restore safely. Planetary gravity does not take ownership away from the Hanged Man.
- **Weather:** use authored regional weather influenced by global unlocks, rather than commissioning a climate simulation.
- **Axis always open:** preserve an ordinary, ungated surface approach from the starting network. Neither gravity powers nor circumnavigation may become an accidental prerequisite.

**DISAGREE:** With the lead’s implication that geography alone already reconciles the held hours. With round 1’s claim that seamlessness necessarily prevents regional atmospheres: fog, clouds and exposure can differ continuously. Separate frozen celestial positions are the actual problem.

---

**R2 — Latent unlocks**

**RECOMMENDATION:** Adopt latency **per effect**, with every unbinding delivering an immediate, legible release. Separate acquiring a capability from the circumstances in which it manifests. Do not make every world change wait for another boss.

**WHY:** The matrix bundles local transformation, global capability, ambient content and presentation into individual rows. Those components need different activation conditions. MQ17 already demonstrates immediate local change alongside delayed wider visibility. [world.md:207](/home/betty/Projects/tarrock/docs/design/world.md:207), [MQ17:485](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:485)

| Pair/group | Recommended immediate effect | Legitimate latent effect | Boundary |
|---|---|---|---|
| **Star / Sun** | Wish, wish-wells, and stars wherever darkness already permits them | Stars over places awaiting their first local night | On a globe, night exists before Sun. Replace blanket Sun checks with actual local conditions. |
| **Hermit / Star / Sun** | Lantern, returning travellers, removal of the Dim’s obscuring condition | Visible constellations during a later local night | Keep the Dim’s limited guiding stars distinct from Star’s full sky; neither should erase the other. |
| **Moon / Sun** | Moon immediately releases fog, people and illusion penalties; Sun immediately releases daylight succession | A shared lunar phase/calendar effect could require both | This shared lunar reward would be **new canon**. Do not quietly make sunset require Moon. |
| **Temperance / Death / Empress** | Temperance drains the delta; Death resumes seasons; Empress allows completed harvests | Seasonal flooding or harvest variants require the relevant combination | River drainage must not wait for Death or Sun. Give its own release full weight. |
| **Death / Judgement** | Retain Death’s mortality release and current Judgement gate | Goodbye scenes can wait until an eligible ghost or quest exists | Converting the encounter gate into latency is a substantial alternative, below. |
| **Tower / other weather releases** | Collapse, rubble routes, and an immediate storm demonstration | Particular regional storms wait for suitable exposure/weather conditions | Do not require Sun for every storm; that would undercut the storm-watch successor. |
| **Hierophant / Lovers** | New songs and wider ceremonies; the Divide’s specific reconciliation | Ambient celebrations select appropriate places and participants | The Divide wedding should remain possible before Hierophant; explain how its own office releases that ceremony. |

A useful rule is: **unbinding flags are permanent; manifestations are derived conditions.** For example, stars require the appropriate released capability, local darkness and an unobscured view. The Reading records the unbinding immediately, not the first moment its delayed effect becomes visible.

For every delayed effect, the owning matrix should state:

- what is now possible;
- what condition remains unmet;
- what proves the capability exists;
- what happens when the condition becomes true;
- how that works when loading a save directly into the combined state.

Give players an immediate local demonstration, a plain NPC acknowledgment, and an Almanack entry describing the observed limitation. A wish-light can brighten while the daylight sky remains empty. Avoid mysterious “something happened elsewhere” notifications, invisible rewards, or hints that spoil undiscovered Arcana.

**OPTIONS — DIRECTOR-ONLY:**

- **Lean: global celestial motion plus local conditions.** Sun starts rotation; bound regions retain fog, palettes and repeating routines, while sharing the same celestial geometry. This replaces the incompatible frozen-sky overrides.
- **Office-held skies with latent global influence.** Coherent magical geography, but a globe then needs explicit supernatural light boundaries. It no longer receives all held hours from geography alone.
- **Sun and Moon jointly enable day/night.** Possible, but Sun’s flagship reward must then change whenever Moon remains bound. I advise against this.

Death/Judgement could become latent: allow Clemency’s encounter early, give Reveille immediately, and defer soul departures until Death. That requires new unconfessed MQ20 scenes, a new reason for its combatants, and explanations for Reveille before mortality. It also makes Judgement-first and Death-last legal: the recital becomes **59 reachable cells**, assuming Moon’s gate remains. This is a real openness option, not a mechanical relaxation.

**DISAGREE:** With universal latency as the solution. It can preserve causal relationships, but cannot preserve contradictory sky positions. I also favour retaining Death→Judgement for now; its meaning and current script earn that restriction.

---

**R3 — Fight-or-yield encounters**

**RECOMMENDATION:** Add alternative approaches where they reveal the card differently. Retain single-path encounters where the absence of a conventional fight supplies their meaning. “The player may behave violently” does not require every character to become a combatant.

**WHY:** Rule 3 deliberately protects noncombat encounters, and rule 4 makes release universal. The director’s proposed flexibility is valuable, but a universal second boss fight would amend both the game’s rhythm and its production contract. [arcana.md:11](/home/betty/Projects/tarrock/docs/design/arcana.md:11)

The table is a **proposed design**, rather than a description of adopted canon. “Same” means the same regional unbinding, Trump and main progression. Approach-specific reactions should normally use quest/NPC memory. Existing lasting exceptions are the Lovers’ bank and the Star’s dimmed aftermath.

| Arcanum | Fight path | Peaceful/acquiesce path | Physical commitment | Difference | Card defensibility |
|---|---|---|---|---|---|
| [I · Magician](/home/betty/Projects/tarrock/docs/design/arcana.md:77) | Existing shell-game and under-stage fight | Assist the final trick, identify the real performer, expose the mechanism and bring down the curtain with him | Strike a double, or take the offered assistant’s position and operate the props | Same; troupe choice remains separate | Skill and deliberate creation versus manipulation; either route ends compulsive performance |
| [II · Priestess](/home/betty/Projects/tarrock/docs/design/arcana.md:100) | Lie and face her shadow; permit deliberate challenge after she warns what it means | Complete and report the examination honestly | Spoken lies remain valid; a held challenge can serve players seeking combat directly | Same; local acknowledgment | Hidden knowledge, intuition and withheld truth; deception externalizes the shadow |
| [III · Empress](/home/betty/Projects/tarrock/docs/design/arcana.md:123) | Prune crown-roses against the defensive throne | Accept her tending instructions and release the same growth through sustained pruning during safe openings | Strike a crown-rose, or set down the staff and take the offered tending grip | Same | Nurture includes letting growth finish; possessive abundance must loosen |
| [IV · Emperor](/home/betty/Projects/tarrock/docs/design/arcana.md:143) | Climb and break four Edicts | Carry the contradiction in his law through the existing writ framework; he permits the climb and countersigns amendments | Break the first Edict, or present the completed writ at the plinth | Same; Anselm remembers method | Accountable authority can reform itself; tyranny requires its immutable rules broken |
| [V · Hierophant](/home/betty/Projects/tarrock/docs/design/arcana.md:164) | Sabotage pipes, fight through exposed off-beats | Join the service and introduce an accepted new cadence through the same pipe network | Strike a bell-Blank, or take a choir position and answer its cues | Same | Tradition becomes teaching again rather than compulsory repetition |
| [VI · Lovers](/home/betty/Projects/tarrock/docs/design/arcana.md:184) | Interrupt and face both; break their mirrored defence until both lay down weapons | Enter as an invited witness; guard and separate the mirrored actions without striking | Raise the staff between them, or sheath it at the witness mark | Bank outcome independent of approach | Misalignment yields to a chosen, costly union; consent completes either route |
| [VII · Chariot](/home/betty/Projects/tarrock/docs/design/arcana.md:206) | Existing roof fight and struggle for reins | Evade the guards, reach Cassian and take the offered second grip; bring the team under shared control | Strike while boarding, or keep weapons lowered and reach for the second grip | Same | Victory becomes mastery of direction and the ability to stop |
| [VIII · Strength](/home/betty/Projects/tarrock/docs/design/arcana.md:227) | **Single path:** the existing physical grapple is the contest; damaging the lion never supplies an alternative win | Wrestle, ease pressure and build calm | Accept Maud’s place at the jaws | Same | Compassion governing strength is the card’s central image; beating the lion into submission dilutes it |
| [IX · Hermit](/home/betty/Projects/tarrock/docs/design/arcana.md:247) | **Single path:** combat may occur on the mountain, never as a duel with Ellery | Follow the light, persist, sit for tea | Settle at the second cup | Same; retain `HERMIT_ANSWER` | Guidance and inner search, rather than conquest of the guide |
| [X · Fortune](/home/betty/Projects/tarrock/docs/design/arcana.md:268) | Smash brake-shoes amid the crew and rotating hazards | Operate releases while accepting and navigating the same changing fortunes | Strike a shoe, or grip its release mechanism | Same | Release control over outcomes while acting within the cycle |
| [XI · Justice](/home/betty/Projects/tarrock/docs/design/arcana.md:290) | Stored-damage duel with explicit cumulative resolution | Present the mock court’s evidence, accept counterevidence and physically balance a finite case | Strike her guard, or place the docket on the scales | Same, including the troubling prisoner releases | Accountability and decision; neither submission nor aggression automatically proves righteousness |
| [XII · Hanged Man](/home/betty/Projects/tarrock/docs/design/arcana.md:315) | **Single path:** no duel with Wendel | Existing inverted ordeal and chosen release | Grip the bough, then deliberately let go | Same | Voluntary suspension and changed perspective; retaliation would destroy his invitation |
| [XIII · Death](/home/betty/Projects/tarrock/docs/design/arcana.md:339) | Existing sincere scythe duel | **Single encounter by design:** permit a defensive mastery route if it satisfies the same test, rather than a surrender skip | Enter the candle ring and answer his challenge | Same; confession occurs before completion | Transformation and accepted endings support the duel, but tarot itself does not require violence |
| [XIV · Temperance](/home/betty/Projects/tarrock/docs/design/arcana.md:366) | Redirect pours to create striking windows | Sustain the balanced blend and help her finish pouring it | Strike during exposure, or take the offered jug/redirecting fixture | Same | Integration and moderation; both must require active tempering |
| [XV · Devil](/home/betty/Projects/tarrock/docs/design/arcana.md:389) | Fight under accepted clauses, or fight without them | Confront each advertised dependency, relinquish its benefit, lift the loose chain and leave the desk by his stated release terms | Tear/challenge the agreement, or set down the pen and remove the chain | Same world release; any accepted costs must be honestly specified | Bondage and liberation through recognizing one’s participation; no concealed loophole |
| [XVI · Tower](/home/betty/Projects/tarrock/docs/design/arcana.md:411) | Existing ascent and desperate summit duel | Survive the ascent, approach without striking, offer Balen a hand and leave the ruin together | Attack at the summit, or hold out an empty hand | Same collapse and damaged undertown | Necessary collapse and surrender of false security; peace cannot save the tower |
| [XVII · Star](/home/betty/Projects/tarrock/docs/design/arcana.md:435) | **No conventional fight:** retain the deliberate attack contingency; Esther does not retaliate | Existing vigil | Confirm a landed strike, or tend/listen/sit and return for the gift | Existing dimmed Mere versus warm vigil aftermath; same powers | Hope is given freely. Turning her into an adversary would reverse the sanctuary’s purpose |
| [XVIII · Moon](/home/betty/Projects/tarrock/docs/design/arcana.md:459) | Existing reversed-build mirror fight | Refuse the reflection’s provocations, survive fixed exchanges, then turn toward Pip’s real howl and relinquish the mirrored stance | Strike the reflection, or sheath and take the honest-light position | Same | Confronting fear and recognizing illusion can be active resistance or refusal to participate |
| [XIX · Sun](/home/betty/Projects/tarrock/docs/design/arcana.md:483) | Existing joyous shadow-reading duel | An agreed shadow-tag contest using the same telegraphs; Aurel accepts a clear, fair loss | Raise the challenge staff, or offer an open-hand game at the practice ground | Same sunset | Joy, clarity and vitality support play as readily as combat |
| [XX · Judgement](/home/betty/Projects/tarrock/docs/design/arcana.md:506) | Repair the resurrection/kill-order fight | Escort willing restless spirits through clearly marked release windows and close their graves | Strike the first restless, or offer it a guiding hand at its grave | Same goodbye wave | Answering a call, reckoning and release; neither route should merely suppress the dead |
| [XXI · World](/home/betty/Projects/tarrock/docs/design/arcana.md:527) | Borrowed offices followed by the earned duel | **Single encounter by design:** defensive mastery can prove readiness; Refusal remains available afterward | Enter the dance; later commit separately to turning the card | True/Early depends on completed unbindings, never on aggression | Completion and integration require an earned handover; walking away leaves it incomplete |

The proposed alternatives for Emperor, Justice and Devil need particularly strong prototypes. They are credible concepts, not ready specifications.

**The Lovers — build the merge.** The director’s paired fight is strong because it lets the Lovers protect each other under pressure. Its danger is staging an execution choice in a game that promises no killed Arcana.

Replace “spare their life” with reciprocal offers to bear the loss:

- Wystan: **“Let her keep the sea. I can leave.”**
- Elsbeth: **“Let him keep his hall. I’ll cross.”**

Those pleas surrender a future, rather than inventing a death threat. Both explicitly ask the Fool to witness/arbitrate, and both accept the crossing.

Use three successful separations as visible, retained encounter progress. Each produces an admission and a lasting fracture in the mirrored office. The third produces disarmament and the reciprocal pleas. A peaceful witness route earns the same admissions through guarding, rigging and timing. Neither requires Union.

To honour **Wystan’s plea**, approach him on the west half-span and hold Interact to offer the guiding hand toward the east. Elsbeth assents; Wystan voluntarily crosses. On the completed crossing, atomically fire `WS_LOVERS_UNBOUND` and `WS_DIVIDE_EASTMARRIED`.

To honour **Elsbeth’s plea**, offer the corresponding hand on the east half-span; Wystan assents; she crosses west. Fire `WS_LOVERS_UNBOUND` and `WS_DIVIDE_WESTMARRIED`.

Preview whose home is relinquished before the hold. Release cancels until commitment. The completed crossing is authored safely; accidental platform failure must not select a bank or injure a Lover. Existing consequences remain: one home retained, one person displaced, one town’s anticipated wedding future lost. [MQ06:397](/home/betty/Projects/tarrock/docs/quests/main/MQ06-the-longest-engagement.md:397), [MQ06:699](/home/betty/Projects/tarrock/docs/quests/main/MQ06-the-longest-engagement.md:699)

This merges the director’s fight, Sol’s consenting arbitration and the embodied hand across. It avoids round 1’s conflicting descriptions of which person is held and which crosses.

**Cost and quality:** two routes need two complete progress/failure contracts, readable commitments, interruptions, save states, dialogue and aftermath verification. Shared arenas and objectives reduce duplication; they do not eliminate that work. The finale also needs a borrowed version of every office. GDD’s iteration clause applies equally to both routes. [GDD.md:80](/home/betty/Projects/tarrock/docs/GDD.md:80)

The largest gains are Lovers, Hierophant, Temperance, Devil and Tower. Hermit, Hanged Man and Star lose distinction if forced into ordinary combat. Death’s peaceful alternative would be card-defensible, but would replace a major dramatic contract; it deserves a full redesign if chosen.

**OPTIONS:** **Lean:** selective branching as above. A universal fight option is possible only by revising the protected exceptions openly. Retaining existing encounter forms while making approaches more flexible is the smallest option.

**DISAGREE:** With universalizing combat. Also with treating round 1’s Lovers agency objection as settled: consensual arbitration is itself a meaningful choice.

---

**R4 — Quest-by-quest pass**

**RECOMMENDATION:** Audit each quest as an executable state transition before polishing its prose. The table below gives the current main-quest changes and the work required under the proposed directions.

**WHY:** Quest numbers are card numbers, not progression order. All MQ01–20 also grant their corresponding Trump, append the Reading and update act counts. First/third/seventh acquisition rules must apply regardless of quest number. [quests/README.md:12](/home/betty/Projects/tarrock/docs/quests/README.md:12), [progression.md:71](/home/betty/Projects/tarrock/docs/design/progression.md:71)

Verdicts include the proposed 3D/globe consequences; “works with edits” does not mean the existing encounter concept fails.

| Quest | Changes: flags, world, NPCs, systems | Requires/assumes | Order/latent hazards | Hand-waved interaction | Recommended paths | 3D/globe consequence | Verdict |
|---|---|---|---|---|---|---|---|
| [MQ00](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:289) | No `WS_*`; tutorial, wooden dog, first rest, arrival at Prestige | Isolated Cliff; sanctioned one-way leap | Campsite ages and moving Cliff daylight need outside-Reading time | Leap commitment and cancellation | Physical threshold hold | Define metaphysical boundary and reveal; ordinary jump must not bypass commitment | **works with edits** |
| [MQ01](/home/betty/Projects/tarrock/docs/quests/main/MQ01-the-greatest-trick.md:460) | `WS_MAGICIAN_UNBOUND`; `WS_TROUPE_TRAVELING` / `WS_TROUPE_SETTLED`; audience freed, roads reopen, touring act or market; Ferridge mourns | Three stubs; observation lesson; available without earlier Trump | Late arrival, Sun-dependent lighting, troupe locations | Balance, Harry/herding, optional first cast | Shell fight / assisted finale | Stage transition and tiny rose tell need camera validation; opening dusk needs placement | **works with edits** |
| [MQ02](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:756) | `WS_PRIESTESS_UNBOUND`; visible doors, opened library, dreaming barks; Amity remembers gossip | Examination and honest reporting | Fixed moon-shadow fails after global celestial motion | Facts behind each lie; stealth reset; explicit challenge | Examination / shadow duel | Replace permanent outdoor shadow with a reliable architectural clue | **works with edits** |
| [MQ03](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:510) | `WS_EMPRESS_UNBOUND`; harvests complete, food halves in price, vines recede, famine closures; family and Nettle react | Traversable grain and crown-rose access | Empress, Death and Sun own different agricultural effects | Optional billhook becomes mandatory; safe pruning route | Defensive pruning / tending | Jump/climb cannot accidentally bypass every approach; canopy changes need navigation updates | **works with edits** |
| [MQ04](/home/betty/Projects/tarrock/docs/quests/main/MQ04-set-in-stone.md:681) | `WS_EMPEROR_UNBOUND`; gates/curfew release, crime returns; Anselm and Nan gain aftermath | Writ or checkpoint bypass; four Edicts | Lawful-hour loops must work before Sun; acquired slots vary | Grip/haul, amended rota, actual writ representation | Edict-breaking / accountable amendment | Moving-colossus attachment and camera; local radial up | **works with edits** |
| [MQ05](/home/betty/Projects/tarrock/docs/quests/main/MQ05-the-same-old-song.md:600) | `WS_HIEROPHANT_UNBOUND`; new bells, ceremonies/festivals; Linnet sings, Tolliver mourns | Rhythm tutorial and pipe access | Local sky override; Divide wedding before Hierophant | Timed action, pipe turning; three pipes versus extra master pipe | Sabotage / new cadence | Rooftop routes and visual rhythm cues; shared sky | **works with edits** |
| [MQ06](/home/betty/Projects/tarrock/docs/quests/main/MQ06-the-longest-engagement.md:695) | `WS_LOVERS_UNBOUND`; bank branch; bridge and traffic; chapel/hall futures diverge; ferry trade ends | Both towns’ stakes made legible | Ceremony independence; delayed bridge completion; Pell/Sculley overlap | Standstill progress, consent, physical bank commitment | Paired fight / witnessing, shared plea-and-crossing finish | Globe travel must not erase the bridge’s local value; safe authored crossing | **needs redesign** |
| [MQ07](/home/betty/Projects/tarrock/docs/quests/main/MQ07-the-triumph.md:604) | `WS_CHARIOT_UNBOUND`; procession stops, fast travel and mount, trade caravans; Pike/Tallow react | Catch and board on foot | Past may be locked; troupe may already be travelling; baseline mount conflicts with slot grant | Reins grip/pull and release failure | Roof fighting / evasive boarding; shared halt | Curved moving platforms, camera, streaming at mount speed | **works with edits** |
| [MQ08](/home/betty/Projects/tarrock/docs/quests/main/MQ08-the-gentlest-hand.md:537) | `WS_STRENGTH_UNBOUND`; neutral beasts, friendly lion, rescue hunts; Coz loses culling trade | Calm rather than damage | Earlier animal choices; distinguish neutrality from Tame’s equipped benefit | Calm/stamina feedback, easing input, recovery | Single grapple-calming encounter | Hand/jaw contact, constrained camera, accessible hold/toggle | **works with edits** |
| [MQ09](/home/betty/Projects/tarrock/docs/quests/main/MQ09-the-light-on-the-mountain.md:523) | `WS_HERMIT_UNBOUND`; Dim stars, returning travellers; `HERMIT_ANSWER`; Fenner loses guests | Followable light and readable route | Star/Sun combinations; tea may occur during daylight | Catch trigger; licensed later answer callbacks | Single chase and tea | Restore consistent sky; prevent camera/height from making route unreadable | **works with edits** |
| [MQ10](/home/betty/Projects/tarrock/docs/quests/main/MQ10-round-and-round.md:577) | `WS_FORTUNE_UNBOUND`; cycling luck districts and drops; lucky/cursed residents exchange fortunes | Rotating arena and brake-shoes | Luck schedule must run independently of Sun; office-loop motion needs stasis classification | Release interactions; fair hazard table and completion | Smash / operate releases | Moving ring, changing up and camera comfort must compose | **works with edits** |
| [MQ11](/home/betty/Projects/tarrock/docs/quests/main/MQ11-the-adjourned.md:315) | `WS_JUSTICE_UNBOUND`; cases/prisons empty, three dangerous releases, disputes; Pettibone loses his queue | Mock trial teaches stored damage | Automatic Rose regrowth must not become arbitrary misconduct; Sun can already be unbound | No defined cumulative win; stagger, doubled tactics and history counters undefined | Duel / finite evidence case | Scales and bell readable from movable camera; remove “later card” assumption | **needs redesign** |
| [MQ12](/home/betty/Projects/tarrock/docs/quests/main/MQ12-a-change-of-perspective.md:559) | `WS_HANGEDMAN_UNBOUND`; wood rights itself, routes change, anxious barks soften; Bracken/Wick affected | Supplied gravity traversal; safe lower restart | Reward is equipped feather-fall, not unconditional immunity; preserve side-quest objects during righting | Grip/release, inversion comfort, return positioning | Single ordeal | Defines the local-gravity contract reused on planet; safe camera alternative | **works with edits** |
| [MQ13](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:750) | `WS_DEATH_UNBOUND`, `CONFESSED`; mortality/seasons, funerals, emptied vigil houses, Hollows; Corlin’s death | No prerequisite; sincere duel | Knowledge survives phase-two loss; Dancer may have told truth first; late deaths need timing | Private knowledge save; death trigger; slot-aware tutorial | Earned duel, potentially defensive mastery | Flat candle arena is straightforward; seasons remain office-governed | **works with edits** |
| [MQ14](/home/betty/Projects/tarrock/docs/quests/main/MQ14-the-perfect-measure.md:643) | `WS_TEMPERANCE_UNBOUND`; flow/drainage, new land/caves, crafting; Delphine’s work and Elgin’s bridge change | Credible outlets and accessible redirects | Drainage cannot wait for seasons; crafting versus Blend Past duplication | How pours are caught/turned; carrying blend; crafting contract | Strike windows / finish blend | Water levels measured against local sea surface; update routes/colliders safely | **works with edits** |
| [MQ15](/home/betty/Projects/tarrock/docs/quests/main/MQ15-terms-and-conditions.md:625) | `WS_DEVIL_UNBOUND`; chains release, families reunite, some return; optional progression costs | Three honest clauses; any loadout, including empty | Permanent petal cost lacks owner; retries must not charge repeatedly; duplicated mirror gimmick | Reading/signing, liabilities, release terms and cost lifetime | Contract fight / explicit relinquishment | Pit stays roofed; chains, camera and radial gravity; Pip’s exclusion stays voluntary | **needs redesign** |
| [MQ16](/home/betty/Projects/tarrock/docs/quests/main/MQ16-already-falling.md:523) | `WS_TOWER_UNBOUND`; collapse, cave routes, storms; Balen survives, homes damaged, Sorrel/Harrow lose purpose | Climb/descent possible with no Trump | Impossible two-Past synergy; storms must demonstrate without Sun | Rope swing; collapse recovery; peaceful summit offer | Summit duel / shared abandonment | Planet blocks universal skyline; collapse requires controlled physics/navigation replacement | **works with edits** |
| [MQ17](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:618) | `WS_STAR_UNBOUND`; wells/stars; warm or dim Mere, Esther present/absent | No combat population; three vigil tasks | First-Trump arrival; Star/Sun/Hermit visibility; dim branch lacks owned persistent representation | Sit completion/persistence; raised weapon versus confirmed hit | Vigil / unilateral attack contingency | Safe low camera; daylight variant; no mandatory wait for astronomical night | **works with edits** |
| [MQ18](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:651) | `WS_MOON_UNBOUND`; fog/curse lifts, people revealed, illusion penalties removed; Pip enters, Ivy remains unresolved | Any qualifying true light | Ownership versus cast; Sun at night; all entry directions; Pip absent on defeat | Mirror snapshot, guaranteed howl trigger, honest nonretaliatory progress | Mirror fight / refuse reflection | Fog gate must cover aerial approaches; spherical distance cannot silence required howl | **works with edits** |
| [MQ19](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:584) | `WS_SUN_UNBOUND`; sunset, daylight cycle/nocturnal systems, cooling/drought relief; Aurel grows, Bramble loses certainty | Shadow-readable contest; no previous Trump | Clock phase/longitude; Star/Hermit; growth before Death | Solar synchronization and office-specific maturation | Duel / shadow game | Shared moving sun, readable shadows, local sunset rather than simultaneous planet-wide sunset | **works with edits** |
| [MQ20](/home/betty/Projects/tarrock/docs/quests/main/MQ20-the-last-trumpet.md:377) | `WS_JUDGEMENT_UNBOUND`; goodbye wave, shrines, blooming graves; Fennimore leaves | Currently Death and therefore `CONFESSED` | Legal Act I visit; unstarted waiting quests; optional latent gate changes everything | Kill timing never explains permanent closure without Reap; no guaranteed finite progress | Repaired combat / guiding release | Terraces straightforward; wave is authored, not a literal visible planetary broadcast | **needs redesign** |
| [MQ21](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:302) | `WS_WORLD_UNBOUND` only on turn; True/Early Shuffle; Refusal continues play | Always accessible; borrowed phases require no unowned power | Yield versus unbinding; private truth; Refusal→more quests→True; changing recital eligibility | Borrowed noncombat offices, yielded save, replay policy, final commitment | Earned encounter; separate turn/refusal acts | Axis/proxy distinction; spherical gathering montage; no global sightline assumption | **needs redesign** |

For Justice, I favour a cumulative resolved total: successful pre-bell dumps bank **raw** damage; misconduct only increases threatened return. For Judgement, specify an actual release window that closes graves permanently. Presently “before the meter fills” and “after reset” do not explain why a dead spirit becomes ineligible for the next resurrection. Those are missing rules, not tuning values.

For MQ21, borrowed offices must have explicit completion conditions and supplied tools. Priestess can test an honest return; Lovers an asymmetric separation; Hermit following a light; Hanged Man a chosen release; Star a short deliberate stillness. Completing an echo must never fire its regional unbinding or branch flags.

**Side-quest audit:** the working tree contains **69 `SQ-*.md` files**, plus `SLATE.md`, rather than approximately 55. Audit the promoted quest files; the slate explicitly defers authority to them. [SLATE.md:20](/home/betty/Projects/tarrock/docs/quests/side/SLATE.md:20)

Use one review card per quest:

| Field | Required answer |
|---|---|
| Purpose | What human problem and card/theme does this quest express? |
| Availability | Exact prerequisites; independent discovery route; before/after relevant unbindings |
| State | Global flags, local quest/NPC memory, inventory and progression changes |
| Interaction | Start, input, feedback, progress, completion, cancel, failure, recovery |
| Consequence | Immediate result, delayed result, affected NPCs/places/systems |
| Ordering | Relevant flag combinations, interrupted completion, arrival after resolution elsewhere |
| Persistence | Leave/re-enter, save/load, repeated interaction, streamed-out actors |
| Spatial contract | Routes, gravity, water, camera, mount, Pip and boundary behaviour |
| Ownership | Every new fact has a named SSOT owner |
| Verdict | Works as is / edits / redesign; concrete director decision if needed |

Start with the main quest’s dependent side quests, then its shared NPCs, then cross-region consequences. Review one quest at a time, while retaining a small dependency register. Exercise meaningful orders and interruptions rather than attempting every possible flag permutation.

Verified issues worth entering immediately:

- **Prestige settled branch:** packing and compulsory departure are unconditional after Magician. Add travelling/settled variants and durable locations. [SQ-PRESTIGE-01:200](/home/betty/Projects/tarrock/docs/quests/side/SQ-PRESTIGE-01-the-vanishing-act.md:200)
- **Goat discovery requires taking a Calling**, contradicting its “never gated content” rule; pre-Sun dusk/morning scheduling also needs an explicit model. [SQ-MAW-03:16](/home/betty/Projects/tarrock/docs/quests/side/SQ-MAW-03-the-thirteenth-goat.md:16), [callings.md:38](/home/betty/Projects/tarrock/docs/design/callings.md:38)
- **Four generations outlived during deathlessness** conflicts with the proposed stasis rule. Four simultaneously living generations could maintain the rota instead. “The Hallows” itself is a valid family plural, not an error. [SQ-STILLMARSH-02:29](/home/betty/Projects/tarrock/docs/quests/side/SQ-STILLMARSH-02-the-family-that-waited-right.md:29)
- **Diving lacks an owned player verb.** Decide swimming/diving before treating the Mere exploration as executable. [SQ-MERE-01:31](/home/betty/Projects/tarrock/docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:31)
- **Rim-Watcher needs a post-Yield/Refusal variant.** Its claim to observe no identity or ending knowledge no longer describes every legal visit; its observation trigger must also coexist with MQ21’s wreath entry. [SQ-AXIS-02:37](/home/betty/Projects/tarrock/docs/quests/side/SQ-AXIS-02-the-rim-watcher.md:37)

**OPTIONS:** **Lean:** state/interaction audit first, screenplay amendments second. A dialogue-first rewrite would repeatedly reopen already-polished scenes as mechanics settle.

**DISAGREE:** With using card number as evidence of journey depth. MQ17’s “card 17 is deep enough” tutorial assumption is explicitly wrong under open order. [MQ17:411](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:411)

---

**R5 — Revisit round 1**

**RECOMMENDATION:** Retain most of the structural recommendations, reopen the sky and engine calculations, and distinguish artistic leans from consistency requirements.

**WHY:** The twist depends on voluntary completion, irreversible releases and remembered sequence. It does not depend on flat geography, universal combat, or a particular engine. Current ending, knowledge and stasis contradictions still exist independently of those new proposals. [narrative.md:27](/home/betty/Projects/tarrock/docs/design/narrative.md:27), [world.md:237](/home/betty/Projects/tarrock/docs/design/world.md:237)

Costs below describe reversing the choice **after implementation**, rather than editing today’s prose.

| Round-1 item | Still holds? Smallest version / lean | Cost to reverse later |
|---|---|---|
| World unbinds on card turn | **Yes.** Yield earns/permits release; turn completes it. Reconcile office language explicitly. | High: ending states, Refusal and save migration |
| Reading has 21 positions, World last | **Yes, as a recommendation.** Twenty ordered regional cards plus fixed World; approve its staging explicitly. | Medium/high: recital, UI and finale composition |
| Saved Dancer-yielded value | **Yes.** Persistent earned encounter completion; later ending eligibility reads current world state. | Low to add now; serious return-state bugs if omitted |
| Fool dealt last; Dancer held whole deal plus 300 overdue years | **Yes.** Use an epilogue time ellipsis; globe “outside” is jurisdictional. A timeless Cliff remains an optional additional claim. | Medium: cosmology and epilogue |
| Private Fool-knows value apart from `CONFESSED` | **Yes.** Save at revelation, preserve through defeat/Refusal; public news remains separately handled. | Medium: dialogue and saves |
| No births, aging or deaths during Stall; Death owns seasons | **Lean yes.** Ordinary lives held, memories/actions continue; no retroactive aging; Aurel’s maturation is an office-specific exception. | High: population history and most regional writing |
| Authored Fool with cosmetic outfits | **Still a taste lean.** A globe supplies no new argument against customization. | High after wardrobe, facial acting and cinematics proliferate |
| Jump and marked climbing; no free-climb | **Provisionally yes.** Independent jump and shared grip/mantle contract. Greater openness can justify reopening climb scope. | High after routes and gates are authored |
| Side-view becomes authored-camera set-pieces | **Yes.** Preserve dramatic spaces, adapt camera to local up and comfort requirements. | Medium/high |
| Main journey 20–30 h | **Provisional target only.** Measure actual travel, encounters and quiet time; circumference is not content. | Low early; high after world scale is fixed |
| Leap and final turn are physical commits | **Yes.** Fresh, cancellable commitment; accessible equivalent; leaving the wreath deliberately selects Refusal. | Low/medium |
| Five revive Futures share one charge/rest | **Yes.** One saved allowance across swapping/loading, including defeat prevention. | Medium balance/save impact |
| Moon owns reversed-build fight; Devil changes | **Yes.** Devil expresses accepted dependencies and release. Priestess’s delayed action echo should stay distinct from full-loadout mirroring. | Medium combat/content work |
| **Split: engine** | **Reopen.** Lean Unity for literal spherical production; compare against Godot using the representative spatial prototype. | Very high after region/tool production begins |
| **Split: bound region sky after Sun** | **Changed lean:** one geometric sky on a true globe; local atmosphere and routines remain bound. | Very high after lighting puzzles and arrival scripts |
| **Split: Lovers** | **Merge:** paired confrontation, reciprocal sacrifice, consenting physical crossing. | Medium now; high after two-character capture/animation |
| **Split: true light** | **Ownership lean retained.** Permanent traversal qualification independent of slot, Fortune and local sunlight; casts enhance it. | Medium: gate, presentation and build assumptions |
| **Split: verb ownership** | **Lean new `interaction.md`:** shared grip, commitment, targeting and work contracts; combat owns combat semantics; technical owns bindings. | Low now; expensive if bespoke controls spread |
| **Split: mounted feather-fall** | **Lean baseline mount on MQ07**, with Triumph Past improving summoning; Overturn Past can then affect rider and mount. This requires explicit approval. | Medium: traversal pacing, mount persistence and Trump value |

**Q2, closely:** a globe removes a literal world edge; it does not resolve when the next Fool arrives. Keep the closing-age arrival model and explicitly separate a new deal’s beginning from its later Fool’s dawn. The Cliff need not acquire a new time dimension merely to support an ellipsis.

**Q4, closely:** latency does not decide sky ownership. Choose between one celestial geometry and supernatural regional overrides. On a true globe I favour the former.

**Q5, closely:** earlier engine recommendations were based largely on a Cliff and existing services. A planet makes controllers, navigation, streaming, authoring and memory the decisive evidence.

**Q7 and Q10, closely:** embodiment improves the Lovers and the ending only when the player understands the commitment. A held hand without destination feedback can be less legible than a menu.

**Q13, closely:** “no aging” does not mean nobody made a decision during the Stall. A resident could have signed a contract thirty years ago. Do not mechanically replace every shorter duration with three hundred years. Conversely, Wren’s claim to have sat there since before her mother’s birth needs reconciliation if births were suspended. [MQ01:126](/home/betty/Projects/tarrock/docs/quests/main/MQ01-the-greatest-trick.md:126)

Classify stasis by **held completions and permitted repeating office actions**, rather than simply “people move, environment does not.” The Wheelhouse’s hazards, procession and recurring pours cross that simplistic boundary.

**OPTIONS:** The table marks my leans. The most consequential director choices remain planetary presentation, celestial ownership and how broadly encounters branch.

**DISAGREE:** With treating round-1 consensus as authorization. Also with claiming that a peaceful Death encounter inherently betrays tarot; it would instead revise Tarrock’s particular dramatic design.

---

**R6 — Lead’s mechanical diff**

**RECOMMENDATION:** Keep the arithmetic, registration and owner-alignment corrections, but separate the fixed finale staging for explicit adoption and close the following inconsistencies.

**WHY / OBJECTIONS:**

1. **The Reading staging is a canon choice bundled with count repair.** Saying “twenty collectible Trumps” is mechanical. Declaring that the player deals the first twenty positions and that The World is face-down at their end settles round-1 Q1’s proposed composition. I support it, but it should not be represented as an unadopted recommendation. [narrative.md:103](/home/betty/Projects/tarrock/docs/design/narrative.md:103), [narrative.md:116](/home/betty/Projects/tarrock/docs/design/narrative.md:116)

2. **The new empty World niche conflicts with the generic alcove rules.** The revised True approach deliberately leaves one hollow, while the next sentence makes every hollow a borrowed phase. Explicitly restrict borrowed alcoves to I–XX. The same passage still claims card order is also arbitrary player order; the later rearrangement correctly distinguishes them. [MQ21:119](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:119), [MQ21:132](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:132)

3. **“20-phase gauntlet” needs qualification.** There are **up to twenty borrowed phases, followed by the Dancer duel**. The changed wording can still be read as twenty total phases. Also, the count pass leaves “other 16” farewells after five regional examples: there are twenty non-Axis regions, so fifteen remain, with the Axis coda separate. [arcana.md:533](/home/betty/Projects/tarrock/docs/design/arcana.md:533), [MQ21:244](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:244), [MQ21:672](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:672)

4. **The swapped MQ17 bark is correctly ordered but still insufficiently conditioned.** It now comes from the Mere’s shingle, where night already existed; “not one star” also fails as a world-wide claim if Hermit restored the Dim’s stars. Restrict speaker/location and require that the relevant first night was actually witnessed. The added deferral of Star-before-Sun is correct. [MQ17:480](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:480), [world.md:221](/home/betty/Projects/tarrock/docs/design/world.md:221)

5. **Revive correction leaves a contradictory local enumeration.** Reveille Future still says “this, Passage, or Bloom.” Replace that duplicated membership list with the progression owner link. The five-member/shared-rest correction itself follows the existing general rule. [arcana.md:517](/home/betty/Projects/tarrock/docs/design/arcana.md:517)

6. **The new README links have untracked targets.** The two sculpt/pipeline documents exist locally but are outside the tracked diff. Include their intended documentation changes in a separately reviewable scope, or keep these new links out of the mechanical patch; otherwise the published patch depends on files it does not contain. [README.md:29](/home/betty/Projects/tarrock/docs/README.md:29)

The **57 reachable recital cells are correct under current gates**: eighteen possible first cards, twenty possible middle cards, nineteen possible last cards. The Judgement replacement is reachable. Nan’s revised chronology is independently supported by her already-canonical three hundred years of filing. Remapping follows the existing combat owner. I have no objections to the remaining listed mechanical changes.

Unchanged blockers identified elsewhere—MQ20’s missing Act I case, knowledge timing, Star branch persistence, Refusal state and stasis rules—remain open; the diff has not adopted their round-1 solutions.

**OPTIONS:** **Lean:** retain mechanical corrections and present fixed World staging as a distinct director decision. Any later gate change must recalculate recital reachability.

**DISAGREE:** With describing the entire diff as purely mechanical. Most of it is; the explicit Reading composition goes beyond arithmetic.

**TOP 8 DIRECTOR DECISIONS**

1. Is literal spherical circumnavigation essential, or is connected regional travel on a globe sufficient?
2. Does Sun restart one geometric celestial cycle, with local atmosphere replacing frozen sky overrides?
3. Approve the Axis’s surface location, its visibility exception, and the Cliff’s outside-Reading boundary.
4. Choose the engine after a curved-world prototype covering mount, Pip, Overturn, streaming and saves.
5. Choose selective encounter branching or explicitly replace the protected noncombat exceptions.
6. Approve the Lovers merge: reciprocal offers to leave home, consensual arbitration and physical crossing.
7. Retain Death→Judgement, or authorize latent Judgement with its narrative and recital consequences.
8. Approve the minimum state/verb contracts before the sequential quest rewrite.

**OPEN RISKS**

- Physical planetary geography and unrestricted regional sky claims could become mutually incompatible.
- Latent rewards could make successful unbindings feel invisible or causally arbitrary.
- Universal combat could erase the encounter variety that carries the tarot meanings.
- Bespoke quest prose could continue outrunning executable interaction definitions.
- Refusal and interrupted revelations could corrupt ending eligibility or character knowledge.
- A planetary content pipeline could produce disconnected terrain, waterways and navigation.
- Global consequence waves could invalidate side quests before their discovery.
- Engine commitment without measured memory and authoring evidence could force a costly restart.