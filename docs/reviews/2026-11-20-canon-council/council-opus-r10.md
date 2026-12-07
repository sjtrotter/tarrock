# Council round 10, Opus seat

**Headline.** Climbing anywhere and flight beyond fast travel are both wishes for *physical* travel. A globe big enough to hide its curve makes physical travel too slow to cover the distances, so fast travel becomes the main way round: the outcome the director asked to avoid. (The brief's table checks out. Canon's 1–1.5 h pole to pole at 6 m/s gives R ≈ 7–10 km.)

## Q1. The globe's size

**Recommendation.**
- **The number.** "Imperceptible on the ground" means **R ≈ 300 km**, with a range of 250–500 km. Hiding the curve from summits too takes about 1,000 km. Flight shows it at any of these sizes.
- **My advice (judgement call): don't take it.** Keep a true sphere of R ≈ 8–10 km, the "small **globe**" canon already describes (world.md §The Spread), and own the curve as part of the storybook look.

**Why 300 km.**
- **The sea gives a small world away first.** At 100 km the sea horizon is 580 m off, close enough that wave texture still shows at the edge, and a boat's 2 m hull goes under at 1.2 km. At 300 km the horizon is 1 km and hulls go under at about 2.1 km, which haze can cover. Players will sail, and canon makes sailing physically real.
- **On land**, terrain and trees hide the curve from R ≈ 150 km.
- **On high ground**, a 500 m hill on a 300 km globe sees what a passenger in an airliner sees over Earth: the curve just at the edge of visibility.

**What 300 km does to §Travel on the globe.**
- **Every distance grows about 30×.** Neighbours 16–53° apart become **84–277 km**, or 3.9–12.8 h of running. Pole to pole is 942 km, **about 44 h**.
- **The clock collides.** A year is 28 days, "about 11" hours of play (world.md §Time). One walked hop takes **10–32 in-game days**, so a season turns between neighbours. Pole to pole on foot is about four years.
- **The light stops changing on foot.** An hour's run moves the sun about 144° on a 9 km globe but about 4° on a 300 km one. Rounds 6–9's sky works *because* the world is small.
- **No packing helps.** Placement is by light, and the Noonlands and the Mirrormarsh are fixed antipodes. Land smaller than the sphere shrinks what has to be built, not any hop.
- **Nothing physical covers the distance.** A sail at 8 m/s or a balloon on a 15 m/s wind takes 3–5 h a hop. Only fast travel, or passage that skips time, does it.
- **The founding rule** ("reachable on foot") survives only as a technicality.
- **Ground to fill.** The surface is 1.13 million km². Even 9 km is about 1,000 km², against the 15–30 km² this team can fill by hand (the r2 estimate). GDD §Iteration clause says scope pressure "reduces region *size*"; this design does the reverse.

**If the director holds to it: the Wide World.**
- Mostly sea: cheap to build, and rich in canon (currents, tides, sailing).
- Authored region hearts in generated land, using an erosion pipeline (it meets the hydrology rule by construction; tiled bakes on 16 GB).
- The Band 1 regions placed close together near the Cliff's landing.
- Passage played as an abridged journey that runs the clock. Canon already guarantees "a rest's catch-up equals playing through".
- The founding rule restated: "reachable with the starting kit and the world's passages; no Trump is ever a key".

**Build costs.**
- **Precision** is already solved by doubles and a floating origin (a float32 at 300 km resolves about 3 cm).
- **Climate** works in angles, so it is fine at any size.
- **The sky** doesn't depend on the radius if the moon's distance and size are set in globe radii. The Axis's "height equal to the viewer's latitude" is pole-star behaviour at any R.
- **A latent error:** technical.md's "A cell is far wider than anything the Fool can see" is false on a 9 km globe, where cells are about 0.5 km, so layer 3 must hide the grid.

**Risks.**
- **Wide World:** an empty planet with fast travel as its spine.
- **Little World:** the director dislikes the visible curve (the horizon dips 1.1°, and towers sink with distance).
- **R ≈ 30–50 km is the worst of both:** the curve still shows, and travel is 3–5× canon.
- **The flattened-ground trick** (technical.md's own option) breaks once there is flight.

**Canon changes.**
- world.md §The Spread and §Travel on the globe.
- technical.md §The world in layers (the globe-size TBD and the cell line).
- Wide World only: world.md §Time and combat.md §Passage.

**TBDs.** The radius and the haze, both from the prototype.

## Q2. Free climbing

**Recommendation.** **Yes, from the start, with no stamina.**
- **The rule.** Replace the material rule with: *anything with holds climbs (built, grown, broken or living rock); only overhangs and true cliffs refuse.* True cliffs are rare, smooth and unmistakable, used only where canon needs a wall.
- **The limits** are time and falling, never a meter.
- **Judgement call:** no Trump owns climbing.

**What replaces the soft gates.** The soft gates are not keys (everything is "reachable on foot"), so free climbing breaks *routing*, not progression.
1. **Time.** Draft: climbing at a third of walking pace, so the path round usually wins.
2. **The fall.** Fall damage stands until Overturn ("Fall damage ceases to exist", §XII), and feather-fall becomes the climber's safety net.
3. **Exposure.** No fighting on a wall, and a hit knocks the Fool off, the twin of "a hit on the water drops the Fool into it".
4. **Trumps change role.** Bloom's vine bridges overhangs and true cliffs at marked points. Overturn's bubble turns an overhang into a floor, which answers its open 3D Present TBD.
5. **Judgement call:** what an office holds in its act refuses a grip outside its encounter, and touching a set-piece (the Spire's hung masonry, the colossus) starts it. This extends "the office's own effects never move".

**Hard gates under free climbing.**
- **The Mirrormarsh** already refuses "climbing, or air".
- **The delta caves** are underwater.
- **The Herald** is a quest gate.
- **The Axis** stays open; light is not a surface.
- **The Cliff** floats, so there is nothing to climb up, and its sides are *the* true cliff. Add it to the hard-gate table: "never, by any route".

**Weather never touches grip.** If rain or ice changed climbing, it would break "look, never speed" (combat.md) and "Looks, not rules" (technical.md). combat.md's existing "ice is slick" already strains against this, so fix it too.

**Build cost: high.**
- **Precedent.** BotW's surface-attached mode with IK hands and feet is the proven model. Uncharted-style authored holds can't scale. Later *Assassin's Creed* games let players climb almost anything with no meter, and climbing became the straight-line default; hence the limits above.
- **Animation is the bottleneck.** About 20 clips, sourced from AI mocap of the director's own video or from retargeted placeholders, then polished by agents. Getting them to the bar is hard with no animator.
- **Rig.** Climbing is the harshest pose set for shoulders (arms overhead, gripping, Bindle clearance). Feed that into the sculpt and retopo **now**.
- **Camera** is the hardest single piece.
- **Level design.** Every roof becomes a floor and every back a front. Quest spaces need logic for entry from above, and generated rock needs colliders good enough to climb.
- **Testing.** Climb-bots sweeping for stuck spots and unintended access: well suited to agents.

**Tone and card.**
- **The card.** The RWS Fool stands at a cliff edge with mountains behind him: curiosity upright, recklessness reversed. A Fool climbs the bell-tower because it is there.
- **The animation.** Eager scrambling, never parkour grace.
- **The rhyme.** *Up by effort, down by faith*: the leap and feather-fall.
- **Not Strength.** Her office is "the hand that may never tire", and a Trump making the Fool tireless would celebrate her burden.
- **Pip** turning up at the top by a dog's route is a running comic beat.

**Risks.** Limits set too soft flatten the routing, and the camera and animation may miss the bar.

**Canon changes.**
- combat.md §3D form (the rule and the limits) and §Weather and the body.
- world.md §Hard and soft gates (the geography paragraph and a Cliff row).
- art-audio.md rule 5 and GDD.md pillar 4.
- arcana.md §III, §IV, §XII and §XVI.
- MQ04, MQ07 and MQ16, with MQ09 to check.
- GLOSSARY *True cliff*.

**TBDs.** Climb speed, the overhang angle, Pip, and which offices' works refuse a grip.

## Q3. Flight

**Recommendation: the Bindle's balloon** (working name).
- **What it is.** The lantern's flame under the opened sack, a sky-lantern the Fool hangs beneath, with Pip aboard.
- **Who teaches it.** A learned knot taught by a Minor (lean Wands), never a Major.
- **How it moves.** It drifts on the real wind, and the Fool controls only height (burn up, vent down): **the float of the air.**
- **When.** Mid-game, set by where the teacher stands (lean a Band 2 region, after sailing).

**Candidates.**
- **The balloon (pick).** "The Fool is the card of Air" (world.md §The Fool's wake), and the bundle is "the provision they already carry". A balloon is a *hanging*, the Hanged Man's humble cousin, and leaves his glide alone ("a sail, never a wing", r4). It is Verne and Oz, pure storybook.
- **The Chariot taking wing** (the RWS winged disc). It is fast, but the card is a procession on the ground and its burden, momentum, is Phaeton's warning. It also deepens the Past-slot clash and is the worst case for streaming. Second choice.
- **A tamed great bird.** There is no bird on Strength's card, it needs a bespoke rig with no animator, and it rivals the Chariot. Reject.

**What it does.**
- **Travel.**
  - *Little World:* pole to pole takes about 30 min on a 15 m/s wind: freedom, not a skip.
  - *Wide World:* a hop takes about 3 h, so the balloon doesn't cover the distance.
  - *Routes:* while the Sun is held, the wind runs sunward low down and nightward high up, so the player navigates by choosing a height. The spin reroutes everything after.
- **Gates.**
  - The Mirrormarsh's fog turns a balloon back.
  - The polar cloud deck refuses the Cliff: rise into it and you come out under it.
  - *Judgement call:* the Axis's still air ("Weather never touches it") settles a balloon at its edge, and the Fool walks in.
- **Weather.**
  - Wind moves the balloon, as the sail canon allows; rain, heat and cold never change lift.
  - The Noonlands' low inflow carries a balloon over the storm ring into the eye. That is a shortcut, not a gate.
  - Thunderstorms: TBD.
- **The sky.** From 1–3 km up, the Little World is a ball with day and night sides at once and the Axis column rising. It would be the strongest image in the game.
- **Streaming.** Ring sizes are set by height, not speed. The Little World (about 1,000 km²) fits whole as far stand-ins; the Wide World needs planetary LOD.
- **Climate.** The model needs a second wind level, aloft.

**Cost: low to moderate.** Buoyancy and a wind sample, one envelope, about six poses for the Fool and one for Pip. Landing on slopes and in trees is the hard part.

**Risks.**
- Landing anywhere.
- Streaming at altitude.
- The "any attack input … snaps the Bindle back" rule needs an air rule (lean: nothing hostile aloft).
- No hovering, or the balloon trivialises climbing.

**Canon changes.**
- combat.md §Unfoldings (a row, the air rule, and the Open question).
- world.md §Hard and soft gates and §What the Stall holds (wind aloft).
- technical.md (the two-level wind and rings by altitude).
- characters.md §The Minors.
- GLOSSARY.

**TBDs.** The name, the teacher, the ceiling, tethering and thunderstorms.

## Q4. Together

**The coherent design** is the **Little World, climbing almost anything, and the balloon**: walking is the base, climbing gives vertical freedom, the balloon gives horizontal freedom at the wind's mercy, and the curve is the reward from the air. The founding rule and travel targets stand as written.

**What fights.**
- **The big hidden globe fights both other wishes.** Climbing is local, physical flight is too slow, and so fast travel becomes the spine.
- **The flattened-ground trick fights flight.**
- **Climbing and the balloon cooperate** only if the balloon stays imprecise.

**The prototype: one small Unity greybox, "the Test Hill"** (within the bounded-ops rules).
- **The ground.** A curved patch about 20 km across, with exact curvature on a slider for R = 10, 50, 100, 300 and 1,000 km. It holds a meadow, a 500 m hill, a sea with a boat sailing away, a 60 m tower, trees and adjustable haze.
- **Stand.** A 6 m/s capsule. The director names where the curve vanishes, on land and at sea.
- **Climb.** An outcrop, a ruin, a tree, an overhang and one true cliff. A surface-climbing controller with placeholder IK, a tunable speed, fall damage, a thrown rock that knocks the Fool off, and a stand-in for Pip catching up. Pass if routes still matter without a meter.
- **Rise.** A balloon in a two-level wind. Pass if the drift is a joy, and the director sees the curve from 2 km.

Run the radius test first; canon waits for his feel.

**Canon, doc by doc.**
- **world.md:** §The Spread, §Travel on the globe, §Hard and soft gates and §What the Stall holds.
- **combat.md:** §3D form, §Weather and the body, §Unfoldings and Open questions.
- **arcana.md:** §III, §IV, §XII and §XVI.
- **technical.md:** both layered sections.
- **Also:** art-audio.md rule 5, GDD.md pillar 4, characters.md §The Minors, the GLOSSARY, and MQ00, MQ04, MQ07, MQ09 and MQ16.

---

**Summary for the director.** For nobody on the ground to see the curve, the globe's radius has to be about 300 km. At that size every distance in canon gets 30 times longer: neighbouring regions sit 4 to 13 hours' run apart, a season passes during a single walk, the sun barely moves as you travel, and nearly all the land has to be generated. Worst of all for what you asked, no boat, balloon or pair of legs can cover those distances, so fast travel becomes how everyone gets around. My honest advice is to keep the small true globe canon already has, about 9 km in radius, and make its curve part of the storybook rather than hide it. On that world, climbing almost anything from the first step works with no stamina bar. Climbing is slow, falls hurt until the Hanged Man, and you can't fight on a wall, so the path round still matters. For flight, give the Bindle a balloon, learned mid-game, that goes wherever the real wind blows. Rising in it to see the whole round world, day on one side and night on the other, would be the most beautiful moment in the game. Before any of this goes into canon, stand on a small Unity test hill where a slider changes the world's size: feel where the curve disappears, climb a ruin, ride the balloon, then decide.
