Council round 2 — design questions, read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock (branch docs/consistency-fixes, from HEAD da5e4ed; read
the WORKING TREE). Uncommitted changes:
- the lead's mechanical consistency fixes: `git diff -- docs/`
- the round-1 record: untracked, in `docs/reviews/2026-11-20-canon-council/`
Ignore the unrelated `godot/` working-tree changes.

## Context

Read `docs/reviews/2026-11-20-canon-council/council-brief-r1.md` §Overall context first.
It gives the project, the twist, the SSOT rules, and the director's original asks (return
to 3D; hand-waved interactions such as the Lovers). Then read the round-1 record in the
same folder:
- `claude-review.md` (lead review, C1–C11) and `sol-r1.md` (Sol review, S1–S57)
- `council-sol-r1.md`, `council-opus-r1.md`, `council-fable-r1.md` (round-1 seat answers
  to Q1–Q15)

Round-1 consensus, as the lead reported it to the director:
- The World is unbound when its card is turned.
- The Reading has 21 positions with The World always last; the Fool unbinds 20 Arcana.
- The Refusal needs a saved "the Dancer has yielded" value.
- The Fool is dealt last. The Dancer has danced the whole deal plus 300 overdue years.
- A private "Fool knows" value sits apart from CONFESSED.
- No births, aging or deaths during the Stall. Death owns the seasons.
- An authored Fool with cosmetic outfits (a lean only).
- 3D brings back the jump and marked climbing, with no free-climb.
- Side-view sequences become authored-camera set-pieces.
- Playtime target 20–30 h.
- The leap and the final card become physical hold-to-commit acts.
- All five revive Futures share one charge per rest.
- The Moon keeps the mirror-fight; the Devil stops copying it.

Splits left with the director: the engine; whether a bound region keeps its sky after the
Sun; the Lovers' design; what counts as true light; where the verb contract lives; mounted
feather-fall.

## The director's response (verbatim — this is the input for this round)

> I think the best thing to do is make the mechanical consistency changes first.
>
> One thing I'd push back on, I'd like to make the game as open world as possible. Like an
> actual wrapping globe if possible even.
>
> The delimma of the sun and moon is interesting but perhaps... They could be unlocked but
> not have an effect that the player can see until they unlock the other thing if that
> makes sense..
>
> Overall idk. I'm not necessarily 100% onboard with all changes as written.
>
> I even think we maybe need to go over each quest and side quest one by one, figure out
> what changes each can make and then see if that actually works.
>
> Like for the lovers perhaps we intervene in the duel and then we have to fight both of
> them at once and like once they're defeated they beg for the others life over theirs or
> something? And then it could be like that's how we make the choice. I'm not saying we
> make that change but idk I'm just trying to come up with a way that we could potentially
> make each encounter into a fight if the player chooses that, or a way to acquiesce or
> whatever to choose the more peaceful variant for some of them if it makes sense to do
> that, idk...

The lead has applied only mechanical fixes. Nothing in round 1's consensus or splits has
been adopted. The director is exploring, not ruling: treat their ideas as proposals to
develop and stress-test, not as decisions. Do not just agree with them, and do not just
defend round 1 either.

## Questions

### R1. The Spread as a wrapping globe
The director wants the game "as open world as possible", ideally "an actual wrapping
globe".

Canon today:
- world.md §The Spread: a single continent laid out like a dealt spread, 21 regions in a
  wheel around the Axis, the Longroad as a ring-causeway, and the Cliff hanging off the
  south-east rim at "the world's broken edge", an island in a sea of cloud.
- A compass with meanings: east is morning, west is evening, north is stone, south is water.
- The Undervault is the only region with no sky. The Axis is visible from everywhere.
- The hydrology rule. Per-region held hours under a stalled sun. The map is rendered as
  cards on a table.

Assess:
(a) Can a globe be made canon without breaking the twist, the Axis as centre, the Cliff
    as outside the Reading, or the map-as-spread conceit? What is the smallest coherent
    version?
(b) Lead observation to test, not to accept: on a globe, a stalled sun gives every region
    its held hour from geography alone. Noon under the sun, dusk at the terminator, night
    on the far side. world.md's compass already puts morning east and evening west. Then
    `WS_SUN_UNBOUND` could literally be the world beginning to turn. Does this hold up
    against the existing held hours (Noonlands noon, Dim dusk, Mere night, Veil moonlit
    mist, the rest TBD)? What breaks?
(c) Where are the Axis, the Cliff and the Undervault on a globe? Where is "the world's
    edge"? How is the Axis visible from everywhere?
(d) Production and engine reality for a seamless spherical world in Unity versus
    Godot 4: floating origin, spherical gravity, streaming, nav, the 16 GB dev machine, an
    AI-built content pipeline. Give honest options, from a true small planet to a
    wrap-around map to discrete regions on a globe map. Weigh the cost against "as open
    world as possible".
(e) Knock-on effects: traversal, the Chariot mount, fast travel, Overturn (gravity is
    already the Hanged Man's), weather, the "Axis always open" rule, and the round-1 Q4
    and Q5 answers.

### R2. Latent unlocks ("unlocked but not visible until the other thing")
Develop the director's idea as a general rule. An unbinding can set a change whose
visible effect waits on a complementary unbinding. MQ17's Star-before-Sun already works
this way (the stars "are there… waiting on the Sun").
- Which pairs or groups in world.md's matrix should work this way? Candidates: Star/Sun,
  Hermit's stars over the Dim, Moon/Sun, Temperance and the seasons, Death and Judgement
  (could the hard gate become latent?), and the Tower's storms.
- How does the player learn that a latent change exists without seeing it (an NPC, the
  Almanack, a hint in the sky)?
- Does this rule replace the round-1 Q4 split (a bound region keeps its sky versus a
  global Sun)? How does it combine with R1(b)?

### R3. Fight-or-yield encounters
The director wants each encounter to allow a fight if the player chooses one, and, where
it makes sense, a peaceful way to acquiesce. Both paths unbind.

Design rules today:
- arcana.md rule 3: about a third of the encounters are not fights.
- Rule 4: the unbinding beats; nobody is killed; nobody drops loot.
- Card meanings are load-bearing.

Some encounters already branch: the Priestess (lie → shadow duel), the Star (attack her →
a dimmer Mere), and the Devil (sign clauses or not).

(a) Give a 21-row table. For each Arcanum list: the fight path; the peaceful or acquiesce
    path (or "single-path by design", with the card reason); how the player physically
    commits to a path (not a menu, where possible); any outcome or world-state difference;
    and the card defensibility of each path.
(b) The director's Lovers sketch, in their words: "we intervene in the duel and then we
    have to fight both of them at once and like once they're defeated they beg for the
    other's life over theirs… that's how we make the choice."
    - Develop it seriously and stress-test it against the canon rule that nobody is
      killed. A plea "for the other's life" implies a threat of death the Fool never
      makes. Reframe it so it keeps its force.
    - Compare it with round 1's "hand across" and "consenting arbitration" designs. Say
      which you'd build, or a merge.
    - Say what the player physically does to honour one plea, and how
      WS_DIVIDE_EASTMARRIED / WESTMARRIED get set.
(c) What does a two-path design cost? Each path needs its own quality bar (GDD
    §Iteration clause). Which encounters gain the most and which are diluted? Are there
    any where offering a fight betrays the card (the Hermit, the Star, the Hanged Man,
    Death)?

### R4. The quest-by-quest pass
The director wants to "go over each quest and side quest one by one, figure out what
changes each can make and then see if that actually works."
(a) Do the 22 main quests now (MQ00–MQ21), one row each:
    - what it changes (world-state flags plus visible world, NPC and system effects)
    - what it requires or assumes
    - order or latent-state hazards
    - interactions still hand-waved
    - your recommended encounter paths from R3
    - what breaks under 3D or a globe
    - a one-line verdict: "works as is", "works with edits", or "needs redesign"
(b) For the ~55 side quests, propose the audit template and method the lead should run
    next, one quest at a time. Flag any side quest you notice is broken, with file:line.
    You do not have to audit them all.

### R5. Revisit round 1
The director is "not 100% onboard with all changes as written". For each round-1
consensus item and each split, say:
- whether it still holds after R1–R3
- what the smallest version is
- what it costs to reverse later
Re-examine closely Q2 (cosmology: a globe changes "the world's edge"), Q4 (sky), Q5
(engine: a globe changes the calculation), Q7 (Lovers), Q10 (physical acts) and Q13
(stasis).

### R6. Check the lead's mechanical diff
Read `git diff -- docs/`. Object to any edit that is actually a canon decision, or that is
wrong. The lead's list:
- Counts → twenty: True Shuffle, Act III 15–20, 20 Trumps, 20 Callings, a 20-phase
  gauntlet; the recital matrix is 60 cells with 57 reachable.
- The Reading is 21 positions with The World face-down last.
- MQ17's Star/Sun barks swapped back to match world.md.
- MQ21's unreachable "Death last" recital example replaced with Judgement.
- The world.md "Death last" motif becomes 19th; "Act I (first 7)" becomes "within the
  first six".
- The Refusal's "NPCs age" made conditional on Death.
- GDD "days" → "sunsets"; "every boss yields their Trump" → "every boss but the last".
- The Wish Future becomes once per rest; the revive-class list now names all five.
- Encounter gates: two (XXI is always open).
- Branch flags get their own world.md rows.
- "Since before anyone alive was born" → "for three hundred years" (MQ02, MQ16 ×2).
- Nan's husband → "three hundred years and more gone" (MQ04).
- MQ05's line assuming the confession gated on CONFESSED, with a NOT CONFESSED alternate.
- MQ13 "every other region" → "nearly every".
- combat.md gets a Fortune in combat heading.
- art-audio defers remapping to combat.md as a launch requirement; the Fool is "they".
- Glossary gains Bataleur, the Betrothed, the Anti-Fool, the Dancer, the World-Tree, and
  the 20 Trump names.
- characters.md registers Wren, Ferridge, Bram and Wyn, with Wren's name collision
  flagged.

## Reply format

SEAT: <your model>
R1 … R6, each with: RECOMMENDATION, WHY (file:line evidence; card meaning where relevant),
OPTIONS (where the call is the director's, with your lean marked), DISAGREE (with round 1,
the lead, or the director's proposal, or "none").
- R3(a) and R4(a) are tables.
- R6 is a list of objections, or "no objections".
End with TOP 8 DIRECTOR DECISIONS (ranked, one line each) and OPEN RISKS (what could sink
the project's coherence, in one line each).
