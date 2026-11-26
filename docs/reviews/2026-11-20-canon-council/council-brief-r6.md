Council round 6: reshape the canon to fit the world model. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE.
Ignore `godot/` changes.

## Context

Read first, in `docs/reviews/2026-11-20-canon-council/`:
- `council-brief-r1.md` §Overall context: the project, the twist, the SSOT rules.
- `council-brief-r5.md`: the whole world model as it stood.
- All round-5 replies: `council-sol-r5.md`, `council-opus-r5.md`, `council-fable-r5.md`.
  All three said "viable with cuts" and listed where the model breaks canon.
- `concepts/index.html` and `concepts/climate.js`: the working model. You may run
  climate.js headless with node to test a placement; do not write into the repo.

## The director's ruling for this round (verbatim intent)

The director likes the model and wants to keep it, eyeball world included. The rule for
this round is reversed from round 5:

> **Where canon is broken, look for ways the canon could be modified to fit the new
> model.**

Do not answer "cut the climate because it breaks MQ17". Answer "here is how MQ17 and the
Mere change so that the model holds". Round 5's breaks are your work list. Card meanings
still win (CLAUDE.md: "card meanings are load-bearing"), so reshape the canon in ways the
cards defend. If a break truly cannot be fixed without betraying a card, say so plainly
and propose the least-bad model adjustment instead.

The director's further intent, all from this conversation:
1. **Reward time spent.** The director wants the game to reward players for spending more
   time in it. A world that keeps changing the longer you live in it is the goal.
2. **Run it in the background.** The director wants the simulation running in the
   background even where a player cannot feel it directly, if that is mechanically
   feasible.
3. **Climate events.** Plan authored events for climate transitions: an area thawing from
   its long winter, winter arriving somewhere new, the ice pulling back, a drought
   breaking.
4. **A noon gate instead of a clock skip.** The Sun's and the Moon's encounters can only
   begin at clock noon: the Noonlands' noon, which is the same instant as the
   Mirrormarsh's midnight. The clock holds inside an Arcanum's encounter (the office
   holds its moment), so each release lands at exactly 12:00 with no jump. MQ19's sunset
   and first night then play in real time. A "wait until noon/midnight" option at rests
   makes the wait easy.
5. **The sky as built:**
   - Bound world tidally locked; Sun releases the spin; Death releases the orbit (year,
     seasons, small tilt); the bound Moon rides above the Mirrormarsh and turns with the
     world; the Moon releases its own orbit.
   - The world is frozen at an equinox.
6. **Earlier director rulings still standing:**
   - the finale always open, long, with imbued phases
   - before/after NPC memory
   - the Hollows open
   - 3D and 2D documented side by side
   - the material climb rule and no stamina
   - palls

## Questions

Q1. **What the Stall holds.** Write the rule that makes the full model (ice sheets, scorch,
    glacier melt, a thaw after the Sun) coherent with the bound regions as canon
    describes them.
    - Round 5 offered three versions: Opus's "cards, not cloth", Sol's "the sun reshaped
      exposed terrain, offices preserve tableaux", and Fable's "the land only leaned".
      Pick one or improve on them.
    - Give the canon wording (a few sentences for world.md) and the card argument.

Q2. **Region by region.** For the Cliff and all 21 regions, give one table row each:
    - its climate under the model (locked, and after the Sun)
    - a suggested placement band (sunward / living band / ice edge / night side;
      latitude north or south where it matters)
    - how its sketch changes
    - how its main quest changes, with the lines to rewrite cited as file:line
    - the card defence of the change
    Resolve round 5's named breaks especially:
    - the Noonlands and MQ19 (scorch)
    - the Bower and MQ03 (scorch)
    - the Mere and MQ17 (frozen; the Star pours water; the dive site)
    - the Mirrormarsh and MQ18 (frozen; water lines; the dawn ending)
    - the Stillmarsh, Gallowwood, Veil and Dim (cold side)
    - the Confluence and MQ14
    - the Hollows and Axis (polar cold after the Sun)

Q3. **The sky canon, reshaped.** Propose world.md §Time text that fits the model:
    - the tilt (and the poles' light)
    - the red moon and when it is red
    - the daily eclipse
    - seasons before days
    - held hours that drift with the seasons
    - north spring / south autumn
    - year length
    - the noon gate and the clock hold
    - the true-light gate at the Mirrormarsh during a night or eclipse
    - "Sun unbound" vs "is it day here"
    Name every canon line it replaces (file:line).

Q4. **Time as reward.** Design how the model rewards time spent. Cover:
    - thaw stages and climate events
    - seasons and the year
    - eclipses and tides as recurring events
    - return visits and the before/after memory
    - Callings
    - the Almanack
    - NPC lives once Death is unbound
    Be concrete: what a player sees on day 3, day 15 and day 40 after a release.
    Constraints:
    - never punish rushing (the finale is always open; the Early Shuffle is legitimate)
    - stay order-independent
    - no stamina or survival meters
    - name which rewards are content and which are systems

Q5. **The background simulation.** Say what can genuinely run in the background at
    runtime, and how:
    - the analytic sky
    - climate tables baked per sky state and season and blended live
    - threshold-fired climate events
    - weather tables
    - tides at named sites
    Give the data each needs and what is tested.

Q6. **The edit plan.** Give the docs to change, in order, and the full quest ripple list
    (file:line). What waits on the globe prototype? What is the single smallest first PR?

## Reply format

SEAT: <your model>
Q1–Q6, each with: RECOMMENDATION, WHY (file:line evidence; card meaning), OPTIONS (lean
marked), DISAGREE (or "none"). Q2 is a table.
End with a ONE-LINE VERDICT, the TOP 5 DIRECTOR DECISIONS and the TOP 3 RISKS.
