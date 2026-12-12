Council round 11: the seen globe and the walked globe. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(many uncommitted doc edits). Ignore `godot/` changes. The sandbox cannot run a browser;
the test results below were measured by the caller.

## Where round 10 left things

Round 10 (`council-{sol,astra,opus,fable}-r10.md` in this folder; read your own and skim
the others) asked about a true-curve globe, free climbing and flight. The seats split on
the radius (9 km / 80 km with haze / 3,000 km with passage that skips time). All four
agreed on:
- free climbing with no stamina, natural rock included;
- weather never changes grip;
- keep the hard gates, with an explicit Cliff refusal;
- prototype a radius slider first.

That prototype now exists: `docs/reviews/2026-11-20-canon-council/concepts/globe-scale.html`.
- A true sphere of radius R, from 8 km to Earth.
- Camera-relative rendering; ground heights computed in doubles as h − 2ρ·sin²(a/2).
- A boat sailing away, a 500 m hill, a 30 m tower, a flat plain, villages at 1/3/8/20 km
  along a road with kilometre posts, a haze slider and an altitude control.
- Walk 1.4 m/s, run 6 m/s, horse 12 m/s.
- Its raycast horizon matched √(2Rh) within 0.25% at 8, 80, 300 and 6,371 km.

## What the director said after walking it (quotes)

- "anything smaller than 300 is too small/too curved." "i kind of like the slight curve
  that 300 leaves." "1000 looks better and idk 3000 looks *almost* flat."
- On the travel numbers (30° between neighbouring regions, running at 6 m/s: 7.3 real
  hours at 300 km, 24 h at 1,000 km): "haha yeah that's not gonna work. over 7 hours to
  get to the next region? when realistically... people will probably play for like an
  hour maybe two at a time".
- "what are some strategies we could potentially use to keep the scale of the globe but
  like not make it feel like the adventure of link (where overworld is 'minor')". "i do
  want it to feel earned." "maybe... we could put in 'dungeons' or 'temples' in the
  in-between places possibly". "i don't want repetitive encounters or stuff like that
  *too* much".
- On a cart (canon's slow passage): "it should feel slightly slower than on individual
  horseback but of course faster than walking (but maybe a little slower than running?)"
- "the walking feels VERY slow and not very game-like; we may need to tune that later".
- "i did see the hitch when walking, that definitely will need to be fixed in the real
  game." (The page regrids 27k vertices on the main thread every 30 m.)
- Performance target: the director's laptop has an Intel integrated GPU, and the game
  must run well on it.

## The four strategies the director was offered, and the director's answers

1. **The road folds.** A journey between regions is played as a few real stretches at
   true scale (a ford, a pass, a temple, an inn), joined by in-world time-passing
   transitions (camp, sleep, the cart rolls on through the night). The lead recommended
   this one.
2. **The seen curve is not the walked curve.** The walked world (distances, travel) is
   a small globe; the ground is drawn with the gentle curve of a much bigger one. Its
   honest cost: it is not a true sphere, and height (flight, high peaks) can give it
   away. **The director's preferred option:** "scaling the walk to a smaller globe,
   with the view scaled to a bigger globe. i think flight could be capped easily using
   the balloon method plus a glide down from there".
3. **Hand-make the corridors** (roads, rivers, coasts); generate the rest by rules.
   **Director: yes, "with a caveat that i'd likely be having the agents build the
   hand-built parts".**
4. **Move the regions closer together on the globe.** **Director: not viable** (it
   breaks the climate's sun-side / night-side / pole layout).

## Who is building it

One human director (design, final calls, hand-sculpting the hero in Blender) plus an AI
dev team (Claude agents, GPT Codex seats). No artists, animators, level designers or QA
beyond these. Unity (URP, PC and Mobile renderer assets) in `unity/`, one greybox scene.
The form is 3D (`director-rulings-final.md` §K). Low-end target: an Intel iGPU laptop.

## Canon to read (quote what you rely on)

- `docs/design/world.md`:
  - §Travel on the globe: draft targets of 10–15 min on foot between neighbours and
    1–1.5 h pole to pole; the founding rule that every region is reachable on foot.
  - §Hard and soft gates.
  - §Time: the 24-minute day, the noon gate, the sky regimes, tides.
  - §The world underneath: live climate, the standing storm and its eye, the night
    side's ice, §Hydrology rule and currents.
  - §The Spread and §Layout.
- `docs/design/technical.md`:
  - §The world in layers (both forms): sky → climate → local weather → ground → people
    → loader, floating origin, "Globe size and curvature TBD".
  - §Saved values; Unity §World streaming.
- `docs/design/combat.md`:
  - §Traversal, 3D form (no stamina; climbing rule, which r10 proposed to change).
  - §Passage, §Horses, §Water.
  - The Bindle's unfoldings.
  - The Hanged Man's feather-fall.
- `docs/design/arcana.md`: any Arcanum you would hang the balloon, the glide or the
  folding road on. Card meanings are load-bearing.
- `docs/design/callings.md` §Working your passage.
- `concepts/climate-v2-report.md` and `concepts/currents-report.md`: the climate runs on a
  nominal Earth radius for its dynamics; the walking scale was always a separate fact.
- `director-rulings-final.md` §K–§N.

## Questions

Q1. **Two radii, done well.** Take the director's option 2 as the direction, and make it
    work or say plainly where it cannot.
    - Pick the walked radius R_w and the seen radius R_v, with numbers.
      - R_w should come from the travel the director can live with (sessions of 1–2
        hours; neighbouring regions are 16–53° apart, 30° typical).
      - Propose game-feel speeds: walk, run, a sprint if any, horse, cart, boat, with
        the director's ordering for the cart.
      - Show the trip times that result.
    - Where does the mismatch show, and what hides it? Work through each of these:
      - distant landmarks seen across more than a few km;
      - the sea horizon and boats;
      - the sky: the sun's elevation changes with walked latitude, so on a small R_w it
        moves visibly as you walk. Under the held Sun it stands at zenith over the
        Noonlands and on the horizon at the terminator, a fixed walk-distance apart.
      - the moon fixed over its anchor;
      - shadows;
      - high peaks;
      - free climbing (r10 consensus);
      - the balloon's height;
      - walking all the way round and coming home;
      - the poles;
      - the climate and wind maps;
      - tides and currents;
      - what a map screen shows.
    - Which layers in technical.md §The world in layers use which radius? State a rule.
    - Is there a cleaner formulation than "two radii" (for example: render-only curvature
      in a vertex shader around the camera, a flat walked chart per region stitched on a
      small sphere, or anything else)? Say what each costs, including on an Intel iGPU.

Q2. **Flight capped by a balloon, then a glide down.**
    - What carries the balloon? Candidates: a Bindle unfolding, an Arcanum's gift, a
      world balloon or lantern, or something else. Defend it from the cards and the tone.
    - What caps its height, in the world's own terms (a tether, the cloud deck, the
      air's thinness, a card's limit)?
    - Give the cap as a number that keeps option 2's mismatch hidden.
    - How does the glide down relate to the Hanged Man's feather-fall?
    - What does it do to the hard gates (the Mirrormarsh refuses air; the Cliff must
      stay unreachable; the Axis), the standing storm and its eye, and the night side?
    - When in the game does it arrive?

Q3. **Corridors built by agents.**
    - At your R_w, how much land is there, and how much of it should be hand-made? Count
      the corridors (roads, rivers, coasts between the 22 regions).
    - What can AI agents actually build well today, with no artists? Consider terrain
      sculpting and heightmaps, placement and set dressing by script, Blender
      kitbashing, rule-based generation steered by agents, and review loops using
      screenshots and cross-model judges.
    - What must the director touch, and what quality bar and review process stops the
      corridors reading as generated?
    - What goes in between regions: the director's "dungeons" or "temples", shrines,
      inns, people, set pieces. Meet "earned" and "not repetitive" without random
      encounter tables.

Q4. **Do we still need the road to fold (option 1)?** At your R_w, is any journey still
    too long for a session? If so, where and how should time pass. If not, say so. Say
    how carts, horses and boats feel different from walking beyond speed (rest, talk,
    work your passage).

Q5. **Together and cost.** Check this set against the rest of the design: two radii,
    balloon plus glide, agent-built corridors, free climbing, the Intel-iGPU target, and
    streaming without hitches. Do any of them fight?
    - What is the smallest next prototype, in the browser page or a Unity greybox, that
      lets the director feel it before canon changes?
    - What canon would change, doc by doc?

## Reply format

For each question: recommendation first, then reasons, risks, canon changes (doc and
section), and TBDs left open. Mark judgement calls. Quote canon where you rely on it. Check
your own arithmetic. Keep it under about 2,000 words. End with a one-paragraph summary
for the director in plain words.
