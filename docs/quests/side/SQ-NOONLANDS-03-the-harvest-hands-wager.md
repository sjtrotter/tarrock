---
id: SQ-NOONLANDS-03
title: The Harvest Hand's Wager
type: side
status: outline
arcana: none
region: The Noonlands
requires: []
fires: []
---

# SQ-NOONLANDS-03 — The Harvest Hand's Wager

## Introduction

Two harvest hands have a sheaf-toss rivalry, and it has been tied — exactly, dead level —
every single day for three hundred years. Neither will admit noticing that this is
impossible; the impossibility is the joke, and the joke is the Stall wearing a friendly
face. This is the Noonlands' lightest quest, a bit of festival play with the Harvest hand
Calling loop, and its whole payoff is that the Fool's arrival is the first new thing to
happen here in three centuries: one honestly-thrown sheaf finally breaks a tie that was
never allowed to break.

## Beats

1. **The hook.** Poll and Fenner Straw (characters.md §Regional named NPCs) are mid-
   contest at the festival grounds, cheerfully at each other's throats, each swearing that
   *today* is the day one of them finally pulls ahead. Their tally, they'll tell anyone,
   has been level "as long as we've kept count" — said without a flicker of noticing what
   that means.
2. **The stasis tell.** Watch a few rounds and the pattern is plain: every measure comes
   out equal, because nothing in the Sun's held festival is permitted to resolve. Their
   eternal tie is the frozen world in miniature, carried lightly, as a running gag two
   friends have built a friendship on.
3. **The Fool joins in.** A short sheaf-toss game (the Harvest hand Calling loop, or a
   bespoke variant) — the Fool competes, or coaches one of them, learning the toss.
4. **The break.** One honestly-thrown sheaf — the Fool's own, or one the Fool helps a
   competitor finally land clean — tips the tally at last. The first uneven score in
   three hundred years lands with an almost audible *click*.
5. **The delighted outrage.** Both are scandalized and thrilled in equal measure,
   immediately demanding a rematch, loudly blaming each other and the Fool and the wind.
   The honest beat under the comedy: for one second both go quiet — they *felt* something
   actually move — before papering it over with even louder bickering.
6. **`[If WS_SUN_UNBOUND]`.** With real days returned (and, once Death is unbound, real
   seasons), the eternal tie was already coming undone on its own; the quest reframes as
   a single friendly match rather than the breaking of a curse, and the two are already
   keeping a score that moves. The gag retires gracefully into ordinary rivalry.
   The held harvest is being brought in at last (world.md §Regions), so the match is
   played on a stubble field between loads and the tossed sheaves go straight onto the
   cart. `[If rain is falling here]`: the rain reaches the heart now, and they play in
   the wet, racing it; Poll and Fenner blame the rain for every bad throw, which is new,
   and they are delighted to have it.
7. **Closing beat.** Poll and Fenner keep a *running* score now — one that changes, day to
   day — and become a recurring pair of bickering festival barks. Reward: coins and a
   small Coins Renown lift for the win.

## World-state changes

| Trigger | Flag(s) | Player-visible result |
|---|---|---|
| Quest resolved | none — NPC-level only | Poll and Fenner keep a live, moving score and gain recurring rivalry barks; no `WS_*` flag is set. |

## Consistency references

- `design/world.md` §Regions, the Noonlands — the endless harvest festival as the
  region's joyful surface, held clear and dry in the middle of the storm by its office (the eye); once
  the Sun turns, the rain reaches the heart and the held harvest is brought in;
  §Living land (the festival harvest is one of only two held harvests, the Sun's);
  §What the Stall holds, Loops (the tie is a loop inside the festival's tableau; the
  Fool's help does not finish the held act);
  §World-state matrix
  (`WS_SUN_UNBOUND` — real days returning retires the eternal-tie premise).
- `design/characters.md` §Regional named NPCs — Poll and Fenner Straw (being promoted in
  the parallel change).
- `design/callings.md` — the Harvest hand Calling (sheaf-toss loop) this quest borrows
  its play from without duplicating the Calling's endless loop.
- `design/narrative.md` §Dialogue style guide — the melancholy rule (one honest beat
  inside the comic scene: the shared second of stunned silence).
- `design/progression.md` §Renown, §Currency — Coins Renown and a modest coin reward.

## Open questions

- Does the sheaf-toss reuse the Harvest hand Calling's core interaction, or does it want a
  slightly gamier one-off variant with a visible tally? (Recommend reusing the Calling
  loop to keep scope down.)
- Reward tuning — a content-pass decision.
- **TBD:** before the Sun, does the Fool's broken tie stand, or does the loop level the
  score again on the next round while the office still holds the festival, so that only
  after `WS_SUN_UNBOUND` does a running score persist? (`world.md` §What the Stall holds,
  Loops: help does not finish the held act; a review seat asked for the reset.) The
  beats above assume the break stands; a call for the script pass.
- *Physics check (2026-11-26, draft):* the sheaves are the held harvest's, cut on the
  festival ground inside the tableau, so before the Sun they need no growing weather;
  nothing grows in the empty ring, and at its outer edge only heat-hardy crops scrape by
  (world.md §Regions). After the Sun
  the match is harvest work in the rain, which is when a real harvest is a race. What
  the ring grows once it cools, and so what the Harvest hand carries in later years, is
  **TBD** with world.md (a hot rain belt suits paddy rice better than dry-country grain).
  The `[If rain is falling here]` variant rests on the eye (ruled 2026-11-26): before the
  Sun no rain reaches the heart.
