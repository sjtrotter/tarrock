# Council r12, Fable seat: giving the people real lives

Read-only review of the working tree; nothing edited. Judgement calls are marked **[J]**.

## Q1. Reverse "light schedules, not a sim"?

**Recommendation: rewrite the rule, keep its reason.** Retitle `npc-system.md` §Daily life to "held loops, then lives" and adopt *planned lives*, not a Radiant-style sim. The rule's stated reason is narrow: "an NPC wandering somewhere unscripted can't be standing where their aware line lands." Appointments answer that, provided the plan is the truth and nothing unplanned can move a person.

**Card defence.** It holds. "The Stall is the World reversed, incompletion, so what stopped is the ending, not the breath" (`world.md` §What the Stall holds). A life is an act that can finish, so lives returning on unbinding is the same rule applied to people.

**Three collisions the lead's proposal does not yet handle:**

1. **Life verbs are world-wide; loops are regional.** The matrix puts weddings "in every settled region", crime "world-wide", and "NPCs can die" world-wide. So a life has two keys **[J]**: the region's own unbinding frees the *loop* (choice returns), and each Arcanum frees a *verb* everywhere. Inside a still-bound region a freed verb appears only as a variant of the held loop. This needs a director ruling, because canon also says "A thing is held because it is in the act, never because it stands in a bound region", and whether ordinary people are in the act is still TBD there.
2. **Canon gives no daily loop before the Sun.** Schedules begin "once `WS_SUN_UNBOUND` hands the sun to the clock", and the Sun can go 19th. Proposal **[J]**: in an unbound region before the Sun, people keep the clock by bells and habit, sleeping in shifts under a light that never moves. The Sun then gives everyone the same day, which is card-true.
3. **Lives break layer 5's rule** that the people are looks, "never where canon says they are", and the layers' "pure functions" rule. See Q2.

**Card-true verbs [J], extending the matrix:**

| Arcanum | Verb freed |
|---|---|
| Magician | leisure that is not performance |
| Priestess | dreams (canon), privacy, secrets |
| Empress | plenty, meals, births (with Death) |
| Emperor | free movement, crime (canon), changing house or master |
| Hierophant | weddings and festivals (canon) |
| Lovers | courtship as a choice |
| Chariot | travel, trade, moving between regions |
| Strength | animals in daily life |
| Hermit | the lost come home (canon) |
| Fortune | windfalls and reversals |
| Justice | disputes that end (canon) |
| Hanged Man | worry eases (canon) |
| Death | ageing, dying, the year |
| Temperance | recovery from illness |
| Devil | debts and vices released, and relapse (canon) |
| Tower | sudden loss, storms |
| Star | hopes, wishes |
| Moon | night fears end |
| Sun | the shared day |
| Judgement | goodbyes (canon) |

**Canon changes:** `npc-system.md` §Daily life (rewrite, keep the Radiant sentence as the reason); `world.md` matrix (add verb effects per row; no new flags); `GLOSSARY.md` (new terms).
**TBD:** verbs inside bound regions; sleep before the Sun.

## Q2. What is a life?

**Recommendation: schedules with choice, where the plan is the truth.**

- **Three tiers [J].** *Named* (authored, as now). *Residents* (new term): persistent generated people with a household, home, work and ties, bark-only. *Passers-by* (caravans, pilgrims): pure functions of seed, place and time, no state.
- **A resident tracks:**
  - suit, rank, household, home, workplace and Calling role;
  - a purse band (not an economy);
  - three to six ties (kin, friend, rival, sweetheart);
  - mood;
  - four needs (rest, food, company, purpose);
  - arc stage;
  - a ring of the last 16 life events.
- **Memory of the Fool:** none per resident, as canon says ("None per-individual"), until a quest promotes them.
- **Choosing.** A day template of slots per role (sleep, work, meals, free). Only free slots are chosen, by a small utility over needs, ties, weather and local sky. No goal planner. Goal planning is what produced Oblivion's murders.
- **Coarse and fine.** Once per game day, a *day roll* builds each person's plan from seed, person, day, world-state, bookings and saved slow state. Slow state changes only at the day roll. Within the day, position is a pure function of plan and time.
  - Far: evaluate the plan.
  - Middle: a dot on the path.
  - Near: a body acts the plan.
  - Acting may only deviate by lateness, which the plan absorbs. Consistency is then by construction, and this keeps layer 5's "data, acted out only when near".
  - The brief's hourly update becomes hourly evaluation, not hourly mutation.
- **Population [J].** 40–150 residents per region across 22 regions, so roughly 1,500–2,500, plus named cast. A sphere of R = 8–12 km has 4πR² ≈ 804–1,810 km² in total, so this is thin outside settlements. That is correct for a storybook world.
- **Saves.** Per resident, slow state plus event ring is about 300 bytes of JSON. 2,500 × 300 B ≈ 750 KB. Today's plan is recomputed, never saved. Bookings and deviations are saved.
- **Tests.** Put the life core in `Tarrock.Shared`.
  - Mandatory EditMode surface: a region built cold equals the same region watched through (canon's own tile test).
  - Rest catch-up equals stepping.
  - Golden vectors per seed.
  - Soak: 1,000 seeds × 400 days headless.

**Risks.** A pure-plan design cannot make surprises between people mid-day. I accept that; surprises come from the day roll.
**Canon changes:** `technical.md` §The world in layers (layer 5 wording; determinism now "seed plus saved slow state"), `NPCProfile`, §Save system, §Testing.
**Flag:** layer 5 cites `characters.md` "for schedules", but `characters.md` has no schedules section.

## Q3. Appointments and awareness

**Recommendation: bookings plus a cast lock plus a closed event vocabulary.**

- **Booking** = person (or role-filler), place, window, priority, owner, fallback.
  - Recurring bookings are made at the day roll.
  - Quest bookings are made the moment the quest state is entered.
  - Aftermath beats are booked from the release stamp (days 3, 15, 40).
- **Priority:** main quest > named life beat > side quest > ambient. One owner at a time. The loser takes its authored fallback (a stand-in, or the scene waits). Order-independence means overlaps cannot be linted away in docs, so runtime arbitration is required, and quests should declare a `books:` list in frontmatter.
- **Far away.** A booked person out of sight is simply placed. In sight, they walk. Never pop in view.
- **Bind to the person where possible, not the place.** A scene that can play "wherever she is" needs no booking.
- **Cast lock.** Anyone a live or future quest names cannot be moved, married off, bereaved or ended by a generated arc. Generated arcs draw only on residents.
- **Fool interference.** `combat.md` says nothing about striking ordinary people; this needs a ruling. Proposal **[J]**: the Bindle never lands on a person. A blocked person is late, never rerouted into nonsense.
- **Barks.** The seven layers key on state, not position, so most survive untouched. Add:
  - **Life barks** as a new layer between 4 and 5 (own household's event, current activity) **[J]**. This amends "This is the entire selection algorithm".
  - A **mood filter** on every pool, so nobody in mourning says a cheerful baseline line. The pillar extends: a line that ignores the speaker's own life is the same bug.
- **The anti-noise rule:** an event type with no bark pool and no visible trace cannot be generated. Nothing may happen that nobody can speak about.
- **Protections.**
  - No life, crime or animal event may target Pip; people only pet him or bow to him ("the game never threatens him for drama").
  - Generated crime is theft and mischief, never violence against a person.
  - Deaths stay "scripted only".

**TBD:** rumour delay for resident events; whether residents carry a single "met the Fool" bit.

## Q4. Arcs over time

- **Days, checked.** A day is 24 real minutes, or 0.4 h.

  | Play length | Clock days from play alone |
  |---|---|
  | 12 h | 30 |
  | 20 h | 50 |
  | 30 h | 75 |
  | 100 h (a Calling-liver) | 250 |

  Rests add days and held encounter clocks subtract a little. Plan for **40–120 days** on a main journey, and unbounded under the Refusal. The day-40 stage therefore lands inside most playthroughs but not in a 12-hour sprint, which is fine: "Time spent is rewarded and never required."
- **While Death is bound:** no ageing, no births, no deaths, and illness neither worsens nor mends (Old Sallow is "nearly done dying"). Children have been children for 300 years.
- **After Death:** keep "no systemic aging sim". The year's length is not set anywhere I found; at any plausible length, ageing is invisible across 40–120 days. Ambient funerals draw from an authored list of the long-dying, not from a mortality roll.
- **Arcs in [J]:**
  - courtship;
  - weddings (after Hierophant);
  - moving house or work;
  - quarrel and mending (after Justice);
  - illness and recovery;
  - the long-dying's deaths;
  - a few authored births (after Death and Empress).
- **Arcs out:** violence, child death, abuse, ruin without a way back.
- **Act III:** arcs hurry to finish. That is "last days: festivals, goodbyes, debts settled", driven by one weight.
- **Note:** item 4 of the proposal is already canon for named NPCs (§Named vs. ambient, "Life beats", 2026-11-23). Only the residents' arcs are new.

**Canon changes:** `npc-system.md` life beats (extend to residents); `world.md` §Time as reward.
**TBD:** the year's length; birth policy.

## Q5. Daily life and technology

**Recommendation: storybook late-medieval comfort, with completion instead of progress [J].**

- Hearths, wells and hand pumps, bathhouses, privies, candles and oil lanterns, mills, clockwork and bells.
- No electricity, no gunpowder.
- "Progress resuming" fails twice: 40–120 days is too short for invention, and the world is about to end.
- What the cards support is **finishing**: the stalled bridge, the half-roofed house, the canal. Unbound regions complete what the Stall left undone.
- Anachronism only as the Prestige's stage trickery, and inside the one-wink-per-quest rule.

**Owner:** a new `world.md` section on material culture. Suit variants link to `characters.md`; looks belong to the art docs.

## Q6. Cost for this team

- **Animation is the hard part, and the reason is specific.** Agents can generate clips and rigs but cannot feel whether a body reads as alive. The director is the only eye, so the director's review is the bottleneck, not production.
  - Mitigation: extend canon's "bodies plus tools, never bodies times tools" from the Fool to everyone.
  - One shared rig. About fifteen pose families: the nine in `art-bible.md` plus sit, lie, eat, talk, kneel, lean.
  - Hand IK to sockets, look-at, and fixtures that hide the lower body.
  - Activity sites carry the prop and the pose.
  - Reject learned motion. There is no data, and the iGPU cannot pay for it.
- **Movement.** A navmesh over a streamed globe with a floating origin is hard. Use authored lanes between sites, with local avoidance only near the Fool.
- **Dialogue [J].**
  - Life events: about 25 types × 4 suits × 3 viewpoints × 4 lines ≈ 1,200 lines.
  - Activities: about 20 × 4 suits × 3 lines = 240 lines.
  - Writing is cheap here. Top-level validation against the style guide is the cost.
- **Performance.** The sim is trivial: 2,500 people evaluated once a real minute is about 42 a second. Skinned bodies are the cost: budget 15–25 acted near the Fool, with baked or instanced bodies beyond that. Profile at M1, as canon says.
- **Testing.** Bots can prove invariants. They cannot prove "alive".
- **Shipped games.**
  - *Majora's Mask* and *Stardew Valley*: small casts, fixed timetables and authored events, and they are loved. Bound regions are Majora.
  - *Gothic*, *Ultima VII*: routines plus props go a long way.
  - *Oblivion*: goal-driven AI was cut back because people stole, killed and broke quests. That is exactly the canon's fear.
  - *RDR2*: authored at a mocap cost this team cannot pay.
  - *Kingdom Come*: schedules at a heavy scripting and QA cost.
  - *Dwarf Fortress*, *RimWorld*: needs sims make stories because the screen is the sim. In a third-person game most of a sim is unseen, so every event must leave a trace.

## Q7. The prototype

**Pass:**

1. Following one person for a week, the director can say why they did each thing, from the inspector alone.
2. Bound mode reads visibly as a loop; unbound as a week in which no two days match yet the person is recognisable.
3. 100% of bookings are kept across 1,000 seeded weeks, including under interference and double-booking.
4. Cold-versus-watched state is identical at every day roll.
5. Every life event shows a trace and has at least one line; the event log reads like village gossip, not a log file.
6. No locked person is ever touched by a generated arc.
7. Rest catch-up equals stepping.

**Fail:**

- anyone idle with no reason given;
- any event the director calls arbitrary more than once a game week;
- an "aware" line spoken by someone whose own state contradicts it;
- a pop-in;
- a day that cannot be told from the day before in unbound mode.

## Summary for the director

It is not crazy, and the fiction wants it: the Stall stopped endings, and a life is something that can end, so people getting their lives back as you unbind the world is the game's idea applied to its crowd. Do not build a free-running simulation; that is what Oblivion tried and cut. Build planned lives: each person gets a plan each morning, the plan is the truth whether you are watching or not, and quests book people ahead so nobody is ever missing from their scene. Keep the population small (a couple of thousand), keep deaths scripted, let no generated event touch Pip or a quest's cast, and allow nothing to happen that nobody can talk about. The hard part is not the simulation, which is cheap. It is animation: every activity needs a body doing it, the AI team cannot judge by eye whether a body looks alive, and you are the only one who can. Four rulings are needed from you: whether freed life-verbs show inside still-bound regions, how people keep a day before the Sun is unbound, whether the Fool can ever strike an ordinary person, and whether babies are born before the end.

**Files read:**
- /home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/council-brief-r12.md
- /home/betty/Projects/tarrock/docs/design/npc-system.md
- /home/betty/Projects/tarrock/docs/design/world.md
- /home/betty/Projects/tarrock/docs/design/technical.md
- /home/betty/Projects/tarrock/docs/design/callings.md
- /home/betty/Projects/tarrock/docs/design/characters.md
- /home/betty/Projects/tarrock/docs/design/narrative.md
- /home/betty/Projects/tarrock/docs/design/art-audio.md
- /home/betty/Projects/tarrock/docs/design/art-bible.md
- /home/betty/Projects/tarrock/docs/design/combat.md
- /home/betty/Projects/tarrock/docs/GDD.md

Not read: the r10 and r11 council replies. The globe radius is taken from the brief.
