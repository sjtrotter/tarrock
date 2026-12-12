SEAT: GPT-6 (Codex)

Reviewed the working tree on `docs/callings-ripple` at `da5e4ed`, including both reviews. No files changed and no subagents started. Recommendations below are proposals for acceptance or rejection.

**Q1 RECOMMENDATION:** The World is unbound only when its card turns; defeating the Dancer earns the opportunity, and THE YIELD offers release without completing it. Treat the Fool’s Reading as twenty ordered unbindings followed by The World in its fixed twenty-first position.

WHY: `WS_WORLD_UNBOUND` already fires on turning the card, while unbindings are irreversible. Move the definitive office crack, returned name, and whisper to Pip from THE YIELD to the card-turn sequence; Refusal then leaves an existing office occupied rather than restoring a released one. Save the earned victory so returning does not require another fight. This expresses The World’s completion and integration upright, and unfinished closure reversed. See [world.md:233](/home/betty/Projects/tarrock/docs/design/world.md:233), [MQ21:304](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:304), and [MQ21:596](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:596).

The counts become:

- **21 Arcanum encounters; 20 collectible Trumps; 120 slot/orientation expressions.**
- Before MQ21’s final act: **0–20 unbound**. True Shuffle eligibility means **I–XX unbound**; Early Shuffle means **1–20 of those remain bound**.
- **Up to 20 borrowed office phases, plus the Dancer duel: 21 total phases maximum.** Borrowed victories grant neither regional unbindings nor Trumps.
- At the recital: twenty cards in player order, then The World face-down. The eleventh remains the middle of this twenty-one-position composition; the “last before The World” is twentieth.
- **60 potential recital cells**, rather than 63. Only 57 are reachable under current gates: Moon and Judgement cannot be first; Death cannot be last.
- **20 regional farewells plus the Axis coda; 20 Callings**, with neither Cliff nor Axis offering one.

DISAGREE: C1 is right about twenty borrowed offices, but a “21-phase gauntlet” is defensible **if it includes the final duel**. The Reading need not shrink to twenty positions.

**Q2 RECOMMENDATION:** Keep the Fool’s arrival near the completion of a Reading, and make the next-cliff epilogue an explicit time ellipsis into the next world’s closing age. The Dancer has held this world throughout its Reading, including three hundred additional years caused by the Stall.

WHY: The existing sequence can remain: previous Fool completes the previous Reading → becomes The World for this deal → ages unfold → the Querent flinches before completion three hundred years ago → no new Fool can arrive → the Querent finally asks again. Normally, a Fool encounters functioning virtues and receives willing handovers; this journey’s coercive unstickings arise from their calcification. The previous Fool completed the same **cycle**, without necessarily fighting the same corrupted encounters.

Change “danced for three hundred years” to “three hundred years beyond the ending,” and distinguish the new deal beginning from the later dawn when its Fool wakes. That preserves the epilogue’s outcome without making a Fool live through twenty cosmic ages. See [narrative.md:9](/home/betty/Projects/tarrock/docs/design/narrative.md:9), [narrative.md:43](/home/betty/Projects/tarrock/docs/design/narrative.md:43), and [MQ21:711](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:711).

DISAGREE: The two dawns can coexist through an ellipsis. They need not imply that the next Fool wakes immediately after the Shuffle.

**Q3 RECOMMENDATION:** Separate four facts: the Fool has heard the truth, the truth has become public, an NPC has received that news, and MQ13 is complete. Preserve count-based acts and add a plain Querent confession at the Act III threshold if the Fool remains uninformed.

WHY: I would make `CONFESSED` mean **the Fool knows**, saved when MQ13’s intermission delivers the truth, the Act III fallback delivers it, or the Dancer explains it. MQ13 completion still independently fires `WS_DEATH_UNBOUND`. Public news begins with MQ13 completion or the Act III fallback; NPC reactions follow receipt through the existing rumor system. A private MQ21 revelation followed by Refusal need not instantly inform everyone.

Writer-facing conditions should therefore distinguish:

- Fool dialogue: `CONFESSED`.
- NPC dialogue: that NPC knows, or explicitly learns during this conversation.
- Mortality, funerals, biological aging: `WS_DEATH_UNBOUND`.
- Narrative weather: act threshold.

Replace “everyone knows” with “the truth is public and spreading.” Late MQ13 confirms an already-known truth rather than staging a first revelation. Refusal preserves whatever mortality state exists and adds no aging simulation or punishment deadline. See [MQ13:485](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:485), [world.md:280](/home/betty/Projects/tarrock/docs/design/world.md:280), [npc-system.md:89](/home/betty/Projects/tarrock/docs/design/npc-system.md:89), and [MQ21:848](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:848).

DISAGREE: Revising Act III’s wording alone would leave the intended informed final act dependent on optional content. The fallback confession is a small **canon amendment**, not a mechanical correction.

**Q4 RECOMMENDATION:** Sun owns the global celestial cycle, Death owns seasonal and mortal cycles, and the twenty-four-minute clock measures elapsed days throughout. After Sun, every outdoor region follows that clock; local atmospheres may remain oppressive without retaining separate frozen skies.

WHY: This follows the clearest owning rule in [world.md:244](/home/betty/Projects/tarrock/docs/design/world.md:244). Rewrite the Veil, Chantry, Dim, and Mere sky exceptions; their fog, palette, acoustics, and mood can survive moving daylight. The Priestess’s examination needs a permanently sheltered niche or equivalent architectural clue instead of depending on one immutable outdoor moon-shadow.

Death can begin autumn under an unmoving sun because these offices govern separate phenomena. Empress permits harvest completion; Death permits seasonal succession; Sun supplies changing daylight and resolves Noonlands drought. The Calling should describe these effects conditionally rather than assigning seasons to Sun.

For the first sunset, explicitly authorize **one forward clock advance to dusk**, staged over the existing sequence, like an authored rest transition. Otherwise “sunset now,” an arbitrary current hour, and “the clock never jumps” cannot all hold. Thereafter use one clock without regional offsets. Replace the pitch’s “days cannot end” with “the sun cannot set.” See [MQ19:375](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:375) and [world.md:267](/home/betty/Projects/tarrock/docs/design/world.md:267).

DISAGREE: Seasons need not move to Sun. The first-sunset clock exception does require approval because it changes an explicit rule.

**Q5 RECOMMENDATION:** I lean **Unity for the returning 3D game**, while carrying forward the Godot period’s accepted design and system contracts. Reopen spatial mechanics individually instead of treating the historical Unity implementation as the complete new specification.

WHY:

- **(a) Engine.** Unity already contains a third-person motor, camera work, and the 3D Cliff; its camera pipeline fits the proposed travel, Focus, and encounter framing. Godot 3D remains a credible alternative, particularly because its current services and tests cover substantially more game systems. Unity means translating those newer GDScript systems and their behavioral tests; Godot means rebuilding spatial presentation and validating its 3D production pipeline. My lean concerns the intended camera and set-pieces, rather than the historical test count. Evidence: [PlayerMotor.cs:7](/home/betty/Projects/tarrock/unity/Assets/_Project/Scripts/Player/PlayerMotor.cs:7), [godot systems map:29](/home/betty/Projects/tarrock/godot/systems/README.md:29). Both engines support the needed foundations: [Unity Cinemachine](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineCamera.html), [Godot 3D](https://docs.godotengine.org/en/stable/tutorials/3d/introduction_to_3d.html). The reported 77 passing Unity tests are historical evidence; I did not rerun them.
- **(b) Keep.** Callings, the twenty-four-minute day, unfoldings, petals as health, Blanks bearing cards, horizontal equipment choices, and the three endings. Replace sprite production instructions with rig, attachment, hand-placement, and animation contracts. Keep the retired hex-grid mandate retired.
- **(c) Reopen, with these leans.** Restore an independent jump; allow climb-lite on authored grips; retain contextual vaults and drops. Keep the grounded stagger launcher initially: jumping does not require a full aerial combat system. Use a player-controlled third-person travel camera, continuous target-relative Focus strafing, target cycling, and authored encounter framing. Overturn Past becomes literal slow, steerable falling; Present actually reverses gravity inside a bounded volume; Future rights an airborne Fool after a hit. Define camera behavior and safe gravity restoration together.
- **(d) Translate each sequence.** Cliff: controlled leap and aerial reveal. Magician: proscenium/under-stage arena transition. Emperor: moving-colossus grip routes. Chariot: traversable roofs and rigging. Hanged Man: marked local-gravity volumes. Tower: continuous vertical ascent and authored collapse descent. Sun: controlled sunset composition with movement retained. Undervault: descent reveal, with a cross-section camera optional. These are the eight cases listed at [world.md:111](/home/betty/Projects/tarrock/docs/design/world.md:111).
- **(e) Duration.** Restore **20–30 hours as a provisional main-journey target**, then measure traversal and encounter pacing. Callings remain outside that estimate. Avoid padding to meet it.
- **(f) Amendment order.** GDD form/scope → technical engine authority → narrative/world decisions → player verbs, progression, and Arcana → characters/art production → quest scripts → glossary, map, and root-rule mirrors. Each accepted canon change and its dependent corrections should land together; code follows settled contracts.

DISAGREE: A 3D return does not automatically restore every old verb, camera behavior, production rule, or estimate. Neither engine wins solely because its code already exists.

**Q6 RECOMMENDATION:** **DIRECTOR-ONLY:** lean toward one authored Fool with cosmetic outfits. Keep the Fool’s personality player-directed through choices, even if appearance becomes authored.

WHY: Full customization is explicit at [characters.md:18](/home/betty/Projects/tarrock/docs/design/characters.md:18). A specific sculpt can still be one preset; its existence does not itself repeal that promise.

OPTIONS:

1. **Authored Fool + cosmetic outfits — lean.** Strong marketing silhouette and focused facial/animation work. Anti-Fool copies the actual outfit and model. The ending uses a visibly different authored successor; the wooden dog supplies continuity.
2. **Authored base + limited presets.** Some ownership through hair, palette, and a small number of faces/bodies; retain a controlled silhouette. Every preset needs outfit, rig, and cinematic validation.
3. **Full body/face/hair customization.** Honor current canon. Anti-Fool copies saved appearance data; the successor uses a distinct preset. Production must support customization across clothing, animation, portraits, and close framing.

DISAGREE: C6 identifies an unresolved policy question, rather than a proven contradiction between a sculpt and customization.

**Q7 RECOMMENDATION:** Keep the two banks, but make the couple’s voluntary acceptance—and the crossing it enables—the finishing act. My lean is explicit delegated arbitration, the smallest change to the existing scene, with a measurable standstill trigger.

WHY: Upright Lovers concerns chosen union and aligned values; reversed Lovers supports mirrored avoidance and inability to accept a cost. Choosing a venue for consenting people is defensible if **they choose to entrust the decision and then choose each other**. Current staging already says one person crosses, but does not clearly establish that delegation. See [arcana.md:181](/home/betty/Projects/tarrock/docs/design/arcana.md:181) and [MQ06:439](/home/betty/Projects/tarrock/docs/quests/main/MQ06-the-longest-engagement.md:439).

Use the same combat trigger in either design: sustain **three successful separations**, each through one complete attack cycle. Each exposes a distinct admission about the cost of choosing. Rigging, timing, and Pip are alternative methods; Union is unnecessary. Re-mirroring too soon resets the current attempt; completed admissions remain for that encounter. Cracked mirror effects, changed attacks, and dialogue communicate progress.

Two concrete designs:

1. **Delegated arbitration — lean.** At standstill, both explicitly ask the Fool to arbitrate and promise to accept the result. The player selects east or west, previews the existing losses, and confirms. Both accept; one crosses. Only then atomically fire `WS_LOVERS_UNBOUND` and the matching marriage flag. Cancelling returns to the standstill; neither answer fails.
2. **Embodied invitation.** At standstill, the Fool walks to either bank’s receiving position and holds Interact to offer a hand. The destination and its cost are previewed before commitment. The travelling lover asks their partner, receives assent, then chooses to cross. Stepping away or releasing before commitment cancels. The receiving bank sets the corresponding flag after both accept.

Keep the losing chapel or hall, the displaced person, and the lost anticipated future. Completing the bridge should not make those losses disappear.

DISAGREE: The lead’s concern is valuable, but “the Fool chooses” does not inherently violate the card. Consensual delegation is itself a choice; a third neutral wedding outcome is unnecessary.

**Q8 RECOMMENDATION:** Expand `combat.md`’s ownership to the player’s shared action and interaction contract; keep physical route rules in `world.md` and engine action mappings in `technical.md`. Arcana and Calling documents should specify objectives using those verbs.

WHY: The current input list lacks ordinary casting while still naming a Rose button, and the work verb remains proposed. See [technical.md:344](/home/betty/Projects/tarrock/docs/design/technical.md:344), [callings.md:144](/home/betty/Projects/tarrock/docs/design/callings.md:144), and [combat.md:173](/home/betty/Projects/tarrock/docs/design/combat.md:173).

The minimum shared vocabulary should be:

- **Move/look; Focus/cycle; attack; dodge/cancel; block-step; jump.**
- **Interact/grip.** Tap takes, places, inspects, or operates; hold maintains a grip. Movement steers, balances, hauls, or pumps a swing. Jump releases toward a ledge; cancel releases safely where possible. Carrying must clearly advertise placement and throw controls.
- **Cast/aim/alternate.** Self-effects cast directly; targeted effects enter a preview. Cast confirms each required target, alternate changes the advertised mode, and cancel exits. Invalid targets spend nothing; multi-target effects charge only on final commitment.
- **Pip command.** Wheel selection enters the shared targeting preview. Harry distracts enemies; against herd animals it moves them away from Pip toward a selected destination. Unreachable, interrupted, and unavailable commands give distinct feedback.
- **Work.** Interact takes up a role; light attack performs its advertised work action; dodge or walking away sets it down. Pay completed useful loops, retain earlier wages after a miss, and allow retries without a failure screen.

Specific applications:

- Balance uses directional correction against a visible lean; falls restart at the preceding safe anchor.
- Reins use grip plus backward movement through telegraphed surges; releasing loses current traction, not the roof traversal.
- Choir rhythm uses Interact on an off-beat to operate a pipe; a miss loses that opening.
- Temperance uses Interact to grip a redirecting fixture, aim to preview its stream, and release/confirm to set it.
- Strength genuinely needs a bespoke **calm/strain response**, using grip, timed easing, and break-away rather than pressure-sensitive hardware or mashing. Excess strain raises panic; successful gentle responses accumulate calm.
- Rope swinging reuses grip/move/release. Diving, if retained, needs an explicitly owned swim/ascend/descend mode before its side quest becomes settled design.

Every interaction specifies start, progress, completion, cancellation, failure recovery, persistence, and hold/toggle equivalents.

DISAGREE: Shared controls do not require identical encounter rules. Strength deserves bespoke feedback; it does not need a new control scheme.

**Q9 RECOMMENDATION:** Give every encounter an explicit progress variable, completion event, and recovery path in `arcana.md`. Preserve their different emotional purposes instead of turning every encounter into health depletion.

WHY:

- **Justice:** successful pre-bell dumps commit their stored **raw damage** into a cumulative resolved total. A failed bell cycle returns its load and loses only that unresolved amount. Charged-heavy/counter opportunities build a visible stagger threshold; a successful stagger dumps the scales. Show remaining resolution separately from current scale load. Double-weight penalties increase the threatened return, not victory progress; automatic Rose regrowth never counts as misconduct. Replace undefined “burdens dodged onto her” with explicit supported effect tags, or cut it. This makes Justice’s accountability and decision concrete. [MQ11:318](/home/betty/Projects/tarrock/docs/quests/main/MQ11-the-adjourned.md:318)
- **Moon:** trigger the howl at the Anti-Fool’s half-vitality threshold, independent of player damage. Clamp a burst hit at that transition, play the break, then resolve the finishing exchange. Describe an environmental crisis—glass closing, light obscured—so a flawless player is never falsely portrayed as losing. This preserves illusion becoming recognizable through a trusted relationship. [MQ18:423](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:423)
- **Star:** persist each tended light and each pilgrim’s completed initial exchange. Sitting becomes complete after the Fool and Pip settle; the player may remain indefinitely, then stand voluntarily. Once all three tasks are complete, approaching Esther commits the peaceful handover. The vigil is an authored night’s work, without a mandatory twenty-four-minute wait. Hostility commits only on a deliberately confirmed, landed attack—not drawing or raising the Bindle. Preview that intent before the strike, then save the attacked outcome permanently. [MQ17:325](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:325)
- **Priestess:** retain the existing solution. The player performs the task, then lies **about what they did**: claiming the torn page is complete or claiming to have seen something from the concealed position. No physical lie detector is needed. Make the observed facts clear enough that deception is intentional rather than a wording trap. This supports concealed knowledge and dishonest self-presentation. [MQ02:329](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:329)
- **Hanged Man:** retain the authored yes/no menu after the circuit. Either answer completes the encounter. Save it as local quest dialogue history for consistent revisits; add a cross-world callback field only if an actual callback is commissioned. His surrender and changed perspective do not need a mechanically correct answer. [MQ12:368](/home/betty/Projects/tarrock/docs/quests/main/MQ12-a-change-of-perspective.md:368)
- **Borrowed offices:** Priestess—return a visibly incomplete page honestly; Lovers—break mirrored motions and deliberately take one asymmetric route; Hermit—follow and reach a moving light; Hanged Man—finish a short supplied-gravity circuit by releasing a grip; Star—sheathe, tend a light, and sit through a settling beat. Mistakes restart the current task or route anchor; they never require an unowned Trump. These are office echoes, so completion advances MQ21 without firing regional flags or marriage outcomes. [MQ21:242](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:242)

Also resolve Sol’s Judgement question: kills during an advertised post-blast release window permanently close their graves; other kills remain eligible for resurrection. Reap closes graves immediately. Without an eligibility distinction, rearranging kill order cannot produce the scripted empty graves.

DISAGREE: C10.3 and C10.7 overstate missing inputs: the Priestess’s lies and Hanged Man’s answer menu are already explicit. Sol’s Judgement concern appears in its concluding questions and deserves resolution alongside Justice.

**Q10 RECOMMENDATION:** **DIRECTOR-ONLY on presentation:** lean toward physical acts with a cancellable commitment hold for both the leap and the card turn. Use the same recognizable interaction grammar at the first and last thresholds.

WHY: At the Cliff, Interact at the sanctioned lip enters a poised stance; a fresh held commitment completes it. Release or movement cancels. After commitment, Pip jumps first and the Fool follows; ordinary jumping or walking near the edge cannot accidentally complete MQ00.

At the Axis, approach the card, enter the reaching pose, and deliberately hold to turn it. Release before completion retracts the hand. Walking through the exit commits Refusal; returning to the card before exiting remains possible. Clear prior combat inputs before either prompt becomes armed. Provide an equivalent accessible confirmation option.

The Fool’s leap embodies trust; The World’s turn embodies accepted completion. The scripts already describe both physically. See [MQ00:289](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:289) and [MQ21:599](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:599).

OPTIONS: **Physical hold—lean**; physical staging followed by a confirmation menu; explicit menus for both moments.

DISAGREE: A menu can carry the meaning. Embodiment is my artistic lean; deliberate commitment and cancellation are the functional requirements.

**Q11 RECOMMENDATION:** Preserve one copy per Trump, one card per slot, and the existing acquisition-based unlock pacing. Resolve the incompatible rewards and encounter assumptions explicitly rather than allowing hidden equipment exceptions.

WHY: [progression.md:53](/home/betty/Projects/tarrock/docs/design/progression.md:53) establishes these constraints.

- **Mounted feather-fall:** cut it as a normal build combination. Give MQ16 separate Triumph, Overturn, and ordinary descent variants; remove the impossible combined equipment claim. Making the mount a permanent unlock is an alternative canon decision, requiring a replacement Triumph Past effect.
- **Tutorials:** branch on held-card count and unlocked slots. Present first, Past at three, Future at seven. Preview locked effects without requiring their use; no reward auto-equips all three expressions. [MQ13:580](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:580)
- **Anti-Fool:** snapshot the occupied slots and unlock mask when the reflection surfaces at the arena. Freeze that snapshot for the attempt; recapture on retry. The border Waystation has no special authority. [MQ18:403](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:403)
- **Revives:** explicitly include Bloom, Rite, Passage, Wish, and Reveille. Use one shared once-per-rest allowance; swapping, loading, and starting another fight cannot re-arm it. Change Wish’s once-per-fight wording. [progression.md:64](/home/betty/Projects/tarrock/docs/design/progression.md:64)
- **Redundant Past effects:** Tame accelerates calming/disengagement after provocation; baseline neutrality remains global. Verdict exposes dispute evidence or conflicting accounts; disputes remain globally available. These strengthen the existing cards without retracting world rewards.
- **Six expressions:** require six explicit benefits and a meaningful burden application in every occupied slot. For example, Decree Past needs an actual improved-price benefit; Overturn Past/Future need defined reversed changes beyond the Present bubble paragraph. Generic “everything stronger” is insufficient. [technical.md:178](/home/betty/Projects/tarrock/docs/design/technical.md:178)
- **Distinct gimmicks:** Moon owns reversed-build mirroring. Devil exercises only the advertised contracts and their liabilities; remove his separate Trump-borrowing trick. That better distinguishes deceptive appearances from freely accepted bondage.

DISAGREE: Enumerating five revives alone will not fix swapping exploits; the allowance must be shared. My mounted-combination lean is deletion, rather than inventing persistent summoned-mount rules.

**Q12 RECOMMENDATION:** Make the gate a permanent capability check: possessing Lantern or Wish, or having unbound Sun, satisfies it regardless of slots, Fortune, or current hour. Give qualified players traversal-only true-light presentation inside the bound marsh; combat casts retain their normal costs and effects.

WHY: This matches the acquisition flags already used by the quest and avoids requiring one Present-slot build throughout a region. “True” describes revealing the honest route, rather than a brightness measurement. Fortune-out or a swap therefore cannot strand the player; ordinary unfolding lanterns still fail the gate.

List the three qualifying sources consistently as **Lantern, Wish, or Sun unbound**. Daybreak ownership is a consequence of Sun’s unbinding, not an additional requirement. Author separate daylight/night arrival textures after Sun; night cannot revoke permanent access. See [world.md:93](/home/betty/Projects/tarrock/docs/design/world.md:93), [MQ18:215](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:215), and [combat.md:78](/home/betty/Projects/tarrock/docs/design/combat.md:78).

DISAGREE: An active, draining-cast interpretation is possible, but would require refill and recovery rules absent from the owners. Ownership is the smaller amendment; separate traversal illumination must be stated explicitly.

**Q13 RECOMMENDATION:** The Stall suspends completion and lasting transitions while allowing prescribed repetitions, deliberate actions, and responses to touch. For ordinary people, births, maturation, aging, and death have been suspended; elapsed time and memory have continued.

WHY: The procession repeats its route without arriving, bells repeat the same peal, clerks repeat their lawful morning, and wheat repeats its regrowth. Wind, waves, falling rubble, and other autonomous environmental processes remain suspended. Amend “nothing moves on its own” to distinguish **environmental motion** from the office-bound routines already required by play. See [art-audio.md:128](/home/betty/Projects/tarrock/docs/design/art-audio.md:128), [world.md:152](/home/betty/Projects/tarrock/docs/design/world.md:152), and [npc-system.md:120](/home/betty/Projects/tarrock/docs/design/npc-system.md:120).

Nan’s husband died before the Stall; correct “thirty years” accordingly. Four generations can be living family members who already existed when it began; the vigil has not outlived them. Rewrite succession during the Stall as shared duty among those generations.

Death resumes ordinary lifetime transitions without retroactive mass aging. Aurel’s immediate growth should be an explicit office-specific release from perpetual childhood, even if Death remains bound.

DISAGREE: “Stasis” should not mean universal physical immobility. Conversely, ongoing births and ordinary aging would require a much larger population history than the current story supports.

**Q14 RECOMMENDATION:** Accept the proposed hygiene approach, with explicit treatment of local quest memory and permanent regional outcomes. Full remapping should be a launch requirement owned by `combat.md`, with implementation requirements linked from `technical.md`.

WHY:

- Give every `WS_*` its own matrix row, firing owner, and exclusivity group. Add the Star’s peaceful/attacked outcome explicitly; one boolean cannot store both presentations.
- Register every named NPC in `characters.md`; stable identity and aliases matter more than duplicating full biographies.
- Narrow the glossary to terms of art, regions, offices, and canonical terminology; point people-name authority to `characters.md`. Amend the broader claims in both glossary and root rules.
- Keep ordinary per-NPC and quest dialogue memory local. It does not all need global flags.
- Promote billhook traversal, Devil capacity loss, and elixir carrying before scripts can rely on them—or remove those dependencies. My lean is to use the Bindle/environmental fixtures for Bower access, avoid an unannounced permanent capacity exception, and decide elixir use alongside the Rose economy before retaining portable potions.
- Give the goat quest a discovery route independent of taking the Calling, plus pre-/post-Sun timing.

Evidence: [world.md:205](/home/betty/Projects/tarrock/docs/design/world.md:205), [MQ17:624](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:624), [GLOSSARY.md:3](/home/betty/Projects/tarrock/docs/GLOSSARY.md:3), [combat.md:341](/home/betty/Projects/tarrock/docs/design/combat.md:341), and [SQ-MAW-03:28](/home/betty/Projects/tarrock/docs/quests/side/SQ-MAW-03-the-thirteenth-goat.md:28).

DISAGREE: Registration is mechanical; deciding a lasting petal sacrifice, a new consumable economy, or the Star’s persistence representation is design work.

**Q15 RECOMMENDATION:** Accept the factual corrections, but separate the editorial fixes from the few canon decisions. Reject “three encounter gates” as the replacement count.

WHY:

- Correct MQ17’s inverted barks, and gate historical first-night remarks on that night having occurred. [MQ17:480](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:480)
- Death’s latest legal position is **nineteenth, followed by Judgement**. Also correct “Act I, first 7” to the intended threshold-consistent wording. [world.md:300](/home/betty/Projects/tarrock/docs/design/world.md:300)
- Standardize **Hallow**, add Judgement’s Act I wave, add travelling/settled Prestige variants, make finale elapsed-time/petal wording save-agnostic, and restore the Fortune heading.
- Add the Mirrormarsh defeat presentation with Pip absent from the collapse and present again at an appropriate border/Waystation recovery. Audit an interior saved Waystation so this does not teleport him into bound fog.
- **CANON DECISION:** choose woken-region farewells in Early Shuffle. I support it, but it resolves two conflicting authored ending contracts. [MQ21:758](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:758)
- **CANON DECISION:** merging or renaming established NPCs. I lean Pell as ferry owner and Sculley as ferry hand, with distinct aftermaths. Shared surnames or first names can remain; clarify identity before renaming. [MQ06:761](/home/betty/Projects/tarrock/docs/quests/main/MQ06-the-longest-engagement.md:761)
- The access index contains **two encounter requirements and one always-open finale**. The delta caves add a sub-area requirement. Use those statements instead of another misleading gate count. [world.md:91](/home/betty/Projects/tarrock/docs/design/world.md:91)

DISAGREE: C7 counts access-table rows as gates. The Axis explicitly has no gate. Early Shuffle farewells and NPC identity changes also exceed mechanical cleanup.

**MISSED:**

- **SHOULD — optional acquisition becomes mandatory possession.** MQ03 grants the billhook only if requested, then unconditionally puts it in the Bindle and requires it for passage. Guarantee acquisition or provide a Bindle route. This is separate from S7’s missing system ownership. [MQ03:136](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:136), [MQ03:146](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:146)
- **SHOULD — permanent Blank endings versus rest respawns.** Passage Past permanently ends defeated Blanks, but resting unconditionally respawns ambient enemies. Specify stable ended-card records and exclude those cards from rest respawns. [arcana.md:352](/home/betty/Projects/tarrock/docs/design/arcana.md:352), [progression.md:137](/home/betty/Projects/tarrock/docs/design/progression.md:137)
- **SHOULD — Reveille Past has the same redundancy problem as Tame/Verdict.** It permits waiting ghosts to speak and close accounts after acquisition has already called them onward. Define a continuing benefit that respects their release. [arcana.md:514](/home/betty/Projects/tarrock/docs/design/arcana.md:514), [MQ20:548](/home/betty/Projects/tarrock/docs/quests/main/MQ20-the-last-trumpet.md:548)
- **SHOULD — wooden dog persistence contradicts itself.** The True ending calls it a companion every Fool wakes beside; Early Shuffle explicitly omits it. Preserve the ending distinction and narrow the universal claim, unless the director wants universal persistence. [MQ21:728](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:728), [MQ21:801](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:801)
- **SHOULD — Aurel’s growth ignores Death’s state.** His unconditional maturation needs an explicit Arcanum-office exception if ordinary aging returns through Death. Preserve the flagship scene rather than making it Death-dependent. [MQ19:394](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:394)
- **SHOULD — reactivating Unity restores older control assumptions.** Its motor maps out-of-Focus dodge to jump, while Focus holds entry heading and lacks enemy-target logic. The old Cliff therefore does not already implement the proposed new movement contract. [PlayerMotor.cs:17](/home/betty/Projects/tarrock/unity/Assets/_Project/Scripts/Player/PlayerMotor.cs:17), [FocusStance.cs:19](/home/betty/Projects/tarrock/unity/Assets/_Project/Scripts/Player/FocusStance.cs:19)

**TOP 8 DIRECTOR DECISIONS:**

1. World unbinding occurs at card turn; accept twenty ordered cards plus fixed World.
2. Adopt the closing-age Fool timeline and the epilogue’s time ellipsis.
3. Separate knowledge from mortality; authorize the Act III fallback confession.
4. Adopt global Sun authority, Death-owned seasons, and first-sunset clock advancement.
5. Choose Unity or Godot 3D and approve the reopened movement/camera contract.
6. Choose authored appearance, limited presets, or full Fool customization.
7. Choose consenting arbitration or embodied invitation for the Lovers.
8. Approve the shared interaction contract and concrete encounter completion rules.