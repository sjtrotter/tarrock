Reviewed the working tree on `docs/consistency-fixes`. Nothing changed; no subagents used. I have not seen the prototype. Recommendations and numerical targets below are judgement calls.

**Q1. Reverse the blanket ban on simulation; preserve its demand for authored coherence.**

“NPCs are aware” is the pillar. Requiring their bodies at fixed anchors is one implementation, not the pillar itself. The warning that emergence “fights authored awareness” remains valid: appointments alone cannot solve it. [npc-system.md §The pillar, §Daily life](/home/betty/Projects/tarrock/docs/design/npc-system.md:149)

The proposal’s regional switch is too simple. Canon says, “A thing is held because it is in the act, never because it stands in a bound region.” Meanwhile weddings resume in “every settled region,” and crime returns worldwide. Keeping every bound population unchanged would contradict those releases. [world.md §Stall](/home/betty/Projects/tarrock/docs/design/world.md:768), [§Matrix](/home/betty/Projects/tarrock/docs/design/world.md:456)

Recommend **specific freedoms returning**, while each still-bound office retains its unfinished act. World reversed as incompletion supports this better than people suddenly acquiring intelligence.

The matrix supplies these foundations; the ordinary-life extensions are proposals:

| Cards | Card-true consequences |
|---|---|
| Magician; Priestess; Empress | Skill finds new work; dreams become conversations and disclosures; completed harvests become meals and hospitality. |
| Emperor; Hierophant; Lovers | Discretion permits petty crime; tradition admits new weddings and festivals; choice changes households across the completed bridge. |
| Chariot; Strength; Hermit | Journeys acquire destinations and trade; compassion replaces culling with tending; guidance brings missing relatives home. |
| Fortune; Justice; Hanged Man | Luck changes livelihoods; verdicts end disputes and release dangerous people; changed perspective permits rebuilding and relinquishing old duties. |
| Death; Temperance; Devil | Mortality brings funerals and seasons; blending finally produces finished remedies and works; released dependants reunite—or voluntarily return. |
| Tower; Star; Moon | Upheaval requires shelter and rebuilding; hope produces plans and renewed visits; revealed identities change families and belonging. |
| Sun; Judgement; World | Vitality gains evenings and rest; reckoning permits farewells; completion gathers these unfinished personal futures into the Shuffle. |

**Risk:** turning every release into increased happiness betrays the mourning NPCs. **Canon changes:** npc-system §Daily life; world §Stall, §Time and matrix; art-audio §World-state. **TBD:** exactly whom each tableau holds. Before the Sun, freed people should respond to elapsed needs and commitments without pretending daylight changes; that explicitly revises today’s schedule gate.

**Q2. Give everyone persistent identity and consequences, using schedules with bounded choices.**

Track stable identity, suit, Court rank, traits, household, home/bed, occupation, work commitments, household funds/stores, a small relationship graph, food/rest/cleanliness/comfort/company needs, mood causes, current activity, and bounded memories. Ambient people need individual continuity too: “None per-individual” memory must change. [npc-system.md §Named versus ambient](/home/betty/Projects/tarrock/docs/design/npc-system.md:83)

Suit influences habits; it must not determine personality. Courts remain social roles: a Page is not automatically a child, nor every ordinary person nobility. [characters.md §Minors and Courts](/home/betty/Projects/tarrock/docs/design/characters.md:236)

Choose a daily framework with utility-ranked alternatives, minimum activity durations and interruption rules. Reserve shared beds, tools and seats. Held routines must not accumulate three centuries of hunger debt.

Callings provide work vocabulary, but their endless supplies and per-loop wages cannot silently become a closed economy. Use explicit household income, expenditure and replenishment rules; prevent starvation cascades. [callings.md §Rules and shifts](/home/betty/Projects/tarrock/docs/design/callings.md:22)

**Population target:** 40–120 residents in ordinary inhabited regions, 200–300 in major centres; roughly 1,500–2,500 worldwide, including named residents. Derive counts from households and workplaces, not globe area.

Near: bodies perform activities. Middle: simplified visible bodies follow trajectories. Far: households and journeys remain data. One authoritative event simulation serves all three; hourly batching must process intervening arrivals and appointments at their actual times. Observation changes presentation, not outcomes. Travel uses the walked globe.

Save mutable needs, relationships, household accounts, activity/route progress, bookings, arc outcomes, knowledge and random counters. Seed alone is insufficient. **Estimate:** 3–8 KB JSON per person gives 6–16 MB for 2,000, before shared records. Compact routine history; preserve consequential facts.

**Risk:** two simulations diverging. **Canon changes:** technical §Layers, `NPCProfile`, §Saved values/Save system and determinism; npc-system §Memory. “Same deal, place and instant” must additionally respect saved history. **TBD:** measured population, storage and update budgets.

**Q3. Appointments should guarantee a coherent outcome, not an untouched performance.**

Book participants, place, resources, time window, travel allowance, priority, expiry and fallback. Create the intent when its quest becomes eligible; reserve concrete slots within a rolling day, earlier when travel requires it. Interregional travel may consume multiple game days.

Conflicts require explicit handling:

- Two quests: deterministic arbitration; reschedule or use an authored alternative.
- Hunger or ordinary work: plan around the booking.
- Obstruction or player interference: acknowledge delay, relocate, delegate or continue through another scene.
- Distant participant: depart early; never teleport into view.
- Missed occasion: leave its aftermath, witness or letter.

Absolute availability would make appointments another form of stasis. Ordinary awareness barks should usually work wherever the person happens to be.

Keep seven-layer priority, but add activity, household, life-event and knowledge predicates. Validate every candidate—including fallback—against present facts. Rumours carry arrival times; nobody remembers witnessing something they only heard about. Generated circumstances select reviewed localized lines.

“No one is killed” describes unbinding, not a universal prohibition on mortality: Death explicitly permits scripted deaths. Combat currently lacks a complete civilian targeting rule. Recommend ordinary people cannot receive combat damage, including Trump splash and indirect hazards; interference produces social consequences. Pip must be excluded from generated illness, abduction, bereavement or danger plots: canon says the game “never threatens him for drama,” except MQ18. [characters.md §Pip](/home/betty/Projects/tarrock/docs/design/characters.md:82)

**Risk:** invisible quest immunity or endless waiting. **Canon changes:** npc-system §Bookings/Barks, technical definitions, combat §Civilian interactions. **TBD:** priorities and each quest’s fallback.

**Q4. Use authored major transitions and generated small developments; retain scripted mortality.**

The working tree already promises life beats at days **3, 15 and 40**, occurring without the Fool, with surviving threads after a death. This is an existing commitment. [npc-system.md §Life beats](/home/betty/Projects/tarrock/docs/design/npc-system.md:122)

At 24 minutes/day:

- 20–30 unpaused hours: **50–75 days**.
- 60–100 hours: **150–250 days**.

Dialogue, menus and Arcana encounters reduce elapsed days; rests add them. After Death, the 28-day year lasts **11.2 real hours**. Calendar years must not automatically produce rapid generations. [world.md §Time](/home/betty/Projects/tarrock/docs/design/world.md:508)

Include courtship, marriage, moving, caregiving, mild illness, reconciliation and carefully authored births/deaths. A birth can finish an already-held pregnancy; avoid compressing conception-to-adulthood into several evenings.

Before Death, recommend suspended biological ageing and no completed births or deaths. **This is a ruling needed, not established birth canon:** reconcile unaged Wren with biographies mentioning generations during the Stall.

Keep deaths authored after release, as the matrix requires. Distinguish season count from biological development. Generational succession during indefinite Refusal needs a separate decision.

**Risk:** procedural tragedies becoming emotional spam, or babies becoming arguments that the ending is secretly evil. Preserve joy, dissent and ordinary plans; “last days” should change priorities without imposing a countdown.

**Canon changes:** world §Time/Death row, npc-system §Life beats, characters’ affected biographies, narrative §Acts/Refusal. **TBD:** birth rules, biological timescale and succession.

**Q5. Choose comfortable storybook medieval infrastructure, with improvements people build.**

Homes need kitchens or shared ovens, food storage, tables, beds, hearths, shutters, washbasins and private sanitation. Settlements need wells/cisterns, drainage, bathhouses and plausible waste removal. Civic gravity-fed water can coexist with buckets carried home.

That gives work and relationships visible causes: someone fetches water, shares an oven, washes linen, tends a neighbour. Existing lamplighting remains meaningful.

Unbinding can let repairs finish, knowledge circulate and better services spread. It should not automatically invent an electrical grid. Electricity is possible as a deliberate alternative premise, but no card requires industrialisation. Sparse institutional absurdities serve satire better than ubiquitous modern appliances.

**Risk:** comfort becoming universal luxury, or sanitation becoming gross-out comedy. **Canon changes:** world should own a new §Material life and technology; art-audio owns its appearance; npc-system owns behaviour. **TBD:** household versus public conveniences and how visibly sanitation is represented.

**Q6. Build it, but recognise that believable bodies and coherent writing are the hard work.**

[GDD §Iteration clause](/home/betty/Projects/tarrock/docs/GDD.md:86) says “things ship later instead.” More time permits iteration; it does not automatically supply animation judgement.

Extend the existing “Bodies plus tools, never bodies times tools” principle into **3D civilian activity rigs**. [art-bible §Pose families](/home/betty/Projects/tarrock/docs/design/art-bible.md:222) Share locomotion, carrying, sitting, eating, washing and tool actions; use sockets, contact IK and body-specific adjustments. Entering a chair, placing a bowl and interrupted work need particular care. Procedural motion helps contacts and variation; physics helps secondary movement. Learned motion remains an experiment until it survives props, varied bodies, interruptions and repeatable playback.

Cardspeak avoids recording every line, not writing it. “Text plus short vocal murmurs” still implies thousands of reviewed, localized lines across regions. [art-audio §VO](/home/betty/Projects/tarrock/docs/design/art-audio.md:339) Preserve the five-minute no-repeat target, contextual truth and conversational silence.

My lessons from shipped games:

- **[Majora’s Mask](https://iwataasks.nintendo.com/interviews/3ds/majoras-mask-3d/0/0/):** learnable recurrence makes people memorable; Tarrock cannot rely on resetting their consequences.
- **[Gothic](https://gothicarchive.org/postrelease/interviews/MikeHoge_30_12_2020.html):** routines depend on usable places and props; Hoge confirms moved/destroyed furniture could break them.
- **[Ultima VII](https://ultimacodex.com/interviews/we-wanted-the-game-to-last-forever-an-interview-with-raymond-benson/) and [Stardew Valley](https://www.stardewvalley.net/about/):** characterful writing, schedules and personal scenes carry attachment; behaviour alone is insufficient.
- **[RDR2](https://gdconf.com/article/hoof-it-to-gdc-and-see-how-red-dead-redemption-2-s-horses-were-brought-to-life/):** its horse work demonstrates coordinated animation and gameplay craft. Convincing embodiment is a discipline.
- **Oblivion:** Pagliarulo’s [reported explanation](https://gamesbeat.com/dimming-the-radiant-ai-in-oblivion/) identifies quest-breaking autonomy. Restraining destructive behaviour is justified; the folklore that the entire system was simply removed is misleading.
- **[Dwarf Fortress](https://www.bay12games.com/dwarves/features.html) and [RimWorld](https://rimworldgame.com/):** persistent relationships generate stories, but cascading disaster serves their design more readily than Tarrock’s.
- **[Kingdom Come](https://gdcvault.com/play/1035718/):** distant routines and AI detail levels work; their substantial engineering is not proof of affordability on this target.

On Intel iGPU, profile animation, skinning, shadows, navigation and interiors alongside CPU simulation. Hourly records are unlikely to be the principal graphics cost. Proposed acceptance target: stable 30 fps on a specifically named minimum laptop.

**Canon changes:** art-bible §Animation, technical §Performance/Testing, npc-system §Dialogue volume. **TBD:** measured budgets and animation pipeline. Bots can expose contradictions; the director must judge whether the resulting life feels human.

**Q7. Require visible causality, persistence and recovery—not merely fifty moving dots.**

The prototype must let the director follow an arbitrary person at normal speed, hide the inspector, and still understand their household, work and relationships.

**Pass criteria:**

- Bound repetition is recognisable; individual releases produce their particular freedoms and costs.
- Meals, work and visits involve actual places, partners and resources.
- A missed wedding leaves changed relationships; a move changes future routines.
- Booking conflicts and blocked routes resolve visibly without teleportation or lost quest threads.
- Inspector explains choices, rejected alternatives, commitments, knowledge and event causes.
- Identical inputs yield identical consequential state through continuous play, fast-forward, save/load and changing observation distance.
- Across, provisionally, **100 seeds × 42 days**: no duplicate people, resource double-bookings, orphaned households, prohibited deaths, Pip threats or contradictory barks.
- Watching a square for five minutes produces neither exact bark repeats nor incessant chatter.

**Fail criteria:** constant task switching, everybody synchronising, events existing only in a log, unexplained relationships, offscreen resets, or a town that requires the Fool to keep functioning.

**Risk:** a browser success being mistaken for production proof. A Unity household scene must separately demonstrate eating, sitting, carrying, interruptions and crowd performance.

**Canon changes:** technical §Testing and npc-system §Acceptance criteria. **TBD:** director-approved thresholds for event frequency and quiet time.

For the director: yes, give them lives. Give each person somewhere to belong, reasons to act, and changes that remain when you leave. Let each card release something particular in those lives. The difficult part is making those reasons visible in bodies and conversations while preserving the story through interference. The village succeeds when you remember somebody’s small trouble after closing the inspector—and care what happens when you return.