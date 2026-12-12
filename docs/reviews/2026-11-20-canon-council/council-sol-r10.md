**Q1. The globe’s size**

**Recommendation — judgement call:** test a **3,000 km radius**, alongside Earth’s 6,371 km. Treat “imperceptible” as a visual acceptance test, not a radius that mathematics alone can guarantee.

**Reasons.** At 3,000 km, an eye 1.7 m above smooth ground has a **3.19 km horizon**. Ground drops below its starting tangent by **0.17 m over 1 km**, and **4.17 m over 5 km**. Terrain, trees and haze should conceal curvature during ordinary walking. Clear coastlines and mountain views are the demanding cases. If the requirement means less than 2 m of drop across a clear 5 km sightline, it requires approximately **Earth’s radius**. A 1,000 km globe drops 12.5 m over that distance; I would not promise its curvature stays unnoticed at sea. Draw distance cannot honestly substitute for this decision.

The supplied travel calculations check out. The 5 km globe’s 5 km drop is a small-angle approximation: measured over surface arc, the exact drop is 2.30 km. More importantly, the existing targets imply **6.9–10.3 km radius at 6 m/s running**, or only **1.7–2.6 km at 1.5 m/s walking**.

At the recommended 3,000 km radius:

| Journey | Distance | Time at 6 m/s |
|---|---:|---:|
| Prototype neighbours, 16–53° apart | 838–2,775 km | 39–129 hours |
| Typical 30° separation | 1,571 km | 73 hours |
| Pole to pole | 9,425 km | 436 hours |

These are unobstructed minimums. At twenty-four minutes per game day, that pole crossing consumes approximately **1,091 game days**. Most aftermath beats would finish before arrival.

[world.md §Travel on the globe](/home/betty/Projects/tarrock/docs/design/world.md:240) promises “**every region and every main quest is reachable on foot with the starting kit**.” Preserve that as physical access, subject to the existing hard gates; acknowledge that globe-wide walking becomes an expedition choice.

Horses, the Chariot mount, passage, the sail and the float enrich travel but cannot erase thousand-kilometre gaps at plausible speeds. The float follows currents; the coracle sail runs downwind. Waystations can carry routine global distance after MQ07, but reaching that unlock remains a major journey.

The honest compromise is **dense walking areas around globally separated regions**, connected by continuous routes through substantial wilderness. Optional passage elision before MQ07 could make those distances playable, but reverses passage’s real-time rule and spends world time. Earlier fast travel instead weakens MQ07’s turning point.

Clustering regions shortens local journeys, but fixed poles and opposite Noonlands/Mirrormarsh prevent one compact cluster. Small islands reduce authored land while breaking literal foot connectivity; narrow connecting land preserves connectivity while retaining enormous distances. Compressing climate identities into one small continent would abandon their current relationship to the held sun.

**Risks.** A 3,000 km sphere has **113 million km²** of surface. Streaming makes storage and rendering manageable; it does not supply meaningful discoveries. Procedural wilderness needs authored landmarks, routes and validation. The existing climate can retain its nominal Earth dynamics radius and coarse grid; document that separate calibration. Its cost need not grow with terrain area.

Keep double globe coordinates and the documented floating origin. Sun angular size needs explicit calibration; the near moon’s size and distance must be reconsidered together with eclipses and the red moon.

**Canon changes:** world.md §The Spread, §Layout, §Travel, §Time as reward; combat.md §Passage if elision changes; technical.md §The world in layers; GDD §Project Scope and playtime assumptions.

**TBD:** perceptual threshold, clear-water visibility, regional extents, and the director’s preferred transit compromise.

**Q2. Free climbing**

**Recommendation — judgement call:** allow stamina-free climbing on ordinary solid faces from the start, including natural rock. Explicitly define reach and overhang limits. Accept that cliffs cease to control regional access.

**Reasons.** [combat.md §3D form](/home/betty/Projects/tarrock/docs/design/combat.md:182) currently says “**sheer living rock refuses**” and “**free-climb dissolves every geographic soft-gate**.” Reversing that means surrendering those barriers. Do not quietly recreate them with arbitrary unclimbable materials.

Difficulty bands, exposure, enemies, longer routes and navigation remain soft pressures. They cannot guarantee players follow roads or fight roadside enemies. With flight, many become entirely optional. Views, discoveries and compelling destinations must carry exploration.

Canon also says “**the game has no stamina mechanics**.” Therefore a tall climb has no exhaustion deadline. Limits can come from finite reach, unsupported gaps, geometry and chosen overhang rules. Rain and ice must not change grip, speed or success probability without an explicit reversal of the animation-only weather contract. They can obscure sight and change presentation.

Preserve these distinctions from [world.md §Hard and soft gates](/home/betty/Projects/tarrock/docs/design/world.md:219):

- **Mirrormarsh:** its refusal “applies to entry by any route — road, water, climbing, or air.” Implement a spatial refusal throughout the protected interior.
- **Delta caves:** remain fully flooded until MQ14; no alternative dry shaft or climbable air pocket.
- **Herald:** Death gates the encounter, never the Hollows.
- **Cliff:** retain the one-way departure. Flight requires an explicit, readable return refusal; height alone cannot protect it.
- **Axis:** always open. It gains no traversal requirement.
- **Emperor and Spire:** preserve encounter objectives and authored sequences. They are not additional regional hard gates. Decide explicitly whether alternative approaches are legal.

Climbing suits the Fool’s curiosity: [characters.md](/home/betty/Projects/tarrock/docs/design/characters.md:12) says “**Every wonder is a first wonder**.” Let it feel exploratory, occasionally awkward and affectionate. No Trump needs to own basic climbing. Bloom’s marked climbing vine, however, loses much of its purpose; it needs a distinct support or bridging use.

**Risks.** Arbitrary climbing requires contact selection, body placement, reachable limb targets, collision handling and transitions around corners. IK places limbs against selected targets; it does not solve that movement system.

Use authored climbing motions with procedural contact correction, with bespoke handholds for moving set-pieces. The director’s hero needs tested shoulder, hip, wrist and finger deformation, plus clearance for clothes and Bindle. Camera collision, cresting, concave surfaces, tile seams, Pip’s following and saving while attached all expand QA.

Shipped precedents show different bargains. *Breath of the Wild* makes rest spots and weather consequential, according to [Nintendo’s climbing guidance](https://www.nintendo.com/my/zelda/botw/discovery/eldin.html) and [weather description](https://www.nintendo.com/sg/games/feature/zelda/index.html). Those limits cannot simply transfer here. *Grow Home* uses independently controlled hands and procedural animation, described by [Ubisoft](https://news.ubisoft.com/en-us/article/7fDmgKCCwWJQtyoVoOvvGM/get-ready-to-grow-home); my judgement is that its loose robotic movement tolerates awkwardness a human Fool’s performance may not.

**Canon changes:** combat.md §Traversal; world.md §Hard and soft gates; arcana.md §III; art-audio.md’s true-cliff rule; animation manifest and hero-rig requirements.

**TBD:** overhangs, climbing speed, Pip’s reunion rules, and set-piece bypass policy.

**Q3. Flight beyond fast travel**

**Recommendation — judgement call:** favour an **airborne Chariot conveyance**, learned through an optional lesson after MQ07. Intended midgame, but rushable: encounter order cannot guarantee a late unlock.

Three candidates are defensible:

- **Chariot:** directed movement and mastery support a steerable conveyance. Its reversed momentum naturally becomes overshooting and difficult landings. Flight remains a creative extension of the card.
- **Bindle kite:** cloth, cord and the Fool’s association with Air fit the storybook tone. Genuine soaring needs lift and usable winds; it cannot promise dependable transport everywhere.
- **A befriended flying creature:** trust and adventure suit the Fool, without inventing a Trump meaning. It brings a complete creature rig, behaviour, bonding and landing problem.

Pick the Chariot because movement already belongs to it. Keep the Hanged Man’s identity: [arcana.md §XII](/home/betty/Projects/tarrock/docs/design/arcana.md:324) defines “**a slow, steerable descent with modest forward drift**.” Powered ascent would substantially change that meaning. The Fool’s wake also “**changes no traversal**”; it cannot power flight.

**Reasons.** Flight supplies perspective, direct routes and enjoyable movement. It does **not** solve the recommended globe’s distances: at **50 m/s**, a 30° trip takes **8.7 hours**, pole to pole **52 hours**. Making those journeys fifteen and ninety minutes respectively requires approximately **1,745 m/s**. That speed would dominate the experience. Waystations still carry routine global travel.

Mirrormarsh must refuse aerial descent. Flight cannot expose another delta-cave entrance, activate the Herald early, return to the Cliff or gate the Axis. An overhead visit also cannot silently complete an encounter.

The Noonlands’ clear eye is an office-made exception inside a standing storm, per [rulings §M](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/director-rulings-final.md:238). Flying above the ring can bypass its intended crossing; accept that after flight unlocks or explicitly author the encounter requirement. Night-side cold remains harmless. Weather may reduce visibility. If wind changes drift, lift or ground speed, write a named flight-physics exception alongside sailing; do not smuggle it through body animations.

**Risks.** At 1 km altitude on this globe, the horizon extends **77 km**; at 5 km, **173 km**. Curvature becoming apparent aloft is compatible with ground imperceptibility.

[technical.md §The world in layers](/home/betty/Projects/tarrock/docs/design/technical.md:134) already supplies far stand-ins and speed-aware loading. Flight additionally needs visible-area selection, altitude-aware weather, descent prediction and collision loaded before landing. Required lookahead grows with speed multiplied by loading time. Far scenery needs no universal physics, but its silhouettes and transitions must hold up from above.

For this team, aerial composition, landing animation, camera comfort and validating every exposed roof and mountain backside are substantial craft burdens. More agent code does not replace human visual judgement. Chariot and Overturn both occupy Past: flight must land or dismiss safely without assuming feather-fall is equipped.

**Canon changes:** arcana.md §VII and synergy notes; combat.md §Traversal; world.md §Travel and gate enforcement; technical.md §Layers, §Sky and §Unity streaming; art/audio and animation requirements.

**TBD:** speed, altitude, wind response, flight combat, Pip’s seat and reversed handling.

**Q4. Together**

**Recommendation:** the three wishes can form one coherent design **if walking and climbing serve local discovery, flight serves free movement, and explicit rapid connections carry global distance**. They cannot preserve current travel times, geographic gating and global placement simultaneously.

**Reasons.** Big globe plus climbing works. Climbing plus flight works, provided flight does not make every rewarding ascent pointless. Big globe plus leisurely flight creates enormous journeys. Together they demand a deliberate transit policy and attractive ground-level content.

The smallest useful Unity prototype is **one reusable 1–2 km greybox area**, a procedural coastline extending at least 10 km, and a cheap complete sphere. No new production region is needed.

Include:

1. Radius switches: 10 km for comparison, then 1,000, 3,000 and 6,371 km; fixed eye height and identical camera.
2. Clear sea, haze, trees, a high ridge and distant landmarks to judge curvature.
3. One face with corners, overhangs, masonry and a tree; compare material-rule climbing against unrestricted climbing.
4. Chariot flight, feather-fall and several speeds; landing during tile loading and floating-origin shifts.
5. Mock Mirrormarsh refusal, flooded cave, Herald condition, unreachable Cliff and open Axis.
6. Actual timed journeys plus a globe itinerary showing remaining distance. Compare continuous passage with optional elision.

Profile memory, frame time, loading latency and failed contacts on the actual 16 GB desktop. Let the director play sustained stretches of sparse travel. This can establish feel and technical viability; it cannot prove a whole globe’s content density.

**Risks.** A beautiful coastal demonstration can conceal a tedious global journey. Successful climbing on one clean wall proves little about irregular terrain.

**Canon changes:** record decisions in director rulings first, then update the owners listed above. Write §K’s “**Form: 3D**” into GDD, technical.md §Engine status and the stale form-open summaries. Audit MQ00, MQ04, MQ07, MQ12, MQ16 and dependent quests after traversal rules settle. Honour GDD’s iteration clause: “**things ship later instead**.”

**TBD:** final radius and transit policy remain director decisions after playtesting.

For the director: you can have a globe that feels flat underfoot, climb its ordinary cliffs and eventually fly across it. The price is a different travel design. Plausible movement speeds make globally separated places days or weeks of real play apart; generated wilderness cannot make that automatically worthwhile. Free climbing gives up cliffs as barriers, and flight gives up many forced approaches. Keep the few meaningful refusals, make walking rewarding locally, and decide openly how the vast distances are crossed.