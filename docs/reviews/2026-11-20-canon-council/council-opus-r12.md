# Council round 12: Opus seat — giving the people real lives

## Q1. Should canon reverse "light schedules, not a sim"?

**Recommendation: amend it. Keep the rule's reason and replace its method.** Retitle npc-system.md §Daily life to "Lives, under authorship". The rule exists for one reason: "an NPC wandering somewhere unscripted can't be standing where their aware line lands." The lead's appointments (point 3) answer that failure directly, so they should become the rule's new teeth. Add a second clause the old rule only implied: **a life may only do what the bark system can speak to.** Any activity, event or state that has no bark tag is not allowed to run near the Fool. That clause is what keeps lives "alive, not noisy".

**The lead's point 2 needs a fix: lives come back on two keys, not one.** Point 2 conflicts with canon as written. world.md §What the Stall holds says "A thing is held because it is in the act, never because it stands in a bound region." It also leaves open "whether a bound region's ordinary people … are in the act". The matrix applies some effects world-wide, for example Hierophant: "weddings/festivals resume as ambient events in every settled region." My proposed rule:

- **Key 1, the region.** A bound region's people are in its act. That settles world.md's TBD on the held side. It holds up region by region because "each region grew around one Major Arcana card": the carnival's crowd is in the show, the flock is in the endless hour, the queue is at the Assize, the dying are at the Stillmarsh. Unbinding ends the act, and its people step out into their own lives.
- **Key 2, the card.** Each unbinding gives a *verb of life* to every free person in the world. A wedding in the Bower needs the Bower free *and* the Hierophant free. The matrix row should read "every unbound settled region".

Both keys are order-independent by construction, and the structure is already in canon in embryo ("Unbound regions gain schedule variety, keyed to the world-state matrix"). The result: Act I lives are thin (home, work, meals, talk, a local market day), and Act III lives are the fullest, which is exactly narrative.md's "The world is more alive than it has been in three centuries and everyone knows it is ending." The thesis, "a thing that cannot end cannot live", becomes systemic: a life is a chain of small endings (days, meals, courtships), and each card returns one kind of ending.

**Card-true verbs.** These are judgement calls; ★ marks rows already in the matrix.

| Card | Verb it gives free people |
|---|---|
| I Magician | Work makes things: goods, shows, trades with an output |
| II Priestess | ★Dreams; private lives, secrets and confidences |
| III Empress | ★Plenty: real meals, feasts, gardens; (with Death) births |
| IV Emperor | Rules amend: change job or house; ★petty crime |
| V Hierophant | ★Rites: weddings, festivals, worship days |
| VI Lovers | Choice: courtship, choosing a partner (a private handfast if V is still bound) |
| VII Chariot | ★Travel: caravans, visiting, moving between regions |
| VIII Strength | Livestock and pets; ★beasts neutral; going out into the wild |
| IX Hermit | ★Lost folk return; solitude, walks, elders' counsel |
| X Fortune | ★Luck: windfalls and small misfortunes, gambling, prices that move |
| XI Justice | ★Disputes, debts, inheritance |
| XII Hanged Man | ★Rest and leisure; people let things go and change course |
| XIII Death | ★The year: ageing, funerals, mourning, (with III) births |
| XIV Temperance | Illness and recovery; suits mixing and marrying across |
| XV Devil | ★Freed folk return home (some walk back); vices as choices |
| XVI Tower | Upheaval: storm damage, rebuilding, secrets out |
| XVII Star | ★Wishes; long plans (saving up, building) |
| XVIII Moon | ★The lost un-cursed; night fears, nightlife |
| XIX Sun | ★Days: sleep and wake by the sky; children's play |
| XX Judgement | ★Goodbyes; reconciliations, estranged kin reunite |
| XXI World | The Shuffle gathers every life |

**Risks.** Two-key gating makes early-game lives sparse. That is a design benefit, but it must not read as broken. The prototype tests it (Q7).

**Canon changes.**
- npc-system.md §Daily life: rewrite as above.
- world.md §What the Stall holds: resolve the people TBD as "in the act". Their cloth is then held, which the art direction already assumes.
- world.md matrix V row: "every unbound settled region".
- Before the Sun there is no day. Canon says schedules key on the sky "once `WS_SUN_UNBOUND` hands the sun to the clock." Free people before the Sun therefore live by **the clock and the bells**, sleeping shuttered under a held light. Add that to npc-system.md.

**TBD.** The verb table, verb by verb, for arcana.md and characters.md review.

## Q2. What is a life?

**Recommendation: a daily plan with choice.** Each person gets a dawn plan built from appointments first, then role and anchors, with the gaps filled by utility over a few needs. No goal planner.

- **Tracked per person:**
  - identity (the existing `NPCProfile`)
  - household ID and home anchor
  - role (a Calling or trade) and work anchor
  - purse (one small integer)
  - four needs: rest, food, company, duty
  - up to five ties (kin, friend, sweetheart, rival), each with an affinity value
  - an arc slot
  - Mood is *derived* from needs and recent events, never stored.
- **Memory of the Fool.** For ambient people I'd add only a "met" day and one witnessed-deed tag (judgement call). Canon currently says ambient memory is "None per-individual", so this is a canon change. Named NPCs keep the full before/after and witnessed-or-heard memory.
- **Why a daily plan and not utility or goal planning:** writers can predict it, it is deterministic, and the inspector can print it. Utility only fills slack time, so a life never wanders off to satisfy a need mid-booking.

**Level of detail.** The plan is the truth at every distance.

| Distance | What runs |
|---|---|
| Far | Stepped once per game hour, i.e. once per real minute. The plan resolves to "at place P doing A"; needs are integrated in closed form. |
| Middle | Position interpolated along the road graph; instanced figures at activity places; no pathfinding. |
| Near | The plan is acted out: pathing, smart objects. |

Moving a person nearer places them where the plan says. Moving them away writes back only plan-level facts. Only interruptions (the Fool, shelter from weather) cause a replan, and they go through the same planner.

**Test:** watched equals unwatched, mirroring technical.md's "a tile built cold equals the same tile watched through".

**Numbers** (judgement call):
- About 100–150 people per region, so about 2,500–3,500 across 22 regions, plus about 100 named NPCs (characters.md §Regional named NPCs lists about 95). Medieval density over about 400 km² of land would be 8,000 or more; storybook density reads full at a third of that.
- Simulation cost: 3,000 people at one step per real minute is about 50 updates a second. Negligible.

**Determinism and saves.** Each day's plan is a pure function of (dawn state, world seed ⊕ person ID ⊕ day, `WS_*` set, bookings). The state then changes by events, so the save holds state, not a seed.
- Size: about 48 bytes per person × 3,000 ≈ 144 KB binary, about 0.6 MB as JSON. Add a life ledger of roughly 2,000 events × 32 bytes ≈ 70 KB. Under 1 MB in total.
- It needs a save-migration surface (mandatory per CLAUDE.md).

**Tests:**
- EditMode: planner purity; watched == unwatched over 28 days; every booking honoured across seeds.
- Invariants: needs stay bounded; nobody idle for more than one game hour; every activity has a bark tag.

**Canon changes.**
- technical.md: `NPCProfile` (adds household, role, needs profile).
- technical.md §Save system: per-person life state and the ledger.
- technical.md §Testing: a new mandatory surface, "lives".
- Activity IDs come from an `ActivityDefinition`, not strings.

**TBD.** Need weights; tie limits; detail-ring radii (set by profiling).

## Q3. Appointments and awareness

**Recommendation: two kinds of booking with a strict priority order.**

- **Standing bookings** are declared in quest data: "while MQ06 is active, Wystan: the bridge, 08–18". They hold for as long as the quest state holds.
- **Day bookings** are made at the person's dawn plan: aware barks that need a body somewhere, aftermath-stage scenes, set pieces. One game day ahead is enough, because a day is only 24 minutes.
- **Priority:** main quest > side quest > aftermath or set piece > aware bark > life arc > routine. A life always yields.

**Conflicts:**
- **Far away.** A person needed by a reachable quest is *pinned*: no arc may take them out of reach, and an arc that would (a move, a trip) waits. Soft content may say "she's at her sister's, back tomorrow."
- **The Fool interferes.** A booked person excuses themselves ("I'm wanted at the bridge"). If the Fool is the reason the booking cannot be kept, quest-scripted content follows the person rather than the place.
- **Two quests want the same person.** This is caught at authoring time. A validator flags overlapping standing bookings, and quests must list shared people in their Consistency references.

**Bark selection.** Add no new layer. Activity and place tags become extra context for the existing layers 5–7 ("at the well", "carrying", "with her sweetheart"), and world-awareness keeps priority ("a world-state bark should interrupt a generic greeting, never the reverse"). Ambient life events feed a local *life-rumour* pool in layer 3, using the existing rumour delay. Localisation hazard: names in templates need Smart Strings with grammatical agreement, or lines written so they need none.

**Protections (proposed for combat.md and npc-system.md):**
- No generated event targets, harms or frightens Pip ("the game never threatens him for drama"). Household dogs never fight him, and reactions to Pip come from a benign set.
- Nobody is hurt by the system. Crime stays *petty* (theft, cheating), never violence. The Widow Culpepper's kind of story stays authored.
- **combat.md is silent on what the Fool can do to ordinary people.** I'd rule that the Bindle never strikes a Minor and the Fool never steals (judgement call; currently a gap).

## Q4. Life arcs over time

**How many days.** One hour of play is 2.5 game days.
- A 20–30 h main journey is 50–75 days from play, about 60–100 with rests.
- A 60 h completionist with long Calling stints is 150–200 days.
- With Death freed around day 40–50: 60 days ≈ 2.1 years of 28 days; 150 days ≈ 5.4 years.

**While Death is bound: no ageing, no births, no deaths.** Canon already implies this. Old Tomkin has thrown the same clubs for 300 years, and Sallow has been "nearly done dying for 300 years". Births with no deaths for three centuries would have flooded the world.

**After Death:**
- Ageing runs one year per game year.
- Births need Death plus the Empress (a judgement call).
- Pregnancy takes 0.75 × 28 = 21 days, so a few births per region per year.
- A newborn is a carried bundle (an existing pose family) for about one year, 28 days, and a small child by about three years, 84 days.
- Almost no one changes body band in a single playthrough, so the cost is small. Only Refusal players see more.

**Arcs to keep:** courtship and marriage, new work, moving, quarrels and reconciliation, mild illness and recovery, and births. **Ambient deaths:** elders only, gentle, offscreen, followed by a funeral. The matrix already has "funerals appear as ambient events", which needs someone to have died.

This changes the matrix's "NPCs can die (scripted only)" to "named NPCs: scripted only; ambient elders: generated, rationed". It is a judgement call and the director's to make.

**Never:**
- the death of a child, or violent death
- adultery, addiction spirals, or bitter divorce
- more than one dramatic beat per person per game month

**Act III** adds "last days" variants: weddings brought forward, debts settled. A wedding the week before the Shuffle is the game's thesis in one event.

**Canon changes.** world.md Death row; npc-system.md §Life beats (ambient arcs; named beats stay as written).

**TBD.** Birth rate; illness list; ageing bands.

## Q5. Daily life and technology

**Recommendation: real late-medieval storybook comfort, no anachronism, and "progress" shown as *completion* rather than invention.**

- **Homes:** hearth kitchens, shared bread ovens, wells and town pumps, privies and chamber pots (kept offscreen; one dry joke at most), Cups bathhouses, rushlights, candles and oil lamps, water mills and windmills. A monastic gravity-fed conduit in the Chantry is real medieval plumbing.
- **Noonlands people sleep behind shutters,** which is the held sun made domestic.
- **Why not progress resuming:** 2–5 years of game time cannot honestly invent anything. What unbinding *can* do is finish things the Stall left half-done, which fits every card's "incompletion" theme: the Confluence's bridges, a mill wheel, a roof. Each region gets one unfinished work that completes at an aftermath stage.
- **Why not anachronism as satire:** it breaks "storybook" and the "no modern slang or snark" rule. The one Querent wink per quest is the only fourth-wall budget.

**Owner.** A short new section in world.md, "How people live", for the technology level. art-bible.md for how it looks. npc-system.md for behaviour.

## Q6. Cost for this team

**Animation, the real bottleneck.** This is the hardest part for this team.

- Translate canon's 2D rule, "Bodies plus tools, never bodies times tools", into 3D. One shared Minor rig (the Arcana stay bespoke). **Smart objects**, as in The Sims: the bench, anvil, well and bed own their clip, their IK targets and their props.
- About 50 clips cover it: sit, eat, drink, stir, sweep, the carry families, strike, chop, haul, write, read, five talking gestures, lie down, wash, kneel, a festival dance loop, holding hands, carrying a baby.
- Sources: licensed mocap libraries, plus procedural layers (foot and hand IK, look-at, breathing).
- **Contact poses are where it breaks:** two people touching, handing over an object, sitting at a shared table. Budget iteration there.
- Bound regions are cheap: one pose or one loop.
- Learned or physics-based motion: experiment only. It is not production-ready for a team with no animators to fix it.

**Dialogue.**
- Activity tags: about 30 × 4 suits × 4–6 lines ≈ 600 lines.
- Life-event templates: about 50 × 4 suits × 3 lines ≈ 600 lines.
- Text plus cardspeak murmur ("implying a voice without recording one", the Animal Crossing route) means no voice-over cost.
- The bottleneck is top-level review of tone, not drafting.

**Performance on the iGPU.** Rendering, not simulation, is the cost.
- Near: about 24–32 GPU-skinned people.
- Middle: about 150 instanced figures using baked vertex-animation textures (no Animator per person).
- Beyond: signs of life only (chimney smoke, lit windows).
- All numbers are TBD by profiling, per "Profile before optimizing".

**Testing.**
- Headless soak bots. The Hyper-V host has no GPU, which does not matter for this.
- Run 200 game days at high time scale with a bot Fool that interferes at random. Assert the invariants (Q2), log histograms, and fail on any stuck person or missed booking.

**What shipped games teach:**
- **Majora's Mask:** fully authored schedules for a small cast, plus a notebook that shows them. Appointments, and the Almanack as the notebook.
- **Ultima VII:** schedules plus places are enough to feel lived in.
- **Gothic:** daily routines plus strong reaction rules make a small dense world feel lived in.
- **Oblivion's Radiant AI** was cut back because goal-seeking with harmful verbs (theft, killing, using items) broke quests and produced absurd behaviour. The fix is no harmful verbs, pins and bookings.
- **RDR2:** the impression comes from dense authored micro-moments near the player, bought with enormous mocap. We cannot match that density, so we ration it to where the Fool is.
- **Kingdom Come: Deliverance:** whole towns on schedules works, but the bug surface is large (stuck people, crowded doors). Hence the soak bots.
- **Stardew Valley:** about 30 villagers on authored, season-aware schedules with place-and-time events. One developer built it. This is the closest model to ours.
- **RimWorld and Dwarf Fortress:** a storyteller that rations events. Our arc director should ration the same way.
- **Watch Dogs: Legion:** generated people feel samey without authored hooks.

## Q7. The prototype: what it must show

It needs:
- bound, unbound and flag toggles (at least Sun, Death, Hierophant, Lovers, Chariot, Emperor);
- a time-scale control (a week at 1× is 2.8 hours, so it needs about 60×);
- a walkable "Fool" that forces near detail;
- an inspector showing plan versus actual, needs, ties and the reason for the current activity;
- a booking panel and the life ledger;
- **an A/B switch against canon's current anchor schedules on the same village.** If the director cannot tell the two apart at the Fool's distance, the far simulation is not earning its cost.

**Pass:**
1. Any person at any moment has a one-line reason and a bark tag (100%).
2. Anchors hold, yet a person's day differs on most days. An observer predicts their whereabouts about 70–90% of the time (judgement numbers).
3. Every booking is honoured across 1,000 seeds × 28 days.
4. Watched equals unwatched: identical ledger, same activity place at each hour.
5. A bound village loops identically. Unbinding shows variety within one game day.
6. One-sentence test: after 28 days, the director can tell three people's stories in one sentence each.
7. Same seed gives an identical ledger. Two unbinding orders give no invalid state.

**Fail:**
- anyone loitering with no reason
- more than one dramatic beat per person per month
- crowding at doorways
- a missed booking
- watched and unwatched diverge
- any generated event involving harm, Pip, or a child's death
- the director calls it soap opera

## Summary for the director

It isn't crazy, and it fits Tarrock better than most games: your world is literally one where lives have stopped, so giving them back is the story itself, not a feature bolted on. I'd keep the reason the old "not a sim" rule exists (an aware line must land on a body standing where the line expects it) and change the method. Authored moments book people ahead of time, and nobody does anything the game can't talk about. Lives come back on two keys: unbinding a region frees its people, and each card freed gives everyone a new part of life (the Hierophant weddings, the Chariot travel, Death the year, births and funerals). So the world really does wake up as you play, and it is fullest in the last days, when everyone knows it's ending. The far-away simulation is cheap. What's hard is bodies: with no animators, every activity has to come from one shared rig, objects that carry their own animations, and bought motion capture, and people touching each other is where it will look wrong first. The browser prototype should put real lives side by side with the current simple schedules. If you can't feel the difference from where the Fool stands, we haven't earned it yet.
