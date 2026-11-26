Council round 7: real wind, the Fool's wake, and the memory of past Fools. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(many uncommitted doc edits). Ignore `godot/` changes.

## Context

Read first, in `docs/reviews/2026-11-20-canon-council/`:
- `council-brief-r1.md` §Overall context: the project, the twist, the SSOT rules.
- `council-brief-r6.md` and all four round-6 replies (`council-{sol,astra,opus,fable}-r6.md`).
- `concepts/index.html` and `concepts/climate.js`: the working globe and climate model.
  You may run climate.js headless with node; do not write into the repo.

Canon to read for this round:
- `docs/design/narrative.md` §Premise (:7-24), §The Twist (:25-49, esp. :43-48 "The
  World's identity: the previous Fool"), §The Querent (:50-71, the world flinched; why no
  Fool came for 300 years), §Endings (:135-155).
- `docs/quests/main/MQ21-the-shuffle.md` :716-740 (the new deal; the LOCKED whittled-dog
  keepsake, director 2026-07-23), :873-874 (endings table), :946-953.
- `docs/quests/main/MQ00-the-leap.md` (status: script): the dead campfire (:51), the
  carving (:103-116).
- `docs/design/art-audio.md` :118-155 ("Bound regions hold their breath", no wind; the
  director's 2026-07-31 ruling "wind-combed is a shape, not a movement"; unbound regions
  gain motion).
- `docs/design/arcana.md` §XXI (the long finale, imbued phases), `docs/design/characters.md`
  (the Fool is player-customised, :18), `docs/design/technical.md` (save model).

## What the director has now ruled (2026-11-23)

1. **All of round 6 is approved**: the region moves and identities, the sky (tilt ~8°,
   near moon and red hour, north spring / south autumn), the noon gate with the clock
   holding inside every Arcanum's encounter, rest wake times, the Daybreak true-light gate,
   the day-here query, the time-reward stages at days 3/15/40, the baked-table runtime, and
   the careful PR order. Year length is still open: 28 days is provisional.
2. **The Star stays at the Mere** and does not travel. Her encounter can begin only at
   local night. (While the Sun is bound the Mere is always in night.)
3. **Real wind.** The round-6 split is settled for Sol and Astra's side: the Stall holds
   unfinished acts, and around them the air moves by physics: heat and cold, the relief of
   the land (ridges steer, valleys channel), sea and land breezes, and the tides shifting the
   shore. This reverses the still-air rule at `art-audio.md:118-141`, including the
   director's own 2026-07-31 ruling.
4. **The Fool's wake (to try).** The Fool is the card of Air. The current Fool stirs the air
   close around them: grass, cloth, embers, dust, snow.
5. **The memory of past Fools (the director's idea, not yet ruled).**
   - A finished playthrough leaves its mark on the next: the roads that Fool walked become
     faint prevailing winds in the next deal. The director wants these to come through the
     physics, not as a decal.
   - There must be a pristine state for someone who has never played.
   - Each new game wakes the Fool in a slightly different place, and the previous Fool's old
     campfire is there.
   - The lead adds, for you to judge: before anyone has played, the old winds could be the
     canon previous Fool's own journey; after a finished run, the Dancer at the Axis could
     be the player's last Fool (the appearance they made).

## Questions

Q1. **The Stall rule with real wind.** Write the canon wording (world.md §Time or the
    owning section, plus art-audio.md) for "the office holds its act; the air moves around
    it".
    - What exactly stays held in a bound region (the tableau, its cloth and people, the
      surface of held water?) and what moves (air, cloud, rain, snow, dust, unheld water)?
    - Where held cloth meets moving wind, what does the player see?
    - How do palls sit with real wind?
    - Name every line it replaces (file:line), including the art-audio rule and the
      2026-07-31 ruling, and the region sketches and quests that lean on "no wind".
    - Card defence.

Q2. **The Fool's wake.** Design it.
    - What the current Fool stirs, its radius and strength, in 2D and 3D forms.
    - Does the wake move *held* things inside a bound region (the only motion in a held
      tableau is the Fool's passing), or only free air? Card argument either way.
    - Any play use (revealing a held thing, scattering fog, carrying seeds or sound), or
      purely atmosphere? No stamina or survival meters.
    - Cost and the trap to avoid.

Q3. **The memory of past Fools: does it fit the canon?**
    - The premise says each Shuffle deals a new world (narrative.md:10-13). How do a past
      Fool's roads and campfire survive the Shuffle? The whittled dog already does
      (MQ21:731). Propose the fiction and the card defence.
    - The Stall happened because the world flinched (narrative.md:60-68). In the next deal,
      is it stalled again, and why? Does the player's last Fool become the Dancer who held it?
      Does this strengthen or break the twist and the Querent reveal?
    - Which endings write the memory: the True Shuffle, the Early Shuffle (no keepsake per
      MQ21:874), the Refusal (no credits, the game continues)?
    - The pristine state: what a never-played world holds.
    - Dialogue: the style guide allows at most one Querent fourth-wall wink per quest. Should
      the memory ever be spoken, or stay ambient?

Q4. **The old roads through the physics.**
    - How a run's route becomes a forcing term in the climate model (a pressure or heat
      nudge along route cells, a roughness change, something better), and how strong it may
      be: enough to read in seeds, leaves, cloud and weather, never enough to change a biome
      or an authored art state.
    - When it is solved: re-bake tables at the new deal, or a live additive layer? What
      climate.js would need.
    - How several past runs combine (cap, decay, most-recent-wins).
    - Can the old roads double as the soft compass the director asked about (no HUD compass)?

Q5. **The new deal on the Cliff.**
    - Wake spots: how many, authored or procedural, and how MQ00's script (status: script)
      and the Cliff layout survive a moved spawn.
    - The old campfire: one per past run, a building ring of fire-stones, or only the last?
      How it sits with MQ00's dead campfire and the whittled dog.
    - If the Dancer is the last Fool: their appearance, their imbued moveset (arcana.md §XXI),
      and what happens on a first-ever playthrough.

Q6. **The data and the rules.**
    - What the memory file stores (route samples, campfire spots, the Fool's appearance, the
      first card, endings), where it lives relative to save slots, and its pristine default.
    - Rules: order-independence, no quest needs it, nothing is lost by deleting it, multiple
      players on one machine, new save vs continuing a slot.
    - What is tested (technical.md test surfaces).

Q7. **The edit plan.** Add these to the round-6 edit order. Give the docs to change, the
    ripple list (file:line), what waits on the globe prototype, and the smallest first PR.

## Reply format

SEAT: <your model>
Q1–Q7, each with: RECOMMENDATION, WHY (file:line evidence; card meaning), OPTIONS (lean
marked), DISAGREE (or "none").
End with a ONE-LINE VERDICT, the TOP 5 DIRECTOR DECISIONS and the TOP 3 RISKS.
