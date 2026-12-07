# Ocean currents in climate v2

Prototype for the director's question about ocean currents. Not canon: `docs/design/world.md` wins. The land is procedural, so basins and currents are illustrative (see "How much depends on the procedural land"). Numbers are for the current code (2026-11-27), at 3k cells and over 5 seeds unless stated.

## What was built

`createWorld({currents:true})` adds a reduced two-layer ocean to `climate2.js`. It is not an ocean GCM. With `currents:false` the model runs exactly as before, bit for bit.

- **Gyres.** A barotropic streamfunction from the model's own wind stress: Sverdrup interior plus a Stommel western layer, with land as no-flow walls. It is solved once a game day. Face fluxes are differences of the streamfunction at each face's two ends, so they are exactly non-divergent and nothing crosses a coast.
- **Ekman drift.** The surface layer's wind-driven transport. Spinning, it runs to the right of the wind (north); with no spin it runs downwind. Its divergence is equatorial and coastal upwelling, and its return flow is in a thin deep layer.
- **Held-sun overturning.** Surface water flows from warm to cold, sinks where it converges, returns at depth at the temperature of the water that sank, and rises again where it diverges. Rotation suppresses it. It is solved implicitly because it is stiff near the sun-point.
- **A physical width for where the sea's heat change lands.** Up- and downwelling, coastal divergence and sinking are spread over a fixed physical width instead of one grid cell: 1,000 km rms with no spin, shrinking to about a deformation radius once the world turns. See the next section.
- **Deep layer, convection and sea ice.** Where the surface is colder than the deep water, the two mix. Sea ice drifts at 2% of the wind.
- **Heat and output.** Every transport carries its real heat, so energy closes to round-off. `currentAt(w, cell)` returns (east, north) in m/s. The save grows by 11 KB, to 96,848 bytes.

## The physical-width fix (this round)

The previous version did not converge with resolution under the held sun. With currents on, the Gallowwood went from forest at 3k to desert at 24k.

The cause was not the sun-point itself: the sea temperature and evaporation there were already converged. Each up- or downwelling and each coastal convergence was deposited in exactly one cell. A coastal sea anomaly therefore grew as the cells shrank, and the model's winds, which follow temperature curvature, converged on it. At 12k, coastal sea cells carried 3–4× the 3k convergence and rained the moisture out before it reached the inland regions.

The fix spreads the sea's heat change each step over a fixed physical width. It uses conservative diffusion sweeps on the ocean cells, with as many sweeps as the grid needs (9 at 3k, 35 at 12k), so it is exact to round-off and costs nothing extra at 3k.

- **The width is set by physics, not by the grid.** An upwelled or subducted anomaly is the held drift's water, carried about u·τ ≈ 6 m/s × 1.6 days ≈ 830 km before air-sea exchange erases it. This is in the model's compressed column, where the current carries its real heat. With no spin, no deformation radius confines it.
- **Once the world turns, the width shrinks.** The adjustment scale is c/√(f² + r²), so the spread area scales like the overturning, r_b²/(r_b² + f²): about 330 km at 30° in a turning world.
- **Confidence: low to moderate.** The 1,000 km figure is the smallest width at which 3k and 6k agree; the argument above makes it plausible, not certain.

## Physics and confidence

| Part | Strength | Confidence |
|---|---|---|
| Ekman drift and upwelling | 30–43 Sv poleward at 15–22° in the turning world (Earth-like) | high for the pattern |
| Gyres | 12 / −18 Sv; boundary current ~450 km wide, 0.02–0.05 m/s | pattern yes; speed set by the friction choice (below) |
| Held overturning, `ovK` = 4×10⁵ m³ s⁻¹ K⁻¹ | ~90 Sv sinking; 2.8 PW across 45° from the sun | **low** |
| Spread width `ocSpread` = 1,000 km | as above | low to moderate |
| Deep layer | capacity 1.5×10⁶ J m⁻² K⁻¹ | a time-scale choice, not a depth |

On the held overturning: coupled studies of tidally locked ocean planets find that the ocean carries heat nightward, the wind pushes sea ice sunward, and open water widens along the equator ([Hu & Yang 2014, PNAS](https://ui.adsabs.harvard.edu/abs/2014PNAS..111..629H)). Those planets still turn once per orbit, and I know of no study of a world with no spin at all.

**Gyre friction: r = 1×10⁻⁵ s⁻¹, kept deliberately.**
- It is fixed in physical units, so the gyres converge. Its Stommel layer, r/β ≈ 500 km, is the narrowest the 3k game grid can carry.
- Halving it nearly doubles the gyres (22 / −30 to −33 Sv) at every resolution. But the boundary-current speed then changes with the grid (0.05 / 0.08 / 0.10 m/s at 3k / 6k / 12k), because a 250 km layer is unresolved at 3k.
- Earth's value (~10⁻⁶, a 50 km jet) needs cells of 50 km or less.
- For sailing, the climate's boundary currents are too wide and slow (≤0.05 m/s from the gyre; ≤0.2 m/s in total, mostly wind drift). A sailing layer should carry the model's transport in a narrow jet near western coasts. **TBD**, gameplay.

**Adjustment times.** Gyres and overturning relax over half a game year: 94% after two game years, the accepted settling. The Ekman layer adjusts over ~1.2 days.

## Default

`DEFAULTS.currents = false` in the model; the globe page deals with currents on. With this round's fix, canon holds with currents on, held temperatures agree within 0.2 °C from 3k to 12k, and the cost is unchanged. I'd now turn the model default on once the director has ruled on `ovK` and the Stillmarsh question below.

## Patterns by regime

- **HH / HY (held).** No real gyres (the held winds are almost curl-free).
  - The surface drift runs toward the sun-point, with ~230 Sv downwelling around it.
  - The overturning sinks ~90 Sv in the living band and lifts cooler water under the sun.
  - Ocean heat across the terminator is 2.9 PW against 34.9 PW in the air; across the 45° ring, 3.5 PW against 21.6 PW.
- **SH / SY (turning).** Subtropical gyres of 12 / −18 Sv, Earth-like Ekman cells, equatorial and coastal upwelling.
  - Ocean heat transport is only 0.1–0.2 PW, because the model's tropics have a thin surface-to-deep contrast.
  - The cold tongue is −0.8 to −1.0 K (Earth's: 3–6 K).

## Regions: annual mean, currents off → on

Temperature in °C, rain in mm/day; the biome is the majority of 5 seeds.

| Region | HH T | HH rain | HH biome | SY T | SY rain | SY biome |
|---|---|---|---|---|---|---|
| Noonlands | 51.6 → 49.9 | 34.7 → 32.3 | scorched | 19.0 → 18.9 | 11.9 → 11.8 | forest |
| Bower | 28.1 → 27.3 | 6.0 → 5.7 | savanna | 19.0 → 18.9 | 6.4 → 6.3 | forest |
| Gallowwood | 11.5 → 11.7 | 2.5 → 2.2 | forest | 22.9 → 22.5 | 5.5 → 5.3 | jungle → forest (3/5) |
| Stillmarsh | 3.6 → 3.9 | 0.8 → 0.7 | tundra | 4.9 → 5.0 | 2.4 → 2.5 | mixed |
| Veil | −5.1 → −5.2 | 0.1 | ice | 2.7 → 2.9 | 1.5 | tundra |
| Mere | −16.1 → −15.9 | 0.5 | ice | 17.5 → 17.5 | 1.8 | plains |
| Mirrormarsh | −15.6 → −15.2 | 0.2 | ice | 18.4 → 18.6 | 17.1 → 17.4 | forest |
| Hollows | 16.9 → 16.3 | 0.5 → 0.4 | desert | −10.6 → −10.6 | 0.2 | ice |
| Assize | 43.4 → 42.0 | 24.1 → 22.5 | scorched → jungle (3/5) | 17.1 → 16.9 | 0.0 | desert |
| Bastion | 34.1 → 33.1 | 5.1 → 4.7 | scorched → savanna (3/5) | 7.8 → 7.6 | 1.5 → 1.4 | forest |

HY moves like HH, and SH like SY, within 0.3 °C. The held day side cools by 1–2 °C and its rain falls by 5–12%.

**Identities: 0 canon failures across 5 seeds × 4 regimes, currents on and off.** The Noonlands stay the hottest and wettest region under the held sun.

## Night-side ice (annual mean, ocean cells)

| Regime | Night ocean under ice, off → on | All sea ice, % of ocean |
|---|---|---|
| HH | 53.3% → 50.6% | 27.0 → 25.6 |
| HY | 62.7% → 60.3% | 31.8 → 30.5 |
| SY | polar ocean 94.6% → 87.2% | 12.9 → 11.3 |

The night side stays under ice, and the Mere and Mirrormarsh are unchanged (±0.4 °C).

## Breaches and the ridge question

- **Gallowwood: no fix needed at 3k or 6k.** Held aridity is 0.95 in all seeds at 3k and 0.80–0.82 at 6k, both forest. The forest line is at 0.7.
  - At 12k it slips just below the line (0.68–0.69).
  - The tested ridge (1.2 km, at 12°N 79°W) keeps it at 1.45–1.61 at 3k and 12k. Add it only if the game goes finer than 6k.
- **Stillmarsh (soft breach).** The "wetlands want aridity ≥ 0.7" reading is the prototype's, from canon's "candle-flat wetlands".
  - HH: 0.71–0.75, which passes thinly.
  - HY: 0.52–0.56, which fails in all seeds. With currents off it is already 0.72–0.75, on the line.
  - Still needs a fix:
    - Option 1: the tested ridge at 50°S 94°E gives 2.0–2.5 at 3k and 12k, with no failures.
    - Option 2: a marsh fed by river under the hydrology rule. **TBD**, drafter's call.
- **`ovK` sensitivity** (HH, 3k, seed 1):

| `ovK` | Noonlands rain | Gallowwood | Stillmarsh |
|---|---|---|---|
| 0 | 33.2 | 1.05 | 0.82 |
| 4×10⁵ | 32.1 | 0.95 | 0.75 |
| 10⁶ | 30.1 | 0.81 | 0.64 |

Moving land or regions is the director's call. `PLACEMENT` is not edited.

## Resolution

Currents on, seed 1 (seeds 2–3 at 3k and 6k agree within 0.04 aridity). Currents-off references are shown where relevant.

| Cells (cell size) | ms per game hour, HH / HY / SH | Year fast-forward | Spin-up | Save | Peak memory |
|---|---|---|---|---|---|
| 3k (408 km) | 6.2 / 5.1 / 4.7 | 3.1–3.5 s | 14–16 s | 97 KB | 155 MB |
| 6k (290 km) | 13 / 12 / 10 | 7–8 s | 30–37 s | 192 KB | 175 MB |
| 12k (206 km) | 32 / 31 / 23 | 16–21 s | 70–94 s | 380 KB | 177 MB |
| 24k, previous round (146 km) | 75 / – / 52 | 36–49 s | 164–248 s | 756 KB | 208 MB |

**Held sky, 3k → 6k → 12k:**

| | HH | HY |
|---|---|---|
| Largest region temperature change | 0.15 / 0.17 °C | 0.16 / 0.19 °C |
| Noonlands rain | 32.1 → 31.8 → 31.1 (−3%) | 37.6 → 37.3 → 36.5 (−3%) |
| Gallowwood aridity, on (off) | 0.95 → 0.82 → 0.69 (1.11 → 1.01 → 0.95) | 0.96 → 0.82 → 0.68 (1.12 → 1.03 → 0.95) |
| Stillmarsh aridity, on (off) | 0.75 → 0.72 → 0.53 (0.91 → 0.92 → 0.81) | 0.56 → 0.49 → 0.38 (0.75 → 0.74 → 0.67) |
| Held biome changes | none to 6k; Gallowwood → grassland at 12k | Divide plains → steppe from 6k; Gallowwood → grassland at 12k |

Before the fix, the Gallowwood at 12k was steppe (0.34) and the Noonlands lost 10% of their rain.

**What is left at 12k.**
- Even with currents off, the Gallowwood's inland rain drifts 15% from 3k to 12k: a property of the atmosphere model, not of the ocean.
- Currents still add to that drift. The sea they cool sits next to hot sun-side land, and the atmosphere's convergence at that coastline sharpens as the grid resolves it.
- Removing this needs a physical scale in the atmosphere's convergence rain. That would change currents-off results, so it is not done here (**TBD**).

**Turning world:**
- Region temperatures within 1 °C (the 3-year spin-ups drift ~0.8 °C a year, so smaller differences are noise).
- Gyres 12 / −18 to −20 Sv at every resolution.
- No identity failures.

**Recommendation.**
- **3k for the browser page and for the game.** The held and turning climates now agree with 6k.
- Finer grids don't change the currents a player would see. Boundary currents are set by the friction, not the grid.
- 6k doubles the cost and the save (past the 100 KB budget) for nothing visible. 12k and up are too slow to deal on the page.

## Settling, cost and tests

- **Settling after the Sun turns:**
  - The median region is within 1 °C of the settled turning climate after 45–51 days (currents off: 37–46). Every region takes over 60 days, as with currents off.
  - Gyres reach 47% / 66% / 86% / 94% of their new strength at 2 / 3 / 5 / 8 weeks.
  - The worst hourly change is 2.07–2.18 °C (bound 2.53–2.57), the same as with currents off. No single update carries more than 5% of the transition's change.
- **Cost:**
  - 4.7 ms per game hour at 3k (HH and SY), the same as before this round (4.5–4.8 ms without the spreading, measured in the same process). Without currents: 3.4 ms.
  - A year fast-forwards in 3.2 s. 12k costs 24 ms.
  - The held overturning must be solved implicitly and the ocean stepped every hour. Coarser stepping biased the held climate 2–6 °C cold. A C# port must do the same.
- **Tests** (`node climate2.test.mjs all --currents on|off`):
  - **Off:** 24 checks, 1 failure (the known seasonal-lag fail), identical to the baseline run on every model line.
  - **On:** 24 checks, the same 1 failure.
  - Convergence 3k vs 12k: HH 0.36 °C (was 0.75), SY 0.93 °C.
  - Identities: 0 canon failures, 1 derived (Stillmarsh, HY).
  - The 9-check currents test passes: heat closes to 10⁻¹⁵ per step, gyre fluxes non-divergent, a uniform sea stays uniform, bit-identical runs, save ≤ 100 KB and reloads, no snap.

## How much depends on the procedural land

- **Robust (physics, not basin shape):**
  - the size of the held day-to-night transport;
  - the night side staying iced;
  - the cooler sun-point sea and slightly weaker storm;
  - a turning world barely changed;
  - the adjustment times.
- **Basin-dependent:**
  - where the gyres sit;
  - which coasts get upwelling;
  - inland rain such as the Gallowwood's and Stillmarsh's.
- **Missing:** flow between islands (no circumpolar current), salinity, and boundary currents narrower than ~450 km.
- Re-run this on the sculpted map.

## TBD

- `ovK`, the held overturning's strength (director's call).
- Whether to turn the model default for currents on.
- The Stillmarsh: ridge or river-fed marsh.
- The Gallowwood ridge, needed only above 6k.
- A physical scale for the atmosphere's convergence rain, to remove the residual coastline sensitivity at 12k. This changes currents-off results and needs a ruling.
- A sailing layer: narrow boundary jets carrying the model's transport.
- Coastal fog over upwelling (not modelled).
