VERDICT: CHANGES  
SCORE: 6/10

Reviewed the working tree at `da5e4ed`. The central premise holds together; the largest problems concern finale state, legal play order, and interactions whose prose has advanced beyond their system definitions.

### A. Contradictions and SSOT violations

S1 [blocker] `docs/design/narrative.md:137` The True Shuffle’s prerequisite includes the Arcanum being completed by that ending. Evidence: “all 21 unbound, then MQ21”; `docs/design/arcana.md:535`: “Unbind all 21 first”; `docs/quests/main/MQ21-the-shuffle.md:596`: turning the card fires `WS_WORLD_UNBOUND`. Before that, only twenty other Arcana can be unbound. Question/fix: Define the counts and distinguish defeating the Dancer, unbinding The World, and turning its card.

S2 [blocker] `docs/design/world.md:267` Global sunlight and quest-local sky locks disagree. Evidence: “every region’s light, shadows, and time-of-day content follow the one global clock”; MQ02:51 says its moon remains “nailed”; MQ05:48 says “but not here”; MQ09:47 says the moving sun cannot lift the Dim’s dusk; MQ17:362 says the Mere “does not produce” dawn. Question/fix: Does Sun free every region’s sky immediately, or do local Arcana retain lighting overrides?

S3 [blocker] `docs/design/arcana.md:550` Mounted feather-fall requires two simultaneous Past effects. Evidence: “Triumph + Overturn: mounted feather-fall”; Triumph’s mount is Past at :215, feather-fall is Past at :326, while `progression.md:31` provides one Past slot. MQ16:401 explicitly stages both together. Question/fix: Decide how this combination works within the three-slot equipment rules.

S4 [should] `docs/quests/main/MQ07-the-triumph.md:420` Reward tutorials assume slots that legal play order may leave locked. Evidence: “summon the Chariot … Triumph in the Past slot”; `progression.md:76` unlocks Past only upon holding three Trumps. MQ13:580 assumes Present is “open since MQ01” and says Passage’s other effects “come slotted with it”; MQ17:413 assumes card number means Present is already unlocked. Question/fix: Apply acquisition-count conditions to every reward tutorial, including first-Trump arrivals.

S5 [should] `docs/quests/main/MQ18-the-path-that-lies.md:404` The Anti-Fool copies two different loadout snapshots. Evidence: “EXACT current Pocket Spread” followed by “as slotted at the border Waystation”; `progression.md:57` permits swapping anywhere outside combat. Question/fix: Specify when the mirror snapshot is captured and whether subsequent swaps affect it.

S6 [should] `docs/design/progression.md:64` Revive membership and reset limits are ambiguous. Evidence: the once-per-rest rule names “Reveille, Passage, and Bloom”; `arcana.md:448` gives Wish a full reblossom “once per fight,” while Rite at :174 also prevents defeat at the last petal. Question/fix: Enumerate all revive/prevent-defeat effects and give them one explicit shared reset contract.

S7 [should] `docs/quests/main/MQ03-the-endless-harvest.md:138` Quest scripts introduce player-system canon before its owners do. Evidence: the carried “orchard blade” becomes mandatory “billhook traversal” at :152; MQ15:304 introduces a “persisting reduction” in maximum Rose capacity, still awaiting `progression.md`’s decision at :673. Question/fix: Promote these tools and progression exceptions into their owning docs before treating the scripts as settled.

S8 [should] `docs/quests/main/MQ01-the-greatest-trick.md:113` Named characters remain quest-only canon. Evidence: WREN is introduced here and Ferridge at :145; `SQ-PRESTIGE-01-the-vanishing-act.md:21` introduces Bram and Wyn. None has an entry in `characters.md`, despite its ownership declaration at :3. Question/fix: Register these named characters in the character SSOT.

S9 [should] `docs/design/art-audio.md:234` Launch accessibility requirements disagree. Evidence: “Full control-remapping … aspirational, gated behind the mobile port”; `combat.md:341` requires “Full input remapping,” and `technical.md:68` requires runtime rebinding. Question/fix: Establish one launch requirement and link to it elsewhere.

### B. Glossary drift

S10 [should] `docs/quests/side/SQ-STILLMARSH-02-the-family-that-waited-right.md:17` The family’s surname changes. Evidence: “the Hallows,” repeated at :28 and :31; `characters.md:498` defines “The Hallow family,” and the quest itself uses “One Hallow” at :38. Question/fix: Standardize the surname as Hallow.

S11 [should] `docs/GLOSSARY.md:3` The glossary does not fulfill its declared terminology ownership. Evidence: “every proper noun and term of art”; absent recurring terms include **Bataleur** (`arcana.md:76`), **Anti-Fool** (:462), **World-Tree** (:317), named Trumps such as **Manifest** (:83), and named Minors such as Flick (`characters.md:261`). Question/fix: Add canonical spellings or explicitly narrow the glossary’s ownership and provide an authoritative name index.

### C. World-state flags and order independence

The audit found no duplicate primary `fires` entries, no orphaned primary matrix rows, and no invalid quest-ID prerequisites.

S12 [should] `docs/design/world.md:209` Four branch flags appear inside other flags’ descriptions but lack their own matrix rows. Evidence: `WS_TROUPE_TRAVELING` / `WS_TROUPE_SETTLED` here and `WS_DIVIDE_EASTMARRIED` / `WS_DIVIDE_WESTMARRIED` at :214; :205 specifies “one flag enum per row.” Question/fix: Add individual definitions, firing ownership, and mutual-exclusion rules for all four.

S13 [should] `docs/quests/main/MQ17-the-vigil.md:624` A permanent regional branch is represented only as a “sub-state of the same flag.” Evidence: permanent darkness, Esther’s absence, and a different bark pool all use `WS_STAR_UNBOUND`; `world.md:225` records none of this distinction. Question/fix: Define the persistent outcome and its representation in the world-state owner.

S14 [should] `docs/quests/main/MQ20-the-last-trumpet.md:554` Judgement has no Act I goodbye-wave variant. Evidence: only `ACT_III` and `ACT_II` branches are authored at :554 and :561; its sole prerequisite is Death at :8. Death first and Judgement second remains Act I under `world.md:277`. Question/fix: Author the Act I case without adding an unintended story gate.

S15 [should] `docs/design/world.md:301` A canonical Reading motif is unreachable. Evidence: “Death unbound last of the 20”; Judgement requires Death at :94. MQ13:644 similarly claims “Every other region got its waking before us.” Question/fix: Express the latest legally possible Death position and adjust its dialogue.

S16 [should] `docs/quests/main/MQ17-the-vigil.md:480` The Sun/Star sequence barks are assigned backwards. Evidence: Sun-then-Star receives “the stars were already waiting” at :483; the not-yet-Sun branch receives “First true night … not one star” at :495. `world.md:298` assigns those meanings oppositely. Question/fix: Correct the conditions and ensure the first-night bark cannot play before a first night exists.

S17 [should] `docs/quests/side/SQ-PRESTIGE-01-the-vanishing-act.md:200` The side quest assumes every freed carnival departs. Evidence: “whichever choice … crates are loaded by morning”; MQ01:428 allows the Troupe to settle permanently as shopkeepers. Question/fix: Provide traveling/settled variants and a durable encounter location after departure.

### D. Arcana meanings, deaths, and unbinding beats

No unsupported traditional-card interpretation or killed Arcanum was established. The scripts generally preserve office release → returned name → voluntarily given Trump.

The Star deliberately places her gift on the boards (`MQ17-the-vigil.md:446`); this reads as an intentional gift rather than dropped combat loot. The World’s no-Trump exception is explicit in `arcana.md:540`. Its unbinding-state problem is S18.

### E. Narrative, endings, and CONFESSED

S18 [blocker] `docs/quests/main/MQ21-the-shuffle.md:304` Refusal restores an office the preceding scene explicitly released. Evidence: “The office cracks”; :325 calls the predecessor “freed”; :826 has them resume “the office” and hold the world again. `world.md:233` says no unbinding is reversible. Question/fix: Define whether the yield releases The World or merely makes release possible, then align Refusal and flag timing.

S19 [blocker] `docs/design/narrative.md:151` Refusal promises mortality even when Death remains bound. Evidence: “alive-but-mortal at whatever state it has reached. NPCs age”; MQ21:848 correctly conditions aging on `WS_DEATH_UNBOUND`, whose effect belongs to `world.md:221`. Question/fix: Make the ending owner explicitly preserve the current mortality state.

S20 [blocker] `docs/design/narrative.md:93` Act III’s universal knowledge is not guaranteed by its triggers. Evidence: “everyone knows it is ending” at :95; acts advance by count, while confession remains optional and its pressure is “soft … only” at :88. Fifteen other unbindings can occur without Death. Question/fix: Decide how an unconfessed Act III learns the truth, or revise its knowledge premise.

S21 [should] `docs/quests/main/MQ13-an-ending.md:451` Hearing the confession and recording it are separated by another fight phase. Evidence: the truth is confirmed at :485, but `CONFESSED` activates only after victory at :598 and `world.md:280`. Losing phase two leaves the player informed while scripts still treat them as uninformed. MQ21:376 provides another truth-telling route before Refusal. Question/fix: Distinguish player knowledge, public knowledge, and MQ13 completion, including retries and returns.

S22 [should] `docs/quests/main/MQ05-the-same-old-song.md:486` An unconditional dialogue option assumes the confession has happened. Evidence: “the same day we found out they’ll run out,” referring to the years ahead; MQ05 has `requires: []` at :8. Question/fix: Gate this response on the appropriate knowledge state.

S23 [should] `docs/design/combat.md:201` The invariant defeat scene conflicts with Pip’s MQ18 location. Evidence: Pip approaches the fallen Fool and licks them; :214 makes the loop “invariant across the whole game.” MQ18:655 says Pip enters the Mirrormarsh “for the first time” only after unbinding. Question/fix: Specify the defeat presentation while Pip remains outside.

S24 [should] `docs/quests/main/MQ21-the-shuffle.md:653` True-ending lines assume elapsed time and equipment state. Evidence: “folded up the same week”; :667 calls the ending “the second” sunset; :697 fixes the Rose at “three modest petals,” despite its eight-petal maximum in `progression.md:115`. Question/fix: Make these beats reflect the save or use wording that survives long playthroughs.

S25 [should] `docs/quests/main/MQ21-the-shuffle.md:758` The Early Shuffle contradicts itself about farewells. Evidence: “without a single line of farewell”; :782 says woken regions receive “their farewell lines exactly as in 10a,” also promised by the table at :869. Question/fix: Choose one montage contract for previously awakened regions.

### F. Systems versus story

The running clock, wages, and delayed rumors have an explicit reconciliation in `world.md:249` and `npc-system.md:89`; their existence alone is not a contradiction.

S26 [should] `docs/quests/main/MQ04-set-in-stone.md:218` Named-family chronology permits deaths during the deathless Stall. Evidence: Nan’s husband is “thirty years gone,” although `characters.md:353` says she has filed his correction for 300 years. `SQ-STILLMARSH-02:29` also describes a vigil rota that “outlived four generations.” Question/fix: Audit which deaths predate the Stall and how generations exist within its mortality rules.

S27 [should] `docs/design/art-audio.md:128` The universal stasis rule contradicts recurring activity and regional signatures. Evidence: “Nothing moves on its own” and displacement is “the one motion allowed”; :176 nevertheless freezes the procession mid-stride while MQ07:140 requires catching its moving tail. :174 makes Chantry bells “silent,” while `world.md:152` says they continually ring. Question/fix: Define permitted repeating activity separately from suspended environmental motion.

S28 [should] `docs/quests/side/SQ-MAW-03-the-thirteenth-goat.md:16` A side quest depends on a Calling and a pre-Sun night schedule. Evidence: “Take up … Shepherd Calling”; :28 triggers the hook “while herding,” and :17 says the goat leaves “every night.” `callings.md:38` prohibits Calling-gated content; `npc-system.md:116` enables time-of-day schedules only after Sun. Question/fix: Provide a Calling-independent discovery route and explicit before/after-Sun behavior.

S29 [should] `docs/design/arcana.md:235` Some Past effects duplicate changes already permanently granted when their card is obtained. Evidence: Tame makes beasts neutral, already global under `world.md:216`; Verdict at `arcana.md:302` unlocks disputes, already unlocked by `world.md:219`. Question/fix: Define what equipping these cards adds beyond their completed unbindings.

S30 [should] `docs/design/arcana.md:375` Elixir crafting points to a system specification that does not exist. Evidence: “carried elixirs +2 (system detail: progression.md)”; `world.md:222` independently unlocks crafting through Temperance’s unbinding. `progression.md` defines neither elixir carrying nor use. Question/fix: Specify crafting/use and distinguish the global unlock from Blend’s equipped benefit.

### G. 2D-dependency map

These are amendment sites for the proposed reversal.

S31 [should] `docs/GDD.md:24` The primary form, release relationship, and scale are explicitly 2D. Evidence: “Oblique top-down 2D”; :62 makes 3D a later “retelling”; :72 adopts 12–20 hours because of 2D compression. Related declarations remain at GDD:117, :177, :232; `technical.md:17`; `README.md:28`; `arcana.md:28` and :34. Question/fix: Replace the shipping-form declarations and explicitly reconsider the compressed scale target.

S32 [should] `docs/design/technical.md:55` Camera and presentation contracts assume a 2D canvas. Evidence: “1280×720 base viewport” and a persistent `Camera2D` at :56. `art-audio.md:216` frames conversations through an easing zoom; MQ17:326 requests a low, pulled-back water view. Question/fix: Define 3D travel, Focus, conversation, and encounter framing.

S33 [should] `docs/design/world.md:104` Six mandatory set-pieces and two additional views are organized around switching to profile. Evidence: :111–120 lists **MQ00 leap, MQ01 stage/under-stage, MQ04 colossus, MQ07 carriage roofs, MQ12 inverted ordeal, MQ16 ascent/descent**, plus **MQ19 sunset framing** and optional **Undervault cross-section**. The Spire description repeats this at :186; `GLOSSARY.md:41` defines the term. Question/fix: Decide which retain authored camera changes and what each becomes in 3D.

S34 [should] `docs/design/combat.md:44` The 2D decision removed traversal and combat verbs. Evidence: “No aerial moveset”; :110 removes jumping; :124 removes climbing; :132 makes drops contextual; :134 reserves climbs for scripted sequences. These choices recur in GDD:189, world:99, and technical:356. Question/fix: Explicitly retain or reopen jump, climb, contextual vault/drop, and aerial-combat decisions.

S35 [should] `docs/design/arcana.md:326` Every Overturn slot contains projection-specific semantics. Evidence: Past becomes marked-gap drifting; Present’s top-down reading is “TBD” at :327; Future redefines “airborne” at :328. `combat.md:138` and :356 carry the same restriction, while MQ12:433 still invites players to try the bubble. Question/fix: Define all three slots for 3D and replace their 2D limitations together.

S36 [should] `docs/design/combat.md:12` Combat readability is specified in the top-down grammar. Evidence: :102 uses “8-direction strafing”; :41 turns the launcher into grounded stagger. MQ01:302 relies on seeing a subtly wilting rose; MQ19:305–314 relies on reading the rider’s shadow through glare. Question/fix: Revalidate targeting, movement, occlusion, telegraph visibility, and shadow readability at the chosen 3D camera distance.

S37 [should] `docs/design/art-audio.md:145` Lighting implementation is sprite-specific. Evidence: shadows are a “flattened, skewed copy of the sprite”; :150 specifies “real 2D point lights”; :151 makes normal-mapped sprites optional. Question/fix: Replace these rendering rules while preserving held-hour and first-sunset behavior.

S38 [should] `docs/design/art-bible.md:219` Held objects and working poses use a sprite-overlay production contract. Evidence: tools are drawn “once per facing” and pinned to measured sockets; :239 defines frame anchors and front/behind flags; :243 treats unfoldings as per-facing morphs. `callings.md:93` assumes fixtures hide the lower body. Question/fix: Translate these into 3D attachment, animation, hand-placement, and workplace-visibility requirements.

S39 [should] `docs/design/art-audio.md:46` Production authority is split between historical 3D guidance and external 2D working documents. Evidence: current sprite standards live under `godot/art/` at :52; `art-bible.md:208` marks the 3D benchmarks historical and delegates replacements at :214 and :246. Question/fix: Establish the active production standard inside `docs/` and relabel superseded sections consistently.

S40 [should] `docs/final-claude-2d.md:177` The record proposes projection substitutions that never became owner-defined design. Evidence: painted Axis horizons, two-state Spire backdrops, and establishing plates at :179–183; its status at :3 is “NOT canon.” Question/fix: Preserve the visibility obligations in world:42 and arcana:417 while deciding their 3D realization in the owning docs.

No current tile-grid mandate appears in the scoped canon. The former four-metre hex contract is explicitly retired in `art-audio.md:60` and :99; returning to 3D does not itself restore it.

### H. Hand-waved interactions

S41 [should] `docs/quests/main/MQ06-the-longest-engagement.md:421` The Lovers’ actual menu is specified, but reaching it is not. Evidence: the fight “comes to a standstill”; :442 supplies confirmed east/west choices, and :390 supplies separation tools, but no completion condition connects them. Question/fix: What measurable player achievement opens the choice, and how does the encounter communicate progress or failure to reach it?

S42 [should] `docs/quests/main/MQ00-the-leap.md:372` The opening commitment is delegated to implementation. Evidence: “a button prompt vs. a final choice-dialog line … left to implementation.” Question/fix: What input commits the leap, what distinguishes it from an accidental fall, and can the player cancel?

S43 [should] `docs/quests/main/MQ01-the-greatest-trick.md:225` Balance tests name an input without defining its operation. Evidence: “timed balance input”; MQ06:328 similarly requires “timed balance and grip.” Question/fix: What does the player move or press, what feedback shows instability, and where does a failed crossing restart?

S44 [should] `docs/quests/main/MQ04-set-in-stone.md:294` Several bespoke traversal sequences lack a shared control contract. Evidence: “Grip … haul up” with stamina; MQ12:139 says “Hold the grab”; MQ16:194 introduces rope swinging; SQ-MERE-01:31 introduces diving. None is defined in the combat moveset/input contract. Question/fix: Which inputs initiate, steer, release, and recover from these actions, and which belong only to authored sequences?

S45 [should] `docs/quests/main/MQ07-the-triumph.md:297` Taking the reins remains a cinematic description of an unspecified interaction. Evidence: “sustained grab-and-pull”; :644 explicitly leaves its “input rig” unresolved. Question/fix: Is success determined by holding, timing, direction, repeated input, or another action—and what happens on release or failure?

S46 [should] `docs/quests/main/MQ08-the-gentlest-hand.md:340` Strength’s central test lacks executable controls and loss conditions. Evidence: a “stamina contest,” holding “too hard,” going slack, and gentleness prompts; :348 leaves the input scheme TBD. Question/fix: How does the player control grip, read calm/stamina, recover from panic, and fail or restart?

S47 [should] `docs/quests/main/MQ05-the-same-old-song.md:147` Rhythm timing is defined without defining the action being timed. Evidence: “input on the silent half”; :208 requires turning choir-pipes, and :376 makes the final turn the finisher. Question/fix: What input performs the response and pipe redirection, and how do mistimed attempts affect the window or reset?

S48 [should] `docs/quests/main/MQ11-the-adjourned.md:318` Justice’s loop does not define how repeated safe dumps produce victory. Evidence: damage is stored “rather than felling her”; :325 resets the cycle; :365 suddenly specifies “the last dumped pour.” Question/fix: What accumulates toward defeat, what causes stagger, and what feedback distinguishes encounter progress from a reset scale?

S49 [should] `docs/quests/main/MQ14-the-perfect-measure.md:395` “Redirect the pours” never becomes a physical verb. Evidence: “catch a scald pour and turn it”; the tutorial at :199 repeats the same abstraction. Question/fix: What object or target does the Fool manipulate, with which input, and what shows a successful redirect or mistimed attempt?

S50 [should] `docs/quests/main/MQ18-the-path-that-lies.md:423` The Moon’s climax uses dramatic language as its trigger. Evidence: “the fight’s lowest point … the Fool pressed … This is the beat the climax fires on.” Question/fix: What concrete condition triggers Pip’s howl, including runs where the player takes no damage or defeats the reflection quickly?

S51 [should] `docs/quests/main/MQ17-the-vigil.md:325` The vigil’s sitting task and attack branch lack precise commitment conditions. Evidence: the player leaves the sit “when … ready” at :334; :353 branches when they “raise the Bindle,” while :433 requires a landed strike. Question/fix: What records sitting as complete, what survives leaving the region, and what exact action permanently selects the attack outcome?

S52 [should] `docs/quests/main/MQ21-the-shuffle.md:242` The finale references compressed encounter specifications that are absent. Evidence: “compressed forms specified per Arcanum in arcana.md”; that owner gives no borrowed versions of the Priestess’s tasks, Lovers’ choice, Hermit’s chase, or Star’s vigil. Question/fix: What does the player physically do in each borrowed noncombat office, and what completes or fails its phase?

S53 [should] `docs/design/technical.md:348` The action contract omits normal Trump activation and targeting. Evidence: the action list includes `rose`, despite `progression.md:113` saying “no heal button,” but names no cast action. `arcana.md:87` requires grab/carry/throw, :132 chooses snare or vine, :195 chooses two tether targets and yanks, and :423 selects a lightning point. Question/fix: Define cast, aim, target selection, alternate effect, cancel, and invalid-target behavior.

S54 [should] `docs/design/arcana.md:24` “Six expressions” is not consistently backed by six specified effects. Evidence: Decree’s reversal at :156 doubles radius/duration without defining its Past fair-price change; Overturn’s reversal at :330 changes the bubble but leaves Past/Future strengthening unspecified. Question/fix: What exactly changes in every reversed slot, and how does the player inspect its benefit and burden before equipping it?

S55 [should] `docs/design/combat.md:175` Pip’s wheel names commands but leaves important command semantics unresolved. Evidence: Fetch/ Harry/Seek at :179–181; MQ01:188 expands Harry into herding, while `callings.md:95` says the Shepherd’s command remains TBD in combat. Question/fix: How are targets selected, how does herding differ from pinning, and what feedback covers unavailable, interrupted, or unreachable commands?

S56 [should] `docs/design/callings.md:144` Callings still lack a settled work-input and loop-completion contract. Evidence: the work verb is only a “proposal”; :93 requires “a small repeating choice with a right answer”; :67 pays each loop, without defining whether a miss completes a paid loop. Successors such as bridge tollkeeper at :108 have no loop specification. Question/fix: Define taking up/leaving work, the concrete choices and feedback, paid completion, and each successor’s archetype.

S57 [should] `docs/quests/main/MQ18-the-path-that-lies.md:250` True-light traversal does not define how the player maintains the required light. Evidence: “raise true light”; its gate at :9 is modeled using acquisition flags, while Lantern and Wish are Fortune-costing Present powers in `arcana.md:257` and :447. Sun’s arrival variant at MQ18:221 assumes daylight even though Sun also enables night. Question/fix: Is access based on ownership, equipment, an active cast, or current illumination—and what happens when Fortune runs out or the player swaps cards?

### TOP QUESTIONS FOR THE DIRECTOR

1. What exactly constitutes The World’s unbinding, and when do counts, the Reading, the reveal, and Refusal become valid?
2. How can Refusal resume the Dancer’s office while unbindings remain irreversible?
3. What records hearing the truth separately from completing MQ13, and how does an unconfessed Act III work?
4. Does Sun immediately free every region’s sky, and how does the first sunset synchronize with the running clock?
5. Which camera, jump, climb, contextual traversal, and aerial-combat rules should the 3D game retain or reopen?
6. How can mounted feather-fall work when both component powers occupy Past?
7. What concrete achievement brings the Lovers to the standstill that opens their marriage choice?
8. What makes Justice’s scale cycles and Judgement’s non-Reap kill-order route actually reach victory?
9. What common control language governs Trump targeting, grappling, pour redirection, traversal interactions, and Calling work?
10. What counts as sustained true light, and when does the Anti-Fool capture the player’s loadout?