Council round 5: the whole world model. Is it viable? Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(many uncommitted doc edits). Ignore `godot/` changes.

## Context

Read first, in `docs/reviews/2026-11-20-canon-council/`:
- `council-brief-r1.md` §Overall context: the project, the twist, the SSOT rules.
- The round 3 and round 4 briefs and replies: the finale, the Axis approach, traversal.
- `concepts/index.html` and `concepts/climate.js`: the director's globe test page, which
  now carries the whole model as working code. The sky and climate logic is in the
  `<script>` of index.html (search "A real little solar system", "climate engine") and
  in climate.js.

Canon already written (working tree): `docs/design/world.md` §The Spread, §Layout (status
banner), §Time (one sun, held hours, palls, the red moon, eclipses, stars); the open
Hollows; `docs/GDD.md` Form (3D and 2D side by side, undecided); `docs/design/combat.md`
§Traversal (2D form, 3D form: material climb rule, no stamina, surface swim, marked dives,
feather-fall glide); `docs/design/npc-system.md` before/after memory; `docs/design/arcana.md`
§XXI (long finale, imbued phases).

## The model to judge (director direction, 2026-11-21/22; NOT all canon yet)

1. **A globe.** The Axis (finale) is at the north pole and the Cliff (start) at the south
   pole. Regions are placed by their light; placement is not ruled.
2. **A real little solar system.**
   - Bound world = tidally locked to the sun, so the Noonlands are always under the sun.
   - Unbinding the **Sun** starts the world's **spin** (days).
   - Unbinding **Death** starts the world's **orbit** (the year; with a small axial tilt
     of about 6-12°, seasons). The bound world sits at an equinox, so the year always
     starts in spring. Seasons can happen before days, because a locked world's sun drifts
     north and south.
   - The **bound Moon** rides above the Mirrormarsh, fixed to the world's surface and
     turning with it once it spins. Unbinding the **Moon** starts its own orbit. Exactly
     opposite the sun, it sits in the world's shadow (the red moon).
   - Consequences:
     - Sun-before-Moon gives a daily eclipse at the Mirrormarsh's noon.
     - Moon-before-Sun gives eclipses of the frozen sun in some cycles.
     - Real tides: two bulges from the moon and weaker ones from the sun. The moon's
       tides are pinned until the Moon is unbound.
3. **Noon sync.** The Sun's and the Moon's unbinding cutscenes each end by advancing the
   clock (forward only, like resting) to the next 12:00. Noonlands noon is Mirrormarsh
   midnight, so either order starts the sky in step. This changes world.md §Time's line
   "the clock does not reset or jump at the unbinding".
4. **Climate from the sky.** Lead's rule: "the Stall holds moments, not land". People,
   cloth, the water's surface and the air are held; but over 300 years the land answered
   the locked sun.
   - The result is an "eyeball world": a scorched noon side, a frozen night side (ice
     sheets; the Mirrormarsh as mirror-ice, the Mere frozen), and a living band between
     them. The model puts that band sunward of the twilight ring.
   - After the Sun is unbound, the climate migrates to a banded spinning world over about
     6 game days.
   - Modelled: energy balance on a sphere grid; wind toward warmth, bent by the spin;
     moisture carried toward the cold and rained or snowed out; glacier melt and runoff
     into rivers; biomes from warmth and rain; suit lands (Cups coasts, Swords peaks and
     tundra, Wands forest and marsh, Coins grassland) derived from the biomes.
   - Proposed runtime split: the full model runs in tools; a light version drives
     weather, seasons and tides live; region art changes only through authored states.
5. **Weather.** Climate tables per region, driven by the model's warmth, moisture and wind,
   and rolled with seeded randomness (forecastable, BotW-like). Bound regions have no wind
   or weather (existing art-audio.md rule). Travelling weather waits on the Sun; storms
   come with the Tower; tides come with the Moon.
6. **Palls stay** as local office-held atmospheres over this physics.
7. **Also on the table:**
   - four suit Courts (strongholds for each suit's King and Queen)
   - the Scattered Deck placed on the globe
   - the Bindle unfolding into the map (a reading cloth)
   - no HUD compass: navigate by the stalled sun, the moon, the Axis column and Pip's
     Seek, plus a falling-staff "choose the road" act
   - water tools still undecided (coracle vs a sail that needs unbound wind)

## Questions

Q1. **Coherence.** Does the whole model hang together as fiction and as card meaning?
    - Check the Sun as spin, Death as orbit and year, the Moon pinned then orbiting, the
      Stall as "moments, not land", and the eyeball world.
    - Where does it contradict written canon (world.md, narrative.md, arcana.md, the
      quests)? Cite file:line.
    - Which regions' sketches and main quests does the eyeball world break or improve?
      For example: the Noonlands' "golden grain" at the hottest point, the Mere and the
      Mirrormarsh frozen, the dusk regions on the frozen side of the ring, and MQ17,
      MQ18 and MQ19 staging.

Q2. **Player legibility.** Will players understand any of this, or will it read as noise?
    - Which consequences will a player actually see and feel? Which are invisible
      simulation that costs effort and pays nothing?
    - Rank the pieces by payoff per cost.

Q3. **Production viability** for one director and an AI dev team, on a 16 GB dev
    machine, with a headless build server (no GPU) available. Cover:
    - a globe vs the authored-region pipeline
    - the climate model as an offline tool
    - authored per-region art states multiplied by climate stages and seasons
    - live tides and water levels
    - weather tables
    - the eclipse and moon cutscenes
    - the noon sync
    - 2D vs 3D
    - the engine choice
    What is cheap, what is expensive, what is a trap? Where does it break
    "order-independence is the rule"?

Q4. **Simplify.** What is the smallest version that keeps the director's intent (a world
    that makes physical sense and changes as each body is freed) and drops the rest? Name
    the cuts: for example, seasons as an authored set of states rather than a continuous
    tilt; a climate fixed per sky state rather than a live thaw; tides as a few authored
    levels; weather tables without a live model.

Q5. **Canon plan.** What should be written into the canon now, in which docs, and in
    what order? What waits on the globe prototype? List the ripple edits (quests,
    matrix rows, glossary).

Q6. **Risks.** What could sink the project here? Watch especially for scope creep,
    simulation over play, and canon churn.

## Reply format

SEAT: <your model>
Q1–Q6, each with: RECOMMENDATION, WHY (file:line evidence; card meaning where relevant),
OPTIONS (lean marked), DISAGREE (or "none"). Q2 and Q3 may be tables.
End with a VIABILITY VERDICT (one of: viable as is / viable with cuts / not viable, plus
one sentence), the TOP 5 DIRECTOR DECISIONS and the TOP 3 RISKS.
