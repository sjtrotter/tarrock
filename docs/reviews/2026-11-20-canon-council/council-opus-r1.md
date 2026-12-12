SEAT: Claude Opus 5.5 (effort high), read-only. Working tree at da5e4ed. I verified each file:line cited below against the repo. I also re-checked S3, S4, S5, S9, S12, S16, S19, S20, S23, S28 and S53, and all of them hold.

---

Q1 RECOMMENDATION: Treat three moments as distinct. Beating the Dancer is the *earning past*. THE YIELD is the *Dancer's* release: their name returns, and that release is permanent. Turning the card is The World's unbinding (`WS_WORLD_UNBOUND`). The Fool unbinds 20 Arcana. The Fool's Reading is a 21-position spread: 20 cards the player deals, plus The World, which is always the 21st and is turned in front of them. Every "all 21 unbound" therefore becomes "all twenty unbound (I–XX)". The Refusal fits because holding the world, after the yield, is a *chosen act* by a named person and no longer an office.
  WHY:
  - Counts. Only I–XX can be unbound before MQ21 (arcana.md:540 "No Trump… It is turned"). Keeping the Reading at 21 positions with The World as #21 makes "the eleventh card (the middle)" exactly right (narrative.md:121; MQ21:438 "the exact middle of 21"). The lead's C1 claim that the middle becomes "10th/11th" holds only if the Reading is 20.
  - Counts to fix:
    - "all 21 unbound / Unbind all 21": narrative.md:69, :137; arcana.md:535; MQ21:24, :137, :394, :596.
    - "21-phase": arcana.md:534; MQ21:244, :989. These become "up to 20".
    - "21 Trumps": progression.md:23. GDD:159 "21 collectibles" becomes 20 Trumps.
    - callings.md:80 and :140 "twenty-one roles / 21 loops" become 20.
    - The MQ21 alcoves (MQ21:119 "twenty-one alcoves", :133 "a ring of twenty-one resting cards") become 20 alcoves, with the dance floor as the 21st position. The World's card lies there face-down (MQ21:588-589), so its alcove can never "rest".
    - The recital matrix (MQ21:432, :977 "63 lines") becomes 20×3 = 60, of which 58 are reachable. Judgement can never be first, and Death can never be last-before-World (see MISSED).
  - Refusal. MQ21:304 "The office cracks" and :325 "freed" conflict with :826-828 "because that is the office". The conflict sits in one sentence, not in the flag timing. Rewrite :826-828 so the Dancer, named and freed, *chooses* to take up the turning again ("someone has to, and this time I'm choosing it"). world.md:233 ("no unbinding is reversible") then stands: the name stays returned, nothing re-binds, and the card is simply still unturned. Card: The World reversed means incompletion, closure deferred, "not yet". The Refusal *is* the reversed World, and it rhymes with XII's chosen pause (arcana.md:314-321).
  - Ownership. State in narrative.md §Endings that the office passes when the card turns ("Our Fool takes the center", MQ21:693). Also state it for 10b (see MISSED #7). Record "Dancer yielded" as a save value (see MISSED #5).
  DISAGREE: Sol's S18 asks for "flag timing". The flag timing is already right: nothing fires at the yield and `WS_WORLD_UNBOUND` fires at the turn (MQ21:596). What has to be decided is whether holding the world is an office or a choice. Lead C1 is right that the counts are wrong, but wrong on the middle position, as noted above.

Q2 RECOMMENDATION: The smallest coherent timeline (Model A, the "last card" model).
  1. A Reading is dealt card by card. Once laid, each Arcanum stays in office, and its "age" is when its meaning leads.
  2. The Fool is dealt *last*, at the Cliff, outside the spread, when the 20th card is down ("One more card. There's always one more card", MQ00:37).
  3. In a healthy deal the Fool's walk is twenty *handovers*, given freely the way the Star, Hermit and Hanged Man still give theirs. Then the Fool earns past the Dancer and turns the World.
  4. The Stall began 300 years ago, when the 20th card was laid, the Fool was due, and the world flinched. No Fool was dealt, and the waiting calcified every office.
  5. So the Dancer has held the world for *one whole deal plus 300 overdue years*.
  6. The Cliff is not gathered by the Shuffle; it is where the undealt card waits, world.md:12. So the next Fool wakes at *the same* Cliff, ages later, among the old fire-rings that now include ours.
  WHY:
  - This model supports almost every existing line: MQ00:37 and :232 ("you're the one who got dealt"); narrative.md:66-67 ("no Fool could be dealt into a reading the querent had abandoned"); MQ21:541-545; MQ21:202 ("Neither did the one before me want to fight the one before them"; the earning-past is normal, the calcification is not).
  - It also explains the MQ00 campsites of many Fools (MQ00:85-91) and makes the persisting wooden dog literal (MQ21:728-733).
  - Edits needed:
    - world.md:199: change "dancing… for three hundred years" to "since the last Shuffle".
    - MQ21:177: change "Three hundred years" to "Three hundred years past my relief, and an age before that". This is funnier with "never learned a second dance".
    - narrative.md:45: "The Stall happened because for three hundred years, no Fool came" inverts the cause. It should read "the Stall *is* the three hundred years in which no Fool came".
    - MQ21:704 "A NEW CLIFF: A New High Meadow" becomes "THE CLIFF — an age later". narrative.md:142-143 changes "the dawn of the new deal" to "the dawn of the next Fool". The image, Pip "awake for some time" (MQ21:722-723), and the styled dawn all survive.
  OPTIONS (DIRECTOR-ONLY, because it is cosmology):
    (A, lean) The Fool is dealt last. The Dancer's tenure is a whole deal plus 300 years. The Cliff persists across deals. This needs about six sentence edits.
    (B) The Fool is dealt *first*, at the new deal's dawn (keeping 10a's image literal), and walks while the cards are laid. This needs a rewrite of narrative.md §Premise ("age by age") and of the Stall's cause, and the Fool would have to walk for ages.
    (C) A deal *is* one Fool's lifetime ("ages" become seasons of one journey). That is cheap in edits, but it shrinks the cosmology the Reading recital depends on.
  DISAGREE: The lead asks "what did the previous Fool's journey consist of?" as if unbinding needs calcification to exist. It doesn't: the beats (office set down, name, Trump handed over personally) work as a *gift* in a healthy deal. That is why arcana.md rule 4 never mentions force.

Q3 RECOMMENDATION: Use three states, no more.
  1. **KNOWS_TRUTH** (player knowledge): a write-once save value set when MQ13's confession cutscene completes (MQ13:451-494) *or* when MQ21's NOT CONFESSED speech completes (MQ21:371-380). It gates only Fool dialogue options and the Querent's register (narrative.md:59-61, "the Querent stops pretending too").
  2. **CONFESSED** (world knowledge): an explicit alias of `WS_DEATH_UNBOUND`, which already turns the variants on at world.md:221. The world knows because it *feels mortality return*, not because it overheard a fight.
  3. **ACT_III** requires ≥15 unbound **and** CONFESSED. Until then the weather stays ACT_II, with the Querent's soft steer continuing past 14. Acts are weather, not gates, so no quest locks.

  The Refusal's aging stays conditional on `WS_DEATH_UNBOUND`. Fix narrative.md:151 to read "mortal if Death has been unbound; otherwise as it stands".
  WHY:
  - narrative.md:95 "everyone knows it is ending" is true only after CONFESSED (narrative.md:88 makes the steer soft, so 15 can happen without Death; S20).
  - Tying Act III to CONFESSED keeps that sentence true with no new content tier. Option (b) below needs a whole "Act III unconfessed" bark tier.
  - On a lost MQ13 phase two, KNOWS_TRUTH is set and CONFESSED is not. The retry should play an abridged confession (Mortimer: "You've heard it once. I'll not make you hear it twice.").
  - MQ05:486 (Linnet, an NPC) gates on CONFESSED (S22).
  - MQ21:346-355 already keys off CONFESSED correctly for the True Shuffle/Early split, since all 20 includes Death.
  OPTIONS (the Act III choice is a story decision):
    (a, lean) Act III requires CONFESSED.
    (b) Allow an unconfessed Act III with "dread without words" variants.
    (c) Add a second confession site, which I would avoid because MQ13 is the keystone.
  DISAGREE: Sol (S21) implies separate flags for "public knowledge" and "MQ13 completion". Those are the same event, so collapse them into the WS alias and add only the one player-knowledge value.

Q4 RECOMMENDATION: One rule. **Global rows set the world's defaults. A region whose own Arcanum holds a phenomenon *as its office* keeps it held until that Arcanum is unbound.** Apply it to the sky and the seasons alike:
  - `WS_SUN_UNBOUND` frees the sun everywhere except the office-held skies: the Veil (II, moon), the Chantry (V, the one hour), the Dim (IX, dusk), the Mere (XVII, night), the Mirrormarsh (XVIII, fog-night) and the Axis (always timeless).
  - `WS_DEATH_UNBOUND` starts the seasons: foliage, chill, weather and harvest timing. Seasonal *light* (day length) waits for the Sun.
  - The Noonlands' noon and harvest are the Sun's own office, so they turn on MQ19.
  - The clock is the Fool's: "the day" counts the days the Fool has lived since the first step.
  - Fix GDD:118 to "nothing — sunsets, verdicts, harvests, deaths — has been able to end".
  WHY:
  - The rule matches all four quests as written: MQ02:51, MQ05:48-50, MQ09:47-49, MQ17:362. It also matches callings.md:121 ("post-MQ19: seasonal").
  - It is card-defensible: the Hermit's dusk and the Star's night are not the Sun's to give back.
  - It needs one sentence plus a short list at world.md:267-271, and none of the quests change.
  - "Whose day is it?" (C5): the Fool's. world.md:249 already starts the clock at the first step, and MQ00:255-256 has the Querent tell the Fool "you're also the one holding all of this together right now".
  DISAGREE: Sol's S2 is posed as a binary (does Sun free every sky or not). The quests already encode the override principle consistently; only world.md:267 forgot to state it.

Q5 RECOMMENDATION:
  (a) **Engine.** Godot 4 3D in `godot/` (Forward+), gated by a bounded spike: rebuild the Cliff in Godot 3D to the director's lit, volumetric bar, which is set by the Unity TerrainProto. If the spike fails the look bar, go to Unity and port the systems; that is the fallback, not the start.
  - Tradeoff for Godot: about 31.6k lines of GDScript systems across 13 subsystems already exist (world_state, save, quests, dialogue, npc, progression, trumps, combat and others; `godot/systems/`), plus 82 test files. Godot also gives headless tests that agents drive well, text scenes, no seats, and a light load on a box that is now 16 GB single-channel with bounded-ops rules.
  - Tradeoff for Unity: a stronger rendering ceiling, built-in terrain, Cinemachine/Timeline, mature animation, and the existing 3D Cliff with 77 tests. Godot's 3D weak spots are open-world terrain and streaming (a GDExtension terrain addon), cinematic tooling and LOD. Note `gl_compatibility` (technical.md:52) must change to Forward+, which loosens the mobile clause in GDD:52-53.
  (b) **Keep:**
  - Callings.
  - The day/clock structure. The 24-minute *rate* moves to tuning in technical.md §Time; the canon is "the clock runs from the first step, separate from the sun".
  - Unfoldings. The lantern reads better in 3D.
  - Petals as health.
  - Blanks bearing cards.
  - The Cliff v2 layout *topology* (outcrop leap, pinched stones gate) as layout intent.
  **Revert:**
  - The "stagger launcher" back to a launcher with an aerial follow-up.
  - Sprite-specific rules: art-audio.md:145-151 and art-bible.md:219-243 become 3D attachment, socket and lighting rules.
  - "Player's own sprite set" becomes the Fool's model and outfit (pending Q6).
  (c) **Reopen and decide:**
  - Jump: restore as "out of Focus, dodge input = jump", as it was pre-2D (git combat.md before 2026-08-10, :55-58). Keep the travel roll on a held input.
  - Aerial attack: one move, not a second moveset.
  - Climb-lite: marked scramble surfaces (ivy, rope, rubble, granite grips) with no stamina meter. Free climbing stays banned (combat.md:130). The same surface verb serves MQ04, MQ07 and MQ16, and Bloom's Present "climbing vine at a marked surface" (arcana.md:132).
  - Contextual vault and drop: ledges ≤1.5 body heights.
  - Camera: a third-person follow camera at Fable/OoT distance, with Focus as the Z-target camera.
  - Overturn: all three slots literal in 3D (arcana.md:326-328). Close combat.md:356-363.
  (d) **Side-view sequences** become authored-camera **set-pieces** under the same list (world.md:111-120):
  - MQ00: a third-person leap into a skydive.
  - MQ01: a physical stage flip to a real under-stage level.
  - MQ04: an SotC climb on grip surfaces.
  - MQ07: a moving-platform roof fight.
  - MQ12: real gravity flip plus honest camera inversion.
  - MQ16: a vertical debris ascent plus a scripted ride-down.
  - MQ19: a framing shot.
  - Undervault: an optional reveal shot.
  Rename the GLOSSARY:41 term to "Set-piece".
  (e) **Playtime:** a 20–30 h main journey, completionist TBD. progression.md:214 ("Hour 25") already assumes it. Region size stays the scope lever (GDD:88).
  (f) **Amendment order** (canon before code, one PR per item):
  1. GDD Genre, Scope and playtime (:24-28, :62-65, :72, :117) plus a short 3D decision record.
  2. The spike, then technical.md §Engine status.
  3. combat.md verbs, plus the new interaction doc (Q8).
  4. arcana.md: rules 6 and 7, XII, Anti-Fool.
  5. world.md: §Side-view becomes §Set-pieces; :99 "no climbing verb".
  6. art-audio.md and art-bible.md.
  7. characters.md (Q6) and GLOSSARY.
  8. progression.md and callings.md (:93 fixture note).
  9. Quest ripple.
  10. README.md:28 and CLAUDE.md engine line.
  The engine-independent canon fixes (Q1–Q4, Q13) can land in parallel, since they do not depend on the engine.
  DISAGREE: none on substance. The lead's C9 note that MQ07's "climb the gate-arm" conflicts with canon disappears in 3D, so don't spend effort on it.

Q6 RECOMMENDATION: DIRECTOR-ONLY. Lean: an **authored Fool with cosmetic outfits only**. The authored Fool keeps a designed face and body, which the director is already hand-sculpting.
  OPTIONS:
    (A, lean) **Authored Fool plus cosmetic outfits.**
    - Anti-Fool: the Fool model in the player's *current outfit*, palette-inverted, with the player's build. This is still personal, because outfit and build are the player's.
    - Ending: the new Fool is visibly *a different person* with the same bindle, rose and dog, which makes "the Fool is a role, not a person" literal. The Dancer is a third authored face in "travel-worn clothes… not so different" (MQ21:154).
    - Marketing: a recognizable lead for key art and the MQ19 "trailer moment".
    - Production: one rig, authored facial performance for a fully scripted, cutscene-heavy game.
    - Cost: no self-insert.
    (B) **Fully customizable** (characters.md:18 today).
    - The Anti-Fool mirror is strongest.
    - The ending's new Fool is a random preset.
    - Cost: morph targets, a hair system, clothing fit across bodies, and generic cutscene acting. It also discards the sculpt work.
    (C) **Authored base plus a handful of authored presets** (body, skin and hair variants).
    - A middle cost. Faces and acting stay authored per preset.
    - The ending's new Fool is drawn from the presets the player didn't pick.
  Ripple for any option: characters.md:18; arcana.md:37-38; GDD Assets ("player's own sprite set"); MQ18 staging. C10.15 (no customization UI exists anywhere) disappears under A.
  DISAGREE: none.

Q7 RECOMMENDATION: Change it so the Fool *makes the moment possible* and a Lover makes the choice. Lean is Design 1, "The hand across". Give the standstill a concrete ratchet trigger in every design.
  WHY:
  - The card. In RWS, upright is the lovers' own choice and union, and reversed is avoidance of choice. The Tarot de Marseille L'Amoureux shows a youth between two figures with Cupid above, about to loose the arrow. So a third party who *precipitates* the choice is traditional. A third party who *dictates* the answer is not.
  - The project already uses Marseille naming ("the Bataleur", arcana.md:76).
  - The script already has the Lover act: after the Fool names a bank, one Betrothed *steps* across (MQ06:466-481). characters.md:126 calls the Fool "the nudge they needed". Move the agency from the Fool's word to the Lover's step and the design becomes defensible.
  - The trigger is missing today (MQ06:421 "comes to a standstill"; S41).
  Shared trigger for all designs:
  - A "clean separation" means the pair is held out of sync for ≥3 s by any mix of tools (MQ06:390-395: guy-rope, counterweight, Pip's Harry, a Fool's Chance slip).
  - Each one leaves a **permanent crack** in the mirror, shown as a visible fracture line across both duelists and the span.
  - Re-mirroring heals their wounds but never the crack, so progress can't be lost.
  - The third crack triggers the standstill. There is no timer. Failure is only the normal defeat loop, and the fight resets on re-entry. Barks escalate at cracks 1 and 2.
  Designs:
  1. **The hand across** (lean).
     - At the standstill both reach, a hand's breadth apart.
     - The player walks to *one* Betrothed and holds interact (about 2 s; releasing or walking away cancels). The Fool takes their hand and their place on their lip: "I'll keep your bank."
     - Relieved of the mirror, that Lover *chooses* to step across. The relieved Lover leaves home: relieve Wystan and you get `WS_DIVIDE_EASTMARRIED`; relieve Elsbeth and you get WESTMARRIED.
     - The ache is intact, because the player has heard both houses (MQ06:198-206, :282-290) and knows exactly who is giving up home.
     - Rewrite the Querent's line at :430 to "Hold one of them still long enough to choose."
  2. **Ask, don't tell** (smallest edit).
     - Keep the menu, but the options become questions: "Elsbeth — would you cross?" and "Wystan — would you cross?"
     - Add an earnest third option, "Choose each other. I'll wait.", which earns the honest beat ("We have waited three hundred years on that, witness.") and returns to the two questions.
     - The one asked says yes and steps. The flags are set as in Design 1.
  3. **The witness's bank** (most physical, least card-pure).
     - At the standstill the Fool lowers the Bindle on one lip.
     - The Lovers marry where the witness stands: the far Lover crosses toward the witness.
     - It is clear and wordless, but it is still the Fool choosing.
  Flags: keep the two branch flags. They need their own matrix rows with mutual exclusion (S12, world.md:214).
  DISAGREE: The lead's options include "the Fool's body as the plank". That would create a middle-ground wedding *on* the bridge, which removes the ache by giving a kind third answer. Avoid any design that lets the wedding happen in the middle.

Q8 RECOMMENDATION: Create one owner, a new `docs/design/interaction.md` that owns "the Fool's verbs and the encounter interaction primitives". combat.md keeps the fight moveset, Focus, defense and Pip's command semantics. technical.md §Input actions keeps only the bindings. Quests and arcana entries cite primitives by name, plus at most one bespoke idea each.

  Minimal primitives:
  1. **Interact**: contextual tap (talk, pick up, take up or set down a Calling, sit, lever).
  2. **Hold**: hold to grip or keep and release to let go, with a visible grip state on the body. Covers grip-and-haul (MQ04:294), "hold the grab" (MQ12:139), the rope swing (release at the arc; MQ16:194), carry (Manifest), and the Lovers' hand.
  3. **Strain**: while holding, a directional pull or push against a visible "give" (a tug readout drawn on the rope or reins, not a HUD number, per combat.md:26-27). Covers the reins (MQ07:297; resolves :644), the Strength grapple (MQ08:340), the Union and Bargain yanks (arcana.md:195, :400), and Tame's steer.
  4. **Balance**: the stick keeps a sway centered on narrow footing, shown as the Fool's arms and lean. A fall drops to the last safe plank, not to a Waystation (MQ01:225, MQ06:328).
  5. **Cue**: act in a window on an audio and visual cue. A miss costs the window, never resets progress. This is the same primitive as callings.md's Cue-rhythm (:90). Covers MQ05's responses and pipe turns (:147, :208) and the Calling work verb.
  6. **Aim-and-cast**: one new `cast` action.
     - Tap casts at the soft target or default point. Hold shows the reticle (point, target or two-target), and release casts.
     - Dodge cancels with no cost. An invalid target means no Fortune spent plus a "no" sound.
     - An alternate-effect card (Bloom snare or vine, arcana.md:132) toggles with `focus_cycle` while aiming.
     - Pip's wheel uses the same aim step for Harry and Fetch targets.
     - This closes S53. Delete or redefine `rose` (technical.md:348), since there is no heal button (progression.md:113).
  7. **Stillness**: no input for a duration as a deliberate act (the MQ17 sit; Q9's Star phase).
  8. **Swim and dive**: decide whether it exists in 3D at all. Lean: shallow swim plus dive at marked spots (SQ-MERE-01:31).

  MQ14's pour redirection becomes **Block-step into the stream plus a Strain direction**: the Fool turns the pour with the staff, without a new input (MQ14:199, :395).
  Genuinely bespoke cases:
  - MQ12's camera inversion.
  - MQ08's "win by *easing off*", a Strain whose success is release.
  - MQ10's rotating arena.
  - MQ21's last input (Q10).
  The rest is data on these primitives.
  DISAGREE: Sol lists S43–S49 and S53–S56 as separate gaps. They are one missing doc. The 3D reversal reopens every verb anyway, so write it once.

Q9 RECOMMENDATION:
  - **Justice (MQ11).**
    - Victory is **three clean dumps**: a stagger before the bell with the pan at least half full. Each clean dump sinks a second, visible *verdict pan* one notch, and three notches leave the scales "unlevel" (MQ11:365-368).
    - A dump below half is "insufficient evidence" and does not count. A suffered pour hurts but removes no notch.
    - Cheap tactics double the *stored* weight (faster fill, bigger pour), so cheap play hastens the reckoning without shortcutting it. That is cause and effect, which is the card.
    - The whole-game audit barks need three save counters (see MISSED #12). Alternatively, scope the audit to this fight.
  - **Moon (MQ18).**
    - While the glamour holds, the Anti-Fool cannot fall below one third health ("the glass heals it").
    - Pip's howl fires at the **first** of three conditions: (a) the Anti-Fool reaches its floor, (b) the Fool first drops to ≤1 petal, or (c) a 3-minute fallback.
    - After the howl the glass cracks, the reflection loses its reversed Trumps, and a short honest last phase follows.
    - This covers flawless and fast players (S50) and keeps "the lowest point" true for most runs.
  - **Star (MQ17).**
    - Tasks one and two are saved individually.
    - The sit completes when the player *stands* after a minimum of about 60 s (one game hour), which keeps "no time-out" (MQ17:330-335).
    - Leaving the region keeps the completed tasks.
    - The **attack commits on a landed strike** (MQ17:433). Raising the Bindle or Focusing on her plays her "...Ah." and nothing more, so lowering it is possible.
    - "One night" is the Mere's office-held night (Q4), not clock time.
  - **High Priestess (MQ02).** Already solved: a lie is a false *report* about the physical task, carried by dialogue hinges per task (MQ02:300-339, :375-376). Ratify that sentence in arcana.md:99-104.
  - **Hanged Man (MQ12).** Keep the first-pick dialogue (MQ12:368). Don't record the answer. HERMIT_ANSWER is meant to be singular, and callings.md:48-49 already reuses "Comfortable?" as the Querent's line without needing the answer. Record it only if a callback is licensed.
  - **MQ21 borrowed non-combat offices.** Add a "Borrowed (MQ21)" line to each arcana.md entry (S52):
    - Priestess: her shadow mirror-mage, the liar's-path duel MQ02 already designs, compressed.
    - Lovers: the Dancer splits into a mirrored pair, and one crack (the Q7 ratchet) ends it.
    - Hermit: catch the Dancer's light three times across a darkened floor while shadow-Blanks harry.
    - Hanged Man: the floor inverts, and three touches reach the Dancer.
    - Star: a **stillness phase**. It ends when the Fool does not strike for about 10 s while wish-lights drift, and every strike resets the count. It is the game exhaling even inside the gauntlet.
  DISAGREE: The lead's C10.3 ("how do you lie with an action?") is answered in MQ02; only arcana.md lags. On C10.7: answering by staying hung or letting go would be charming, but it costs a bespoke input for no gain.

Q10 RECOMMENDATION: Make both moments physical acts with built-in safety. Neither gets a menu.
  - **Leap (MQ00:372).**
    - At the sanctioned outcrop edge, after the "have your look at the edge properly" beat, moving past the lip triggers a **teeter**: arms windmilling, a held breath of about 1 s.
    - Pulling back recovers and cancels. Holding forward through the teeter, or pressing jump in 3D, commits.
    - Any other edge falls into the defeat loop (world.md:133), so the teeter exists only at the leap point. The commit is unambiguous and accidents are recoverable.
  - **Final card (MQ21:592-603).**
    - Turn: walk to the face-down card and **hold interact about 3 s**. The Fool kneels, the hand reaches, and the card's edge lifts. Releasing before completion withdraws the hand and nothing happens.
    - Not yet: **walk off the dance floor**. Crossing the floor's rim plays the Refusal. A soft cue first (the Querent's breath, the dance rhythm swelling) gives a moment to turn back.
    - The script already calls it "the hand reaching for the card, or turning away from it" (MQ21:600), so the input becomes what the note describes.
    - Safety:
      - Hold-to-toggle accessibility users (combat.md:342) get a two-step "press, then press again after 2 s".
      - Quitting before choosing leaves the choice pending.
      - The Axis has no Waystation, so no fast travel can count as the Refusal.
      - Pause and menu never count.
  DISAGREE: none.

Q11 RECOMMENDATION:
  - **Mounted feather-fall.** world.md:215 already makes `WS_CHARIOT_UNBOUND` *grant the mount*. Make that canon: the mount is summoned from roads and Waystations after MQ07, and Triumph's Past upgrades it to "summonable anywhere outdoors" (arcana.md:215). Feather-fall (Overturn Past) carries to the mount. The synergy then needs one Past slot, with no rule change.
  - **Reward tutorials.** Add a progression.md rule: a first-Trump-arrival tutorial teaches the card in an *open* slot, and the intended-slot tutorial is queued for when that slot unlocks. Fix MQ13:580 ("come slotted with it" is false, because a card occupies one slot) and MQ07:420 (S4).
  - **Anti-Fool snapshot.** Capture the live loadout at the moment the reflection surfaces. Swapping is out-of-combat only (progression.md:57), so it is frozen for the fight. Retakes snapshot again, and empty slots stay empty. Delete "as slotted at the border Waystation" (MQ18:404).
  - **Revive class.**
    - Rename it the *last-stand class*: any Future that prevents or reverses a fall at the last or zero petal. The five members are Bloom, Rite, Passage, Wish and Reveille (arcana.md:133, :174, :354, :448, :516).
    - The rule is once per rest. Change Wish's "once per fight" to once per rest; a full reblossom per fight out-classes Reveille.
    - Note that there is only one Future slot, so "only one armed" is automatic (progression.md:67-68).
  - **Tame and Verdict Past.**
    - Verdict: the world-state *spawns* dispute events, and Verdict Past lets the Fool *arbitrate* them (world.md:219 already hints "Verdict Past-slot hooks").
    - Tame: replace "beasts neutral" (useless, because holding Tame implies `WS_STRENGTH_UNBOUND`) with **Kindred**: neutral beasts nearby join a fight on your side. The reversed burden "neutrality suspended" (arcana.md:239-240) still bites. Card: compassion and courage shared.
  - **Six expressions.** Require a per-slot reversed column in every Trump table (arcana.md), and show both orientations on the Spread screen before slotting. Fix Decree (:156) and Overturn (:330) first (S54).
  - **Devil vs Moon.** The Moon owns "your build reversed" (it is the mirror). The Devil instead **chains one slotted Trump** (sealed for the phase), and the chain's anchor can be struck free. Card: the RWS Devil's chains hang loose enough to lift off. This keeps "the comfortable cage" and removes the duplicate (arcana.md:392-393 vs :463).
  DISAGREE: Sol's S3 frames this as a three-slot rule problem. It is a duplication between world.md:215 and arcana.md:215, and resolving that duplication solves S3 as well.

Q12 RECOMMENDATION: The gate checks **ownership** of any true light: Lantern, Wish or Daybreak, which is equivalent to `WS_HERMIT/STAR/SUN_UNBOUND` (as MQ18:9-10 models it). Inside the marsh, an owned true light gives a **passive honest radius** that needs no slot or Fortune. A Lantern or Wish Present cast widens it temporarily. Fortune running out or a swap mid-marsh changes only the widening. The Anti-Fool mirrors only what is slotted (MQ18:411 stays). In the gate list, world.md:93's "the Sun unbound" equals Daybreak, so no conflict. Rewrite MQ18:218-221 "daylight dominates" as "Daybreak's glow dominates", because under Q4 the Mirrormarsh's night is the Moon's to hold.
  WHY: Ownership is what MQ18 already data-models. A Fortune-drained gate would soft-lock a Band 3 region on a resource meter. Card: Hermit, Star and Sun are guidance, hope and clarity, and the light is in what you *carry*. Edit arcana.md:257 "counts as true light (Mirrormarsh gate)" to "widens the true light's reach". Also restate combat.md:78 (the unfolding lantern never counts), which is correct.
  DISAGREE: The lead's C7 calls world.md's "Sun unbound" and arcana.md's "Daybreak" a conflict. They are the same condition. The real gap is ownership vs active use.

Q13 RECOMMENDATION: The stasis rule is **"Endings hang; loops repeat; lives are held."**
  1. **Lives held.** No one has been born, aged or died since the Stall. Bodies can be hurt and can tire past mending, and those people walk to the Stillmarsh to wait. Children stay children.
  2. **Loops repeat.** An Arcanum's office runs on a loop that never arrives: the procession circles, the bells ring the one hour, the show reruns, requests are filed "every lawful morning", the pour pours. People live their daily rounds within it.
  3. **Endings hang.** Anything that would *complete* is suspended mid-gesture: falls, ripening past, decay, weather change.
  Fix art-audio.md:128 from "nothing moves on its own" to "nothing *advances* on its own". The procession moves (MQ07:140). Chantry bells ring per world.md:152, so art-audio.md:174 "caught mid-swing, silent" changes to "swinging the one peal".
  WHY:
  - The strongest evidence is MQ01:118-120 (Wren: "the newest thing in three hundred years"). Also: the dying "gathered since the Stall" (world.md:174); Aurel's "envy of anyone who's allowed to age" (characters.md:203-204); NPCs begin to age only after Death (MQ21:848-849); and "no systemic aging sim" (world.md:221).
  - Text fixes:
    - MQ04:218: "thirty years gone" becomes "three hundred and thirty years gone". It works better as a joke.
    - SQ-STILLMARSH-02:29: "outlived four generations" becomes "kept by four generations, all of them still here".
    - characters.md:388 and :620 (three generations of Fenns, four of Loach): reread as all living at once, which is lovely.
    - MQ16:79 and :342, and MQ02:585, "since before anyone alive was born", become "since before anyone's grandmother's grandmother" (MQ00:228's phrase).
    - MQ15:549 and :598 ("thirty years" of chain) and MQ18:646 ("twelve years") break the rule. Change them to "three hundred" or recast them as how long the person *chose* the chain.
  DISAGREE: Sol's S26 asks which deaths predate the Stall. The larger contradiction is births: MQ01's Wren against MQ16:79 and MQ02:585 (see MISSED #10).

Q14 RECOMMENDATION: Confirm the approach, with these amendments.
  1. Every branch flag gets its own row *and* a mutual-exclusion note. That covers the troupe and Divide pairs, plus a new row for MQ17's attacked-Star outcome (S13), for example `WS_MERE_DIMMED`, fired by the attack path. That flag is new canon, but it only represents an outcome already scripted.
  2. Register all named NPCs in characters.md as a compact index table (name, region, quest, one line), not full entries.
  3. Narrow the GLOSSARY to terms of art, places, titles, Trump names and named roles or creatures: Anti-Fool, Bataleur, World-Tree, Blanks. Personal names go to characters.md, with a pointer.
  4. Promote or cut quest-invented systems:
     - Cut the billhook. The Bindle's heavy cuts Bower grain, and the regrow-behind-you beat stays (MQ03:150-156). See MISSED #9.
     - Promote the Flesh Clause into progression.md as the one permanent-cost exception. Lean: the petal returns when `WS_DEVIL_UNBOUND` fires ("the chains fall").
     - Promote elixirs into progression.md as non-healing tonics (resistances, Fortune), so "no heal button" survives (arcana.md:375; progression.md:113).
  5. Full remapping is a launch requirement. Fix art-audio.md:232-234 to link to combat.md:341.
  DISAGREE: S10 is a false positive. "The Hallows" is the correct plural of the Hallow surname. The real hazard is a four-way collision: the Hallow family (characters.md:498), Deuce Halloway (:442), Yew Halloway (:608) and the Hollows region (XX).

Q15 RECOMMENDATION: Accept as mechanical, with these exceptions.
  - **S23 (no-Pip defeat in the Mirrormarsh) is a canon decision.** combat.md:192 records the loop as director-decided and :214 calls it invariant. Lean: in the marsh the fall plays with no lick. The fade lands at the border Waystation, where Pip is already beside the Fool and licks on waking, so the loop holds in spirit. An option for MQ18 alone: the false "Pip" trots up and *doesn't* lick.
  - **S25 is a small tone decision**, owned by narrative.md:146-150. I agree with giving woken regions their lines (MQ21:782 and :869 outvote :758), but the director should see it.
  - **C11 name disambiguation is canon in characters.md.** Rename the less-used member of each pair, and add the Hallow/Halloway/Hollows collision.
  - **C7's wording should be "two encounter gates exist (XVIII, XX); XXI is always open"** (arcana.md:45). "Three encounter gates" still counts a door that is never shut.
  - **S16 needs a deferral as well as a swap.** Both motif barks are retrospective. Sun-before-Star can play from MQ17 on. Star-before-Sun ("the stars were already waiting") can play only after MQ19 (MQ17:480-500; world.md:298-299).
  - **S15:** the latest legal Death position is 19th. Fix the unreachable MQ21:480-483 example too (see MISSED #2).
  DISAGREE: as above.

---

MISSED (neither review raised these):
1. MQ00:85-91 with world.md:130. The campsites "Some look decades gone. One… recent enough that the ash hasn't fully greyed" imply Fools came *during* the Stall, which contradicts narrative.md:45 and :66-67 (no Fool for 300 years). Q2's "the Cliff persists across deals and keeps no time" resolves it. Severity: should.
2. MQ21:480-483. The worked recital "Last card before this one — Death… It taught you the ending *last*" is unreachable: MQ20 requires Death, so in a True Shuffle Judgement always follows Death. Likewise, Judgement can never be the *first* card. The matrix has 58 reachable lines, not 63. Severity: should.
3. narrative.md:45. "The Stall happened because for three hundred years, no Fool came" inverts cause and effect against :66-67 and MQ21:541-545. Severity: nit.
4. GDD:109 "the one card never dealt" contradicts MQ00:17 and :232 and characters.md:29 ("dealt into the world"). Suggest "the one card dealt outside the spread" (world.md:12). Severity: nit.
5. MQ21:846-847 and :857-860. The Refusal re-entry skips the fight and re-offers THE CHOICE, which needs a persistent "Dancer yielded / choice pending" save value. It has no owner in world.md §Global states (:273-282). Also undefined: whether alcoves and borrowed phases recur after more unbindings, and whether the yield beat replays. Severity: should.
6. MQ13 has no variant for a Fool who already heard the truth from the Dancer (MQ21:371-380) and then refused on an Early path. The keystone confession would play as news. This is covered by KNOWS_TRUTH in Q3. Severity: should.
7. MQ21:750-811 (10b) never says who becomes The World. In 10a our Fool takes the center (:693), and narrative.md:43-44 says "whoever completes the journey". Is a rushed journey "completed"? Lean: yes; the deal needs a holder, and holding is not a reward. Severity: should.
8. MQ21:421 and :522 ("a hundred hours") contradict GDD:72 (12–20 h, or 20–30 h in 3D). Make it save-agnostic. Severity: nit.
9. MQ03:145 "The billhook goes into the Bindle" contradicts callings.md:29-32 ("what the Fool carries is the Bindle and its unfoldings… never a trade's"). This is sharper than S7. Severity: should.
10. MQ01:118-120 (Wren: no births, "the newest thing in three hundred years") against MQ16:79 and :342 and MQ02:585 ("since before anyone alive was born", which implies everyone alive was born after the Stall). These are directly opposite. Severity: should (Q13).
11. world.md:215 ("Chariot mount granted") duplicates arcana.md:215 (Triumph Past, summonable mount). S29 caught Tame and Verdict but missed this one, and it is the key to S3. Severity: should.
12. MQ11:340-356. The "audit" barks require whole-game behavior counters (backstab share, mid-fight Rose regrowth, burdens shed onto foes), and no save model or progression doc defines them. Severity: should.
13. GLOSSARY:14 vs :17. "Locked 'in position'" (calcified) vs "In position = upright and functioning". GLOSSARY:15 also defines unbinding as "Defeating an Arcana", which is untrue for the Star, the Hermit and the honest Priestess. Severity: nit.
14. MQ00:255-256 (Querent: "you're also the one holding all of this together right now") reads against the Dancer as holder (narrative.md:43-44). I'd keep it as a seed; it supports Q1 and Q4. Flag it so no one "fixes" it accidentally. Severity: nit.
15. world.md:298. The Sun-before-Star bark ("not one star in it") is false over the Dim if Hermit is already unbound (world.md:217, "Stars return over the Dim"). Make it region-conditional. Severity: nit.
16. technical.md:52. `gl_compatibility` is incompatible with the lit, volumetric 3D look the director wants. Changing it is part of the Q5 ripple, and that change touches the GDD:52-53 mobile clause. Severity: should once 3D lands.

TOP 8 DIRECTOR DECISIONS:
1. 3D engine: Godot 4 3D behind a Cliff look-spike, with Unity as the fallback (Q5a).
2. Authored Fool with cosmetic outfits, vs customizable, vs authored presets (Q6).
3. Cosmology timeline: the Fool is dealt last; the Dancer's tenure is a whole deal plus 300 years; the Cliff persists across deals (Q2).
4. The World's unbinding is the turn. The yield frees the Dancer's name. The Refusal is the Dancer choosing to hold. Counts become 20 plus the World as the 21st position (Q1).
5. The Lovers' climax: "the hand across", where the Fool relieves one Lover who then chooses to cross, with a three-crack ratchet trigger (Q7).
6. Knowledge model: KNOWS_TRUTH plus CONFESSED (= Death unbound), and Act III requiring CONFESSED (Q3).
7. The 3D verb set (jump, aerial, marked-surface climb-lite, camera) plus an interaction.md owning the shared primitives (Q5c, Q8).
8. The stasis rule "endings hang, loops repeat, lives are held", meaning no births, aging or deaths in the Stall (Q13). The leap and the final card as physical acts (Q10) is a close ninth.
