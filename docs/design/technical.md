# Technical — SSOT

Owns: engine and pipeline choices, project structure, architecture principles, the
runtime data model, the save system, and coding conventions. This is the canonical
version of the conventions — `CLAUDE.md` at the repository root will mirror a short
summary of this doc once code begins, but if the two ever disagree, this doc wins.
Content facts (what a Trump does, what a world-state fires) live in
[`arcana.md`](arcana.md) and [`world.md`](world.md); this doc owns only how those facts
are represented and enforced in code.

Code exists in two engine projects: the 2D form in `godot/` (Godot 4.7.1, GDScript) and
the 3D form in `unity/` (Unity 6, C#). Read **Engine status** next, then work from the
section for the engine you are in.

## Engine status (2026-11-21; form ruled 2026-11-26)

**The game's form is 3D** (director ruling, 2026-11-26), closing the question the ruling
of 2026-11-21 had opened; the form itself is stated in [`GDD.md`](../GDD.md) §Theme /
Setting / Genre. The 2D form is no longer maintained. Its material, the Godot section
below among it, is kept as history, not purged. **The engine choice waits on the globe
prototype**; until it decides, neither project is named the build target. The 2D v1
decision of 2026-08-11 and its reasoning are recorded in
[`final-claude-2d.md`](../final-claude-2d.md) (a report, not canon); that decision was
reopened on 2026-11-21 and set aside for 3D on 2026-11-26.

The repo as it stands:

- **`godot/`** — the Godot 4.7.1 project, built from 2026-08-17 under the 2D decision;
  kept as history, no longer maintained. Its conventions: **[Godot — the 2D form](#godot--the-2d-form)**.
- **`unity/`** — the Unity project (URP, Input System; PC and Mobile renderer assets),
  open in Unity Hub. Its conventions: **[Unity — the 3D form](#unity--the-3d-form)**.
- **`shared/`** — `Tarrock.Shared`, an engine-agnostic C# library seeded before the 2D
  decision; the Godot systems do not consume it (one language, one toolchain there).

The architecture reasoning (data-driven definitions, the single world-state mutation
contract, the save model, quest state machines) is engine-independent; the Godot section
is a translation of the Unity one, not a repudiation of it. Each section is the spec for
its own project only.

## The sky and the world underneath (both forms)

One engine-neutral contract for [`world.md`](world.md) §Time's sky, its time-as-reward
stages and its background model; each engine's §Time translates it. world.md owns what
the sky does; this section owns how it is represented and checked. The shape, ruled
2026-11-23 and amended 2026-11-26: **an analytic sky, a live climate simulation,
threshold-fired events, seeded weather, tides at named sites, and golden test vectors.**

- **Inputs, and only these.** The clock (world time, with its pauses and encounter
  holds), the release stamps (`RELEASE_STAMPS`, world.md §Global states: day and hour
  per unbinding), the world seed, each region's place on the globe (latitude and
  longitude, on `RegionDefinition`), and one immutable `SkyDefinition`: day length,
  year length (28 days), tilt (about 8°), the equinox start, and the moon's distance,
  size and month (**TBD** at the globe prototype, world.md §Time). Nothing else feeds
  the sky; in particular no `WS_*` query stands in for a sky answer.
- **The sky query is a pure function.** `(place, instant) → ` sun direction and height,
  day / twilight / night band, local season, moon position and phase, red or not,
  eclipse coverage, and the place's pall while its Arcanum is bound. It is evaluated in
  closed form from the inputs, with no stepping and no stored sky state, so any instant
  (a rest's wake, a loaded save) costs one call. The Sun's stamp starts the spin, Death's
  the orbit, and the Moon's the moon's orbit, built through the moon's position at its
  stamp so it does not jump. It is the only time-of-day gate in code; the noon gate
  alone reads the clock's hour (each engine's §Time).
- **A live climate simulation** (director ruling, 2026-11-26, replacing the baked
  tables of 2026-11-23). The whole globe's climate is simulated while the game runs: a
  coarse, deterministic energy-and-moisture model of a few thousand cells, stepped on a
  fixed game-time step (an hour) on a background thread, for every region whether
  loaded or not. Heat has capacity, so seasons ease into each other and the sea lags
  the land; the wind comes from the model and carries the moisture, and the sea's currents carry
  heat (world.md §Hydrology rule; the reduced current model is **TBD** at the currents
  prototype); a release is a
  transition the model runs through, never a snap. Fine detail comes from fixed
  per-place factors baked once from the sculpted terrain (height, rain shadow, valley
  channelling, coastal breeze), applied on top of the coarse field. A rest or a long
  wait runs every step it covers, in order, so a wait gives the same world as playing
  through it. The save holds the model's state (tens of KB). The globe prototype
  measured about 4 ms a game hour and a whole year's fast-forward in a few seconds
  (`docs/reviews/2026-11-20-canon-council/concepts/climate-v2-report.md`); engine
  budgets, step size and grid: **TBD** in each engine.
- **The model never decides canon.** A test run over the release orders, the seasons
  and a spread of seeds checks every region against what world.md says of its climate
  (a region the doc says is never scorched is never scorched) and fails on a breach;
  the fix is the land or a region's place, never the doc quietly. Biomes are set from a
  year's statistics per deal and sky state; seasons move only the surface (snow, ice,
  leaf, thaw).
- **Climate events.** `ClimateEventDefinition`: ID, region or site, the modelled value
  it watches, threshold and direction, hysteresis, once or recurring, and its aftermath.
  Events are checked at every world step, including the steps a rest covers, and fire in
  the order their thresholds were crossed. A fired event goes into an append-only
  climate-event ledger in the save with the instant it fired and whether the Fool
  witnessed it. Events are never `WS_*` flags.
- **Aftermath stages and life beats** are derived, not stored: a stage is due when the
  clock passes day 3, 15 or 40 after a release stamp. What is saved is only what was
  witnessed (for the Almanack and NPC memory), never a stage flag.
- **Seeded weather.** `WeatherTable` per region over sky state and season. The weather
  for a region and a stretch of time is a pure function of the world seed, the region
  and that time, independent of load order and of every other random draw, so a
  forecast reads the same schedule the world then plays. Thunderstorms are eligible
  only once `WS_TOWER_UNBOUND` has fired.
- **Tide sites.** `TideSiteDefinition`: site, mean level, sun and moon amplitudes, lag,
  the safe range of water levels, and the shore anchors. A site's level is a closed-form
  function of the sky query, so unloaded sites keep their phase; only loaded shores
  animate water. Every other shore uses the same function with one small default
  amplitude (world.md §Time, Tides); a tide raised by a body that does not move against
  the ground is zero, never a standing bulge.
- **Rivers: baked flow, live water only near the Fool.** River flow is computed offline
  from the sculpted terrain and baked into versioned flow maps, two sets: before and
  after `WS_TEMPERANCE_UNBOUND`, when the pour finishes and the water reaches the sea
  ([`world.md`](world.md) §Hydrology rule, [`arcana.md`](arcana.md) §XIV). Swimming, the
  float and every boat read the baked current ([`combat.md`](combat.md) §Water); live
  water simulation runs only near the Fool. The terrain is the source; a flow map is
  rebaked when it changes, never hand-painted against it.
- **The body's weather reactions** read the local temperature and wind at the Fool's
  and Pip's place from the world model and the wind. They drive animation only, never speed or any
  number in play ([`combat.md`](combat.md) §Weather and the body).
- **Golden test vectors.** A fixed reference implementation of the sky and tide maths
  (the globe test page's, or its successor) produces checked-in vectors: inputs and
  release stamps in, sky-query answers, tide levels and climate-event days out. Each
  engine's port must match them within a stated tolerance, so the sky is checked the
  same way whichever engine ships, and the form and engine choice never blocks it.
- **Saved values:** the release stamps, the climate model's state, the climate-event
  ledger, the witnessed record, the world seed, the climate-model version (a model
  version change ships a save migration like any other), and the ground's change list
  (**The world in layers**, below).
- **Lints.** A quest `requires` naming a stage, season, tide, weather or climate-event
  ID fails validation; so does a time-of-day branch that reads a `WS_*` flag instead of
  the sky query.
- **Test surfaces** (mandatory once the sky or the model is built, in both engines):
  every one of the six Sun / Death / Moon release orders and all eight bound/free
  combinations; continuity of sun and moon across each release; the noon gate and the
  red hour; polar light; a rest's catch-up equals playing through; a loaded region and
  an unloaded one end in the same state; each climate event fires exactly once across
  rests, saves and every order; forecast equals weather; every tide level inside its
  safe range; the golden vectors.

## The world in layers (both forms)

What stands round the Fool is never stored whole; it is asked for (director ruling,
2026-11-26). A stack of layers answers for any place and instant, each reading only the
layers above it. The loader asks the stack for the ground near the Fool and lets the
rest go. [`world.md`](world.md) owns what the world is like; this section owns how it is
built in front of the player, and each engine's §World streaming translates it.

- **1. The sky.** The sky query (above): where the sun and the moon stand, the light
  band, the local season, eclipses, and the sea's level at any shore. Closed form,
  any instant.
- **2. The climate.** The live model (above): per cell, temperature, rain, snow and
  ice, cloud, wind and ground wetness, stepped hourly; and the deal's biome map, set from
  a year's statistics per deal and sky state. A cell is far coarser than the ground
  the Fool sees (its size on the ground follows the globe's radius, below).
- **3. The local weather.** `(place, instant) →` what the Fool feels and sees there:
  the surrounding climate cells blended smoothly, adjusted by the baked per-place
  factors (height, slope and its facing, rain shadow, valley channelling, coastal
  breeze), then given shape by noise keyed on the world seed, the place and the time
  (cloud forms, rain bands, gusts, fog banks). It holds no state, so a forecast, the
  sky over a far ridge and the rain on the Fool's hat read the same answer. The body's
  weather reactions, the wind in the grass and the clouds and rain the loader draws all
  read this layer.
- **4. The ground.** For each tile of land: ground cover, grass (density, height,
  tint), trees and shrubs (species, place, size), rocks, snow and ice cover, mud and
  puddles, fallen leaf. A pure function of the baked terrain, the deal's biome map,
  layers 1–3 and the world seed, so a tile rebuilt after the Fool has been away grows
  the same tree in the same spot. It runs at two speeds:
  - *Live:* snow, ice, wetness, puddles, grass tint, leaf and flower follow layer 3 as
    it changes, blended, never popped.
  - *Slow:* which trees and shrubs stand where follows the biome map, which moves only
    when the sky state does (a release). The slow ground changes in steps tied to the
    aftermath stages (world.md §Time), only on tiles out of the Fool's sight; a wood
    never changes while watched. How the steps are chosen and staged: **TBD** at the 3D
    prototype.
  - *Authored ground wins.* Towns, roads, farms, landmarks, quest places and each
    Arcanum's site are made by hand in their region and carry masks the ground obeys:
    nothing grows through a building or across a road, and every route world.md
    promises stays open whatever grows.
  - *Saved:* only what play changed on a tile, as a per-tile change list in the save;
    everything else is recomputed. What play can change on the ground: **TBD** with the
    systems that change it.
- **5. The people.** Ordinary people and herds are **the people simulation**: a planned
  simulation that keeps state, deterministic from the world seed plus its saved slow
  state (director ruling, 2026-12-07). How people spend their days, age, are born and die is
  [`npc-system.md`](npc-system.md)'s (§Daily life, §Ambient lives, §Population); who
  the named ones are is [`characters.md`](characters.md)'s, their work
  [`callings.md`](callings.md)'s, and the Blanks and other families
  [`combat.md`](combat.md)'s. The weather changes what they do (shelter, a coat, a
  hurried step), never where canon says they are. Away from the Fool their lives go on
  as data and are acted out only when near. What the slow state holds, and how the
  simulation steps it (across a rest too): **TBD** at the village prototype.
  - *Herds:* flocks, herds and other beasts in groups are kept as herd records, and
    single beasts are drawn from a record only near the Fool ([`world.md`](world.md)
    §Living land). What a record holds, and how beasts are drawn from it and go back
    into it: **TBD** with the people simulation.
- **6. The loader.** Keeps rings of tiles round the Fool:
  - *Near:* full detail, collision, physics, live water, people acting.
  - *Middle:* simpler meshes, instanced; no physics; people as data.
  - *Far:* merged stand-ins for land, woods and landmarks, and the clouds over them
    from layer 3. Landmarks are drawn only within view distance, their detail falling
    off with distance, and no landmark is drawn beyond it, on the ground or in the sky
    ([`world.md`](world.md) §The Spread). View distance: **TBD** at the prototype.
  - It loads ahead along the direction and speed of travel (a horse, a sail, the
    float and the sky-lantern cover ground fast) and unloads with a margin, so turning
    on the spot never thrashes. Region borders are not loading seams: region scenes hold the authored
    ground, and tiles cover the world across them. Ring sizes, tile size and memory:
    **TBD**, set by profiling like every budget here.

The rules every layer keeps:

- **Down only.** A layer reads the layers above it, never below. Nothing in layers 3–6
  writes to the climate or the sky; the climate reads only the baked terrain, once.
- **Deterministic.** The same deal, place and instant give the same answer whatever was
  loaded before and in whatever order: a tile first seen on day 90 matches one watched
  since day 1. Seeds are the world seed hashed with place and time, never draws from a
  shared random stream. Tested like a rest's catch-up: a tile built cold equals the
  same tile watched through. Layers 1–4 and 6 keep no state beyond what is listed above (the climate
  model's state, the ground's change list). Layer 5
  also reads its saved slow state and keeps the same promise: the same seed, saved
  state and play give the same lives, whatever was loaded or watched.
- **Looks, not rules.** Layers 3–6 decide what the world looks and sounds like and how
  bodies react. They never decide canon, a gate or a number in play
  ([`combat.md`](combat.md) §Weather and the body); a quest that needs something in a
  place authors it. There are two exceptions. One is what canon already has the air and the
  water carry: the sail, the float, boats, the sky-lantern and drifting things read the
  wind and the currents ([`combat.md`](combat.md) §Water, §Unfoldings), and no other
  body reads them. The other
  is the people simulation's lives: what happens in one (a birth, an elder's death, the rest of
  [`npc-system.md`](npc-system.md)'s lives) is real and saved, though it never fires a
  `WS_*` flag or opens a gate.
- **Water.** Rivers are baked flow, the sea's level at any shore comes from the sky
  query (above), and the sea's currents come from the climate model; the loader moves
  the near water surface and wet line from them. Live water simulation runs only in the
  near ring.
- **Precision (3D).** Positions are kept in globe coordinates at double precision and
  drawn round a floating origin that re-centres on the Fool, so nothing jitters far from
  where play began.
- **The walked globe and the lens** (director ruling, 2026-11-27). Play happens on one
  walked globe of radius **R_w**: every rule, system, save and distance uses it, and
  metres are walked on it. The view is drawn with the curve of a 1,000 km globe
  (**R_v**). The bend is made in the vertex stage only, and nothing outside drawing
  reads R_v. Angles (latitude and longitude) are the same on both globes.
  R_w is 12 km in the prototype (a slider tests 8 km); that is a working figure, and
  the world may grow ([`world.md`](world.md) §Living land), so the final R_w is **TBD**
  after sizing. How aiming, picking and culling see through the lens is **TBD** at the
  3D prototype.

## The memory of past Fools (both forms)

How [`narrative.md`](narrative.md) §Between deals is kept; narrative.md owns what passes
from one deal to the next, this section only how it is stored and checked. The shape,
ruled 2026-11-23: **a profile-level memory file, snapshotted into the save at New Game,
written once per run ID, with atomic writes; no `WS_*` flag; presentation only;
deleting it loses nothing.**

- **Where it lives.** One file per player profile, beside the save slots and never
  inside one. **TBD:** the exact path in each engine, and how several players on one
  machine are kept apart (separate in-game profiles, or one profile with a choice at New
  Game to deal from a fresh deck).
- **What it holds: the last finished run.** Only the most recent finished run passes
  on. Stable IDs and small values only, never a definition:
  - the schema version and the run ID (made at New Game and kept in the slot);
  - the ending: `true` or `early`;
  - the wake spot that run's Fool woke at, whose fire is the last Fool's fire
    ([`world.md`](world.md) §Regions, the Cliff);
  - the Fool's appearance: the ID of the body the player chose, plus IDs and values for
    whatever else of the look goes with it, which is **TBD**
    ([`characters.md`](characters.md) §The Fool);
  - the carving: `finished` or `half-whittled` (an Early Shuffle), and the IDs of the
    techniques the run learned ([`characters.md`](characters.md) §The Fool — Whittles);
  - the first card the run turned, for a True Shuffle only (an Early Shuffle's dawn is
    plain grey); whether the next opening reads it is **TBD** (MQ00 Open questions);
  - the roads that run's Fool walked, for the next deal's wind. How they are stored
    (strokes, cells with direction bins, or road edges) and capped is **TBD** at the
    prototype ([`world.md`](world.md) §What the Stall holds).

  Whether the file also keeps older runs, as the Cliff's camp cap may want
  ([`world.md`](world.md) §Regions, the Cliff), is **TBD**; only the newest ever passes on.
- **The pristine default is authored data.** A shipped, immutable pristine-memory
  definition holds the canon predecessor: the canon Dancer's look, their wake spot and
  fire, their carving, their road and their camps (narrative.md §Between deals, the
  pristine state). A missing, unreadable or newer-version file means pristine: it is
  set aside, never deleted, and never blocks a New Game. An appearance or technique ID the build no
  longer knows falls back to the pristine value, field by field.
- **Snapshotted into the save at New Game.** New Game resolves the file (or the
  pristine default) once and copies it into the new save; the save never reads the
  file again. Continuing a slot is untouched by another slot finishing, by the file
  changing, or by its deletion.
- **Written once per run ID, atomically.** When a Shuffle completes, True or Early, the
  run writes its entry under its run ID, to a temporary file that is then renamed into
  place, so an interrupted write leaves the old file or the new one, whole. The Refusal
  writes nothing (the deal is not finished); nor does quitting or abandoning a slot.
  A run ID writes once: a second Shuffle from a reloaded save of the same run does not
  write again. Across runs the most recent finished run always replaces the one that
  passes on, whatever its ending, so an Early Shuffle of a later run replaces an earlier
  run's True Shuffle. Within one run the first write stands: an Early Shuffle followed,
  from a reload of the same run, by a True Shuffle leaves the Early entry.
- **During a run** the slot carries: its run ID, its snapshot, the wake spot it used,
  the carving techniques learned (an append-only ID set), and the road being walked,
  bounded in size (fast travel adds nothing to it; the Fool did not walk it).
- **No flag, presentation only.** No `WS_*` flag records any of it. WorldState, quest
  state machines and frontmatter, the Fool's Reading, NPC memory, barks, Renown and
  combat tuning, the Dancer's fight included ([`arcana.md`](arcana.md) §XXI), never read
  it. Only presentation does: the Cliff's dressing, the quests' `[Memory: …]` variants
  ([`quests/README.md`](../quests/README.md)), the Dancer's look, and the old roads'
  share of the wind. A lint fails any quest frontmatter, quest graph or world-state
  definition that names it.
- **Deleting it loses nothing.** New Games after that deal pristine; running slots keep
  their snapshots; no progress, item or unlock lives in the file.
- **Test surfaces** (mandatory once built, in both engines, under the existing
  surfaces of each engine's testing table):
  - *Save migrations:* the memory file's own schema and migration chain, checked
    against fixtures; missing, corrupt and newer-version files give pristine; unknown
    IDs fall back field by field; an interrupted write leaves a whole file; a slot's
    snapshot is unchanged after the file is edited or deleted.
  - *Quest state machines:* a True and an Early Shuffle each write once per run ID; the
    Refusal writes nothing; a second Shuffle from a reload of the same run writes
    nothing; a later run's Early Shuffle replaces an earlier run's True Shuffle; MQ00
    completes from every wake spot under every memory state (pristine, after a True
    Shuffle, after an Early Shuffle).
  - *World-state transitions:* identical flag and quest transitions under the pristine
    and fixture memories; the memory fires no flag.
  - *Definition drift:* every wake spot, appearance and technique ID in the pristine
    definition resolves.
  - *Once the old roads are built:* every climate output except the wind is unchanged
    with any road, and a sail's speed is unchanged by any road ([`world.md`](world.md)
    §What the Stall holds).

## Godot — the 2D form

**History (2026-11-26):** the game's form is 3D (§Engine status). This section is kept as
the 2D form's record and is no longer maintained.

Owns the conventions **the `godot/` project is written against** (from 2026-08-17).
It is a translation of the engine-independent architecture reasoning kept in the Unity
body below — same contracts, Godot vocabulary. Where the two disagree about the 2D game,
this section wins. Content facts still live in their owning docs
([`arcana.md`](arcana.md), [`world.md`](world.md), [`combat.md`](combat.md),
[`progression.md`](progression.md)); this section owns only how they are represented and
enforced in code.

### Engine and pipeline (Godot)

| Choice | Decision | Rationale |
|---|---|---|
| Engine | **Godot 4.7.1**, project at `godot/` (headless: `godot --headless --path godot …`) | 2D-native scene/node model, a fast headless loop that makes tests the default instrument, and no per-seat cost for an AI dev team. The existing Godot code and the art lane already live here. |
| Language | **GDScript, statically typed everywhere** | One language and one toolchain across systems, scenes, tools, and tests — the director's scene/art work and the systems work stay in the same project. C# / godot-mono is **not** used for game systems; `shared/Tarrock.Shared` stays the seed it is (see **Engine status**). |
| Render method | `gl_compatibility` (desktop and mobile) | A 2D storybook needs no clustered/deferred features; the widest hardware reach keeps the GDD's "nothing may preclude mobile" clause open. |
| Presentation | 2D, oblique top-down; `canvas_items` stretch, 1280×720 base viewport | The form stated in `GDD.md` §Theme / Setting / Genre. `canvas_items` scales world and UI together and keeps painterly art readable at arbitrary window sizes. |
| Camera | One `Camera2D` on the persistent layer, driven by a follow/framing service | The 2D counterpart of the Unity body's Cinemachine row: framing states (travel, Focus, boss arena, side-view sequence) are service-driven, never hand-rolled per scene. |
| Input | Godot **InputMap** actions only | Rebindable and device-abstracted; required by the port-readiness rules below. |
| Localization | Godot translation CSV under `godot/localization/`, resolved with `tr()` | Same day-one rule as the Unity body; see **Localization (Godot)**. |
| Content delivery | **Scene switching beneath a persistent autoload layer** — no Addressables analog | Regions are discrete authored `.tscn` files (`world.md` §Regions), loaded and freed one at a time while the persistent layer keeps services alive. Packing/streaming strategy is a build-time question, deferred (see **Open questions**). |
| Primary platform | PC / Steam | Unchanged from `GDD.md` §Target Platforms; development and tuning baseline. |
| Port posture | Console/mobile must never be *blocked* | Unchanged, restated for Godot below. |

#### Port-readiness rules (Godot)

1. **Input abstraction.** Gameplay code reads named InputMap actions through the one
   constants surface (`Input.is_action_pressed(InputActions.DODGE)`), never raw keycodes,
   `Input.is_key_pressed`, or a literal action string.
   Actions are authored device-agnostically and are rebindable at runtime.
2. **UI scaling.** Every `Control` uses anchors and container layout; nothing is placed at
   a fixed pixel offset that assumes 1280×720; the HUD root honours safe-area insets.
3. **No platform-specific hacks in gameplay/UI code.** Achievements, cloud saves, and
   storefront overlays sit behind one thin platform-services interface — never
   `OS.get_name()` branches scattered through gameplay.

### Architecture principles (Godot)

1. **SSOT carried into code.** Data flows **docs → `.tres` Resource assets → runtime**.
   A fact — a Trump's Present-slot effect, a world-state's firing quest, a region's
   adjacency — is authored once, as one resource. Code reads that resource; it never
   hardcodes a second copy. If a canon doc changes, exactly one resource changes.
2. **Data-driven core.** Trumps, Arcana, quests, world states, regions, dialogue, barks,
   and enemies are authored as `Resource` subclasses saved to `.tres`, not as code, so
   content authoring touches data and docs rather than engine code.
3. **Decoupling over convenience.** Systems talk through **typed signals declared on the
   service that owns the fact** and through read-only queries — never direct references
   to each other's nodes. There is **no global event bus** (an event bus is a God object
   with a nicer name); a subscriber connects to the owning service's signal.
4. **One autoload, and it is a composition root.** `Services`
   (`godot/systems/core/services.gd`) is the **only** entry in `project.godot`'s autoload
   list. It constructs and holds the long-lived services (world state, save, quests,
   dialogue, audio, localization) and hands them out. Every service is a plain
   `RefCounted` object **constructible without a scene tree**, so a headless test builds
   one directly (`WorldStateService.new()`) with no autoload, no scene, and no `SceneTree`
   in the way. Services never reach for `Services` themselves — dependencies are passed
   into their constructors.
5. **Scenes call systems; systems never reach into scenes.** No system does
   `get_node("/root/…")` or holds a `NodePath` into a region scene. A scene script obtains
   the services it needs, calls their methods, and connects to their signals; the flow of
   control into a scene is always a signal or a call the scene itself initiated.
6. **The persistent layer survives region switches.** The autoload layer plus the Fool,
   Pip, the camera, and the UI root are never freed when a region scene is swapped, so
   world state, save state, and UI outlive every transition (see **Regions and the
   persistent layer**).

### Project layout (`godot/`)

One folder per feature under `godot/systems/` — the direct analog of the Unity body's
one-asmdef-per-feature rule, matching the SSOT doc that owns each feature's content.
Boundaries are enforced by review and by the dependency direction below, not by the
engine; a system that needs a sibling's type takes that dependency deliberately, and
cycles are a review failure.

```
godot/
  project.godot                    # one autoload (Services); InputMap; warnings-as-errors
  systems/
    core/                          # Services composition root, base Definition resource,
                                   #   shared utilities; depends on nothing project-specific
    world_state/                   # world.md matrix, global states, Renown  (see below)
    save/                          # versioned save model + migration chain
    quests/                        # quest state machines; the only writer of world state
    dialogue/                      # dialogue graphs, choice tables, style lints
    trumps/                        # arcana.md Trump tables, progression.md Pocket Spread
    combat/                        # combat.md player kit, Focus, Fortune in combat
    enemies/                       # combat.md Blanks, Beasts, Fog-masks
    pip/                           # combat.md §Pip command wheel
    regions/                       # world.md regions, scene switching, Waystations
    progression/                   # progression.md economy, Renown, White Rose, Fortune
    callings/                      # callings.md roles, shifts, wages, Days Lived
    npc/                           # npc-system.md barks, people simulation, rumor, memory
    ui/                            # art-audio.md UI, HUD, Almanack, map-as-spread
    <feature>/definitions/         # EVERY feature: its Resource subclasses,
                                   #   one class per file, snake_case filenames
  data/<feature>/                  # .tres definition assets (generated or hand-authored)
  localization/strings.csv         # translation table(s); the only home of player text
  scenes/                          # region, character, and UI scenes (.tscn)
  scripts/                         # existing presentation scripts (player, Pip follower,
                                   #   animators); migrate under systems/ only when a
                                   #   round actually touches them
  art/                             # art packs and ART-REQUESTS.md (the director's lane)
  tests/
    run_all.sh                     # THE command; exit 0 = green
    runner.gd                      # headless entry point
    lib/tarrock_test.gd            # assertion helpers
    unit/*_test.gd                 # system tests (no scene tree required)
    *_test.gd                      # legacy scene-tree tests, still run by run_all.sh
  tools/                           # gen_definitions.py (arrives with the WorldState
                                   #   round), capture tools
```

Dependency direction: `core` ← everything; `world_state` ← `quests`, and everything else
reads world state through queries and signals; `quests` writes world state and nothing
else does. `ui` depends on the rest only through queries and signals, never the reverse.

### The runtime data model (Godot)

Definitions are **immutable at runtime** — authored data, loaded once, never written to
during play. This is enforced by convention *and* by a test asserting that no system
mutates a loaded definition (owed by the first round that ships a definition a system
reads — WorldState). All mutable state lives in the save model (below).

| Resource (`class_name`) | Mirrors | Key fields |
|---|---|---|
| `TrumpDefinition` | [`arcana.md`](arcana.md) per-Trump tables | Stable ID, display-name key, card number, **six effect references** — one per slot (`Past`, `Present`, `Future`) × orientation (upright/reversed) — plus the reversed burden. |
| `ArcanaDefinition` | [`arcana.md`](arcana.md) index + per-Arcana sections | ID, region reference, quest reference, encounter type/tier, gate condition, the `TrumpDefinition` it yields. |
| `QuestDefinition` | `../quests/` scripts | ID (`MQ##` / `SQ-<REGION>-##`), title key, arcana and region references, required/fired world states, branch groups, its state machine. |
| `WorldStateDefinition` | [`world.md`](world.md) §World-state matrix, one asset per row | The `WS_*` ID (character-identical to the matrix), firing quest reference, human-readable effect summary (doc text, not logic — logic lives in whoever subscribes). |
| `RegionDefinition` | [`world.md`](world.md) §Regions, §Layout, §Time | ID, display-name key, scene path, difficulty band, adjacency list, Waystation references, place on the globe (latitude and longitude; the held hour derives from it and the sun's position), pall (if any) and the `WS_*` flag that lifts it. |
| `CallingDefinition` | [`callings.md`](callings.md) §The Callings, §Loop archetypes | ID, region reference, loop archetypes (a primary and an optional secondary), wage per loop, Renown suit, outfit item reference, shifts-to-outfit and shifts-to-recognition thresholds, bound/unbound forms (successor Calling and the flag that swaps them). |
| `DialogueGraph` | [`narrative.md`](narrative.md) style, per-quest dialogue | Node graph resource; branch conditions are WorldState queries, never hardcoded booleans; every line is a translation key. |
| `EnemyDefinition` | [`combat.md`](combat.md) §Enemies | Suit × rank composition, stat block, telegraph timings, shared sprite/animation family reference — one asset per suit/rank combination. |
| `BarkDefinition` | [`npc-system.md`](npc-system.md) bark layers | A line key plus its conditions: layer, required `WS_*` combination, act/`CONFESSED` state, Renown tier, `READING_ORDER` motif query, region, suit. |
| `NPCProfile` | [`npc-system.md`](npc-system.md) + [`characters.md`](characters.md) | A person's fixed identity: suit, Court rank, region, home/work/gathering anchors, schedule entries (their shape is **TBD** with the people simulation), the tableau routine if the person is looped; for named NPCs, the per-NPC memory flag set. The life a person has lived since (age, births, death) is save state, never on the profile (**Save system**). Whether ambient profiles are authored or drawn from the seed, and what else a profile holds: **TBD** at the village prototype. |
| `SkyDefinition`, `ClimateEventDefinition`, `WeatherTable`, `TideSiteDefinition` | [`world.md`](world.md) §Time | Fields in **The sky and the world underneath**. |
| `PristineMemoryDefinition`, `WakeSpotDefinition`, `CarvingTechniqueDefinition` | [`narrative.md`](narrative.md) §Between deals, [`world.md`](world.md) §Regions (the Cliff), [`characters.md`](characters.md) §The Minors | Fields in **The memory of past Fools**: the canon predecessor's record; each wake spot's ID and place on the Cliff; each technique's ID and the detail it adds to the carving. |
| `PassageRouteDefinition` | [`combat.md`](combat.md) §Passage, [`callings.md`](callings.md) §Working your passage | Route, vehicle (cart, ferry, boat), stops, fare, and the Calling role that works the crossing, if any. |
| `StableDefinition` | [`combat.md`](combat.md) §Horses | **Not yet built:** horses build after the 3D prototype. Fields then. |

All of them extend one small base resource in `systems/core/` carrying the stable ID and
its validation, so "has a stable ID" is structural rather than a habit.

**Six-expression rule in data:** a `TrumpDefinition` never stores "one effect plus
modifiers" — it stores six explicit effect references, so `arcana.md` design rule 5 is
structurally impossible to under-implement. The reversed burden is data on the Trump,
applied by whichever slot the reversed card currently occupies.

**Generated vs. hand-authored.** Where a doc is already a table or frontmatter, the
`.tres` assets are **generated** from the doc by `godot/tools/gen_definitions.py` (built
in the WorldState round of `docs/gauntlet-systems/`; each later round extends it), and a
**drift test** fails whenever the docs and the generated data disagree — the doc stays the
source, and a canon edit cannot silently fail to reach the game:

| Generated from | Produces |
|---|---|
| [`world.md`](world.md) §World-state matrix | one `WorldStateDefinition` per row |
| [`world.md`](world.md) §Global states (act thresholds) | the act-threshold table |
| [`world.md`](world.md) §Regions (the list) | `RegionDefinition` set (adjacency is a diagram, so `RegionGraph` is hand-authored data citing §Layout's adjacency table) |
| `../quests/` YAML frontmatter | `QuestDefinition` metadata (see **Quests at runtime**) |
| [`progression.md`](progression.md) §Renown | the Renown ladder thresholds |

Everything whose canon is prose is **hand-authored**, and each asset records the doc
section it was authored from (`source_ref`, e.g. `arcana.md §XII. The Hanged Man`) so a
reviewer can check it against canon without guessing: Trump effects and burdens,
`ArcanaDefinition` encounter data, dialogue graphs, barks, enemy behavior, NPC profiles,
and Calling definitions (the §The Callings table is prose until it gains archetype and
threshold columns, at which point it joins the generated set).

### The WorldState service (Godot)

`WorldStateService` is **the only mutation path** for world-state flags, Renown, and quest
state. No other system reads or writes a flag by any other route. Same contract as the
Unity body, in Godot terms:

- **Reads:** any system may query the service at any time — `is_fired(id) -> bool`,
  Renown per suit, current act — including from `DialogueGraph` branch conditions and UI.
  Queries are **plain per-flag booleans**, never an ordered log, so a check like "Sun
  unbound AND Star unbound" is correct regardless of unbind order (`world.md`'s
  order-independence rule).
- **Writes:** only quest state-machine transitions fire flags, set quest state, or record
  branch choices. Combat, dialogue, UI, and NPCs never write state; they raise domain
  events, and a quest transition responds and, if its conditions hold, calls the service.
  **One reviewed exception, for Renown only:** `progression.md` says Renown "moves in
  response to deeds and quest choices", and most deeds are not quests — so the
  progression economy's `record_deed(deed)` is the second (and last) writer of Renown,
  applying the deed table's per-suit reactions; it can never touch a flag, the Reading, or
  quest state.
- **Signals:** every successful mutation emits a typed signal on the service —
  `world_state_fired(id: StringName)`, `renown_changed(suit: Suit.Id, old: int, new: int)`
  (plus `renown_tier_changed` when the ladder tier moves), `act_changed(old: int, new: int)`,
  `reading_appended(arcana_id: StringName, index: int)`, and the equivalents for quest
  state, the Hermit answer, and named-NPC memory. Interested systems connect; **polling
  is forbidden**. Restoring a save does not emit — loading is not an event.
- **Permanence by construction:** there is **no un-fire method**. `fire(id)` exists;
  nothing named `unfire`, `clear`, or `set(id, false)` exists anywhere in the service's or
  the save container's surface, so "no unbinding is reversible" (`world.md`) is not a bug
  class to guard against — it is a call that cannot be written.
- **`READING_ORDER` is append-only:** the service itself appends an Arcana when its
  unbinding flag fires (branch flags never append); there is no public reorder, removal,
  or manual append — the Reading cannot drift from the flags.
- **`HERMIT_ANSWER` is set-once:** a second write is an error, not an overwrite.
- **Per-named-NPC memory** is held keyed by NPC ID alongside quest and Renown state.

This is the docs' own "nothing else may mutate the matrix" rule, compiled.

### Time (Godot)

`GameClock` (`systems/core/`) is world time — in-game seconds advanced by the composition
root from the engine's already-scaled delta, paused by menus, dialogue, and the Spread,
held through an Arcanum's encounter (below), and the only clock gameplay reads. It is the data behind [`world.md`](world.md) §Time:

- **Day length is one constant, and the clock's second stays the play-second.**
  `GameClock` keeps counting seconds of play exactly as it does today; day and hour are
  a derived view over it — 60 clock seconds = 1 game hour, 1,440 = 1 day = 24 real
  minutes — exposed as day, hour, and time-of-day queries on the clock. A doc number
  written as "an hour at the post" therefore means one real minute.
- **The sky is not the clock.** Light and shadow direction read the *sky query*
  ([The sky and the world underneath](#the-sky-and-the-world-underneath-both-forms)),
  which answers the light at the region's place (`RegionDefinition`) from the clock and
  the release stamps: the held hour until `WS_SUN_UNBOUND` has fired, that place's own
  hour afterwards (it can be midnight at the Mirrormarsh at clock noon), and a held
  hour that drifts with the season once `WS_DEATH_UNBOUND` has fired, in every case under
  the region's pall while its Arcanum is bound. `TimeBand` keeps `NONE` before
  `WS_SUN_UNBOUND`, because no place has a day of light to band
  ([`npc-system.md`](npc-system.md) §Bark layers, §Daily life), and a looped NPC keeps
  its tableau anchor until its region's release; what paces an unlooped person's life
  before the Sun is **TBD** with the people simulation. After it, the band is the one
  the sky query gives at the NPC's place, never the clock's hour. (Owed: the shipped
  `ScheduleService.band_at` derives the band from the clock alone; it must read the sky
  query. A Systems Gauntlet item.) Nothing reads the clock for time-of-day directly, so
  the held sky is one query and not a scattering of `if`s.
- **An encounter holds the clock** ([`world.md`](world.md) §Time, "the office holds its
  moment"): from the moment an Arcanum's encounter begins until its release, or until
  the Fool leaves it unfinished, `GameClock` does not advance while play runs on, so a
  release stamps the hour the encounter began. Admission is checked once, at the start:
  the Sun's and the Moon's encounters read the clock's hour (clock noon), the one
  admission that reads the clock directly; the Star's reads the sky query (night at the
  Mere). An admission is a wait, never a flag, and never moves the clock itself.
- **Rest sleeps to a chosen hour:** a Waystation rest advances the clock to the next
  morning, noon or midnight, as the Fool picks. During play the clock never
  rewinds — time only goes forward, the same rule as a `WS_*` flag; a load restores the
  saved day and hour, the one place the clock is set rather than advanced.
- **The sky and the world model are services.** The sky query and the world model
  ([The sky and the world underneath](#the-sky-and-the-world-underneath-both-forms)) are
  plain `RefCounted` services held by `Services`, constructible without a scene tree.
  The world model steps from `GameClock`'s advance, never from a region scene's
  `_process`, so unloaded regions move on with the loaded one.
- **Known unfoldings** ([`combat.md`](combat.md) §Unfoldings) are an append-only ID set
  in the save, like fired flags; a new game starts with the coracle in it (innate). Which
  form the Bindle is in right now is frame state and is never saved.

### Regions and the persistent layer

- **Persistent layer:** the `Services` autoload plus the Fool, Pip, the `Camera2D`, and
  the UI root live above the swapped scene and are never freed by a region change.
- **One scene per region**, matching `world.md` §Regions one-to-one, with adjacency read
  from the `RegionGraph` data (hand-authored from `world.md` §Layout's adjacency table,
  every edge citing its sentence; gates are data on edges) — never hardcoded in a scene.
- **`RegionService` is the only system allowed to load or free a region scene.** A
  transition frees the outgoing scene, instances the incoming one under the persistent
  layer, and re-anchors the Fool and Pip at the arrival Waystation or edge marker; every
  service survives untouched, and a test asserts service identity across a switch.
- **Waystations** (rest, respec, Rose regrowth, and fast travel once
  `WS_CHARIOT_UNBOUND` has fired) are region-owned nodes referenced by
  `RegionDefinition`; their rules belong to [`progression.md`](progression.md) §Waystations.

### Save system (Godot)

- **Format:** versioned JSON under `user://saves/`. Every file embeds `schema_version`
  (int).
- **Migrations:** each version bump ships an explicit `migrate_v3_to_v4`-style function,
  run in sequence on load until the save reaches the current version. A missing
  intermediate migration is a **hard failure**, never a best-effort guess, and each
  migration is tested against a checked-in fixture save.
- **IDs only:** the save never serializes a definition resource. It stores stable string
  IDs (`WS_SUN_UNBOUND`, `MQ13`, Trump IDs) and the mutable data attached to them (quest
  state, Pocket Spread slot assignments and orientations, Renown, inventory counts, the
  clock's day and hour, shifts worked per Calling, known unfoldings, the sky and
  world-model values listed in **The sky and the world underneath**, the run's memory
  values listed in **The memory of past Fools**, the people simulation's slow state
  (**The world in layers**, layer 5), and, once horses are built, the horses owned and
  where each is stabled); definitions are
  re-resolved from ID at load. The Calling currently held and the Bindle's current form
  are frame state and are not saved.
- **The memory of past Fools** is a profile-level file beside `user://saves/`, never
  inside a slot; New Game snapshots it into the slot (**The memory of past Fools**).
- **Append-only containers:** the fired-flag set exposes `add(id)` and nothing else; the
  `READING_ORDER` list exposes `append(id)` and nothing else. Per-named-NPC memory is
  stored keyed by NPC ID.
- **The people simulation's slow state** is saved per person and per herd record, keyed
  by stable ID: what each life has come to (once Death is unbound: age, a held
  pregnancy come to term, a birth, a death and its funeral; and the deeds a person
  remembers, [`npc-system.md`](npc-system.md)). Its exact fields, its size at 10,000
  people and its first schema version are **TBD** at the village prototype; like every
  save field it ships with its migration.

### Quests at runtime (Godot)

`QuestDefinition` is a small state machine: named states, and transitions gated by events
(combat, dialogue, region triggers) and/or WorldState conditions. Reaching a terminal
`complete` state is the only thing that permits the quest's `fires` world states to be
committed — a quest that is abandoned mid-way commits nothing.

Quest docs' YAML frontmatter maps 1:1 onto `QuestDefinition` fields. The frontmatter
**schema itself is owned by [`quests/README.md`](../quests/README.md)** and is not
restated here; the mapping is:

| Frontmatter key | `QuestDefinition` field | Notes |
|---|---|---|
| `id` | `id` | `MQ##` / `SQ-<REGION>-##`, per `GLOSSARY.md`. |
| `title` | `title_key` | Translation key (`QUEST_<ID>_TITLE`, generated into `localization/quest_titles.csv`), never a literal. |
| `arcana` | `arcana_number` | The card number (0 = none, 1–21), parsed from the roman numeral at generation time — the same key `WorldStateDefinition` uses; an `ArcanaDefinition` lookup by number arrives with the Trumps round. |
| `region` | `region_id` | The region token (`CLIFF`, `PRESTIGE`, … — the same token side-quest ids use; GLOSSARY names with "The" dropped, uppercase); resolved to a `RegionDefinition` once the Regions round ships them. |
| `requires` | `required_states` | `WS_*` and/or quest IDs; all must hold before the opening state is reachable. |
| `fires` | `fired_states` | Committed through `WorldStateService` at completion only. |
| `branches` | `branch_groups` | Mutually exclusive `WS_*` sets; the runtime enforces exactly one per group at completion. |
| `type` | `type` | Main / Side; drives Almanack categorization. |
| `status` | — | Doc-workflow field, not imported; validation may warn when it disagrees with what shipped. |

A quest doc's beats inform the authored transition graph but are not part of this
mapping — the frontmatter is metadata for cross-referencing and validation (the
generator's drift check and the catalog's boot validation check that every `requires` ID
exists as a `WorldStateDefinition` or a quest). The graph itself is a hand-authored
`QuestGraph` resource (`data/quests/graphs/<ID>.tres`) that the generated definition links
to when it exists; scenes, combat, and dialogue **raise events** (`QuestEvents`) on the
`QuestService`, whose transitions are the only writers of world state, and a quest's
`fires` (plus exactly one chosen flag per branch group) commit only on reaching a
complete state.

### Localization (Godot)

Godot translation CSVs under `godot/localization/`, resolved with `tr()`, from day one
(the CSV is the authored source; Godot's imported `.translation` files are build
artifacts, registered in `project.godot`'s `locale/translations`).
**No player-facing string literal ever appears in code or in a data resource** — UI text,
dialogue lines, item names, and quest titles are translation keys. A lint test walks
`.tscn` files under `scenes/` and `systems/`, `.gd` files under `systems/`, and `.tres`
files under `data/` (doc-citation fields such as `effect_summary`/`source_ref` exempted)
and fails on a displayable literal, so the rule is enforced rather than remembered. Keys are stable IDs; the CSV is the only place English
text lives.

### Input actions

The InputMap action list gameplay code may read (device-agnostic, all rebindable):

`move_left`, `move_right`, `move_up`, `move_down`, `sprint`, `interact`, `attack_light`,
`attack_heavy`, `dodge`, `block_step`, `focus`, `focus_cycle`, `rose`, `pip_wheel`, `spread`,
`almanack`, `pause`.

Godot's built-in `ui_*` actions are for menu navigation only; gameplay code never reads
them (`godot/scripts/player.gd`'s current `ui_*` use is migrated). Verbs map to
[`combat.md`](combat.md): `focus` holds the Focus stance (`focus_cycle` steps the lock to the next target), `dodge`
is the roll and its directional variants inside Focus, `block_step` is the hop-guard, `sprint` is held (or
toggled, per §Accessibility); there is deliberately **no jump action** in the top-down
grammar.

### Testing (Godot)

**One command runs everything: `bash godot/tests/run_all.sh` — exit 0 is green, and any
failing test fails the command.** It runs the headless unit suite and the legacy
scene-tree tests together; a test that only passes when run alone does not count.

| Surface | Type | Why mandatory |
|---|---|---|
| World-state transitions | headless unit | The fire/query/permanence contract is the game's single mutation path; a regression here corrupts every save. |
| Quest state machines | headless unit | Quest logic is pure data plus transitions, and quests are the only writer of world state. |
| Save migrations | headless unit | Every migration is verified against a fixture save; a silent migration bug corrupts existing players' saves. |
| Definition drift | headless unit | Generated `.tres` assets must still match the docs they came from (see **Generated vs. hand-authored**). |
| Localization lint | headless unit | Catches a player-facing literal the day it is written. |
| Sky and world model | headless unit | Once built: the test surfaces and golden vectors in **The sky and the world underneath**; a sky that drifts from the vectors lights the whole world wrong. |
| Memory of past Fools | headless unit | Once built: the tests in **The memory of past Fools**. A file shared across slots must never corrupt a save, gate a quest or fire a flag. |
| People simulation | headless unit | Once built: a life comes out the same across a rest as played through, and loaded as unloaded; no person ages, is born or dies before `WS_DEATH_UNBOUND`, and Pip never ages; new conceptions only once both `WS_DEATH_UNBOUND` and `WS_EMPRESS_UNBOUND` have fired, in both orders; ambient deaths only of elders (the Stillmarsh's waiting aside), off screen, each followed by a funeral; no generated event harms a person; every life survives a save, a load and each migration. A soak at **20,000 people**, twice the starting population ([`npc-system.md`](npc-system.md) §Population), holds all of these. |

Additionally (from the Regions round onward): **one integration test per region scene**, asserting the scene instances
under the persistent layer, its `RegionDefinition` resolves, its Waystation (if any) is
reachable, and every service survives the switch.

Services are plain objects, so unit tests construct them directly; a test that needs a
`SceneTree` is an integration test and says so by living in the integration set.

### Coding conventions (GDScript)

- **Static typing everywhere.** Every variable, parameter, and return is typed;
  `debug/gdscript/warnings/untyped_declaration` is set to **error** in `project.godot`, so
  an untyped declaration fails the build rather than a review.
- **One class per file**, file named for the class: `snake_case` filenames,
  `PascalCase` `class_name` (`world_state_service.gd` → `class_name WorldStateService`).
- **Naming:** `snake_case` for functions and variables, `PascalCase` for classes and
  enums, `SCREAMING_SNAKE_CASE` for constants, a `_leading_underscore` for private members
  (privates are private by review, not by the language — treat the underscore as binding).
- **`##` doc comments** on every public class and public method, saying what the caller
  gets, not how it works.
- **Typed signals** (`signal world_state_fired(id: StringName)`), declared on the service
  that owns the fact. No global event bus.
- **No magic strings.** `WS_*`, quest, Trump, and region IDs are read from the definitions
  that own them or from a generated constants surface — never typed as literals in logic.
- **No `get_node` string paths from a system into a scene** (architecture principle 5).
- **No per-frame allocations in combat and AI loops** — no array/dictionary construction
  in `_process`/`_physics_process` hot paths; pool instead.
- **`await` for sequencing**; timers and tweens are for presentation, not for game logic
  whose result something else depends on.

### Performance guardrails (Godot)

- **No per-frame allocations in gameplay loops** (combat, AI, WorldState queries).
- **Pooling** for Blanks and for repeated VFX (Trump effects, hit sparks) — never
  instance/free on the hot path.
- **Profile before optimizing.** No speculative optimization; Godot's profiler decides.
- **Hard budget targets (frame time, draw calls, memory) are TBD** — set once the
  Cliff → Prestige proof slice exists to profile against, per the Unity body's same rule.

### Open questions (TBD) — Godot 2D

- **Hard performance budget targets** — deferred to the proof slice, as above.
- **Export/packing strategy** for region content (single PCK vs. per-region packs) — a
  build-size and load-time decision, deferred until region count and art volume are real.
- ~~Rebinding UI and the settings save~~ — **decided (UI round, 2026-08-18):** rebinds and
  all settings (difficulty mirror, accessibility, text scale, hold/toggle) live in
  `user://settings.cfg` via `ConfigFile`, never in the save file; the save keeps only the
  difficulty mode itself.
- **Whether `shared/Tarrock.Shared` is ever revived** for the 3D form — out of scope
  for the 2D form, which does not consume it.
- **The Callings work verb** — whether the light-attack input doubles as the work verb
  while a role is held, or a new action is added; [`callings.md`](callings.md) §Open
  questions carries the proposal, the Callings round decides.

## Unity — the 3D form

Everything below describes the Unity 6 / C# project in `unity/`, written before the 2D
decision. It stays canonical **for that project**; it is **not** the spec for `godot/`,
and nothing in it may be cited to justify a choice in the Godot project. Read it there for
the reasoning behind a contract, not for the API.

### Engine and pipeline

| Choice | Decision | Rationale |
|---|---|---|
| Engine | Unity 6 LTS | Long support window for a multi-year project run by one human director plus an AI dev team (`GDD.md` §Iteration clause); mature URP and Addressables by this version. |
| Render pipeline | URP, stylized | The storybook-medieval art direction ([`art-audio.md`](art-audio.md)) needs a toon/painterly stylized look, not photoreal fidelity; URP is also the more efficient craft choice to keep 22 open regions performant — efficiency as craft, buying iteration time, per `GDD.md` §Iteration clause, not a budget shortfall. |
| Language | C# | Unity's native language; no alternative considered. |
| Input | Input System package | Rebindable, device-abstracted input is required to keep console/mobile ports non-blocking (see below); the legacy Input Manager does not support this cleanly. |
| Camera | Cinemachine | Third-person action-adventure needs state-driven cameras (combat lock, exploration follow, boss-arena framing) without hand-rolled camera code. |
| Content delivery | Addressables | Enables the region-streaming model (below) and keeps the eventual build size manageable; also the only sane path to any future DLC (GDD's paid-story-DLC possibility). |
| Primary platform | PC / Steam | Matches GDD target platforms; development and tuning baseline. |
| Port posture | Console/mobile must never be *blocked* | Nothing in the architecture may assume mouse+keyboard, a fixed resolution, or unlimited storage. See **Port-readiness rules** below. |

#### Port-readiness rules (non-negotiable, checked at every system's design time)

1. **Input abstraction.** All gameplay code reads from Input System actions, never raw
   device state. Action maps are authored device-agnostically (a "Dodge" action, not a
   "spacebar").
2. **UI scaling.** UI Toolkit / Canvas layouts use anchors and safe-area insets from day
   one; no UI element is authored at a fixed pixel position assuming a specific
   resolution or aspect ratio.
3. **No platform-specific hacks in gameplay/UI code.** Platform differences (achievements,
   save-cloud, storefront overlays) are isolated behind a thin platform-services
   interface, never `#if UNITY_PS5`-style branches scattered through gameplay code.

### Architecture principles

1. **SSOT carried into code.** The design docs are the source of truth; data flows
   **docs → ScriptableObject assets → runtime**. A fact — a Trump's Present-slot effect,
   a world-state's fired-by quest, a region's adjacency — is authored once, as data, in
   one asset. Code reads that asset; it never hardcodes a second copy of the fact. If a
   canon doc changes, exactly one asset changes to match it — never a scattering of
   constants across scripts.
2. **Data-driven core.** Gameplay content (Trumps, Arcana, quests, world states, regions,
   dialogue, enemies) is authored as ScriptableObject assets, not as code. Designed so
   that AI-assisted content authoring (writing a new quest, tuning a Trump) touches data
   assets and docs, not engine code.
3. **Decoupling over convenience.** Systems talk through ScriptableObject event channels
   and the WorldState service (below), not direct references to each other's
   `MonoBehaviour`s. No God objects — no single manager class that knows about combat,
   quests, dialogue, *and* UI.
4. **No static singletons**, with exactly one sanctioned exception: a composition-root /
   bootstrap scene that constructs and wires long-lived services at startup (the WorldState
   service, save service, audio service, etc.). Those services themselves are plain C#
   objects handed out through the bootstrap, not `static` accessors sprinkled through the
   codebase — this keeps them testable in EditMode without a running scene.
5. **Scene-independent services survive region streaming.** Services live in the
   persistent core scene (or as `DontDestroyOnLoad`-managed objects created by the
   bootstrap) so that additive region scenes can load and unload freely without tearing
   down world state, save state, or UI.

### Project structure

#### Assembly definitions

One asmdef per feature, matching the SSOT doc that owns its content, plus Editor and
Tests variants so EditMode tests can reference feature logic without pulling in engine
Editor code:

| Assembly | Corresponds to | Notes |
|---|---|---|
| `Tarrock.Core` | Bootstrap, shared utilities, event-channel base types | Everything else depends on this; this depends on nothing project-specific. |
| `Tarrock.WorldState` | [`world.md`](world.md) world-state matrix, global act states | The single mutation path for all flags/Renown/quest state (see below). |
| `Tarrock.Quests` | [`world.md`](world.md) requires/fires, `../quests/` scripts | Depends on `Tarrock.WorldState`. |
| `Tarrock.Combat` | [`combat.md`](combat.md) | Depends on `Tarrock.Core`; talks to `Tarrock.Trumps` only via event channels. |
| `Tarrock.Trumps` | [`arcana.md`](arcana.md) Trump tables, [`progression.md`](progression.md) Pocket Spread rules | Depends on `Tarrock.WorldState` (Trump effects can read/query state) and `Tarrock.Core`. |
| `Tarrock.Dialogue` | [`narrative.md`](narrative.md) style, dialogue graphs | Depends on `Tarrock.WorldState` (branch on flags), `Tarrock.Quests`. |
| `Tarrock.UI` | [`art-audio.md`](art-audio.md) UI, the Almanack | Depends on the above only through event channels/read-only queries, never direct references. |
| `Tarrock.Regions` | [`world.md`](world.md) regions, streaming | Owns the additive-scene loader and region-local composition. |

Each ships an `.Editor` asmdef (custom inspectors, validation tools) and a `.Tests`
asmdef (EditMode tests referencing only the runtime asmdef, not `.Editor`).

#### Assets/ folder tree

The Unity project root is the repo's **`unity/` subfolder** (Unity 6, URP template with
PC + Mobile renderer assets, Input System package installed) — open `unity/` in Unity
Hub. The tree below applies under `unity/Assets/`.

```
Assets/
  _Project/
    Scenes/
      Bootstrap.unity              # composition root; loads Core additively then a region
      Core.unity                   # persistent scene: WorldState, save, audio, UI root
      Regions/
        Cliff.unity
        Prestige.unity
        ...                        # one additive scene per world.md region
    Scripts/
      Core/
      WorldState/
      Quests/
      Combat/
      Trumps/
      Dialogue/
      UI/
      Regions/
    Data/                          # ScriptableObject assets — the SSOT-in-data layer
      Arcana/
      Trumps/
      Quests/
      WorldStates/                 # one asset per world.md matrix row, WS_* named
      Regions/
      Enemies/
      Dialogue/
    Localization/                  # Unity Localization string tables
    Addressables/                  # Addressable group definitions, region content
    Art/
    Audio/
  Plugins/
  Tests/
    EditMode/
    PlayMode/
```

### The runtime data model

Definitions are **immutable at runtime** — they are authored data, loaded once, and
never written to during play. All mutable state lives in the save model (below). This
mirrors the docs' own SSOT rule: a `TrumpDefinition` asset is to runtime code what
`arcana.md` is to a quest doc — cited, never duplicated.

| ScriptableObject | Mirrors | Key fields |
|---|---|---|
| `TrumpDefinition` | [`arcana.md`](arcana.md) per-Trump tables | Stable ID, display name/card number, **six effect references** — one per slot (`Past`, `Present`, `Future`) × orientation (upright/reversed) — plus the reversed burden description. |
| `ArcanaDefinition` | [`arcana.md`](arcana.md) index + per-Arcana sections | ID, region reference, quest reference, encounter type/tier, gate condition, reference to the `TrumpDefinition` it yields. |
| `QuestDefinition` | `../quests/` scripts | ID (`MQ##` / `SQ-<REGION>-##`), title, arcana reference, region reference, required world states, fired world states, its state machine (below). |
| `WorldStateDefinition` | [`world.md`](world.md) world-state matrix, one asset per row | The `WS_*` ID (identical string to the matrix), firing quest reference, human-readable effect summary (doc text, not logic — logic lives in the systems that subscribe). |
| `RegionDefinition` | [`world.md`](world.md) §Regions, §Layout, §Time | ID, display name, Addressable scene reference, difficulty band, adjacency list, Waystation references, place on the globe (latitude and longitude), pall (if any) and the `WS_*` flag that lifts it. |
| `SkyDefinition`, `ClimateEventDefinition`, `WeatherTable`, `TideSiteDefinition` | [`world.md`](world.md) §Time | Fields in **The sky and the world underneath** (both forms, above). |
| `PristineMemoryDefinition`, `WakeSpotDefinition`, `CarvingTechniqueDefinition` | [`narrative.md`](narrative.md) §Between deals, [`world.md`](world.md) §Regions (the Cliff), [`characters.md`](characters.md) §The Minors | Fields in **The memory of past Fools** (both forms, above). |
| `PassageRouteDefinition` | [`combat.md`](combat.md) §Passage, [`callings.md`](callings.md) §Working your passage | As the Godot row. |
| `StableDefinition` | [`combat.md`](combat.md) §Horses | **Not yet built:** horses build after the 3D prototype. |
| `DialogueGraph` | [`narrative.md`](narrative.md) style, per-quest dialogue | Node graph asset; branches read WorldState queries, never hardcoded booleans. |
| `EnemyDefinition` | [`combat.md`](combat.md) Blanks | Suit × rank composition (Cups/Swords/Wands/Coins × the four ranks), stat block, shared rig reference — one definition asset per suit/rank combination, one shared rig family, per the GDD's asset-sharing mandate. |
| `BarkDefinition` | [`design/npc-system.md`](npc-system.md) bark layers | A line plus its conditions: layer (1–7), required `WS_*` combination, act/`CONFESSED` state, Renown tier, `READING_ORDER` motif query, region reference, suit reference. |
| `NPCProfile` | [`design/npc-system.md`](npc-system.md) named/ambient NPCs + [`characters.md`](characters.md) | As the Godot row: a person's fixed identity (suit, Court rank, region, home/work/gathering-place anchor references, schedule entries, the tableau routine if looped; for named NPCs, the per-NPC memory flag set). The life lived since is save state, never on the asset. |

**Six-expression rule in data:** a `TrumpDefinition` never stores "one effect plus
modifiers" — it stores six explicit effect references so that arcana.md's "one card,
six expressions" rule is structurally impossible to under-implement. Each reference
points to a small effect asset/strategy object; the reversed burden is data on the
Trump, applied by whichever slot the reversed card currently occupies.

### The WorldState service

A single runtime service is **the only mutation path** for world-state flags, Renown,
and quest state. No other system reads or writes a flag by any other route.

- **Reads:** any system may query the WorldState service (`IsFired(WorldStateId)`,
  current Renown per suit, current act) at any time, including from `DialogueGraph`
  branch conditions and UI.
- **Writes:** only quest state-machine transitions (via `Tarrock.Quests`) call the
  service's fire/adjust methods. Combat, dialogue, and UI never write state directly —
  they raise domain events; a quest's transition responds to the event and, if its
  conditions are met, calls the service. **One reviewed exception, for Renown only**, as
  in the Godot body: most deeds are not quests (`progression.md` §Renown; the deeds of
  [`npc-system.md`](npc-system.md) §Menace and the watch), so the progression economy's
  `RecordDeed(deed)` is the second (and last) writer of Renown, applying the deed
  table's per-suit reactions; it can never fire a flag, touch the Reading, or change
  quest state.
- **Events:** every successful mutation fires a ScriptableObject event channel
  (`OnWorldStateFired`, `OnRenownChanged`, ...). Systems that care (ambient bark
  pools, shop pricing, region dressing) subscribe; they never poll.
- **Order-independence:** per `world.md`'s interaction rules, the service exposes plain
  boolean queries per flag rather than an ordered log, so any system checking "is the Sun
  unbound AND is the Star unbound" behaves correctly regardless of unbind order.

This is deliberately the same shape as the docs' own rule that "nothing else may mutate"
the world-state matrix (`world.md` §World-state matrix) — the service is that rule,
compiled.

### Time

The same contract as **Time (Godot)**, in Unity terms; the sky itself is **The sky and
the world underneath** (both forms, above).

- **One game clock** is world time: seconds of play advanced from the scaled frame
  delta, paused by menus, dialogue and the Spread, and the only clock gameplay reads.
  Day and hour are a derived view (60 clock seconds = 1 game hour, 1,440 = 1 day = 24
  real minutes).
- **An encounter holds the clock** ([`world.md`](world.md) §Time, "the office holds its
  moment"): from the start of an Arcanum's encounter until its release, or until the
  Fool leaves it unfinished, the clock does not advance while play runs on, so a release
  stamps the hour the encounter began. Admission is checked once, at the start: the
  Sun's and the Moon's encounters read the clock's hour (clock noon), the one rule that
  reads the clock for an hour; the Star's reads the sky query (night at the Mere). An
  admission is a wait, never a flag, and never moves the clock.
- **Rest sleeps to a chosen hour** (morning, noon or midnight); the clock never rewinds
  during play, and a load is the one place it is set.
- **The sky query and the world model** are plain C# services wired by the bootstrap,
  testable in EditMode without a scene; the world model steps from the game clock in the
  persistent core scene, never from a region scene, so streamed-out regions move on.
  Nothing reads the clock for time-of-day directly.

### World streaming

- **Persistent core scene** holds the bootstrap-wired services (WorldState, save,
  audio, UI root, Fool/Pip) and is never unloaded.
- **One additive scene per region**, matching `world.md`'s region list one-to-one; the
  Longroad's ring structure and each region's adjacency (`world.md` §Layout) determine
  which neighboring region scenes preload near a boundary.
- **Addressables** deliver region scene content and region-scoped data assets, so a
  region's art/audio/data footprint is only resident in memory while the player is near
  it — required both for PC performance targets and to keep a console/mobile port
  plausible.
- `Tarrock.Regions` owns the streaming loader; it queries `RegionDefinition` assets for
  Addressable keys and adjacency, and it is the only system allowed to load/unload
  region scenes.
- **Tiles across regions.** Inside and across region scenes, the tile loader of
  **[The world in layers](#the-world-in-layers-both-forms)** streams the ground layer
  (instanced grass, trees, rocks, snow and wet surfaces) and the far stand-ins; region
  scenes carry only the authored ground. The tile loader also lives in
  `Tarrock.Regions`.

### Save system

- **Format:** versioned JSON. Every save file embeds a schema version integer.
- **Migrations:** each version bump ships an explicit migration function
  (`MigrateV3ToV4`, etc.) run in sequence on load until the save reaches the current
  version. No "best effort" or implicit migration — a missing migration function for an
  intermediate version is a build error, not a runtime guess.
- **Separation from definitions:** the save model never serializes a `TrumpDefinition`,
  `QuestDefinition`, etc. wholesale. It stores only **stable string IDs** (the same IDs
  authored in the ScriptableObject assets — `WS_SUN_UNBOUND`, `MQ13`, Trump card IDs) and
  the mutable data attached to them (quest state, Pocket Spread slot assignments, Renown
  values, inventory counts). Definitions are re-resolved from ID at load time. This keeps
  saves stable across content patches that don't remove an ID, and keeps the definitions
  themselves free of save-only concerns.
- **World-state permanence, enforced by construction:** per `world.md`, a fired `WS_*`
  flag is permanent within a save — "no unbinding is reversible" is a hard rule, not a
  convention. The save layer represents fired states as an **append-only set**: the only
  operation the save model's world-state container exposes is `Add(id)`; there is no
  `Remove` or `Set(false)` method anywhere in its public surface, so un-firing a flag is
  not a runtime bug to guard against — it is a method that does not exist to call.
- **`READING_ORDER`:** per `world.md` §Global states, the save also records the ordered
  list of unbound Arcana — the Fool's Reading — as it happens, not just the unordered
  `WS_*` set. Same immutability guarantee as world-state flags: the container is
  **append-only** (`Append(id)`, no reorder, no remove), since a card once turned cannot
  un-turn or change position in the Reading. Consumed by the Almanack display, MQ21's
  True Shuffle read-back, and `npc-system.md`'s sequence-bark layer.
- **Per-named-NPC memory:** each named NPC (`characters.md` recurring cast + quest
  promotions) has its own small flag set recording notable dealings with the Fool, plus
  when the Fool first met them (day and Reading length, for npc-system.md's before/after
  rule), stored keyed by NPC ID alongside quest/Renown state. See
  [`design/npc-system.md`](npc-system.md) §Named vs. ambient NPCs.
- **The clock and the sky:** the clock's day and hour, plus the sky and world-model
  values listed in **The sky and the world underneath** (release stamps, the climate
  model's state, the climate-event ledger, the witnessed record, the world seed, the
  climate-model version).
- **The people simulation's slow state:** as **Save system (Godot)**: per person and per
  herd record, keyed by stable ID; exact fields, size and first schema version **TBD**
  at the village prototype.
- **Known unfoldings:** an append-only ID set; a new game starts with the coracle in it
  ([`combat.md`](combat.md) §Unfoldings).
- **The memory of past Fools:** a profile-level file beside the save slots, never inside
  one; New Game snapshots it into the slot, which also carries the run's own memory
  values (**The memory of past Fools**, both forms, above).
- **The Fool's body and look:** the chosen body's ID, plus IDs and values for whatever
  else of the look goes with it (**TBD**, [`characters.md`](characters.md) §The Fool).
  The previous Fool's, which the Dancer wears, are kept apart in the slot's memory
  snapshot and never taken from the current Fool's.
- **Horses**, once built (after the 3D prototype): the horses owned and where each is
  stabled.

### Quests at runtime

`QuestDefinition` is a small state machine: a set of named states, and transitions
between them gated by events (combat, dialogue, region triggers) and/or WorldState
conditions. Reaching a terminal "complete" state is what allows the quest's `fires`
world states to be committed through the WorldState service.

Quest docs in `../quests/` (see [`quests/README.md`](../quests/README.md) for the full
ID scheme and script template — **that file owns the frontmatter schema itself**; this
table is the runtime mapping only) carry YAML frontmatter that maps 1:1 to
`QuestDefinition` fields:

| Frontmatter key | QuestDefinition field | Notes |
|---|---|---|
| `id` | `Id` | `MQ##` or `SQ-<REGION>-##`, per `GLOSSARY.md` naming conventions. |
| `title` | `Title` | Display string; routed through localization, never hardcoded per-locale. |
| `arcana` | `Arcana` (reference) | Resolved to an `ArcanaDefinition` asset by ID at import/authoring time. |
| `region` | `Region` (reference) | Resolved to a `RegionDefinition` asset by ID. |
| `requires` | `RequiredStates` (list) | `WS_*` IDs and/or quest IDs; all must be satisfied before the quest's opening state is reachable. |
| `fires` | `FiredStates` (list) | List of `WS_*` IDs; committed via the WorldState service when the quest reaches completion. |
| `branches` | `BranchGroups` (list of lists) | Mutually exclusive `WS_*` flags set by player choice; the runtime enforces exactly-one-per-group on completion. |
| `type` | `Type` (enum: Main, Side) | Drives Almanack categorization. |
| `status` | — (not imported) | Doc-workflow field only (`outline`/`script`/`implemented`); validation tooling may warn when an implemented quest's doc status disagrees. |

A quest doc's own internal states/beats (its script) inform the authored transition
graph but are not part of the frontmatter mapping above — the frontmatter is metadata
for cross-referencing and validation (e.g., a tool that checks every `requires` ID
exists as a `WorldStateDefinition` asset), not the full state machine.

### Headless validation workflow

All agent/CI validation uses **one Unity launch, not three**:
`Unity -batchmode -nographics -projectPath <repo>/unity -executeMethod Tarrock.Editor.Ci.FullValidate -logFile <log>`
(no `-quit` — the session exits itself: 0 = setup + all EditMode tests green, 1 = test
failures, 2 = setup threw). `Ci.TestsOnly` skips the setup chain. Editor performance
settings (parallel out-of-process import, async shader compilation) are applied by
`Tarrock/Setup/Apply Editor Performance Settings` and live in ProjectSettings.

### Localization

Unity Localization package, string tables, from day one. **No player-facing string
literal ever appears in code** — every piece of UI text, dialogue line, item name, and
quest title is a string-table reference resolved at runtime. This is non-negotiable
even before a second locale is planned: retrofitting localization after strings are
scattered through code is far more expensive than authoring against tables from the
start, and it keeps `DialogueGraph` assets (which already need to swap text by
world-state branch) uniform with everything else.

**Address templates** ([`narrative.md`](narrative.md) §Dialogue style guide): a line
that genders the Fool is one string-table entry that resolves its word at runtime from
the Fool's gender (a field of the chosen body's definition; whether it can be chosen
apart from the body is **TBD**, [`narrative.md`](narrative.md) §Dialogue style guide), with the entry's neutral word for any gender
it gives no word for. Gender is a field of the body's definition, never inferred from a
mesh or file name. The syntax (a Smart String selector, or one key per gender) is
**TBD**; until it is fixed, scripts use the bracket stopgap the style guide gives.

### Stream-safe scenes

The stream-safe setting ([`narrative.md`](narrative.md) §Dialogue style guide) is a
player setting, kept with the other settings and never in a save. It is not a `WS_*`
flag, and WorldState, quest state machines, Renown and NPC memory never read it. A scene
it covers is tagged in its definition (a dialogue node, a cutscene, a bark), and each
tag names either a skip or an authored replacement; nothing is blacked out or muffled.
A skipped or replaced scene leaves the same flags, quest state, Renown and memory as the
scene itself. Which scenes carry a tag follows what the setting covers, which is **TBD**
([`narrative.md`](narrative.md) §Dialogue style guide).

### Testing

| Surface | Type | Why mandatory |
|---|---|---|
| World-state transitions | EditMode | The WorldState service's fire/query/permanence guarantees are the game's single mutation contract (see above); a regression here corrupts every save. |
| Quest state machines | EditMode | Quest logic is pure data + transitions — testable without a scene, and quests are the only path that writes world state. |
| Save migrations | EditMode | Each version's migration function must be independently verified against a fixture save; a silent migration bug corrupts existing players' saves. |
| Sky and world model | EditMode | Once built: the test surfaces and golden vectors in **The sky and the world underneath**. |
| Memory of past Fools | EditMode | Once built: the tests in **The memory of past Fools** (both forms, above). |
| People simulation | EditMode | Once built: the surfaces of the Godot testing table's People simulation row, the 20,000-person soak included. |

Additionally: **one PlayMode smoke test per region**, verifying the region's additive
scene loads, its `RegionDefinition` resolves, and its Waystation (if any) is reachable —
catches streaming/Addressables breakage without needing full gameplay coverage.

**CI:** GitHub Actions, once the repository is hosted on GitHub — running the EditMode
suite (and PlayMode smoke tests where CI runners support it) on every push. Not yet
wired up during the docs phase.

### Coding conventions

- **Block-scoped namespaces** (`namespace Tarrock.Combat { … }`), **never file-scoped**.
  Hard-learned rule: Unity 6000.5 can be forced to *compile* C# 10 file-scoped
  namespaces via a `csc.rsp` langversion override, but the editor's **script-class
  binder cannot parse them** — MonoBehaviours compile and even `AddComponent` in
  memory, then get **silently dropped from scenes at save** ("referenced script
  (Unknown) is missing"), and the Add Component menu reports "script class cannot
  be found." The project stays on Unity's stock C# 9, no `csc.rsp`. A guard test
  (`SceneScriptReferenceTests`) pins required components' presence in the Cliff
  scene so a regression of this class fails CI.
- **One public type per file**, file named for the type.
- **Naming:** `PascalCase` for public members; `_camelCase` for private fields.
- **`[SerializeField] private`** over public fields — Unity Inspector exposure without
  breaking encapsulation.
- **No magic strings.** IDs (`WS_*`, quest IDs, Trump card IDs) are never typed as raw
  string literals in logic — they are read from the definition assets that own them, or
  from a generated/validated constants surface if a compile-time reference is needed.
- **`async`/`await`** for logic flow (loading, save I/O, sequencing gameplay logic).
  Coroutines are acceptable **only** for purely visual sequencing (camera moves, VFX
  timing) where Unity's coroutine/animation tooling is the natural fit.
- **Assembly definitions per feature** — see the asmdef table above; a script that
  needs a type from a sibling feature asmdef takes that as a dependency deliberately,
  not by accident (no cyclic asmdef references).

### Performance guardrails

- **Low-end target: a laptop with an Intel integrated GPU** (director, 2026-11-27). The
  game must run well on it. Rendering detail scales with distance from the camera (the
  loader's rings and landmark view distance, **[The world in
  layers](#the-world-in-layers-both-forms)**). Which machine exactly, and the hard
  budgets on it (below), are **TBD**.
- **No per-frame allocations in gameplay loops** (combat, AI, WorldState queries) —
  avoid LINQ and boxing in `Update`/`FixedUpdate` paths; prefer pooled collections.
- **Object pooling** for Blanks (spawned/despawned constantly across 22 regions) and for
  VFX (Trump effects, combat hits) — never instantiate/destroy on the hot path.
- **Profile before optimizing.** No speculative optimization; the Unity Profiler decides
  where budget actually goes.
- **Hard budget targets (frame time, draw calls, memory) are TBD** — set at milestone M1
  once a real greybox scene (Cliff + Prestige, per the GDD scope ladder) exists to
  profile against. Setting numeric targets before any content exists would be guessing.

### Open questions (TBD)

- Hard performance budget targets (frame time / draw calls / memory) — deferred to M1
  greybox, per **Performance guardrails** above.
- The Spin table's 8 fixed entries (Wheel of Fortune's Present effect) — flagged as TBD
  in `arcana.md` itself; affects `TrumpDefinition` effect-asset count for that Trump
  only, not the data model shape.
- Exact Addressable grouping strategy (per-region vs. per-asset-type groups) — a build
  performance tuning decision, deferred until region count and asset volume are known
  from the Act I milestone (`GDD.md` M3).
