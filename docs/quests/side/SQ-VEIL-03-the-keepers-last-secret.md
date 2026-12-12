---
id: SQ-VEIL-03
title: The Keeper's Last Secret
type: side
status: outline
arcana: none
region: The Veil
requires: [WS_PRIESTESS_UNBOUND]
fires: []
---

# SQ-VEIL-03 — The Keeper's Last Secret

## Introduction

For three hundred years Sister Marrow has guarded one particular drawer, and only that
drawer — never saying what is inside it, the withholding the entire shape of her days.
Then the Fool unbinds the High Priestess, the Veil's mist lifts, and every hidden door in
the cloister becomes visible to anyone who walks past — including Marrow's drawer, which
now stands in plain sight, its only lock ever the hiding. (It was hidden, never sealed;
the sealed shelves stay sealed.) Anyone may open it now. And the secret, once it is
opened, is small: old love letters between two archivists who died before the Stall, a modest
tenderness kept behind lock and vow. Marrow is not angry that it is out. She is grieving
a purpose. The quest finds her on the far side of the only job she ever had, learning what
a keeper is once there is nothing left to keep. This quest is available only after MQ02 ("Between
the Pillars").

## Beats

1. **The hook.** With the mist gone (`WS_PRIESTESS_UNBOUND`), the cloister's hidden doors
   and drawers stand in plain sight the length of the stacks (the sealed shelves stay
   sealed). The Fool finds Sister Marrow (canon, `characters.md` §Regional named NPCs) standing before
   one such drawer — hers — in plain sight of every passing eye for the first time in
   three centuries, hidden by nothing and shut by nothing but habit. She has not opened
   it. She is just looking at it.
2. **The secret.** Opened at last (by Marrow, with the Fool beside her, or by the Fool at
   her nod), the drawer holds a bundle of love letters: two archivists, dead
   before the Stall, who wrote to each other in the margins of the work and never once
   said it aloud. That is all. No prophecy, no danger, no forbidden knowledge — a private,
   ordinary sweetness that Marrow was set to guard so long ago that everyone who knew why
   it mattered has forgotten.
3. **The complication.** Marrow's whole self is the keeping. Ask her about the letters and
   she can tell you nothing of the lovers — she never read them; reading was never the job.
   *Guarding* was. Now the mist that made her necessary is gone, the drawer hides nothing
   from anyone, and the office that ate three centuries of her (theme 2) has quietly dissolved out
   from under her (theme 3). She is bereft in a way she has no words for.
4. **The ache and the laugh.** The Fool can read the letters aloud to her — so the keeper
   finally learns what she kept — or leave them private one last time, or help her decide
   what becomes of them now anyone may. The dry laugh: told the letters are just two shy
   people in love, Marrow is almost offended at how *small* the thing she guarded turns out
   to be, and then, helplessly, moved by exactly that. The quest does not hand her a new
   purpose; it only sits with her losing the old one.
5. **Closing beat.** However it lands, the outcome is NPC-level: Marrow's greetings soften
   from a keeper's clipped hush toward something more uncertain and more human, and the
   letters find a resting place of the Fool's choosing — read into the open, or closed and
   left be. A keeper on the far side of keeping, learning, slowly, to be an ordinary nun in
   a cloister that finally dreams.

## World-state changes

| Trigger | Flag(s) | Player-visible result |
|---|---|---|
| Quest resolved (any route) | none — NPC-level only | Marrow's future barks shift from a keeper's hush toward open, searching warmth; the letters are read aloud, left private, or rehomed per the Fool's choice. No `WS_*` flag is set; no other quest reads this outcome. |

## Consistency references

- `design/world.md` §The Veil — the cloister of sealed shelves, hidden drawers and
  archivists in hush, Marrow's whole domain.
- `design/world.md` §World-state matrix (`WS_PRIESTESS_UNBOUND`) — the mist lifting and
  hidden doors becoming visible to all, the exact event that reveals Marrow's drawer; this
  quest hard-requires that flag. The sealed shelves stay sealed (`design/arcana.md` §II,
  Unbinding): only what was hidden is revealed, and revealed is not opened. Marrow's
  drawer was hidden, not sealed, so once it is seen anyone may open it; nothing opens of
  itself.
- `design/world.md` §What the Stall holds (Side by side) — the lovers died before the
  Stall; nobody has died since.
- `design/characters.md` §Regional named NPCs — Sister Marrow (canon), the archivist
  nun this quest promotes.
- `design/characters.md` §II. The High Priestess — the Veil's culture of withholding
  calcified into an office; Marrow is that culture worn down to one person and one drawer.
- `design/narrative.md` §Themes (2, offices eat people; and 3, every unbinding hurts
  someone ordinary — show them, don't resolve them) — Marrow embodies both and the quest
  honors 3 by refusing to hand her a tidy new purpose.
- `design/narrative.md` §Dialogue style guide — the melancholy rule (one dry laugh in the
  grieving scene, beat 4) and Fool lines ≤ 12 words with an earnest option.
- `design/callings.md` §The Callings (Under-librarian) — the keeping-and-shelving culture
  the quest's grief is drawn from, without duplicating the loop.

## Open questions

- Same Veil order-composition tension noted in SQ-VEIL-01/02: confirm the cloister's
  staffing once so all three Veil NPCs are consistent before script status.
- Should the two dead archivists be named and cross-referenced (e.g., as authors of a text
  found elsewhere in the Veil or in the Scattered Deck hunt), or stay anonymous to keep the
  secret's smallness intact? Recommend anonymous.
- Whether Marrow gains a post-quest Calling-flavored role (helping shelve the new books
  that now arrive at the Veil) as her "living-world successor" purpose, or is left
  deliberately unresolved per theme 3.
