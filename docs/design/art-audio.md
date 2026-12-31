# Art & Audio — SSOT

Owns: visual direction, UI/UX direction, music and sound direction, and the VO plan.
Region facts (layout, gating, mood) are owned by [`world.md`](world.md) and only
translated to palette here; character personality is owned by
[`characters.md`](characters.md); world-state facts are owned by `world.md`'s
world-state matrix — this document only owns how each state *looks and sounds*.
Production-facing art standards — shape language, material/costume rules, silhouette
benchmarks, animation-as-character principles — are owned by
[`art-bible.md`](art-bible.md).

## Visual pillars

Three references, stacked:

1. **Painterly storybook** — Fable's warmth. Soft lighting, saturated but never garish
   color, hand-painted texture feel over photoreal detail.
2. **Rider–Waite–Smith woodcut linework** — every character and prop reads with a clean,
   confident outline, the way the deck's own art does. This is the throughline that ties
   a carnival, a courtroom, and a graveyard into one visual language.
3. **Illuminated-manuscript gold-leaf framing** — all UI chrome (menus, dialogue boxes,
   the Almanack, card art borders) borrows gilded, hand-lettered manuscript framing
   rather than modern flat-UI chrome.

Character proportions are stylized and readable — silhouette-first design, so every
Arcanum and every Blank rank is identifiable at a glance and at a distance, which matters
for a boss-driven game where the player must recognize a threat mid-combat.

**Efficiency as craft** (per `GDD.md` §Iteration clause — these choices buy iteration
time for what matters; they are not a poverty plan):

- Low-poly meshes carrying hand-painted textures (bakes in most of the "painterly" read
  without sculpting detail geometry) — a *style* choice first; it also iterates fast.
- URP stylized toon/painterly shading — a small number of shared shaders (character,
  environment, foliage) reused across all 22 regions, which is what makes the world
  read as one illustrated deck.
- Silhouette-first design lets one Blank art family (per `combat.md`) carry the whole
  *mook* roster through palette and prop variation. **This sharing stops at the
  Blanks: every Arcana is a fully bespoke character** — unique design, silhouette, and
  animation set (`arcana.md` design rule 7), and multiple characters where the card
  is multiple beings (the Lovers). The 21 Arcana are the game's art budget's first
  priority, and each is iterated until it could carry a poster.

## Current build: human-scale terrain, stand-in characters (playtest phase)

**Two forms (2026-11-21; ruled 3D 2026-11-26).** The game's form is 3D (`GDD.md`
§Theme / Setting / Genre); the 2D form is kept as history, no longer maintained.
Everything in this section — human-scale landforms, 3D stand-in
characters — describes the **3D form's** build in
`unity/`. The visual philosophy above is unchanged and transferred intact to the 2D form: silhouette first, the fill-black test,
the shape-language table, and the materials and costume rules
([`art-bible.md`](art-bible.md)). The 2D form's working sprite and animation standards
stay in `godot/art/ART-REQUESTS.md` and
`godot/art/fool-walk-production-v1/ANIMATION-BIBLE.md` as history.

**Status (blessed 2026-07-25, superseding the 2026-07-15 hex-diorama call):** the world
is built as **continuous terrain at human scale**. The playtest build so far (the Cliff
scene) was sculpted in-engine under that call. Since the director ruling of 2026-12-23
([`world.md`](world.md) §Layout) the land is grown per playthrough, which supersedes
this paragraph's "continuous sculpted terrain, authored in-engine" for everything but
the authored places seated on that land; how terrain art direction applies to grown
land is **TBD** at the world prototype. Only **characters** remain CC0 stand-in art. The Visual pillars above remain the target, and
every system is built assuming character art gets swapped.

**Why the hex module was dropped.** The tile kit read as a *diorama on a table*, which
was chosen to rehearse the map-as-cards conceit for free. It cost more than it bought: a
4 m tile module cannot author the breathing path rule 6 below already demanded — no
terraces reached by ramps, no ridge heights that rise and fall, no pinch points. The
conceit is better served where it belongs, at the map layer (the Spread as a dealt
layout, region silhouettes, distant framing) than underfoot. The ground the player walks
on should feel like a place, not a board.

**What the world is made of:**

- **Terrain: no tile kit.** Superseded (2026-12-23): "Unity Terrain, one per region
  scene, heightmap-sculpted" and "not a seamless streamed landmass" no longer hold; the
  land is grown per playthrough ([`world.md`](world.md) §Layout) and streamed as
  [`technical.md`](technical.md)'s globe sections say. The terrain technology and how
  overhangs and refusing cliffs are made on grown land are **TBD** at the world
  prototype.
- **Ground material: procedural Shader Graph** — triplanar noise with slope and height
  blending into color ramps, not tiling photo-splats. This reads painterly by default
  (Visual pillar 1), needs no texture assets, and makes the bound/unbound state swap a
  shader-parameter change rather than a second texture set across 22 regions.
- **Foliage, rocks, props: authored in-house** (Blender, or ProBuilder/Polybrush
  in-editor). Low-poly meshes with hand-painted or procedural surfacing are the *target*
  direction per `art-bible.md`, so this work is banked, not thrown away.
- **Characters: CC0 stand-ins remain** (Quaternius/Kenney/KayKit pieces already
  vendored; licenses in `THIRD-PARTY-NOTICES.md`). Rigged, animated humanoids are the
  one gap in-house authoring should not fill yet: the 21 Arcana are the art budget's
  first priority (`art-bible.md` §Production standards), and that budget is not spent on
  mooks or scenery.

**Swap discipline — the rules that keep the art replaceable:**

1. **No content may depend on stand-in geometry.** Layout, gating, and mood facts live
   in `world.md`; quests and code reference marker IDs and definitions, never a
   particular mesh or its dimensions.
2. **Asset references live only in definitions/installers** (per `technical.md`'s
   data-driven rule). Gameplay code never names an art asset inline.
3. **Scale contract: 1 unit = 1 metre, everywhere.** The player is human-scale at
   **≈ 1.7 m**, transforms applied, origin at the base — the same rule `art-bible.md`
   §Production standards already sets for target assets. Human-usable props are tagged
   `PropHumanScale` and sized to the player; terrain features are sized to the space
   they describe. (The former miniature/game-piece contract — player ≈ 0.7 m against a
   4 m hex — is retired with the hex module.)
4. **Animation contract**: gameplay addresses animations by logical state (Idle, Walk,
   Run, Dodge, Dig, Sit…) through the Animator; which clip asset fills a state is an
   installer concern, swappable per rig.
5. **Terrain grammar is direction, not art**: elevation signposts the path — cliffs
   refuse, slopes permit, landmarks pull the eye. This survives any art swap and should
   be treated as canon direction for region building. On grown land it is direction for
   the authored places and for the rules the land is grown by.
6. **No uniform corridors.** A guided path must still breathe: vary its width (pinch
   points and open bulges), its floor (terraces and dips reached by ramps, not one flat
   ribbon), and its walls (ridge heights that rise and fall, occasional breaches that
   show sky). Reward stepping off the path with small pockets — a hollow, a stone
   circle, an overlook. Regions should also be sized to their content: traversal time
   between beats, not raw footprint, is the design variable; on grown land, region size
   and travel time between places vary by world.

## The world-state is the art direction

This is the project's central scope strategy: **an unbinding is an art/audio state swap
far more often than it is a new asset.** Every region ships in two visual/audio states
from day one, keyed off its Arcanum's world-state flag (`world.md`'s world-state matrix):

- **The office holds its breath; the land breathes.** The rule is `world.md` §What the
  Stall holds. A bound region has live wind, cloud and weather from the first hour, like
  anywhere. What is held is the office's **tableau**: the act, its people and their
  cloth, the things of the act, any held water surface. Tableau assets are posed or
  looped and do not move with the weather; everything else answers the wind. Use the contrast on
  purpose: grass streams round a banner that keeps its fold, rain crosses a cornice hung
  mid-collapse, dust divides round an arrested gesture. Held cloth never flutters and
  never makes a flapping sound. A held water surface is glassy and takes no wind or rain,
  while unheld water round it laps and runs. **Suspended motes** (dust hanging nearly
  motionless in light) belong to a tableau, never to a whole region. Audio: the
  tableau's own sound is a short loop played without crossfade variation, so a careful
  ear can *hear* that it loops, and it plays over a wind and weather bed that varies and
  never repeats; the hold is audible against the moving air. Living drift (fireflies,
  blown pollen, falling leaves) moves everywhere outside a tableau from the first hour,
  as the wind does; leaves fall singly until the first autumn (`world.md` §What the
  Stall holds).
- **Where held cloth meets the wind.** The held thing does not answer: it keeps its pose
  while the grass and grit around it agree on the wind, and what the wind carries goes
  round it. **TBD** at the greybox: whether a held pose leans along the last wind before
  the Stall, so that it often leans against today's; whether a calm lies in its lee or
  the wind closes behind it with no pocket of still air; whether a held rope or banner
  hums in a strong wind or stays silent; whether rain wets it and snow settles on it
  (`world.md`).
- **A tableau still yields to touch.** The stasis is the *world's*, not the Fool's.
  Grass parts round the Fool and Pip as they pass, and a held thing a body brushes moves
  aside and settles back once they have passed: hanging cloth swings off a shoulder that
  brushes it, motes drift out of the way of a passing body. It is a **displacement
  response**, driven by a body's position, not by a clock. (Director ruling,
  2026-07-31, narrowed 2026-11-23: it is no longer the only motion in a bound region.)
- **Superseded 2026-11-23 (kept for the record).** Until then this section ruled that a
  bound region had no wind and no ambient weather particles, that its water was all
  glassy, that a body's displacement was "the one motion allowed while bound", so "a
  still frame of a bound region still contains no moving thing", and (director ruling,
  2026-07-31) that **"wind-combed" is a shape, not a movement**: combed grass, leaning
  banners and drifted snow in a bound region were a static pose the last wind left
  before the Stall, and MQ00's "wind-combed grass" described that shape. The director
  reversed these on 2026-11-23 (real wind): wind-combed grass outside a tableau moves in
  today's wind, and the quests' wind lines (MQ00, MQ01, MQ06, MQ08) mean moving air.
- **Light and shadow are world-state too.** Every region has a sun vector fixed by its
  held hour, its place under the one sun, with any pall laid over it (`world.md` §Time): long dusk shadows on the Dim, a tight puddle under the
  Fool at Noonlands noon, the Bastion's shadows "aligned to a clock that never
  advances." Characters and props cast shadows from that vector — a flattened, skewed
  copy of the sprite itself, never a second drawn sprite set — so one set of art lights
  correctly in every region and, after `WS_SUN_UNBOUND`, sweeps with the day: the first
  thing that moves after the first sunset is every shadow in the Spread. The vector is
  the sky query's (`world.md` §Time), so once `WS_DEATH_UNBOUND` turns the year a held
  hour's shadows also lengthen and shorten slowly with the season, before any day
  exists; the 3D form takes the same vector for its one sun light. Carried and
  placed lights (the lantern unfolding, the wish-lights, the Dim's one lantern, a
  forge) are real 2D point lights over the same sprites. Per-lighting sprite variants
  are not made; normal-mapped sprites are an optional later polish, never a dependency.
- **Unbinding gives the tableau to the weather.** The wind was always blowing; the first
  change is the held things answering it: the banner swings round into today's wind, the
  held grass bends, the held pool takes its first ripple. The tableau's loop dissolves
  into the varied bed, ambience beds gain layered one-shots (distant voices) so
  the loop point disappears, and the looped people's posing loosens from tableau-still
  to naturally idling (the rest of the region's people were living already, `world.md`
  §What the Stall holds, Loops). Weather does not switch on at an unbinding; it was
  there all along (thunderstorms still wait for the Tower, `world.md` §The world
  underneath).

Building a region "twice" (bound/unbound) is cheaper than it sounds because the base
geometry, textures, and rigs are shared — only pose, particle, lighting, and audio state
change. Budget region art as one asset pass plus one *state* pass, not two asset passes.

## Region color scripts

Palette and one signature visual per region, derived from `world.md`'s region
descriptions. These are direction, not a locked final grade — but no region's palette or
signature visual may be invented outside `world.md`'s canon description.

| Region | Palette | Signature visual |
|---|---|---|
| The Cliff | pale dawn gold, wind-scoured green | the one tree on the plateau that visibly dies |
| The Prestige | gaslit amber, red velvet | confetti and bunting frozen mid-fall |
| The Veil | moonlit silver-blue, ink black | mist that clings to the pillars (whether its body drifts is **TBD**, `world.md` §Time, palls) |
| The Bower | overripe emerald, honeyed gold | boughs bowed nearly to breaking under their own fruit |
| The Bastion | granite grey, cold gold | shadows aligned to a clock that never advances |
| The Chantry | candle-wax ivory, stained-glass jewel tones | bells caught mid-swing, silent |
| The Divide | canyon rust, dusk lavender | an unfinished bridge reaching but not meeting |
| The Longroad | sun-bleached banner-gold, road-dust brown | the procession marching and never arriving, its banners held (a loop, `world.md` §What the Stall holds) |
| The Maw | limestone bone-white, blood-rust | the woman and the lion, jaws held forever |
| The Dim | slate blue-grey, single lantern-gold | one distant light that is never overtaken |
| The Wheelhouse | split: gilt/emerald (lucky) vs. ash/bruise-purple (cursed) | a titanic stopped wheel splitting the skyline |
| The Assize | fog grey, ledger brown | patient queues of the accused, still knitting |
| The Gallowwood | inverted canopy green, hanging-vine violet | a figure hanging content from the World-Tree |
| The Stillmarsh | candle-flat silver, marsh green | lantern light on unrippled vigil water (marsh-wide or only at the vigil surfaces: **TBD**, `world.md` §Regions) |
| The Confluence | river teal, tarnished copper | a bridge frozen half-built across the delta |
| The Undervault | gilded ochre, shadow black | chains worn smooth and comfortable with wear |
| The Spire | storm grey, lightning white | rubble and staircases suspended mid-collapse |
| The Mere | midnight blue, single star-white | one impossible star, whole, doubled in black ice and in the one open pool |
| The Mirrormarsh | fog white, mirror-ice black, wrong-colored murk | a path — or a face — that has moved when you look away |
| The Noonlands | high-noon gold at the heart; storm slate and steaming mud-russet in the ring of rain | a sun nailed motionless directly overhead, the rain standing round the gold (the office's clear eye, `world.md` §Regions) |
| The Hollows | headstone grey, waiting-candle amber | terraces of graves, tended, and empty of mourners who ever leave |
| The Axis | white-silver, near-colorless | one dancer, alone, at the center of everything |

## The Fool's wake

The rule, and its draft numbers, are `world.md` §What the Stall holds (The Fool's wake);
this section owns how it looks.

- **One field.** The wake is one small field of moving air centred on the Fool, added to
  the world's wind and read by everything that already reads the wind: grass and
  foliage, cloth and hair, embers, dust and snow particles. Free things take wind and
  wake together; held dressing inside a tableau takes the wake and settles back to its
  pose. The office's own effects (a pall, the lying fog, the pour, a held mechanism,
  masonry hung mid-collapse) never move (`world.md` §The Fool's wake).
- **Shape.** A soft push ahead and a short curling trail behind a moving Fool; little or
  nothing standing still. No visible ring, aura or orbiting leaves, and it never
  clutters a fight.
- **3D form.** Foliage and cloth shaders and particle forces sample the field; no cloth
  or fluid simulation. Walls and shelter cut it off.
- **2D form.** The same field in world space on the ground plane bends the grass shader,
  pushes particles, and gives cloth sprites a skew or a stir frame or two. Side-view
  sequences use the same reach, measured against the Fool's body, not in screen pixels.
- **Pip** has no wake; he parts the grass by touch only (§The world-state is the art
  direction, the touch response).

## Map, the Almanack, and UI

The map screen renders the world as cards dealt face-down on a table (`world.md`);
unbinding an Arcanum turns that region's card face-up. This is the game's primary
progress-at-a-glance UI and should need no HUD counter duplicating it.

The player's journal is called **the Almanack** — a new canon term introduced by this
document; it has been added to `GLOSSARY.md`. The Almanack collects quest logs, the
Bestiary of Blanks and beasts encountered, the Pocket Spread's collected Trumps, any
lore pages found in the world, and the **Days Lived** page that stamps the Fool's
Callings (`callings.md`), styled as a hand-annotated manuscript rather than a database
screen. It also keeps the world's turning (`world.md` §Time as reward): the firsts the
Fool **witnessed** (sketched in their own hand) apart from the ones they only **heard
of** (written down as told), and, once the sky moves, what the Fool knows of it ahead
of time — the season, the weather to come, the next tides and eclipses. Page names,
layout and how far ahead a forecast reaches are **TBD**; like Days Lived it is a diary,
with no percentages, no streaks and no list of what was missed.

**UI/UX pillars:**

- **Diegetic card motifs everywhere.** Loading transitions are card cuts and flips; menu
  navigation moves like laying out a hand; the Pocket Spread's Past/Present/Future slots
  are rendered as an actual three-card spread, not an ability-bar reskin.
- **Minimal quest UI by default**, BotW-style discovery: no floating waypoint arrows, no
  constant objective marker unless the player opts in via an accessibility/assist toggle.
  The Almanack and environmental storytelling carry direction-finding; a quest marker is
  a setting, not a default.
- **HUD restraint:** health (White Rose petals) and Fortune are always visible; everything
  else (minimap, prompts) fades to unobtrusive when not in use.
- No HUD compass (standing director ruling).
- **Conversational framing (draft direction, 2026-07-23 — validate in the MQ00 build):**
  interactions and dialogue are framed in-world by a slight camera adjustment — an easing
  zoom into the shared space between the participants (the Fool and Pip especially; the
  Fool and an NPC generally) — rather than a cut to a separate dialogue screen. Text (and
  Querent VO) plays over that adjusted frame. No hard lock: the player keeps control and
  the frame releases as they move off. Tentative by intent; the MQ00 interaction layer is
  the proving ground.

**Accessibility notes:**

- Scalable text size across all UI, including the Almanack's manuscript styling (which
  must degrade gracefully at large sizes rather than break its frame art).
- Colorblind-safe suit iconography: the four suits already read as distinct **shapes**
  (cup, sword, wand/rod, coin/disc) per the traditional Minor Arcana suit signs, so no
  suit-identifying UI element may rely on color alone — shape and card-rank pip count are
  always the primary read, color is secondary.
- Subtitles and cardspeak murmur captions (see VO plan) ship as a baseline, not a
  post-launch add.
- Full input remapping is a launch requirement, owned by [`combat.md`](combat.md)
  §Accessibility. A photo-mode/text-scaling pass appropriate for a mobile port is
  aspirational, gated behind the mobile port itself per `GDD.md`'s target platforms:
  **TBD** whether any further accessibility feature must be locked at launch scope to hit M5.

**Stream-safe** is a player setting: with it on, a scene it covers is skipped or played
as an authored replacement, never blacked out or muffled. What it covers is
[`narrative.md`](narrative.md) §Dialogue style guide's; how scenes are tagged is
[`technical.md`](technical.md) §Stream-safe scenes. Its default and its place in the
menus are **TBD**.

## Card art

The 22 Major Arcana cards (the Fool included) get full-frame illustrated art — the game's
single most important 2D asset set, used simultaneously as UI iconography (Pocket Spread
slotting, the map's face-up cards, the Almanack) and as an in-fiction collectible players
will screenshot. Each card:

- Follows the RWS woodcut-linework pillar in composition and figure, gold-leaf framed to
  match the illuminated-manuscript UI pillar.
- Renders in a visually distinct **reversed** treatment (per `progression.md`'s
  upright/reversed Pocket Spread slotting) — not simply an upside-down flip, but a
  visibly corrupted variant of the same composition, echoing the bound-state art
  direction above.
- Bound-state card art (pre-unbinding) should read as slightly wrong or incomplete
  compared to its unbound version, giving the map screen's face-down-to-face-up flip
  somewhere to visually arrive.

Exact illustrator workflow (fully hand-painted vs. painted-over-3D-render hybrid for
production speed): **TBD**, a production decision rather than a design one.

## Music

- **One Fool's journey theme** — the game's single throughline melody, arranged
  differently by region and act but always recognizable; this is the "you are still the
  Fool" cue no matter how much the world has changed.
- **Twenty-one Arcana leitmotifs.** Each Arcanum has one motif. While bound, it plays
  corrupted and stuck — literally looping a short phrase, unresolved, matching the
  bound-region audio-loop rule above. On unbinding, the stinger (below) resolves the
  loop into a full, unlooped arrangement of the same motif, which then becomes that
  region's unbound ambient theme.
- **Region ambient beds in two states**, per the bound/unbound rule above: while bound,
  the tableau's audible loop over a wind-and-weather bed that varies (§The world-state is
  the art direction), not a static bed for the whole region; a layered, evolving bed once
  unbound.
- **The Axis** is the tonal outlier: near-silence, with one distant, half-heard dance
  rhythm — the lone dancer's music, never resolving, audible from everywhere in the
  region and nowhere quite loud enough to place.

## SFX

- **Blanks carry a card accent, not a paper body** — they are humanoid card-*bearers*
  (combat.md), so their foley is physical (cloth, armor weight, footfalls) with a
  signature card layer on top: a riffle-flick on attacks, and the defeat moment is one
  clean card-turn as the borne card flutters free. The card is heard exactly where the
  metaphor lives.
- **Fool's Chance** (the perfect-dodge, per `combat.md`) is a held-breath riffle-shuffle
  sound, timed to the slow-motion window it opens.
- **The unbinding stinger** is the game's single largest sound event per boss: one
  enormous card turning over, scaled and layered per Arcanum so each of the 21 feels like
  a distinct seismic event rather than a shared stock sting.

## VO plan (scoped)

- A voiced line that addresses the Fool by gender (`narrative.md` §Dialogue style guide,
  Addressing the Fool) is **TBD**: a take per word, or the line avoids the gendered word.

- **The Querent** is fully voiced throughout — the one character whose voice work covers
  every line, since they narrate constantly and their vocal warmth carries the game's
  tone (`characters.md` §The Querent).
- **The Arcana** get key-line VO only: a small handful of recorded lines each (arrival
  bark, mid-fight taunt or plea, defeat/unbinding line), with the remainder of their
  dialogue text-only. Exact per-Arcanum line count: **TBD**, set once voice budget is
  known.
- **Everyone else** (Minors, Court NPCs, named recurring characters) gets text plus short
  vocal murmurs — "cardspeak": brief, non-verbal or heavily processed vocal stamps (a
  word or two, a grunt, a laugh) rather than full lines, in the Animal-Crossing-adjacent
  tradition of implying a voice without recording one.
- **Pip** uses real dog recordings, not a designed "creature voice" — barks, whines, and
  pants sourced from an actual dog, mixed for game audio rather than synthesized.
- **The Fool** has no dialogue VO by design (`characters.md` §The Fool). Whether the Fool
  has non-verbal combat vocalizations (exertion grunts, hit reactions) is **TBD** — likely
  yes for combat feel, but not yet locked.
