# Council round 10: Claude Fable seat

I checked the brief's table (horizon = √(2Rh), drop = d²/2R, pole to pole = πR). The numbers are right, and canon's targets do imply R ≈ 7–10 km at 6 m/s.

## Q1. The globe's size

**Recommendation (judgement call): R ≈ 80 km (range 60–100), with storybook haze closing ground sightlines at about 2 km.** Prototype 8, 80 and 300 km side by side before ruling.

**Reasons**

- The curve shows on the ground when things sink bottom-first before haze hides them. It stays hidden if the drop at the haze distance V is no more than ordinary clutter (trees, swells, about 20 m). That gives R ≥ V²/40.

| Haze distance V | Smallest R that hides the curve |
|---|---|
| 1.5 km | 56 km |
| 2 km | 100 km |
| 3 km | 225 km |
| 5 km | 625 km |

- At 8 km (today's canon) the drop at 1 km is about 62 m: a village a kilometre off is under the horizon. That reads as a toy planet.
- 20–30 km is the worst of both: a house still sinks at 1 km (17–25 m), and travel is already 3–4 times over target.
- From a 500 m summit the horizon dips and bows: 6.4° at 80 km, 3.3° at 300 km, 1.8° at 1,000 km, 0.7° on Earth. At 80 km a careful eye finds it from a peak, in flight, and from the Cliff. I read "on the ground" as walking country and treat the summit view as a reward.

**The collision.** Three wishes cannot all hold: (a) a true curve nobody sees, (b) regions spread round the whole globe by light, 16–53° apart, (c) "about 10–15 minutes on foot between neighbouring regions". Angle times metres per degree is distance. At 80 km:

| | Distance | Running, 6 m/s | Horse, ~10 m/s (my assumption) | Chariot, ~18 m/s (my assumption) |
|---|---|---|---|---|
| Neighbours, 16–53° | 22–74 km | 1.0–3.4 h | 0.6–2.1 h | 20–70 min |
| Pole to pole | 251 km | 11.6 h (29 game days) | 7 h | 3.9 h |

At 300 km neighbours are 4–13 h apart running. Nobody will walk that, so the founding rule would survive in wording only.

**Ways to keep walking meaningful, and what each costs**

- **Cluster the regions.** Breaks the sky canon: the Axis and Cliff at the poles, the Noonlands under the sun, the Mirrormarsh opposite, "each placed where the light suits it".
- **Small land on a big sphere.** The same fixed points forbid it, unless ocean fills the gaps, which means hours in a coracle.
- **Draw the ground flatter than the globe.** Not a true curve; ruling N.6 excludes it.
- **My pick: re-aim the target from regions to stops.** A stop (inn, shrine, ferry, camp, Calling workplace, Waystation) every 10–15 minutes on foot along every road. Region to region becomes a journey of one to three hours on foot.
  - Cost: roughly 1,700 km of road (my estimate: rim chain plus spokes), so 300–470 stops, against 35–55 on an 8 km globe. They would be kit-built and seeded; repetition is the quality risk.
  - The 80,000 km² between roads is generated ground. `technical.md` layer 4 already makes ground "a pure function of the baked terrain", so the design allows it, but it will not be handcrafted.
- **Passage must be allowed to elide.** A two-hour cart ride in real time is not "almost boring … but balanced". Ride, talk, cut, arrive, with the clock advanced.

**Build costs**

- **Terrain.** A coarse whole-globe sculpt (about 250 m posts, tiny) plus fine authored heightmaps for region hearts plus deterministic detail between. The hydrology rule's "real physics on crafted land" becomes a coarse baked flow with generated channels.
- **Unity Terrain cannot be tilted**, so tiles are custom meshes placed in their own tangent frames, and the floating origin must re-base with rotation.
- **Physics gets easier as R grows.** At 80 km a 300 m near ring drops 0.56 m and tilts 0.2°, so play can run flat-gravity locally. At 8 km it needs true spherical physics.
- **Precision.** Doubles and the floating origin are already canon and become mandatory.
- **Climate.** Unaffected. The storm's "2–3° a day" becomes walking pace on the ground (2–3 m/s), which is pleasing.
- **Sky.** Sun and moon sizes are angles and do not change. The Axis rule ("a height equal to the viewer's latitude") is a sky rule, not the geometry of a finite column; say so in canon.
- **Landmarks.** A 400 m Spire is visible to 8 km at most, about a tenth of a neighbour spacing. Far landmarks need a sky-layer treatment or they vanish.

**Risks:** emptiness (the Daggerfall problem); stop repetition; the first view from the Cliff is strongly curved; haze at 2 km limits vistas.

**Canon changes**

- `world.md` §The Spread: "small globe" goes.
- `world.md` §Travel on the globe: targets restated per stop; game-day figures redone.
- `combat.md` §Passage: elision allowed.
- `technical.md` §The world in layers: the closing TBD resolved; terrain tiers; origin re-basing with rotation.
- `director-rulings-final.md` §E.2 superseded.

**TBDs:** exact R and haze distance (prototype); mount speeds; stop count and kit; how far the MQ00 leap carries to the Prestige.

## Q2. Free climbing

**Recommendation: yes. Climb any surface up to vertical, slowly, with no stamina. Overhangs and a short authored list of materials refuse.**

**What replaces the soft gates**

- Canon's objection is "free-climb dissolves every geographic soft-gate in world.md". True, but canon also promises "every region … reachable on foot with the starting kit", so cliffs only ever cost time.
- On an 80 km globe, distance and the difficulty bands do the gating. Losing cliff gates costs little.

**Limits without a stamina bar**

1. **Speed.** About 1 m/s; a 300 m face is five minutes. The road stays faster.
2. **Geometry.** Past vertical, the grip refuses. A designer gates a clifftop with an overhanging lip, and the player can read it.
3. **Authored refusing materials.** Glass, mirror, polished office stone, authored ice.
4. **Exposure.** No fighting on a wall; falls hurt until Overturn ("Fall damage ceases to exist").

**Keep weather out of it.** Slick rain or live ice changing grip would break "as animation only (look, never speed)" and `technical.md`'s "Looks, not rules". If the director wants wet rock to matter, both rules need amending. I advise against.

**Gates that stay hard**

- The Mirrormarsh: already refuses "climbing, or air".
- The delta caves: underwater, untouched by climbing.
- The Herald: a quest gate.
- The Axis: open.
- The Cliff: it floats. Climbing down and letting go is a fall into the cloud sea; either that fall is the leap, or its sides stay refusing. That call belongs to MQ00's owner.
- Set-piece climbs improve under free climbing. The colossus becomes a climbing arena, and the Spire's lightning can drop the surface under the Fool's hands. Quest triggers must be volumes, never path-based.

**Build**

- **Shipped proof.** Assassin's Creed and Grow Home climb without stamina; geometry and speed are the limit. Breath of the Wild uses a surface-normal controller with looped cycles and IK, with no authored handholds. That is the affordable route here.
- **Animation.** About 15–25 clips plus limb IK.
- **Hero rig.** Add overhead reach and IK-ready limbs to the rig spec now, before retopology.
- **Hard parts.** Corners, top-outs, thin props, a camera against a wall, collider discipline on every mesh.
- **Testing.** Every surface becomes a route. Climb-bots fuzzing for stuck spots and holes suit an AI team.

**Tone and card.** The Fool on the precipice has no fear of heights; climbing up to step off is the card. It is a base verb owned by no Arcanum. Strength ("the hand that may never tire") could later lend overhang grip as a shortcut.

**Risks:** authored approaches to Arcana sites get bypassed; Pip cannot climb.

**Canon changes**

- `combat.md` §3D form: the material rule and "No free-climb" rewritten.
- `world.md` §Hard and soft gates: the geography sentence.
- `art-audio.md`: swap rule 5.
- `characters.md`: Pip on a climb.
- The Fool animation manifest.

**TBDs:** climb speed; the refusing-materials list; Pip (rides in the Bindle or finds his way; never endangered); Strength's part.

## Q3. Flight

**Candidates**

1. **A sky-lantern unfolding.** The Bindle's lantern knot ("the light is the bag itself") swells the sack into a small hot-air lantern and the Fool hangs beneath, carried by the real wind.
2. **Judgement's gift.** The angel and the rising dead; card-strong, but Trump XX's slots are full and it arrives last.
3. **The Chariot's mount takes wing** (the winged disc on the card). It needs a second trigger and rewrites a fixed Trump.

**Pick: 1, in two stages.** First, balloons owned by the world as slow passage, run by Swords folk (the air suit). Then the Fool's own knot, taught by Minors like the sail, in Band 2 country. Build after climbing and the sail.

**Reasons**

- The Fool's element is Air, and the bundle is "the provision they already carry".
- It inherits the sail's licence: "The real wind decides", downwind only. No new exception to the weather rule is needed.
- It leaves the Hanged Man his headline. The lantern rises; Overturn is the way down. Without XII, a hit snaps the staff back and the Fool falls.
- This reverses the 2026-11-20 council's advice against a Bindle air form. That advice was given before the globe had a size.

**Effects**

- **Travel.** At wind speed (5–15 m/s) it is the float of the air, not a commuter. Waystations and elided passage still carry the distance. If it proves too slow, candidate 2 is the later, faster form.
- **Gates.** The Mirrormarsh already refuses air. The Cliff stays shut if flight has a ceiling at the cloud deck and the Cliff floats above it. At the Axis, "Weather never touches it", so there is no wind: the lantern is becalmed at the edge and the Fool walks in. The Noonlands' storm ring carries the lantern round; reaching the eye by air is luck.
- **Sky.** At 300 m the horizon is 6.9 km with a 5° dip. The curve shows, and it should.
- **Streaming.** Slow and low is the gentlest case. Far stand-ins must cover about 150 km² at altitude on a 16 GB machine.

**Build cost:** the lowest of any flight. No flight model and one hanging pose.

**Risks:** it lets the player rise past anything, so vertical gating is finished for good; a wind-only craft frustrates players who expect to steer.

**Canon changes**

- `combat.md` §Unfoldings (new row), §Passage (air routes), Open questions.
- `world.md` §Hard and soft gates: the Cliff's ceiling.
- `characters.md`: Swords teachers.
- `arcana.md` §XII: one cross-reference.

**TBDs:** rise rate; ceiling; Pip aloft; whether the wind varies with height.

## Q4. Together

**They cohere, with one real fight.**

- The big globe makes distance the soft gate, which is what frees climbing.
- The globe needs carriers, and flight is one.
- Flight shows the curve the ground hides.
- **The fight:** the big globe against the travel targets and handcrafted density. No radius settles that. Only the stop-spacing rewrite, or giving up the hidden curve, does.
- A second strain is three new systems before the hero has a rig.

**Smallest prototype (Unity greybox, no art)**

- One generated sphere patch, switchable between 8, 80 and 300 km, with doubles and a rotating floating origin.
- A sea, a 500 m peak, a 300 m tower, box villages at 1, 3 and 8 km, and a haze slider.
- A capsule Fool: run at 6 m/s, horse and Chariot speed toggles, a sticky climb with overhang refusal and a speed slider, and a lantern that rises and drifts on a fixed wind.
- Two stops 4 km apart to walk between.
- The director looks for the curve, walks a leg, climbs the peak and floats off it.

**Canon by doc**

- `world.md`: §The Spread, §Travel on the globe, §Hard and soft gates, §Layout coordinates.
- `combat.md`: §3D form, §Unfoldings, §Passage, Open questions.
- `technical.md`: §The world in layers, Unity §World streaming.
- `arcana.md`: §XII cross-reference.
- `characters.md`: Pip, Swords teachers.
- `art-audio.md`: swap rule 5.
- `GLOSSARY.md`: stop, sky-lantern.
- `GDD.md`: the form ruling.
- `director-rulings-final.md`: §E.2.

**TBDs:** everything numeric, until the prototype.

## Summary for the director

A true globe whose curve you cannot see from the ground has to be about 80 km in radius, and that only works with haze closing the view at about 2 km; clear long views would need 300 km or more. At 80 km your neighbouring regions are one to three and a half hours apart on foot, not ten to fifteen minutes, and no trick fixes that while the regions stay spread round the globe by their light. So the travel rule has to change from "minutes between regions" to "a stop every ten to fifteen minutes along the road", which means building three to four hundred stops and letting cart and ferry rides skip time. Free climbing fits: on a globe that size distance does the gating, so cliffs are free to be climbed, slowly, with no stamina, and overhangs refuse. For flight I would give the Bindle a sky-lantern that drifts on the real wind, as the sail does, with world-owned balloons first; it is slow, cheap to build, and shows the curve from the air. Build one greybox with three globe sizes, a climbable peak and a drifting lantern, and feel it before any canon changes.
