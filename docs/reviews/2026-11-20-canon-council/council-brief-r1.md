Council round 1 — design questions, read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock (branch docs/callings-ripple, HEAD da5e4ed; read the working tree)

## Overall context (read this first)

Tarrock is a docs-first, tarot-themed open-world action-adventure built by one human
creative director with an AI dev team. The player is the Fool, the one card never dealt.
The 21 Major Arcana have held a frozen world (the Spread) in place for 300 years since the
Stall. The Fool walks the Spread and unbinds them one by one. Unbinding is release, never
death: the office cracks, the person's name returns, and they hand over their Trump
personally. Each unbinding permanently transforms the world. The twist, which is canon and
belongs to the director: the 21st Arcanum is The World itself. Finishing the journey ends
the world (the Shuffle), and the game argues that this is a mercy: "a world that cannot end
cannot live." The Dancer at the Axis is the previous Fool. The Querent, the voice in the
Fool's ear, is the world itself. Tone: Fable / MediEvil storybook — warm, dry, gently
mournful; no snark, no grimdark. Card meanings are load-bearing. Anything about an Arcanum
must be defensible from the card's traditional upright and reversed meanings.

SSOT: `docs/` is the single source of truth. Each `docs/design/*.md` declares what it
**Owns**. `CLAUDE.md` at the repo root holds the rules and review checklist, and
`docs/README.md` is the doc map. Start there.

What the director said when asking for this review (paraphrased closely):
- "Ensure that everything is consistent. If there are any disparities, pose the question to
  the council."
- Time is not a constraint, and this is a fun, open-ended project. Iteration should not stop
  because of sunk cost. The goal is that the game is as complete as the director feels it
  should be.
- "I think we should switch back to a 3D game. I think that's more realistic, and originally
  I was just frustrated with the progress." History: the project began in 3D (Unity 6, URP,
  `unity/`; the Cliff scene was built with 77 passing tests). On 2026-08-11 it switched to a
  2D oblique top-down v1 in Godot 4.7 / GDScript (`docs/final-claude-2d.md`;
  `docs/design/technical.md` §Engine status). The 2D period produced systems code in
  `godot/` and canon amendments (Callings, the 24-minute day, Bindle unfoldings, petals as
  health). A Blender sculpt of a specific Fool character is in progress for 3D.
- "I kind of think we hand-waved some interactions in the game. Like, how exactly does the
  player choose for the Lovers? That's just one example; there are others I'm sure that I
  haven't thought of quite yet."

Two independent consistency reviews already ran. Read them; they are the evidence base:
- Lead (Claude) review: /tmp/claude-1000/-home-betty-Projects-tarrock/e8879d1d-20ea-46b6-91c6-9f02393b4f58/scratchpad/claude-review.md (ids C1–C11)
- Sol review: /tmp/claude-1000/-home-betty-Projects-tarrock/e8879d1d-20ea-46b6-91c6-9f02393b4f58/scratchpad/sol-r1.md (ids S1–S57)
The lead spot-checked S2, S3, S9, S16, S18, S23 and S26 against the source, and all of
them hold. Verify anything else you lean on against the actual files.

## Your job

For each question below, give a recommendation the director can accept or reject. Ground
it in the files, and for Arcana questions in the card. Do not invent sweeping new canon
where a smaller answer works. Prefer the answer that keeps the twist, the endings, and the
act structure intact. If a question is purely the director's taste, say DIRECTOR-ONLY,
still give your lean, and give the 2–3 real options. Say where you disagree with the lead
or Sol framing. Finally, list anything both reviews missed (file:line), and flag any
"mechanical fix" in Q15 that is actually a canon decision.

### Q1. What exactly is The World's unbinding, and what counts? (C1, S1, S18)
Only 20 Arcana (I–XX) can be unbound before MQ21. The docs say "all 21 unbound", "21-phase
gauntlet", "21 Trumps", a "21-card Reading", and "63 recital lines" alongside "all twenty"
and "20". MQ21 has the Dancer's office "crack" and the predecessor "freed" at THE YIELD,
then the Refusal has them resume the office, while world.md says no unbinding is
reversible. Which moment is The World's unbinding (beating the Dancer, the yield, or
turning the card)? Is the Fool's Reading 20 cards, or 20 + the World? What do the counts
become everywhere? How does the Refusal fit?

### Q2. The cosmology timeline (C2)
The Reading is dealt "age by age". The Dancer has held the world "since the last Shuffle"
yet danced "for three hundred years". The True Shuffle's final scene has a new Fool at a
cliff at the dawn of the new deal, while the premise implies the Fool is dealt at the end
of a reading. If the Arcana calcified only because of the Stall, what did the previous
Fool's journey consist of? Propose the smallest coherent timeline: when a Fool is dealt,
what a normal unstalled ending looks like, and how long the Dancer has danced.

### Q3. Knowledge states: CONFESSED, Act III, Refusal mortality (S19, S20, S21, S22)
Act III says "everyone knows it is ending", but acts advance by count and the confession
(MQ13) is optional. The Querent's steer is soft only, so 15 unbindings can happen without
Death. CONFESSED fires on MQ13 completion, but the truth is spoken mid-fight. The Refusal
promises "NPCs age" even if Death is still bound. Recommend a model of player knowledge
versus world knowledge versus MQ13 completion that the quests can write against.

### Q4. Sky, sun, seasons, days (S2, C4, C5)
world.md says that after WS_SUN_UNBOUND every region's light follows the global clock.
MQ02/MQ05/MQ09/MQ17 keep local skies locked (Veil moon, Chantry, Dim dusk, Mere night)
until their own Arcanum is unbound. Seasons begin cycling on Death, but the sun is
stalled, and the Noonlands harvest goes seasonal on the Sun. The GDD pitch says "days"
cannot end, while the clock runs and pays wages per day. Recommend one rule.

### Q5. Returning to 3D — what reverts, what stays, what reopens (C9, S31–S40)
Assume the director's 3D call stands. Do not argue it. Recommend:
(a) the engine: Unity (`unity/`, C#, the earlier 3D Cliff) or Godot 4 3D (`godot/`, where
the GDScript systems now live), with the honest tradeoff;
(b) which 2D-period canon to keep (Callings, 24-min day, unfoldings, petals-as-health,
Blanks bearing cards…);
(c) which verbs and decisions reopen: jump, climb-lite, aerial moveset/launcher, contextual
vault/drop, the camera model, Focus/strafing, Overturn's three slots as real gravity;
(d) what each side-view sequence becomes;
(e) the playtime target (12–20 h was the 2D compression; 20–30 h was the 3D estimate);
(f) the order of doc amendments, so canon changes before code.

### Q6. Authored Fool or customizable Fool? (C6) — DIRECTOR-ONLY likely
characters.md: the Fool is "fully player-customizable — body, face, hair". The 3D sculpt
work builds one authored Fool. The Moon's Anti-Fool wears the player's own model. Give
options and a lean, and their consequences for the Anti-Fool, the ending's "new Fool at a
cliff", marketing, and production.

### Q7. The Lovers (C10.1, S41) — the director's example
Today the finishing blow is a two-row dialogue menu (east/west plus confirm), reached when
the fight "comes to a standstill" with no defined trigger. Card question: upright Lovers =
union, choice, alignment of values, the lovers' own choice. Reversed = disharmony,
misalignment, avoidance of choice. Here the Fool chooses *for* them. Is that defensible, or
should the Fool make *them* choose? Propose two or three concrete interaction designs. Say
what the player physically does, what triggers the climax, what failure and feedback look
like, and how WS_DIVIDE_EASTMARRIED / WESTMARRIED (or a revision of them) get set. Keep
both outcomes aching.

### Q8. A common interaction language (S43–S49, S53, S55, S56, C10.5, C10.10)
The quests invoke many bespoke verbs: timed balance, grip-and-haul with stamina, rope
swing, diving, the reins' "grab-and-pull", pour redirection, rhythm responses, Trump
cast/aim/target/alternate effect, Pip command targeting, Calling work. None is defined in
an owning doc. Recommend where a verb/input contract should live (which doc owns it), a
minimal shared vocabulary that covers these cases (so each boss is data plus one bespoke
idea, not a new control scheme), and which cases genuinely need bespoke input.

### Q9. Non-combat and gimmick encounters: progress, failure, triggers (S48, S50, S51, S52, C10.3/6/7/8)
Justice: what accumulates toward victory? Moon: what concrete condition fires Pip's howl?
Star: what commits the vigil, and what commits the attack branch? High Priestess: how does
one "lie" with a physical task? Hanged Man: how is "Comfortable?" answered, and is it
recorded? MQ21: what does the player do in a borrowed non-combat office phase (Priestess,
Lovers, Hermit, Hanged Man, Star) during the Early Shuffle gauntlet? Give a concrete
proposal for each.

### Q10. The leap and the final choice: menu or act? (S42, C10.9)
MQ00 leaves the leap's commit input to implementation. MQ21's final choice is a two-row
menu that the script itself describes as "the hand reaching for the card, or turning
away". Recommend whether these two moments (the first input and the last) should be
physical acts and how they would work, including cancel and accidental-input safety.

### Q11. Pocket Spread rules (S3, S4, S5, S6/C3, S29, S54, C8)
- Triumph + Overturn "mounted feather-fall" needs both in the single Past slot.
- Reward tutorials assume slots that slot-unlock pacing may leave locked.
- The Anti-Fool's snapshot timing is unclear (live versus at the border Waystation).
- The revive-class rule names three cards, but Rite and Wish also revive, and Wish is
  once-per-fight.
- Tame's and Verdict's Past effects duplicate permanent world-state effects.
- Reversed "six expressions" are under-specified for some cards.
- Devil and Moon both cast your own Trumps reversed against you (a duplicated gimmick).
Recommend fixes.

### Q12. True light (C7, S57)
Is the Mirrormarsh gate satisfied by owning the Trump, having it slotted, actively casting
it (Fortune drain), or ambient illumination? Which cards count (world.md says Lantern,
Wish or the Sun unbound; arcana says Lantern/Wish/Daybreak)? What happens on Fortune-out
or a swap mid-marsh?

### Q13. What moves in a stalled world (S26, S27, S28)
art-audio says "nothing moves on its own", yet the procession must be caught moving, the
Chantry bells ring (or are silent), people file requests "every lawful morning", a widow's
husband is "thirty years gone" despite 300 years of deathlessness, and generations pass in
vigil families. Propose the stasis rule that sorts all of these: what repeats, what is
suspended, and whether births, deaths and aging happened during the Stall.

### Q14. SSOT hygiene approach (S7, S8, S11, S12, S13, S30, S9)
Branch flags without their own matrix rows; quest-only named characters; glossary scope;
quest-invented systems (billhook traversal, persistent Rose-capacity loss, elixir
carrying); accessibility remapping at launch. Confirm or amend the proposed approach: give
every branch flag a matrix row, register all named NPCs in characters.md, narrow the
glossary to terms of art plus a pointer to characters.md for people, promote quest-invented
systems to their owner docs or cut them, and make full remapping a launch requirement.

### Q15. Proposed mechanical fixes (no council decision needed unless you object)
Fix MQ17's inverted Star/Sun barks (S16). Restate the "Death last" motif as the latest
legal position (S15). Spell the Hallow family consistently (S10). Add an Act I variant for
Judgement's goodbye wave (S14). Give SQ-PRESTIGE-01 traveling/settled variants (S17).
Settle the Early Shuffle farewell contradiction in favor of woken regions getting their
lines (S25). Make MQ21's elapsed-time and petal-count wording save-agnostic (S24). Give
the defeat loop a no-Pip variant inside the Mirrormarsh (S23). Move combat.md's orphaned
Fortune section under its own heading (C11). Change the arcana.md gate count to "three
encounter gates" (C7). Disambiguate the name collisions (C11).

## Reply format

SEAT: <your model>
For each Q1–Q15:
Q<n> RECOMMENDATION: <one or two sentences>
  WHY: <evidence, file:line; card meaning where relevant>
  OPTIONS (if DIRECTOR-ONLY): <2–3 options, lean marked>
  DISAGREE: <with lead/Sol framing, or "none">
MISSED: <findings neither review caught, file:line, severity>
TOP 8 DIRECTOR DECISIONS: <ranked, one line each>
