Reviewed the working tree on `docs/consistency-fixes`. No changes or subagents. These are recommendations and prototype acceptance criteria, not findings about the unseen prototype.

**Q1. Reverse the blanket simulation ban, but replace the lead’s regional switch with specific restraints on people and actions. — Judgement call.**

The old warning—“emergent noise that *fights* authored awareness”—identifies a real failure. However, the pillar requires truthful reactions, not predetermined whereabouts. A life system can respect authored constraints. ([npc-system.md §§The pillar, Daily life](/home/betty/Projects/tarrock/docs/design/npc-system.md:149))

The stronger objection is fiction: “A thing is held because it is in the act, never because it stands in a bound region.” Worldwide weddings, harvests and mortality already cross regional boundaries. Preserve each tableau’s participants and unfinished act; explicitly determine who outside it can live, and which global releases affect them. Unbinding restores possibilities progressively. ([world.md §What the Stall holds](/home/betty/Projects/tarrock/docs/design/world.md:768))

Every card can affect ordinary lives without introducing another simulation subsystem. Existing matrix effects below support extensions marked †; those extensions are judgement calls:

| Cards | Ordinary consequences |
|---|---|
| I–III | Magician: touring or settled livelihoods; Priestess: dreams and private reflection†; Empress: completed harvests and better household meals†. |
| IV–VI | Emperor: discretion and petty crime; Hierophant: weddings and festivals; Lovers: joined communities and consequential household moves. |
| VII–IX | Chariot: trade and traveling work†; Strength: rescue replacing culling; Hermit: missing travelers returning to households†. |
| X–XII | Fortune: changing district fortunes and spending habits†; Justice: disputes settled and prisoners released; Hanged Man: anxious people finding rest†. |
| XIII–XV | Death: scripted deaths, funerals, seasonal work; Temperance: finished mixtures and reclaimed land; Devil: family reunions, including people choosing captivity again. |
| XVI–XVIII | Tower: displaced households and rebuilding†; Star: renewed projects†; Moon: recovered identities, including refusing an old home†. |
| XIX–XXI | Sun: evenings, rest and night work†; Judgement: farewells to ghosts; World: these particular lives end with the Shuffle. |

Source: [world-state matrix](/home/betty/Projects/tarrock/docs/design/world.md:456).

**Risk:** universal happiness would betray “Freedom isn’t wanted by everyone.” Pell Ashgrove’s frightening discretion matters as much as a wedding.

**Canon changes:** npc-system §Daily life; world §Stall and matrix; art-audio §World-state direction. **TBD:** tableau membership and exact scope of each release.

**Q2. Give everyone persistent identity and commitments, using schedules with bounded choice. — Judgement call.**

Track stable ID, suit/rank, age category, household, home/bed, occupation/workplace, household money and food, hunger, fatigue, comfort, social needs, preferences, sparse relationships, current intention, mood causes and salient memories. Suit-culture influences preferences; it does not replace personality. Court citizens remain distinct from Blanks.

Use household/work commitments to frame the day. Within available time, utility selects an activity; minimum durations prevent constant switching. Activity definitions specify resources, participants, duration, outcome and interruption behavior. A shared supper requires coordination, not coincident hunger.

Callings supply workplace verbs, not a closed economy: their supplies are expressly endless. Account for household sources/sinks and the Empress’s price change without making one blocked baker collapse civilization.

One authoritative, deterministic event simulation runs everywhere:

- **Near:** bodies perform its actions; obstruction becomes a recorded causal input.
- **Middle:** route progress and occupancy remain data, with inexpensive visible representation where needed.
- **Far:** process due events and integrate needs, potentially in hourly batches. An hourly batch must still resolve meetings and transactions at their actual timestamps.

Travel times use walked geography, never the visual lens. Loading reveals existing state; it does not reroll decisions.

**Population proposal:** 800–1,200 persistent people worldwide, including named characters; ordinary regions roughly 30–80, hubs 100–180, sparse regions fewer. These are settlement-design targets, not processor limits.

Save mutable needs, households, balances, relationship edges, plans, reservations, memories, event counters and simulation version. At an illustrative 1–4 KB/person, 1,000 lives cost 1–4 MB before shared records and serialization overhead. Compact ordinary history while retaining consequential memories.

**Risk/canon changes:** technical §Layers currently promises “same deal, place and instant”; lives also require prior state and inputs. Amend that contract, §Saved values, `NPCProfile`, saves and tests. Definitions remain immutable. Revise ambient “None per-individual” memory in npc-system. **TBD:** population distribution and memory retention.

**Q3. Appointments should reserve feasible opportunities and specify recovery. They cannot guarantee a scene.**

Book participants, resources/place, time window, duration, travel allowance, priority, expiry and fallback atomically. Normally plan one day ahead; major ceremonies several days ahead after checking journeys. Never reserve an NPC indefinitely because a quest exists.

Ordinary needs fit around bookings. Immediate danger interrupts them. Two quests competing for someone must arbitrate deterministically or report an authoring conflict. Distant people depart early; impossible travel moves the booking. Player obstruction produces lateness, another venue, rescheduling or an aftermath—not teleportation.

Crucially, canon says “Nothing is gated on time.” Essential quest conversations must remain reachable through portable dialogue, waking someone, renewed meetings or another authored continuation. Optional life events may be missed. ([world.md §Time as reward](/home/betty/Projects/tarrock/docs/design/world.md:697))

Keep the seven bark priorities. Filter candidates by current activity, household facts, witnessed/heard knowledge and persistent world truths before selecting. Most aware barks can travel with their speaker; only genuinely staged moments need bookings. Rate-limit requests so people can be quietly occupied.

**Protection:** the Arcana’s “nobody is killed” unbinding contract does not prohibit canon’s scripted ordinary deaths after Death. `combat.md` supplies no explicit civilian-harm policy. Recommend nonlethal civilian interference, with no systemic hunger, crime or environmental deaths. Pip’s rule—“the game never threatens him for drama”—must exclude him from generated danger, illness and bereavement scenarios. ([characters.md §Pip](/home/betty/Projects/tarrock/docs/design/characters.md:57))

**Canon changes:** npc-system §§Barks/Memory/Appointments; technical data contracts; combat civilian policy. **TBD:** priority rules and permissible interference.

**Q4. Include consequential life changes, without making the calendar a demographic conveyor belt. — Judgement call.**

Using GDD’s earlier 3D estimate of 20–30 hours gives **50–75 clock days** before accounting for pauses and encounter holds; rests add days. Sixty hours yields 150. Death’s **28-day year** means several calendar years can pass, but biological development need not follow that compression.

Before Death: recommend no biological ageing or completed births/deaths; existing households and courtship continue subject to their holds. This needs an explicit ruling. Canon already conflicts internally: Wren is unaged, while the Hallow family and Cutwright Fenn imply successive generations during the Stall.

After Death: courtship, marriage, moving, changed work, caregiving, recovery and selected births belong. Death remains “scripted only — no systemic aging sim.” Generated ambient arcs should emphasize friendships, projects and households; generated lethal illness would reverse that rule. ([world.md matrix](/home/betty/Projects/tarrock/docs/design/world.md:480))

Named life beats already happen at days **3, 15 and 40**, whether witnessed or not. Preserve letters, relatives and graves as continuations. Avoid compressing meeting, marriage, childbirth and death into a routine month.

Act III’s “last days” are narrative weather, not a countdown. People may still plant, marry and welcome children. Their hopes must have value without obliging the Fool to postpone the ending.

**Canon changes:** world §Time/biology; characters’ conflicting histories; npc-system life beats; narrative §Refusal’s “aging” wording. **TBD:** gestation, biological timescale and whose arcs include births.

**Q5. Choose comfortable storybook medieval domestic life, with selective civic plumbing. — Judgement call.**

Give homes working hearths, preparation surfaces, food storage, tables, beds, washbasins and private sanitation. Villages need wells/springs, cisterns, drains, latrines, bathhouses, laundries, bakeries and fuel storage. Use gravity-fed water where geography supports it; buckets and pumps elsewhere. Candles, oil lamps and hearths give lamplighters meaningful work.

Progress resumes through people finishing waterworks, repairing mills or opening a communal kitchen. An unbinding releases an obstacle; it does not automatically electrify a region.

Electric lights would change domestic rhythms, infrastructure and the significance of night. Reserve anachronism for deliberate, sparse comedy, consistent with narrative’s dialogue rule. Comfort need not mean modern fixtures.

**Risk:** attractive houses without domestic capacity expose the illusion immediately.

**Canon changes:** world owns a new §Domestic life and technology; art-audio owns its appearance; npc-system owns use. **TBD:** regional standards, fuel and exceptional machinery.

**Q6. The hardest work is embodied behavior and validation, especially with this team.**

“Animation is writing,” says [art-bible §Animation](/home/betty/Projects/tarrock/docs/design/art-bible.md:186). A convincing supper requires sitting, serving, reaching, gaze, turn-taking and interruption recovery. More agents do not supply an animation director’s eye.

Translate canon’s **2D** pose families into a reviewed 3D activity library: carry, sweep, strike, pour, inspect, sit, eat, wash and sleep. Share rigs, fixture sockets and activity transitions. Procedural IK adjusts contacts; physics adds secondary response. Learned motion remains an evaluated production technique: [DeepMimic](https://arxiv.org/abs/1804.02717) demonstrates imitation from reference motion, not automatic authorship of domestic performances.

**Shipped-game lessons—my interpretation:**

- [Majora’s Mask](https://www.nintendo.com/eu/media/downloads/games_8/emanuals/nintendo_8/Manual_Nintendo64_TheLegendOfZeldaMajorasMask_EN.pdf): a bounded, repeating three-day world makes events learnable; Tarrock must handle irreversible continuation.
- [Gothic](https://mdk.gothicarchive.org/docs/skripte/gothic_skripte.htm) and [Ultima VII](https://github.com/exult/exult/blob/master/docs/schedule.txt): recognizable work/eat/sleep routines establish place without unrestricted planning.
- [Stardew Valley](https://www.stardewvalley.net/about/): distinct schedules, relationships and authored scenes make a small population memorable.
- [Kingdom Come](https://gdcvault.com/play/1035718/Supporting-Thousands-of-NPCs-in): persistent routines can scale through simulation detail levels; that requires substantial engineering.
- [RDR2’s developer interview](https://www.gq-magazine.co.uk/article/red-dead-redemption-2-interview): its performances depended on enormous animation and scene production.
- [Dwarf Fortress](https://www.bay12games.com/dwarves/features.html) and [RimWorld](https://rimworldgame.com/): persistent consequences become stories through inspectable thoughts and relationships. Their catastrophe tolerance differs from Tarrock’s.
- **Oblivion:** Hines explicitly described reducing behavior because players could mistake unseen theft for malfunction. The lesson is understandable causality; the sweeping “AI was too smart” story overstates the evidence. ([Interview transcript](https://rpgdot.rpgwatch.com/localhost/rpgdot.rpgwatch.com/httpdocs/indexf634.html?hsaction=10077&newsid=46245))

Dialogue requires thousands of reviewed lines across shared pools and named arcs. Keep cardspeak murmurs; generate drafts offline, ship localized line keys.

On Intel iGPU, profile skinning, shadows, interiors and navigation alongside simulation. Stagger updates and path requests; reserve detailed animation for nearby bodies.

Bots must soak random seeds and legal release orders, interrupt activities, block doors, skip time and save/load mid-event. They detect invariant failures; the director still judges warmth and repetition.

**Canon changes:** technical §§Testing/Performance; art-bible §Pose families; npc-system §Dialogue volume. GDD says “things ship later instead”: none of this justifies schedule cuts. **TBD:** measured laptop budgets and motion quality.

**Q7. Require the village to demonstrate understandable continuity before calling it alive.**

For roughly 50 people over several weeks, require:

- **Readable lives:** follow anyone through home, work, meals, relationships and rest. The inspector explains decisions, alternatives, resources and interruptions.
- **Legible transformation:** identical starting conditions in bound/unbound runs preserve identity and existing relationships. Release changes specific possibilities; it never randomizes everyone’s personality.
- **Independent events:** leave before a wedding or move; return to changed households and truthful witnessed/heard accounts. Ordinary days and quiet people remain common.
- **Interference recovery:** block a route, occupy a workstation, interrupt a meal, double-book someone and miss an appointment. Outcomes remain understandable and quests remain continuable.
- **Exact semantic consistency:** watched, unloaded, accelerated, differently batched and save/reloaded runs match at checkpoints under identical inputs. Compare transactions, relationships, reservations and events—not rendered coordinates.
- **Awareness:** no contradictory barks; meet the existing five-minute exact-repeat target without incessant chatter.
- **Endurance:** run 100 seeds for 100 days, including all six Sun/Death/Moon orders. Zero duplicate people, double-spent resources, orphaned reservations or protected-character violations.

**Fail** if movement is purposeless, everyone changes activity together, relationships exist only in logs, bookings magically relocate people, or watching changes outcomes.

The director should first watch without overlays and recognize several households and unfinished intentions. Then inspect whether those impressions have causes.

**Canon changes:** technical §Testing owns measurable gates; npc-system owns behavioral criteria. **TBD:** longer-term event cadence. Browser success still leaves Unity animation, spatial interaction and laptop performance unproven.

For the director: yes, give people lives—but make those lives understandable, persistent and particular. Let someone finish supper, miss a friend, dislike a new freedom or return to an old comfort. Preserve the held acts, and let each card release something specific. The computer bookkeeping is achievable; believable bodies and coherent consequences are the demanding work. The village succeeds when you care what someone will do tomorrow, even while knowing this world will eventually end.