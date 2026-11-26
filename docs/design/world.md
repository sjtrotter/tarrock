# World — SSOT

Owns: map layout, region descriptions, gating, traversal, the **world-state matrix**
(every permanent change and what fires it), and global state thresholds. Boss and Trump
detail lives in [`arcana.md`](arcana.md); story meaning lives in
[`narrative.md`](narrative.md).

## The Spread

The world is a small **globe** under one sun (director ruling, 2026-11-20). The **Axis**
stands at the north pole, where the journey ends. The **Cliff** floats at the south pole
above a sea of cloud — outside the spread, where the undealt card waits. Between the
poles the regions lie across the whole globe, each placed where the light suits it
(§Time owns the sky; §Layout owns placement). The map screen still renders the world as
cards laid on a table; unbinding an Arcana turns that region's card face-up. The globe's
scale, traversal and engine are unproven until the globe prototype.

### Layout (adjacency)

**Status: being re-placed on the globe.** Fixed points (director ruling, 2026-11-20): the
Axis at the north pole, with the Hollows around it; the Cliff at the south pole; the
Noonlands directly under the stalled sun; the Mirrormarsh at the exact opposite point,
under the stalled moon; the Mere near the Mirrormarsh (north or south of it: TBD). Every
other region goes wherever its light should be (§Time). A draft placement lives on the
globe test page (`docs/reviews/2026-11-20-canon-council/concepts/index.html`). Until
placement is ruled, the wheel diagram and adjacency below are the **pre-globe layout**:
they still say which regions border which, but not where anything sits under the sun,
and the hydrology rule's compass directions wait on the same ruling.

```
                    N
        [Spire]  [Bastion]  [Assize]
   [Dim]                         [Noonlands]
[Gallowwood]    ┌─────────┐        [Prestige]
[Mirrormarsh]   │ LONGROAD │           [Bower]
   [Undervault] │ ⊙ AXIS  │       [Divide]
        [Mere]  └─────────┘   [Chantry]
     [Stillmarsh]  [Confluence]  [Maw]
                    S              [CLIFF]⇘
   (Wheelhouse and Veil sit ON the Longroad ring,
    NE and SW respectively; Hollows lies between
    the Longroad and the Axis.)
```

The flat wheel's compass of meanings (east morning, west evening, north stone, south
water) is retired: on a globe, a region's hour is where it stands relative to the sun
(§Time). Placement guide, a draft and not a rule: **daylight cards** (the outward,
worldly ones) near the sun, **night cards** (the Priestess, the Star, the Moon) around
the moon, and **threshold cards** (Death, the Hanged Man, the Hermit) on the twilight
ring. The Fool starts at the south pole, on the twilight ring in permanent dawn, where
every way off the Cliff is north.

- **The Longroad** (Chariot) is a grand circular causeway around the Axis — the eternal
  procession marches it. Every region's main road eventually meets it, which makes it
  the game's traffic spine and the natural mid-game unlock (its Waystation network
  activates as fast travel after MQ07).
- **The Axis** rises from the north pole as a column of silver light. It stands in the
  northern sky at a height equal to the viewer's latitude, so it climbs higher the
  closer the Fool comes, and it is below the horizon south of the equator. At its foot
  is a still, silver eye of the world with a lone dancing figure at its center, too far
  to see clearly. Weather never touches it.
- **The Undervault** is underground, entered from the western regions; the only region
  with no sky.

**Adjacency, read from the diagram (the SSOT for which regions touch; the picture above
stays the picture).** Regions touch by *road* unless marked. Clockwise around the rim from
the north: Bastion – Assize – Noonlands – Prestige – Bower – Divide – Chantry – Maw –
Confluence – Stillmarsh – Mere – Mirrormarsh – Gallowwood – Dim – Spire – (Bastion).
Every rim region's main road also meets the **Longroad** (a spoke each). The
**Wheelhouse** and the **Veil** sit *on* the causeway and are reached along it (whether
they also touch their nearest rim neighbours: **TBD**). The **Undervault** is off the
surface rim: three descents, from the Mirrormarsh, the Gallowwood, and the Dim. Inner:
Longroad – Hollows – Axis: the road to the Axis runs through the Hollows' terraces, and
no world-state gates the Hollows or any road into it (the finale is always open; the
Death gate sits on the Herald's encounter, §Hard and soft gates). The **Cliff** touches
nothing: its only exit is the one-way leap to the Prestige crossroads (MQ00), and it is
outside the Waystation network — no fast travel returns there. The Mirrormarsh's true-
light gate is applied on entry to the region from any neighbour (the interior loop-back
is the presentation of that refusal); the Confluence delta caves are a sub-area gate
inside the Confluence, not a region edge.

## Hydrology rule (waterways must be physically possible)

Every waterway in the Spread obeys real gravity-fed logic, because players who look
closely deserve a world that survives the looking: rivers **begin** at credible sources
(the Maw's and Dim's high ground, the Spire's storm-fed heights), **flow downhill** along
the whole visible course, and **end** somewhere real (the southern sea via the
Confluence delta; lakes like the Mere with an inlet and either an outlet or a basin that
plausibly holds). No river may run level around a ring, fork uphill, or appear from
nowhere behind a hill. The Stall may *pause* water (the Confluence's eternal pour, the
Mere's held-breath stillness) — stasis is fiction — but the frozen shape must still be a
shape water could have had. Greybox passes check this rule the way they check
walkability; MQ14's delta drain must read as *correct plumbing finally finishing*.

## Intended difficulty bands (soft, never enforced)

- **Band 1 (entry):** Prestige, Bower, Divide, Chantry, Maw
- **Band 2 (developing):** Noonlands, Bastion, Assize, Longroad, Wheelhouse, Confluence,
  Gallowwood, Dim
- **Band 3 (committed):** Veil, Stillmarsh, Undervault, Spire, Mere, Mirrormarsh
- **Finale:** Hollows, Axis (scaling)

Enemy stats do not scale to the player; bands are tuned fixed. A Band 3 region at hour
two should feel like Hyrule Castle at hour two: survivable by the brilliant.

## Hard and soft gates

Hard gates are few and diegetic:

| Gate | Requirement | Rationale |
|---|---|---|
| The Mirrormarsh (interior) | Any true light: Hermit's Lantern, Star's Wish, or the Sun unbound | The fog lies; without true light the region loops the player back out (the loop *is* the locked-door message). The refusal applies to entry by any route — road, water, climbing, or air. |
| The Herald's encounter (MQ20) | Death unbound (MQ13) | Judgement cannot call souls that cannot leave. The Hollows themselves are open land from every side, from the start; only the quest waits. |
| The Axis inner sanctum | None — always open | BotW rule: the finale is a right, not a reward. It scales instead (see `arcana.md` §XXI). |
| The Confluence delta caves | Temperance unbound | Physically underwater until the rivers drain. |

Everything else is soft-gated by difficulty band, geography (steep, exposed, punishing
routes; per form, `combat.md` §Traversal: in the 2D form they read on the ground plane
and there is no climbing verb; in the 3D form the material rule decides what can be
climbed, and sheer living rock refuses), and traversal Trumps (Chariot mount for
distance, Hanged Man feather-fall for descents and marked gaps, Overturn gravity-flip
inside its marked spaces).

## Side-view sequences (2D form)

In the 2D form — oblique top-down (`GDD.md` §Theme / Setting / Genre) — the viewpoint
turns to profile only in these canon-designated set-pieces, each for the drama's own
reason. This list is the SSOT for *where* the form changes; adding one is a canon change
made here first.

1. **The Cliff** — the leap (MQ00): the game's opening image.
2. **The Prestige** — the Magician's proscenium, including the mid-fight flip to the
   under-stage (MQ01).
3. **The Bastion** — the Emperor colossus climb (MQ04).
4. **The Longroad** — the Chariot's carriage roofs (MQ07).
5. **The Gallowwood** — the inverted ordeal (MQ12), where Overturn is literal.
6. **The Spire** — the ascent and the ride down (MQ16).
- *Framing moment, not a sequence:* the Fool's silhouette against the first sunset
  (MQ19).
- *Optional:* the Undervault's descent framed as a cross-section reveal on entry.

Combat rules do not change inside a sequence (`combat.md` §Philosophy); Overturn is at
full literal strength inside them (`combat.md` §Overturn in 2D).

In the 3D form (`GDD.md` §Theme / Setting / Genre) there is no viewpoint change to make;
the same list plays as authored-camera set-pieces.

## Regions

One paragraph each — enough to brief a quest writer or a greybox. Full sensory /
art detail belongs to [`art-audio.md`](art-audio.md) and the quest docs.

- **The Cliff (0):** A high meadow plateau at the world's broken edge, floating over
  the south pole, scattered with the campsites of Fools long gone. It lies on the
  twilight ring, so its sun sits on the horizon: permanent dawn (§Time). Tutorial
  space: an **island in a sea of cloud** —
  sealed from the Spread by sheer drop on every side, the drop lost in a bright,
  motionless cloud deck below the lip; the sanctioned exit is the leap of faith.
  An unscripted fall from any other edge is just a defeat (`combat.md` §Defeat — Pip,
  lick, Waystation); no other landing exists. Contains the first Waystation and the
  game's thesis in miniature — one tree here is the only thing on the plateau that
  visibly *dies*. (Deferred idea, not current canon: a late-game callback vantage
  where the Spread is finally visible from this height — revisit at MQ19+.)
- **The Prestige (I):** A carnival that has been mid-performance for 300 years. Tents
  like cathedral naves, an audience that cannot leave its seats, popcorn older than
  nations. Warm, gaslit, uncanny. Intended first region.
- **The Veil (II):** A cloister-library in perpetual moonlit mist between two colossal
  pillars. Silent order of archivist nuns, plus a small lay staff of under-librarians
  (addressed as Brother or Sister by cloister courtesy, not vow); the world's secrets
  shelved and sealed.
  Stealth- and riddle-flavored.
- **The Bower (III):** A garden gone glorious and wrong — orchards so heavy the boughs
  weep, wheat to the horizon that may never be cut. Overripe abundance as horror-lite.
- **The Bastion (IV):** A granite city of perfect grids where the law has not amended
  in three centuries. Citizens live to the minute; the schedule is sacred. Vertical,
  monumental, grey with precise gold.
- **The Chantry (V):** A cathedral-town where the bells have rung the same hour, the
  same hymn, since the Stall. Doctrine as weather. Choir acoustics everywhere.
- **The Divide (VI):** A canyon splitting the southern east — two towns glaring across
  it, joined by an unfinished bridge and an unsealed engagement. Every ferryman is a
  gossip. Romantic, ridiculous, quietly sad.
- **The Longroad (VII):** The great ring-causeway; a triumphal procession has circled
  it since the Stall — banners bleached, trumpets dented, glory long since curdled into
  momentum. Includes roadside inns, toll-forts, and the Waystation network.
- **The Maw (VIII):** Savage limestone highlands of beasts and hunters, centered on the
  frozen tableau of a woman holding a lion's jaws. The wilds-region: monster hunts,
  taming, vertical crags.
- **The Dim (IX):** A mountain of permanent dusk; one lantern-light moves on its far
  slopes and has never been caught. Lost travelers, hermit shacks, star-blind valleys.
- **The Wheelhouse (X):** A casino-city built on a titanic stopped wheel. The lucky
  half lives in absurd fortune, the cursed half in absurd calamity, street by street —
  and no one may move house. Economy hub; the game's densest side-quest den.
- **The Assize (XI):** Fog-grey court complexes where every trial stands adjourned;
  the accused of three centuries wait in patient queues, knitting. Kafka by way of
  Ealing comedy.
- **The Gallowwood (XII):** A forest where gravity forgot which way it was going —
  canopy paths, inverted glades, a serene figure hanging from the World-Tree's bough,
  perfectly content. Traversal playground.
- **The Stillmarsh (XIII):** Where the dying have gathered since the Stall, waiting.
  Candle-flat wetlands, ferry lanterns, the world's kindest and wariest people. Nothing
  here can end — and everyone knows exactly what the Fool's arrival means. (Keystone
  region; see narrative.md.)
- **The Confluence (XIV):** A delta city where two rivers pour eternally between two
  colossal cups and nothing may ever be finished — bridges half-built for 300 years,
  perfect tea eternally steeping. Alchemists, mixers, diplomats.
- **The Undervault (XV):** A gilded underground pit-city where every resident signed
  for their chains — comfort, appetite, debt — and will tell you they're very happy,
  thanks. Opulent, claustrophobic, the game's darkest comedy.
- **The Spire (XVI):** A lightning-struck tower frozen mid-collapse: rubble hangs in
  the air, staircases end in sky. Vertical dungeon-region ascended through suspended
  debris — a side-view sequence (§Side-view sequences). The Stall's violence made visible.
- **The Mere (XVII):** Night-locked lakeland under one impossible star. Wish-wells,
  pilgrim jetties, water like held breath. The game's quiet, beautiful sanctuary
  region.
- **The Mirrormarsh (XVIII):** Fog wetlands where paths, lights, and faces lie. Its
  "monsters" are lost people wearing the fog's masks. Hard-gated on true light.
- **The Noonlands (XIX):** Golden grain country under a sun fixed at noon for 300
  years. Joyful on the surface — endless harvest festivals — with drought and sunstroke
  creeping in at the edges. The flagship world-change region.
- **The Hollows (XX):** Terraced graveyards ringing the Axis approach, tended and
  waiting; the road to the Axis runs through them. Open land from the start: before
  Death the terraces are tended but empty of gathered souls, their living tenders at
  work (Yew Halloway among them), and the Herald waits — MQ20 cannot begin until Death
  is unbound (§Hard and soft gates). After MQ13 it fills with the newly-able-to-die and
  the long-overdue; after MQ20 it empties, blooming.
- **The Axis (XXI):** The still center. A wreath-shaped amphitheater of white stone; a
  single figure dancing, and has been, for three hundred years. Always open. The end.

## World-state matrix

SSOT for permanent changes. Quests may **require** and **fire** these states; nothing
else may mutate them. (Technical representation: see
[`technical.md`](technical.md) — one flag enum per row, saved-game versioned.)

| State ID | Fired by | Effect (mechanical / visible) |
|---|---|---|
| `WS_MAGICIAN_UNBOUND` | MQ01 | Prestige show ends; carnival packs up over in-game days; eastern roads reopen; **troupe branch** per MQ01 choice (`WS_TROUPE_TRAVELING` or `WS_TROUPE_SETTLED`). |
| `WS_TROUPE_TRAVELING` | MQ01 (branch; exclusive with `WS_TROUPE_SETTLED`) | The Troupe becomes a recurring touring act — vendors and pop-up shows across the Spread. |
| `WS_TROUPE_SETTLED` | MQ01 (branch; exclusive with `WS_TROUPE_TRAVELING`) | The Prestige becomes a permanent market town with Troupe-run shops. |
| `WS_PRIESTESS_UNBOUND` | MQ02 | The Veil's mist lifts world-wide: hidden doors become visible to all players (not just Trump users); NPCs begin dreaming (new bark pool everywhere). |
| `WS_EMPRESS_UNBOUND` | MQ03 | Harvests complete across the Spread; food prices halve; Bower stranglevines recede opening its interior; famine sidequests resolve. |
| `WS_EMPEROR_UNBOUND` | MQ04 | Bastion gates open; curfew barks replaced; **petty crime returns** (new ambient crime events world-wide — freedom has texture). |
| `WS_HIEROPHANT_UNBOUND` | MQ05 | The bells fall silent, then ring *new* songs; weddings/festivals resume as ambient events in every settled region. |
| `WS_LOVERS_UNBOUND` | MQ06 | The Divide is bridged; towns unite per MQ06 choice (`WS_DIVIDE_EASTMARRIED` / `WS_DIVIDE_WESTMARRIED`); ferry replaced by bridge traffic. |
| `WS_DIVIDE_EASTMARRIED` | MQ06 (branch; exclusive with `WS_DIVIDE_WESTMARRIED`) | The wedding is held on the east bank: the sea-chapel's bell rings; the groom leaves the west's family seat; the west's hall stays swept and empty. |
| `WS_DIVIDE_WESTMARRIED` | MQ06 (branch; exclusive with `WS_DIVIDE_EASTMARRIED`) | The wedding is held in the west's hall: the bride leaves her home and sea; the east's chapel falls silent and the east loses its pilgrim future. |
| `WS_CHARIOT_UNBOUND` | MQ07 | Procession ends; **Waystation fast travel activates**; Chariot mount granted; Longroad becomes safe trade route (merchant caravans spawn). |
| `WS_STRENGTH_UNBOUND` | MQ08 | Wild beasts world-wide become neutral-until-provoked; the lion becomes a roaming friendly landmark; Maw hunts change from cull to rescue. |
| `WS_HERMIT_UNBOUND` | MQ09 | Stars return over the Dim; lost-traveler NPCs come down from the hills (sidequest chain unlocks in four regions). |
| `WS_FORTUNE_UNBOUND` | MQ10 | The Wheel turns again: Wheelhouse luck districts begin cycling on a schedule (dynamic region); world-wide drop rates gain small periodic "fortune weather." |
| `WS_JUSTICE_UNBOUND` | MQ11 | Verdicts land; Assize queues disperse; prisons empty (**including three genuinely bad actors** — each seeds a later side quest); NPC dispute events unlock (Verdict Past-slot hooks). |
| `WS_HANGEDMAN_UNBOUND` | MQ12 | Gallowwood rights itself (traversal reshuffles); world-wide, penitent/anxious NPC barks soften — his peace spreads. |
| `WS_DEATH_UNBOUND` | MQ13 | **Mortality returns.** Seasons begin cycling; NPCs can die (scripted only — no systemic aging sim); Stillmarsh empties over days; funerals appear as ambient events; the Hollows fill (the waiting gather; MQ20 becomes available). Post-confession dialogue variants activate world-wide (narrative.md Act II). |
| `WS_TEMPERANCE_UNBOUND` | MQ14 | Rivers flow to sea; Confluence delta drains exposing new explorable land (map physically changes); elixir crafting unlocks at mixers. |
| `WS_DEVIL_UNBOUND` | MQ15 | Chains fall in the Undervault; freed folk return to families across the Spread — **and some walk back down** (per-NPC, permanent, unresolved on purpose). |
| `WS_TOWER_UNBOUND` | MQ16 | **The Spire finally falls** — skyline change visible from everywhere; debris opens cave routes; thunderstorms join the weather rotation. |
| `WS_STAR_UNBOUND` | MQ17 | Stars return to the whole night sky: seen at once wherever it is night, and on the day side only once the Sun's turning brings night there (§Time); wish-wells activate world-wide (coin → timed blessing). |
| `WS_MOON_UNBOUND` | MQ18 | **The moon moves:** it slides out of the world's shadow, brightens from red to full, and begins its cycle — phases, rising and setting, and eclipses of the sun while the Sun is bound (§Time). Mirrormarsh fog lifts; its "monsters" revealed as lost people — a town un-curses; illusion-type enemies lose ambush bonuses world-wide. |
| `WS_SUN_UNBOUND` | MQ19 | **The sun begins to circle the world**, seen first from the Noonlands beneath it; **the first sunset in 300 years** (set-piece); global day/night cycle begins; nocturnal content unlocks across the day side; Noonlands cool, drought sidequests resolve. Palls of still-bound Arcana stay (§Time). |
| `WS_JUDGEMENT_UNBOUND` | MQ20 | Ghost NPCs across the Spread say goodbyes (closes every "waiting" sidequest); Hollows bloom; ancestor shrines give final gifts. |
| `WS_WORLD_UNBOUND` | MQ21 | The Shuffle. See narrative.md §Endings. |

**Interaction rules:**

- States are permanent within a save. No unbinding is reversible.
- When two states both modify an ambient system (weather, barks, events), effects
  stack additively; quest docs must list which states they assume in
  `Consistency references`.
- Night-dependent content (`WS_STAR_UNBOUND` sky, nocturnal spawns) checks whether it is
  night *at that place* — the sun query plus any pall (§Time) — at runtime, never
  `WS_SUN_UNBOUND` alone: the night side has night before the Sun moves. Writers must
  handle both orders. **Order-independence
  is the rule for all pairs** except the two hard story gates (Death→Judgement,
  everything→World's scaling).
- Time itself is §Time, below: the clock runs from the first step; `WS_SUN_UNBOUND` is
  the one row that changes what the *sun* does.

## Time: the clock and the sun

The Spread keeps time even while it holds still. Two separate facts, and the design
depends on keeping them separate:

- **The clock runs from the Fool's first step.** A day is twenty-four in-game hours and
  lasts **twenty-four real minutes** of play — one game minute per real second, one game
  hour per real minute (what stops or stretches it is [`technical.md`](technical.md)
  §Time). Resting at a Waystation sleeps to the next morning
  ([`progression.md`](progression.md) §Waystations). The day count is what the
  Almanack's Days Lived page, a Calling's wages, and every "per day" rule in the design
  count against ([`callings.md`](callings.md)). A quest that waits "a day" waits a day
  of this clock — under half an hour of play, or one rest — and should be written
  meaning that.
- **One sun, stalled over the Noonlands.** There is one sun and one sky; no region has a
  sky of its own (director ruling, 2026-11-20). Before `WS_SUN_UNBOUND` the sun stands
  still, directly over the Noonlands, and a region's light follows from where it sits:
  noon beneath the sun; the sun lower and more golden the farther off; twilight a quarter
  of the way round, on the **twilight ring** (a great circle through both poles, dawn on
  one side and dusk on the other); and night beyond it, deepest at the far side under the
  moon. That light is the region's **held hour**: whatever the clock says, its light
  holds and shadows lie where the Stall left them ([`art-audio.md`](art-audio.md) §The
  world-state is the art direction). Wake at a Waystation on the night side and it is
  still night. The held hour is a fact about *light*; what a bound region's NPCs know of
  the hour is [`npc-system.md`](npc-system.md)'s — they hold their tableau, and the
  time-of-day bark pool does not exist yet. The globe has no tilt, so both poles lie on
  the twilight ring for good: the Cliff keeps a sun lying on its horizon (permanent dawn),
  and the Axis and the Hollows keep a permanent low light, before and after the Sun moves.
- **Palls.** A bound Arcanum may hold a **pall** over its own region: a local atmosphere
  laid over the sun's light, so the Stillmarsh stays candle-dark under a sun that should
  light it. The pall lifts when that Arcanum is unbound, which is the unbinding's first
  visible change. A pall is local and never moves the sun, the moon or the sky; once the
  Sun moves, a pall-held region brightens a little at its noon but stays held down.
  Draft palls (approved in principle 2026-11-20; each region's greybox and quest settle
  the look, and a region not listed has none):

  | Region | Pall | Lifted by |
  |---|---|---|
  | The Stillmarsh | Candle-dusk | `WS_DEATH_UNBOUND` |
  | The Mirrormarsh | Night fog that lies | `WS_MOON_UNBOUND` |
  | The Dim | A lid of mountain dusk, star-blind (MQ09) | `WS_HERMIT_UNBOUND` |
  | The Veil | Moonlit mist | `WS_PRIESTESS_UNBOUND` |
  | The Spire | Storm overcast | `WS_TOWER_UNBOUND` |
  | The Gallowwood | Stalled evening under the inverted canopy | `WS_HANGEDMAN_UNBOUND` |
  | The Assize | Perpetual grey | `WS_JUSTICE_UNBOUND` |
  | The Bower | Golden haze (warm, barely darkening) | `WS_EMPRESS_UNBOUND` |

- **The moon.** There is one moon, stalled at the exact opposite point from the sun,
  over the Mirrormarsh. Dead in line with the sun, it sits inside the world's shadow and
  hangs dim and coppery: the **red moon**. `WS_MOON_UNBOUND` sets it moving; it slides
  out of the shadow, brightens to full, and begins its cycle of phases, rising and
  setting. Cycle length and orbit tilt: TBD at the globe prototype.
- **Eclipses.** Each of the two lights eclipses the other's region while the other is
  still bound. Moon unbound first: during its cycle the moon crosses the frozen sun and
  eclipses it over the Noonlands, in some cycles and not others (the orbit's tilt
  decides). Sun unbound first: the circling sun passes behind the still-frozen moon once
  a day, an eclipse over the Mirrormarsh at its noon. Both unbound: eclipses come only
  now and then.
- **Stars.** Before `WS_STAR_UNBOUND` the sky is starless but for two lights that belong
  to offices: the Mere's one impossible star (the Star's) and the Dim's own host, which
  the Hermit's unbinding returns to the Dim's sky (MQ09). After `WS_STAR_UNBOUND` every
  night sky fills: at once on the night side, and on the day side only when the Sun's
  turning brings night there.
- **`WS_SUN_UNBOUND` sets the sun circling the world** and hands it to the clock.
  The player sees it begin from the Noonlands beneath it. From the first sunset on, every
  region's light, shadows, and time-of-day content follow the one global clock (the
  matrix row above), under any pall still held; NPC schedules and the time/weather bark
  pool become evaluable ([`npc-system.md`](npc-system.md)). The clock does not reset or
  jump at the unbinding — the day the Fool was living continues, and the sun joins it.

## Global states (act thresholds)

| State | Condition | Effect |
|---|---|---|
| `ACT_I` | 0–6 Arcana unbound | Baseline barks/quests |
| `ACT_II` | 7–14 unbound | Uneasy bark pools; Querent steers toward Stillmarsh if MQ13 undone by 14 |
| `ACT_III` | 15–20 unbound | "Last days" content: festivals, farewells, troupe's final show |
| `CONFESSED` | MQ13 complete | Post-confession dialogue variants everywhere (independent of act) |
| `READING_ORDER` | Always tracked | The ordered sequence of unbindings — **the Fool's Reading** (an ordered list in the save, not a flag). Displayed in the Almanack; read aloud in MQ21's True Shuffle; queryable by barks and quest variants. |
| `HERMIT_ANSWER` | Set once, at MQ09's tea question | The Fool's recorded answer to the Hermit's one question (one of four fixed lines; MQ09 owns the wording). A save value on the `READING_ORDER` model, not a flag: gates nothing, mutates nothing. Exists solely to be barked back by later NPCs — callback sites must be licensed through narrative review, not scattered ad hoc. |

## The Fool's Reading (sequence reactivity)

The order of unbindings is itself content (`narrative.md` §The Fool's Reading owns the
meaning; this section owns the world's mechanical reactions). Two mechanisms, both
cheap by construction:

1. **Pair variants** — the existing `[If WS_…]` order-independence variants in quest
   docs (e.g., Star-then-Sun vs. Sun-then-Star skies) *are* sequence reactivity; write
   them as living in the Reading, not as edge-case handling.
2. **Sequence barks** — ambient bark pools may query `READING_ORDER` for notable
   motifs. Canonical starter motifs (quests and the NPC system may add more, locally):

| Motif | Example bark flavor |
|---|---|
| Moon unbound before Sun | The moon's first eclipse of the frozen sun over the Noonlands; harvest folk who never saw the sun move see it go out. |
| Sun unbound before Moon | A daily eclipse over the Mirrormarsh while the moon stays frozen; the marsh folk set their day by it. |
| Sun unbound before Star | "First true night we ever had, and not one star in it. Got them later, mind." |
| Star unbound before Sun | "When the sun finally set, the stars were already waiting. Like they knew." |
| Death unbound in Act I (first 7) | The world learns what the Fool is *early*; wonder-tinged dread colors Act II barks everywhere. |
| Death unbound as late as it can be (19th — only Judgement, which needs it, can follow) | The Stillmarsh watched nearly every other region wake first; Old Sallow has opinions. |
| Magician not first | Flick, later: "You went and did all *that* before you ever saw a show? Backwards sort of Fool." |
