SEAT: Claude Fable 5.2 (effort high)

Read against the working tree at da5e4ed. Paths are under `docs/`. I verified every line I cite; where I lean on a review item I did not re-check, I say so.

---

Q1 RECOMMENDATION: The World's unbinding is the turning of the card, and nothing earlier. The Yield becomes "the office is set down, by choice", the Reading is a 21-card spread of which the player deals 20 and turns the 21st in person, and every other count becomes 20.
  WHY:
  - **The three beats map onto MQ21 already.** Office cracks = the Yield (MQ21:304). Name returns = spoken to Pip (:316). "Hands over the Trump personally" = the Dancer stepping off the floor and leaving the card for the Fool (:585). `WS_WORLD_UNBOUND` already fires only on the turn (:596). The World's card means completion, so its unbinding is the completing act.
  - **The Refusal then reverses nothing.** MQ21:329 already says the Dancer's movement is "suddenly *choice* rather than office", and :845 says the world is "only *held*, on purpose". Reword :304 ("cracks") and :325 ("freed") to "loosens / is set down", and :826 so the Dancer takes the turning up as a person, not as an office. world.md:233 stays true because no flag fired.
  - **One new save value is needed: `DANCER_YIELDED`**, on the `READING_ORDER` model in world.md §Global states. Re-entry after a Refusal then skips the gauntlet and the duel (:822 "no fight to re-earn") and goes to the Choice. Today nothing records that.
  - **The Reading is 21 with The World fixed last.** That makes "the eleventh card (the exact middle of 21)" (MQ21:436) and "the last card before The World" correct as written. The Querent lays 20; the 21st is the face-down card on the floor. At :417 only twenty of the twenty-one alcoves (:119) give up a card, and soften "It's whole now" (:427) to "whole but for the one in front of you".
  - **Counts.** Prerequisite: "all twenty unbound, then MQ21" (narrative.md:69, :137; arcana.md:535). Gauntlet: up to 20 phases (arcana.md:534; MQ21:244, :989). Trumps: 20 (progression.md:23; GDD "21 collectibles", and GDD §Core 2 "every boss yields their Trump"). Acts: `ACT_III` = 15–20 (world.md:279; narrative.md:93). Callings: "twenty roles" (callings.md:80; the table has 20 plus the Axis's "—").
  - **The recital matrix is 58 lines, not 63.** Judgement can never be first and Death can never be 20th, because MQ20 requires Death. So 19 + 20 + 19.
  DISAGREE: With the lead's lean that the matrix is 20 × 3. With Sol's S18 framing of "restores an office": it is fixed by wording plus one save value, not by a rule about reversibility.

Q2 RECOMMENDATION: The Fool is always the last card dealt, at the end of a deal. The Dancer has danced this whole deal plus three hundred years of overtime, and the Cliff keeps its own time because it sits outside the Reading.
  WHY:
  - **The Fool is dealt late.** MQ00:37 opens on "One more card. There's always one more card", and narrative.md:65 says no Fool could be dealt into an abandoned reading. So the Fool arrives when the Reading is one card from done.
  - **A normal ending is the same walk, given freely.** In an unstalled deal each Arcanum has had its age and hands its Trump over gladly. The Hermit and the Star still do it that way; they show how it was meant to go. The Stall made the offices refuse. MQ21:339 and :363 ("He told me too, my time round — different door") already say the previous Fool met a Death and was asked the same question.
  - **The Dancer took the floor at the last Shuffle** (arcana.md:528 stays). "Three hundred years" measures how long relief is overdue, which MQ21:307 already says ("three centuries too long"). Reword the sites that make 300 years the whole dance: world.md:199 and MQ21:678 ("the bindle they set down three hundred years ago").
  - **The Cliff is outside the deal's time.** MQ00:142 says the meadow "sits outside the proper Reading". MQ00:85 has campsites "decades gone" and one barely cold, though no Fool came for 300 years. That only works if the Cliff does not keep Spread-time. The barely-cold fire is the Dancer's.
  - **The epilogue then needs no change of image.** The new Fool wakes on the Cliff's next morning, which is the far end of the next deal. Edit only the phrase "the dawn of the new deal" (narrative.md:141–144; MQ21:709–714) to "the new deal's dawn on the Cliff".
  OPTIONS: (a, lean) as above. (b) The Fool is dealt at each deal's dawn and sleeps on the Cliff until wanted; it keeps the epilogue literal but contradicts narrative.md:65. (c) The Dancer took the floor only 300 years ago; it keeps every "300" line but breaks "since the last Shuffle" and the True Shuffle's own mechanics.
  DISAGREE: None with the lead's C2, but the lead missed MQ00:85 and MQ21:678, which are the two strongest pieces of evidence. Whether "A NEW CLIFF" (MQ21:704) is the same Cliff is director-only; I lean same Cliff, one more campsite.

Q3 RECOMMENDATION: Use two values. `FOOL_TOLD` is private and set the moment the truth is spoken; `CONFESSED` stays public and stays "MQ13 complete". Act III's "everyone knows" becomes conditional on `CONFESSED`.
  WHY:
  - **`FOOL_TOLD`** is a save value set at Mortimer's between-phase line (arcana.md:346) or at the Dancer's unconfessed telling (MQ21:376). It survives a lost phase two, shortens the retelling on retry, and gates only Fool lines that assume knowledge (S22, MQ05:486).
  - **`CONFESSED` is world knowledge**, and it rides on Death being unbound: people can die again and word travels (MQ06:367 "Word crosses even this gap"). Keep world.md:280.
  - **Unconfessed Act III tops out at 18 unbound**, because Judgement needs Death. For 15–18 unconfessed, write a "the world suspects" pool: livelier and uneasy, with nobody saying why. Festivals and farewells key on `ACT_III` and `CONFESSED` together. Keep the Querent's steer soft but have it grow plainer from 15.
  - **Refusal:** narrative.md:151 "NPCs age" becomes "if Death is unbound", matching MQ21:848.
  DISAGREE: None. Sol's three-way split (player, public, completion) collapses to two because public knowledge and MQ13 completion are the same event.

Q4 RECOMMENDATION: One precedence rule in world.md: a still-bound region keeps its held hour and its stillness against every world-wide ambient effect until its own Arcanum is unbound. Mechanical grants apply everywhere. Death owns the turning of the year; the Sun owns the turning of the day.
  WHY:
  - **Four scripts already behave this way** (S2, lead-verified; I re-read MQ05:48). `progression.md:125–127` already applies the same rule to Rose regrowth, and npc-system.md keeps bound regions in tableau. Amend world.md:267 from "every region's light" to "every unbound region's light".
  - **It is a better reward.** Every unbinding after the Sun gives that region its own first sunset.
  - **Seasons belong to Death** (the reaper; MQ21's "Stillmarsh carrying its leaves at last"). Before the Sun, a woken region can turn to autumn under a fixed hour, which is strange in the right way. callings.md:121 should key the Noonlands harvest on Death for "seasonal" and on the Sun for the light.
  - **GDD:118:** change "days" to "sunsets". The clock is the Fool's (Days Lived, wages); the sun is the world's.
  - **This changes Q12:** ambient sun no longer reaches the bound Mirrormarsh.
  DISAGREE: With framing it as a list of four sky-holding regions. The general rule is smaller and also settles C4.

Q5 RECOMMENDATION: (a) Lean Godot 4 in 3D, decided by a time-boxed spike that rebuilds the Cliff to the Unity scene's feel; fall back to Unity if it fails. (b) Keep all the 2D-period canon that is not about projection. (c) Reopen jump and marked climbing; keep free-climb closed. (e) Restore 20–30 h.
  WHY:
  - **(a) Tradeoff.** Godot holds about 31,600 lines of GDScript systems and 82 test files, built as scene-free services, so they carry into 3D largely intact. Its scenes are text an AI team can author without an open editor, and its headless tests run fast on a 16 GB machine. Unity has the built 3D Cliff, about 28,000 lines of C#, and the stronger 3D toolchain: terrain, humanoid retargeting, Timeline for a cutscene-heavy game, Cinemachine, console ports. Choosing Godot gives up the built Cliff and that maturity; it needs a terrain add-on and a move off `gl_compatibility`. Choosing Unity means re-porting the systems and the Callings-era canon, and an editor-bound loop. I could not check how current the Unity systems are.
  - **(b) Keep:** Callings, the 24-minute day, shifts and wages, unfoldings, petals as health, Blanks as card-bearers, the Fool's Reading, the displacement rule. **Drop:** sprite lighting rules, the 1280×720 canvas, "sprite set" wording, side-view as a form.
  - **(c) Verbs.** Jump: yes, modest. The game's first image is a step into air. Climbing: marked surfaces and auto-mantle only (Bloom's Present at arcana.md:132 already assumes marked climbing); free-climb would dissolve world.md's gates. Aerial: keep the grounded stagger launcher and add one plunging strike, no air combos, to hold "Fable's rhythm". Camera: third-person orbit, Focus as lock-on framing, authored cameras in set-pieces. Overturn becomes literal in all three slots, which closes combat.md's open question.
  - **(d) Side-view sequences become "authored-camera set-pieces"** in world.md. Leap: a free-look skydive. Prestige: a locked stage-front camera, because it is a stage. Colossus: a real climb. Carriage roofs: chase camera. Gallowwood: inverted 3D spaces, with a comfort option. Spire: vertical ascent and ride down. MQ19: a camera cut.
  - **New 3D question:** per-region held hours need region boundaries the sky can change across. Region scenes with a shared far-vista layer (Axis, Spire, Wheel) solve it; a seamless world does not.
  - **(f) Order:** GDD (form, scope, playtime, revision, decision record) → technical.md after the spike → verbs and camera (Q8 doc, combat.md) → world.md → arcana.md rules 6–7 and XII → art-audio and art-bible → characters.md → GLOSSARY → quest sweep (MQ00, 01, 04, 07, 12, 16, 19) → CLAUDE.md and README → code. Q1–Q4 are form-independent and can land first.
  DISAGREE: None on the map. The engine is director-only.

Q6 RECOMMENDATION: DIRECTOR-ONLY. Lean: one authored Fool with cosmetic outfits, and palette or hair variants only if wanted later.
  OPTIONS:
  - **(1, lean) Authored Fool plus outfits.** Outfits are already cosmetic canon (progression.md:20). The Anti-Fool wears your current outfit, which still reads as "you". The ending's new Fool and the Dancer become two more distinct authored figures. Key art gets one silhouette (characters.md:36–38). One rig carries the Callings poses, unfoldings and 20 hand-over scenes.
  - **(2) Full customization.** Best fit for "the Fool is nobody", and the Anti-Fool is literally you. It multiplies every animation and cutscene check and gives marketing no face.
  - **(3) Authored base with a few presets.** A middle cost; decide after the sculpt ships.
  DISAGREE: None. Related nit: art-audio.md:129 calls the Fool "he"; the rest of canon says "they".

Q7 RECOMMENDATION: The Fool should not choose for them. The Fool gives one of them the first unmirrored moment in 300 years by holding the other still, and the one set free chooses to cross. Adopt design A.
  WHY:
  - **The card.** Reversed Lovers is choice avoided. If the Fool names a bank and they obey, the avoidance has only been outsourced. On the card the angel does not choose; it presides.
  - **The script already holds the mechanism.** Each refuses for the other's sake (MQ06:416 "Better forever than to lose the other's town its wedding"). The mirror means neither can ever move first. And the resolving act is already theirs: "Instead he *steps*" (:467).
  - **Trigger, all designs:** the third true separation. The script has exactly three escalating beats (:404, :409, :413–416). Feedback is the re-mirror taking longer each time; no health bar. Losing petals is the normal defeat loop; the choice itself cannot be failed.
  - **A. First to move (lean).** On the third separation the Fool grips one Betrothed's reaching hand and holds. The other is moving alone for the first time. They say what it costs, and step the gap. Hold the bride and the groom crosses: `WS_DIVIDE_EASTMARRIED`. Hold the groom: `WESTMARRIED`. Flags unchanged. Both warn first what a hold means. Releasing early re-mirrors them at no cost, and the Fool may switch sides, so the hold is the confirm. The ache moves: the one you held must live with having been given to.
  - **B. The Fool's word, their step (smallest change).** Keep the spoken answer but give it by standing on a bank and holding to speak. Add a foolish third line, "Marry in the middle", which they refuse: the middle is where they have stood for 300 years. Weaker on the card.
  - **C. Carry the welcome (largest).** Earlier in the quest each town grudgingly gives a token of welcome. At the standstill the Fool hands one to the other Lover, who accepts it and crosses. Informed by the towns, but more quest restructuring.
  - **Rejected:** a wedding on the bridge. It would be the obviously right answer and neither outcome would ache.
  DISAGREE: With Sol's S41, which treats only the trigger as missing. With the lead's "third answer": it belongs only as the refused foolish line.

Q8 RECOMMENDATION: Create `docs/design/interaction.md` to own every player verb, its input, its feedback and its failure. technical.md's action list derives from it; combat.md keeps tuning.
  WHY: Eight shared verbs cover the cases.
  - **Interact / hold-to-commit:** release cancels. Leap, card, sit, sign, take up work.
  - **Grip:** hold, with a stamina ring. Colossus, bough, reins, lion, ropes.
  - **Haul / turn:** a direction while gripping. Guy-ropes, reins, choir-pipes, counterweights.
  - **Balance:** counter-lean on the move stick; a slip becomes a grip catch.
  - **Timed answer:** the Fool's Chance window and its accessibility slider. Hymn beats, the bell.
  - **Cast / aim:** tap casts at the Focus target, hold aims, dodge cancels, an invalid target spends nothing. Add a `cast` action and drop `rose`, which contradicts progression.md:113.
  - **Pip command:** targets the Focus target. Harry pins a hostile and drives a neutral, which settles the Shepherd TBD at callings.md:95.
  - **Work:** `interact` takes up and sets down; light attack works.
  - **Temperance needs no new verb:** strike a cup-lip with the Bindle to tip the pour.
  - **Bespoke input is warranted for:** Strength's pressure-sensitive gentleness, the Hanged Man's inverted controls, the Lovers' hold, and the Devil's contract screen, which is UI.
  DISAGREE: None.

Q9 RECOMMENDATION: Give each encounter one stated progress measure and one stated commit.
  - **Justice.** Two pans. Damage goes in the held pan and returns on the bell. A stagger before the bell moves it to the verdict pan, which never empties. She yields when the verdict pan is full, which is what MQ11:365 already describes ("at full weight, on the last dumped pour") and why the scales end unlevel. Cheap tactics double the held weight, not the progress. Cheap means: hits from behind (she is blindfolded), Trump healing during the duel, and transferred burdens.
  - **Moon.** The howl fires on the Anti-Fool's health reaching its last quarter. It cannot be taken lower by the Fool. The two then become indistinguishable for a short survive beat, and the howl comes on the next hit taken or after a few seconds. A defeat in that window becomes the howl. This covers no-damage and fast runs.
  - **Star.** The vigil is not clock time; the Mere's night is held. Tasks persist in quest state across leaving. Sitting counts after one of Pip's breath cycles, unmarked; standing up afterwards ends the vigil. For the attack: the first attack input near the Warden only raises the Bindle and draws her line (MQ17:428); walking away cancels with no trace. A second, held strike commits.
  - **High Priestess.** The deed is never the lie; the account of it is. MQ02 already works this way (the torn leaf at :333–339, the boast at :375). Reword arcana.md:102 to "give a false account of any task".
  - **Hanged Man.** Keep the two spoken answers; they are the earnest and foolish pair. Record `HANGEDMAN_ANSWER` only if one callback is licensed. I lean yes, with one site.
  - **MQ21 borrowed offices.** Add one "Borrowed form" line per Arcanum to arcana.md. Priestess: the shadow duel, since the unexamined get what liars get. Lovers: one true separation and a blow, no marriage. Hermit: catch a light circling the dark ring by cutting across instead of following. Hanged Man: cross the inverted floor and hang beside the Dancer without striking. Star: Fortune stops and the phase passes after a short stillness; striking also passes it.
  DISAGREE: None.

Q10 RECOMMENDATION: Yes. Make both physical, with the same grammar: walk to the threshold, then hold. MQ21:600–604 already says the Fool's last statement is a wordless act.
  WHY:
  - **The leap.** The lip of the leap outcrop has an edge guard, so the Fool cannot walk off it by accident; any other edge is still a defeat (world.md:134). Keep pushing toward the void for about a second: the Fool leans out, one foot over, as on the card. Release steps back, any number of times.
  - **The card.** Walk to it and hold: the hand reaches and the card lifts by degrees over two or three seconds. Release withdraws the hand. Completing the hold turns it.
  - **The Refusal** is walking out across the wreath line; the Querent's "not yet" fires there, not on hesitation.
  - **Safety.** The hold is the confirm. Accessibility offers a single press with one confirm. Autosave before the Choice. Whether Continue after credits returns to that save is a director call.
  DISAGREE: None.

Q11 RECOMMENDATION: Adopt one principle, "the world-state grant is the floor, the Past slot is the surplus", then fix each item.
  - **Mounted feather-fall.** world.md:215 already grants the mount with the unbinding, so take it out of Triumph's Past and give that slot a surplus. Then mount plus Overturn Past works, and MQ07's tutorial no longer needs an unlocked Past slot.
  - **Duplicates are wider than S29.** Besides Tame and Verdict: Reveille's Past speaks to ghosts that `WS_JUDGEMENT_UNBOUND` has just sent on (arcana.md:514, world.md:228). Secrets reveals doors already visible to all (:111, world.md:210). Glamour shows fog-mask faces already revealed (:470, world.md:226). Blend's crafting repeats world.md:222. Each needs a surplus.
  - **Reward tutorials.** Quests teach the Present effect only. Past and Future tutorials fire from progression at the third and seventh Trump, with whatever cards are held.
  - **Anti-Fool snapshot.** Taken at the rope-line, and the fog fixes the Spread until the Moon is unbound. Both phrases at MQ18:404 become true.
  - **Revive class.** List all five (add Rite and Wish), one shared charge per rest. Wish becomes once per rest. Reveille and Wish are currently the same effect; differentiate them.
  - **Six expressions.** Add an explicit reversed line per slot per card, and show both faces before equipping.
  - **Devil and Moon.** The Moon keeps the mirror. The Devil instead chains one of your slots per clause signed; break the anchor to free it. The card's chains are loose enough to lift off.
  DISAGREE: With S29's scope; it is a pattern across at least six cards.

Q12 RECOMMENDATION: The gate is a true-light Trump slotted in Present when you cross the rope-line. Inside, progress needs the light actually cast. The three true lights are the three Trumps: Lantern, Wish, Daybreak.
  WHY:
  - Under Q4 the ambient sun does not reach a bound Mirrormarsh. Owning Daybreak already implies the Sun is unbound, so world.md:93 changes "the Sun unbound" to "the Sun's Daybreak" and arcana.md:549 stands. MQ18:221's daylight variant needs rewriting.
  - Fortune out: the light gutters and the fog loops you back to the last rope-post. That is the existing locked-door message, and it cannot soft-lock.
  - Swapping mid-marsh is not possible, by the Q11 snapshot rule.
  OPTIONS if Q4 is rejected: daylight hours count as true light and night needs a card.
  DISAGREE: With modelling the gate on acquisition flags (MQ18:9).

Q13 RECOMMENDATION: Sort everything into held, looped, and the Fool's wake. No births, deaths or aging happened during the Stall.
  WHY:
  - **Held:** environment, and anything that would complete. Water, weather, cloth, rubble, harvest, verdicts, the bridge.
  - **Looped:** people and offices repeat an action that returns to its start. A loop may move; it may not arrive. The procession circles a ring road, the show performs, petitions are refiled each "lawful morning", which names the start of a loop and not a light.
  - **The Fool's wake:** the displacement rule, unchanged.
  - **Edits.** art-audio.md:128 narrows to "nothing drifts on its own". :176 "frozen mid-stride" becomes "never breaks stride". Chantry: one toll that never finishes sounding, which reconciles :174 with world.md:152.
  - **No aging.** Aurel has been a child for 300 years (characters.md:201–203) and MQ21:848 has aging begin only with Death. The Stillmarsh fills with those already dying, those mortally hurt since, and those who are simply done. Fix the turnover lines: MQ04:218 (he died before the Stall), SQ-STILLMARSH-02:29, and MQ06:113 and :321.
  - **SQ-MAW-03:** "every night" becomes "each time the herd beds down", and add a hook that needs no Calling.
  DISAGREE: None, but the aging rule is new canon and is the director's.

Q14 RECOMMENDATION: Confirm, with four amendments.
  - **Branch flags:** own rows, with parent and mutual exclusion. Add `WS_MERE_DIMMED` for S13 rather than a "sub-state".
  - **NPCs:** full entries for recurring or remembered characters; a one-line index (name → quest) for single-quest walk-ons; a name-uniqueness check.
  - **Glossary:** terms of art, places and the 20 Trump names, with a pointer to characters.md for people.
  - **Quest-invented systems.** Billhook: cut; strike marked vines with the Bindle, since callings tools stay at the workplace. Devil's petal: promote to progression.md and end it when the Devil is unbound. Elixirs: fold into the existing timed-blessing system as non-healing tonics, or cut; a healing elixir would be the heal button progression.md:113 rules out.
  - **Remapping:** launch requirement. art-audio.md:234 is the outlier.
  DISAGREE: With "register all named NPCs" as full bibles.

Q15 RECOMMENDATION: Proceed, except three items that are canon decisions.
  - **S25 (Early Shuffle farewells)** changes an ending's texture; director sign-off. I agree with the proposed direction.
  - **S23 (defeat without Pip)** amends a loop the director ruled invariant. Options: wake at the border with the lick there; or, before the reveal, the false Pip does the beat slightly wrong. I lean the second before the reveal and the first after.
  - **Name collisions** means renaming characters.
  - **Extend S15** to MQ21:480, and S24 to MQ21:421 and :522.
  DISAGREE: None otherwise.

MISSED:
- MQ21:480 — the worked recital "Last card before this one — Death" is unreachable; Judgement must follow Death. (should)
- MQ21:432 and the Open questions entry near :978 — the matrix is 58 lines once illegal positions are removed. (should)
- MQ00:85 — campsites "decades gone" and one barely cold, against "no Fool came for 300 years". (should; Q2)
- MQ21:678 — "the bindle they set down three hundred years ago" contradicts arcana.md:528. (should; Q2)
- MQ21:841 — re-entry after a Refusal has no state: no value says the Dancer yielded, and an Early run can become a True Shuffle unremarked. (should; Q1)
- arcana.md:514 with world.md:228 — Reveille's Past addresses ghosts the unbinding dismissed. (should)
- arcana.md:111 and :470 with world.md:210 and :226 — Secrets and Glamour repeat their own unbindings. (should)
- arcana.md:448 and :516 — Wish and Reveille Futures are the same effect. (should)
- MQ21:421 and :522 — "a hundred hours" against a 12–20 or 20–30 hour target. (nit)
- MQ06:113 and :321 — "three generations" of bridge crew during the Stall. (should; Q13)
- art-audio.md:129 — the Fool as "he". (nit)
- GDD §Core 1–2 — "21 handcrafted bosses… every boss yields their Trump". (nit; Q1)
- A seamless 3D sky cannot show per-region held hours without region boundaries. (should; Q5)

TOP 8 DIRECTOR DECISIONS:
1. The World's unbinding is the turn; the Yield sets the office down; counts become 20 plus the World (Q1).
2. The 3D engine, by spike, and the reopened verbs: jump yes, marked climb yes, free-climb no (Q5).
3. Cosmology: the Fool is dealt last, the Dancer is 300 years overdue, the Cliff keeps its own time (Q2).
4. Bound regions hold their own sky and stillness against world-wide effects; Death owns seasons (Q4).
5. The Lovers: the Fool holds one, the other chooses; and the leap and the card become held acts (Q7, Q10).
6. Authored Fool or customizable Fool (Q6).
7. No births, deaths or aging during the Stall (Q13).
8. `FOOL_TOLD` versus `CONFESSED`, and an unconfessed Act III that only suspects (Q3).
