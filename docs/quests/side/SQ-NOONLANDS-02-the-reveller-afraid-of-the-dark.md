---
id: SQ-NOONLANDS-02
title: The Reveller Afraid of the Dark
type: side
status: outline
arcana: none
region: The Noonlands
requires: [WS_SUN_UNBOUND]
fires: []
---

# SQ-NOONLANDS-02 — The Reveller Afraid of the Dark

## Introduction

The first sunset in three hundred years has come and gone (MQ19), and the Noonlands'
brightest, most joyful resident is quietly its most frightened. Sunny Loft has forgotten
night, and has not slept or been tired since the Stall — she has built a whole radiant
self out of an endless noon that asked nothing of her but delight. Now the light is
going, and it is asking. This quest has no puzzle and no fight; it is a sitting-with. The
player's job is company, and the quiet discovery that company is enough.

## Beats

1. **The hook.** Post-sunset, the eternal harvest festival gutters into its first real
   evening. Sunny Loft (characters.md §Regional named NPCs), harvest-hand and festival
   dancer, is still dancing — too brightly, too fast, insisting to anyone near that she's
   perfectly fine as the gold drains out of the sky.
   `[If the Fool missed the first evening — the sunset runs in clock time (MQ19), so a Fool
   who left the Noonlands before sundown, or comes back days later, misses it — the quest
   opens on a later evening instead, at the festival's dusk (the sky query, world.md
   §Time): Sunny has danced through every dusk since the first, and this is the one she
   cannot outdance. Beats 2–7 play the same, with beat 4's dark this night's rather than
   the first.]`
2. **The tell.** She isn't afraid of the dark, exactly. She's afraid of the *rest* it so
   plainly wants from her. She has not been tired since the Stall, because there has been
   no evening to be tired in — and the tiredness arriving now, all three centuries of it at once,
   terrifies her more than any monster could. (Theme 2: the endless-noon reveller is a
   role that ate the person inside it. Theme 3: the Sun's mercy still costs someone
   ordinary something real.)
3. **Being present (player choice).** Keep her dancing a while longer to put off the
   dark; sit with her at the festival's edge; or walk her out to the fields to watch the
   horizon do the thing she cannot remember it doing. There is no wrong choice — each is just a
   different shape of *staying*.
4. **The first night.** Full dark falls: the Noonlands' first true night (or, in the
   later-evening version, the first she has stayed still for).
   `[If WS_STAR_UNBOUND]`: the Mere's returned stars are already waiting overhead, and
   Sunny has a whole sky to be astonished by. `[If NOT WS_STAR_UNBOUND]`: the dark is
   plain and starless, ordinary and enormous — different, equally overwhelming, per the
   order-independence rule (world.md §Interaction rules). On the first evening both
   play in the sunset's one gap before the storm closes it (MQ19; whether it lasts long
   enough for stars is **TBD** there). `[If cloud covers the sky here]` (every evening
   of the first days after the Sun is stormy, with no gap; later, the rain belt's
   ordinary weather; world.md §Regions): no stars either way, only warm rain on the
   festival awnings in the dark, and the dark is no smaller for it.
5. **The laugh inside the sad.** Sunny yawns for the first time in three hundred years and is
   *outraged* — genuine, funny indignation that her own body would betray her like this.
   The honest beat underneath: she cries a little, not from fear, but from the relief of
   finally having a word for how long she has been tired.
6. **Enough.** She sleeps, or nearly. It turns out sitting with her through one sunset
   was the entire task. Afterward her barks gain an evening register — she becomes a
   dusk-and-lamplight presence as much as a noon one, and is, quietly, glad of it.
7. **`[If CONFESSED]`.** The Fool knows by now exactly what all this learning-to-rest is
   rehearsal for. Teaching someone to let an evening arrive lands under the shadow of the
   larger ending the Fool is walking toward — played tenderly, felt in the Fool's
   restraint, and never once spoken aloud to Sunny.

## World-state changes

| Trigger | Flag(s) | Player-visible result |
|---|---|---|
| Quest resolved | none — NPC-level only | Sunny gains evening/night-register barks and becomes a dusk presence at the festival grounds; no `WS_*` flag is set. |

## Consistency references

- `design/world.md` §Regions, the Noonlands (the storm breaking up after the Sun; its clouded
  nights), §World-state matrix (`WS_SUN_UNBOUND` — the first
  sunset and the day/night cycle this quest depends on; `WS_STAR_UNBOUND` order-
  independence), §Interaction rules; §What the Stall holds, Side by side (Sunny was grown
  before the Stall, so she has forgotten night rather than never known it).
- `quests/main/MQ19-the-first-sunset.md` — the sunset set-piece and the Star/Sun order
  variants this quest mirrors at a personal scale.
- `design/characters.md` §Regional named NPCs — Sunny Loft (being promoted in the
  parallel change).
- `design/callings.md` — the Harvest hand Calling (post-MQ19: the day's work can finish
  and evenings come; seasonal once Death is unbound too, "the first *last* harvest"),
  Sunny's working world.
- `design/narrative.md` §Themes 2 and 3, §Act structure (`CONFESSED`), §Dialogue style
  guide (one laugh owned by the sad scene; Fool lines ≤ 12 words with an earnest option;
  Time words: night spoken of as forgotten is allowed, and since the quest plays only
  after the Sun, her evening barks take `[If DAY HERE: …]` / `[If NIGHT HERE: …]`
  variants from the sky query).

## Open questions

- Should Sunny's post-quest evening barks be folded into the Harvest hand Calling's
  workplace-memory pool (callings.md), so a player who works that Calling gets her as a
  recurring evening co-worker? (Recommend yes if scope allows.)
- Reward: a sitting-with quest resists a coin payout — recommend a small Coins Renown
  bump and a cosmetic (a festival lantern the Fool can carry), not coins.
