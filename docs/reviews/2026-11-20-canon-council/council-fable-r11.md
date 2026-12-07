# Council round 11: Claude Fable seat

Read-only; nothing edited. I recomputed every figure below. Estimates and judgement calls are marked.

## Q1. Two radii

**Recommendation: R_w = 8 km (walked), R_v = 1,000 km (seen), ground drawn out to 8 km and haze beyond.** Option 2 works on the ground. It strains at height, and the haze has to carry that.

**Why 8 km.** One degree is 139.6 m. Roads wind, so I multiply great-circle distance by 1.3 (my assumption). With that factor, running lands on canon's own draft: "about 10–15 minutes on foot between neighbouring regions, and about 1–1.5 hours pole to pole" (`world.md` §Travel on the globe). At 10 km every time grows 25% and the land 56%.

**Speeds (proposal):**
- Walk 2.5 m/s, as a toggle.
- Run 6 m/s, the default.
- No sprint: "the game has no stamina mechanics" (`combat.md` §3D form), and a sprint with no cost is just the run.
- Cart 5 m/s: under the run, twice the walk, as the director ordered it.
- Horse 12 m/s.
- Chariot mount 18 m/s (my assumption; canon only requires it fastest).
- Ferry 4 m/s; coracle paddled 2.5 m/s; float and sail take the current and the wind.

| By road (×1.3) | Distance | Walk | Run | Cart | Horse | Chariot |
|---|---|---|---|---|---|---|
| 16° | 2.9 km | 19 min | 8 min | 10 min | 4 min | 3 min |
| 30° | 5.4 km | 36 min | 15 min | 18 min | 8 min | 5 min |
| 53° | 9.6 km | 64 min | 27 min | 32 min | 13 min | 9 min |
| Pole to pole | 32.7 km | 3.6 h | 91 min | 109 min | 45 min | 30 min |

Pole to pole at a run is 3.8 game days; canon says "three or four".

**Where the mismatch shows**

- **Distant landmarks.** The lens unrolls the small globe round the camera, which stretches far things sideways by a/sin a: 4% at 4 km, 10% at 6 km, 19% at 8 km. Draw full ground to 6 km and silhouettes to 8 km. Past that a landmark hazes out or becomes a sky-layer object. Canon already treats the Axis this way: "a height equal to the viewer's latitude".
- **Sea horizon and boats.** These use R_v only. Eye-height horizon is 1.84 km, and a 2 m hull is gone at about 3.8 km. Open sea has no features, so it can run to the true horizon.
- **Sun.** Elevation comes from walked latitude: 1° per 140 m, or 2.6° a minute at a run, against 15° a minute for a freed sun. Zenith to terminator is 12.6 km, about 45 minutes by road. I would treat this as the design working ("each placed where the light suits it"), since nobody can measure it against the horizon. The real tell is inside one view: 6 km spans 43° of sun angle. So the light must be computed per place (one dot product per vertex), not from one directional light.
- **Moon.** Same rule from its anchor. No new problem.
- **Shadows.** Cast only in the near ring, where the sun angle varies by under 1.5°. Far shading is baked from local sun angle.
- **High peaks.** Cap summits at about 400 m (judgement call). From 400 m the true R_v horizon is 28 km and the drawn ground ends at 8 km, leaving a haze band about 1.5° thick.
- **Free climbing.** Bounded by the same peak cap. A 400 m face at 1 m/s takes under 7 minutes.
- **Balloon height.** See Q2. The worst case leaves a haze band of about 2.8°.
- **Walking round.** Exact: 50.3 km, 2.3 h running a great circle. The feet walk a true sphere, so there is no seam.
- **Poles.** A camera-centred lens has no pole. Storage needs a cube-sphere atlas, not latitude and longitude tiles.
- **Climate and wind maps.** Patterns stay in degrees. The storm's 2–3° a day is 280–420 m on the ground. Felt wind stays in metres per second, so a 10 m/s sail crosses 30° (4.2 km) in 7 minutes. That is quicker than a horse's 8 by road and close to the Chariot's 5. Canon says "no speed cap", so flag it.
- **Tides and currents.** Heights and metres per second are used as given. Unaffected.
- **Map screen.** Canon covers it: "cards laid on a table". Never show a scaled globe in play.

**Layer rule.** Angles are true everywhere. Metres are walked metres. R_v exists only in the last vertex stage of the loader's draw. In `technical.md` terms: layers 1–2 work in angles, layers 3–5 and saves, physics, AI and raycasts use R_w, and layer 6 alone applies R_v.

**Cleaner formulation (recommended): one globe and a lens.**
- The world is a true sphere of 8 km, stored as heightfield tiles on a cube-sphere. Play runs in the camera's flat local frame, where metric error across a 300 m ring is 0.015%. This removes r10's tilted-terrain problem.
- The draw step drops each vertex by d²/2R_v.
- Cost: a few operations per vertex, nothing on an Intel iGPU. The technique shipped on handhelds (Animal Crossing).
- Costs elsewhere: every shader (grass, water, particles, shadow casters) needs the same include; culling bounds need 32 m of padding; colliders must be re-baked off-thread on re-base.

**Alternatives**
- Flat charts per region, stitched: cheapest, but the stitches are seams, and canon says "Region borders are not loading seams".
- A true big sphere with time-skipping passage: the director set it aside.
- R_v eased down with height: it would shrink the haze band but the world would visibly bend as you rise. Test it, do not assume it.

**Risks:** the haze band at height; a shader that forgets the include tears visibly.

**Canon changes**
- `world.md` §The Spread, §Travel on the globe.
- `technical.md` §The world in layers, closing TBD.
- `director-rulings-final.md` §N.6: "true sphere" becomes "a true sphere underfoot, drawn with a gentler curve".

**TBDs:** winding factor, peak cap, R_v between 300 and 1,000 km.

## Q2. Balloon, then glide

**Recommendation: the Bindle's sky-lantern unfolding, my r10 pick, now with a fixed arc.** It rises 250 m above the ground it left, hangs, then settles.

- **Carrier.** "The light is the bag itself": the lantern knot swells into a sky-lantern and the Fool hangs beneath. The Fool is the Air card and the bundle is "the provision they already carry". "No Arcana hands one over" holds because Minors teach it, as with the sail (lean: Swords folk).
- **Cap, in world terms.** A traveller's lamp, "a light, never a true light", has only so much lift. The cap must be a fixed number, since layers 3–6 "never decide … a number in play". It launches only from standing ground.
- **The number.** 250 m above launch. From a plain the haze band is 0.7°. From a 400 m summit (650 m up) it is about 2.8°. At R_v = 300 km that worst case falls to about 1.7°.
- **Arc (my numbers).** Rise 3 m/s, sink 1.5 m/s, about 4–5 minutes aloft. It is an arc like a jump, with no bar on screen. Drift is the real wind, which canon lets "drifting things" read: about 2–3 km downwind at 10 m/s.
- **Glide.** Canon: feather-fall "is literal feather-fall and the game's glide". Without Trump XII the Fool can only ride the lantern down, and a hit means a fall. With Overturn the Fool lets go at the top and steers. At a 4:1 drift ratio (canon: TBD) 250 m gives 1 km. The Hanged Man keeps his headline; the lantern only supplies height.
- **Gates.**
  - Mirrormarsh: canon already refuses "road, water, climbing, or air".
  - Cliff: nothing to launch from over the cloud sea, and its underside sits above the cap. A lantern drifting out sinks into cloud. Where that fall returns the Fool is for MQ00's owner.
  - Axis: "Weather never touches it", so the lantern is becalmed and the Fool walks in.
  - Storm ring: if the model's surface wind converges on the storm, the lantern is carried in and cannot come out, being downwind only. That bypasses the walked crossing and ruling M.4's side quest. Director call.
  - Night side: no change.
- **Arrival.** Band 2, after the sail, and before the Gallowwood by design.

**Risks:** players will expect to steer; the 2.8° haze band.

**Canon changes**
- `combat.md` §Unfoldings (row), §3D form (Gliding), Open questions.
- `world.md` §Hard and soft gates (Cliff).
- `arcana.md` §XII, one cross-reference.
- `GLOSSARY.md`.

**TBDs:** Pip aloft; the ceiling number after the prototype.

## Q3. Corridors

**How much land.** The globe is 804 km². Land share is not in canon; at half it is about 400 km², several times a typical open-world map.

**How much by hand (my estimates from §Layout: a rim chain, a spoke each, the Longroad ring, the Axis road).**
- About 35 road links, roughly 180 km.
- A similar length of river and coast.
- A 200 m swath along those, plus 22 region hearts: about 110 km², roughly 14% of the globe.
- The rest is layer 4's "pure function", and "authored ground wins".

**What agents do well today**
- Heightmaps by script: splines, erosion, river-carving that obeys the hydrology rule.
- Rule placement with masks.
- Checks by bot: route open, sightlines, minutes between beats, climb-fuzzing.
- Screenshot loops with a cross-model judge.

**What they do adequately:** Blender kitbashing from an approved modular kit.

**What they do poorly:** hero silhouettes, vista composition, pacing by feel.

**What the director touches**
- The kit's look, through one golden corridor built to finish first.
- Each landmark's silhouette.
- One line of premise per link.
- A walk-through sign-off at run speed.

**Quality bar**
- No two stops share both a silhouette and a verb.
- From each stop the next landmark is in sight.
- A blind judge cannot sort corridor screenshots from region-heart screenshots.

**In between.** Rule: the middle of a road belongs to the two cards it joins. Each link gets one authored middle (a temple, inn, ford or ruin) whose premise is the meeting of its two Arcana's meanings. That gives about 35 distinct premises, defensible from the cards. Small stops every 1–1.5 km add about 100 more: Waystations, Calling workplaces, shrines, views. Fights are placed only where canon allows: "a spot in the world earns one". No encounter tables.

**Risks:** kit fatigue; off-corridor ground reading empty once climbing lets players leave the road.

**Canon changes**
- `world.md` §Travel on the globe (links and middles).
- `technical.md` layer 4 (corridor masks).
- Each middle goes to its owning doc before any quest uses it.

**TBDs:** link count after placement; land share.

## Q4. Does the road still fold?

**No.** The longest journey is 91 minutes running or 45 on a horse, inside one session, with Waystation rests on the way. Canon stands: "A passage takes real time on the clock".

**One small option (judgement call).** A 53° cart ride is 32 minutes seated. Let the Fool doze to the next stop, with the clock advanced by exactly the ride. This applies only to world-owned passage.

**Beyond speed**
- Cart: hands free, the carter talks, the Fool can work the passage ("the crossing is the shift"), Pip rides.
- Horse: the Fool's own pace and route, but "rough terrain balks a horse".
- Boat: the current and wind decide, there is work aboard, and a hit means a swim.

**TBD:** how a 10–30 minute crossing counts against "the shift's one-hour unit".

## Q5. Together

**Fights**
- Height against the lens. This is the main one, held by the 400 m peak cap, the 250 m lantern cap and haze.
- Free climbing against corridors. Players leave them at once, so the generated ground needs its own bar.
- The uncapped sail against "No passage is ever faster than the Chariot". This holds in letter, since a sail is not a passage, but not in feel on a small globe.
- Streaming. The Chariot crosses a 100 m tile every 5.5 s, which is easy if tiles build off the main thread.
- The hitch the director saw. A fixed ring mesh that reads heights from a texture, snapped to the grid, never regrids.
- Small-globe gravity. None: play runs in a flat local frame.

**Smallest prototype.** Extend `globe-scale.html`:
- Separate R_w (6/8/10/12 km) and R_v (300/600/1,000 km) sliders.
- Sun height from walked latitude, with per-place light.
- An 8 km draw cap and haze.
- The proposed speeds.
- One 30° road with three stops and a middle.
- A 400 m hill and the lantern arc with a glide.
- The snapped ring mesh.

The director runs from noon towards dusk, goes up the hill, takes the lantern, and looks for the haze band. A Unity greybox follows only once the numbers settle.

**Canon by doc**
- `world.md`: §The Spread, §Travel on the globe, §Hard and soft gates.
- `technical.md`: §The world in layers, Unity §World streaming.
- `combat.md`: §3D form, §Unfoldings, §Passage, Open questions.
- `arcana.md`: §XII.
- `callings.md`: §Working your passage.
- `GLOSSARY.md`.
- `director-rulings-final.md`: §E.2, §N.6.

## Summary for the director

Your option 2 works, and the cleanest way to say it is "one small globe underfoot, seen through a lens". I would make the walked globe 8 km in radius and draw it with the curve of a 1,000 km one. Running is then about 15 minutes to the next region and about an hour and a half pole to pole, which is the draft already in canon; a cart is slightly slower than running and a horse twice as fast. The sun visibly sinks as you travel away from the Noonlands, which I think is a feature. The weak point is height: from high up you should see further than the small world can honestly fill, so summits stay under about 400 m, the balloon is a Bindle sky-lantern that lifts 250 m and settles again, and haze covers the rest. The Hanged Man's feather-fall stays the only steerable glide. Agents can build the roads, rivers and coasts by hand, about a seventh of the globe, if you approve one finished corridor as the standard and give each road one line about the two cards it joins. The road does not need to fold. I would add the two sliders and the lantern to the existing browser page before changing any canon.
