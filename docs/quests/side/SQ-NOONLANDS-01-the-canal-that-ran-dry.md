---
id: SQ-NOONLANDS-01
title: The Canal That Ran Dry
type: side
status: outline
arcana: none
region: The Noonlands
requires: []
fires: []
---

# SQ-NOONLANDS-01 — The Canal That Ran Dry

## Introduction

The Noonlands blame the storm that rings their golden heart on the Sun himself —
three centuries of noon heating the land until the sky over it rains and never stops
(world.md §Regions). For the ring at large it is the true story; for one farm at the
ring's outer edge, the last place anyone lives on the road in, it is wrong. This is a walking-and-looking quest with no fight in it: the
Fool (and Pip's nose) notice the one dry thing in the wettest country in the world, the
lower stretch of the region's one drainage canal, and follow it up against the grain of
the region's proudest complaint, to find the real culprit is a stone that fell before
the Stall and was never cleared, because nobody goes looking for a stone when everyone
knows it is the sky. Clearing it doesn't cure the Noonlands. It saves one farm, now, honestly —
which is the whole point.

## Beats

1. **The hook.** Farmer Thatch Corley (characters.md §Regional named NPCs) farms the
   ring's outer edge, west of the grain road, where the heat is heavy but a body can
   live and heat-hardy crops scrape by (world.md §Regions). He is sure the storm is
   finally drowning his land for good: his field is a standing lake, his barn floor is
   under water, and the seed-loft is the last dry room he has. He's half-resigned,
   half-furious, and entirely certain there's nothing a mortal can do about a nailed-up
   sky. Like everyone at the edge, he warns the Fool off the ring itself.
2. **Reading the land as land.** The Fool walks the drain. Per world.md's hydrology rule,
   the water that falls on Thatch's fields should run downhill along the drainage canal
   to the sunward river — but below his fields the canal runs dry, in the wettest
   country in the world, with silt and old stones where a current should be. The water
   is going nowhere because it cannot get past something.
3. **The find.** At the dry break sits a collapsed culvert, silted solid for three
   hundred years: flooded above, dry below. Pip digs it out. The flood on Thatch's farm
   was never only the sky; it was a blocked pipe nobody fixed, because under a storm that
   never changes, a slow problem never gets worse enough to force the shovel.
4. **The work.** A short, physical clearing task in hot rain — shift the fallen stone,
   break the silt plug, re-set the channel. The backed-up water pours through and the
   lower canal runs, visibly, for the first time in living memory; the lake on Thatch's
   field drains away over the next hour of the clock.
5. **The ache and the laugh.** Thatch is flooded with relief and a little mortified — 300
   years cursing the heavens over a clogged culvert. The honest beat: the Noonlands'
   storm *is* real and this fixes none of it; his drained field will grow only the thin,
   heat-burnt crop the edge has always grown, and one farm is saved, not a region. The
   laugh: Thatch, dry as any Coins man, allows that it's a comfort to finally have a
   trouble a body can *mend with a shovel*, for once.
6. **`[If the Noonlands' storm has eased]`** (a climate event after `WS_SUN_UNBOUND`,
   about eleven days on by the globe prototype; world.md §Regions, §The world
   underneath). The land is cooling and the rain comes and goes with the day, as the
   belt round the world's middle brings it. The culvert is still physically blocked and still worth clearing — reframed now as getting the field ready
   to grow in the years ahead rather than rescue from ruin, since in a rain belt a field
   lives by its drain. Thatch's relief is calmer, less desperate. `[If WS_SUN_UNBOUND but
   the storm still stands]`: the first evenings have come and the storm is worse than
   ever; Thatch has heard the rain is meant to ease, and he would sooner not wait to
   find out.
7. **Closing beat.** Before the storm eases, Thatch's field is mud that has stopped
   being a lake, his thin crop goes back in, and his barks shift from doom to a
   grudging, grateful practicality. Once it has eased and the land has cooled, his field
   greens properly. A modest reward: coins and a
   lift of Coins Renown for doing right by the plains-folk with honest work.

## World-state changes

| Trigger | Flag(s) | Player-visible result |
|---|---|---|
| Quest resolved | none — NPC-level only | Thatch's western field drains and grows its thin edge crop again, and greens properly once the land has cooled after the Sun; his barks soften from fatalism to practicality; no `WS_*` flag is set, and no other quest reads this outcome. |

## Consistency references

- `design/world.md` §Regions, the Noonlands — the held golden heart in a ring of storm,
  the drowned fields, the blamed-upon nailed noon, the empty ring and the farms at its
  outer edge; §Climate bands — the storm breaks up after the Sun and its rain
  settles into a belt; §Living land — ordinary harvests, the edge's thin crop among
  them, have come in all through the Stall (only the festival harvest at the heart is
  held).
- `design/world.md` §Hydrology rule — waterways begin high, flow down, end somewhere
  real (here the sunward river the storm runs off into); the canal puzzle is built on
  and rewards exactly this rule: a dry channel below a flood means a block between them.
- `design/world.md` §World-state matrix (`WS_SUN_UNBOUND`) — the Sun's release only begins
  the cooling; the storm easing, about eleven days after, is a climate event that changes how
  the Noonlands' storm side quests read, never whether they can be finished. This one
  has `requires: []` and is resolvable before the Sun.
- `quests/README.md` §Frontmatter schema — beat 6 is written against the modelled state
  ("the storm has eased"), never a flag.
- `design/characters.md` §Regional named NPCs — Thatch Corley (being promoted in the
  parallel change); §Pip — Pip's nose as the diegetic search tool.
- `design/narrative.md` §Dialogue style guide — the melancholy rule (one honest beat in
  the comic relief); Fool lines kept ≤ 12 words.
- `design/progression.md` §Renown — Coins Renown for honest work on the plains; §Currency
  — modest coin reward.

## Open questions

- *Resolved (2026-11-23):* nothing waits on a climate event and none resolves a quest
  (world.md §Time as reward). The storm's easing only changes how this quest reads
  (beat 6); the culvert is cleared by hand whether or not it has come.
- *Rewritten 2026-11-26 (draft, for the director)* for the physical Noonlands: the canal
  was an irrigation canal that ran dry above a drought; it is now a drainage canal that
  runs dry *below* a flood. The title is kept because it is still literally true, and
  the dry canal in a drowning country is now the clue. If the director prefers a title
  that names the flood, candidates: "The Field That Would Not Drain", "The Culvert
  Nobody Cleared". The filename stays either way.
- *Resolved (2026-11-26, director):* nobody lives between the ring's outer edge and the
  eye (world.md §Regions), so Thatch's farm is at the outer edge, not at the heart's.
- **TBD:** what the edge's heat-hardy crop is (world.md §Regions leaves the Noonlands'
  crops TBD).
- Exact reward tuning (coin amount, Renown tier movement) — a content-pass decision.
