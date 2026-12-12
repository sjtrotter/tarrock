# Council round 11, Opus seat

The arithmetic uses arc = Rθ, drop ≈ d²/2R, horizon = √(2Rh), and the lens's sideways squeeze R_w·sin(s/R_w)/s. I worked every figure by hand and checked it again.

## Q1. Two radii, done well

**Recommendation.**
- **R_w = 12 km** (range 10–15; judgement call).
- **R_v = 500 km** to start, tunable from 300 to 1,000. It is one shader constant, so the director can pick it by eye.
- **A cleaner formulation: one globe, seen through a lens.** The world is a true sphere of 12 km, and every rule, system and save uses it. The renderer draws it through a lens centred on the camera. The lens keeps each point's distance and bearing from the Fool and its height above the ground, but lays the point on a sphere of radius R_v. In practice it is a vertex-shader bend, and nothing outside the draw call ever reads R_v.

**Speeds** (judgement calls):

| Mode | m/s |
|---|---|
| Walk (towns, talk, analog stick) | 2.5 |
| Run (the default) | 6 |
| Sprint (no meter; roads and open ground; drops to a run on steep ground) | 8 |
| Cart | 5.5 |
| Horse: trot / canter / gallop | 7 / 11 / 14 |
| Coracle: paddle / sail downwind / keeled world boat | 1.8 / 3–5 / 4–6 |
| Chariot mount | 16 |

The director's cart ordering cannot hold literally on all three counts.
- "Faster than walking" and "a little slower than running" both hold at 5.5 m/s.
- "Slightly slower than horseback" holds only against the trot. Making it hold against the canter would need a horse barely faster than a run, which makes the horse pointless.
- I keep the run as the reference. A cart feels quicker than its number because nobody is steering.

**Trip times** (straight arc; roads add about 25%):

| Trip | Arc | Sprint | Run | Cart | Horse 11 | Chariot |
|---|---|---|---|---|---|---|
| 16° | 3.35 km | 7.0 min | 9.3 | 10.2 | 5.1 | 3.5 |
| 30° | 6.28 km | 13.1 min | 17.5 | 19.0 | 9.5 | 6.5 |
| 53° | 11.10 km | 23.1 min | 30.8 | 33.6 | 16.8 | 11.6 |
| Pole to pole | 37.70 km | 78.5 min | 104.7 | 114.2 | 57.1 | 39.3 |

**Reasons.**
- This keeps canon's own draft at a sprint that feels like a game. world.md §Travel on the globe asks for "about 10–15 minutes on foot between neighbouring regions, and about 1–1.5 hours pole to pole, roughly three or four in-game days". A typical hop comes to 13.1 min, and pole to pole to 78.5 min, which is 78.5 game hours, or 3.3 days.
- The longest hop by road is about 29 min, so a session holds two journeys with their stops.
- If "earned" needs more distance, 15 km gives 16.4 min a typical hop and 98 min pole to pole.

**Where the mismatch shows, and what hides it.**
- **Near field.** Walked ground falls 0.42 m below the tangent at 100 m and 3.75 m at 300 m; the drawn ground falls under 0.1 m. Everything is drawn through the same lens, so drawn things agree with each other. The one tell is that a level straight line seems to rise about 0.4 m over 100 m, which is invisible at fighting ranges. Aiming and picking go through the inverse lens.
- **Distant landmarks.** Bearing and distance are exact, but the lens squeezes things sideways by 1.8% at 4 km, 4.1% at 6 km, 7.2% at 8 km and 11% at 10 km. At 37.7 km the far pole smears into a ring.
  - *What hides it:* haze that thins with distance only, closing the ground at V = 6 km (8 km from summits and from the lift).
  - *Beyond the haze:* only **skymarks**, a short named list (the Axis, the storm wall, the Spire) drawn as sky objects at their true bearing, with a sky rule for their height. Canon already does this: the Axis "stands in the northern sky at a height equal to the viewer's latitude".
- **Sea and boats.** At R_v = 500 km the sea horizon is 1.30 km. A 2 m hull goes under at 2.72 km and an 8 m mast top at 4.13 km, inside the haze, so the slight curve the director liked shows. (At 300 km: 1.01 and 2.11 km.) Distance is kept, so sailing times match what is seen.
- **The sky.** Nothing hides this, and nothing should.
  - The sun moves 4.77° per km walked, about 2.3° a minute at a sprint. Noon to the terminator is 18.85 km, and civil twilight is a band 1.26 km wide.
  - While the Sun is held, walking *is* the clock: you walk into evening.
  - Once the Sun turns, the 24-minute day's own 15° a minute swamps it.
  - The only tell is that the sun moves faster than a big world's would, and a storybook absorbs that.
  - Risk: a region on the twilight ring spans about 10° of sun height across 2 km, so "that light is the region's held hour" becomes a gradient.
- **The moon** follows the same rule. Its numbers are set in globe radii, so they do not depend on the radius.
- **Shadows.**
  - One directional light comes from the camera's own sky query, shadow casters are bent by the same lens, and the cascades stay within 150 m, where the lens is almost identity.
  - The far ground takes the camera's sun (judgement call: the big-world reading).
  - The dusk towards the night side is carried by the haze colour on that bearing.
- **High peaks.** From 500 m the drawn horizon would be 22.4 km, far past the safe radius. Haze at 8 km plus skymarks covers it. The cost: **no vistas of 20 km or more.** That is the one thing option 2 cannot do honestly.
- **Free climbing** is local, and the lens is identity at hand scale. Height views follow the peak rule.
- **Walking all the way round and coming home** is true. The equator is 75.4 km, 2.6 h at a sprint, and you come home. Nothing needs hiding.
- **The poles.** Positions are unit vectors, not latitude and longitude, so the poles are not singular. The compass swings within a few metres of a pole, which reads as storybook.
- **Climate and wind maps** work in angles. The model keeps a nominal Earth radius inside itself ("Dynamics use a nominal Earth radius. The world's walking scale is separate", climate-v2-report).
  - Felt winds and currents are in m/s, unscaled: the sail, the grass, the float.
  - Weather patterns move by angle, so a front moving at 10 m/s on the nominal Earth radius crawls about 1.1 m/s on walked ground (7.8° a game day, 1.63 km per 1,440 s). Clouds streaming fast through slow systems reads as weather.
  - A 3k-grid cell is 0.77 km on the ground, so about eight cells cross a 6 km view, and layer 3's blending matters.
- **Tides and currents** are closed-form functions at the sites, with authored amplitudes, so they do not depend on the radius.
- **The map screen** shows the walked globe (or the cards on a table) with walked distances. It is the only place the true ball is seen.

**The rule: metres are walked, angles are shared, and R_v belongs to the vertex stage alone.**
- **Layer 1, the sky:** angles and globe radii.
- **Layer 2, the climate:** angles, with the nominal Earth radius inside the model only; it outputs m/s.
- **Layer 3, local weather:** walked metres for the size of features, and felt m/s.
- **Layers 4 to 6 (ground, people, loader rings):** walked metres.
- **Also walked:** physics, AI, saves, quests and the map.
- **A lint:** no gameplay assembly may reference R_v.

**The alternatives, and what each costs.**
- **GPU lens (my pick).**
  - Cost per vertex: about 40 ALU operations plus a normal rotation, negligible on an Intel iGPU.
  - Every material and every pass must include it: depth, shadow caster, motion vectors.
  - Culling needs bounds in drawn space, per tile per frame (cheap: a few hundred tiles).
  - Picking goes through the inverse lens.
  - Bonus: nothing is ever regridded, so the hitch the director saw (27k vertices regridded on the main thread) disappears as a class.
- **Regridding on the CPU (what the page does now).** It moves mesh re-uploads through memory bandwidth, which an iGPU shares with the CPU. Reject.
- **Flat charts per region, stitched on the small sphere.** A 2 km chart sags 42 m from the sphere, so the seams show. Reject.
- **One big true sphere with sped-up or folded travel.** At 300 km it is 1.13 million km² of content. Reject.

**Risks.** Third-party shaders and VFX that skip the bend; the lost long vistas.

**Canon changes.**
- technical.md §The world in layers: resolve "how big the globe is" with R_w, the lens and the rule, and fix the cell line.
- world.md §The Spread and §Travel on the globe.
- director-rulings-final.md §N.6 is superseded: "true sphere" holds for the walked world only.

**TBDs.** R_w, R_v and V; the skymark list.

## Q2. Flight: a balloon, then a glide down

**Recommendation: a Bindle unfolding, "the sky-lantern" (working name).**
- **What it is.** The lantern unfolding opened wide over its own flame. The Fool hangs from the staff beneath, with Pip in the sack's mouth.
- **One burn per knot.**
  - It rises at about 2.5 m/s to **200 m above where it was lit** (80 s), and hangs until the flame gutters (40 s more).
  - Then the cooling envelope sinks at about 1.5 m/s (133 s), drifting on the real wind throughout.
  - It can be relit only on the ground.
- **The teacher (judgement call):** a Swords lookout, a Band 2 peak culture (lean: the Bastion).

**Reasons from the cards.**
- **No Major hands it over.** Unfoldings are knot-craft: "the Bindle has always been able to do this", and "the Fool's bundle is the provision they already carry without knowing it" (combat.md §Unfoldings).
- **The cards.** "The Fool is the card of Air" (world.md §The Fool's wake), and Swords is the suit of Air in the Golden Dawn tradition. The RWS Fool looks up into the sky. Reversed, he is recklessness: the wind steers, not you.
- **Not a Trump.** A Trump would add a third traversal effect to the Past slot, where Triumph and Overturn already clash (an open TBD).
- **Not world balloons.** World-owned launch balloons would be launch towers in all but name: usable, but less the Fool's own.

**The cap.**
- *In the world's own terms:* a small flame lifts only so far, and only once per knot.
- *The number:* **200 m.** Above 64 m (V²/2R_v at V = 8 km) the drawn horizon lies beyond the haze, so from the lift the ground always ends in haze, never in a hard edge.
- *Reach per lift:* 253 s aloft in a 5 m/s wind drifts 1.27 km, and a 4:1 glide from 200 m adds 0.8 km. A lift is a shortcut and a view, never travel.

**The glide and the feather-fall.**
- Before the Hanged Man, you ride the envelope down: no fall damage while you hold on, and letting go is an ordinary fall.
- After Overturn, you can let go at any height and feather-fall. Up by fire, down by faith: the director's "balloon plus a glide" is the full kit.
- The drift ratio stays arcana.md's TBD; 4:1 is a placeholder.

**The gates.**
- **The Mirrormarsh** already refuses "entry by any route — road, water, climbing, or air". Its fog loops a lift back out.
- **The Cliff.** Add a hard-gate row: **never, by any route.** The lift reaches 200 m above where it was lit, the Cliff floats higher above its cloud deck than any ground plus a lift, and the knot cannot be learned before the leap.
- **The Axis** stays open. "Weather never touches it", so the lift hangs becalmed at its edge and the Fool walks in.
- **The standing storm and its eye.** The low inflow runs towards the eye, so a lift drifts in over the hot ring: a 1–2 km shortcut, harmless, and allowed. The SLATE side quest still works on foot. Rain, heat and cold never change lift. Thunderstorms after the Tower: **TBD**.
- **The night side.** It works there, a glow over the ice under the red moon.
- **Palls** (judgement call): rising never escapes one, so the Dim's lid is star-blind at any height.
- **A hit aloft** snaps the Bindle back, the twin of the water rule. The Fool falls, and feather-falls after XII. Lean: nothing hostile flies.

**When.** Band 2, typically after the sail. It is never a key, so the order is free.

**Canon changes.**
- combat.md §Unfoldings: a new row, which answers "Whether the Bindle gets any air form is TBD". Also §3D form, Gliding.
- arcana.md §XII.
- world.md §Hard and soft gates.
- characters.md §The Minors.
- GLOSSARY.

**TBDs.** The name, the teacher, the burn and cap numbers, thunderstorms, and where Pip rides.

## Q3. Corridors built by agents

**How much land.** The globe is 1,810 km². The land share is TBD; at half, about 900 km².

**Corridors on the current adjacency.**

| Corridor | Count | Length (estimate) |
|---|---|---|
| Rim road links | 14 | about 110 km (30° typical × 1.25) |
| Longroad ring | 1 | about 38 km (if it lies at 60°N) |
| Hollows road | 1 | about 8 km |
| Spokes | 15 | about 225 km (a guess: about 60° each) |

- Also: the Undervault's three descents (dungeons, not corridors); rivers (the Confluence's two, the Mere's inlet and outlet); and coasts (the southern sea through the delta, others TBD with placement).
- **The spokes are where the wheel breaks on a globe:** about 60% of all road. My judgement, given that §Layout is already "being re-placed": hand-make the rim, the ring and the Hollows road (about 156 km), and make the spokes a few great roads, or generated tracks with hand-made stops.

**Share to hand-make.** The road plus a band of ±100 m either side (about 31 km²), plus 22 region hearts of about 1 km² each: about 53 km², 6% of the land. The rest is built by rules and steered by agents.

**What agents build well today.**
- *Good:*
  - Terrain from procedure plus erosion, steered by the director's coarse sculpt.
  - Road cut-and-fill, bridges and fords, all from splines.
  - Flow maps ("sculpt the terrain, compute the flow").
  - Placement by mask and biome, which is layer 4's pure function.
  - Kitbashed buildings from a modular kit, by script in Blender.
  - Collision checks, climb-bot sweeps and repetition detection.
- *Weak:* composition (where the eye goes), hero silhouettes, taste, and organic hero assets.
- *Review loops:* screenshot loops with blind cross-model judges catch errors (floating rocks, clipping, repetition) but not "feels authored".
- *A dependency:* the director's machine runs under the no-batch-capture rules, and the build host has no GPU, so capture needs a machine of its own.

**What the director touches.**
- The coarse globe sculpt (ranges and coasts).
- Approval of the road splines.
- One composed vista and one temple concept per corridor.
- The kit bible.
- A sign-off walk of each corridor at a sprint.

**The bar and the review process.**
1. A destination or a skymark is always in view.
2. A stop comes every 1.5 km or so (about 3 min of sprint), and no kit cluster repeats within view.
3. Blind judges are asked "made or generated?" on 20 random frames from the road.
4. On the director's walk, any 30 s that could be anywhere fails the corridor.

Promotion runs like a quest's status, through review only.

**What goes in between** (judgement call): **every corridor is a two-card reading.**
- Reading adjacent cards together is traditional tarot practice. Each rim corridor joins two Arcana, so its way-temple (the director's "temples") expresses that pair. The 14 temples are unique by construction.
- **A way-temple** is a 10–20 min traversal ordeal on the base verbs (climb, swim, coracle, lantern), with no boss. It is never a key, and pays a staff head, Renown or a view.
- **Smaller stops** every ~3 km (about 50): inns, fords, shrines, Calling workplaces, Waystations.
- **Beats** every ~500 m, from a kit themed to that corridor.
- **People:** travellers on their schedules, and named ones you meet again further on.

**Not repetitive:** there are no tables. Canon already says "An ambient encounter exists because a spot in the world earns one". Each corridor keeps a deck of road scenes, dealt without replacement from the world seed, so no scene is dealt twice in a deal.

**Earned:** you see the skymark from the start, walk towards it through the stops, and arrive at a composed reveal at the pass or the ford.

**Canon changes.** A corridors-and-stops subsection in world.md; §Layout's spokes; GLOSSARY.

**TBDs.** The names, the counts, which pairs, the land share.

## Q4. Do we still need the road to fold?

**Not for walking.**
- The longest neighbouring hop by road is about 13.9 km, 29 min at a sprint.
- Pole to pole by road is about 47 km, 98 min. That is a long session's walk, but never required in one go: there are Waystations and camps.

**Yes for passage only.**
- At 5.5 m/s a cart takes about 2.4 h pole to pole. Offer "ride it out": the clock and the climate run forward over the rest of the trip, and the Fool arrives.
- Canon already licenses it: "a rest's catch-up equals playing through", and "a passage takes real time on the clock" still holds, because the time passes on the clock.
- "No passage is ever faster than the Chariot" must then be measured on the clock, which means fast travel needs a clock cost. **TBD**; lean: the mount's travel time.

**How each mode feels, beyond speed.**
- **The cart:** hands free; the carter and passengers carry named beats; whittling, the Almanack, Pip asleep on the sacks, the sun sinking as you go; safe; worked passage, where the crossing is the shift.
- **The horse:** you choose the line, but only on the ground. It balks at rough terrain and cannot climb.
- **Boats:** the wind and the current choose. The coracle runs downwind while keeled boats tack, and a hit drops you in.
- **Walking:** the only mode that climbs, and the one where Pip finds things.

## Q5. Together, and the cost

**Do any of them fight?** Nothing fights at the root. The real costs:
1. **The lens against Unity.**
   - Every shader and pass needs the bend.
   - Culling needs drawn-space bounds, and picking needs the inverse lens.
   - Unity Terrain cannot hold curved walked ground, so the ground is custom mesh tiles.
   - It is a one-time cost and can be linted.
2. **The lens against the lift and summits.** Only if the haze is lifted. Keep the haze distance-only and the cap at 200 m.
3. **Agent-built corridors against free climbing.** All generated rock needs collision good enough to climb, swept by climb-bots per corridor.
4. **The Intel iGPU.**
   - The worst view is an 8 km disc with nothing in the way, about 201 km² drawn.
   - Haze is the iGPU's friend: far ring as merged stand-ins, two shadow cascades within 150 m.
5. **Streaming without hitches.**
   - The lens removes the regrid hitch.
   - What remains is mesh uploads, garbage collection and Addressables. Answers: Burst-built tiles, a per-frame upload budget, and loading ahead (canon already says the loader "loads ahead along the direction and speed of travel").
6. **A wording fix:** "held hour" becomes a gradient on the twilight ring.

**The smallest next prototype: extend `globe-scale.html`** (a browser page, light under the bounded-ops rules).
1. Sliders for R_w (8–20 km) and R_v (300–1,000 km), with the GPU lens and no regrid. This doubles as the hitch test.
2. A held sun with the spawn 20° from the terminator, so the director walks 4 km into dusk.
3. The speed table, with a sprint, and a cart that drives the road by itself.
4. The lift: 2.5 m/s up to 200 m, a steady wind, the envelope's sink, and an optional 4:1 glide.
5. Distance-only haze from 4 to 8 km, and two skymarks.
6. A 10 km road with stops at 1.5, 5 and 8 km, to time a hop.
7. An fps readout, run on the director's Intel laptop.

It passes if:
- the curve never reads as fake, on foot or from 200 m;
- a 13-minute hop feels earned;
- the sun's motion reads as evening, not as a bug;
- it runs smoothly on the laptop.

A Unity greybox follows, for the shader include and the physics.

**Canon, doc by doc.**
- **world.md:**
  - §The Spread.
  - §Travel on the globe: targets at the new speeds, and the passage fold.
  - §Hard and soft gates: the Cliff row, the lift, climbing per round 10.
  - §Layout: the spokes.
  - §Time: the held-hour gradient.
  - A new corridors subsection.
- **technical.md:**
  - §The world in layers: the globe-size TBD resolved, the lens and the rule, the cell line.
  - §World streaming: custom tiles, culling and the upload budget.
  - §Performance guardrails: the Intel iGPU as the low-end target.
  - §The sky: globe radii, and m/s against angles.
- **combat.md:** §3D form (speeds, sprint, climbing, gliding), §Unfoldings, §Passage, §Horses (gaits) and §Water (boat speeds).
- **The rest:**
  - arcana.md §XII.
  - callings.md §Working your passage: whether a folded crossing counts as the shift (TBD).
  - characters.md §The Minors.
  - GLOSSARY: the lens, skymark, sky-lantern and way-temple (names TBD).
  - director-rulings-final.md §N.6 superseded.

---

**Summary for the director.** Make the world you walk a true globe about 12 km across the middle (a 12 km radius), and draw it through a "lens" that makes the ground curve like a 500 km world. You can tune that number by eye between 300 and 1,000. Every rule, map and save uses the real 12 km globe, and only the picture is bent. With a game-like sprint of 8 m/s and no stamina bar, neighbouring regions sit 7–23 minutes apart (13 typical), and pole to pole is about 80 minutes, which is what canon already asked for. The bend runs on the graphics card, so the walking hitch you saw goes away, and it costs almost nothing on your Intel laptop. What it can't do is long views: haze closes the ground at 6–8 km, and beyond that only a few great landmarks (the Axis, the storm wall, the Spire) stand in the sky. The sun also moves as you walk, so walking towards the night is walking into evening. I'd keep that as a feature. For flight, give the Bindle a sky-lantern. A Swords lookout teaches the knot. It lifts you 200 m once per lighting, drifts on the wind and sinks gently, and after the Hanged Man you can let go and glide. It can't reach the Cliff or get through the Mirrormarsh's fog. Make the roads between regions by hand, with agents building them from your sculpt and your sign-off. Each one gets a temple drawn from the two cards it joins, plus stops every few minutes and no random encounters. Walking journeys don't need folding at this size; only cart rides get a "ride it out" that runs the clock forward. Next, add the lens, the sun, the speeds, the lift and one 10 km road to the browser page, and walk it on your laptop.
