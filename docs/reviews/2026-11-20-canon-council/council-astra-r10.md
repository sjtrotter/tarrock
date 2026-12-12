Reviewed the **working tree** on `docs/consistency-fixes`, including the latest rulings. No files changed; no subagents used. Recommendations below are proposals, not new canon.

**Q1. Globe size — recommendation**

**Judgement call:** use **R ≈ 3,000 km** as the first serious prototype target for an unobtrusive ground curve. Test smaller radii against it before choosing. This gives an ordinary-looking, approximately **3.2 km sea horizon** at 1.7 m eye height. “Imperceptible” needs a visual acceptance test, not just a radius.

**Reasons.** Trees, terrain and haze can conceal a much smaller sphere. Clear water exposes it through distant objects disappearing bottom-first; a short draw distance merely conceals the evidence. At R = 3,000 km, ground drops below the local tangent by **0.17 m over 1 km**, or **4.17 m over 5 km**. A geometric sea horizon extending 5 km requires roughly **7,350 km radius**. Horizon distance and tangent drop are not themselves measurements of the horizon’s visible bow.

High ground changes the test: at 100 m elevation the horizon is **24.5 km** away; at 1 km altitude, **77.5 km**. Flight should reveal the globe eventually. Promising invisible curvature at every elevation would contradict wanting a true globe.

I checked the supplied numbers using \(d≈\sqrt{2Rh}\), \(L=πR\), and \(t=L/v\). The travel targets imply **6.88–10.31 km radius** at 6 m/s. The table is sound approximately; its 5 km drop on a 5 km sphere exceeds the small-angle approximation’s useful range—exact drop over that surface arc is **2.30 km**.

At R = 3,000 km:

| Journey | Distance | At 6 m/s |
|---|---:|---:|
| Prototype neighbours, 16–53° | 838–2,775 km | 39–128 hours |
| Typical neighbour, 30° | 1,571 km | 73 hours |
| Pole to pole | 9,425 km | 436 hours |

These are unobstructed running times. Actual walking takes longer. Thus [world.md §Travel](/home/betty/Projects/tarrock/docs/design/world.md:240)’s “10–15 minutes” and “1–1.5 hours” cannot survive alongside the current placement.

Horses and the Chariot improve local travel; even a hypothetical 12 m/s horse takes **36 hours** between typical neighbours. Passage supplies company, not shorter geography. The sail is downwind-only; the float follows currents. Neither guarantees useful destinations. Waystations remove repeat journeys after MQ07, but do not solve the initial journey.

Three honest arrangements exist:

- **Keep global placement:** compact inhabited places amid extensive wilderness, continuous walking routes, and optional early passage time-skips. My preference, but this explicitly changes real-time passage and weakens MQ07’s exclusive role in compressed travel.
- **Cluster all regions:** preserve meaningful inter-region walks, but abandon the opposed Noonlands/Mirrormarsh and polar arrangement. One small continent cannot contain antipodes.
- **Keep everything literal:** accept hundreds of hours travelling. Mathematical reachability survives; the practical promise of an early finale does not.

**Risks.** The surface is **113 million km²**. Streaming does not author it. Procedural terrain, drainage, vegetation and selective authored landmarks become essential; repeating noise across empty country is not compelling exploration. Smaller land coverage reduces authoring, not distances.

[technical.md §Layers](/home/betty/Projects/tarrock/docs/design/technical.md:134) already specifies double coordinates and a floating origin. Extend these through collision, radial gravity, navigation, water, saves and camera—not just rendering. The coarse climate can retain its nominal Earth dynamics; document the conversion to gameplay distances and wind units. Preserve celestial angular sizes by coordinating body sizes/distances, then recheck eclipse geometry and the red moon’s shadow coverage across the 8° tilt.

**Canon changes:** world.md §Spread, §Layout, §Travel, §Time; technical.md §Layers, §Sky, §World streaming; combat.md §Passage if journeys can skip; GDD §Project Scope/playtime.

**TBD:** final radius, clear-weather visibility, regional footprint, passage compression and clock advancement, practical starting-kit access to the Axis.

**Q2. Free climbing — recommendation**

**Judgement call:** allow sustained climbing on ordinary solid surfaces, including natural rock, without exhaustion. Accept that cliffs cease being access controls. Replace their function with route choice, exposure, encounter difficulty and discovery—not hidden fatigue.

**Reasons.** [combat.md §3D traversal](/home/betty/Projects/tarrock/docs/design/combat.md:182) explicitly says “No free-climb” and “the game has no stamina mechanics.” Reversing the former does not require reversing the latter.

Climbing can be slow, deliberate and vulnerable without being resource-limited. Gaps, body clearance, reachable contacts and enclosed spaces still matter. A continuous climbable face should remain climbable indefinitely. Rain-induced slipping, ice-dependent grip or cold slowing would introduce numerical weather effects; they cannot quietly enter under [technical.md](/home/betty/Projects/tarrock/docs/design/technical.md:111)’s “animation only, never speed or any number in play.”

Retain these distinctions:

- **Mirrormarsh:** true-light refusal covers every approach, including descending from above. Its requirement checks the carried Trump, not sunlight or equipped status.
- **Delta caves:** remain physically inaccessible underwater until MQ14; audit roofs, cracks and gravity-flip interactions.
- **Herald:** MQ13 gates the encounter, never passage through the Hollows.
- **Axis:** always accessible; climbing and flight may simplify approach.
- **Cliff:** “touches nothing” and permits only its one-way departure. Unlimited flight defeats mere height. Its status outside the Spread needs an explicit, legible supernatural refusal.
- **Set-pieces:** the Emperor’s four Edicts remain objectives. The Tower’s “ascent is the fight” requires redesign if flight can reach the summit. Mandatory exact ascent and unrestricted flight cannot both be promised.

These distinctions follow [world.md §Gates](/home/betty/Projects/tarrock/docs/design/world.md:219); set-piece routes are not additional region locks.

The Fool climbing because something interesting lies above fits innocence, curiosity and recklessness. It should belong to the starting body, not a Trump. Bloom then needs a useful remaining role—creating a missing connection, for example—rather than granting access to walls everyone already climbs.

**Risks.** Arbitrary geometry requires stable contact selection, limb reach constraints, body clearance, corner transitions and moving-surface support. IK places limbs; it does not supply convincing weight, anticipation or recovery. Use authored movement phrases with procedural contact adjustment; reserve bespoke handholds for deliberate encounter choreography.

The sculpt needs deformation-ready shoulders, hips, wrists and hands; costume, Bindle and Pip need traversal solutions. Cameras must handle overhangs, narrow spaces and changing gravity. Every roof and backside becomes playable and testable.

Shipped precedents illustrate different bargains: *Breath of the Wild* makes climbing a stamina decision ([Nintendo guide](https://media.nintendo.com/zelda/breath-of-the-wild/assets/ExplorersGuide.pdf)); *Grow Home* made procedural, independently controlled hands central to its personality ([Ubisoft](https://news.ubisoft.com/en-us/article/7fDmgKCCwWJQtyoVoOvvGM/get-ready-to-grow-home)). **My inference:** a deliberately awkward robot tolerates motion that would undermine the Fool’s believable body. Neither precedent makes polished arbitrary climbing automatic.

**Canon changes:** combat.md §Traversal/Weather; world.md §Gates; arcana.md §§III, IV, XII, XVI; art-audio.md’s true-cliff rule; animation manifest; MQ04/MQ12/MQ16.

**TBD:** overhang grammar, climbing controls, fall consequences, Pip’s route, and encounter-specific exceptions.

**Q3. Flight — recommendation**

**Judgement call:** choose **a steerable airborne form of Triumph’s mount**, acquired at MQ07. That is intended mid-game, but may happen early because quest numbering is not progression order.

**Reasons.** Three candidates:

1. **Chariot carriage:** directed movement and mastery become piloting; reversed loss of control becomes overshoot and difficult braking. This extends an existing traversal identity.
2. **Strength’s willing bird companion:** courage and gentleness earn cooperation; domination would contradict the upright card. Strong tone, but substantial creature animation and companion behavior.
3. **Bindle kite:** the Fool’s Air association and unexpected provisions support it. However, it risks making the bundle solve everything and crowding feather-fall.

These are interpretations, not claims that the cards literally prescribe flight. The Chariot has the strongest existing mechanical home: [arcana.md §VII](/home/betty/Projects/tarrock/docs/design/arcana.md:212) calls its summonable mount “The traversal headline.”

Keep flight in **Triumph’s Past expression**, with no fuel or disguised stamina. Do not require Triumph plus Overturn simultaneously: [the synergy note](/home/betty/Projects/tarrock/docs/design/arcana.md:582) already identifies their conflicting Past slots. Feather-fall retains personal, precise descent where a carriage cannot fit; summoning and clearance rules must make that distinction real.

Flight cannot rescue the large globe’s pacing. At **30 m/s**, a typical neighbour takes **14.5 hours**; at **100 m/s**, **4.4 hours**. Crossing it in 15 minutes requires about **1,745 m/s**—a fundamentally different experience.

**Risks.** Flight bypasses roads, enemies and climb puzzles. Preserve the hard exceptions above, but never add an aerial lock around the Axis. Expect to redesign encounters rather than surround every interesting roof with prohibitions.

The Noonlands’ storm must remain a standing ring around its office-made clear eye, closing after release. Before the Tower, it cannot acquire thunder merely because flight needs danger. Night-side cold cannot become damage or a survival meter.

For flight, I favour wind affecting the vehicle, consistent with sailing, while bodily weather reactions remain cosmetic. This requires resolving an existing contradiction: [§Layers](/home/betty/Projects/tarrock/docs/design/technical.md:201) says local layers never change “a number in play,” while sailing already reads physical wind. Gusts may change handling; weather must never eliminate required access.

At 1 km altitude, far terrain/cloud stand-ins must cover tens of kilometres; the near physics ring need not. Prefetch must consider speed, turning, descent and landing. Minimum advance distance includes **speed × worst loading latency**, plus braking and safety margins. High-speed descent is the dangerous case.

Flight also adds takeoff/landing animation, camera comfort, wind audio, Pip carriage and aerial world inspection. On this team, integrating and judging these together is harder than writing flight controls.

**Canon changes:** arcana.md §VII/reversed burden and synergy notes; combat.md §Traversal; world.md §Gates/Travel; technical.md §Layers/Sky query, including altitude; MQ07; art/audio and animation specifications.

**TBD:** speed, ceiling, clearance, midair summoning/dismounting, reversed handling and wind authority.

**Q4. Together — recommendation**

**Judgement call:** climbing and flight can coexist on a large true sphere. **They cannot preserve the current short travel times and global placements.** Flight also reduces climbing’s value wherever it can land; climbing must remain rewarding through intimacy, access and discovery.

**Reasons.** My preferred direction is meaningful local walking and climbing, optional compressed long passage, and Chariot flight for freely chosen aerial exploration. Keep continuous physical routes, but describe their extraordinary lengths honestly.

The smallest useful Unity experiment is **one coarse sphere plus one representative terrain patch**, not 22 finished regions:

1. Toggle radii of 10, 300, 3,000 and 6,371 km. Include a clear coast, distant landmarks, woods and viewpoints at ground level, 100 m and 1 km.
2. Provide a five-kilometre walking route, a hundred-metre climbing face, corners/overhangs, a moving platform and an enclosed space. Use a jointed stand-in so contact quality is visible.
3. Add crude carriage flight, feather-fall, wind, storm/eye presentation and streamed terrain tiles. Place the 22 region markers at their prototype coordinates; show honest journey estimates.
4. Test aerial gate approaches, early Axis access, attempted Cliff return, rapid descent, save/load while climbing, and repeated tile crossings. Measure frame time, peak memory and loading stalls on the actual desktop.

**Risks.** A capsule-only demo can prove movement while hiding animation failure. A pretty coastline can hide streaming failure. Automated checks can verify access and persistence; the director must still judge motion, boredom, wonder and camera comfort. Unlimited development time does not remove that human validation bottleneck.

**Canon changes:** apply the owning-doc amendments above together with dependent quests. GDD §Form/Scope, technical.md §Engine status and README must reflect the existing 3D ruling. Preserve historical 2D records. [GDD §Iteration clause](/home/betty/Projects/tarrock/docs/GDD.md:88) says “nothing ships below the quality bar”; this prototype tests the design, not a schedule-saving reduction.

**TBD:** the director’s acceptable journey duration, the perceptual threshold for curvature, and whether compulsory ascent sequences justify explicit exceptions.

The three wishes can make a coherent game, but the present map and travel promises cannot all remain. A convincingly large globe creates enormous distances; climbing removes cliff barriers; flight removes many climbing challenges. Keep the freedom, make the few exceptions visible, and decide whether long journeys are experienced or compressed. Let the prototype demonstrate those consequences before treating any of these proposals as settled canon.