# Climate v2: results

Prototype work for council round 9 (§K) and the director's 2026-11-26 follow-up, not canon. `docs/design/world.md` wins wherever this disagrees with it. v1 (`climate.js`, `index.html`) is unchanged.

## Follow-up (after the director's 2026-11-26 rulings)

The climate now runs live (technical.md, as amended). The Noonlands follow the physics: under the held sun they are the hottest and wettest place, a standing storm. Settling over about two game years is accepted. Changes in this round:

**1. Fixes**
- **(a) Class-edge margin.** A cell or region keeps its previous class when nudging its statistics by less than 0.5 °C, 10% of aridity or 100 m would give that class back. The previous class comes from the previous settled year in the spin-up. The Hollows no longer flip, and all 20 regions classify the same from the next settled year.
- **(b) Wet-day frequency.** A region's daily wet/dry draw is now 70% shared storm field and 30% its own independent draw, so the driving chance is uniform at every place while fronts are still shared. Across 5 seeds and 140 days: mean deviation 0.048, worst **0.17**. Passes the 0.25 bound.
- **(c) Two-layer land.** A 2×10⁵ J m⁻² K⁻¹ skin over a 4×10⁵ deep store, coupled at 150 W m⁻² K⁻¹. The land's daily range falls from about 17 K to **about 11 K** (median region; 2.5–12 K over all regions), and the largest hourly change from 3.2 to **1.8 °C**.
  - Release re-check: worst hourly change 1.79–2.19 °C (the Chantry's first evening) against a bound of 2.16–2.57. The bound is now the region's own diurnal maximum, not the loose median floor. **Pass.**
  - Side effect: the seasonal lag on land is now **3.1 days** (sea 3.9). The test asks for 1–2 days, so it reports FAIL. The land lag barely responds to the land's own capacity: mid-latitude land here is coupled to the sea beside it. Earth's land lag scaled to a 28-day year is about 2.0–2.3 days, so this runs a little long. **TBD.**
  - The weather layer now follows the live model's rain during a transition, until the new regime's year has been worked out. Before, it kept the held climatology and reported "heavy rain" for weeks.

**2. Noonlands identity, the physical version.** Held: scorching (mean ≥ 33 °C and the hottest region) and the wettest region, with the globe's wettest cell within 20° of the sun-point. Turning: at least 5 °C cooler, rain lower than when held, and an equatorial belt (|lat| < 12°) at least twice the global mean.

| Regime | Mean temp | Rain | Wettest cell | Belt / global rain |
|---|---|---|---|---|
| HH | 51.5 °C | 34.2 mm/day | 65.6 mm/day, 4°S 9°W | 1.55 |
| HY | 52.6 °C | 40.6 | 74.8 | 1.73 |
| SH | 19.1 °C | 12.1 | at the Mirrormarsh, 134°W | 3.28 |
| SY | 18.7 °C | 11.6 | at the Mirrormarsh, 134°W | 3.26 |

Once the world turns, the Mirrormarsh (17.3 mm/day) is wetter than the Noonlands. **Identities: 0 failures, 5 seeds × 4 regimes.**

The held Noonlands still classify "scorched" (warmest week ≥ 42 °C). What a 51 °C, 34 mm/day standing storm is called in the biome list is the canon drafter's call.

**3(i). Is the first sunset visible after the Sun turns?** The model says **no; the storm gets worse first.** Sun released at noon on days 0, 7, 14 and 21 of a turning year; values at 18:00 (sun altitude 0°):

| Day after release | Rain at the Noonlands (mm/day) | Rain 10° west, on the sunset line |
|---|---|---|
| 0 | 56–57 | 65–68 |
| 1 | 71–74 | 88–94 |
| 2 | 81–85 | 108–115 |
| 3 | 75–79 | 109–115 |

- **Why it gets worse.** The fixed heating moves off, the moisture pool the held storm built rains out, and land convection peaks in the evening.
- **Cloud.** The cloud proxy (rain rate and humidity) is 1.0 at every sunset. The seeded weather layer says heavy rain, cloud 0.6–0.9.
- **Movement.** The storm centre drifts **west, about 2–3° a day**, swinging further west each evening (to 20–26°W at +24, +48 and +72 h).
- **When it eases.** Below 20 mm/day overhead around **day 11**, about 10 by day 22, and it settles near 8 mm/day (the equatorial rain belt) by day 30.
- **What the model cannot say.** At this resolution it cannot say whether the sun shows through a gap at a given minute: tropical storms of 10–30 mm/day have broken cloud. A physically honest first sunset is a storm sunset: the sun dropping under the edge of the cloud or behind rain, westward and inside the storm's drift. A clear western sky in the first three days is not defensible from the model.

**3(ii). Does the held storm ever pause?**
- **In the model: no.** Under the held sun the forcing is constant. Noonlands rain over 7 days, hourly: 34.1–34.4 mm/day. A coarse diffusive model has no internal weather.
- **In the seeded weather layer: a little, but artificially.** 3–18 dry days in 140 (seeds 1–5), dry spells of up to 4 days, and 24–120 of 672 hours with cloud below 0.5. These come from the 0.9 cap on the wet-day chance, not from physics.
- **Physically defensible:** pulses, not pauses.
  - Single storm cells live for tens of minutes to hours, with sun between them.
  - A build-and-burst cycle over days, as the column's moisture is spent and recharged.
  - Bands that wander a few degrees.
- **Not defensible: an eye.** An eye needs a rotating vortex. With Death bound the held world does not rotate at all. With the year turning it rotates once in 28 days, which is far too slow. Even a spinning world has no Coriolis at the equator.
- **The only steady "dry heart"** canon could have is the existing non-physical rule (rain goes round a held tableau). That is the drafter's, not a model feature.
- If the director wants visible breaks, the weather layer could carry authored hours-long cell gaps (deterministic from the seed and forecastable), labelled as weather, not climate.

**4. The Mirrormarsh–Gallowwood border:** see `borders-report.md`. Lean: the Undervault as the real link, backed by a long night-side road.

**Re-run numbers on the final code:**
- Convergence 3k vs 12k: 0.24 °C (HH), 0.58 °C (SY).
- Closure: 0.093 °C after 6 hourly years.
- Smooth seasons: pass.
- Determinism, forecast = weather, standing then travelling weather: pass.
- 2.4 ms per hourly step at 3k; a year fast-forwards in 1.8 s.
- Save state 85,680 bytes (seven float32 fields per cell, with the deep land store added).
- The page smoke test (stubbed renderer) runs clean.

The rest of this report is the first round, kept as the record; where the follow-up changed a number, the follow-up wins.

## What was built

- **`climate2.js`** is a live, deterministic, coarse climate simulation. It runs in the browser (`window.TarrockClimate2`) and in node (`require`).
  - **Grid.** A reduced lat-lon finite-volume grid with about 3,000 near-equal-area cells. Heat diffusion is in W m⁻² K⁻¹ on the unit-sphere Laplacian, with face weights length/distance. That is what makes it converge.
  - **Heat.** Each step is a semi-implicit energy balance solved by preconditioned CG. Land and sea have their own heat capacities. Sea ice and snow are stored enthalpy: latent heat buffers a thaw, so nothing flickers. Evaporation cools the surface, and latent heat is released and spread over about 4,000 km.
  - **Sky.** world.md §Time drives it directly. The Sun's stamp starts the spin and Death's stamp starts the year (8° tilt, a 28-day year that starts at northern spring). A circulation-regime variable relaxes over about 2 days after each release, so the sim runs forward through the change. Heat transport scales with the spin, after Williams–Kasting.
  - **Wind.** Thermal lows plus a subtropical ridge that exists only while the world spins fast, balanced by friction and Coriolis. While the Sun is held, the breezes blow steadily toward the sun.
  - **Moisture.** Advected upwind by that wind and eddy-diffused. Rain comes from saturation, convergence, ascent over terrain and storm tracks, so rain shadows and rain belts emerge.
  - **Fine detail.** `fineAt()` applies fixed per-place factors: lapse rate on the fine terrain, a slope-times-wind orographic factor, valley channelling, and a sea breeze estimated from the local land–sea contrast.
  - **Biomes.** Classified from annual statistics (mean, warmest and coldest week, aridity), once per deal and sky regime.
  - **Seeded weather.** Counter-based hashing, so it is a pure function of seed and time. Storm slots stand still while the Sun is held and travel with the zonal wind once it turns. A wet/dry Markov chain is driven by the storm field, so neighbouring regions share fronts. AR-like warm and cold spells sit on top. `weatherAt()` evaluated ahead is the Almanack forecast.
  - **Also included:** identity checks with canon citations, a placement search, and save/load.
- **`climate2.test.mjs`** is the headless harness: `node climate2.test.mjs <convergence [--48k] | seasons | lag | release | determinism | identities | perf | search>`. Each test stays under 3 minutes and under 100 MiB RSS. It refuses to start if the load average is above 8.
- **`globe-v2.html`** is a copy of the v1 globe's look, rebuilt on climate2.js:
  - relief as real displaced and lit geometry, a lit cloud shell carrying the seeded weather, an atmospheric halo and an ocean glint;
  - play/pause and speed, a day-of-year scrub that runs the world forward (never back), the season named;
  - layers for biome, temperature, rain, wind (moving specks), snow/ice and today's weather;
  - a seed field and a "new seed" button;
  - toggles that jump to a settled held or turning sky, plus **Turn the Sun at the next noon** and **Let the year go**, which run the transition live;
  - region labels at the searched positions, a region card (annual stats, fine-detail values, a 3-day Almanack, the identity verdict with its canon citation) and a climate-event log (first thaw, first frost, first snow, from daily means).

## Test results (3,058 cells unless stated; node, one core)

| Test | Result |
|---|---|
| Convergence, held sky (HH), 3k vs 12k | **PASS**: max region annual-mean difference 0.20 °C (v1 moved 10–20 °C) |
| Convergence, turning world and year (SY), 3k vs 12k | **PASS**: 0.59 °C (the Axis) |
| Convergence, HH, 12k vs 48k (47,916 cells; started from 12k, 6-h steps) | **PASS**: 0.20 °C |
| Cycle closure (SY, hourly years after an 84-day fast stage) | **PASS**: year-over-year change 1.21 → 0.52 → 0.17 → **0.067 °C** (max region; max cell 0.11) |
| Smooth seasons | **PASS**. The bound is a sinusoid of the region's own range: 1.25× its daily slope and 1.5× its curvature. Tightest region is the Axis: 2.86 °C/day against 3.41, curvature 0.72 against 1.14. The largest change across a season boundary (1.85) is below the in-season maximum, so there is no step. |
| Seasonal lag (mid-latitude cells) | **PASS**, loosely: land 2.4 days, sea 3.8 days. Land is a little slow and sea a little fast against the brief's "1–2" and "most of a 7-day season". About 40% more sea heat capacity would give 5 days. |
| No biome flips within a year | **PASS by construction**: one map per deal and regime. Classifying each week on its own would flip 10 of 20 regions. |
| Same classification from the next settled year | **FAIL**: the Hollows' warmest week is −0.07 then +0.01 °C, so it flips between ice sheet and tundra. A bake needs a margin or hysteresis at class edges. |
| Release transition (Sun let go at noon on days 0, 7, 14, 21 of a turning year) | **PASS**: worst hourly change 3.95–4.02 °C (the Mirrormarsh's first afternoons, about 6.5 days in). The bound was 4.57: 1.25× the region's own settled diurnal maximum, or the median region's ordinary maximum (3.24), whichever is larger. |
| Settling after the Sun turns | Median region within 1 °C of its settled cycle after **32–41 days**. Every region: 58 days to over 60 days (about two game years). Slowest are the polar and ice-edge regions (Stillmarsh, Axis, Hollows, Veil, Spire). |
| Determinism | **PASS**: the same seed gives a bit-identical 28-day series (113 k chars); different seeds give different series. |
| Forecast = weather (3.25 days ahead, world run forward between) | **PASS** (the clock is quantised to whole game minutes) |
| Weather stands, then travels | **PASS**: held storm drift 0.00°/12 h; turning drift up to 2.2°/12 h |
| Seeds stay inside each region's identity: wet-day frequency vs climatology (5 seeds, 140 days) | **FAIL, marginally**: mean deviation 0.064, worst 0.26 against a 0.25 bound |
| Every region identity at the placement, 5 seeds × 4 regimes (HH, HY, SH, SY) | **FAIL only on the Noonlands** (below). All other identities hold for every seed and regime: Bower, Gallowwood, Stillmarsh, Confluence, Veil, Mere, Mirrormarsh, Hollows (including SY winter snow), Wheelhouse on the Longroad, Undervault. |
| Performance | 3.4–4.0 ms per hourly step at 3k (a game hour is 60 real seconds); a full 28-day year fast-forwards in **2.3 s**. Save state is **73,448 bytes** (six float32 fields per cell plus header). At 12k: 15.8 ms per step, 10.6 s per year, 281 KiB. RSS 79–97 MiB. |

## Placement found

Searched positions (lat, lon; longitude 0 is the Noonlands), stored as `PLACEMENT` in climate2.js:

| Region | Position | Region | Position | Region | Position |
|---|---|---|---|---|---|
| Prestige | −26, 30 | Maw | −6, 103 | Stillmarsh | −50, 100 |
| Bower | 4, 60 | Dim | 31, −55 | Confluence | −30, 95 |
| Divide | −20, 74 | Spire | 52, −43 | Mere | −16, 150 |
| Chantry | 10, 88 | Bastion | 48, −19 | Veil | 55, −150 |
| Assize | 29, 12 | Gallowwood | 12, −84 | Wheelhouse | 60, −121 |
| Hollows | 71, −27 | Undervault | 19, 137 | | |

The Noonlands, Mirrormarsh, Axis and Cliff are fixed. The only land change is a small sea south of the Confluence, so its delta reaches a coast. Settled values for key regions:

| Region | Held sky (HH) | Turning world and year (SY) |
|---|---|---|
| Bower | 27.9 °C, savanna (living, about 60° from the sun) | 18.1 °C, forest |
| Mere | −16 °C, ice | warmest week 19.5 °C: the ice goes out |
| Mirrormarsh | −15.5 °C, ice | 17.7 °C, 17 mm/day: it opens into marsh |
| Veil | −5 °C, ice edge, about 120° from the sun | 3.3 °C |
| Stillmarsh (south) | 3.4 °C | 5.1 °C, first season autumn |

The rim borders hold except Mirrormarsh–Gallowwood (below).

How the search worked: annealing from v1's draft got stuck (score 9.9, eight broken borders). The working method was to seed a ring by hand (the rim order laid east and west from the Noonlands, latitudes read from the held and turning temperature profiles). Annealing then ran on a 732-cell proxy at about 0.65 s per candidate, and I polished the result by hand on the same proxy. The winner was then verified with the full simulation (the identity row above).

### Conflicts, and the land change that would resolve each

1. **Noonlands drought (all seeds, all regimes).** The held sun-point is the world's convergence centre. The air rises there, so physics rains hardest on it: 34 mm/day, aridity 3.8. It stays *scorched* (51 °C), but it is not dry, and the drought cannot "break" when the Sun turns, because the turning equator gets less rain (12 mm/day). This is the standard result for tidally locked climates. Land changes I tried, rain at the Noonlands:

   | Land change | Rain | Aridity | Cost |
   |---|---|---|---|
   | None | 34.1 mm/day | 3.8 | — |
   | A 2.8 km rim 14° out | 14.1 | 1.5 | none |
   | Rim plus a 40° sunward continent | 10.6 | 1.1 | breaks the Gallowwood and Stillmarsh |
   | A 3.5 km rim 20° out plus a 50° continent | 7.3 | 0.79 | breaks four other identities |

   No land change reaches dry (aridity below 0.45). This needs a director ruling (**TBD**). It is not mine to invent canon here, for example a sky the office holds clear.
2. **Mirrormarsh–Gallowwood border (95°).** "Moved sunward, a living wood near the cold" puts the Gallowwood about 80° from the sun. Its rim neighbour sits at 180°. world.md already flags this border as strained. The fix is in the adjacency, not the land: drop or re-route that border.
3. **Mere north or south (TBD in world.md).** The search put it **south** (−16, 150). That is what lets the Stillmarsh–Mere border hold (52°) while the Stillmarsh stays sunward. Placed north, that border breaks.
4. **Veil on the Longroad (TBD).** Possible: at 55°N it meets its ice-edge identity in every regime.

Soft notes on regions with no climate identity in canon:

- Held: the Maw is ice (−9.5 °C, night side) and the Assize and Bastion are scorched.
- Turning world: the Confluence and Divide fall into the subtropical desert.

## Where this deviates from the lead's proposal, and why

- **Circulation regime (`dyn`).** A single heat diffusivity cannot give both a held day–night contrast of about 65 K and an Earth-like turning world. So transport scales with the spin (published slow-rotator scaling) and relaxes over 2 days. That relaxation is also what keeps the release smooth.
- **Latent heat is spread over about 4,000 km.** Releasing it locally ran away into a convective storm of over 1,000 mm/day.
- **Storm-track rain was added.** Without it, mid-latitudes in a turning world get almost nothing.
- **Biome per deal *and per sky regime*.** Canon needs the thaw and the drought breaking, so the Sun's release must change the map. The page cross-fades between maps by how far the live temperatures have moved.
- **The weather does not feed back into the climate** (one-way). The Markov chain is driven by the storm field instead of independent draws, so fronts are shared between regions.
- **Time compression.** Storage terms are scaled to the 28-day year, and ice latent heat is divided by 13, so a 2 m held ice sheet goes out in days. Dynamics use a nominal Earth radius. The world's walking scale is separate (**TBD**).
- **Search:** a hand-seeded ring plus annealing, as described above.
- **Canon tension to flag.** technical.md says the solver is offline and advisory, with baked tables blended live. This prototype shows a live sim is affordable (4 ms per game hour, 73 KB saved). Choosing between live and baked is a canon decision for the lead and director.

## Known weaknesses (candid)

- **The diurnal range is too large.** A single-layer surface swings about 3 °C/hour on land, which also makes the release bound lenient. A two-layer surface (thin skin over a deeper store) would fix it.
- **Seasonal snow is thin.** At 8° tilt in this dry, high-land world, only the Spire, Hollows and Axis hold snow. The Veil, Wheelhouse and Stillmarsh freeze and thaw with little snow.
- **The page was checked headlessly**, against the real three.js r128 with a stubbed WebGL renderer and DOM. Boot, all layers, both releases, the scrub, regime jumps and a new seed all ran without errors. **I have not seen it rendered.**
- **Bit-identity holds within one JS engine.** Matching across engines or C# needs the golden-vector tolerance technical.md already plans.
- **The Moon stays bound on this page**, so v1's moon-orbit code (the ~8° jump at index.html:487) was not copied or touched.

## Still TBD

- Noonlands drought vs physics.
- The Mirrormarsh–Gallowwood border.
- Mere north or south (the model prefers south).
- Veil on the Longroad.
- Live sim vs baked tables (technical.md).
- Thaw timing per region (the model says weeks to a game year).
- Class-edge hysteresis for the bake.
- Diurnal-range fix.
- World scale for the dynamics.
- Climate-event thresholds.

## Opening the page

`globe-v2.html` is a static file and needs no server: open it directly. It loads three.js r128 from cdnjs and `climate2.js` from the same folder. The first spin-up takes about 10 seconds. Jumping to a turning regime takes about 15–20 seconds with a progress bar. After a release, the new settled map is worked out in the background, about 30 seconds.
