# NPC System — SSOT

Owns: the system that makes the ambient population feel lively, dialogue-rich, and
aware — bark layering, named-NPC memory, rumor propagation, how people meet the Fool's
menace and what deeds they remember, and the people simulation: how ordinary people
spend their days, age, are born and die, how they look alike and differ (likeness),
and how many there are.
`characters.md` owns *who* NPCs are (the Fool, Pip, the Arcana, suit-cultures, Courts,
recurring named NPCs); this document owns *how* the population behaves and talks around
them. World-state facts, the world-state matrix, `READING_ORDER`, and act thresholds are
owned by [`world.md`](world.md); act tone and the Fool's Reading's meaning by
[`narrative.md`](narrative.md); Renown's tiers and deed-reactions by
[`progression.md`](progression.md); the bound/unbound art-direction rule and the VO plan
(barks as text + cardspeak murmur) by [`art-audio.md`](art-audio.md); runtime data shapes
by [`technical.md`](technical.md).

## The pillar

**NPCs are aware.** A director-level pillar: wherever possible, an NPC line should
reflect the current state of the world — what has been unbound, in what order, what the
player chose, who the player is to this suit. A canned line that ignores a transformed
world (a Bower farmer still lamenting a famine `WS_EMPRESS_UNBOUND` already ended, a
Bastion guard still enforcing a curfew that lifted three unbindings ago) is a **bug**,
not flavor — treat it exactly as a broken quest trigger would be treated.

This doc exists to make that pillar affordable: a layered bark system that lets writers
aim specificity at the moments that earn it, and fall back gracefully everywhere else,
rather than hand-authoring bespoke lines for every NPC × world-state combination.

## Bark layers

A bark request (an NPC about to greet, comment, or idle-chatter near the Fool) is
resolved against seven pools, evaluated **most-specific-first**. The highest layer that
still has an unspent line for this NPC/context wins; if it's exhausted, evaluation falls
through to the next layer down. This is the entire selection algorithm — no weighting,
no randomness across layers, so writers can always predict which layer a given moment
will draw from.

| Layer | Pool | Queries | Owned/authored by |
|---|---|---|---|
| 1 (most specific) | **Quest-scripted lines** | Active quest state, dialogue graph node | The owning quest doc |
| 2 | **Sequence barks** | `READING_ORDER` (the Fool's Reading) for notable motifs | Region/quest docs, seeded with `world.md` §The Fool's Reading's starter motifs |
| 3 | **World-state barks** | `WS_*` flag combinations local to the region | Each region's quest/side-quest docs, keyed to `world.md`'s world-state matrix rows |
| 4 | **Act-state pools** | `ACT_I` / `ACT_II` / `ACT_III`, `CONFESSED` | Region docs, per `narrative.md` §Act structure |
| 5 | **Standing: role and Renown greetings** | A Calling the Fool has practiced or is dressed for (role-recognition), then Renown tier for the Fool's standing suit, suit-culture speech habits | `callings.md` rules 4–5, `progression.md` §Renown tiers, `characters.md` suit-culture table |
| 6 | **Time/weather ambient** | Day/night and season *here* (the sky query), storms | Region docs — pool only exists where `WS_SUN_UNBOUND` (day/night), `WS_DEATH_UNBOUND` (seasons) or `WS_TOWER_UNBOUND` (storm rotation) has fired |
| 7 (fallback) | **Generic suit-culture baseline** | Suit only | Authored once per suit, always available |

Notes on the ordering:

- Layers 1–4 are all forms of "does this line know something specific just happened or
  is specifically true right now"; layers 5–7 are forms of "who is this NPC, in
  general." The pillar is enforced by putting world-awareness *above* identity in
  priority — a world-state bark should interrupt a generic greeting, never the reverse.
- **Within layer 5, role-recognition is asked before the Renown-tier greeting**: "back at
  the shelves, librarian" outranks "welcome, stranger" — but never a world-state or act line. That is
  the placement `callings.md` asks for (above Renown greetings, below world-state barks)
  without a layer of its own: a role is a kind of standing. Role lines are gated on
  shifts worked at that Calling or on wearing its outfit off-duty; the thresholds are
  `callings.md`'s.
- Layer 6 is **not evaluable at all** until its prerequisite unbinding fires — before
  `WS_SUN_UNBOUND` a region's sun is held at one hour (`world.md` §Time: the clock runs,
  the light does not), so there is nothing for a time-of-day pool to query; before
  `WS_DEATH_UNBOUND` there are no seasons; before `WS_TOWER_UNBOUND`, no storm rotation
  exists. Region docs omit layer 6 entirely until then rather than authoring dead pools.
  Once a band exists, **which line plays reads the sky query at the NPC's place**
  (`world.md` §Time), never the flag: after the Sun it is midnight at the Mirrormarsh
  while it is noon in the Noonlands, and the year's first season is spring in the north
  and autumn in the south.
- **Weather before the Sun.** Weather blows in bound regions from the first hour
  (`world.md` §What the Stall holds, §The world underneath), but layer 6 still opens only
  on the unbindings above. **TBD:** whether non-storm weather lines exist before them,
  and whether a tableau's held people ever remark on the weather.
- **Weather extremes** change how people treat the Fool (`combat.md` §Weather and the
  body: no damage, no meter); which pool carries those lines is **TBD**.
- **Repeats decay.** Each pool tracks recently-spent lines per NPC (or per ambient
  context, for Minors sharing a pool — see below) and excludes them from the next few
  picks. An NPC should not say the same "aware" line twice in a row; a deep-enough pool
  (see Dialogue volume, below) makes this cheap rather than requiring bespoke
  no-repeat logic per line.
- A pool with zero unspent, non-decayed lines falls through immediately — there is no
  stall or default silence line; the next layer down always has content, because layer 7
  is mandatory and evergreen.

## Named vs. ambient NPCs

| | Named NPCs | Ambient Minors |
|---|---|---|
| Who | `characters.md` recurring cast + quest-promoted NPCs (an ambient Minor a quest gives a name and arc to) | The rest of the population |
| Memory | Persistent, per-NPC: a small flag set recording notable dealings with the Fool (helped/wronged them, quest outcomes that touched them, whether they've met the Fool at all) | Only the deeds they suffered or saw (§Menace and the watch); otherwise none per-individual; share suit/region pools |
| Dialogue | Full interactive choice-dialogue, quest template format (`quests/TEMPLATE.md`'s Choice Dialog blocks) | Bark-only — no dialogue trees |
| Identity read | By name and characterization | By **visible suit, and Court rank where they have one** (dress, insignia, bearing per `characters.md`'s suit-culture and Courts tables) — the crowd reads as a structured society, not palette-swapped extras, even with no name attached |

A named NPC's memory flags feed layer 1–2 barks the same way quest state does: "you're
the one who [did the thing]" is a layer-1-adjacent line gated on the NPC's own flag set,
not on global world-state. A workplace's named NPCs remember the Fool's shifts the same
way (`callings.md` rule 4): workplace-memory lines are ordinary per-NPC memory flags, not
a second memory. This is the one place the bark system reads state narrower
than the world-state matrix — scoped deliberately, since it's per-NPC save data, not a
`WS_*` flag (see `technical.md` §Save system).

**Before and after** (director ruling, 2026-11-21). A named NPC's memory keeps *order*,
not only facts: it records when the Fool first met them (the day, and the Reading's
length at the time), so it can be compared with every deed they have since heard of,
whether through their own quest, rumor propagation, or world-state. Wherever it changes
what they would say, their dialogue reads one of three ways:

- **Never met:** a stranger who has heard of the Fool.
- **Met before the deed:** a reunion. They knew the Fool before, and now they have heard.
- **Met after:** they knew of the deed when they met.

Leaving and coming back counts too: an NPC the Fool walked away from mid-encounter
greets the return as a return. The Arcana are named NPCs for this rule; the Dancer
remembers a Fool who crossed the wreath and left unfought (MQ21). This is a writing
obligation only where the difference is real. Quests mark these as `[If …]` variants
keyed to that NPC's own memory, the same convention as `[If WS_…]` variants
([`quests/TEMPLATE.md`](../quests/TEMPLATE.md)).

The same memory keeps **witnessed or heard** (director ruling, 2026-11-23): for a change
the world went through (a release's aftermath, a climate event, another NPC's life beat),
whether the Fool was there for it. A Fool who saw the ice go is remembered as having
seen it; one who was away is told about it.

**Life beats** (director ruling, 2026-11-23). A named NPC's life goes on after the Fool
has passed through, in a few authored beats (new work, a wedding, a changed household, a
death the owning quest scripts) that come due at a release's aftermath stages, days 3,
15 and 40 after it (`world.md` §Time as reward). A beat happens whether or not the Fool
is there, and the next meeting reads it through the before/after and witnessed-or-heard
memory. A named NPC's death stays scripted by its owning quest (ambient people's ageing
and deaths are §Ambient lives'), and no named NPC's thread is lost because the Fool was
away; a beat that ends a life leaves the thread somewhere
to go on (a grave to visit, a relative, a letter). How many NPCs carry beats, and whether
a beat counts from Death's release or from the release of the NPC's own region, are
**TBD**.

## "The world talks about you": rumor propagation

Deeds don't announce themselves only where they happened. Completing a main quest seeds
a rumor bark pool that spreads outward on a delay, so news reads as *traveling* rather
than teleporting:

1. **Adjacent regions first** — per `world.md` §Layout's adjacency (strained by the grown land: **TBD** there), the regions bordering
   the quest's home region gain rumor barks after a short in-game-time delay (hours, not
   seconds — long enough that a player who fast-travels immediately still beats the
   news).
2. **World-wide after a longer delay** — every region's generic rumor layer picks up a
   version of the same event once enough in-game time has passed, phrased through that
   region's own suit-culture voice (a Coins town hears it as a transaction footnote; a
   Cups town hears it as an emotional retelling).
3. Rumor lines slot into **layer 3** (they are a `WS_*`-fired pool like any other) —
   they are not a separate layer, just a delayed-activation delta on the same mechanism.

## Menace and the watch

The Fool can never hurt a person ([`combat.md`](combat.md) §Ordinary people), but can
frighten one, rob one, or break their work. This section owns how people meet that and
what they remember of it.

- **Brandishing.** A person the Fool raises the staff at, or casts a Trump at, cowers,
  backs off, shouts or flees, each by their suit and rank. Which reaction each suit and
  rank gives is **TBD**; it is written from the suit-culture and Courts tables in
  [`characters.md`](characters.md).
- **Deeds.** Menacing a person, a theft that is found out, breaking someone's work, and
  cruelty to an animal that someone sees are **deeds**. The person wronged and anyone
  who saw it remember the deed: who did it, what, and when. A theft nobody saw counts
  once it is found out. Whether a looped person keeps a deed once the loop comes round
  again is **TBD**. For a named NPC the deed is one more dealing their memory
  already keeps (§Named vs. ambient NPCs). How long a deed is remembered, and whether
  amends clear it, are **TBD**.
- **Rumour.** A deed travels as rumour from the people who saw it (§"The world talks
  about you"); a deed nobody saw goes nowhere. How far and how fast it travels, and
  which bark layer carries deed lines, are **TBD**.
- **Renown.** Each deed moves per-suit Renown ([`progression.md`](progression.md)
  §Renown; the values are **TBD**).
- **The watch.** Menacing brings the watch. The watch never fights the Fool and never
  hurts anyone, and no generated person-on-person event is violent: the people
  simulation never makes one person hurt another. What the watch does instead, and which
  places keep one, are **TBD** (candidates, none ruled: it follows the Fool, warns them,
  sees them out of town, or shuts a gate to them for a clock day).

## Daily life: real lives

Ordinary people live real lives, kept by **the people simulation** (director rulings,
2026-12-02, narrowed 2026-12-05 and 2026-12-07). Lives return two ways: an unbinding
frees its region's people, and each Arcanum freed adds a verb of life worldwide
([`world.md`](world.md) §World-state matrix, where a verb of life is defined). Until
then:

- **The looped hold their routines.** Only the people in a tableau or bound up with it
  are looped ([`world.md`](world.md) §What the Stall holds, Loops). They hold
  tableau-still routines, their part of the held act on a short, unvarying loop, while
  the wind and weather move around them. The held routine **is** the fiction. A player
  who has learned to recognise a loop can tip people off to seek the office holding it;
  what that does in play is **TBD**.
- **Everyone else lives a constrained life.** The rest of a bound region's people live
  around the held act: they work, eat, trade, tend their beasts, travel and keep house,
  as people have all through the Stall, and pass on what they learn by word of mouth (a
  remedy among it: [`world.md`](world.md) §How people live). The Stall constrains them (the life hold, the
  held hour, the act they live round); it does not stop them.
- **How a life is planned is TBD** at the village prototype: what the people simulation
  keeps for each person and household, and how a day is paced under a held hour, before
  the Sun gives it light to follow. The parts of a day that follow the light (time
  bands) read the *sky query at the person's place*, never the clock, and exist only
  once `WS_SUN_UNBOUND` has fired; after it each place keeps its own hour
  ([`world.md`](world.md) §Time).
- **Authored awareness wins.** The old rule's reason stands: emergent noise must never
  fight authored awareness, because a person wandering somewhere unscripted can't be
  standing where their aware line lands. Every person keeps **anchors** (home, work, a
  gathering place: market, tavern, chapel, whatever fits the region), and where a quest,
  a named NPC's life beat or an aware line needs a person, the authored placement wins
  over the simulation.
- **Releases change lives the simulation already runs**, keyed to the world-state
  matrix: festivals (`WS_HIEROPHANT_UNBOUND` weddings, Act III "last days" content per
  `narrative.md`), funerals (§Ambient lives), caravans on the Longroad (`WS_CHARIOT_UNBOUND`
  trade traffic), petty-crime events (`WS_EMPEROR_UNBOUND`). Each is a change to lives
  plus its bark pool delta. Whether a worldwide verb reaches the unlooped people of a
  region still held is **TBD** ([`world.md`](world.md) §World-state matrix).
- **People talk aboard a passage** (`combat.md` §Passage): carters, ferry hands and
  fellow passengers have something to say on the way; which pool their lines draw on is
  **TBD**.
- Who each person is and where their anchors stand are definition data (see
  `technical.md`'s `NPCProfile`); what their life has come to is saved state
  (`technical.md` §Save system). This doc fixes the *shape* of a life, not the
  per-region content.

**Superseded 2026-12-02 (kept for the record).** Until then this section ruled "light
schedules, not a sim": NPCs ran anchor-point schedules on a simple time-of-day loop that
began only once `WS_SUN_UNBOUND` gave the world a day to schedule against, every
bound-region NPC held a tableau-still routine, and unbound regions gained schedule
variety as anchor-schedule variants, "not a new simulation layer". Its reason was that a
full, Radiant-AI-style sim generates emergent noise that fights authored awareness. The
director reversed the rule on 2026-12-02 (real lives) and narrowed who is looped on
2026-12-05; the reason stands, above.

## Ambient lives (ageing, births and deaths)

While Death is bound no person ages, is born or dies ([`world.md`](world.md) §What the
Stall holds: the life hold, side by side). Once `WS_DEATH_UNBOUND` has fired (its row in
the world-state matrix):

- **Ageing.** Persons age again, office creatures as persons do
  ([`characters.md`](characters.md) §Office creatures); Pip never does. Whether a person still
  in a bound office's tableau ages before that office's release is **TBD** (Aurel does
  not: `arcana.md` §XIX). How fast anyone visibly ages is **TBD**.
- **Births.** Pregnancies held since the Stall come to term. New conceptions among
  persons need `WS_EMPRESS_UNBOUND` as well, in either order (the Empress's verb of
  life). Gestation and the birth rate are **TBD**. No birth is shown: the scene cuts
  before it. A child's looks come from its two parents (§Likeness).
- **One birth story.** The game tells one woman's story of a birth, warmly: never body
  horror, never a joke at her expense. Her name, her region and the quest that tells it
  are **TBD**.
- **Named deaths** stay scripted by their owning quests (§Named vs. ambient NPCs, Life
  beats).
- **Ambient elders may die**, gently and off screen, for the Fool to discover later. Apart
  from the Stillmarsh's waiting, whose passing is the `WS_DEATH_UNBOUND` row's and
  MQ13's, no other ambient person dies, and no ambient elder's death plays in front of
  the player. Each is
  followed by a funeral, an ambient event, and leaves its aftermath to find
  ([`world.md`](world.md) §Time as reward). Deaths are rationed; the ration is **TBD**.
  Whether inheritance resumes is **TBD**.
- The village prototype's deaths are not yet elder-only and off screen; this section
  wins over it.

## Likeness (how people look alike and differ)

People differ, and the differences hold (director ruling, 2026-12-30). Every person has
a **likeness**: the inherited part of how they look, body and face. Dress, insignia and
bearing are not part of it; those belong to suit and rank (§Named vs. ambient NPCs,
Identity read).

- **One shared body.** Every human person is the same model, shaped by their likeness;
  nobody ambient is modelled by hand. The production rule and the data are
  [`art-bible.md`](art-bible.md) §Characters and [`technical.md`](technical.md)'s
  `NPCProfile`.
- **What a likeness covers.** The body: height and frame, how much fat a person
  carries and where it sits (belly; in grown women also breast, hip and buttock),
  how much muscle. The face: cheeks, nose, mouth, ears. The full list of traits, how
  far each may range, and whether colouring (skin, hair, eyes) is inherited the same
  way are **TBD** at the character-art direction pass (`art-bible.md` §Characters,
  Proportions).
- **Grown bodies only.** A trait that belongs to a grown body shows only on an adult;
  a child or a youth carries the trait unseen until grown. The age it shows from is
  **TBD** (the director's modelling rule puts it in the early twenties).
- **It holds for the whole playthrough.** A person looks the same at every meeting.
  Ambient people's likenesses are grown from that playthrough's seed, as the land is
  ([`world.md`](world.md) §Layout), so the same seed gives the same people and another
  playthrough gives others. Whether and how ageing changes what a likeness shows is
  §Ambient lives' open question on visible ageing.
- **It is inherited.** A person carries two copies of every trait, one from each
  parent, and shows what the two make together. A child takes one copy of each trait
  from each parent, so kin resemble each other without matching. Which traits blend
  and which follow a stronger-and-weaker rule, and how far a child may drift from its
  parents, are **TBD**.
- **Parents can always be found.** From any person, the likenesses of the parents can
  be produced: each parent holds one of the person's two copies and one copy of their
  own. Nobody has been born or has died since the Stall (the life hold), so a
  parent is either still alive when the journey begins or died before the Stall. A parent produced
  this way must agree with any kin the person already has (a brother and sister share
  both parents; a parent met twice is the same person). How far back kin are kept, and
  how many of the starting population are placed in households of kin, are **TBD**
  with how a life is planned (§Daily life).
- **Children born in play** (§Ambient lives, Births) take their likeness from their two
  parents by the same rule.
- **Likeness never marks suit or rank.** A suit-culture is read by dress and speech
  ([`characters.md`](characters.md) §The Minors: suit-cultures), never by the body.
  Whether a region's people lean toward some traits (a family look to a valley, say)
  is **TBD**.
- **Named people have likenesses too** (director ruling, 2026-12-30). A named NPC, and
  any Arcanum who is human once unbound (the person whose name returns:
  [`arcana.md`](arcana.md)), is made on the shared body with a likeness like anyone
  else, so named kin (the Hallows' and the Loaches' four generations) and an ambient
  person's named relative resemble each other by the same rule. What their owning doc
  says of their looks is set by hand and holds in every playthrough; whether the rest
  of a named person's likeness is fixed or grown from the seed is **TBD**.
- **The otherworldly are authored pieces.** A bound office's form, and any Arcanum or
  creature that is not human in shape, is a set piece made by hand and has no
  likeness. Which of them count is their owners' to say
  ([`arcana.md`](arcana.md), [`characters.md`](characters.md)). Whether the seed
  varies such a piece's style from one playthrough to the next, so that it too is
  that playthrough's own, is **TBD** (the director is open to it).
- **The Fool** is the player's choice ([`characters.md`](characters.md) §The Fool,
  Appearance). Whether the Fool's bodies are shaped from the same traits is **TBD**
  there. Office creatures and Pip have no likeness in this sense; they look as
  `characters.md` says.

## Population

The Spread starts with **10,000 people** (director ruling, 2026-12-03), and the people
simulation is stress-tested at **20,000** ([`technical.md`](technical.md) §Testing
(Godot), §Testing). How they are spread across regions and settlements is **TBD** at the
greybox.

## Dialogue volume and pool-size targets

Every **named** NPC gets full interactive choice-dialogue per the quest script template
(`quests/TEMPLATE.md`). Every **ambient** NPC is bark-only, but the pools must run deep:
the target is that a player standing in a town square for five minutes hears no exact
repeat. Proposed pool sizes below are **tuning targets**, not locked numbers — set for
real once a region is greyboxed and its NPC density is known.

| Layer | Target unique lines (per region, per suit present) | Tuning note |
|---|---|---|
| 1. Quest-scripted | As needed by the quest | Owned entirely by quest docs; not sized here |
| 2. Sequence (READING_ORDER) | 3–6 motif lines per region | Most regions won't hit every motif; a handful covers the likely ones |
| 3. World-state deltas | 4–8 lines per relevant `WS_*` flag | Scales with how many flags plausibly touch that region |
| 4. Act-state | 6–10 lines per act (×4 for `ACT_I/II/III` + `CONFESSED`) | The steady backbone of variety — largest deliberate investment |
| 5. Standing (role + Renown/suit greeting) | 3–5 lines per Renown tier (×5 tiers), plus 3–5 role lines per Calling present | Per suit present in the region; role lines only for the region's own Calling(s) |
| 6. Time/weather | 4–6 lines per time band / weather state | Only once its prerequisite unbinding fires |
| 7. Generic suit baseline | 10+ lines, authored once per suit, reused everywhere | The evergreen floor; never region-specific |

At a rough town-square encounter rate, layers 3–5 alone comfortably clear a five-minute
no-repeat target once a region has two or three unbound world-states active; layer 4's
volume is what carries early-game regions before much world-state has fired.

## Aware-of-Pip

Per `characters.md` §Pip: the Stillmarsh's NPCs bow to Pip on sight, instinctively and
without explanation — this is canon and scripted, not a bark. Elsewhere, ambient pools
may carry occasional Pip-directed lines (a Court NPC greeting the dog before the Fool, a
child NPC begging to pet him) as texture, scattered lightly rather than universally —
Pip is a recurring wonder, not a second protagonist NPCs address by default. NPCs may
speak to or about Pip in any bark layer; **Pip never answers**, in dialogue or bark —
that silence is the character rule (`characters.md` §Pip) and the bark system must never
manufacture a line that breaks it.

## Reactivity guardrail: awareness never lectures

An "aware" line is never exposition and never a status readout. It references what's
changed **sideways, in-character** — the way a person actually talks about their own
transformed world, not the way a patch-notes summary would. See `world.md` §The Fool's
Reading for the register ("first true night in three hundred years, and not one star in it. Got
them later, mind." — not "Sun unbound before Star detected"). Per `narrative.md`'s tone
bar: dry, warm, storybook-British, never the game winking through an NPC's mouth. A bark
that could be mistaken for a tooltip has failed, regardless of how "aware" it is.

## Consistency note

This document owns the **system**: the seven layers, their evaluation order, the
named/ambient split, rumor propagation, the shape of the people simulation (daily
life, ambient lives, population), and the rules of likeness. It owns **no line of
dialogue and no specific pool**. Bark content is authored per-region in each region's
quest and side-quest docs (as bark-set sections, per `quests/TEMPLATE.md`), and,
eventually, in a dedicated `barks/` content folder once volume outgrows quest docs.
Writers adding a bark pool cite this doc's layer number and the `world.md` /
`narrative.md` / `progression.md` facts the pool depends on, the same way quests cite
`Consistency references`.

## Open questions (TBD)

- Exact in-game-time delay windows for rumor propagation (adjacent-region vs.
  world-wide) — a pacing number to tune once a real playthrough timeline exists, not a
  docs-phase decision.
- Whether named-NPC memory flags ever surface in the Almanack directly (a "people you've
  met" page) or stay purely internal to dialogue/bark gating — an UI-scope question for
  `art-audio.md`, not this doc.
- Final per-region pool-size numbers (table above) — tuning targets only until regions
  are greyboxed.
- Likeness (§Likeness): the trait list and each trait's range; whether colouring is
  inherited; which traits blend; drift; the age grown-body traits show from; how far
  back kin are kept and how the starting population is placed in households;
  regional leanings; how much of a named person's likeness is fixed; whether the seed
  styles the otherworldly set pieces; and whether one
  set of movement shapes can serve every body or heavier and slighter bodies need
  their own (a production question, measured at the character prototype).
