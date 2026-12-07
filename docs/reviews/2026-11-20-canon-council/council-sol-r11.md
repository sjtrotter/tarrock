Reviewed the working tree on `docs/consistency-fixes`, including my round-10 review and the other seats. Nothing changed; no subagents started. Browser measurements below are the caller’s.

**Q1. Recommendation — judgement call: \(R_w=5\) km; \(R_v=1,000\) km. Treat the latter as a rendering parameter, not a second physical planet.**

The travel target should determine the walking radius. A brisk, game-like **3 m/s walk** gives:

| Mode | Speed | 16° neighbour | Typical 30° | 53° neighbour | Pole–pole |
|---|---:|---:|---:|---:|---:|
| Walk | 3 m/s | 7.8 min | 14.5 min | 25.7 min | 87.3 min |
| Run | 6 | 3.9 | 7.3 | 12.8 | 43.6 |
| Horse, cruising | 8 | 2.9 | 5.5 | 9.6 | 32.7 |
| Cart | 5.5 | 4.2 | 7.9 | 14.0 | 47.6 |
| Coracle, paddling | 4 | 5.8 | 10.9 | 19.3 | 65.4 |
| Boat, favourable sailing | 8 nominal | 2.9 | 5.5 | 9.6 | 32.7 |

No separate sprint: running remains sustainable. The cart satisfies **walk < cart < run < horse**. Sailing’s figure is illustrative, preserving its uncapped wind-driven rule; the Chariot should cruise faster than ordinary horses.

Arithmetic: \(d=R_w\theta\), giving **1.40/2.62/4.63 km** between those neighbours and **15.71 km** pole to pole. These exclude detours, climbs and stops. This preserves [world.md §Travel](/home/betty/Projects/tarrock/docs/design/world.md:240)’s “every region and every main quest is reachable on foot with the starting kit,” while meeting its typical walking target.

The mismatch needs explicit boundaries:

| Case | Recommendation and unavoidable cost |
|---|---|
| Distant landmarks | Project actual destinations at their walked distances. Use terrain occlusion and atmospheric perspective beyond roughly 2–3 km. Expect changing bearings and distorted distant silhouettes; never substitute a fake landmark that cannot be approached. |
| Sea and boats | Warp water and boats together. At 1.7 m eye height, \(R_v\) gives a **1.84 km horizon**. Hull disappearance must follow that rendered water, rather than the small globe’s occlusion. |
| Held Sun | Keep the real angular sky. Towards the terminator, its elevation changes about **2.06° per walking minute**, twice that running. Noonlands-to-terminator is **7.85 km / 43.6 walking minutes**. This visibly reveals the small world; haze cannot conceal it. |
| Bound moon | Keep its Mirrormarsh anchor, shared phase, shadow and eclipse calculations. Its changing elevation and nearby parallax also reveal scale. Do not introduce regional skyboxes. |
| Shadows | Nearby shadows follow the visible Sun. Geometry, normals and shadow passes need the same projection. Far terrain requires lighting appropriate to its own angular location. |
| High peaks | A clear 500 m summit defeats the disguise: the nominal visual horizon is **31.6 km**, approximately the entire walking circumference. Distance haze and screened views can help; unrestricted clear panoramas cannot remain geometrically honest. |
| Free climbing | Preserve it, including natural rock. Therefore summit visibility cannot be controlled by making inconvenient mountains unclimbable. Weather never changes grip. |
| Balloon | Low altitude reduces exposure; it does not solve the summit or sky problems. See Q2. |
| Circumnavigation | Save one global position; wrap it continuously. Circumference is **31.42 km**, or **174.5 walking minutes**. The camera-centred projection has no globally valid, seamless distant embedding. |
| Poles | Use coordinate charts without latitude singularities. Preserve equinox horizon light and the approximately 8° seasonal excursion. The Axis retains its specified latitude-dependent apparent elevation. |
| Climate and wind | Sample by global angular position. Preserve the climate’s existing nominal Earth dynamics radius; explicitly calibrate gameplay wind units. |
| Tides and currents | Tide phase follows the shared sky and clock; amplitudes remain authored. Currents follow sculpted basins, with the report’s proposed local sailing layer. Neither uses \(R_v\). |
| Map | Keep the canonical cards-on-table presentation, with honest route distances and ETAs. An optional globe overview shows the small world’s geography, rather than promising a walkable 1,000 km sphere. |

This follows [world.md §Time](/home/betty/Projects/tarrock/docs/design/world.md:508): “no region has a sky of its own.” **Option 2 can conceal ground curvature; it cannot conceal every consequence of small geography.**

The cleaner implementation is **one small globe plus a local projection**: convert angular separation to walked metres, then apply gentle visual curvature around the player. A shader is inexpensive compared with drawing distant content, but needs matching CPU query/inverse transforms, object orientation, conservative culling and shadow handling. Simply flattening rendered terrain above spherical colliders will produce contact errors.

Flat physical charts stitched between regions simplify local physics but introduce distortion, seams and transition work. Drawing two complete globes creates duplicate authority and alignment problems. Neither is preferable.

Layer rule: **sky uses angular geography; climate uses its Earth-calibrated dynamics; local weather, ground, people and loading use walked metres; final rendering alone uses \(R_v\)**. Preserve doubles and floating origin. The climate report already says “the world’s walking scale is separate.”

**Canon changes:** world.md §Spread, §Travel, §Time’s geometric interpretation; technical.md §Layers, §Sky and §Saved values. Explicitly supersede rulings §N.6’s true-sphere requirement. **TBD:** acceptable haze, summit visibility and sky movement, tested together.

**Q2. Recommendation — judgement call: start with tethered world balloons, followed by the existing Hanged Man glide.**

Use modest sky-lantern balloons operated by Minors. This suits the Fool’s curiosity and Air association without inventing another Trump expression. [arcana.md §Design rules](/home/betty/Projects/tarrock/docs/design/arcana.md:9) says “when a mechanic idea conflicts with the card, the card wins.”

Choose **60 m of tether**, with launch sites at **40 m elevation or below**: a maximum viewpoint around **100 m above sea level**. The rope supplies an understandable limit; thin air at that height would not.

However, **no useful balloon ceiling alone hides the mismatch**. At 100 m, the visual horizon is 14.1 km. Restricting it geometrically to 3 km would require a ceiling of only **4.5 m**. The proposed cap therefore depends on atmospheric perspective and deliberately composed launch views.

The balloon raises and returns its basket. Stepping out uses XII Past, whose canon is “a slow, steerable descent with modest forward drift” ([§XII](/home/betty/Projects/tarrock/docs/design/arcana.md:324)). Prototype approximately **1.5:1 horizontal descent range**, not powered soaring. Without XII, the basket remains a safe return route. Pip needs an explicit, safe accompaniment rule.

Place the first near the Gallowwood’s exit: intended midgame, still rushable. This makes climbing useful everywhere and balloons occasional ascent opportunities.

Mirrormarsh refuses aerial entry; the flooded caves and Herald condition remain. Give the Cliff an explicit cloud-sea return refusal covering every approach. The Axis stays open. Balloons remain beneath the standing storm’s roof; aerial entry into its eye is an optional shortcut. Night-side cold changes presentation, never lift, grip or health. No added thunder before the Tower.

**Canon changes:** combat.md §Traversal/Passage; arcana.md §XII’s glide tuning; world.md §Gates; characters.md’s operators and Pip rules. World balloons avoid changing the Bindle’s unfolding contract. **TBD:** portable balloon later, wind handling, launch views and glide feel.

**Q3. Recommendation — judgement call: author a connected travel network inside generated country, with agents executing explicit compositions.**

The globe has **314 km² of surface**, not necessarily land. At a provisional 60% land coverage, that is **188 km² of land**; final coasts remain TBD.

The current adjacency specifies:

- **14 rim links**, after removing Mirrormarsh–Gallowwood.
- **15 spokes** to the Longroad.
- **2 inner links** through Hollows to Axis.
- **3 Undervault descents**.
- **One causeway ring**, provisionally divided into three production packages around Longroad, Wheelhouse and Veil.

That is **34 off-ring connections plus the ring: approximately 37 work packages**. The Cliff leap is separate. Rivers and coast routes have no canonical segment count yet; inventory their reaches against this network before adding alternative connections.

Budget roughly **140–180 km of route centreline**, pending placement and detours. Forty-metre authored ribbons occupy **5.6–7.2 km²**; regional hearts bring deliberately composed ground to approximately **8–10 km²**. Wider silhouettes and views still need art direction.

Agent capability is a production judgement, not a quality guarantee:

- Strongest: constrained heightmaps, drainage checks, scripted placement, masks, collision/LOD generation and deterministic regeneration.
- Useful with a fixed style kit: Blender kitbashing, simple architecture, rocks and vegetation variations.
- Weakest without human direction: distinctive terrain composition, convincing erosion, visual storytelling and coherent animation.

“Authored ground wins,” says [technical.md §Layers](/home/betty/Projects/tarrock/docs/design/technical.md:134). Agent authorship can satisfy that rule when it embodies reviewed intent.

The director must choose silhouettes, palettes, arrival views, route rhythm and memorable discoveries. Review fixed screenshots **and traversal recordings**, then play the route. Cross-model judges can flag repetition and clipping; they cannot certify that walking feels earned. Automated checks cover drainage, connectivity, climbing traps and performance.

Give each connection one distinctive change of place. Spread perhaps **six to eight substantial optional ruins or temples** across the network, alongside ferries, inns, shrines, workers and quiet stretches. Avoid a dungeon quota and encounter tables. Reward attention, navigation and local stories.

**Canon changes:** world.md §Layout/Hydrology/Travel; technical.md §Authored ground; art-audio.md’s regional kits; local quest sketches. **TBD:** coasts, surveyed lengths and a director-approved exemplar corridor.

**Q4. Recommendation: keep optional passage elision for long journeys; walking does not require folding roads.**

A typical neighbour fits comfortably. A pole crossing takes **87 minutes before content**, or **113 minutes with 30% route meander**. It can exceed a session once discoveries matter.

Provide stopping places and resumable travel. On long **paid** passages, offer conversation followed by sleep until a named landing. Advance the actual remaining journey time on the clock and run climate catch-up. Preserve the **24-minute day**, encounter holds and noon admission; travel never adjusts arrival to satisfy a gate.

Worked passage remains played work: [callings.md §Working your passage](/home/betty/Projects/tarrock/docs/design/callings.md:96) says “the crossing is the shift.” Sleeping earns no Calling credit.

Walking offers discovery and climbing; horses offer active steering and companionship but balk at rough ground; carts offer rest and conversation; boats offer currents, wind and onboard work.

**Canon changes:** combat.md §Passage’s real-time rule; world.md §Travel; callings.md §Working your passage; technical.md §Time/catch-up. **TBD:** eligible services and stops.

**Q5. Recommendation: prototype the combined illusion before changing canon.**

The principal fights are **free summit access versus concealed geography**, and **long views versus iGPU cost**. The curvature shader itself is comparatively small work.

Extend the existing browser page with the two scales, angular Sun/moon, one 2.62 km route, existing hill/boat, tether and glide. Include an accelerated wrap test. Judge sky movement, landmark stability and summit views with haze both enabled and disabled.

Then port that patch into Unity to test contacts, climbing and streaming on the actual laptop. Use Forward rendering, instancing, short shadow range and inexpensive cloud layers; Unity recommends [Forward for low-end platforms](https://docs.unity.com/en-us/engine/6000.0/manual/render-pipelines/universal-render-pipeline/introduction/urp-concepts/rendering-paths/comparison). Build tile data in jobs—supported by [MeshData](https://docs.unity.com/en-us/engine/6000.0/script-reference/unityengine/mesh/meshdata)—and budget uploads, collider activation and scene activation separately. Prefetch for descent and landing as well as speed. Floating-origin shifts must not rebuild the world.

**Canon changes:** technical.md §Streaming/Precision/Saves; combat.md’s natural-rock refusal and weather wording; world.md’s explicit Cliff gate; art-audio.md’s true-cliff rule; arcana.md §III’s climbing-vine role; affected encounter and animation specifications. Record accepted decisions in director rulings first. **TBD:** initial 720p/30-fps acceptance target, memory budget and measured hitch limits.

For the director: a five-kilometre walking globe can give you satisfying journeys while the ground looks gently curved. The price is accepting that the sky and clear summit views still reveal a small world. Low balloons and feather-fall can make lovely local shortcuts, while agents build a carefully directed road network. Test those views and one enjoyable journey together before committing to the illusion.