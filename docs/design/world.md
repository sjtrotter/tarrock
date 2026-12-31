# World — SSOT

Owns: map layout, placement and climate bands, the living land (the ecology through the
Stall, where species come from, the harvests), how people live (technology, knowledge of
the period, land and tenure, bathhouses, pestilence), region descriptions, gating, routes,
rivers and travel times, the **world-state matrix** (every permanent change and what
fires it), global state thresholds, and what the Stall holds (the two holds, persons and
loops). Boss and Trump detail lives in [`arcana.md`](arcana.md); story meaning lives in
[`narrative.md`](narrative.md); the traversal verbs, water craft, passage and riding
live in [`combat.md`](combat.md) §Traversal.

## The Spread

The world is a small **globe** under one sun (director ruling, 2026-11-20). The **Axis**
stands at the north pole, where the journey ends. The **Cliff** floats at the south pole
above a sea of cloud — outside the spread, where the undealt card waits. Between the
poles the regions lie across the whole globe, each placed where the light suits it
(§Time owns the sky; §Layout owns placement). The map screen still renders the world as
cards laid on a table; unbinding an Arcana turns that region's card face-up.

Play happens on a small **walked globe**, and the view is drawn with the gentle curve of
a far bigger one, through a **lens** (director ruling, 2026-11-27): metres are walked,
angles are shared, and only the picture is bent ([`technical.md`](technical.md) §The
world in layers). The walked radius is **TBD**: the prototype works at 12 km, and the
world may grow (§Living land). **Landmarks** show only within view distance, their
detail falling off with distance; no landmark stands in the sky to be seen from everywhere.
View distance is **TBD** at the globe prototype. The form is 3D (`GDD.md` §Theme /
Setting / Genre); the globe's traversal and engine are unproven until the globe
prototype.

### Layout (adjacency)

**Status: being re-placed on the globe.** Fixed points (director ruling, 2026-11-20): the
Axis at the north pole, with the Hollows around it; the Cliff at the south pole; the
Noonlands directly under the stalled sun; the Mirrormarsh at the exact opposite point,
under the stalled moon; the Mere near the Mirrormarsh (north or south of it: TBD). Every
other region goes wherever its light should be (§Time).

**Corridors and distance** (director ruling, 2026-11-27; amended 2026-12-23). The
corridors between regions (roads, rivers, coasts) need not be hand-built: they may be
laid by rule over the land as it comes out (roads along the easiest routes, rivers where
the water runs).
Regions are not moved closer together to shorten travel: where each stands under the sun
is what its climate is made of. A region's place may still change to fit its climate
(§The world underneath, Runtime).

**The land is grown; the places are kept** (director ruling, 2026-12-23: "random with
fixed places"). Each playthrough has its own land: the continents, ranges, rivers,
coasts, soils and woods are grown from that playthrough's seed, by physics in order
(plates raise the ranges, water carves them, the climate runs over the result, climate
and rock give the soil, the soil gives the woods), so two players do not walk the same
country. The places the story needs are always there:

- The four fixed points above stay fixed by the sky, and each always has land of the
  kind it needs.
- Every other region takes the best site its band offers (§Climate bands) in that world.
- A world that cannot seat every required place is never shown; the next world from the
  same seed is taken, so one seed always gives one world.

Where a place stands, how the roads run and how far apart things lie therefore differ
between playthroughs; which places exist, what each is, and how each lies under the
sun do not. **TBD**, all at the world prototype (the first sketch is
`tools/worldgen-sketch/`, not canon): each region's list of needs; how an authored
place seats itself on ground it has not seen; how quests name places by role; whether
every required place must be joined by land (§Travel on the globe, the on-foot rule:
the sketch's worlds need about three sea crossings each); and the wording elsewhere in
this doc that still speaks of sculpted coasts and of moving the land to fit a climate,
which now means changing the rules the land is grown by.

**Strained by the grown land (2026-12-24), TBD.** Canon written for one drawn map,
which the ruling above has not yet been carried into. Each stays as written until
ruled; none may be built on as if settled:

- **Which regions touch.** The adjacency below gives one fixed chain of neighbours. On
  grown land, neighbours fall out of where each region is seated. Open: whether any
  neighbour pairs are kept in every world (as needs the seating must meet), and which.
  [`npc-system.md`](npc-system.md)'s rumour spread and
  [`technical.md`](technical.md)'s region data and preloading read this list.
- **The Longroad's shape.** A ring round the Axis with a spoke from every region, the
  Wheelhouse and the Veil standing on it (below; MQ07 stages the ring). Open: whether
  the ring and its spokes are laid by rule over each world's land, and what happens to a
  spoke that would cross sea.
- **The Undervault's three descents,** from the Mirrormarsh, the Gallowwood and the Dim
  (below; MQ15). Open: whether those three are kept, which asks the seating to put all
  three within reach of one underground.
- **The leap's landing.** The Cliff's only exit ends over the Prestige crossroads (below;
  MQ00, MQ01). Open: whether the Prestige must therefore be seated near the Cliff in
  every world, or the leap carries the Fool as far as that world needs.
- **Where water ends.** The southern sea and the Confluence's delta (§Hydrology rule),
  the Mere's outlet and the Mirrormarsh's (SQ-MERE-01, SQ-MIRRORMARSH-01, which ask for a
  place "on the map"). Open: which of these are needs a world must meet and which are
  read from each world as it comes.
- **Things placed on roads and shores:** temples "on a road between two cards"
  (§Travel on the globe), tide sites (§Time: the clock and the sky), wayside shrines
  ([`progression.md`](progression.md)). Open: placed by rule per world, or by hand on
  each authored place.
- **The old roads between deals** (§What the Stall holds, "The old roads";
  [`narrative.md`](narrative.md) §Between deals). Open: whether the land is grown once
  for a playthrough and kept across its deals, or grown again at each Shuffle; if grown
  again, what a road walked on the last land means on the next, and what the pristine
  world's authored road is laid on.
- **The on-foot rule** (§Travel on the globe; [`combat.md`](combat.md);
  [`GDD.md`](../GDD.md)), already open above.

**Placement bands** (director ruling, 2026-11-23; what each band is: §Climate bands).
Ruled so far; exact coordinates wait on the globe prototype for every region:

| Region | Band | Latitude | Still open (**TBD**) |
|---|---|---|---|
| The Noonlands | Sunward: directly under the sun (fixed) | Equator | — |
| The Bower | The living band, moved out of the sunward storm country; never scorched | — | Latitude (three seats lean south) |
| The Gallowwood | Moved sunward, a living wood near the cold | Low | Whether inside the living band or at its outer margin, by the frost country |
| The Stillmarsh | Moved sunward, cold country near | **South** (MQ13: Death's release brings it autumn) | Whether in the living band or at its cold edge |
| The Confluence | Where a sunward river and a river from the ice meet | South | Its band (the living band's outer margin or the frost country's coast, wherever the ice's river reaches the sunward one) |
| The Veil | The night side's near margin, past the twilight ring, where the moon first shows | North | Exact latitude, and with it whether it stands on the Longroad's ring (adjacency, below); it stood "at the ice edge" until the ice edge moved sunward of the ring (2026-12-23), and how it reads standing within the ice |
| The Mere | The night side, near the Mirrormarsh | — | North or south of the Mirrormarsh (three seats lean north) |
| The Mirrormarsh | The night side's far point, under the moon (fixed) | Equator | — |
| The Undervault | Under the night side | — | Whether its warmth is the same warm ground that feeds the springs (§Hydrology rule) |

Every other region's band and latitude is **TBD** at the globe prototype; the draft
placement on the globe test page (`docs/reviews/2026-11-20-canon-council/concepts/index.html`)
and the council's round-6 drafts are not canon. The wheel diagram and adjacency below
stay the **pre-globe layout**: they still say which regions border which, but not where
anything sits under the sun, and the hydrology rule's compass directions wait on the
same prototype. Whether to retire the wheel picture is **TBD**.

```
                    N
        [Spire]  [Bastion]  [Assize]
   [Dim]                         [Noonlands]
[Gallowwood]    ┌─────────┐        [Prestige]
[Mirrormarsh]   │ LONGROAD │           [Bower]
   [Undervault] │ ⊙ AXIS  │       [Divide]
        [Mere]  └─────────┘   [Chantry]
     [Stillmarsh]  [Confluence]  [Maw]
                    S              [CLIFF]⇘
   (Wheelhouse and Veil sit ON the Longroad ring,
    NE and SW respectively; Hollows lies between
    the Longroad and the Axis.)
```

The flat wheel's compass of meanings (east morning, west evening, north stone, south
water) is retired: on a globe, a region's hour is where it stands relative to the sun
(§Time). Placement guide, a draft and not a rule: **daylight cards** (the outward,
worldly ones) near the sun, **night cards** around the moon, and **threshold cards** on
the twilight ring. Where the bands above place a region, they win (2026-11-23): the
Priestess's Veil stands at the night side's near margin rather than round the moon, and Death's
Stillmarsh and the Hanged Man's Gallowwood moved sunward off the twilight ring. The Fool
starts at the south pole, where the held sky keeps the sun on the horizon (a dawn that
holds while the world is held at its equinox, §Time), and every way off the Cliff is
north.

- **The Longroad** (Chariot) is a grand circular causeway around the Axis — the eternal
  procession marches it. Every region's main road eventually meets it, which makes it
  the game's traffic spine and the natural mid-game unlock (its Waystation network
  activates as fast travel after MQ07).
- **The Axis** stands at the north pole under a glow of silver light: a glow over the
  Axis, not a beam (director ruling, 2026-11-27). It shows like any landmark, only
  within view distance (§The Spread); how far it shows is **TBD** at the globe
  prototype. Under the glow is a still, silver eye of the world with a lone dancing
  figure at its center, too far to see clearly. Weather never touches it.
- **The Undervault** is underground, under the night side, entered by its three
  descents (below); the only region with no sky.

**Adjacency, read from the diagram (the SSOT for which regions touch; the picture above
stays the picture).** Regions touch by *road* unless marked. Clockwise around the rim from
the north: Bastion – Assize – Noonlands – Prestige – Bower – Divide – Chantry – Maw –
Confluence – Stillmarsh – Mere – Mirrormarsh | Gallowwood – Dim – Spire – (Bastion).
The rim is a chain, not a ring: the **Mirrormarsh and the Gallowwood do not touch**
(director ruling, 2026-11-26; on the globe they stand about 95° apart, across the night
side's ice). Every rim region's main road also meets the **Longroad** (a spoke each). The
**Wheelhouse** and the **Veil** sit *on* the causeway and are reached along it (whether
they also touch their nearest rim neighbours: **TBD**). The **Undervault** is off the
surface rim: three descents, from the Mirrormarsh, the Gallowwood, and the Dim. Inner:
Longroad – Hollows – Axis: the road to the Axis runs through the Hollows' terraces, and
no world-state gates the Hollows or any road into it (the finale is always open; the
Death gate sits on the Herald's encounter, §Hard and soft gates). The **Cliff** touches
nothing, and no route reaches it, by road, water or air: its only exit is the one-way
leap to the Prestige crossroads (MQ00), and it is outside the Waystation network — no
fast travel returns there. The Mirrormarsh's true-
light gate is applied on entry to the region from any neighbour (the interior loop-back
is the presentation of that refusal); the Confluence delta caves are a sub-area gate
inside the Confluence, not a region edge.

**Strained by the placement bands (2026-11-23), TBD at the globe prototype:** the
Stillmarsh–Mere border, now that the Stillmarsh moved sunward and the Mere lies on the
night side; the
Gallowwood's descent into the Undervault, which lies under the night side; and whether
the Veil stands on the Longroad's ring. They stand until the prototype proves or breaks
them, and no new border is added meanwhile.

**Strained by the frost country (2026-12-23), TBD:** every region that needs growing
ground takes its seat inside the living band as it now lies (§Climate bands), which the
rules that seat regions must read from the climate model (§Layout, "The land is grown;
the places are kept"); on the hand-drawn reference map the Bower, the Gallowwood, the
Stillmarsh and the Confluence stand too far out and come out frozen. The Veil must stand
past the twilight ring to see the moon, so it now stands within the ice, not at its
edge.

**Which regions need growing ground, read from canon** (top-level reading, 2026-12-23,
for the director to confirm; it adds no fact, it sorts what the region sketches, the
palls and the scripts already say):

| Needs | Regions | Canon that says so |
|---|---|---|
| Growing ground or open water while the Sun is bound: a seat in the storm country or the living band | The Noonlands; the Bower; the Gallowwood; the Stillmarsh; the Confluence; the Divide; the Maw; the Prestige | The storm and the held harvest; wheat and orchards, "her garden grows in growing country"; "a living wood near the cold ... not an ice field"; candle-flat wetlands and ferry lanterns; a flooded delta where two rivers run; ferrymen on the canyon's water (MQ06); real beasts, herds and a lion (§Living land, MQ08); "warm, gaslit" |
| Frost or ice already written, or nothing that the cold breaks: the frost country, the ring or the night side | The Veil; the Mere; the Mirrormarsh; the Undervault (warm within); the Dim; the Spire; the Axis; the Hollows | Ice fog; a frozen lake; mirror-ice; "a warm room under the cold"; "frost that has never once melted" (MQ09); a ruin under storm overcast; white stone at the pole; graveyards whose snow variants are already scripted (MQ20) |
| Canon is silent: towns of stone that could stand in either | The Bastion; the Chantry; the Assize; the Wheelhouse; the Longroad's ring | Seated in the living band until ruled otherwise, because harvests "have come in all along everywhere" (§Living land) and three of them are early regions |

Two things this reading could not settle, both now ruled. **The Hollows** start under
frost (director ruling, 2026-12-23: they "can start under frost if it works with the
canon", and it does; §Regions, the Hollows). **The Cliff** is ruled (director, 2026-12-23): it stands a little outside
the climate, as a frosted meadow (§Regions, the Cliff).

**No thaw gate.** A region in the frost or under the ice is reached before the Sun's
release as well as after it: the climate never takes a route away (§The world
underneath), and the main quests stand in any order. What the thaw changes is how such
a region looks and how the way to it reads (over sea ice before, by open water after,
which belongs with boats, §Travel on the globe), and its scenes carry the variants.

### Climate bands (the held sky and after the Sun)

While the Sun is bound the world keeps one face to the sun (§Time), and three hundred
years of one noon and one night have laid the land out in bands by distance from the sun
(director ruling, 2026-11-23). This section owns the bands and how they look; it states
no temperature. The climate simulation never decides canon by itself (§The world
underneath): it is checked against this section, and where it has changed the section a
director ruling did it. One has (2026-12-23, on the joined climate model): the star is
set where the turning world is as warm as the Earth, and the held world is taken as that
star makes it, so the living band ends short of the twilight ring and the outer day side
lies in frost ([`technical.md`](technical.md) §Architecture, the weather hand-over, holds
the figures).

- **Sunward:** the country nearest the sun, under a noon that never ends. Beneath the
  held sun the air rises hardest and draws the wet air in from all round, so sunward is
  the wettest country in the world: rain-lashed and steaming under a storm that has
  stood over it since the Stall, its fields drowned and scoured (director ruling,
  2026-11-26, following the globe prototype; it reverses "baked, bleached and dry" of
  2026-11-23). By the sky alone it is warm and no more: the storm's cloud never breaks,
  and the ground under it never sees the sun it stands beneath (director ruling,
  2026-12-23, from the climate model; it amends "the hottest country in the world" of
  2026-11-26). The scalding heat of the Noonlands' storm ring is their office's hold,
  not the sky's, and reaches no further than that hold (§Regions, the Noonlands: the
  heat is the office's to govern). The very centre of the Noonlands is the one exception
  to the climate, by its held office, and once the office is broken the climate resumes
  there (director ruling, 2026-12-23). The rain eases with distance from the sun. The
  Noonlands' golden heart is the one held gold in it, kept clear and dry in the storm's
  middle by its office (§Regions).
- **The living band:** the day side's country beyond the storm, out to about two-thirds
  of the way to the twilight ring, where things grow and people farm: wetter nearest the
  sunward storm, drier and cooler outward. Its inner part, clear of the storm's cloud
  with the sun still high, is the warmest open country in the world. The Bower stands
  here.
- **The frost country:** the outer day side, from the living band's end to the twilight
  ring: a low sun, long shadows, frozen ground and lying snow, where little grows
  (2026-12-23). Its coasts are pack ice and its inland is snow. Who lives there, and
  how, is **TBD**.
- **The ice edge:** where the open sea gives out to ice and the land's snow stops
  melting: inside the day side, a little beyond where the farms end, about
  three-quarters of the way from the sun to the twilight ring (2026-12-23; it stood
  "just past the twilight ring on the night side" before).
- **The night side:** the twilight ring and everything past it,
  under ice, deepest at the far point beneath the moon. Standing water
  lies frozen, but springs from warm ground keep a little open (§Hydrology rule): the
  Mere's pool, the Mirrormarsh's steaming springs.

**After the Sun.** An unbinding lets its office's act go at once; the land answers the
changed sky over days, not at the release. Once the world turns, the extremes ease: the
Noonlands' held heat goes with the office, and the sunward country cools for some weeks
as its storm, after building for a few days, breaks up and moves on, its rain settling
into a belt that runs round the world's middle. With the cloud gone and the sun crossing
its sky each day it then warms again, over seasons and years, into an ordinary hot
country of the world's middle (2026-12-23, from the climate model). The frost country
thaws, and the night side after it, slowly: the sea ice begins to go out within weeks
and takes years, the Mere's ice
going out and the Mirrormarsh's mirror-ice opening into marsh. The thaw is the Sun's
turning, not the Moon's release: the Moon clears the lie, never the ice. The poles and the
high latitudes round them, which the held sky kept in low light and hard frost, grow
colder still and take real snow, and once Death turns the year their winters bring it
deep (the Hollows' terraces under it, the Axis's wreath untouched). These are climate events (§The world underneath), so they fire
in any order; when each lands is the model's, and **TBD** at the globe prototype.

Names for the hot and cold extremes as places (*the Glare* and *the Rime*, or *the
scorch* and *rime*) are **TBD**; *the Glare* fits a storm country less well than it fit
a dry one. Until one is ruled, write plain words.

Card defence: the Sun reversed is excess, burnout and delay, a joy too bright to end. A
noon that cannot end pours the world's whole warmth on one country and leaves the rest
in frost, and there the warmth has one way out, upward, as a storm that cannot pass:
under a turning sun a hot country's rain comes in the afternoon and clears by evening,
and held, it never clears, so the country under the sun never sees it. The Sun's
reversed burden is still *scorch* ([`arcana.md`](arcana.md) §XIX): the Noonlands' ring
scalds by the office's hold, where the sky alone would leave it only warm and drowned. Upright, the Sun is warmth and vitality, and once it turns, its
warmth comes and goes and its rain becomes the rain things grow in.

### Living land (beasts, plants and harvests through the Stall)

The land has lived through the Stall (director rulings, 2026-12-05 to 2026-12-07). The
life hold binds persons only, and a tableau holds only what is in its act (§What the
Stall holds). Everywhere else, beasts, birds, fish, insects and plants have lived, bred,
grown and died as their kinds do for three hundred years: there have been lambs and
slaughter, hunting by people, and harvests, which have come in all along everywhere
but two places. Only two harvests are held, each in its office's tableau: the Bower's, the
Spread's granary, until MQ03; and the Noonlands' festival harvest, the Sun's, until MQ19
(§Regions; the `WS_EMPRESS_UNBOUND` and `WS_SUN_UNBOUND` rows).

- **No seasons.** While Death is bound the year does not turn (§Time), so there is no
  winter. Crops and orchards that need the cold fail, or bear only with people's help.
  Which crops, and what the help is, are **TBD** with each region's sketch.
- **The night side grows nothing.** In its dark no green thing grows (§Climate bands;
  the Mirrormarsh's dead reeds, §Regions), and its people are fed from the day side.
- **Few large predators.** Only a handful of large predators live in the Spread, and
  each one is known. Which kinds, and where, are **TBD**.
- **A closed world.** Every species has its source inside the Spread: a wild or bred home
  range somewhere on the globe. There are no introduced species. Anything stocked, kept
  or traded (pond carp, warren rabbits, park deer, peacocks) comes from such a range,
  and moving it is trade. Which species live where is **TBD**.
- **Hunting.** People have hunted all through the Stall. Whether and how the Fool hunts
  (a free verb, or a Calling) is **TBD**.
- **Beasts and the Fool.** How beasts meet the Fool, before Strength and after, is
  [`combat.md`](combat.md) §Other enemy families; cruelty to an animal is a deed
  ([`combat.md`](combat.md) §Ordinary people).
- **Herds** are kept as records, and single beasts are drawn from them only near the Fool
  ([`technical.md`](technical.md) §The world in layers).

**The world may grow** (director ruling, 2026-12-06) if the land, its farms and its wild
animals need more room than the globe gives. Sizing is first the share of the
globe that is land, then the radius. Both are **TBD**, and so is the share of people who
farm.

## How people live

The Spread is storybook late-medieval (director rulings, 2026-12-02 to 2026-12-07). This
section owns what people live with and by. How they spend their days is
[`npc-system.md`](npc-system.md) §Daily life: real lives; how it looks belongs to the art
docs; what the Fool may take up among it, and where "almost anything" stops, is
[`callings.md`](callings.md) §Almost anything.

- **Comfort that works.** Homes have the period's comforts, and they really work:
  hearths and ovens, wells and pumps, water to wash in, privies, candles and lamps,
  mills. There is no electricity. **Progress resumes as completion:** once an office is
  unbound, people can finish what the Stall left half-done; nothing arrives that the
  period did not have.
- **Light after dark** (director ruling, 2026-12-22). Moonlight is only what the moon
  gives (§Time, The moon), and a night under the far moon is truly dark. People bring
  their own light: torches at doors and along the road, braziers and fires in yards,
  lanterns on posts, candle and hearth light in windows. A settlement at night is a
  cluster of warm lights seen from far off. Fires are lit as the day ends where they
  stand and put out as it begins, so on the night side they have burned since the
  Stall, and on the day side only the hearths burn. The Fool's own light away from
  them is the Bindle's lantern ([`combat.md`](combat.md) §Unfoldings).
- **Knowledge of the period.** Medicine, mathematics, astronomy and clocks as the period
  knew them belong to the Spread, and so do its scholars, schooled at the Chantry's
  college (§Regions). People keep the clock by bells
  and clocks (§Time).
- **Makers.** Painting and sculpture belong to the Spread as the period had them:
  trades, learned by apprenticeship in a master's workshop and never at the college
  (§Regions, the Chantry). They are Wands crafts, since craft and making are Wands values
  ([`characters.md`](characters.md) §The Minors), so painters, carvers and masons are met
  across the world, as the Minor carvers are, and they work for whoever can pay: the
  Courts, the towns and the Chantry. Their great works are ones the regions already
  hold, the Bastion's colossus and the Chantry's cathedral among them. (2026-12-22:
  placed by the college's rule, where canon fits them best.) Which workshops stand
  where, who the painters are, and what the Stall caught half-made are **TBD**.
- **Gunpowder** exists for fireworks and for blasting in mines, and for nothing else.
  There are no guns.
- **Land and tenure.** The Courts are the lords ([`characters.md`](characters.md) §The
  Courts says who has land, who governs the towns and who serves). Most country people are
  tenants on ordinary late-medieval terms, paying their lord rent in coin, kind or
  service. On a few estates the tenants are serfs, tied to the estate and owing it their
  labour; which estates is **TBD**. An unbinding makes change possible; by itself it
  frees nobody from a lord or an estate.
- **Bathhouses** are common: roughly every other town has one, for a bath, for gossip
  and, by reputation, for more. Some sell sex. The game shows
  nothing of it. They thin or thicken by region (scarce, for example, where the
  Chantry's hand is heavy); which towns have one is **TBD**. The Fool can bathe at one
  and can work at one as a bath-attendant; where the Fool's part there stops is
  [`callings.md`](callings.md) §Almost anything.
- **Pestilence** is real in the Spread, and the Fool can help cure it. A scholar has
  watched it for three hundred years and cannot finish the treatise; from that work the
  Fool can learn a remedy, and a remedy spreads from person to person by word of mouth
  through the people simulation ([`npc-system.md`](npc-system.md) §Daily life: real
  lives), faster once the press prints (the `WS_PRIESTESS_UNBOUND` row). Any remedy the
  game treats as working must really work in the period. There is no Black Death
  outbreak, the game never sides with scapegoating, and no person who cannot die is
  shown with gangrene. Which illnesses, which remedies, and the scholar's name and place
  are **TBD**.

## Hydrology rule (waterways must be physically possible)

Every waterway in the Spread obeys real gravity-fed logic, because players who look
closely deserve a world that survives the looking: rivers **begin** at credible sources
(the Maw's and Dim's high ground, the Spire's storm-fed heights, and the ice: one of the
Confluence's two rivers comes from it, the other from the sunward side, where the standing
storm's rain runs off), **flow downhill**
along the whole visible course, and **end** somewhere real (the southern sea via the
Confluence delta; lakes like the Mere with an inlet and either an outlet or a basin that
plausibly holds). No river may run level around a ring, fork uphill, or appear from
nowhere behind a hill. **Springs come from warm ground** (director ruling, 2026-11-23):
fissures under the night side carry the deep heat up, and where they reach the surface
they keep a little water open in the ice and send steam off it — the Mere's spring-fed
pool, the Mirrormarsh's springs. They open small waters, never a thawed country.
Rivers run from day one, and the Stall stops none of them. Water is held only where an
office's act holds it (§What the Stall holds): Temperance's eternal pour, which the
rivers run into and never pass, so none reaches the sea and the delta stays flooded
until MQ14 finishes the pour. A held shape must still be a shape water could have had.
(2026-11-23: reverses the earlier wording that the Stall could pause water generally,
e.g. the Mere's held-breath stillness.)
Flow is real physics on grown land: compute the flow from the land when the world is
made, for both states, before and after MQ14 ([`technical.md`](technical.md) §The sky
and the world underneath). The currents carry swimmers, floats and boats
([`combat.md`](combat.md) §Water); live water simulation runs only near the Fool.
Greybox passes check this rule the way they check walkability; MQ14's delta drain must
read as *correct plumbing finally finishing*.

**How much water a river carries follows the weather** (director ruling, 2026-12-22;
§The world underneath). Where a river runs is computed from the land when the world is grown; how full it runs is
the rain and the melt upstream, so rivers rise after rain, flood with a thaw and run
low in a dry spell. Under the held sun the night side's snow never melts: it packs to
ice, and the ice creeps slowly back towards the ice edge and the sea, where its
meltwater feeds the rivers of the twilight country. A high or low river changes how a
crossing looks and feels and never closes a route a quest needs (§The world
underneath). Water an office holds is outside all this until its unbinding (the
Confluence's pour, [`arcana.md`](arcana.md) §XIV). Which rivers are the great ones,
how high each may run, and whether the sea itself stands higher once the ice goes out
are **TBD** at the weather prototype.

**The sea moves too** (director ruling, 2026-11-26). The sea has currents, by physics,
and they shape the climate as the air does: they carry heat, and cold water rising along
a coast brings fog and a cool shore. While the Sun is held the world does not spin, so
the sea has no great circling currents. The wind drives the surface water in towards
the standing storm, where it sinks: with no spin there is nothing to turn the water
aside, and no cold water rises beneath the sun (2026-12-23, from the climate model; the
earlier currents prototype had it welling up there). The open sea is one warm pool round
the sunward country, and beyond the ice edge it lies under ice. The sea carries some heat towards the night, far less than
the air does, and the night side stays under ice (currents prototype,
`docs/reviews/2026-11-20-canon-council/concepts/currents-report.md`; the overturning's
strength is **TBD**). Once the Sun
turns, the spin sets the seas circling: a warm current up one side of each sea, a cold
one down the other, and cold water rising along the equator. They build up as the sea
settles after the release (§The world underneath), never at once. The currents come
from the sea's shape: they are read from the grown coasts, never painted against
them, and no coastline is moved by hand to steer one. The model never decides canon:
where a current would break a region's climate, the place takes another site in that
world, or that world is not shown (§Layout); changing what worlds come out like means
changing the rules the land is grown by (§Climate bands). At sea the
currents carry swimmers, floats and boats as the rivers do ([`combat.md`](combat.md)
§Water); which currents matter to play is **TBD** with sailing.

## Intended difficulty bands (soft, never enforced)

- **Band 1 (entry):** Prestige, Bower, Divide, Chantry, Maw
- **Band 2 (developing):** Noonlands, Bastion, Assize, Longroad, Wheelhouse, Confluence,
  Gallowwood, Dim
- **Band 3 (committed):** Veil, Stillmarsh, Undervault, Spire, Mere, Mirrormarsh
- **Finale:** Hollows, Axis (scaling)

Enemy stats do not scale to the player; bands are tuned fixed. A Band 3 region at hour
two should feel like Hyrule Castle at hour two: survivable by the brilliant.

## Hard and soft gates

Hard gates are few and diegetic:

| Gate | Requirement | Rationale |
|---|---|---|
| The Mirrormarsh (interior) | Any true light the Fool carries: the Hermit's Lantern, the Star's Wish, or the Sun's Daybreak. The gate reads the Trump in hand (slotted or not, no Fortune spent), never the sky: daylight over the marsh does not count, and neither does the Bindle's lantern ([`combat.md`](combat.md) §Unfoldings). (2026-11-23: the third light was "the Sun unbound"; it is now Daybreak, carried.) | The fog lies; without true light the region loops the player back out (the loop *is* the locked-door message). The refusal applies to entry by any route — road, water, climbing, or air. |
| The Herald's encounter (MQ20) | Death unbound (MQ13) | Judgement cannot call souls that cannot leave. The Hollows themselves are open land from every side, from the start; only the quest waits. |
| The Axis inner sanctum | None — always open | BotW rule: the finale is a right, not a reward. It scales instead (see `arcana.md` §XXI). |
| The Confluence delta caves | Temperance unbound | Physically underwater: the rivers run into Temperance's held pour and none reaches the sea, so the delta stays flooded until MQ14 finishes the pour and it drains. |

Everything else is soft-gated by difficulty band, geography (steep, exposed, punishing
routes; `combat.md` §Traversal: in the 3D form, the game's form, the material rule
decides what can be climbed, and sheer living rock refuses (the rule is under review);
in the 2D form, kept as history, they read on the ground plane and there is no climbing
verb), and traversal Trumps (Chariot mount for
distance, Hanged Man feather-fall for descents and marked gaps, Overturn gravity-flip
inside its marked spaces). Open water is a route, never a gate: swimming and the
Bindle's coracle cross it from the start. The rest of the water kit, slow passage and
horses ([`combat.md`](combat.md) §Water, §Passage, §Horses) shorten the way and open
nothing (§Travel on the globe).

## Travel on the globe

Every region and every main quest is reachable on foot with the starting kit; traversal
verbs buy shortcuts and secrets, never keys (the founding rule, confirmed 2026-11-23). The
hard gates are only the few above.

Travel takes real time, and is meant to: "almost boring", the director's words, but
balanced. The draft targets of 2026-11-23 (about 10–15 minutes on foot between
neighbouring regions, about 1–1.5 hours from pole to pole) are retired (2026-12-07):
travel time follows the walked globe's radius (§The Spread) and the speeds below, and is
**TBD** until the world is sized (§Living land).

**Speeds** (director, 2026-11-27; the speeds are tuned later). Walking at the
prototype's pace felt far too slow. A cart is faster than walking, a little slower than
running, and slower than a horse of one's own ([`combat.md`](combat.md) §Horses); the
Chariot outruns them all ([`combat.md`](combat.md) §Passage).

**Flight** is the Bindle's sky-lantern, capped, with the Hanged Man's glide down from it
([`combat.md`](combat.md) §Unfoldings). Like every traversal verb it buys shortcuts and
secrets, never keys, and it never reaches the Cliff (§Layout).

**Temples** (the working word; the name is **TBD**). A temple stands on a road between
two cards, themed on both. There are few of them, and a temple need not stand on the road
itself. How many, on which roads, and what each holds are **TBD** with placement.

**Slow passage** (a carter, a ferry, a seat on a boat: [`combat.md`](combat.md)
§Passage) runs on routes between places, paid or worked
([`callings.md`](callings.md) §Working your passage). Which routes exist, where they
stop, their fares and the role each offers aboard are **TBD** with placement, and so is
where the stables stand ([`combat.md`](combat.md) §Horses). From MQ07 the Chariot's
fast travel and caravans are the `WS_CHARIOT_UNBOUND` row's.

**Boats and the currents** (director, 2026-12-23: to be thought through). Fast travel
by boat, and how the sea's currents (§Hydrology rule, The sea moves too) help or hinder
it, are **TBD**. With the land grown per playthrough (§Layout) a world may put sea
between required places, so this is also where the on-foot rule above is settled:
either every world joins its required places by land, or a crossing by boat counts as
part of the starting kit.

## Side-view sequences (2D form)

The game's form is 3D (director ruling, 2026-11-26); the 2D form is kept as history, no
longer maintained. The list below stays canon for the 3D form's set-pieces (last
paragraph).

In the 2D form — oblique top-down (`GDD.md` §Theme / Setting / Genre) — the viewpoint
turns to profile only in these canon-designated set-pieces, each for the drama's own
reason. This list is the SSOT for *where* the form changes; adding one is a canon change
made here first.

1. **The Cliff** — the leap (MQ00): the game's opening image.
2. **The Prestige** — the Magician's proscenium, including the mid-fight flip to the
   under-stage (MQ01).
3. **The Bastion** — the Emperor colossus climb (MQ04).
4. **The Longroad** — the Chariot's carriage roofs (MQ07).
5. **The Gallowwood** — the inverted ordeal (MQ12), where Overturn is literal.
6. **The Spire** — the ascent and the ride down (MQ16).
- *Framing moment, not a sequence:* the Fool's silhouette against the first sunset
  (MQ19).
- *Optional:* the Undervault's descent framed as a cross-section reveal on entry.

Combat rules do not change inside a sequence (`combat.md` §Philosophy); Overturn is at
full literal strength inside them (`combat.md` §Overturn in 2D).

In the 3D form (`GDD.md` §Theme / Setting / Genre) there is no viewpoint change to make;
the same list plays as authored-camera set-pieces.

## Regions

One paragraph each — enough to brief a quest writer or a greybox. Full sensory /
art detail belongs to [`art-audio.md`](art-audio.md) and the quest docs. Placement is
§Layout's and the bands are §Climate bands'. Each sketch names its office's **tableau**
(§What the Stall holds) where canon gives one; where it says **TBD**, the subjects are
settled with the region's quest. Every tableau's extent is **TBD** at its greybox.

- **The Cliff (0):** A high meadow plateau at the world's broken edge, floating over
  the south pole, scattered with the campsites of Fools long gone. While the world is
  held at its equinox the pole lies on the twilight ring, so the Cliff's sun sits on its
  horizon: a dawn that holds (§Time). **A frosted meadow** (director ruling,
  2026-12-23): the Cliff stands a little outside the climate. At the pole, on the
  twilight ring, the Spread's climate gives frozen ground under snow (§Climate bands);
  the Cliff, floating outside the Spread and gathered by no Shuffle, keeps a living
  meadow at its held dawn instead, cold and green, with frost on the grass and in the
  shade that the low sun never quite lifts. It is milder than the country below it, not
  warm, and no office keeps it so. It is a standing exception on the weather
  ([`technical.md`](technical.md) §Architecture, office holds on the weather), with no
  release to end it; whether it ever thaws (once the Sun turns, once Death's year
  brings its summer) is **TBD**. Tutorial
  space: an **island in a sea of cloud** —
  sealed from the Spread by sheer drop on every side, the drop lost in a bright cloud
  deck drifting below the lip; the sanctioned exit is the leap of faith.
  An unscripted fall from any other edge is just a defeat (`combat.md` §Defeat — Pip,
  lick, Waystation); no other landing exists. Contains the first Waystation and the
  game's thesis in miniature — one tree here is the only thing on the plateau that
  visibly *dies*. No office holds the Cliff, so it has no tableau.
  **The same Cliff every deal:** no Shuffle gathers it (what passes between deals is
  [`narrative.md`](narrative.md) §Between deals). A new deal wakes the Fool at one of a
  few authored **wake spots** (4–5; the count is **TBD** at the Cliff greybox), each with
  its own fire, a place for the Bindle and for Pip, and a short way onto the one tutorial
  route. The dead tree, the stones gate, the Waystation and the leap never move. **Camps
  on the Cliff are capped at 5.** In a never-played world the last Fool's road, fire and
  camps are the canon predecessor's, all authored. **TBD:** whether the cap of 5 counts
  the authored old campsites; how a new deal picks its wake spot; and the layout need
  that the way from the Old Campsites to the dead tree passes within sight of the last
  Fool's fire, from any wake spot (Cliff greybox). (Deferred idea, not current canon: a
  late-game callback vantage where the Spread is finally visible from this height —
  revisit at MQ19+.)
- **The Prestige (I):** A carnival that has been mid-performance for 300 years. Tents
  like cathedral naves, an audience that cannot leave its seats, popcorn older than
  nations. Warm, gaslit, uncanny. Intended first region. *Tableau:* the show and its
  seated audience.
- **The Veil (II):** A cloister-library between two colossal pillars at the night
  side's near margin, within the ice, in perpetual mist: cold ice fog that the office lights silver (its
  pall, §Time). That silver is the Priestess's own light, kept from the sky; the true
  moon, red, hangs low beyond the pillars. Silent order of archivist nuns, plus a small
  lay staff of under-librarians (addressed as Brother or Sister by cloister courtesy,
  not vow); the world's secrets shelved and sealed. Stealth- and riddle-flavored.
  **TBD:** whether the office's light shows as a moon of its own over the pillars or
  only as lit mist; how the moon-dial task (MQ02) reads under it. *Tableau:* the
  cloister's printing press, built and set, its first sheet held for three hundred years
  (its release prints it: the `WS_PRIESTESS_UNBOUND` row), and the skin of grey wax over
  the common stacks, a thing of the act (knowledge that stopped teaching): it cracks at
  the release and those books can be read again. The sealed shelves, the world's secrets,
  are not the tableau's and stay sealed. The rest is **TBD** (MQ02).
- **The Bower (III):** A garden gone glorious and wrong — orchards so heavy the boughs
  weep, wheat to the horizon that may never be cut. Overripe abundance as horror-lite.
  It stands in the living band, never scorched: the Empress's abundance must be real, so
  her garden grows in growing country. The Bower is the Spread's granary, and with its
  harvest held, bread has been dear everywhere for three hundred years (§Living land).
  *Tableau:* the harvest that cannot be gathered, the bowed boughs and the uncut wheat,
  and Coraline's skeps, held as things of the fertility act
  ([`characters.md`](characters.md) §The Bower).
- **The Bastion (IV):** A granite city of perfect grids where the law has not amended
  in three centuries. Citizens live to the minute; the schedule is sacred. Vertical,
  monumental, grey with precise gold. *Tableau:* **TBD** (MQ04).
- **The Chantry (V):** A cathedral-town where the bells have rung the same hour, the
  same hymn, since the Stall. Doctrine as weather. Choir acoustics everywhere.
  The Chantry keeps the Spread's **college**: the cathedral's school, where the period's
  learning is taught as the period taught it (grammar and disputation first, then the
  four arts of number: arithmetic, geometry, music and astronomy) and where the Spread's
  scholars are made (§How people live). It stands here because canon fits it here best
  (director ruling, 2026-12-22). Card defence: the Hierophant is the teacher and the
  institution, learning handed down from master to pupil, and the period's colleges grew
  out of cathedral schools; music was one of their four arts of number, so the town of
  the hymn is the town of the school. Reversed he is dogma, and the college has gone the
  hymn's way: one lesson since the Stall, read again and never disputed. The Veil keeps
  the books; the Chantry does the teaching. The college's name, its people, what the
  release changes in it, and whether MQ05 touches it are **TBD**.
  *Tableau:* **TBD** (MQ05).
- **The Divide (VI):** A canyon — two towns glaring across it, joined by an unfinished
  bridge and an unsealed engagement. Every ferryman is a gossip. Romantic, ridiculous, quietly sad. *Tableau:* **TBD** (MQ06).
- **The Longroad (VII):** The great ring-causeway; a triumphal procession has circled
  it since the Stall — banners bleached, trumpets dented, glory long since curdled into
  momentum. Includes roadside inns, toll-forts, and the Waystation network. *Tableau:*
  the procession, marching and never arriving. The Chariot's two horses are office
  creatures; whether the Triumph mount is one of them is **TBD** (MQ07;
  [`characters.md`](characters.md) §Office creatures).
- **The Maw (VIII):** Savage limestone highlands of beasts and hunters, centered on the
  frozen tableau of a woman holding a lion's jaws. The wilds-region: monster hunts (their
  form waits on the hunting **TBD**, §Living land), taming, vertical crags. Its beasts
  are real beasts (§Living land; how they meet the Fool is
  [`combat.md`](combat.md) §Other enemy families). *Tableau:* the woman and the lion, an office creature
  ([`characters.md`](characters.md) §Office creatures).
- **The Dim (IX):** A mountain of permanent dusk; one lantern-light moves on its far
  slopes and has never been caught. Lost travelers, hermit shacks, star-blind valleys.
  *Tableau:* **TBD** (MQ09).
- **The Wheelhouse (X):** A casino-city built on a titanic stopped wheel. The lucky
  half lives in absurd fortune, the cursed half in absurd calamity, street by street —
  and no one may move house. Economy hub; the game's densest side-quest den.
  *Tableau:* **TBD** (MQ10).
- **The Assize (XI):** Fog-grey court complexes where every trial stands adjourned;
  the accused of three centuries wait in patient queues, knitting. Kafka by way of
  Ealing comedy. *Tableau:* **TBD** (MQ11).
- **The Gallowwood (XII):** A forest where gravity forgot which way it was going —
  canopy paths, inverted glades, a serene figure hanging from the World-Tree's bough,
  perfectly content. Traversal playground. A living wood near the cold, moved sunward
  so the card of suspension has a wood to hang in, not an ice field. *Tableau:* the
  figure hanging from the World-Tree.
- **The Stillmarsh (XIII):** Where the dying have gathered since the Stall, waiting.
  Candle-flat wetlands, ferry lanterns, the world's kindest and wariest people. No one
  here can end — and everyone knows exactly what the Fool's arrival means. (Keystone
  region; see narrative.md.) It lies south of the equator, so when Death lets the year
  go the Stillmarsh's first season is autumn (MQ13). *Tableau:* the waiting: the dying
  at their vigil and the candles that never gutter, among them Corse Millbank's candle in
  his window just outside the marsh (a subject of this tableau, not a reach of the pall;
  [`characters.md`](characters.md) §The Stillmarsh). Death's white horse, an office
  creature, is here, not in the duel; where it stands, and what it does at the release,
  are **TBD** (MQ13; [`characters.md`](characters.md) §Office creatures). **TBD:**
  whether the marsh's unrippled water is held marsh-wide or only at named vigil surfaces
  (MQ13).
- **The Confluence (XIV):** A delta city where two rivers meet, one warm off the
  sunward country and one from the ice, and run into the eternal pour between two
  colossal cups; nothing may ever be finished — bridges half-built for 300 years,
  perfect tea eternally steeping. The rivers run; only the pour is held, so none reaches
  the sea and the delta stays flooded until MQ14 (§Hydrology rule). Alchemists, mixers,
  diplomats. Temperance's balance is a meeting of unlike waters. *Tableau:* the Mixer's
  pour between the cups.
- **The Undervault (XV):** A gilded underground pit-city where every resident signed
  for their chains — comfort, appetite, debt — and will tell you they're very happy,
  thanks. Opulent, claustrophobic, the game's darkest comedy. It lies under the night
  side and is warm, a warm room under the cold: the comfortable cage offers real
  comfort. *Tableau:* **TBD** (MQ15).
- **The Spire (XVI):** A lightning-struck tower frozen mid-collapse: rubble hangs in
  the air, staircases end in sky. Vertical dungeon-region ascended through suspended
  debris — a side-view sequence (§Side-view sequences). The Stall's violence made visible.
  *Tableau:* the collapse held mid-fall, rubble and staircases hung in the air.
- **The Mere (XVII):** A frozen lake on the night side under one impossible star:
  clear black ice, pilgrim jetties reaching out over it, wish-wells. At its heart is an open
  pool that never freezes, fed by a spring from warm ground (§Hydrology rule), and the star
  doubles in ice and water. The dive goes under the ice at the spring (SQ-MERE-01). Once
  the Sun turns, the ice goes out (§Climate bands). The game's quiet, beautiful
  sanctuary region: hope is the one water that never froze. *Tableau:* the Warden
  pouring water bowl to bowl at the head of the longest jetty (MQ17). The Star's bird, an
  office creature, is one bird; its species and perch are **TBD**
  ([`characters.md`](characters.md) §Office creatures). **TBD:** whether the pool's still
  surface is part of her tableau or simply open water.
- **The Mirrormarsh (XVIII):** The night side's far point, under the red moon: a marsh
  frozen to mirror-ice, where paths, lights, and faces lie, and the thin ice lies about
  where it will bear you. Its fog is steam off springs from warm ground, made to lie by
  the Moon's office (its pall, §Time). Its "monsters" are lost people wearing the fog's
  masks. Hard-gated on true light. The Moon is let go at the Mirrormarsh's midnight
  (§Time), not at a dawn. The ice is the cold's, not the office's: it opens with the
  Sun's thaw, not the Moon's release, and ice only makes the Moon's lying surface
  literal. Nothing grows here (§Living land): the reed beds have stood dead and frozen
  since the Stall. *Tableau:* the black glass water under the Moon (MQ18). The Moon's
  dog, wolf and crayfish are office creatures; their staging is **TBD** (MQ18), and so is
  any link to the false Pip ([`characters.md`](characters.md) §Office creatures).
  **TBD:** whether the black glass is held water or the mirror-ice itself; whether plain
  steam goes on rising off the springs once the fog's lie and its pall lift.
- **The Noonlands (XIX):** A held golden festival heart in a ring of storm, under a sun
  fixed at noon for 300 years. Directly beneath the held sun the air rises hardest, so
  the Noonlands are the wettest country in the world (§Climate bands;
  director ruling, 2026-11-26, from the globe prototype's
  `docs/reviews/2026-11-20-canon-council/concepts/climate-v2-report.md`), and by their
  office's hold the hottest (**The heat**, below): a storm has
  stood over them since the Stall, scalding rain on scalding ground, three hundred years
  of it drowning the fields and scouring them to steaming mud. The storm runs off as the
  warm sunward river (§Hydrology rule), and until the Tower falls it never thunders (§The
  world underneath, Weather). **The eye** (director ruling, 2026-11-26): at the heart,
  gold as the Stall left it, the endless harvest festival and the Sunflower Coliseum
  stand dry under a clear noon sky, like the eye of a hurricane, while the rain parts
  round them; the dry ground and the clear sky end where the tableau ends, no wider. This
  is the office's doing, not physics: a held world has no rotating storm and so no eye,
  and the climate model shows none. **The heat** is the office's to govern too (same
  ruling), and since 2026-12-23 it is wholly the office's: the sky alone would leave the
  storm country warm under its cloud (§Climate bands), so the ring's scald is the Sun's
  hold and the climate model does not show it. The heart and its ring are the very
  centre of the sunward country and the one exception to the climate, by the held
  office; once the office is broken the climate resumes there (director ruling,
  2026-12-23). The exception is small beside the climate's own grain, so the model runs
  without it and the weather is overridden locally where the hold reaches
  ([`technical.md`](technical.md) §Architecture, office holds on the weather). Inside the eye the held festival is warm and livable. The storm ring between
  the eye and the ring's outer edge is too hot for anyone to live in, and no one does;
  physics agrees, since saturated air that hot is beyond survival. The roads in cross it,
  and the Fool can: it does no damage and has no meter, only the body's answer to heat
  ([`combat.md`](combat.md) §Weather and the body). At the outer edge the last farms hang
  on, wet and hot, where heat-hardy crops scrape by and better ones fail; the people
  there warn travellers off the ring, and some have heard that the Fool will come to no
  harm in it. Nobody has crossed between the edge and the eye since the storm closed.
  **After the Sun.** The release lets the office's hold go, on the sky and the heat at
  once. The storm closes over the heart, and the first rain falls on the festival since
  the Stall, with one exception, the unbinding's own: at the first sunset the cloud
  breaks a little at the western edge, a narrow gap through which the low sun shines
  under the storm and lights the rain gold, so the first sunset can be watched (MQ19).
  Then the storm closes again. The globe prototype puts the storm at its worst for the
  first two or three days, drifting slowly west, and easing only after about eleven days,
  every evening in between stormy with no break; its rain then settles into the belt
  round the world's middle (§Climate bands), still heavy but coming and going with the
  day. The Noonlands cool over weeks, and the drowned ring greens into wet growing
  country. Released, the heart takes the rain like anywhere else, and the harvest held
  for three hundred years can at last be brought in, in the rain. How hot the released
  heart is in its first days, with the ring still at its held heat and the storm
  building, is **TBD** (the quests assume hot, close and wet, and harming no one). What
  the cooled ring is sown with is **TBD** (a hot rain belt suits wet crops, paddy rice
  among them, better than dry-country grain). The flagship world-change region. *Card
  defence for the eye:* the Sun's held noon is a joy too bright to end, and it keeps its
  own clear sky over the festival while the cost of that noon falls as rain all round it;
  letting go, it opens the sky once, so the day it held can be seen to end (clarity).
  *Tableau:* the golden heart, the festival and its harvest, and the Sunflower Coliseum. Aurel's white
  pony is an office creature; whether it changes when Aurel returns to his own age is
  **TBD** (MQ19; [`characters.md`](characters.md) §Office creatures).
- **The Hollows (XX):** Terraced graveyards ringing the Axis approach, tended and
  waiting; the road to the Axis runs through them. **Under frost from the start**
  (director ruling, 2026-12-23): round the pole, in the frost country's low light, the
  terraces lie under hard frost and a thin dry snow while the Sun is bound: rime on the
  verges and the stones, the grass short and unmoving under it, the tenders' work
  sweeping and setting true more than watering. Once the world turns the high latitudes
  grow colder and take real snow, and Death's year brings it deep in their winters and
  lifts it in their summers (§Climate bands, After the Sun), so the terraces' first snow
  is older than Death's year and their first green summer is not. The bloom at MQ20 comes
  up through whatever lies there. Open land from the start: before
  Death the terraces are tended but empty of gathered souls, their living tenders at
  work (Yew Halloway among them), and the Herald waits — MQ20 cannot begin until Death
  is unbound (§Hard and soft gates). After MQ13 it fills with the newly-able-to-die and
  the long-overdue; after MQ20 it empties, blooming. *Tableau:* the trimmed terrace
  grass, once there is anything to hold (director ruling, 2026-12-23): while the frost
  lies, the grass stays trimmed because nothing grows; after the thaw it stays trimmed
  for as long as Judgement is bound, as a thing of the office's act; its release needs no
  scene of the grass growing, because the bloom follows at once. The rest of the tableau
  is **TBD** (MQ20).
- **The Axis (XXI):** The still center. A wreath-shaped amphitheater of white stone; a
  single figure dancing, and has been since the last Shuffle, three hundred years past the
  hour they should have been relieved ([`narrative.md`](narrative.md) §The Twist). Always
  open. The end. *Tableau:* **TBD** (MQ21).

## World-state matrix

SSOT for permanent changes. Quests may **require** and **fire** these states; nothing
else may mutate them. (Technical representation: see
[`technical.md`](technical.md) — one flag enum per row, saved-game versioned.)

**Verbs of life** (director rulings, 2026-12-02 and 2026-12-07). Lives return two ways:
an unbinding frees its region's people (§What the Stall holds, Loops), and each Arcanum
freed adds a **verb of life** worldwide. A verb of life is the release's particular
change to lives that already exist, never a ban before it: food, animal care, journeys,
trade and remedies all go on during the Stall. The rows below are the starting effects;
any further verbs are **TBD**, and so is whether a worldwide verb reaches the unlooped
people of a region whose own office is still bound. How people spend their days:
[`npc-system.md`](npc-system.md) §Daily life; what they live with: §How people live.

| State ID | Fired by | Effect (mechanical / visible) |
|---|---|---|
| `WS_MAGICIAN_UNBOUND` | MQ01 | Prestige show ends; carnival packs up over in-game days; the roads out of the Prestige reopen; **troupe branch** per MQ01 choice (`WS_TROUPE_TRAVELING` or `WS_TROUPE_SETTLED`). |
| `WS_TROUPE_TRAVELING` | MQ01 (branch; exclusive with `WS_TROUPE_SETTLED`) | The Troupe becomes a recurring touring act — vendors and pop-up shows across the Spread. |
| `WS_TROUPE_SETTLED` | MQ01 (branch; exclusive with `WS_TROUPE_TRAVELING`) | The Prestige becomes a permanent market town with Troupe-run shops. |
| `WS_PRIESTESS_UNBOUND` | MQ02 | The Veil's mist lifts world-wide: hidden doors become visible to all players (not just Trump users); NPCs begin dreaming (new bark pool everywhere). The press in the Veil's cloister prints its first sheet, held since the Stall: it prints what was always meant to be read, and the sealed shelves stay sealed. Her verb of life is the printed word: printed sheets, almanacs and reading aloud spread worldwide, and remedies with them, faster than word of mouth alone (§How people live). |
| `WS_EMPRESS_UNBOUND` | MQ03 | The Bower's held harvest comes in and the granary opens: food prices halve across the Spread (§Regions, the Bower); Bower stranglevines recede opening its interior; the Bower's famine sidequests resolve. Her verb of life is conception among persons: once `WS_DEATH_UNBOUND` has also fired, in either order, persons can conceive again ([`npc-system.md`](npc-system.md) §Ambient lives). |
| `WS_EMPEROR_UNBOUND` | MQ04 | Bastion gates open; curfew barks replaced; **petty crime returns** (new ambient crime events world-wide — freedom has texture). |
| `WS_HIEROPHANT_UNBOUND` | MQ05 | The bells fall silent, then ring *new* songs; the Chantry's weddings no longer wait on a sacred hour that never comes, and weddings and festivals become common ambient events in every settled region (its verb of life: §Verbs of life, above). |
| `WS_LOVERS_UNBOUND` | MQ06 | The Divide is bridged; towns unite per MQ06 choice (`WS_DIVIDE_EASTMARRIED` / `WS_DIVIDE_WESTMARRIED`); ferry replaced by bridge traffic. |
| `WS_DIVIDE_EASTMARRIED` | MQ06 (branch; exclusive with `WS_DIVIDE_WESTMARRIED`) | The wedding is held on the east bank: the sea-chapel's bell rings; the groom leaves the west's family seat; the west's hall stays swept and empty. |
| `WS_DIVIDE_WESTMARRIED` | MQ06 (branch; exclusive with `WS_DIVIDE_EASTMARRIED`) | The wedding is held in the west's hall: the bride leaves her home and sea; the east's chapel falls silent and the east loses its pilgrim future. |
| `WS_CHARIOT_UNBOUND` | MQ07 | Procession ends; **Waystation fast travel activates**; Chariot mount granted; Longroad becomes safe trade route (merchant caravans spawn). |
| `WS_STRENGTH_UNBOUND` | MQ08 | World-wide, no beast attacks the Fool first any more, and prey lets the Fool near (`combat.md` §Other enemy families); the lion becomes a roaming friendly landmark; Maw hunts change from cull to rescue (this clause waits on the hunting **TBD**, §Living land). |
| `WS_HERMIT_UNBOUND` | MQ09 | Stars return over the Dim; lost-traveler NPCs come down from the hills (sidequest chain unlocks in four regions). |
| `WS_FORTUNE_UNBOUND` | MQ10 | The Wheel turns again: Wheelhouse luck districts begin cycling on a schedule (dynamic region); world-wide drop rates gain small periodic "fortune weather." |
| `WS_JUSTICE_UNBOUND` | MQ11 | Verdicts land; Assize queues disperse; prisons empty (**including three genuinely bad actors** — each seeds a later side quest); NPC dispute events unlock (Verdict Past-slot hooks). |
| `WS_HANGEDMAN_UNBOUND` | MQ12 | Gallowwood rights itself (traversal reshuffles); world-wide, penitent/anxious NPC barks soften — his peace spreads. |
| `WS_DEATH_UNBOUND` | MQ13 | **Mortality returns, and the year with it:** the world goes on round the sun from the equinox it stopped at, northern spring and southern autumn, and the seasons begin cycling (§Time); persons age again, office creatures as persons do, Pip never (§What the Stall holds); pregnancies held since the Stall come to term (new conceptions wait on the Empress too, the `WS_EMPRESS_UNBOUND` row); named NPCs' deaths stay scripted; ambient elders may die gently and off screen, rationed, each followed by a funeral, an ambient event ([`npc-system.md`](npc-system.md) §Ambient lives); Stillmarsh empties over days; the Hollows fill (the waiting gather; MQ20 becomes available). Post-confession dialogue variants activate world-wide (narrative.md Act II). |
| `WS_TEMPERANCE_UNBOUND` | MQ14 | The pour finishes: the rivers, which have run all along, reach the sea; the Confluence delta drains and new land surfaces to explore (map physically changes); elixir crafting unlocks at mixers. |
| `WS_DEVIL_UNBOUND` | MQ15 | Chains fall in the Undervault; freed folk return to families across the Spread — **and some walk back down** (per-NPC, permanent, unresolved on purpose). |
| `WS_TOWER_UNBOUND` | MQ16 | **The Spire finally falls** — the skyline changes wherever the Spire could be seen (only within view distance, like any landmark, §The Spread; sightlines **TBD** at the globe prototype); debris opens cave routes; thunderstorms join the weather rotation. |
| `WS_STAR_UNBOUND` | MQ17 | Stars return to the whole night sky: seen at once wherever it is night at that place (the sky query, §Time), and on the day side only once the Sun's turning brings night there; wish-wells activate world-wide (coin → timed blessing). |
| `WS_MOON_UNBOUND` | MQ18 | **The moon moves:** let go at the Mirrormarsh's midnight into an orbit of its own that starts from where it hangs (no jump), it slides out of the world's shadow, brightens from red to full, and begins its cycle — phases, rising and setting, its tides at the tide sites, and eclipses of the sun while the Sun is bound (§Time). Mirrormarsh fog lifts; its "monsters" revealed as lost people — a town un-curses; illusion-type enemies lose ambush bonuses world-wide. |
| `WS_SUN_UNBOUND` | MQ19 | **The world turns again** (the spin): the sun begins to cross every sky, seen first from the Noonlands beneath it; **the first sunset in 300 years** (set-piece), while the same turning brings the night side its first dawn; days begin everywhere, each place's light following its own hour (the sky query, §Time); nocturnal content unlocks wherever night now comes; the Sun's clear eye over the Noonlands' heart and its hold on their heat end: the storm closes over the heart, breaking only once, at its western edge for the first sunset; it builds for two or three days, eases after about eleven, and settles into a belt round the world's middle, while the land cools over weeks (§Regions; climate events, §The world underneath), which changes how the Noonlands' storm side quests read, never whether they can be finished (each is resolvable as its own `requires` says); the Noonlands' held harvest can be brought in; Aurel returns to his own age ([`arcana.md`](arcana.md) §XIX). Palls of still-bound Arcana stay (§Time). |
| `WS_JUDGEMENT_UNBOUND` | MQ20 | Ghost NPCs across the Spread say goodbyes (closes every "waiting" sidequest); Hollows bloom; ancestor shrines give final gifts. |
| `WS_WORLD_UNBOUND` | MQ21 | The Shuffle. See narrative.md §Endings. |

**Interaction rules:**

- States are permanent within a save. No unbinding is reversible.
- When two states both modify an ambient system (weather, barks, events), effects
  stack additively; quest docs must list which states they assume in
  `Consistency references`.
- Night-dependent content (`WS_STAR_UNBOUND` sky, nocturnal spawns) checks whether it is
  night *at that place* — the sky query, pall included (§Time) — at runtime, never
  `WS_SUN_UNBOUND` alone: the night side has night before the Sun moves. Writers must
  handle both orders. **Order-independence
  is the rule for all pairs** except the two hard story gates (Death→Judgement,
  everything→World's scaling).
- Time itself is §Time, below: the clock runs from the first step, and three rows change
  the sky — `WS_SUN_UNBOUND` (the spin: days), `WS_DEATH_UNBOUND` (the orbit: the year)
  and `WS_MOON_UNBOUND` (the moon's own orbit).
- Seasons, tides, weather, aftermath stages and climate events are **derived state, never
  flags**: no row here stands for one (§Time, The world underneath).

## Time: the clock and the sky

The Spread keeps time even while it holds still. Two separate facts, and the design
depends on keeping them separate: the clock, and the sky.

- **The clock runs from the Fool's first step.** A day is twenty-four in-game hours and
  lasts **twenty-four real minutes** of play — one game minute per real second, one game
  hour per real minute (what stops or stretches it is [`technical.md`](technical.md)
  §Time). The clock keeps the Noonlands' hour: clock noon is noon beneath the sun and,
  at the same instant, midnight at the Mirrormarsh. The first step falls at clock noon
  (director ruling, 2026-12-22): the world is suspended, so the hour it starts on changes
  nothing. A rest at a Waystation sleeps to the
  next morning, noon or midnight by this clock, as the Fool chooses
  ([`progression.md`](progression.md) §Waystations). The day count is what the
  Almanack's Days Lived page, a Calling's wages, and every "per day" rule in the design
  count against ([`callings.md`](callings.md)). A quest that waits "a day" waits a day
  of this clock — under half an hour of play, or a rest or two — and should be written
  meaning that.

  **The office holds its moment.** While an Arcanum's encounter runs, the clock holds:
  the fight, vigil or ordeal plays in real time, but the world's hour does not move until
  the encounter ends, so the release lands at exactly the hour the encounter began. An
  encounter the Fool leaves unfinished (a retreat, or a fall at zero petals) lets the
  clock run on from that held hour, and a new attempt keeps the encounter's hour again.
  Three encounters keep an hour. **The noon gate:** the Sun's (MQ19) and the Moon's
  (MQ18) begin only at clock noon, so the Sun is let go at the Noonlands' noon, the one
  hour when the clock agrees with the light the Noonlands have held, and the Moon at the
  Mirrormarsh's midnight. The Star's vigil (MQ17) begins only at night at the Mere, which
  is night always while the Sun is bound. Nothing skips the clock to meet an hour: the
  Fool waits, or rests to the hour (a rest to clock noon wakes the Mirrormarsh at its
  midnight). How a noon-gated arena puts the Fool at its door on the stroke (a Waystation
  by the gate, or a place there to sit and wait), and whether a rest names the hour by
  the clock or by the place, are **TBD** at the greybox.
- **The held sky: three offices, three motions.** There is one sun, one moon and one
  sky; no region has a sky of its own (director ruling, 2026-11-20). The bound world
  keeps one face to the sun: it stopped at an **equinox**, with the Noonlands directly
  under the sun and the Mirrormarsh at the exact opposite point, under the moon. Three
  offices hold the sky still, and each unbinding lets go one motion (director ruling,
  2026-11-23):

  | Office | Holds | Its unbinding lets go |
  |---|---|---|
  | The Sun (`WS_SUN_UNBOUND`) | the spin | the days: the world turns once a clock day |
  | Death (`WS_DEATH_UNBOUND`) | the orbit | the year: the world goes on round the sun, and the seasons turn |
  | The Moon (`WS_MOON_UNBOUND`) | the moon's orbit | the moon: it leaves its place and keeps its own month |

  They can go in any order. Each lets go from wherever the sky stands at that instant,
  so nothing in the sky jumps at a release.
- **Held hours.** Before `WS_SUN_UNBOUND` the sun stands still over the Noonlands, and a
  region's light follows from where it sits: noon beneath the sun; the sun lower and
  more golden the farther off; twilight a quarter of the way round, on the **twilight
  ring** (the circle where the sun sits on the horizon, dawn on one side and dusk on the
  other; while the year is held at its equinox it runs through both poles); and night
  beyond it, deepest at the far side under the moon. That light is the region's **held
  hour**: whatever the clock says, its light holds and shadows lie where the Stall left
  them ([`art-audio.md`](art-audio.md) §The world-state is the art direction). Wake at a
  Waystation on the night side and it is still night. The held hour is a fact about
  *light*; what a bound region's NPCs know of the hour is
  [`npc-system.md`](npc-system.md)'s — the looped among them hold their tableau
  (§What the Stall holds), and the time-of-day bark pool does not exist yet. The held hour is held in the day, not the year: once Death
  lets the year go, the sun drifts north and south with the seasons, so a held hour's
  sun climbs and sinks a little through the year and its shadows lengthen and shorten,
  though its place in the day never moves until the Sun is unbound.
- **The tilt and the poles.** The world leans about **8°** on its axis (director ruling,
  2026-11-23; the exact figure is tuned at the globe prototype). This reverses the
  earlier rule that the globe had no tilt and both poles lay on the twilight ring for
  good (2026-11-20). The lean shows only once something moves:
  - *Before the Sun and Death:* the world is held at its equinox, so both poles lie on
    the twilight ring. The Cliff keeps its sun lying on the horizon (its held dawn), and
    the Axis and the Hollows a low light.
  - *Once the Sun turns:* at a pole the sun walks once round the horizon each day; near
    one it circles low, dipping in and out of sight.
  - *Once Death turns the year:* each pole has a summer of low sun and a winter of
    twilight. The sun never climbs or sinks more than the tilt from a pole's horizon, so
    a pole is never in high day and never fully dark.

  How polar light looks in each of those states is **TBD** at the globe prototype.
- **Death and the year.** `WS_DEATH_UNBOUND` lets the world go on round the sun, starting
  from the equinox where it stopped: **northern spring and southern autumn**. The year
  is **twenty-eight clock days**: four seasons of seven days each (director ruling,
  2026-11-23). At twenty-four real minutes a day, a season lasts about 2.8 hours of play
  and a year about 11, so a player who plays in short sittings gets two or three sittings
  to a season, and a long session sees the seasons turn. The year counts from Death's
  release (its stamp, §Global states), not from the first step. Seasons can come before
  days (Death unbound before the Sun) or after them; before Death there are no seasons
  anywhere. A place's season comes from its latitude and the year's turn, never from a
  flag (the sky query, below).
- **The Sun and the days.** `WS_SUN_UNBOUND` sets the world turning and hands the sun to
  the clock: one turn a clock day, so the sun crosses each place's sky at that place's
  own hour — noon over the Noonlands at clock noon, noon over the Mirrormarsh at clock
  midnight. The player sees it begin from the Noonlands beneath it: the release lands
  at exactly clock noon (the noon gate, above), and the first sunset follows at the
  clock's own pace. The same turning brings the night side its first dawn, and the poles
  a sun walking the horizon. The turning keeps whatever season the year is in (the
  equinox, if Death is still bound). From the first sunset on, every region's light,
  shadows and time-of-day content follow the sky query, under any pall still held; the
  parts of people's days that follow the light, and the time/weather bark pool, become
  evaluable ([`npc-system.md`](npc-system.md) §Daily life). The clock does not reset or jump at the unbinding
  — the day the Fool was living continues, and the sun joins it.
- **Palls.** A bound Arcanum may hold a **pall** over its own region: a local atmosphere
  laid over the sun's light, so the Stillmarsh stays candle-dark under a sun that should
  light it. The pall lifts when that Arcanum is unbound, which is the unbinding's first
  visible change. A pall is local and never moves the sun, the moon or the sky; once the
  Sun moves, a pall-held region brightens a little at its noon but stays held down.
  A pall is the office's, not the weather's (§What the Stall holds): the wind blows
  through it and under it, free cloud and rain cross it, and no wind thins, shreds or
  clears it; only the unbinding lifts it. **TBD:** whether a pall's visible body (its
  mist, fog or haze) drifts with the wind while the office keeps renewing it in place, or
  stands in the wind unmoved like a held thing; one candidate for the Mirrormarsh is fog
  that drifts *against* the wind.
  Draft palls (approved in principle 2026-11-20; each region's greybox and quest settle
  the look, and a region not listed has none):

  | Region | Pall | Lifted by |
  |---|---|---|
  | The Stillmarsh | Candle-dusk | `WS_DEATH_UNBOUND` |
  | The Mirrormarsh | Night fog that lies: steam off its springs, made to lie | `WS_MOON_UNBOUND` |
  | The Dim | A lid of mountain dusk, star-blind (MQ09) | `WS_HERMIT_UNBOUND` |
  | The Veil | Moonlit mist: ice fog lit silver by the office, not by the red moon | `WS_PRIESTESS_UNBOUND` |
  | The Spire | Storm overcast | `WS_TOWER_UNBOUND` |
  | The Gallowwood | Stalled evening under the inverted canopy | `WS_HANGEDMAN_UNBOUND` |
  | The Assize | Perpetual grey | `WS_JUSTICE_UNBOUND` |
  | The Bower | Golden haze (warm, barely darkening) | `WS_EMPRESS_UNBOUND` |

- **The sun.** The sun is a small amber star, cooler and much nearer than a sun like
  ours (director ruling, 2026-12-22). The sky's open points are answered from the
  physics, and a year of twenty-eight days at this world's warmth leaves only that kind
  of star: about a third of our sun's mass, a little over 3,400 K, with the world about an eighth
  as far from it as the Earth is from its sun. In the sky it is about **1.45°** wide,
  nearly three times the width of our sun, and its light is the warm white of lamplight,
  reddening as it sinks. Day at a place begins when the sun's upper edge clears the
  horizon, twilight lasts until the sun is 18° down, and night lies beyond; the figures
  are [`technical.md`](technical.md)'s (§Time, the sky port). The twilight ring is
  therefore just inside the day: there the sun sits on the horizon with most of its disc
  showing, lifted a little by the air. How the amber light sits in each region's palette is **TBD**
  ([`art-audio.md`](art-audio.md)).
- **The moon.** There is one moon, and it is near. While bound it hangs above the
  Mirrormarsh and turns with the world, so every sky that sees it keeps it in one place,
  whether or not the Sun is unbound. The moon is red whenever it lies inside the world's
  shadow, and it is near enough that the shadow there is wider than the tilt, so no
  season carries it out:
  - *While the Sun is bound* the moon stays in the shadow, dim and coppery: the **red
    moon**.
  - *Once the Sun turns,* the moon passes through the shadow once a day, at the
    Mirrormarsh's midnight (clock noon): the **red hour**. The rest of the day it shines,
    running through its phases once a day without moving.
  - *`WS_MOON_UNBOUND`* lets it go into an orbit of its own, built through the place it
    hangs at its release, so it does not jump. The Moon is let go at the Mirrormarsh's
    midnight (the noon gate), which always finds it inside the shadow; it slides out,
    brightens to full, and from then on rises and sets and keeps its own phases. It goes
    red again only when it passes through the world's shadow, at a lunar eclipse.

  The moon follows the physics (director ruling, 2026-12-22), and gravity with the
  lines above leaves one moon. Bound, it hangs **6.48 world radii** out, a little
  over three of the world's own widths away: the one distance at which a moon keeps pace
  with a world turning once a day, and near enough that no season carries it out of the
  shadow: at the solstices just over half of it still lies inside. It is a little
  under three tenths of the world across (0.29 of its radius), the least that lets its
  first eclipse put the sun out over the Noonlands' heart (Eclipses, below), so overhead
  at the Mirrormarsh it is about 6° wide, some twelve times the width of a moon like
  ours. The red hour lasts about an hour: forty-five minutes wholly red, eighty-six from
  first touch to last. Let go, it cannot circle at that distance in more than a day, so
  its orbit is a long one that swings: the place it hung is its nearest point, it goes
  out to about 18 radii and comes back every **two and a half days**, in the plane of the
  world's own turning. It is large when near and small when far (about a third of
  its near width), and its light and its tide swell and fall with it.
  The sun's pull turns that orbit slowly, over years. Card defence: the Moon is
  illusion and fluctuation, the light that will not hold one shape. The figures are
  [`technical.md`](technical.md)'s (§Time, the sky port).
- **Eclipses.** Each of the two lights eclipses the other's region while the other is
  still bound. Moon unbound first: during its cycle the moon crosses the frozen sun and
  eclipses it over the Noonlands, in some cycles and not others, as the sun's pull
  slowly turns its orbit. With the year still held: the first crossing comes a day and a
  quarter after the release and is total at the Noonlands' heart for about five minutes
  of the clock; the next three are partial, each slighter than the last; then none for
  some 127 days, when a run of a dozen cycles begins, half of them total. Runs return
  every 130 to 150 days. With the year turning the sky query decides the same way. Sun unbound first: once a day, at the
  Mirrormarsh's noon (clock midnight), the turning sun passes behind the bound moon, an
  eclipse over the Mirrormarsh, total while the year is held at its equinox. Once Death
  turns the year, the sun's path drifts with the season and the daily eclipse comes to
  the Mirrormarsh only round the equinoxes: about three days of total eclipse and one
  partial at each. For the rest of the year the moon's shadow still falls each day on
  the Mirrormarsh's meridian, north or south of the marsh, as far as about 56° of
  latitude at the solstices. Both unbound: eclipses come only
  now and then. An eclipse is local: only the places under the moon's shadow see the sun
  go out.
- **Stars.** Before `WS_STAR_UNBOUND` the sky is starless but for two lights that belong
  to offices: the Mere's one impossible star (the Star's) and the Dim's own host, which
  the Hermit's unbinding returns to the Dim's sky (MQ09). After `WS_STAR_UNBOUND` every
  night sky fills: at once on the night side, and on the day side only when the Sun's
  turning brings night there.
- **Tides** follow the physics, and every shore has them (director ruling,
  2026-11-26). The sun or the moon raises a tide only while it moves against the
  ground, so each office's release changes the sea:
  - *Sun and Moon both held:* no tides; the water stands level.
  - *The Sun turned, the Moon still bound:* the bound moon turns with the world above
    the Mirrormarsh, so its pull never moves and raises no tide. A small sun tide comes
    and goes twice a clock day.
  - *The Moon let go first, the Sun still held:* the moon circles a still world and
    drags its tide round with it: **slow tides**, a close pair of high waters once in
    each lap of two and a half days, as the moon swings near, and little while it is
    far (its pull is about twenty times stronger at its nearest than at its farthest).
  - *Both let go:* the moon's tide comes twice in a little over a clock day, strongest
    on the days the moon is near, and with the sun's it makes spring tides at new and
    full moon and neap tides between.

  The water rises and falls a little on every shore. At the **tide sites**, chosen
  shores where the rise and fall is authored (strained by the grown land: §Layout,
  **TBD**), it goes high and low. No tide shows under
  sea ice. Which shores are tide sites, how many, and how high the water goes are
  **TBD** at the water prototype. Every tide level leaves a way out of the water on every shore, and no quest
  needs a particular tide.
- **The sky query.** One query answers every question about the time of day, and it is
  the only gate for one (director ruling, 2026-11-23): at this place, at this instant on
  the clock, where the sun and the moon stand, how high the sun is, whether it is day,
  twilight or night *here*, the season here, whether the moon is red, whether an eclipse
  is on, under any pall laid over it. Light, shadows, NPC schedules, the time/weather bark
  pool, Daybreak's daylight, night-dependent content and quest variants all read it. A
  flag never answers it: `WS_SUN_UNBOUND` means days exist, never that it is day here,
  and `WS_DEATH_UNBOUND` means seasons exist, never which one it is here. A quest scene
  that plays differently by day and by night writes its variants against the query (day
  here, night here), not the flag. The one rule that reads the clock instead is the noon
  gate, whose hour is the clock's by definition. How it is computed is owned by
  [`technical.md`](technical.md) §The sky and the world underneath.

### Time as reward

The longer the Fool lives in the Spread, the more it changes around them. Time spent is
rewarded and never required (director ruling, 2026-11-23):

- **Aftermath stages.** Each release goes on unfolding after the moment itself, in
  stages at **days 3, 15 and 40** after it, counted on the clock from its stamp (§Global
  states). A stage is authored content: the released region changed again, people living
  differently, a scene that can only happen once some days have passed. The three sky
  releases (Sun, Death, Moon) age the whole world this way, not one region. What each
  stage holds, and which regions get stage art, is authored per region and quest
  (**TBD**); a stage only adds, and never undoes a release.
- **The world goes on without the Fool.** Stages, NPC life beats and climate events
  (below) happen whether or not the Fool is there to see them. A missed moment leaves its
  aftermath to find and someone who saw it.
- **Witnessed or heard.** The Almanack keeps the firsts the Fool saw apart from the ones
  they only heard about ([`art-audio.md`](art-audio.md) §Map, the Almanack, and UI);
  named NPCs read the same difference through their before/after memory
  ([`npc-system.md`](npc-system.md) §Named vs. ambient NPCs).
- **NPC life beats.** Named NPCs' lives go on in authored beats that come due at the
  stages ([`npc-system.md`](npc-system.md) §Named vs. ambient NPCs). Named deaths stay
  scripted; ambient elder deaths: [`npc-system.md`](npc-system.md) §Ambient lives.
- **Seasonal Callings.** Once Death turns the year, a Calling's work follows the season
  ([`callings.md`](callings.md) §Seasons and the work).
- **The sky comes round again.** Red hours, eclipses, tides and seasons recur, so a sky
  missed once comes back.

Nothing is gated on time. No quest, Trump, route or ending waits on a stage, a season, a
tide or a climate event, and the finale never counts days. There are no meters, no
attendance and no checklist. Rushing is fine: a Fool who goes straight on loses nothing
they were owed, and the Early Shuffle stays legitimate. Waiting and resting move the
world on but never pay Calling shifts ([`callings.md`](callings.md) §Shifts, wages, and
the day).

### The world underneath (background model and climate events)

- **The model runs everywhere.** Under the sky, each region keeps a small modelled state
  (its warmth, its snow and ice, its wetness, its weather) that moves on with world time
  whether the region is loaded or not and whether or not the player can feel it. It keeps
  the clock's rules: it stops when the clock pauses, holds inside an encounter, and is
  carried forward by a rest.
- **Climate events.** Authored events fire when a region's modelled state crosses a
  threshold: a long winter thawing, the first frost somewhere that has never had one, the
  ice pulling back, meltwater flooding, the Noonlands' storm breaking up. They key off
  the state, never off which flag fired or in what order, so they are order-independent:
  a thaw fires whichever release brought it on. Each fires once as a first and leaves a
  lasting aftermath; one that comes back with the seasons comes back as an ordinary
  seasonal version, not a replay of the first. Which events each region has, and their
  thresholds, are **TBD** with each region's sketch and at the globe prototype.
- **Derived state, never a flag.** Aftermath stages, seasons, tides, weather and climate
  events are worked out from the clock, the release stamps and the model. None is a
  `WS_*` flag and no quest `requires` may name one; a quest that reacts to one writes a
  variant, as it does for the sky query.
- **It never takes a route away.** A season, a tide or a climate event can change how a
  place looks and how a route feels; it never removes access a quest needs. Heat and
  cold never harm the Fool and there is no meter: extremes change how a route reads and
  how people treat the Fool ([`combat.md`](combat.md) §Weather and the body).
- **The world is a small copy of a real one** (director ruling, 2026-12-22: weather,
  climate and wind "should be somewhat of a microcosm of what happens in real life.
  Like for example the water cycle"). Water goes round as it does on a real world: the
  sun lifts it from the sea and the wet ground, the wind carries it, it gathers as
  cloud, falls as rain or snow, soaks the ground, lies as snow and ice, and runs back
  down the rivers to the sea (§Hydrology rule). None of it is made or lost on the way.
  Cloud shades the day and keeps the night mild; a wet spell upstream is a high river
  downstream a day later; a dry one is a low river.
- **Weather** comes out of that model: the rain that falls is the water the wind
  brought (the same ruling; it replaces the seeded tables of 2026-11-23). The deal's
  seed only shapes it, deciding where storms gather and how they wander. Nothing the
  Fool does changes the weather, so the Almanack's forecast is the same model run
  ahead, and what it forecasts is what comes. Thunder joins only after
  `WS_TOWER_UNBOUND`: the rain is the world's, the lightning is the Tower's to hold.
  Weather blows in bound regions as it does anywhere, because an office holds only its
  tableau (§What the Stall holds). Before the Sun turns, a region's weather **stands**:
  steady winds and its own local weather, set by where it lies under the held sun, with
  cloud, rain and snow moving in them but no fronts travelling from region to region.
  Once the Sun turns, weather travels.
- **Runtime.** The sky is computed, not simulated; the climate is simulated, live: an
  analytic sky, a live climate model whose weather is its own, threshold-fired events, tides at
  the tide sites, and golden test vectors that pin the numbers
  ([`technical.md`](technical.md) §The sky and the world underneath). The climate model
  is checked against this doc and never decides canon. Where it disagrees with this
  doc, a region takes another site in that world, that world is not shown (§Layout), or
  the doc is changed deliberately.

## What the Stall holds (the office holds its act; the air moves around it)

The Stall holds acts, not air (director ruling, 2026-11-23). Each office was caught in an
act it can neither finish nor put down, and wherever that act reaches it holds it as a
**tableau**: the unfinished act itself, its people and their cloth, the things the act
is done with, and the surface of held water where the act holds it. A held act can be a
pose or a loop: the woman holds the lion's jaws, the procession marches and never
arrives, the pour runs and never finishes. Each region's sketch (§Regions) and its quest
name the tableau's subjects and extent. A thing is held because it is in the act, never
because it stands in a bound region.

**Two holds** (director rulings, 2026-12-05 and 2026-12-07). The Stall holds in two ways,
and canon keeps them apart:

- **The life hold** binds persons wherever they are: while Death is bound, no person
  ages, is born or dies. **Persons** are people and office creatures. "Person" is an
  authored category, not a test of speech or wit. The office creatures are exactly the
  ones on the register ([`characters.md`](characters.md) §Office creatures). Pip is on
  the register but outside the life hold: he was never dealt into the Spread and never
  ages ([`characters.md`](characters.md) §Pip).
- **The tableau** holds an office's act wherever the act reaches, as above. A beast, a
  crop or a tree in the act is held as a thing of the act until its unbinding, and then
  lives and dies as its kind does.

Outside a tableau, every beast and plant has lived as normal for 300 years (§Living
land).

**Side by side** (director ruling, 2026-12-02). Since the Stall nobody has been born,
aged or died, so a family's generations were all alive that day and live side by side:
a grandmother, her son and his child have been those ages together for three hundred
years. Anyone gone was gone before the Stall. A story that counts generations one after
another reaches back before it. What changes once Death is unbound is the
`WS_DEATH_UNBOUND` row's.

**Loops.** Not everyone in a bound region is looped. Only the people in the tableau, or
bound up with it (a shepherd who cannot tend the flock), keep or repeat their part of the held
act, and their cloth is held with it. The rest of the region's people are outside the
act: they live constrained lives around it, and their cloth answers the wind. The player
can learn to recognise a loop as the mark of the office holding it. A looped person with
work left undone is a natural place for the Fool to help; the help does not finish the
held act, which only an unbinding ends.

Around the tableau the air moves by physics, as it does everywhere:

- **Heat and cold** drive it, and **the relief of the land** steers it: ridges turn it,
  valleys and gaps channel it.
- **Sea and land breezes** run along the coasts. Until the Sun turns there is no day for
  them to turn with, so each holds one way, as the standing weather follows (§The world
  underneath; the exact behaviour is **TBD** at the globe prototype); once the Sun turns
  they turn with the day.
- **The tides** move the shore once there are tides (§Time, Tides), and **the sea's
  currents** carry heat and cold along the coasts (§Hydrology rule).
- **Cloud, rain, snow, dust and unheld water** go where the air and the ground take
  them; rivers run (§Hydrology rule), and weather comes as §The world underneath says.
  So does **living drift** (blown pollen and seed, leaves, fireflies) everywhere outside
  a tableau, before any unbinding (§Living land). While Death is bound leaves fall
  singly all year; the first autumn brings them down together.
- **Shelter is still shelter.** A cellar, a hollow or the lee of a wall can keep still
  air without any office, and the Axis is the one place weather never touches
  (§The Spread).

How hard the wind blows where, and what each region's climate makes of it, belong to the
region sketches (§Regions) and the globe prototype, not to this section.

None of this weather finishes a held act. Where it meets a tableau, the held thing does
not answer: the air and what it carries go round it, and it keeps its pose or its loop.
A pall sits in the wind as §Time's palls bullet says. Unbinding does not bring a region
its first wind; it lets the held things answer the wind that was already blowing. How
all this looks and sounds is [`art-audio.md`](art-audio.md)'s (§The world-state is the
art direction).

**The old roads.** The roads the last Fool walked enter the next deal's wind, and only
its wind, never its heat: a heat nudge flips biomes (what passes between deals is
[`narrative.md`](narrative.md) §Between deals). The globe prototype's wind does not yet
carry moisture. A real wind and transport stage, a region-scale local wind model, how a
road is stored and how strong it may be are prototype work, **TBD**. The memory is
presentation only ([`technical.md`](technical.md) §The memory of past Fools), so an old
road may not change travel: whether that is met by leaving the old roads out of the wind
that drives sailing, or by a cap too small to matter, is **TBD** at the prototype.
*Pending (2026-11-26):* a director ruling that the old roads give way to a climate seed
(what passes between deals is a seed that varies the climate, not road-shaped wind)
awaits the director's confirmation of how it reads; until then this paragraph stands.

Card defence: the Stall is the World reversed, incompletion, so what stopped is the
ending, not the breath. The air was never dealt into the Spread (the Shuffle does not
gather it, [`narrative.md`](narrative.md) §Between deals), so no office holds it; the
Fool is the card of Air. This reverses the still-air rule of 2026-07-31; its history is
kept in `art-audio.md` §The world-state is the art direction.

**TBD** (not yet ruled):
- whether every hem on a tableau's people is held, or some are authored free;
- whether rain wets a held thing and snow settles on it, or neither touches it (the
  Noonlands' dry heart is its office's doing, ruled for that region alone, §Regions, and
  does not answer this).

### The Fool's wake

The Fool is the card of Air, and the current Fool stirs the air close around them:
grass, cloth and hair, embers and ash, dust, loose leaves and snow (director ruling,
2026-11-23, to be tried at the prototype). The wake is a little moving air of the Fool's own,
strongest at the body and gone a few steps away. It grows with how the Fool moves: little
or nothing standing still, a short trail behind a walk or a run. It is never stronger
than a light breeze. It belongs to the current Fool alone: Pip parts the grass with his
body, as any body does, but he has no wake.

- **Free things** take the wake as they take the wind, and stay where it leaves them.
- **Held things** move with it inside their held tableau, and **spring back**: a held
  sleeve stirs as the Fool passes, then settles exactly into its pose. The wake can stir
  an act; only an unbinding ends one. **The office's own effects never move**: a pall,
  the Mirrormarsh's lying fog, the pour, a held mechanism, masonry hung mid-collapse.
  Other things within an Arcanum's influence do not move on purpose.
- **The wake never clears a pall or a gate** (director ruling, 2026-11-23), and it is
  never a true light (§Hard and soft gates). It never pushes an enemy or a prop, never
  lights or puts out a flame, plays no part in stealth or detection, changes no
  traversal, and no clue or quest needs it. It has no button, meter, charge or upgrade.
- **Play use: atmosphere first.** The wake shows where the held meets the free: the
  things that take the wind, and the things that answer only the Fool and spring back.
  Candidate small tells, each optional and each also found by Pip's Seek: a hidden
  card's corner lifting, loose cover brushed off a small find. Which tells ship is
  **TBD** at the prototype.
- **Both forms.** The wake is measured against the Fool's body, and reaches the same in
  the 2D form (on the ground plane, side-view sequences included) as in the 3D form.
  How it looks in each: [`art-audio.md`](art-audio.md) §The Fool's wake.

**Numbers are TBD at the prototype:** reach, strength, trail and how fast a held thing
settles back. *Draft only, not canon:* strongest within about a metre of the Fool and
gone by about three or four; at most a light breeze (roughly 0.3–1 m/s); a held thing
back in its pose within a second or two.

**TBD:** whether a held flame leans to the wake and settles back, or counts among the
office's effects that never move; and whether cold embers glow for a breath as the Fool
passes, or only live ones stir.

Card defence: the Fool is the Excuse, the one card that belongs to no position
([`GLOSSARY.md`](../GLOSSARY.md)), so no office's hold has a claim on the Fool's own air.
Nothing the wake moves stays moved, so it finishes no act.

## Global states (act thresholds)

| State | Condition | Effect |
|---|---|---|
| `ACT_I` | 0–6 Arcana unbound | Baseline barks/quests |
| `ACT_II` | 7–14 unbound | Uneasy bark pools; Querent steers toward Stillmarsh if MQ13 undone by 14 |
| `ACT_III` | 15–20 unbound | "Last days" content: festivals, farewells, troupe's final show |
| `CONFESSED` | MQ13 complete | Post-confession dialogue variants everywhere (independent of act) |
| `READING_ORDER` | Always tracked | The ordered sequence of unbindings — **the Fool's Reading** (an ordered list in the save, not a flag). Displayed in the Almanack; read aloud in MQ21's True Shuffle; queryable by barks and quest variants. |
| `RELEASE_STAMPS` | Set once per unbinding, at its release | The clock day and hour of each Arcanum's release (the hour its encounter held, §Time). A save value on the `READING_ORDER` model, not a flag: gates nothing, mutates nothing. The sky reads the Sun's, Death's and the Moon's stamps; aftermath stages and NPC life beats count from them (§Time as reward). |
| `HERMIT_ANSWER` | Set once, at MQ09's tea question | The Fool's recorded answer to the Hermit's one question (one of four fixed lines; MQ09 owns the wording). A save value on the `READING_ORDER` model, not a flag: gates nothing, mutates nothing. Exists solely to be barked back by later NPCs — callback sites must be licensed through narrative review, not scattered ad hoc. |

## The Fool's Reading (sequence reactivity)

The order of unbindings is itself content (`narrative.md` §The Fool's Reading owns the
meaning; this section owns the world's mechanical reactions). Two mechanisms, both
cheap by construction:

1. **Pair variants** — the existing `[If WS_…]` order-independence variants in quest
   docs (e.g., Star-then-Sun vs. Sun-then-Star skies) *are* sequence reactivity; write
   them as living in the Reading, not as edge-case handling.
2. **Sequence barks** — ambient bark pools may query `READING_ORDER` for notable
   motifs. Canonical starter motifs (quests and the NPC system may add more, locally):

| Motif | Example bark flavor |
|---|---|
| Moon unbound before Sun | The moon's first eclipse of the frozen sun over the Noonlands; harvest folk who have not seen the sun move in three hundred years see it go out. |
| Sun unbound before Moon | A daily eclipse over the Mirrormarsh while the moon stays frozen, and a red hour each midnight; the marsh folk set their day by it. |
| Death unbound before Sun | Seasons before days: the year turns under a sun that will not move, and noon shadows lengthen and shorten with it. "We had a winter before we got a night back. Try explaining that to a child." |
| Sun unbound before Star | "First true night in three hundred years, and not one star in it. Got them later, mind." |
| Star unbound before Sun | "When the sun finally set, the stars were already waiting. Like they knew." |
| Death unbound in Act I (first 7) | The world learns what the Fool is *early*; wonder-tinged dread colors Act II barks everywhere. |
| Death unbound as late as it can be (19th — only Judgement, which needs it, can follow) | The Stillmarsh watched nearly every other region wake first; Old Sallow has opinions. |
| Magician not first | Flick, later: "You went and did all *that* before you ever saw a show? Backwards sort of Fool." |
