Reviewed the **working tree** on `docs/consistency-fixes`, including round 10. No files changed or subagents used. Arithmetic checked; browser measurements are the caller’s. New numbers and rules below are **judgement calls**, pending playtesting.

**Q1. Recommend a 5 km walked radius and a 1,000 km visual radius.** This can support convincing local exploration. It cannot support physically consistent, unrestricted planetary views.

Use a **3 m/s travel walk**, with slower analogue movement; **6 m/s run**, no separate sprint; **7 m/s horse**, **5.5 m/s cart**; **3 m/s paddling**, approximately **6 m/s cruising boat**. Sailing remains wind-driven and uncapped. Start Chariot tuning above these, around 10 m/s; scheduled passage must respect its existing superiority.

Using \(d=R_w\theta\), \(t=d/v\):

| Separation | Distance | Walk | Run / boat¹ | Cart | Horse |
|---|---:|---:|---:|---:|---:|
| 16° | 1.40 km | 7.8 min | 3.9 min | 4.2 min | 3.3 min |
| 30° | 2.62 km | 14.5 min | 7.3 min | 7.9 min | 6.2 min |
| 53° | 4.63 km | 25.7 min | 12.8 min | 14.0 min | 11.0 min |
| Pole to pole | 15.71 km | 87.3 min | 43.6 min | 47.6 min | 37.4 min |

¹Illustrative boat speed, not a guaranteed sailing time. All figures exclude terrain, stops and encounters.

This preserves the typical “10–15 minutes” and “1–1.5 hours” drafts in [world.md §Travel](/home/betty/Projects/tarrock/docs/design/world.md:240), while acknowledging longer neighbours. Preserve “every region and every main quest is reachable on foot with the starting kit,” subject to the named gates.

The cleaner formulation is **one gameplay globe with a camera-centred render projection**. Angular positions belong to the small globe; displayed distance remains \(s=R_w\theta\), but displayed curvature follows \(R_v\). Undo the small sphere’s curve before applying the gentler curve. This is deliberate spatial distortion.

A terrain-only vertex trick is insufficient: actors, water, particles, normals, shadows, culling and targeting must agree with the projection. Flat charts per region offer simpler local physics but add seam, overlap and navigation problems without fixing the sky. The shared projection is my preference; its integration costs more than its shader arithmetic.

The mismatch, case by case:

- **Landmarks:** preserve walked distance, bearing and identity. Begin testing atmospheric visibility around 2–2.5 km, with terrain breaking sightlines. Beyond that, the projection increasingly stretches arrangements. A distant landmark must not become a differently placed object when approached.
- **Sea and boats:** at 1.7 m eye height, the visual horizon is **1.84 km**, versus **130 m** on the gameplay sphere. Water and hulls must share visual occlusion; small-sphere horizon culling would erase visible boats.
- **Sun:** retain angular geography. Along a route away from the subsolar point, its elevation changes **2.06° per walking minute**, or **4.13° running**. Noonlands to terminator is 7.85 km: 43.6 walking minutes. This motion cannot be hidden without changing the sky contract. Accept it as part of the world’s compressed geography.
- **Moon and shadows:** keep the Moon anchored over Mirrormarsh in angular coordinates, with size/distance expressed consistently in the sky model. Shadows must follow that same sky query and projection. Separate fixed lighting would contradict “one sun, one moon and one sky” ([§Time](/home/betty/Projects/tarrock/docs/design/world.md:539)).
- **Peaks and climbing:** a 500 m summit on the visual sphere has a **31.6 km horizon**—longer than the small globe’s circumference. Unlimited clear summit views are incompatible with this treatment. Free climbing therefore makes limited distant visibility a permanent artistic commitment.
- **Balloon:** even 100 m gives a 14.1 km visual horizon. Its ceiling controls exposure and workload; it does not mathematically conceal the mismatch.
- **Circumnavigation and poles:** canonical angular coordinates must return to the same saved place. Use continuous orientation frames across poles, not longitude-based camera resets. Keep the Axis’s latitude-dependent celestial beacon, blending into its local column near arrival.
- **Climate, winds, tides and currents:** preserve angular sampling. Tidal phases and release timing remain unchanged; amplitudes stay in gameplay metres. Bake downhill rivers from gameplay terrain. Transfer climate wind/current directions and explicitly calibrated speeds into local physics; never multiply them by the visual-radius ratio.
- **Map:** retain canon’s “cards laid on a table,” showing real route lengths and travel estimates. It represents gameplay geography.

Layer rule: **sky** uses angular place and analytic celestial geometry; **climate** retains nominal Earth dynamics—“Dynamics use a nominal Earth radius” ([climate report](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate-v2-report.md:166)); **local weather, ground and people** use gameplay locations/metres; **loader distances** use gameplay metres while visibility uses the render projection. Only presentation uses \(R_v\). Save angular position, height and stable tile identities, never projected coordinates.

**Canon changes:** world.md §§Spread, Layout, Travel, Time, Hydrology; combat.md §§Traversal, Horses, Passage, Water; technical.md §§Layers, Sky, Saved values, Unity streaming; explicitly supersede rulings §N.6’s true-sphere requirement. **TBD:** whether the director accepts moving skies and restricted summit visibility.

**Q2. Recommend world-owned, tethered balloons, with Overturn supplying the glide.**

Give each balloon **60 m of tether**, anchored no higher than **40 m above sea level**: maximum passenger altitude **100 m**. The rope visibly explains the limit and prevents repeated midair deployment from accumulating height.

Ordinary Minor craftsmanship needs no new Major power. The Hanged Man then owns letting go, suspension and changed perspective. Its existing promise is “a slow, steerable descent with modest forward drift” ([arcana.md §XII](/home/betty/Projects/tarrock/docs/design/arcana.md:324)). Prototype **2 m/s forward, 1 m/s downward**: roughly 200 m maximum still-air reach from 100 m, with no lift-gaining thermals.

A Bindle balloon is charming, but requires resolving “Once known, usable anywhere, always” and the attack/hit snap-back rule. A world balloon avoids imposing unexplained location restrictions on an unfolding. It can always lower its passenger safely; Overturn must be equipped for the optional glide.

Place the first balloon near the Gallowwood approach, intended for developing players but accessible out of order. Learning to use it awards no Trump or Calling reward. Pip needs a seat and a defined descent attachment.

Gate consequences:

- Mirrormarsh’s refusal covers the whole protected volume, including descent; ordinary lantern light never qualifies.
- Add an explicit Cliff return refusal by every route. Height alone cannot protect it.
- Axis access stays open; neither balloon nor Overturn becomes necessary.
- Delta caves and the Herald retain their existing conditions.
- The standing storm may obscure and buffet the craft, but grants no damaging heat or premature thunder. Aerial shortcuts into the eye are acceptable; its clear sky remains office-made.
- Night-side cold changes presentation, not lift or grip. Balloon stops use sheltered anchors.

**Risk:** this provides short aerial excursions, not free airborne roaming. High climbs still expose Q1’s problem.

**Canon changes:** combat.md §Traversal and a balloon subsection; arcana.md §XII’s drift tuning; world.md §Hard and soft gates; characters.md’s operators/Pip; technical.md’s wind-carrying exception. **TBD:** wind authority, landing controls and final altitude after the summit test.

**Q3. Recommend authored route composition over deterministic generated terrain.**

At \(R_w=5\) km, total surface is **314 km²**. Dry land is unchosen: a *budget assumption* of 60% gives **188 km²**, requiring climate revalidation.

The existing [§Layout](/home/betty/Projects/tarrock/docs/design/world.md:20) implies:

- **31 road links:** 14 rim-chain edges, 15 Longroad spokes, two inner links.
- **One Longroad ring:** approximately 17 construction stretches if its 15 junctions, Wheelhouse and Veil are distinct.
- **Three underground descents**, plus the separate one-way Cliff leap.
- **At least three river trunks:** two Confluence feeders and the outlet.
- Coast-route count is unestablished; provisionally budget **four coastal itineraries**, sharing terrain where appropriate.

That is approximately **58 route packages**, excluding the leap and town interiors—not 21 connections.

As an initial envelope, **150 km of routes × 50 m detailed width = 7.5 km²**, plus **4.5 km²** of hubs and special sites: **12 km² deliberately composed**. Actual lengths must replace this allowance. Surrounding generated land remains traversable, climbable and visually reviewed.

My capability judgement: trust agents first with reproducible heightmaps, drainage, road splines, placement masks, scripted dressing and Blender kitbashing from an approved kit. Blender exposes mesh construction/editing through its [Python API](https://docs.blender.org/api/current/bpy.types.Mesh.html?highlight=transform); that capability does not establish artistic quality. Organic sculpting, animation and spatial storytelling need repeated human assessment.

The director must approve route intentions, landmark silhouettes, kit/style examples and final playable journeys. Review each route using fixed ground/aerial screenshots, traversal video, reverse approaches and off-road climbs. Cross-model judges identify defects; human play decides composition and boredom. Require readable navigation, credible drainage, clean contacts, distinctive silhouettes and convincing backsides.

Distribute roughly **six optional temples**, each with a different central interaction, alongside shrines, working inns, named travellers and landscape set pieces. Earn progress through navigation, discovery and consequential help. Leave quiet stretches; vary route structure and purpose rather than scattering interchangeable rewards.

**Canon changes:** technical.md §Ground’s “Authored ground wins” should include agent-built, director-approved content; world.md §§Layout/Hydrology; art-audio.md’s kit/review standards; quest slate. **TBD:** surveyed route lengths, land fraction and content density after one complete corridor.

**Q4. Recommend continuous first journeys; folding is optional convenience.**

Pole-to-pole walking fits 87 minutes before detours; a complete circuit takes **175 minutes**. Exploration can exceed any session, so inns and persistent saves must support stopping midway.

Allow optional **dozing to the next stop on previously travelled paid cart/boat routes**. Advance the ordinary travel duration, clock and every climate step; do not complete skipped encounters. This changes passage’s real-time presentation and must be explicit.

Walking offers inspection and climbing; horses offer responsive movement with ownership, rough-ground reluctance and spooking; carts offer company and rest; boats offer currents, wind and shoreline perspectives. Worked passage stays active: canon says “the crossing is the shift” ([callings.md](/home/betty/Projects/tarrock/docs/design/callings.md:96)). Sleeping through it should not award performed work.

**Canon changes:** world.md §Travel/Time; combat.md §Passage; callings.md §Working your passage. **TBD:** stops, fares, shift accounting and dozing eligibility.

**Q5. Recommend testing the visual compromise before expanding content.**

The main conflicts are clear summit views versus compression, free climbing versus prescribed approaches, and aerial exposure versus streaming/content quality.

The iGPU risk is the visible scene: vegetation overdraw, shadows, water, clouds and uploads. Use instancing, restrained materials, cheap far stand-ins and bounded near physics. Prepare mesh data off-thread where supported by Unity’s [MeshData API](https://docs.unity.com/en-us/engine/6000.0/script-reference/unityengine/mesh/meshdataarray); budget activation, collider work and uploads separately. “Async” alone does not establish hitch-free streaming.

The smallest useful next prototype is **one Unity coast corridor, 2.62 km long**, with a 500 m climbable hill, boat, three landmark distances, tethered balloon and glide. Include independent radii, the actual angular Sun/Moon, two streaming boundaries, polar/wrap debug positions and mock gate volumes. Compare clear and hazy views at ground level, 100 m and 500 m.

On the director’s laptop, provisionally target **720p/30 fps**, recording frame-time tails and boundary spikes. Prefetch landing areas as well as travel direction. No main-thread whole-grid rebuilds at distance thresholds. This validates geometry and feel, not finished climbing animation.

**Canon changes:** combat.md §3D traversal/Weather; world.md §Gates; art-audio.md’s cliff rule; arcana.md §§III, IV, XVI and MQ00/04/12/16 for bypasses. Preserve “no stamina mechanics”; weather never changes grip. Align GDD/technical.md’s stale form statements with §K’s “Form: 3D.” **TBD:** exact Intel hardware, budgets, climb transitions and accepted visibility.

For the director: a five-kilometre walking world can give you worthwhile journeys within an evening while looking gently curved nearby. The price is visible sky movement and carefully limited distant views, especially from mountains. Try that bargain first. Tethered balloons preserve the Hanged Man’s descent, and agents can build substantial routes, but your judgement of those routes—and the view from their highest points—remains decisive.