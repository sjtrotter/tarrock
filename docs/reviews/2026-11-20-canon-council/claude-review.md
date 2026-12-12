# Claude (lead) consistency review — Tarrock canon, branch docs/callings-ripple @ da5e4ed

Mechanical checks that came back clean:
- Every `WS_*` used anywhere in docs/ exists in world.md §World-state matrix (only hit: the
  `WS_FLAG` placeholder in TEMPLATE.md).
- Every quest's requires/fires names a real flag. MQ20 is the only main quest with a hard
  requires (Death). MQ18's any-of-three true-light gate is in a comment, not in data.

## C1. The 20-vs-21 count (should; touches the endings)
Only 20 Arcana (I–XX) can be unbound before the finale. XXI is turned in MQ21 and gives no Trump.
The docs use both counts, often for the same fact:
- narrative.md:137 "True Shuffle (all 21 unbound, then MQ21)"; :69 "only if the player has
  unbound all 21 Arcana"; Act III "15–21 unbound" (world.md ACT_III too).
- arcana.md XXI: "Walk in at hour two and face a 21-phase gauntlet"; "Unbind all 21 first".
  MQ21:21 says "zero Trumps or all twenty", then :244 "a 20- or 21-phase gauntlet" and
  :989 "up-to-21 compressed borrowed phases". The most there can be is 20.
- progression.md:23 "21 Trumps × 3 slots × 2 orientations"; GDD:159 "21 collectibles".
  There are 20 Trumps.
- narrative.md §Fool's Reading: "a 21-card spread"; the recital reads "the last card before
  The World" and "the eleventh card (the middle)". MQ21:978 "63 lines = 21 cards × 3".
  If the Reading has 20 cards when it is read (it is read before the World is turned),
  the middle is the 10th/11th, and the recital matrix is 20 × 3.
- callings.md "twenty-one roles" / "the table's 21 loops"; the table has 20.
- world.md motif "Death unbound last of the 20" uses 20. That one is right.
Question: is the Fool's Reading 20 cards plus the World as the 21st (turned last, in front of
the player), or 20? Then fix every count to match.

## C2. Cosmology timeline (question for the director)
- narrative.md §Premise: the Reading is dealt "age by age, each Major Arcana taking its turn
  in position", and it stalled one card from the end 300 years ago.
- narrative.md §Twist / arcana.md XXI: the Dancer "has held the world together since the
  last Shuffle"; world.md Axis and MQ21: dancing "for three hundred years".
If the Dancer took the office at the last Shuffle, they have danced through 20 ages plus
300 years, not 300 years.
- The True Shuffle's final scene puts the new Fool at a cliff at the dawn of the new deal.
  The premise has the Fool dealt at the end of a reading, to turn the last card. Both can't
  be true unless the Fool walks through the whole deal.
- "Whoever completes the journey becomes The World." What did the previous Fool unbind, if
  the Arcana calcified only because of the Stall? Is every deal's ending a journey of
  unbinding, or is this Fool's journey the first of its kind?
Question: one paragraph of timeline. When is a Fool dealt? How long has the Dancer danced?
What is a normal (unstalled) ending like?

## C3. The revive-class Future rule is incomplete (should)
progression.md:64 names three revive-class Futures (Reveille, Passage, Bloom), once per rest.
arcana.md has two more that stand the Fool back up at zero petals:
- V Rite Future: "When your last petal is spent… 3s invulnerability + 1 petal (once per rest)".
- XVII Wish Future: "Once per fight, at zero petals: the White Rose fully reblossoms" —
  once per FIGHT, which breaks the once-per-rest rule outright.
Fix: list all five in progression.md, and make Wish once per rest (or say it is exempt).

## C4. Seasons vs. the stalled sun (should)
world.md: `WS_DEATH_UNBOUND` → "Seasons begin cycling". The sun does not move until
`WS_SUN_UNBOUND`, and callings.md has the Noonlands harvest turn "seasonal" post-MQ19.
Seasons run on Death, the sun is stalled, and the harvest's seasons hang on the Sun.
Question: which unbinding owns the seasons?

## C5. The premise says days can't end; the system says the clock runs (premise tension)
GDD:118 "nothing — days, verdicts, harvests, deaths — has been able to end for three
centuries". world.md §Time: the clock has run since the first step, with a 24-minute day,
"Rest sleeps to the next morning", and wages per day. The docs hold the clock and the sun
apart on purpose, but the GDD pitch line still says days can't end. Either the pitch says
"the sun can't set", or the bound world's clock needs a fiction (whose day is it?
"morning" under a nailed noon?).

## C6. The Fool is "fully player-customizable", but the 3D work sculpts one specific Fool (should)
characters.md:18 has the Fool body, face and hair all customizable. The 3D modeling work
(character-modeling-pipeline.md; the T-pose sheets in docs/design/3d-models-inwork/) builds
one authored Fool. The Moon's Anti-Fool "wears the player's own sprite set". This needs a
call, especially with 3D back on the table: an authored Fool, a customizable one, or an
authored base with cosmetic outfits only.

## C7. Gate counts and the true-light check (nit / hand-wave)
- arcana.md Index: "Gates (only three exist)". world.md lists four (adds the Confluence
  delta caves). The caves are a sub-area gate, so the arcana line should say "three
  encounter gates".
- The Mirrormarsh's true-light gate: does it check owning the Trump (MQ18's comment models
  it as WS flags), having it slotted in Present, or casting it? Lantern's Present is
  "Raise the lantern … counts as true light" and costs Fortune. Wish's Present is "a
  guiding light"; is that a true light? World.md says "Star's Wish"; arcana's synergy
  note says "Lantern / Wish / Daybreak".

## C8. Duplicate gimmick: Devil and Moon both turn your Trumps reversed against you (should)
XV: mid-fight Nick "borrows your equipped Trumps and casts them reversed against you".
XVIII: the Anti-Fool "carrying your exact current Pocket Spread, casting your own cards
reversed". This goes against design rule 2 (one idea per fight, each unique). Pick one owner.

## C9. 2D residue in canon (map for the 3D reversal)
- GDD Genre / Project Description / Project Scope (2D v1 decision, "3D… never a
  replacement"), playtime 12–20 h ("20–30 h was the 3D-scale estimate"), but
  progression.md's growth curve still runs to "Hour 25".
- world.md §Side-view sequences (the whole section); GLOSSARY "Side-view sequence",
  "Stagger launcher".
- combat.md: Philosophy ("2D top-down grammar"), "No aerial moveset", no jump verb,
  §Traversal in the top-down grammar (no climbing verb: "the old climb-lite TBD"),
  §Overturn in 2D, and the Open question on the gravity bubble. That question only exists
  because of 2D.
- arcana.md rule 6, rule 7 ("medium may change"), XII Overturn's slot texts, the
  "player's own sprite set".
- technical.md §Engine status and the Godot body. The Unity body is marked "historical".
- GDD Assets: "the Anti-Fool deliberately wears the player's own sprite set";
  `godot/art/ART-REQUESTS.md`.
- MQ07 already scripts "climb the gate-arm and time a leap" and "banner rigging can be
  climbed". That reads naturally in 3D and conflicts with 2D's no-jump/no-climb rules
  outside a side-view sequence.
- The Emperor's colossus climb (SotC-style) and the Spire ascent are 3D-native designs
  that the 2D pass wrapped as side-view sequences.
Going back to 3D brings back several old TBDs: climb-lite, an aerial moveset or the
launcher's original meaning, Overturn's bubble as real 3D gravity, and the camera. The
2D period settled things worth keeping: the Callings, the 24-minute day, unfoldings, and
petals as health.

## C10. Hand-waved interactions (the director's ask)
1. **The Lovers (MQ06).** The finishing blow is a two-row dialogue menu ("east" / "west")
   with a confirm prompt, reached when "the span comes to a standstill". Missing: what
   triggers the standstill (N separations? a timer?). More important is a card-meaning
   question. Upright Lovers is the lovers' own choice and alignment of values. Here the
   Fool chooses *for* them, so the unbinding is the Fool's choice and not theirs. The
   options are only east and west; there is no third answer (the half-span, the gap,
   "you choose"). Question: is the answer a spoken menu, a physical act on the bridge (the
   Fool's body as the plank, giving one of them the push or the hand), or the Fool
   *making them* choose?
2. **Strength (MQ08).** The gentleness-prompt input scheme is TBD in the quest itself
   (:348, :588).
3. **High Priestess (MQ02).** "Refuse every tell prompt", but the honesty state is
   deliberately hidden from the UI. Fine as written, but no doc says what "answer falsely
   at any step" means for the two physical tasks (bring what the Veil lost; stand where
   the moon can't see). How do you lie with an action?
4. **The Devil (MQ15).** Phase-zero negotiation: the UI for reading and signing clauses,
   and how "a petal" or "Pip waits outside" applies mechanically.
5. **The Chariot (MQ07).** "Take the reins and pull." MQ07:645 itself asks whether it
   gets its own input rig or reuses a QTE/grapple system.
6. **Justice (MQ11).** "Cheap tactics weigh double": backstabs, mid-duel healing, burdens
   dodged onto her. Which actions count is not defined, and petals don't heal on a button.
7. **The Hanged Man (MQ12).** "Comfortable?" Answered how: a menu, or by staying hung?
   Both answers yield the Trump. Does the answer get recorded like HERMIT_ANSWER?
8. **The Star (MQ17).** "Tend the wish-lights, hear three pilgrims, sit with Pip". What
   are the verbs, and how does a night's vigil pass on the 24-minute clock in a
   night-locked region?
9. **MQ21, the final choice.** A two-row menu ("Turn the card" / "Not yet"), with the note
   that it is "the hand reaching for the card, or turning away". Is it a menu, or a
   physical act (walk to the card and interact, or walk out of the wreath)?
10. **Pocket Spread in play.** Swapping happens "anywhere, out of combat". What defines
    out of combat? Is there one cast button for the single Present slot?
11. **True light at the Mirrormarsh** (C7).
12. **Callings work verb.** callings.md's own open question.
13. **Unfolding knots.** How each is learned is TBD.
14. **The Shepherd Calling.** callings.md says Pip's herding command is "TBD there", but
    combat.md §Pip lists Fetch/Harry/Seek with no TBD, and MQ06 already uses Harry as
    "Pip's herding".
15. **Customization (C6)** has no UI or flow anywhere: when, where, and can it be redone?

## C11. Nits
- combat.md:218–234: the Fortune-in-combat paragraphs sit under the §Defeat heading
  (orphaned "§Fortune in combat" link target in progression.md:93).
- combat.md:350 "once that doc exists": art-audio.md exists.
- Name collisions in characters.md: Corvin Rook / Corvin Rathe; Tarn Loach / the Loach
  family; Sculley Marsh / Bettony Marsh; Ferryman Pell / Sculley Marsh role overlap (MQ06
  flags it).
- world.md motif "Death unbound in Act I (first 7)": Act I is 0–6 unbound, so the 7th
  unbinding is the Act II threshold.
- GDD Revision line says 0.1.0 (2026-07-12) and has not been bumped through the
  2D/Callings amendments.
