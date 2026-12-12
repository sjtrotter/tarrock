Council round 12: giving the people real lives. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(many uncommitted doc edits). Ignore `godot/` changes. A browser prototype of a village
of lives is being built while you review; you cannot see it. Say what it must show.

## What the director asked

> "how crazy would it be to actually give all the NPCs actual lives? and actual things
> to do? like actually living their lives in the world?"

(Prompted by a video on GTA 6: NPCs there still act as set pieces for the player, then
drive off and idle.) Earlier in this run the director also asked about daily life and
technology: "electrical lights and plumbing? bathrooms? kitchens? eating? like i want
this to almost be a real sim with the themes and whatnot built in". No ruling on
technology yet. The lead's lean was real medieval comfort, with progress resuming as
regions are unbound.

The director wants candour, not encouragement. There is no time cap ("i don't care how
long it takes. i want it done right, and it needs to feel right"), so never propose a cut
to save schedule; do say what is hard for this team and why.

## The collision with canon

`docs/design/npc-system.md` §Daily life is titled **"light schedules, not a sim"** and
rejects a full simulation on purpose:

> "Explicitly not a Radiant-AI-style sim, and deliberately so: a full sim generates
> emergent noise that *fights* authored awareness — an NPC wandering somewhere
> unscripted can't be standing where their aware line lands."

It also says bound regions hold "tableau-still routines … The held routine **is** the
fiction", and that unbound regions gain schedule variety. The pillar ("NPCs are aware";
a canned line that ignores the world is a bug) is director-level.

## The lead's proposal (attack it, improve it, or replace it)

1. **Bound regions keep their held loops** (canon as is).
2. **Unbinding a region gives its people their lives back.** Lives run on needs,
   relationships, households, work (the Callings) and the sky query's hour and weather.
   The game's arc becomes the world waking up, region by region.
3. **Appointments.** Authored moments (quests, aware barks that need a body in a place,
   set pieces) book a person, a place and a time. The person's life plans around the
   booking, so nothing authored is left to chance.
4. **Named characters get authored life arcs** (a wedding, a move, a death) that play out
   whether or not the Fool is there. Ambient people get small generated arcs.
5. **Cost model.** Away from the Fool a life is data, updated coarsely (about once a game
   hour; the day is 24 real minutes). Near the Fool it is acted out. technical.md layer 5
   already says people "stay on their schedules as data and are acted out only when near."

## Who is building it

One human director plus an AI dev team (Claude agents, GPT Codex seats). **No artists,
animators, writers or QA beyond these.** Unity (3D; `director-rulings-final.md` §K). The
low-end target is an Intel iGPU laptop. Rounds 10 and 11 (`council-*-r10.md`,
`council-*-r11.md`) set a small walked globe (R_w about 8–12 km) seen through a 1,000 km
lens; free climbing is pending.

## Canon to read (quote what you rely on)

- `docs/design/npc-system.md`: all of it, especially §The pillar, §Bark layers,
  §Named vs. ambient NPCs, §Rumor propagation, §Daily life and §Open questions.
- `docs/design/characters.md`:
  - the Minors and suit-cultures;
  - Courts;
  - named NPCs;
  - the Pip protection rule;
  - schedules.
- `docs/design/callings.md`: shifts, wages and working your passage.
- `docs/design/world.md`:
  - §What the Stall holds;
  - §Time: the 24-minute day, and that the year turns only once Death is unbound;
  - the world-state matrix (`WS_*` rows that change daily life: weddings, funerals,
    markets, crime);
  - §The Fool's wake.
- `docs/design/narrative.md`: the acts, Act III's "last days", the Shuffle ending (the
  world ends, on purpose).
- `docs/design/art-audio.md`: the bound/unbound rule; the VO plan (barks as text plus
  cardspeak murmur).
- `docs/design/technical.md`:
  - §The world in layers (layer 5, the people);
  - `NPCProfile`;
  - §Saved values;
  - determinism;
  - the localisation rule.
- `docs/design/combat.md`: what the Fool can do to ordinary people, if anything.
- `docs/GDD.md`: pillars and the §Iteration clause. `CLAUDE.md`'s review checklist.

## Questions

Q1. **Should canon reverse "light schedules, not a sim"?** Judge the lead's proposal
    against the pillar and the reason the rule was written. Is "lives return on
    unbinding" defensible from the cards and the fiction of the Stall? Does each
    Arcanum's unbinding have a card-true effect on ordinary lives? Use what the matrix
    already says (weddings, funerals, markets, crime) and extend it where it fits.

Q2. **What is a life, concretely?**
    - What does each person track: needs, a household, a home, work, money, relationships,
      moods, memories of the Fool?
    - How do they choose what to do: utility over needs, schedules with choice, goal
      planning, or something else?
    - What level of detail applies near, in the middle distance and far off, and how do
      the coarse and fine simulations stay consistent?
    - How many people per region and in the whole world?
    - Determinism and saves: lives are state, not a pure function. What is saved, and
      how big does it get? How do you test it?

Q3. **Appointments and awareness.**
    - How does a booking work, and how far ahead is it made?
    - What happens when a life and a booking conflict, when the Fool interferes, when a
      booked person is far away, or when two quests want the same person?
    - How does the bark system find the right line for someone whose day was generated?
    - Protect the Pip rule and "nobody is killed" where it applies to people.

Q4. **Life arcs over time.**
    - A 24-minute day means a long playthrough spans many game days; estimate how many.
    - The year only turns after Death is unbound: what does that do to ageing, births
      and deaths while Death is bound?
    - Which arcs (courtship, marriage, birth, moving, illness, death) belong in the game,
      and how do they sit with the tone (storybook, warm, dry, gently mournful) and with
      an ending where the world itself ends?

Q5. **Daily life and technology.** Lives need houses to live in: kitchens, eating,
    washing, water, light, sleep. Recommend a technology level that serves the tone and
    the lives. Weigh real medieval comfort, progress resuming as regions are unbound, and
    anachronism as satire. Say which doc should own it.

Q6. **Cost for this team.**
    - **Animation** is the likely bottleneck: every activity needs a body doing it, and
      there are no animators. Consider procedural animation, physics-based or learned
      motion, pose families (in canon), and shared activity rigs.
    - **Dialogue volume.**
    - **Performance** on an Intel iGPU.
    - **Testing:** soak tests run by bots.
    - **What has worked in shipped games and why:** Majora's Mask, Gothic, Ultima VII,
      Red Dead Redemption 2, Oblivion's Radiant AI and why it was cut back, Dwarf
      Fortress, RimWorld, Kingdom Come, Stardew Valley, and others you know.

Q7. **The prototype.** A browser village of about 50 people, run over game weeks, with
    bound and unbound modes, appointments, an inspector for following a person, life
    events, and coarse/fine consistency. What must it show for the director to judge
    "alive, not noisy"? Give pass and fail criteria.

## Reply format

For each question: your recommendation first, then reasons, risks, canon changes (doc and
section), and TBDs left open. Mark judgement calls. Quote canon where you rely on it. Keep
it under about 2,000 words. End with a one-paragraph summary for the director in plain
words.
