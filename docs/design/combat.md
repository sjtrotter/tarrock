# Combat — SSOT

Owns: the player combat kit, enemy design (the Blanks and other families), encounter and
boss-fight philosophy, difficulty modes, and accessibility; the no-harm rule for persons
(§Ordinary people); and the Fool's traversal verbs, water craft, passage and riding
(§Traversal) and the Bindle's unfoldings. Routes,
rivers and travel times belong to [`world.md`](world.md). Trump power *content* (what
each Arcana's Present/Past/Future effects actually do) belongs to
[`arcana.md`](arcana.md) — this doc only covers how Fortune is earned and spent in a
fight. The equip system (staff heads, Rose graftings, respec) belongs to
[`progression.md`](progression.md) — mentioned here only where it touches the moveset.

## Philosophy

Tarrock is **real-time action combat — never turn-based** — readable and deliberate:
Fable's rhythm, not a character-action mash. The game's form is 3D (director ruling,
2026-11-26; `GDD.md` §Theme / Setting / Genre); the 2D form is kept as history, no longer
maintained. The combat rules below were written for the 2D form — oblique top-down,
side-view sequences as punctuation — and do not change inside a side-view sequence. They
stand as the design until their 3D translation, which is **TBD** except where this doc
states it (§Traversal, 3D form; **Open questions**). (Boss docs sometimes
describe an enemy's "rota," "beat," or "bell" — those are telegraphed real-time attack
rhythms the player reads and answers live, not turn-taking.)
Every enemy telegraphs before it commits; every player action
has a clear windup, a clear active frame, and recovery the player can feel. There is no
combo-counter, no style meter, and no button-mash reward loop: pressing more buttons
faster never beats pressing the right button at the right time. Lock-on is available but
optional — outside Focus the game assists target tracking without forcing a hard-lock, so
fights against multiple Blanks stay legible without the player having to hold a stance to
stay alive.

The measure of a good Tarrock fight: a player who has never played it before can *watch*
a skilled player fight and understand what happened. Nothing is hidden in numbers.

## The Bindle: player moveset

The Fool's only weapon is **the Bindle** — a traveler's bundle lashed to a quarterstaff,
unfolded into a fighting staff (and, once the Fool knows the knot, into its
**unfoldings** — see below). One weapon for the whole game keeps the moveset legible
and lets every new Trump and staff head read as a variation on a form the player already
knows, rather than a new weapon to relearn.

| Action | Description |
|---|---|
| **Light string** | Three-hit staff combo, fast and precise. The Fool's default answer to single targets and openings. |
| **Heavy** | Wide crowd sweep — the bundle end drags through the strike, hitting everything in an arc. Answer to groups. |
| **Charged heavy** | Held heavy attack; releases into the **stagger launcher** — the target is lifted off its feet into a brief helpless stagger that opens bonus follow-ups. The opener the launcher always was, without an aerial moveset. |
| **Running attack** | A forward lunge strike, closes distance and interrupts. |

**No aerial moveset (2D form).** In the top-down grammar there is no jump verb and nothing
to attack from mid-air; vertical play belongs to the side-view sequences (see
**Traversal** below). The 3D form has a jump; whether it has any aerial attacks is
**TBD**. The stagger launcher gives the opener a launcher gives — a helpless window and a
follow-up — on the ground plane, where it stays readable.

**Staff heads**, found or bought across the Spread, swap onto the Bindle and lightly
retune this moveset (reach, a different heavy shape, an elemental tag) rather than
replacing it — full detail, list, and acquisition is owned by
[`progression.md`](progression.md).

### Unfoldings

The Bindle unfolds into more than a staff. A traveler's bundle is everything its owner
needs, and the Fool's turns out to hold exactly that: pull the right knot and the sack
cinches into a lantern; pull another and it shrinks to a bobber while the cord pays out
from the staff's tip as a line; and the first knot of all, the one the Fool has known
since the Cliff, opens the whole sack into a hull. These are the Fool's **unfoldings** —
their own few tools, as distinct from a Calling's, which belong to the workplace and stay
there ([`callings.md`](callings.md)). The card carries it: the Fool's bundle is the
provision they already carry without knowing it.

| Unfolding | The knot | What answers it |
|---|---|---|
| **Lantern** | Pull the knot's tail; the sack cinches into a lamp and the staff is its pole — the Fool, for a moment, a small Hermit. The light is the bag itself. | Anything that wants a flame: the dark (the Undervault, wherever it is night here by the sky query (`world.md` §Time), the ground at the Fool's feet on the Dim), unlit wicks and braziers, and whatever a region declares burnable — a dry thicket, a cobweb, a seal of wax. The burnable list is each region's to author and is **TBD** per greybox. |
| **Rod** | The sack shrinks to a bobber; the cord string-ifies off the staff's tip; the Fool fly-casts with the staff itself. | Any water's edge. Fish bite in free water wherever fish live (`world.md` §Living land). Whether water held in a tableau can be fished is **TBD** with that tableau's extent (`world.md` §What the Stall holds). |
| **Coracle** | Known from the start, the one knot the Fool never has to learn. The sack opens into a round, one-person hull; the staff is the paddle. | Any water the Fool can reach: paddle across a lake, cross a river, go upstream against its current (§Traversal, Water). |
| **Float** | The sack becomes a float the Fool rides hands-free; Pip rides on it too. How the knot is learned is **TBD** (lean: learned like the other knots). | Moving water: it drifts wherever the current goes, with no paddle and no way upstream (§Traversal, Water). |
| **Sail** | A learned knot, rigged on the coracle. How the Bindle makes mast and cloth is **TBD** at the prototype. | The real wind (`world.md` §What the Stall holds). A coracle runs downwind only: a round hull has no keel (§Traversal, Water). |
| **Sky-lantern** | A learned knot: the sack becomes a sky-lantern that lifts the Fool. How the Bindle makes it, and how the knot is learned, are **TBD**. | The real wind (`world.md` §What the Stall holds). Capped: it rises to about 200–250 m above where it was launched (the exact cap is **TBD** at the prototype), hangs, then sinks, drifting on the wind all the while. With the Hanged Man's feather-fall (Overturn, Past slot: [`arcana.md`](arcana.md) §XII) the Fool can glide down from it. It never reaches the Cliff ([`world.md`](world.md) §Layout), and the Mirrormarsh refuses it as it refuses every route ([`world.md`](world.md) §Hard and soft gates). |
| Further unfoldings | **TBD.** A pipe is the leading candidate (busking in squares; Renown to Wands by the craft deed, `progression.md` §Renown); one region-specific find is wanted. | |

Rules:

- **Once known, usable anywhere, always.** An unfolding is never gated by place or
  state; the *world* decides what answers it. A lantern lit at noon in the Noonlands is
  simply a lantern lit at noon. Whatever it touches that can take a flame, takes it.
- **Unfoldings are verbs, not growth.** None does combat damage, retunes the moveset, or
  changes a number; [`progression.md`](progression.md)'s three growth vectors stay three.
  A lantern lights and burns what the world says is burnable; it is not a torch attack.
- **A light, never a true light.** The lantern unfolding is a traveler's lamp: it does
  not count for the Mirrormarsh's gate ([`world.md`](world.md) §Hard and soft gates),
  reveals nothing Trump IX reveals ([`arcana.md`](arcana.md) §IX), and on the Dim it
  lights the ground at the Fool's feet and nothing of the way — the Hermit's light stays
  on the next ridge.
- **The staff is always one pull away.** Any attack input, Focus, or a hit taken snaps
  the Bindle back to its fighting form in one motion. Nothing is dropped, and the
  unfolding is one press away again afterwards.
- **Staff heads stay on the stick; unfoldings happen to the sack and the knot.** The
  lantern form still wears its head above the cinched bag.
- **The staff snaps back on the water too.** A hit taken in the coracle or on the float
  drops the Fool into the water (§Traversal, Water).
- **No Arcana hands one over.** An unfolding is knot-craft, not a Trump: the Bindle has
  always been able to do this; the Fool just had not found the knot. The **coracle** is
  innate: known from the first step, never learned. The **sail** is taught by Minors
  ([`characters.md`](characters.md) §The Minors: suit-cultures, sail teachers), never by
  a Major, and never as a Calling's reward ([`callings.md`](callings.md) rule 3). How
  every other knot is learned is **TBD**: the lean is found in the world or shown by a
  Minor, under the same two nevers.
- **There is no spade unfolding.** Finding what is hidden is Pip's (§Pip, Seek) and
  stays his; a Calling's spade is the workplace's.
- The Hermit rhyme — a figure with a lamp on a staff — is deliberate, and licensed for
  one bark on the Dim ([`npc-system.md`](npc-system.md)), not an accident to design
  around.

## Focus (stance and targeting)

Combat maneuvering lives inside a held **Focus** stance (hold the focus input —
OoT-style Z-targeting grammar): the Fool drops into a readable ready-crouch, locks onto a
target when enemies are present, and movement becomes **8-direction strafing around that
target** — the Fool keeps facing the target while circling, backing off, or closing.
Focus is what separates *traveling* from *fighting*:

- **In Focus, the dodge input is directional:** forward or neutral = the dodge roll
  (below); left/right = a strafing side-hop; backward = a backflip. All directional
  dodges share the roll's i-frame rules and can trigger Fool's Chance.
- **Out of Focus, the same input is the plain roll** — a travel dodge, nothing more.
  In the 2D form there is no jump verb: ledge drops are contextual (walk off a marked
  ledge and the Fool drops), and true vertical play lives in the side-view sequences.
  (The 3D form's jump: §Traversal, 3D form.)
- **The grand backflip is the Focus back-dodge**: the backward dodge is performed as a
  high, deliberately *majestic* flip — taller than any other evasion, carrying the Fool
  roughly 1.5 body-widths back, finished with an emphatic landing. It is theater as much
  as evasion (the crouched-jump version is gone with the jump verb; the flourish
  survives here), and a natural candidate for the learned-skill pool below.
- Advanced maneuvers beyond the base roll (the backflip and later additions) may ship
  as **learned skills** rather than defaults — taught in the world (a move teacher or
  similar), not necessarily Trump-granted. Acquisition model: **TBD**, to be settled in
  [`progression.md`](progression.md) before any skill is gated.

## Traversal

Traversal was written for both forms while the game's form was open; the form is 3D
(director ruling, 2026-11-26; `GDD.md` §Theme / Setting / Genre), and the 2D form below
is kept as history. One rule holds in both: **every region and every main quest stays
reachable on foot with the starting kit; traversal verbs buy shortcuts and secrets, never keys.**
Hard gates are only the diegetic few in [`world.md`](world.md) §Hard and soft gates.
Travel is meant to take real time; travel times, speeds and where passage runs are
[`world.md`](world.md)'s (§Travel on the globe). Water, passage, horses, and weather and the body hold in both
forms and follow the two form sections. The Fool's wake is not a verb: it changes no
traversal and plays no part in a fight ([`world.md`](world.md) §The Fool's wake).

### 2D form (the top-down grammar)

The 2D form resolves the old **climb-lite TBD**: there is no climbing verb.

- **Elevation reads on the ground plane.** Terraces, ledges, ramps, and drops are level
  design the player walks — the "climbable but punishing ridges" `world.md` soft-gates by
  are *routes* (longer, more exposed, guarded) rather than a stamina minigame. The
  terrain grammar is unchanged: **true cliffs always refuse** (`art-audio.md` swap rule
  5), and free-climbing was and remains ruled out — it would dissolve every geographic
  gate in `world.md`.
- **Drops are contextual.** Walking off a marked ledge drops the Fool; nothing is
  climbed back up that the level design did not provide a way up for.
- **Scripted climbs stay set-pieces**, not a verb: the Emperor colossus (taught in
  miniature in MQ04) and the Spire ascent are authored sequences — both on the canon list
  of side-view sequences owned by [`world.md`](world.md) §Side-view sequences.
- **Water plays on the ground plane** (§Water below). How a swimmer, a current and the
  wind on a sail read from the top-down camera is **TBD**.

#### Overturn in 2D

The Hanged Man's Trump is the one power whose meaning is tied to the gravity axis; the
effect itself is owned by [`arcana.md`](arcana.md) §XII, and this is only how the 2D
grammar expresses it.

- **Upright feather-fall** (the Past slot's "traversal headline", owned by
  [`arcana.md`](arcana.md) §XII, which states its top-down reading) is a real traversal
  power in an elevation-readable world, and it is what soft-gates the routes `world.md`
  reserves for it.
- **Inside the side-view sequences the Trump is literal and at full strength** — the
  Gallowwood ordeal is where the card lives, and gravity inversion is native there.
- **Outside side-view spaces, the Present slot's gravity bubble is TBD** — see **Open
  questions** below. It is never to be resolved by whatever falls out of an
  implementation; the doc decides first.

### 3D form

Third-person, with real vertical verbs. There is **no stamina bar** for any verb — not
climbing, not swimming, not anything else; the game has no stamina mechanics.

- **Jump and mantle.** A base jump, and an automatic mantle onto any ledge about one to
  one-and-a-half body heights high (the exact height is **TBD** at the prototype).
- **Climbing — the material rule:** *climb what was built or grown; scramble what is
  broken; sheer living rock refuses.*
  - Grip surfaces: carved or ruined masonry, timber, ivy and vines, rope and rigging,
    rubble, the bark of great trees.
  - Natural rock is walkable slope plus the mantle, not a climb.
  - Sheer natural faces, region-edge cliffs, and the Cliff's sides refuse — the true
    cliffs of `art-audio.md` swap rule 5.
  - Bloom's Present vine (`arcana.md` §III) extends climbing at marked surfaces.
  - **No free-climb.** The old reason stands: free-climb dissolves every geographic
    soft-gate in `world.md`.
  - *Under review (2026-11-27):* the director wants free climbing, so the player can
    go anywhere; it is not ruled, and until it is, this rule stands (**Open
    questions**).
- **Swimming.** Surface swimming is a base verb from the start: slow, and no combat in
  water. Diving happens only at marked dive sites (the Mere's, under the ice at its
  spring, is one); breath is short and never grows. The Confluence delta caves stay
  gated — physically underwater until MQ14 finishes the pour and the delta drains
  (`world.md` §Hard and soft gates). The rest of the water kit is §Water.
- **Gliding.** The Hanged Man's feather-fall (Trump XII Overturn, Past slot) is the 3D
  glide; the effect is owned by [`arcana.md`](arcana.md) §XII. The Bindle's air form is
  the **sky-lantern** (§Unfoldings): capped, it lifts the Fool and drifts on the wind,
  and the glide carries on down from it.
- **Scripted climbs stay set-pieces.** The Emperor colossus and the Spire ascent are
  authored sequences; in the 3D form the `world.md` §Side-view sequences list plays as
  authored-camera set-pieces.

### Water (both forms)

Every way onto the water is supported (director ruling, 2026-11-23):

- **Swimming** — surface, slow, from the start (§3D form above). The Fool never drowns.
- **The coracle** — the innate unfolding (§Unfoldings): a one-person hull and a paddle.
  It crosses lakes and goes upstream.
- **The float** — an unfolding: hands-free drift on the current, with Pip riding on it.
- **The sail** — a learned knot rigged on the coracle (§Unfoldings).
- **Boats owned by the world** — ferries, skiffs and paid seats (§Passage below).

Rules:

- **Rivers flow from day one** by real physics on the grown land, and their currents carry
  swimmers, floats and boats alike ([`world.md`](world.md) §Hydrology rule). The only
  water an office holds is its own act's ([`world.md`](world.md) §What the Stall holds);
  for the rivers that is Temperance's eternal pour (`arcana.md` §XIV).
- **Sailing is physically real, with no speed cap.** The real wind decides
  ([`world.md`](world.md) §What the Stall holds). A coracle with a sail runs downwind only, because a round hull
  has no keel; keeled world boats can tack. Whether the Fool can take a world boat's
  helm is **TBD**.
- **A hit on the water drops the Fool into it.** The staff is always one pull away
  (§Unfoldings), so a hit taken in the coracle or on the float, or an attack input there,
  snaps the Bindle back and leaves the Fool swimming. This is the rule working, and it
  must read as deliberate: a clear splash and surface, never a fail state. The Fool never
  drowns, and Pip paddles beside. Whether an unfolding can be made again while swimming is
  **TBD** at the prototype.
- **Pip on the water:** he rides the float and paddles beside a swimming Fool. Where he
  goes while the Fool paddles a one-person coracle is **TBD**.
- **Water never opens a hard gate.** The delta caves stay underwater until MQ14, and the
  Mirrormarsh refuses entry by water as by road ([`world.md`](world.md) §Hard and soft
  gates).

### Passage (both forms)

Before the Chariot, the world will carry the Fool, slowly: ride with a carter, take a
ferry, buy a seat on a boat. A passage takes real time on the clock
([`world.md`](world.md) §Time); people talk and the world goes by. **No passage is ever
faster than the Chariot.**

- **Paid or worked.** A passage is paid in Coins ([`progression.md`](progression.md)
  §Currency, shops, and gear-lite) or worked as a Calling shift aboard, where the crossing
  is the shift ([`callings.md`](callings.md) §Working your passage).
- **Never a key.** Everything a passage reaches is reachable on foot.
- **The Chariot stays the turning point.** MQ07's summonable mount, world-wide Waystation
  fast travel and safe Longroad caravans are unchanged ([`arcana.md`](arcana.md) §VII;
  [`world.md`](world.md) §World-state matrix, `WS_CHARIOT_UNBOUND`).

### Horses (both forms)

Approved 2026-11-23 and written into canon now; **built after the 3D prototype**, which
must first show that the gap between walking and the Chariot is worth filling.

- **Bought or calmed.** Buy a horse at a stable for Coins, or calm one from the wild: a
  slow, quiet approach, with Pip's help, and no stamina here or anywhere. How the
  approach plays is **TBD** at the prototype.
- **Slower than the Chariot mount** ([`arcana.md`](arcana.md) §VII, Triumph).
- **Called, never summoned.** A horse comes when whistled for within range, or is
  collected from a stable. It is never summoned anywhere; that is the Chariot's.
- **Ground-bound.** Rough terrain balks a horse, and a fight spooks it.
- **Knights are the horse-folk** ([`characters.md`](characters.md) §The Courts).
- What Pip does while the Fool rides, and how many horses the Fool can keep, are **TBD**.

### Weather and the body (both forms)

- **Heat and cold do no damage**, and there is no temperature meter (no survival meters,
  ever). Extremes change routes instead: a whiteout hides paths, ice is slick, heat
  shimmer lies. They also change how people treat the Fool (bark pools:
  [`npc-system.md`](npc-system.md), **TBD**). They never take a route away
  ([`world.md`](world.md) §The world underneath).
- **The body answers the local temperature**, as animation only (look, never speed):
  - **Cold:** fogged breath, hunching, rubbing hands, a shiver idle, hands held to a fire.
  - **Heat:** fanning, a brow wipe, a heavy walk.
  - **Weather:** squinting into a blizzard, leaning into a strong wind.
  - **Pip:** in the cold he presses against the Fool's leg and holds a paw up; in the heat
    he pants and seeks shade.
  The clips are listed in the Fool animation manifest
  (`3d-models-inwork/fool-animation-manifest.md`); Pip's wait for a future Pip manifest.

## Defense

- **Dodge roll** — short-range roll with invincibility frames (i-frames) covering the
  commit window. The default escape and reposition tool.
- **Block-step** — a short hop-guard rather than a shield block (the Fool carries no
  shield; the Bindle is used two-handed). Absorbs a hit and repositions slightly, at the
  cost of no counter-window of its own.
- **Fool's Chance** — the skill-expression centerpiece of combat. A dodge timed to the
  final instant before a hit lands triggers Fool's Chance: roughly a 1.5-second
  slow-motion window, during which the Fool moves at normal speed relative to a slowed
  world, **and** the next Present-slot Trump cast is free (no Fortune cost). It rewards
  reading an enemy's telegraph precisely rather than dodging early and often, and it is
  the mechanical bridge between combat and the Pocket Spread — see
  [`progression.md`](progression.md) for what a free Present cast can do at each slot.

Exact i-frame duration and the width of the "perfect" timing window are tuning values,
not design facts, and are expected to move throughout production and post-launch
balance passes.

## Pip

Pip, the Fool's dog, fights alongside the player via a **radial command wheel**:

| Command | Effect |
|---|---|
| **Fetch** | Pip retrieves a dropped or thrown item (a lobbed weapon, a quest object, ammunition) and brings it back to the Fool. |
| **Harry** | Pip pins or distracts one target enemy, holding its attention and briefly reducing its aggression toward the Fool. |
| **Seek** | Pip points toward something hidden nearby — a trap, a secret, a fog-hidden path. Traversal/discovery utility more than a combat command, but shares the wheel. |

Pip cannot die. If reduced to zero health he yelps, retreats out of the fight, shakes it
off, and returns after a short cooldown. This is not a difficulty concession — it is
canon: no person in the Spread can die before `WS_DEATH_UNBOUND` (see
[`world.md`](world.md) §What the Stall holds), and Pip, who was never dealt into the
Spread, never can ([`characters.md`](characters.md) §Pip). Pip's invulnerability needs
no in-fiction excuse after that state fires either; he is simply the one creature the
Reading never intended to lose. Outside an Arcanum's encounter, Pip's commands never
take a person as their target (§Ordinary people).

Out of a fight, Fetch is also a game: the Fool throws a stick and Pip brings it back
([`characters.md`](characters.md) §Pip — Fetch, for play). What Pip does with no command
given is his character's, not this document's (§Pip — At ease, Never far).

## Defeat (the Fool at zero petals)

Owns the player's defeat loop (decided with the director, 2026-07-23). The Fool cannot
die, and the reason is the same one that protects Pip: **no person in the Spread can die
before `WS_DEATH_UNBOUND` — and the Fool, the world's own ending, can be delayed but
never spent even after it.** The Reading protects its last card-turner. Defeat therefore
plays as the world's rule, not a videogame convention:

1. **The fall.** At zero petals the Fool stumbles, goes to one knee, and folds down where
   they stand. No ragdoll, no death sting, no desaturation drama — a body that has been
   told, gently, *not yet*.
2. **Pip's beat.** Pip trots over — matter-of-fact, never performing concern (his canon
   rule holds even here, `characters.md` §Pip) — and licks the Fool's face: a dog solving
   a practical problem, exactly as unbothered as ever. This is the defeat screen. It
   should be allowed to be a little funny every single time.
3. **The fade and the return.** A brief fade over the lick; the Fool wakes at the last
   Waystation rested at, White Rose regrown, Pip already beside them. No currency loss,
   no corpse run, no penalty beyond the walk back (difficulty modes may adjust elsewhere;
   the loop itself never changes).
4. **One voice, rarely.** The Querent may remark on a defeat at most occasionally (a
   rotating low-frequency pool, warm and dry, never scolding). Repeated defeats at the
   same encounter go quiet rather than needling — the game does not rub it in.

Boss-specific defeat barks (e.g. Mortimer's duel) may layer a line per `arcana.md`/quest
scripts, but the loop above is invariant across the whole game. Animation surfaces:
`Defeat_Collapse` and a wake-up rise on the Fool (see the Fool animation manifest), one
`LickFace` interaction clip on Pip's set.

## Fortune in combat

Fortune is the single resource spent by Present-slot Trump powers; its meter size, exact
costs, and out-of-combat earn sources (discovery, daring) are owned by
[`progression.md`](progression.md). In combat specifically, Fortune is earned by:

- **Landing hits** — the baseline trickle, rewarding staying in the fight rather than
  turtling.
- **Fool's Chance** — a disproportionate reward per trigger, since it also grants a free
  cast; this is deliberate, so mastering the parry-dodge is the fastest route to power,
  not a side benefit of playing safe.
- **Discovery mid-encounter** — spotting an ambush before it lands, finding an
  environmental advantage — folded into the same combat-adjacent earn rate rather than
  treated separately.

The combat-side design intent is that a competent player should reach one Present cast
roughly once per sustained fight against a real threat (a Knight, a King, a boss phase),
never so often that casting becomes the whole fight, never so rarely that the Pocket
Spread feels irrelevant in combat.

## Ordinary people (no harm)

**Nobody can be hurt or killed by the Fool** (director rulings, 2026-12-02 to
2026-12-07). The rule covers
**persons**: people and office creatures ([`GLOSSARY.md`](../GLOSSARY.md); the register
is [`characters.md`](characters.md) §Office creatures). It holds before and after
`WS_DEATH_UNBOUND`: a mortal world does not make a Fool who kills.

- **A swing at a person turns aside.** No blow, thrown thing or push of the Fool's hurts
  a person, and outside an Arcanum's encounter Pip's commands never take one as their
  target.
- **No Trump effect lands on a person** outside an Arcanum's encounter. Casting one at
  them is brandishing.
- **Brandishing** (raising the staff at people, or casting at them) makes them cower,
  back off, shout or flee, each by their suit and rank: how each reacts is
  [`npc-system.md`](npc-system.md)'s (§Menace and the watch).
- **Menacing is a deed.** It carries rumour, per-suit Renown and the watch
  ([`npc-system.md`](npc-system.md) §Menace and the watch,
  [`progression.md`](progression.md) §Renown).
- **Theft and breaking things stay** as the player's choices, with Renown costs
  ([`progression.md`](progression.md) §Renown). Cruelty to an animal is a witnessed
  deed with Renown costs too.
- **Generated person-on-person events stay non-violent**
  ([`npc-system.md`](npc-system.md) §Menace and the watch).

**Not breaches.** Four things look like harm and are not:

1. **An Arcanum's encounter.** The Fool's blows, Trump effects and Pip's commands all take
   the office, never the person beneath it or an office creature ([`arcana.md`](arcana.md) design rule 4).
2. **Fog-masks**, before `WS_MOON_UNBOUND`: the staff breaks the mask, and the lost
   person beneath sinks back into the fog unhurt (§Other enemy families).
3. **Blanks** are not persons (§Enemies: the Blanks).
4. **A formal bout or contest** a person has accepted is fought to the touch and hurts
   nobody ([`progression.md`](progression.md) §Renown: winning one is a deed).

Any other swing at a person turns aside.

## Enemies: the Blanks

The standard enemy is the **Blank** — a humanoid soldier-figure with a blank oval face,
one of the casualties of the Stall. Blanks are not literal walking cards: each *bears*
a card whose face went blank — worn as a tabard or heraldic plate carrying its suit and
rank — and the card, not the body, is what the Stall keeps re-arming. The body is a
vessel the card raises, not a person (§Ordinary people); the metaphor stays a metaphor. One base art and animation family carries every suit and rank, keeping the
whole game's enemy roster simple and legible by design, not by budget necessity (see
[`GDD.md`](../GDD.md) §Iteration clause).

**Suit flavors** shape *behavior*:

| Suit | Combat role |
|---|---|
| **Cups** | Fluid skirmishers and ranged lobbers — arcing, evasive, harass at range and reposition. |
| **Swords** | Fast, precise duelists — tight strings, quick punishes, the suit that tests the light string and dodge timing hardest. |
| **Wands** | Reach and fire — polearm-length pokes and flame-tagged attacks that punish standing still. |
| **Coins** | Heavy shielded bruisers — slow, armored, built to be broken through rather than out-traded. |

**Rank** scales *role*, not just stats:

| Rank | Role |
|---|---|
| Two – Ten | Mooks; the printed number on the Blank's back is a simple visual tell of toughness — a Two folds fast, a Ten is a real fight. |
| Page | Scout and alarm-raiser; flees to alert others rather than engaging directly. |
| Knight | Elite duelist; the rank where suit identity is sharpest. |
| Queen | Commander; grants support auras to nearby Blanks (buffs, not summons). |
| King | Roaming mini-boss; a small set piece in its own right, not just a bigger mook. |

Regional skins dress Blanks to match the region they're found in (Bastion Blanks read as
guardsmen, Wheelhouse Blanks read as croupiers, and so on) — cosmetic only; suit and rank
still govern behavior. See [`world.md`](world.md) §Regions for region flavor.

**A defeated Blank slumps and fades while the card it bore flutters free — drifting off
to raise a new bearer elsewhere later** —
the Stall holds the card, and nothing ends that hold before `WS_DEATH_UNBOUND`. This is
presented as a visible, storybook-melancholy effect (a body relieved of duty and a card
still on the clock — never gore, never a "death" animation), not hidden. After
`WS_DEATH_UNBOUND` fires, Death's Trump grants the means to end the *card itself*, which
is what ending a Blank permanently means; the mechanical detail of that Trump is owned
by [`arcana.md`](arcana.md).

## Other enemy families

Two smaller enemy families exist outside the Blanks, both tied to specific regions and
world-states — see [`world.md`](world.md) for the regions themselves:

- **Beasts** — the wildlife of the Maw and other wild spaces: real beasts, living as
  `world.md` §Living land says. Before `WS_STRENGTH_UNBOUND`, predators, boar, bulls and
  mothers with young fight the Fool, and most beasts flee; once it fires, no beast
  attacks the Fool first, and prey lets the Fool near. They are not persons, though
  cruelty to one is a deed (§Ordinary people). Whether and how the Fool hunts is **TBD**
  (`world.md` §Living land).
- **Fog-masks** — the "monsters" of the Mirrormarsh. Revealed as lost people wearing the
  fog's illusions once `WS_MOON_UNBOUND` fires, at which point they lose their ambush
  advantage world-wide. Before that state, they read and fight as their masks, not as
  the people beneath — the reveal is a world-state event, not a combat-time twist. Until
  then the Fool's blows land on the mask, never the person (§Ordinary people).

Both families are intentionally small rosters, reskinned by region, for the same reason
as the Blanks: craft and legibility, not budget (see [`GDD.md`](../GDD.md) §Iteration
clause). The Fog-masks have one or two art families; how many the beasts need follows
the species list (`world.md` §Living land, **TBD**).

## Boss philosophy

Every one of the 21 Arcana fights is a handcrafted set piece built on **arena + gimmick +
character**: a bespoke space that itself expresses the card's meaning, one central
mechanical idea unique to that fight, and a boss who is a person (or the ghost of an
office) rather than a stat block. Some Arcana are not "fights" in the conventional sense
at all — a chase, an ordeal, a choice that can only be "won" by choosing correctly. Which
of these each Arcana is, and the full breakdown of arena/gimmick/character per card, is
owned by [`arcana.md`](arcana.md).

**Why this philosophy (it's craft, not economy):** arena + gimmick + character moves a
fight's identity from *animation quantity* to *idea quality* — the fights players
remember from any era are remembered for their one idea, not their move-count. Every
Arcana is a fully bespoke character (unique design, silhouette, and animation set — see
[`GDD.md`](../GDD.md) §Iteration clause and `arcana.md` design rule 7); the discipline
of one central mechanical idea per fight is what keeps 21 bespoke bosses *coherent* and
gives each one room to be iterated to polish. "Some Arcana are not fights" is likewise
a design position, not a cost dodge: a card whose meaning is patience or perspective is
betrayed by a health bar. The 21 Arcana are the product; this philosophy is how each of
them gets to be somebody's favorite.

## Encounter philosophy

- **Fixed difficulty bands, no level scaling.** Regions are tuned to a fixed band (see
  [`world.md`](world.md) §Intended difficulty bands); the player's own skill and Pocket
  Spread carry them into "too-early" regions, not a level number.
- **Readable telegraphs everywhere**, mooks and bosses alike — an enemy that hits without
  a tell is a bug, not a difficulty knob.
- **Few but meaningful ambient encounters.** Tarrock does not fill the map with a
  Blank camp every fifty meters; open-world padding is treated as a cost, not content.
  An ambient encounter exists because a spot in the world earns one (a toll-fort, a
  hunting ground, a haunted crossing), not to fill space between quest markers.

## Difficulty modes

| Mode | Intent |
|---|---|
| **Story** | Combat is a vehicle for narrative; reduced damage taken, generous timing windows, Fortune earns faster. For players here for the world and the story. |
| **Journey** (default) | The tuned experience — readable, deliberate, occasionally punishing against Knights, Kings, and bosses. |
| **Trial** | Tightened timing windows and telegraphs, reduced Fortune income, no damage reduction. For players who want the Fool's Chance mastery curve at its sharpest. |

Whether Trial adds any mechanic beyond tighter numbers (a permadeath option, a
scoring/rank layer) is **TBD** — a decision for closer to the combat-prototype milestone
(M1), not the docs phase.

## Accessibility

- Full input remapping.
- Hold/toggle options for held inputs (block-step, charged heavy, sprint, Focus, the Pip
  command wheel).
- A **Fool's Chance timing-window slider**, independent of difficulty mode — a player on
  Story or Journey can widen the perfect-dodge window without changing anything else
  about combat balance.
- Screen-shake and screen-flash toggles, given how central slow-motion and flash-forward
  feedback (Fool's Chance, charged-heavy releases) are to combat feel.

Further accessibility scope (colorblind palettes for enemy tells, subtitle/caption
detail for combat barks) is owned jointly with [`art-audio.md`](art-audio.md) — not
restated here.

## Open questions (TBD)

- **Overturn's gravity bubble outside side-view spaces.** The Present slot inverts gravity
  in a bubble (`arcana.md` §XII); inside the side-view sequences that is literal and
  needs no reinterpretation, but on the top-down ground plane "invert gravity" has no
  self-evident meaning. Candidate readings (a suspend/hold field, a reversed-pull zone
  that drags enemies to its center, a lift that sets up the stagger launcher's window)
  are **undecided**. It is resolved here, in this doc — never by whatever an
  implementation happens to do first. Until it is decided, no code implements the Present
  slot of Overturn outside a side-view sequence. This is the 2D form's question (history);
  the bubble's reading in the 3D form is **TBD** with the rest of the kit.
- **Whether Trial mode adds any mechanic beyond tighter numbers** — see
  **Difficulty modes** above; a decision for the combat-prototype milestone.
- **The learned-skill acquisition model** — see **Focus**; settled in
  [`progression.md`](progression.md) before any skill is gated.
- **3D form: does the Bindle get any air form?** **Answered (director ruling,
  2026-11-27):** the sky-lantern, capped, with feather-fall's glide down from it
  (§Unfoldings; §Traversal, 3D form). Still **TBD**: how its knot is learned; and, at
  the prototype, its exact cap, where Pip goes while the Fool is aloft, and what a hit
  or the staff's snap-back does in the air (§Unfoldings rules).
- **3D form: free climbing (under review, 2026-11-27).** The director wants free
  climbing, so the player can actually go anywhere. It is not ruled; until it is, the
  material rule stands as written (§Traversal, 3D form).
- **3D form: mantle height and aerial attacks.** The mantle's exact height (about one to
  one-and-a-half body heights) is set at the prototype; whether the jump carries any
  aerial attacks is undecided.
- **3D form: how the rest of the combat kit translates** — Focus strafing, the dodge
  family, and the stagger launcher are written for the 2D form; their 3D reading is
  undecided.
- **Everything a player might try with the Bindle** (§Unfoldings). The director wants to
  think through everything a player might expect the Bindle to do, and to support as much
  of it as possible — possibly crafting in the manner of *Tears of the Kingdom*; where
  that would sit is unknown. A note only (2026-11-23): nothing is designed yet.
- **The water and riding TBDs** (§Traversal): how the float is learned; how the sail
  rigs; whether the Fool can helm a world boat; unfolding again while swimming; where Pip
  goes in a one-person coracle and while the Fool rides; how calming a wild horse plays;
  how many horses the Fool keeps; how water reads in the 2D form.
