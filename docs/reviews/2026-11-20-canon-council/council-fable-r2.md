SEAT: Claude Fable 5.2 — round 2

Read against the working tree on `docs/consistency-fixes` (da5e4ed plus the uncommitted docs diff). Paths are under `docs/`. I checked every line I cite.

Three corrections to my own round 1, before anything else:

1. **Q4 (sky) was wrong on the evidence.** I said four scripts keep a bound region's sky after the Sun and generalised that to every bound region. I did not check the other scripts. Four hold their sky (MQ02:51, MQ05:48, MQ09:47, MQ17:362). Eight let the Sun's day in while their own Arcanum is still bound (MQ13:49, MQ04:53, MQ16:53, MQ10:52, MQ20:70, MQ03:377, MQ18:221, and MQ15:52 for the sky at the pit's mouth). Opus's rule ("the day everywhere; a sky that is an Arcanum's office holds") fits all twelve. I withdraw mine.
2. **Q1 recital count.** 57 reachable cells, not my 58. I missed that the Moon cannot be first.
3. **Q12 (true light).** My "slotted and cast" answer leaned on the Q4 rule I have just withdrawn. I move to ownership (see R5).

---

## R1. The Spread as a wrapping globe

**RECOMMENDATION:** Make the world round in canon now, in three sentences that stay true whether or not the engine ever builds a sphere. Build a seamless wheel that wraps around and curves away at the horizon. Put the true small planet behind a short two-greybox spike, because at Tarrock's content scale a walkable wrapping sphere is a toy planet with a ground horizon of about 70 metres, and whether that looks like Tarrock is a call only the director's eye can make.

**WHY:**

### (a) Can a globe be canon?

Yes. Taking the four tests in turn:

- **The twist.** Untouched. A globe is defensible from the card: the oldest painted World cards (Visconti-Sforza) show an orb held aloft with a walled land inside it, and the wreath-dancer is the later Marseille and Rider–Waite image. Tarrock can hold both: the orb is the world, the wreath is the Axis. A round world also draws the Stall as geography. A place you can walk around for ever has no end, and the canon keeps saying so already: MQ10 is titled "Round and Round", the Charioteer says "the road goes round" (MQ07:276), and the Dancer says "Round, and round, and round. It holds the world up" (MQ21:179-181). The only edge in such a world is the one the Fool came over.
- **The Axis as centre.** It becomes the pole, the still point the world turns on, and the name turns literal. MQ21:514-520 already describes the view from it as the whole Spread "below and around", every region turned toward "the one still point they have circled".
- **The Cliff as outside the Reading.** Keep it where world.md:11 puts it, off the south-east rim, but as a shard hanging above the cloud, not a place on the globe. Canon is nearly there: "an island in a sea of cloud… sealed from the Spread by sheer drop on every side" (world.md:131-133); "off the edge of the Spread, where the cards don't quite reach" (MQ00:142-143). This also carries the round-1 cosmology (the Cliff is the piece no Shuffle gathers), and it keeps the built Unity Cliff valid in every option below, because the Cliff is flat and off the globe.
- **The map as a spread.** It stays as the Almanack's drawing: a spread is how a world looks when it is read. The wheel of cards is the globe seen from above its pole, and MQ00:294-296 already describes exactly that view ("a wheel of regions around one still, silver point at the very centre"). One guard: art-audio.md:194 keeps "cards on a table" as UI. The director's standing art direction is against flat or card-looking worlds, so the globe itself must be lit and solid, never papercraft.

What strains is "visible from everywhere" (the Axis at world.md:42; the Spire's fall at world.md:228). See (c).

**Smallest coherent version**, for world.md §The Spread:

> The world is round. The Spread is the land on it: one continent, a wheel of 21 regions around the Axis, the point the world turns on. Past the rim is open sea under a deck of cloud, where no card was ever laid; the Cliff hangs above that cloud off the dawn-side rim, outside the Reading.

Nothing else in canon has to move for those sentences to be true.

### (b) Does a stalled sun give every region its hour from geography alone?

No, not alone. It holds as a default, and it is better than I expected.

I tested it by nailing the sun over the Noonlands and reading each rim region's hour from its position on the diagram at world.md:17-30. Later hours run anticlockwise (north, then west), which is the only direction that agrees with world.md:32-36.

| Region (bearing) | Hour geography gives | What canon says | Result |
|---|---|---|---|
| Noonlands | 12:00 | noon (world.md:263) | fits |
| Assize | 13:30 | "PERPETUAL GREY" (MQ11 slugs) | neutral |
| Bastion | 15:00 | gong-hours (MQ04 slugs) | neutral |
| Spire | 16:45 | overcast, lightning (MQ16 slugs) | neutral |
| Dim | 18:30 | dusk (world.md:263) | fits |
| Gallowwood | 20:00 | "EVENING (STALLED)" (MQ12:37) | fits |
| Mirrormarsh | 22:00 | night (MQ18 slugs) | fits |
| Mere | 23:30 | night (world.md:264) | fits |
| Veil (on the Longroad, south-west) | about midnight | moonlit mist (world.md:264) | fits |
| Stillmarsh | 01:15 | "TIMELESS DUSK" (MQ13:36) | breaks |
| Confluence | 03:00 | "DAY" (MQ14:34) | breaks |
| Maw | 04:30 | "DAY" (MQ08:37) | breaks |
| Chantry | 06:00 | "one unmoving angle of afternoon" (MQ05:44) | breaks |
| Divide | 07:30 | "DAY" (MQ06:40); palette "dusk lavender" | fits as morning |
| Bower | 09:00 | "ENDLESS AFTERNOON" (MQ03:38) | breaks |
| Prestige | 10:30 | "DUSK" at the gate, "NIGHT" in the tents (MQ01:37) | breaks |
| Hollows, Axis (at the pole) | sun on the horizon, no hour | "LOW LIGHT" (MQ20:57), "TIMELESS" (MQ21 slugs) | fits |

Three more things fit that nobody planned:

- world.md:36 already calls the Fool's entry point "dawn-side", and MQ00 opens at dawn.
- The nailed moon (Veil, Mirrormarsh) and the one star (Mere) all sit on the night side, opposite the sun, where a full moon belongs.
- world.md:32 already files the Magician and the Empress under "morning", so MQ01's dusk and MQ03's afternoon sit oddly with world.md's own compass today.

What breaks:

1. **Six regions' assumed light**, listed above. Under strict geography the whole southern arc is dark before the Sun is unbound.
2. **Four scripts say the hour is the Arcanum's doing, not the sun's.** MQ09:29 is explicit: "the Dim's dusk is the Hermit's own doing, not the Sun's". So are MQ02:51, MQ05:48 and MQ17:362.
3. **"One global clock" (world.md:271-275) becomes false.** On a round world a region's sun-time after the Sun's unbinding is the clock plus a fixed offset by bearing, and it is always night somewhere. npc-system.md:118 already has schedules read the sun and not the clock, so that survives.
4. **MQ19 becomes "the first turning".** The Noonlands gets the first sunset while the night side gets its first dawn in the same minute. That is a richer montage and more authoring (MQ19:628 already flags the budget). It also removes Sol's clock-jump problem, because the turn starts from wherever each place stands.

**My reading:** geography gives each region its hour; an Arcanum whose office is a sky may hold a different one over its own ground. That keeps the four scripts true and tells us what to do with the six breaks:

- Name the Stillmarsh's timeless dusk as Death's and the Prestige's showtime dusk as the Magician's staged evening. Both are defensible from the cards.
- Relight the Bower, the Confluence and the Maw by position (endless morning; the small hours; before dawn). None of the three has an office claim on its hour.
- Decide the Chantry: move its held light to dawn, or name the afternoon as the Hierophant's (MQ05:48 already treats it that way).

A globe is not required for any of this. A flat wheel can declare itself a clock face. What the globe adds is the reason, and the best reading of `WS_SUN_UNBOUND` the game could have: the world begins to turn, and the Dancer has been the one thing that never stopped.

Two things follow that I would keep whatever the engine builds:

- **The Longroad becomes a walk round the clock.** In a stalled world you travel to an hour instead of waiting for it.
- **MQ00 can teach it in miniature.** Its sluglines already walk from dawn to dusk across the plateau (MQ00:47, :125, :189, :214, :269). Today that contradicts world.md:262, which stalls every region's light. It stops contradicting it if the Cliff's light is tied to where the Fool stands, which is the displacement rule art-audio.md:128-134 already uses for grass and cloth.

### (c) Where things are

- **The Axis** is the pole. It should stand high (MQ21:599 has the Fool "walk back down the Axis"). On a sphere nothing on the ground at the pole can be seen from the rim, so its mark belongs in the sky: a still silver eye that stands higher the nearer you are. That doubles as navigation. The telescope-makers live "at the edge of the Axis approach" (SQ-AXIS-01:16), so they still work.
- **The Longroad** is a circle around the pole. The Hollows are the inner ring.
- **The Cliff** hangs above the cloud off the dawn-side rim. The leap is a fall onto the world and still lands at the Prestige crossroads. I considered the far pole for it (Fool at one end of the axis, World at the other, which is card-neat) and do not recommend it: it needs the far side built and it moves the leap.
- **The Undervault** is inside the globe. It stays "the only region with no sky" (world.md:44).
- **"The world's edge"** is the rim of the Spread, which is the edge of the Reading. The globe has none. The southern sea (world.md:68) and the Divide's "far grey line of sea" (MQ06:50) are the same encircling water.
- **The Spire's skyline.** On a true small sphere it is visible for a few hundred metres, not "from everywhere". MQ16:53-55 has the undertown navigate by its notch on the horizon, which survives. world.md:228 does not, unless the storm-light carries the news.

### (d) Production and engine reality

Start with the arithmetic. Twenty-one regions at human scale is roughly 15–30 km² of ground. A sphere with that much surface has a radius of 1.1–1.5 km. At that size:

- the horizon from standing height is 60–70 m (about 300 m from a 30 m hill);
- "wheat to the horizon" (world.md:148) is 70 metres of wheat;
- the mount circles the world in about ten minutes.

A bigger sphere means either an ocean nobody can cross or ground the team cannot fill. So the true globe is a deliberate look (The Little Prince, Mario Galaxy), not a neutral technical choice, and it trades away the long views that the Colossus influence wants (GDD:94-97).

| Option | What the player gets | Unity | Godot 4 | Pipeline and the 16 GB machine |
|---|---|---|---|---|
| **G1. Round in canon only** | The world is round in the telling, the skydive and the map | no cost | no cost | none |
| **G2. Seamless wheel, bent by shader, wrapping round the rim (lean)** | No loading between regions; walk the rim or the Longroad and come back round; a curved horizon; hours by bearing | Standard Terrain, navmesh, character controller and Cinemachine all still apply. Every material needs the vertex bend, including the terrain shader (verify in the spike) | Standard flat physics and nav; the Terrain3D add-on; every material becomes a shader material with the bend; move off `gl_compatibility` (technical.md:54) | Flat tools, so agents and Blender work as now. The apparent radius is an art dial and can differ by region. No floating origin if the wheel stays within about 4 km of the centre |
| **G3. True small planet** | All of G2, plus a real terminator sweeping the land, a sun you can outrun, one unbroken surface | Unity Terrain cannot wrap a sphere. The built-in character controller is upright-only, so the existing motor is rewritten. Nav is baked as rotated patches with links. Cinemachine has a world-up override | The character body has a settable up direction and areas have point gravity, which helps. No terrain tool. Nav needs one map per "up" | Nothing standard applies: mesh terrain in patches, custom scatter and paint tools, every camera and cutscene in local up. The short horizon is kind to memory. Editor work on a tilted world is slow. A fixed sun gives the held hours free and forbids any hour geography does not give, except by local sky volumes |
| **G4. Region scenes on a globe map** | A globe to look at; discrete regions to play | cheapest | what technical.md's "scene switching" row already does | least open; the fallback |

I reject a wrap-around rectangle outright. That shape is a torus, a torus has no centre, and so it cannot have an Axis.

**Weighing it against "as open world as possible".** Most of the openness is bought by things cheaper than a sphere:

- no loading screens between regions;
- no walls at region borders;
- the rim open to the sea;
- the wheel wrapping (it already does: world.md:48-50 closes the rim into a ring);
- the two hard gates softened into encounter gates (R2).

The sphere adds real wonder on top, at several times the world-building cost, and it removes both engines' terrain tools.

**The spike.** Build the same slice twice: the Cliff drop, the Prestige crossroads, and a stretch of Longroad with the Chariot at speed. Once as a 1.5 km sphere, once as a bent wheel at the same apparent radius. The director looks at both and picks. The three canon sentences in (a) are true under either.

### (e) Knock-on effects

- **Traversal and the mount.** A small world shrinks distance, so Triumph's "traversal headline" (arcana.md:216) matters less. Region size stays the lever (GDD:88).
- **Fast travel.** The rule is unchanged (progression.md:140-145). On a wrapping world there are two ways round to anywhere.
- **Overturn.** On a true planet "down" already differs everywhere, which takes some strangeness from the Gallowwood (world.md:171). Its wrongness would have to be local: down pointing at the sky. On the bent wheel nothing changes. All three slots go literal either way.
- **Weather.** After the Tower, storms can travel round the wheel and stop at a still-bound border (R2). "Weather never touches" the Axis (world.md:43) holds.
- **"Axis always open."** Holds. In a seamless world the Hollows ring must not wall the ungated road (world.md:55-56), so that road becomes a causeway over the terraces. Seamlessness also forces every gate to have a physical form. The Mirrormarsh loop has one. The Hollows need one (R2).
- **Round-1 Q4.** A single physical sun makes "every bound region keeps its sky" unaffordable: a patchwork of skies on a 70 m horizon. It makes "a few office skies" a strong image instead: a bowl of night over the Mere, seen from the Stillmarsh shore at noon.
- **Round-1 Q5.** The world's shape has to be decided before the engine. See R5.

**OPTIONS:** G1 alone; **G1 + G2 (lean)**; G3 if the spike wins the director over; G4 as fallback.

**DISAGREE:**
- With the lead: geography alone does not hold. Six scripts and four explicit office statements stand against it. It holds as a default with named exceptions.
- With the director: a literal wrapping sphere at this content scale is a toy planet. Worth a spike, not a decree.
- With my round 1: I wrote that a seamless world cannot show per-region held hours. A nailed sun over a round world shows most of them for nothing.

---

## R2. Latent unlocks

**RECOMMENDATION:** Adopt it as a rule, name it with the tarot word **crossed**, keep it rare, and never store it. An unbinding fires at once and for good. One of its *showings* may be crossed by an Arcanum still bound; the crossing ends, whole, the moment that Arcanum is unbound. Every crossing needs five things: a named holder, something visible that is being held, an Almanack line, one bark pool for the waiting, and an authored arrival.

**WHY:**

**It is already how the game works.** The director has named a rule the docs follow without stating:

- MQ17:486-490: the stars "are *there*, in the world-state, waiting on the Sun".
- MQ02:51-55: the Veil's moon stays nailed after the Sun; a few stars prick in if the Star is unbound.
- MQ09:187-190: the Star's sky does not reach the Dim until the Hermit is unbound.
- MQ06:54-56: new wedding bells ring far off after the Hierophant, and "neither town here answers them".
- progression.md:127: the Rose does not regrow in a still-bound region.
- art-audio.md:120-127: a bound region has no wind, no weather and no drift.

**The word.** In a Celtic Cross the second card is laid across the first and read as "what crosses you". The map already shows bound regions as face-down cards (art-audio.md:194). A crossed showing is a face-up card with a face-down one laid over it.

**Two kinds of crossing:**

- **By medium.** The showing needs a phenomenon another Arcanum holds. Stars need a night.
- **By place.** A world-wide ambient effect does not show inside a region that is still bound. This is art-audio's rule already. Mechanical grants are never crossed: the Trump, neutral beasts, prices, fast travel, visible doors, crafting.

| Showing | Crossed by | Verdict |
|---|---|---|
| The Star's stars | No night (the Sun) | Keep. This is the template (world.md:229) |
| The Star's stars over the Dim | The Hermit's lid of dusk | Already written three ways (MQ09:187, :431, :435). State it in world.md's rows |
| The Sun's day | The office skies: Veil (II), Chantry (V), Dim (IX), Mere (XVII) | Yes. This is the answer to the round-1 Q4 split |
| The Moon and the Sun | — | The gate is not a crossing: the true light is carried ("the sun on your shoulders", MQ18:213). Optional and new: the moon needs a night to rise in, so nights are moonless until the Moon is unbound, and before the Sun the only moon is the nailed one. Small: a sky state and two barks |
| Seasons | The region's own Arcanum (place) | Death owns them. They show only in woken regions. A seasonal *harvest* needs Death and the Sun together, which settles callings.md:121 |
| Temperance and the seasons | — | No. Temperance tempers; it does not turn the year. Its headline (the delta draining) is strong and immediate. One sequence bark at most |
| Judgement's goodbyes | Death | Keep the hard gate (below) |
| The Tower's storms | Each bound region (place) | Yes, by the existing weather rule. A storm front stopped dead along a bound border is a good image, better on a round world |
| Weddings (V), petty crime (IV), dreaming barks (II) | Each bound region (place) | Already implied by the tableau rule (npc-system.md:120-124). Say it once |

**Death and Judgement.** Could the hard gate become a crossing? It could: the Herald calls, the dead rise and wait at their graves, and Death's unbinding lets them go. That is card-true (reversed Judgement is the call unheard) and it would remove one of the game's two encounter gates. I still lean no, for three reasons:

1. MQ20 is built as "always confessed" (MQ20:40-50). An unconfessed version is the most expensive rewrite in the main line, and three Hollows side quests follow it.
2. It splits "every goodbye in the game arrives at once" across two quests.
3. The gate is itself card meaning: XX follows XIII. It also gives the player a reason to go to the Stillmarsh that is not the Querent nagging.

A smaller move serves the open world: open the Hollows' ground and keep the encounter shut. The terraces can be walked, Yew Halloway tends them, and the Herald cannot be woken while nothing can leave. MQ20 keeps its baseline.

**Guard rail.** Every unbinding keeps one headline that is never crossed and shows at home at once. The Sun may be the player's first card (MQ19's introduction says so); its sunset must never be invisible. An invisible reward reads as a bug.

**How the player learns a crossing exists:**

1. The freed Arcanum says so at the handover, in a line.
2. The Almanack's Reading page shows the turned card with a face-down card laid across it and a plain phrase: "waiting on a night". It names the phenomenon, not the holder, so it spoils nothing.
3. The held thing is visible in the world: the nailed moon, the Dim's lid, the storm front at the border, a seam of stars at the edge of a held night.
4. Rumour barks in regions that cannot see it, on the existing rumour system (npc-system.md §rumor propagation), keyed on "A unbound and B not".
5. Never a quest marker.

**Technical shape.** A crossing is derived (A and not B), never a flag, so "a `WS_*` flag can never be un-fired" is untouched and no new flags are needed. world.md gains a short Crossings table under §Interaction rules. Each crossing gets a world-state transition test, which CLAUDE.md already makes mandatory.

**Does it replace the Q4 split?** Yes. The split was "bound regions keep their sky" against "a global Sun". Under this rule both are true in their place: the Sun frees the day everywhere, and an Arcanum whose office is a sky holds it over its own ground.

**With R1(b).** On a round world a crossing by medium becomes a place you can go and look. Unbind the Star first and the stars are back at once over the night side; the day side hears rumours. Unbind the Sun and the night comes round carrying them. The office skies become objects seen from outside.

**OPTIONS (the light rule):**
- **(a, lean)** The day everywhere; the office skies hold. This is what twelve scripts say.
- (b) Every bound region holds its hour. My round-1 answer. Eight script edits, and it hides the flagship world change from anyone who unbinds the Sun early.
- (c) No region holds. Sol's answer. Four script edits and a new clue for the Priestess's second task.

**DISAGREE:**
- With the director's idea taken as a default. As a seasoning it is right. As the general case it would make rewards invisible.
- With the brief's Temperance candidate.
- With my own round-1 Q4.

---

## R3. Fight-or-yield encounters

**RECOMMENDATION:** Do not give every Arcanum two paths. Adopt one rule instead: **the Bindle may always be raised, and the card decides what answers.** That sorts the twenty into three classes:

- **Three with two full paths:** the Priestess and the Star (both exist) and the Lovers (new).
- **Six where the same arena can be won without landing a blow on a person:** Magician, Hierophant, Wheel, Justice, Temperance, Moon. Each costs a second way of counting progress, not a second encounter.
- **Eleven single-path by the card's own reason:** three that cannot be fought at all (Strength, Hermit, Hanged Man) and eight that can only be earned (Empress, Emperor, Chariot, Death, Devil, Tower, Sun, Judgement).

**One principle about "acquiesce".** In this game, yielding *to an office* is the Stall. Sitting down to the Empress's table, falling in with the Chariot's march, signing all three of the Devil's clauses, staying comfortable beside the Hanged Man: these are all available, and none of them unbinds anyone. The Callings and the Refusal are the playable forms of it (GDD:44-46; MQ21:845-846). So a peaceful path has to be release by the card's own virtue. It can never be submission.

**The commit, without a menu.** Two physical acts, the same everywhere:

- **Bindle up:** the first blow landed on the Arcanum.
- **Bindle down:** hold to plant it, then do the card's own act.

MQ13:414 and MQ21:215 already work this way ("the fight begins on the Fool's input, and not before"). Several scripts commit through a dialogue line instead (MQ03:296, MQ16:307, MQ08:316).

The glossary's "In position / Reversed" entry already says a bound Arcanum is its card reversed. That is the test I used for each row: the fight and the peace must both turn the reversed card upright.

### (a) The table

| # | Card | Fight path | Peace path, or why single | Physical commit | Outcome difference | Card defence |
|---|---|---|---|---|---|---|
| I | Magician | The shell-game duel through both stage phases (canon) | **The volunteer** (proposal). He calls for one (MQ01:285). Stand on the mark, ground the Bindle, and point out the true Bataleur three times. The trick reaches the finale it has never reached and he takes his bow. A wrong call still bursts a decoy into a stagehand Blank | Step onto the chalk mark and plant the Bindle, or strike any Bataleur | None. One bow line | Upright: skill completed before an attentive eye. The fight exposes the trick. Same test both ways: the wilting rose |
| II | High Priestess | The shadow duel (canon), earned by a false account, or by drawing the staff between the pillars ("honest players never draw their staff", arcana.md:105) | The three tasks done and reported honestly (canon) | The account is spoken. This is the one place a spoken choice is the act itself. Raising the Bindle also counts as the lie | None. An optional acknowledgment line (MQ02's open question) | Upright: stillness and kept knowledge. Reversed: secrets misused |
| III | Empress | The Pruning (canon) | Single. Sitting to be fed is always possible and changes nothing. Take the peach and she is briefly, terribly happy | The first cut on a crown-rose, replacing the dialogue line (MQ03:296) | — | Reversed Empress smothers. You cannot be mothered out of it. The cut is the kindness, and she thanks you between phases |
| IV | Emperor | The colossus climb and four Edicts (canon) | Single. The lawful road exists and goes nowhere: the Writ buys an audience, not an amendment | The first handhold on the statue | — (the honest or skipped Writ stays NPC-level) | Reversed Emperor is law that cannot amend. A petition to it is filed for ever. The Edicts are stone, not a person |
| V | Hierophant | Sabotage the pipes; strike him in the off-beats (canon) | **The wrong note** (same arena). In each off-beat window strike a bell or a pipe instead of him. Each rung note counts the same toward breaking the hymn | What you hit in the window | If he was never struck, Bede conducts the first new peal himself | Upright: a teacher who can still be taught. Reversed: dogma broken from outside |
| VI | Lovers | Separate them and strike. Three cracks and they are beaten to their knees (see b) | **The witness.** Separate them and do not strike. Being apart is what cracks them, not being hurt | The first blow on a separated Betrothed, or none | The branch flag follows whose plea is honoured, not the path. One line of Elsbeth's differs | Marseille: Cupid's dart forces the choice. Rider–Waite: the angel presides. A wedding needs a witness, and they have refused one for 300 years (MQ06:363) |
| VII | Chariot | Fight forward along the roofs to the driver (canon) | Single, and its end is already the open hand: the blow "changes nothing" (MQ07:277-281) and the reins finish it | The leap from the gate-arm; then the grip on the reins | — | Reversed Chariot is drive without direction. It stops only when someone takes control |
| VIII | Strength | None that unbinds. Strike the lion and its panic spikes; three strikes and Maud takes the jaws back. Remove the disabled strike input (MQ08:337): the game cannot call attacking "the mistake" (arcana.md:230) and also forbid it | Hold the jaws; calm (canon) | Hands beside hers | — | Inner strength over brute force. She has spent 300 years sparing the lion and would step between |
| IX | Hermit | None. Strike at the fire and the light is on the next ridge, two cups left steaming | The Long Chase (canon) | Following | — | The Hermit withdraws. You cannot fight someone whose office is not being there |
| X | Wheel | Smash the brake-shoes (canon) | **Let it ride** (same arena). Calamity zones damage brake-shoes too. A clear with no blow of your own is possible and noticed | Emergent: whose blows broke the shoes | One line | Upright: accept the turn. Reversed: resist it. "Fair and random are not enemies" (arcana.md:272) |
| XI | Justice | Fill the scales, stagger her before the bell, dump them (canon) | **Take the verdict** (same arena). Deal only what you can bear, then stand in the pour with the Bindle planted. Three pours accepted, and she can finally render one | Brace under the bell, or stagger her | The verdict scene's first line | Reversed Justice is no accountability. Accepting the consequence of your own blows restores it. This also answers "what accumulates toward victory" with two stated measures |
| XII | Hanged Man | None. Strike him and he swings back, delighted | The ordeal (canon). Answer "Comfortable?" with the body: hold on, or let go | Hanging, then holding or releasing | Which delighted line plays | He "cannot be beaten, only joined" (MQ12 introduction) |
| XIII | Death | The pure duel (canon) | Single. He sits and waits as long as you like. Sitting with him is allowed and ends nothing | The salute: the fight begins on the Fool's first input (MQ13:414) | — | "An ending must be earned" (arcana.md:341). Peace here would betray the keystone |
| XIV | Temperance | Redirect the pours; strike her in the windows (canon) | **Temper it through** (same arena). Keep redirecting until the two cups balance. The mixture is finished and she falters, never struck | Emergent: no blow lands on her | One line | The peaceful path *is* the card: patience and the middle way. The fight is its haste |
| XV | Devil | Sign none to three clauses, then fight him and every clause you signed (canon, with round 1's replacement for the borrow clause) | Single. The choice lives at the desk. Signing all three is acquiescence, and it is not peace | Hold to sign with the quill; release lifts the pen | The clause effects only | The chains on the card hang loose and nobody lifts them for you |
| XVI | Tower | The ascent, then the short summit duel (canon) | Single. He asks to be made to let go ("Try. Please.", MQ16:302) | The first blow at the summit, replacing the dialogue commit (MQ16:307) | — | The Tower is the blow that cannot be softened. Gentleness is the delay he has practised for 300 years. A "hold it up with him" path would copy Strength |
| XVII | Star | Attack her. She does not resist, the Trump comes, and the Mere is dimmer for ever (canon) | The vigil (canon) | The first raise is a warning; a second, held strike commits (round 1) | The dimmer Mere. Give it its own row, `WS_MERE_DIMMED` | Hope cannot be taken by force without dimming it |
| XVIII | Moon | Beat the Anti-Fool down to its last quarter; Pip's howl (canon, with round 1's trigger) | **Call the dog** (same arena). The reflection is only as violent as you are: lower the Bindle and it lowers its own. Call Pip three times and the real one answers | Pip's call with the Bindle down, or blows | One line of Luned's | The Rider–Waite Moon shows a dog and a wolf. Trusting the true one over the glamour is the card upright. It also gives flawless and passive players a trigger |
| XIX | Sun | The duel; read his shadow (canon) | Single, and it is already play: he is delighted to fight | A salute in the ring | — | Aurel has to lose to grow up (MQ19:343). Letting him win is the Stall |
| XX | Judgement | Kill order, with or without Reap (canon) | Single for now. A candidate I do not yet recommend: the first soul to answer the call (Fennimore Ashgrove) | Stepping onto the amphitheatre floor | — | A second path needs MQ20 restaged |
| XXI | World | The duel with the Dancer, after any borrowed phases (canon) | The duel is single: "It's not about wanting. It's about earning" (MQ21:202). The game's real fight-or-yield is the Choice | The first input (MQ21:215); then hold on the card, or walk out of the wreath | The three endings | Upright: completion. Reversed: "not yet". The Refusal proves the rule: yielding to an office keeps the Stall, by choice this time |

Totals: seventeen of the twenty can be fought. Twelve can be unbound without a blow landing on a person.

### (b) The Lovers

**What I would build:** the director's pleas as the climax, a held hand as the act, the three-crack trigger every seat proposed in round 1, and the consent Sol asked for. It is a merge, and the director's sketch improves on my round-1 design.

**Stress test first.** Three points where the sketch meets canon:

- *"Fight both of them at once."* Canon says the fight cannot be won by damage (arcana.md:187). Keep that, and count cracks instead. Each true separation leaves a crack that re-mirroring cannot heal. Wounds heal; cracks do not. On the third they cannot close the mirror. So the Betrothed are beaten, as the director wants, and no health bar did it.
- *"They beg for the other's life."* The Fool never threatens a death and the game never kills. Two things keep the force without the threat:
  - **The fear is theirs.** They already say the Fool's word "is the blow" and that "whatever we are now, we will no longer be" (MQ06:449-450). In a confessed world they already say they know "what your kind of ending costs" (MQ06:367-370). A Bindle raised over two people on their knees is enough. If the player winds up a finishing blow, as every other boss has taught, the game lets it rise, and they speak before it can fall.
  - **What each begs for is the other's whole life, not the other's breath.** Each asks to be the one who crosses: the one who gives up home, people and name so the other's town keeps its wedding. The player has just toured both towns and knows exactly what each offer costs.
- *"That's how we make the choice."* It answers the card question from round 1. The Fool no longer chooses where they marry. Each Lover has chosen, aloud, to give themselves. The deadlock was always that both chose the same gift (MQ06:416: "Better forever than to lose the other's town its wedding"). The Fool only decides whose gift is accepted.

**The beat, step by step:**

1. **The third crack.** The mirror will not close. For the first time they do something different from each other: each turns to the Fool.
2. **The pleas.** They cannot use names; bound Arcana never do, and these two have not had each other's names for 300 years. In unison: "Not—", then "—him." and "—her." Then each alone. East: whatever you came to end, end it on my side; let his hall have its day; I'll cross. West: let her keep her sea and her bell; I'll go to her.
3. **The laugh.** They hear each other, and start arguing over who gets to be noble. It is the 300-year argument in ten seconds, and it is the scene's one laugh.
4. **The Fool's optional line**, twelve words or fewer. Earnest: "Nobody dies today. Somebody crosses." Foolish: "Couldn't you both cross, and meet in the middle?" Both answer: "No." This keeps the third answer refused, as every seat agreed.
5. **The act.** Both hold out a hand. The Fool walks to one of them and holds to take it and raise them. Releasing early lets go at no cost, and the Fool may go to the other; the hold is the confirm. The one who is raised steps across the gap.
6. **The rest is the existing script:** the touch, the crack in both at once, the names returning together, the Trump from both hands (MQ06:487-548).

**Flags.** Honour the west Betrothed's plea and he crosses to her: `WS_DIVIDE_EASTMARRIED`. Honour the east's and she crosses to him: `WS_DIVIDE_WESTMARRIED`. Both are written with `WS_LOVERS_UNBOUND` in one step when the hold completes; the step, the touch and the crack are playback. The new rows at world.md:217-218 stand as written.

**Fight or witness.** Both paths use the same rigging, the same counterweights and Pip's Harry. The only difference is whether the Fool strikes a Betrothed while they hang apart. MQ06:408-410 already describes the unstruck version: "they hang apart a long, straining beat, both faces open with something that is almost relief and almost terror". Hold a separation for its full beat without striking and it cracks them just the same. Struck, they end on their knees and afraid, and the plea is a shielding. Unstruck, they end standing apart and ashamed, and the plea is an offering. The words barely change. Cost: one extra way to earn a crack, and two line variants.

**If the player walks away,** the Betrothed stay as they are, hands out, the state saved, like Mortimer waiting.

**Compared with round 1:**

| Design | What it has | What it lacks |
|---|---|---|
| The hand across (Opus) | The physical act, and the same flag mapping | The Lover's choice is silent and prompted by the Fool |
| Consenting arbitration (Sol) | Explicit consent | The Fool still names a bank, through a menu |
| First to move (mine) | The hold as confirm | The one who crosses never says what they are choosing before the Fool acts |
| The director's pleas | The Lovers state their choice first, and it is the same choice, which is the whole tragedy | Needs care with the implied threat, handled above |

**What still aches.** The one refused has to live with being given to. The one honoured loses home. Both towns' elders have already said they would take the loss (MQ06:204, :288), which the yield scene can now use.

### (c) What two paths cost

- **Each full second path is a second encounter held to the same bar** (GDD:80-88). That is why I stop at three.
- **The same-arena six are cheap** because they add a measure, not a mechanic. They stay inside arcana.md rule 2 only if the second route is the same idea seen from the other side.
- **Sameness is the main risk.** If "peace" means "do not attack and wait" six times, the game has one pacifist mode. Each peace must be its card's own verb: assist, ring, ride, accept, temper, call, witness.
- **Script variants multiply.** Path times CONFESSED times world-state order. Limit path variants to one or two lines in the unbinding scene.
- **MQ21's borrowed phases** get one compressed form per office, not two.
- **Death and the Dancer stay pure duels,** so even a gentle Fool has to earn the two endings that matter.

**Who gains most:** the Lovers (hand-waved today), Justice (fixes its missing win condition and makes the audit mean something), Temperance and the Moon (their peace is the card), the Hierophant.

**Who would be diluted by a second path:** Death, the Emperor, the Chariot, the Tower, the Sun.

**Where offering a fight betrays the card:** the Hermit, the Hanged Man and Strength. The Star is already answered: she does not resist, and the game remembers. With Death it runs the other way: offering peace is the betrayal.

**OPTIONS:**
- **(a, lean)** The three-class rule above.
- (b) Two full paths for all twenty. Roughly doubles encounter design and breaks three cards.
- (c) Leave arcana.md rule 3 as it is and change only the Lovers.

**DISAGREE:**
- With the director on "each encounter into a fight": three cards refuse it, and the refusal is their content.
- With "acquiesce" read as submission.
- With my round-1 Lovers design: the pleas are better.
- With my round-1 Hanged Man answer: I kept a spoken menu there; given "not a menu where possible", hold on or let go is right and costs nothing.

---

## R4. The quest-by-quest pass

**RECOMMENDATION:** One quest needs its climax redesigned (MQ06). Three work as written (MQ02, MQ09, MQ10). The other eighteen work with edits, and most of those edits wait on four global rulings: the stasis rule, the light rule, the verb contract and the shape of the world. Settle those first or the side-quest audit will be done twice.

### (a) Main quests

"Bound" in the hazard column means the quest's own Arcanum is still bound when another world-state is already set.

| Quest | Changes | Requires / assumes | Order and crossing hazards | Still hand-waved | Paths (R3) | 3D / globe | Verdict |
|---|---|---|---|---|---|---|---|
| MQ00 The Leap | No flags. Opens the Spread; gives the wooden dog | Nothing. Its light walks dawn to dusk (:47 to :269) while world.md:262 stalls every region | The Cliff cannot be revisited (world.md:56-58), yet SQ-SPREAD-01:89 puts 2 of the 56 Scattered Deck cards there. Campsites "decades gone" and one barely cold (:85-86) against "no Fool for 300 years" | The leap's commit (:372) | Leap is a held act | Side-view leap becomes a free skydive. Globe: the Cliff becomes an off-world shard; the skydive view (:294) already fits | Works with edits |
| MQ01 Magician | `WS_MAGICIAN_UNBOUND` and the troupe branch; show ends; roads reopen; Manifest | Nothing; may not be first | "DUSK"/"NIGHT" slugs (:37) against world.md:32 "east is morning" | High-wire balance input (:225); the troupe choice is a menu (:423) | Fight / volunteer | The stage flip becomes a real under-stage. The rose tell must read at 3D camera distance | Works with edits |
| MQ02 Priestess | `WS_PRIESTESS_UNBOUND`; mist lifts; hidden doors visible; dreaming barks; Secrets | Nothing | Office sky holds after the Sun (:51); Task Two depends on that nailed moon | Honesty hinges on Tasks One and Two (:823) | Honest / liar's duel | Fine. The moon sits on the night side | Works as is |
| MQ03 Empress | `WS_EMPRESS_UNBOUND`; harvests complete; prices halve; Bloom | Nothing | Follows the Sun while bound (:377), which is right under R2. "ENDLESS AFTERNOON" breaks geography | Billhook: an optional pickup made mandatory (:136 to :154), against callings.md:29-32. Fight commits by dialogue (:296). Rose count (:565) | Fight only | Marked vines are struck with the Bindle | Works with edits |
| MQ04 Emperor | `WS_EMPEROR_UNBOUND`; gates open; petty crime world-wide; Decree | Nothing | Follows the Sun while bound (:53) | The amended-schedule attack (:720); grip and haul (:294); the Writ menu (:187) | Fight only | The colossus climb is native 3D, a gain | Works with edits |
| MQ05 Hierophant | `WS_HIEROPHANT_UNBOUND`; bells silent, then new; weddings resume | Nothing | Office sky holds (:48). Held "afternoon" (:44) breaks geography unless it is his office | The rhythm verb (:147, :208); three pipes or four (:651) | Fight / wrong note | Fine | Works with edits |
| MQ06 Lovers | `WS_LOVERS_UNBOUND` and the Divide branch; bridge completes; Union | Nothing | Both elders already consent to losing (:204, :288), unused | The standstill trigger (:421); the menu (:442); Pell against Sculley (:761); "three generations" (:113, :588) | Fight / witness; the pleas; the hand | With a jump verb the Fool can cross the arm's-length gap. Fine for R3(b), which needs it | Needs redesign (climax only) |
| MQ07 Chariot | `WS_CHARIOT_UNBOUND`; fast travel on; mount; caravans; Triumph | Nothing; "no mounts exist yet" | The tutorial assumes an open Past slot (:402, :420). The mount is granted twice (world.md:219 and arcana.md:216) | The reins rig (:644); Blanks against human marchers (:653) | Fight; reins | The gate-arm leap needs the jump 3D gives. Globe: the Longroad is a circle round the pole, and short on a small world | Works with edits |
| MQ08 Strength | `WS_STRENGTH_UNBOUND`; beasts neutral; the lion roams; Tame | Nothing | Tame's Past repeats the world grant (arcana.md:236, world.md:220) | Gentleness input (:348, :588); strike input disabled (:337); the bear's force branch (:594) | Peace only; strikes answered | "DAY" breaks geography | Works with edits; the script itself asks to be held until the verbs are settled (:589-593) |
| MQ09 Hermit | `WS_HERMIT_UNBOUND`; the Dim's own stars; the lost come down; Lantern; `HERMIT_ANSWER` | Nothing | All three sky orders are written (:187, :431, :435). This is the model crossing | The callback licence register (:570) | Peace only | Fine. Its dusk is an office, and also where geography puts it | Works as is |
| MQ10 Wheel | `WS_FORTUNE_UNBOUND`; districts cycle; fortune weather; Spin | Nothing | Follows the Sun while bound (:52) | Spin table, zone set, brake-shoe count (:616-622); Waystation placement (:626) | Fight / let it ride | Fine | Works as is; tuning is open |
| MQ11 Justice | `WS_JUSTICE_UNBOUND`; verdicts land; prisons empty; disputes unlock; Verdict | Nothing | Verdict's Past repeats the grant (arcana.md:303) | What wins the fight (:318-325); the audit's counters (:622); "healing the Rose mid-duel" when there is no heal button (progression.md:113) | Fight / take the verdict | Fine | Works with edits |
| MQ12 Hanged Man | `WS_HANGEDMAN_UNBOUND`; the wood rights itself; Overturn | Nothing | None | The comfort opt-out for inversion (:612); "Comfortable?" is a menu (:368) | Peace only | 3D is its best case. On a true sphere "down" is relative everywhere, so the wood must be wrong locally | Works with edits |
| MQ13 Death | `WS_DEATH_UNBOUND` and `CONFESSED`; mortality; seasons; the Hollows open; Passage | Nothing | The truth is told mid-fight (:485), but `CONFESSED` is set on the win. "Genuine night" if the Sun is unbound (:49) | Corlin's death trigger (:854); "come slotted with it" (:583) is false when one card fills one slot | Fight only | "TIMELESS DUSK" at about 01:00 breaks geography unless it is Death's office | Works with edits |
| MQ14 Temperance | `WS_TEMPERANCE_UNBOUND`; rivers reach the sea; the delta drains; elixirs; Blend | Nothing | Elixirs have no owner (arcana.md:376) | The pour-turning verb (:199, :395); skippable tutorial (:684); the bridge as a route (:688) | Fight / temper through | A draining delta is a terrain swap in a streamed world. "DAY" at about 03:00 | Works with edits |
| MQ15 Devil | `WS_DEVIL_UNBOUND`; chains fall; some walk back down; Bargain | Nothing | The borrow clause copies the Moon (arcana.md:393, :463) and needs filled slots (:697) | The contract screen; Flesh Clause permanence (:673) | Fight; hold to sign | No sky, so any world shape suits it | Works with edits |
| MQ16 Tower | `WS_TOWER_UNBOUND`; the Spire falls; storms join the weather; Ruin | Nothing | Mounted feather-fall needs two Past effects (:401) | The default descent (:567); Balen and SQ-SPIRE-02 (:572-581) | Fight only | A real ascent and ride down. On a true sphere "visible from every region" (world.md:228) is false | Works with edits |
| MQ17 Star | `WS_STAR_UNBOUND`; wish-wells; stars; Wish | Nothing | Barks now match world.md:302-303. The attacked outcome is a "sub-state" with no row (:624) | What completes the sit (:325-335); what commits the attack | Vigil / attack | Fine. On a globe the stars show at once over the night side | Works with edits |
| MQ18 Moon | `WS_MOON_UNBOUND`; fog lifts; Glamour; Pip enters | Any of three true lights; the gate is region logic (:699) | The daylight arrival (:221) means the marsh is not an office sky. Cannot be first | Snapshot timing (:405); the howl's trigger (:423); the defeat loop with Pip outside (combat.md:201) | Fight / call the dog | Fine | Works with edits |
| MQ19 Sun | `WS_SUN_UNBOUND`; the first sunset; day and night; Daybreak | Nothing; may be first | The clock against "sunset now" (world.md:274 forbids a jump). Aurel ages while Death may still be bound (:392) | Aging staging (:631); the qualifying ladder (:634) | Fight only | On a globe it becomes the first turning; the night side gets its first dawn | Works with edits |
| MQ20 Judgement | `WS_JUDGEMENT_UNBOUND`; the goodbyes; the Hollows bloom; Reveille | `WS_DEATH_UNBOUND` (hard) | No Act I wave (:554-561). Reveille's Past speaks to ghosts just sent on (arcana.md:515) | A kill-order win without Reap; the "every waiting thread" survey (:773) | Fight only | A seamless world needs a physical form for the gate | Works with edits |
| MQ21 World | `WS_WORLD_UNBOUND` on the turn; three endings | Always open; scales to what is bound | No saved "yielded" for re-entry (:859). The Yield "cracks" an office (:304) the Refusal resumes (:826-830). 10b promises no farewells (:760) and farewells (:784) | The borrowed non-combat phases; the Choice is a menu (:594) | Duel; hold the card or walk out | "The whole Spread below and around" (:516) fits the pole | Works with edits |

### (b) Side quests

There are 69 side-quest files, not about 55: 63 regional, 2 Spread-wide and 4 suit quests. All are outlines except SQ-PRESTIGE-01, which is a script.

**Audit template** (one row per quest):

1. ID and status.
2. `requires` as written, against what the beats actually need.
3. The home region's state at each beat: bound or unbound.
4. Any hour, night or season the beats need, and whether it exists before the Sun or Death.
5. People: ages, deaths, births, "generations", "grew up".
6. Named NPCs against characters.md.
7. Verbs used against the interaction contract.
8. Any dependence on a Calling (callings.md:38 forbids gated content).
9. Flags read, and any crossing.
10. Behaviour if its Arcanum is unbound first, last, or never.
11. What it changes afterwards, and whether that is NPC-level only.
12. What breaks in 3D or on a round world.
13. Open questions, and a verdict in the same three words as above.

**Method:**

1. Rule on the four global questions first: stasis, light, verbs, world shape.
2. Run the mechanical greps across all 69 before reading any: night and dawn words, "generation", "grew up", "born", "years gone", "Calling", dive, climb, flag names, section references.
3. Audit in region order beside the matching main-quest row, three quests at a time, so the region's facts are fresh.
4. One region per change, per CLAUDE.md's "one quest or one system per PR".
5. At outline status, fix by editing beats. Promote nothing during the audit.
6. Record each finding as a blocking comment under review checklist §2.

**Broken or at risk, noticed while reading:**

- **SQ-SPREAD-01:89** with world.md:56-58. Two Scattered Deck cards sit on the Cliff, which can never be revisited. "Unmissable" has to mean "on the only path", or the collection can be lost in the first ten minutes.
- **SQ-BASTION-01:38.** "Thirty years gone", against MQ04:218 as the lead has just edited it and characters.md:362.
- **SQ-MAW-03:17, :28.** "Every night" before any night exists, and a hook that fires only "while herding".
- **SQ-PRESTIGE-01:200.** Assumes the carnival leaves in both branches. Also "every night" at :94, :187 and :229.
- **SQ-UNDERVAULT-01:77.** Cites `narrative.md` §The 21 Arcana. That section is characters.md:90.
- **If "no births" is adopted,** these need rereading: SQ-AXIS-01:16 (four generations), SQ-DIVIDE-01:16 (three), SQ-STILLMARSH-02:29 ("outlived four generations"), SQ-CONFLUENCE-01:45 ("grew up inside"), SQ-WHEELHOUSE-01:18 ("a whole community grew up inside"), SQ-MIRRORMARSH-02:19, SQ-UNDERVAULT-01:17, SQ-WANDS-01:26.
- **SQ-MERE-01:19, :31.** Diving, with no owner for the verb.
- **SQ-DIVIDE-02** and MQ06:761. Pell and Sculley are the same ferryman twice.

**OPTIONS:** none; the order of work is the lead's.

**DISAGREE:** With the brief's count of side quests. With doing the pass before the four global rulings.

---

## R5. Revisit round 1

**RECOMMENDATION:** Every consensus item survives R1–R3. Two are sharpened (stasis, free-climb), two are already in the diff and should be shown to the director as adopted (the Reading's 21 positions; one revive charge), and three of the six splits now have an answer.

**Consensus items**

| Item | Still holds? | Smallest version | Cost to reverse later |
|---|---|---|---|
| The World is unbound when the card turns | Yes | Reword MQ21:304 ("cracks") and :325 ("freed") to "is set down"; reword :826-830 so the Dancer takes the turning up by choice | Low: three passages |
| Reading has 21 positions, World last; 20 unbound | Yes. Already in the diff | As edited | Low. The 57 becomes 59 if the Death gate is ever softened |
| A saved "the Dancer has yielded" | Yes | One save value beside `READING_ORDER` (world.md:285); never a `WS_*` flag | Free before code; a save migration after |
| The Fool is dealt last; the Dancer has a whole deal plus 300 years | Yes. A round world helps: the Cliff is the piece no Shuffle gathers | About six sentences (world.md:199; MQ21:177, :680; narrative.md:45, :141-144) | Low before voice recording |
| A private "Fool knows" value | Yes | One save value, set at MQ13's intermission or MQ21's unconfessed telling | Low |
| No births, aging or deaths in the Stall; Death owns the seasons | Yes, with two refinements from R2: seasons show only in woken regions, and a seasonal harvest needs the Sun too. I under-costed it: at least eight side quests lean on "generations" or "grew up" (R4b) | One paragraph in world.md plus the line fixes | Medium: many NPC histories |
| An authored Fool with cosmetic outfits | Yes; untouched by R1–R3 | characters.md:18 | High once animation exists |
| Jump and marked climbing; no free-climb | Yes, but this is the item most exposed to "as open as possible". Free-climb dissolves the soft geographic gates (combat.md:130) and devalues the traversal Trumps that are the Arcana's rewards (GDD:101-102). Put it to the director as a named choice | Jump, mantle, and marked climbs placed densely; true cliffs rare and meant | High in one direction: adding free-climb after greybox means re-gating every region. Decide before any region is built |
| Side-view sequences become authored-camera set-pieces | Yes | Rename world.md §Side-view sequences | Low |
| 20–30 hours | Yes, provisionally. World shape moves it both ways | A number at GDD:72 | Free |
| The leap and the final card as held acts | Yes. R3 extends the same grammar to every encounter's commit | Two prompts | Trivial |
| Five revive Futures share one charge per rest | Yes. Already in the diff. It leaves Wish and Reveille identical (R6) | As edited, plus a differentiator | Low |
| The Moon keeps the mirror; the Devil stops copying | Yes | Replace the borrow sentence at arcana.md:393-394 and MQ15's clause | Low until MQ15 is built |

**Splits**

| Split | Where I stand now | Smallest version | Cost to reverse later |
|---|---|---|---|
| Engine | Reopened. The world's shape comes first | Run the two-greybox spike, then choose | Very high once content exists |
| Sky after the Sun | Settled by the scripts, against my round-1 answer: the day everywhere, office skies hold | One sentence and a named list at world.md:271 | Low |
| The Lovers | The merge in R3(b) | arcana.md:187-190 and MQ06:421-481 | Low until built |
| True light | I move to ownership, with Opus and Sol. The gate is any of the three flags, as MQ18 models it; the light is carried | world.md:93 "the Sun's Daybreak"; arcana.md:258 "widens the light" | Low |
| Where the verb contract lives | A new interaction.md. R3's commit grammar makes it bigger than combat | One doc | Low |
| Mounted feather-fall | As round 1: the mount is the world grant; Triumph's Past gets a surplus | world.md:219; arcana.md:216 | Low |

**The six the brief asks me to re-examine closely:**

- **Q2 (cosmology).** A globe has no edge, so "the world's broken edge" has to mean the Cliff itself: a piece broken off, hanging outside. That is the same claim round 1 made by another route (the Cliff keeps its own time and is not gathered). It holds, and it gains an image.
- **Q4 (sky).** Withdrawn and replaced, as above.
- **Q5 (engine).** In round 1 I leaned Godot by spike. Two things have moved:
  - A seamless open world puts more weight on terrain and world streaming, where Unity is ahead. For the bent wheel, I now call the engines close to even.
  - A true sphere removes Unity's two best arguments (its Terrain and the built 3D motor) and leaves its camera and animation tooling. Godot's settable up direction, point gravity, text scenes and light editor then count for more.
  - The machine matters to both: 16 GB, single channel, bounded-ops rules.
  - So: shape first, engine second. I no longer hold a lean worth acting on before the spike.
- **Q7 (Lovers).** The Fool still does not choose for them. The director's pleas make that clearer than my design did.
- **Q10 (physical acts).** Holds, and widens: the leap, the card, every encounter's first blow, the hand in MQ06, the quill in MQ15, and the Hanged Man's answer.
- **Q13 (stasis).** Holds. On a round world with a nailed sun the rule gets a fourth clause for free: hours are places. The Fool's clock (world.md:253-261) is the only day anyone is living.

**OPTIONS:** Free-climb is the director's: **closed (lean)**, or open with stamina and every gate redrawn.

**DISAGREE:** With my own round-1 Q4, Q12, and the 58. With the lead's report that nothing from round 1 has been adopted: two items have (R6).

---

## R6. The lead's mechanical diff

**RECOMMENDATION:** Accept the diff with five fixes and two disclosures. Nothing in it is wrong in direction.

Objections:

1. **docs/README.md is not on the lead's list, and it links untracked files.** The diff adds map rows for `design/character-modeling-pipeline.md` and `design/character-sculpt-reference.md`. `git status` shows both as untracked. Commit the files with it, or drop the rows from this change.
2. **arcana.md:517 still names three revive-class cards** ("this, Passage, or Bloom"). progression.md now names five. Drop the list at :517 and keep the pointer.
3. **Wish going from "once per fight" to "once per rest" is a balance decision in the doc that owns Trump effects.** All three seats asked for it, so I do not object to the direction. But it leaves Wish's Future (arcana.md:449) and Reveille's Future (:517) as the same effect: a full reblossom at zero petals, once per rest. One of them needs to change, and that is a design call.
4. **Nan's husband is fixed in one place only.** MQ04:218 now says "three hundred years and more gone". SQ-BASTION-01:38 still says "thirty years gone".
5. **The count sweep missed the farewells.** MQ21:630 ("The 21 farewell lines"), :672 ("the other 16 regional farewells") and :979 ("21 regions × branch states"). The Axis does not fold with a farewell (:676), so there are 20 regional farewells: 5 worked and 15 to write. Or decide the Axis gets a coda line and say so.
6. **Disclosure: "the Reading is 21 positions with The World face-down last" is the answer to the question C1 put to the director.** It is in narrative.md:103 and :116 and MQ21:134 and :440. I agree with it and it is the smallest edit. It is still a canon decision made in a mechanical pass. MQ21:134's "one empty niche — The World's" is new staging of the same kind. The director should see both as adopted.
7. **MQ21:431-434 hard-codes two gate rules as arithmetic.** "57 reachable" is correct today. It will silently go stale if either gate is ever softened (R2). Suggest "the reachable subset under world.md §Hard and soft gates (57 today)".

Notes that are not objections:

- MQ05:486's NOT CONFESSED alternate is newly written dialogue. It reads well; it is a line of script, so it wants a voice check.
- The Wren entry in characters.md carries a "pending director review" note inside a canon doc. Open questions is the usual home.
- GLOSSARY:15 still defines unbinding as "Defeating an Arcana". That was already untrue for the Star and the Hermit, and it is the first line to fix if R3 is adopted.
- MQ17's swap is right. The Star-then-Sun bark is still printed in MQ17's scene though it cannot play until MQ19's first night; it would sit better there.
- GDD's revision line is still 0.1.0 (2026-07-12).

---

## TOP 8 DIRECTOR DECISIONS

1. **The shape of the world:** round in canon now; a bent, wrapping wheel or a true small planet, decided by two greyboxes of the same slice.
2. **Held hours:** geography as the default with office skies as named exceptions (which relights the Bower, the Confluence and the Maw), or hours left purely authored.
3. **The light rule and the word "crossed":** the day everywhere, office skies hold, and one general rule for every showing that waits on another card.
4. **Fight-or-yield:** "the Bindle may always be raised; the card decides" (three full, six same-arena, eleven single), or two paths for all.
5. **The Lovers:** the pleas, the held hand, and the branch flag set by whose plea is honoured.
6. **Death before Judgement:** keep the hard gate and open the Hollows' ground, or make the goodbyes a crossing and rewrite MQ20.
7. **Free-climb:** stays closed, or opens and every region is re-gated. Decide before any region is built.
8. **Ratify what the mechanical pass already decided:** the Reading's 21 positions; one revive charge per rest, with Wish and Reveille then told apart.

The engine follows decision 1 and is not on this list for that reason.

## OPEN RISKS

- **The toy-planet horizon.** A wrapping sphere at this scale gives up the long views the Colossus influence and "visible from everywhere" both depend on.
- **Two light regimes.** A physical sun plus office skies is two systems; if the exceptions grow past a handful the sky becomes a patchwork.
- **Crossed effects that read as nothing happening.** Each one needs its visible held thing, or the reward is lost.
- **Pacifist sameness.** Six peace paths that all amount to "don't swing" would be one mode, not six cards.
- **Variant explosion.** Path times CONFESSED times order, in 22 scripts and 69 side quests.
- **The stasis rule's ripple.** "No births" touches at least eight side quests and several family histories.
- **Engine before shape.** Choosing the engine first would lock the world's form by accident.
- **The verb contract.** Five scripts wait on a document that does not exist, and R3 adds to what it must hold.
- **Scope.** A seamless round world, a second way through nine encounters and a 69-quest audit, at one director's pace. The Iteration clause protects quality; it does not protect coherence.
- **The machine.** 16 GB and bounded-ops rules make a streamed 3D world the heaviest thing yet asked of it.
