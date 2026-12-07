Council round 10: free climbing, flight, and the size of the globe. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(many uncommitted doc edits). Ignore `godot/` changes.

## What the director asked

> "i would like it to be a true curve for the globe; it should be big enough to be
> imperceptible to the player on the ground. this also brings up something else. i want
> the climbing system to be actual like so the player can actually go anywhere, and also
> i think down the road rather than *just* fast travel we possibly also think about
> flight in some form or fashion. can you ask the council about those?"

The director wants candour, not encouragement. Where a wish collides with canon or with
another wish, say so plainly, with numbers, and say what would make it work. There is no
time cap (director, round 9: "i don't care how long it takes. i want it done right, and
it needs to feel right"), so never propose a cut to save schedule; do say when something
is hard for this team and why.

## Who is building it

One human director (design, final calls, hand-sculpting the hero in Blender) plus an AI
dev team (Claude agents, GPT Codex seats). No artists, animators, audio people or QA
beyond these. Compute: one 16 GB Linux desktop. Code today: a Unity project (`unity/`)
with one greybox scene (the Cliff, MQ00), a Godot 2D project no longer maintained, a
browser globe/climate prototype (`docs/reviews/2026-11-20-canon-council/concepts/`).
**The form is 3D** (director ruling, round 9, `director-rulings-final.md` §K; canon docs
still say "form open" until that ruling is written in).

## What canon says now (read these; quote what you rely on)

- `docs/design/combat.md` §Traversal, **3D form**: jump and mantle; **climbing by the
  material rule** ("climb what was built or grown; scramble what is broken; sheer living
  rock refuses"); **"No free-climb. The old reason stands: free-climb dissolves every
  geographic soft-gate in world.md"**; **no stamina mechanics for any verb**; gliding is
  the Hanged Man's feather-fall (Trump XII, owned by `arcana.md` §XII); whether the
  Bindle gets an air form is TBD and the 2026-11-20 council advised against it; scripted
  climbs (Emperor colossus, Spire ascent) are set-pieces. Also §Water, §Passage, §Horses,
  §Weather and the body (weather drives animation only, never speed or any number), the
  Bindle's unfoldings (coracle, float, sail), and Open questions.
- `docs/design/world.md`: §Hard and soft gates (the hard-gate table: the Mirrormarsh's
  true-light refusal "applies to entry by any route — road, water, climbing, or air";
  the delta caves; the Herald; the Axis always open; "Everything else is soft-gated by
  difficulty band, geography … and traversal Trumps"); §Travel on the globe (draft
  targets: **10–15 minutes on foot between neighbouring regions, 1–1.5 hours pole to
  pole**; "almost boring … but balanced"; every region reachable on foot from the start;
  traversal verbs buy shortcuts and secrets, never keys); §The Spread and §Layout (the
  Cliff "touches nothing", one-way leap, no fast travel back; the Axis at the north pole;
  the Waystation network as fast travel after MQ07); §Time and §The world underneath
  (live climate, the Noonlands' standing storm with its clear eye, the night side's ice);
  §The Fool's wake.
- `docs/design/arcana.md`: the Trumps that touch movement (the Chariot's mount, the
  Hanged Man's feather-fall, Overturn's gravity-flip), and any Arcanum you would hang
  flight on. Card meanings are load-bearing: anything about an Arcanum must be
  defensible from its traditional upright/reversed meanings.
- `docs/design/technical.md` §The world in layers (both forms): the streaming design,
  written 2026-11-26, including the globe-size TBD at its end.
- `docs/reviews/2026-11-20-canon-council/director-rulings-final.md` §K–§N (latest
  rulings), `concepts/climate-v2-report.md` (the climate model uses a nominal Earth
  radius for its dynamics; the walking scale was left as a separate fact).
- `CLAUDE.md`, `docs/GDD.md` (pillars, §Iteration clause).

## The scale numbers (a true sphere; eye height 1.7 m)

| Radius | Horizon on flat ground | Drop at 1 km | Drop at 5 km | Pole to pole | Pole to pole, running at 6 m/s | 30° of arc (typical neighbour spacing on the prototype globe), running |
|---|---|---|---|---|---|---|
| 5 km | 130 m | 100 m | 2.5 km | 16 km | 0.7 h | 7 min |
| 20 km | 260 m | 25 m | 625 m | 63 km | 2.9 h | 29 min |
| 100 km | 580 m | 5 m | 125 m | 314 km | 14.5 h | 2.4 h |
| 300 km | 1.0 km | 1.7 m | 42 m | 942 km | 44 h | 7.3 h |
| 1,000 km | 1.8 km | 0.5 m | 12.5 m | 3,142 km | 145 h | 24 h |
| 6,371 km (Earth) | 4.7 km | 0.1 m | 2 m | 20,015 km | 927 h | 154 h |

Canon's travel targets imply a radius of roughly 7–10 km at a running pace. The
director now wants the curve imperceptible on the ground. These do not fit together as
written. Check the numbers yourself.

## Questions

Q1. **The globe's size.**
    - What radius makes the curve "imperceptible to the player on the ground" in
      practice (consider haze, terrain, trees, draw distance, the sea, high ground, and
      flight if it exists)? Give a number or a range and defend it.
    - With that radius, what happens to §Travel on the globe: the travel targets, the
      spacing of the 22 regions on the globe (they sit 16–53° apart), the content
      density between them, and the founding rule that every region is reachable on
      foot from the start? What carries the distance (horses, slow passage, the sail,
      the float, the Waystations, the Chariot, flight)? Is there an honest way to keep
      a true sphere and keep walking meaningful (for example: regions clustered, or the
      world's land much smaller than its sphere, or anything else; say what each costs)?
    - What does a big globe cost the build: terrain authoring for the whole surface,
      streaming, precision, the live climate (fine; it already uses an Earth radius),
      the sky (the sun's and moon's apparent sizes and the red moon), and anything else.

Q2. **Free climbing, "so the player can actually go anywhere".**
    - Canon rules free-climb out because it dissolves the geographic soft-gates. If the
      director reverses that, what replaces those soft-gates, and which gates must stay
      hard (the Mirrormarsh, the delta caves, the Herald, the Cliff's one-way leap, the
      Axis, set-piece climbs)?
    - Canon has **no stamina mechanics**. Most free-climb games limit climbing with
      stamina and with rain or ice. What limits climbing here, if anything, without
      adding a stamina bar? Note the conflict with "weather drives animation only, never
      speed or any number" if you propose that rain or ice changes climbing.
    - What does it cost to build in 3D with this team: animation (procedural / IK
      climbing on arbitrary geometry vs authored handholds), the hero model and rig,
      level design (every surface becomes a route), camera, and testing? What has
      worked in shipped games and why?
    - How does it fit the tone (storybook, gently mournful, the Fool as innocent
      wanderer) and the card? Is climbing anything a Fool would do, and does any card
      or Trump want to own it?

Q3. **Flight, "down the road", beyond fast travel.**
    - What form could it take that is defensible from the cards and the tone (an
      Arcanum's gift, a Bindle unfolding, a creature, a vehicle, something else)? Give
      two or three candidates and pick one. Say when in the game it would come.
    - What it does to travel on the globe you sized in Q1, to the hard gates (the
      Mirrormarsh refuses air already; the Cliff must stay unreachable; the Axis), to
      the live weather (the Noonlands' storm ring and its clear eye, the night side,
      wind), to the sky (seeing the curve from altitude), and to streaming
      (`technical.md` §The world in layers: far stand-ins, ring sizes at speed and
      height).
    - Build cost and risk for this team.

Q4. **Together.** Do a big true globe, free climbing and flight make one coherent design,
    or do any two fight? What is the smallest prototype (greybox, in Unity) that would
    let the director feel the answer before canon changes? What canon would change, doc
    by doc?

## Reply format

For each question: your recommendation first, then reasons, then risks, then the canon
changes it needs (doc and section), then TBDs you would leave open. Mark a judgement
call as one. Quote canon where you rely on it. Keep it under about 2,000 words. End
with a one-paragraph summary for the director in plain words.
