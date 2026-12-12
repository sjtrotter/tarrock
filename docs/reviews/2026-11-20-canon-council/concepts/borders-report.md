# The Mirrormarsh–Gallowwood border: options

Exploration for the lead. This is read-only on canon and changes nothing in `docs/design` or `docs/quests`. The tests use the climate v2 proxy (`climate2.js` `scorePlacement`, a 732-cell climate run in both the held and the turning sky) and its adjacency rule. Under that rule, two regions "touch" when no third region is nearer their midpoint and they are at most 60° apart.

## What canon says

- **The border itself.** world.md §Layout adjacency, rim order: "… Mere – Mirrormarsh – Gallowwood – Dim – Spire …". Regions touch by road unless marked otherwise.
- **The Undervault's descents.** The Undervault "is off the surface rim: three descents, from the Mirrormarsh, the Gallowwood, and the Dim" (§Layout).
- **Already flagged as strained.** world.md:105–110 calls this border "strained by the placement bands … TBD at the globe prototype". The same passage flags the Gallowwood's descent into an Undervault that lies under the night side. "They stand until the prototype proves or breaks them, and no new border is added meanwhile."
- **The Gallowwood's placement.** "Moved sunward, a living wood near the cold". Low latitude, "whether in the living band or on its twilight edge" is TBD (§Layout table). Its pall is "stalled evening".
- **The Mirrormarsh's placement.** It is fixed at the night side's far point (lat 0, lon 180). Its interior is hard-gated on true light, and "the gate is applied on entry to the region from any neighbour" (§Hard and soft gates). By water too: combat.md:241.
- **Travel time.** Neighbouring regions are about 10–15 minutes apart on foot; pole to pole is about 1–1.5 hours (§Travel on the globe, a draft).

**Grep of `docs/quests`.** No quest names this border or a road between the two regions. The only line that names both is MQ15:42 and :659 (the Undervault's three descents, which one is the Gate Stair still TBD). MQ12 and MQ18 enter their regions without saying from where. SQ-GALLOWWOOD-03:52 mentions "descents" in passing.

## The geometry, measured

- **Current width.** At the searched placement the border is **95°** wide. Along the straight route, 47% is land, with one sea gap of about 51°.
- **Why it can't close.** The Mirrormarsh sits 180° from the sun. A Gallowwood at distance *d* from the sun is therefore at least 180 − *d* from the Mirrormarsh. A held living wood needs *d* ≲ 95°, so the border can never be narrower than about 85°.
- **Sliding the Gallowwood toward the Mirrormarsh** (8°N, held climate):

| Gallowwood longitude | Border width | Held climate | Cost |
|---|---|---|---|
| −84 (searched) | 95° | 10 °C, forest | — |
| −100 | 80° | 1.4 °C, **tundra** | wood identity breaks |
| −115 | 65° | −5.7 °C, **ice** | wood identity breaks |
| −130 | 50° | −10 °C, ice | border closes, but Gallowwood–Dim opens to 73° |
| −145 | 36° | −13 °C, ice | Gallowwood–Dim opens to 86° |

- **Annealing with the border as a hard constraint** (a 10-point penalty, 100 iterations). The best result still leaves the border at **65°**, with the Gallowwood iced over (24°N, −118). It cannot have both.

## Options

**A. Move the Gallowwood onto the night side to close the border.**
- **Breaks:** "moved sunward, a living wood near the cold" (world.md §Layout table and §Regions), which was a round-6 director-approved move. Gallowwood–Dim opens instead.
- **Touches:** world.md Layout table, Gallowwood sketch, round-6 rulings.
- **Verdict:** No. It undoes a ruling to save a line on a diagram.

**B. Keep the border as a long road across the night side.**
- **What it is:** the two regions keep their rim adjacency, but the "border" is a long road (or road plus ferry: the route has a sea gap of about 50°).
- **Cost:** 95° is about five ordinary borders, roughly 50–80 minutes on foot at the draft travel targets. It needs a land bridge or a ferry; a land bridge makes the route 100% land in the land model and costs no identity.
- **Touches:** world.md §Layout adjacency (mark it as a long road, not a touching border) and §Travel (a slow-passage route; ferry and carter TBD there already). No quest text.
- **Upside:** it is order-independent, and the Mirrormarsh's true-light gate still applies on entry, as canon says.

**C. Replace the surface border with the Undervault passage.**
- **Why it fits:** canon already gives the Undervault descents from both regions.
- **Where it would sit:** placed midway under the night side (12°N, −140°), the Undervault is 41° from the Mirrormarsh and 54° from the Gallowwood, both inside the touching limit. It is 79° from the Dim, its third descent, so that link stretches instead. Every climate identity still holds.
- **Cost:** it turns the Undervault, a Band 3 region, into a through-route between Band 2 and Band 3 regions before MQ15.
  - The Mirrormarsh's light gate must still bite at its descent, because the gate reads entry from any neighbour.
  - MQ15's "which descent is the Gate Stair" TBD becomes load-bearing.
  - world.md's line 108 strain (the Gallowwood's descent under the night side) is resolved rather than broken.
- **Touches:** world.md §Layout (adjacency and the Undervault paragraph), the Undervault sketch, MQ15:42/:659 staging, and SQ-GALLOWWOOD-03 (descents).

**D. Add an intermediate place on the night-side road.**
- **The Veil doesn't help.** It sits on the Longroad 61° from the Mirrormarsh and 66° from the Gallowwood, so routing through it makes the path longer (127°), not shorter.
- **A new waypoint would.** A new place midway (a night-side hamlet, a frozen ferry crossing) would split the 95° into two borders of about 48°.
- **Cost:** that is new canon, and world.md forbids adding a border "meanwhile". It would need a director ruling and a home in world.md §Regions or §Travel.
- **Verdict:** I have not designed one; that is a design call.

**E. Reshape the land.**
- Land changes don't move angles. A land bridge (tested: 100% land along the route, no identity cost) only makes B walkable without water.
- On its own it fixes nothing.

**F. Drop the border.**
- **What it means:** remove Mirrormarsh–Gallowwood from the rim cycle. The rim stops being a cycle and becomes a chain from the Mirrormarsh round to the Gallowwood. Both regions still meet the Longroad by their spokes, and the Undervault links them underground.
- **Cost:** none in climate.
- **Touches:** world.md adjacency (the "rim cycle" wording and the wheel diagram, which is already marked "pre-globe"), and nothing in quests.
- **Downside:** the Gallowwood and the Mirrormarsh become reachable from each other only via the Longroad or the Undervault.

## Lean

**C, backed by B.**
- **Make the Undervault the real link.** Canon already gives it descents from both regions. At a midway placement under the night side, both descents fall inside the touching limit with every climate identity holding. It also turns world.md:108's other strain (the Gallowwood's descent into a night-side Undervault) into the design rather than a problem.
- **Keep the surface as a long night-side road** (B), with a land bridge or a ferry leg and a slow-passage route, so the link isn't only through a Band 3 region.
- **What breaks.** The Undervault–Dim descent stretches to about 79°: it needs a long stair-road, or the Dim should move toward the night side (untested). MQ15's Gate Stair TBD gains weight.
- **Not A.** Option A breaks a director ruling.
- **The cleanest single canon edit is F** (drop the border, keep the spokes). I'd take it only if the director doesn't want the Undervault to be a crossroads.

To reproduce: `node climate2-borders.mjs sweep` and `node climate2-borders.mjs hard 100` in this folder. The `hard` option now lives in `scorePlacement` (`o.hard`). The Undervault-midway placement is *not* written into `PLACEMENT`, which is unchanged.
