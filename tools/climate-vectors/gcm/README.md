# A multi-level atmosphere for the Unity port

Use [weather.mjs](weather.mjs) as the entire runtime. It has no imports. The [Node adapter](replay.mjs) reads the study's sky and map files for testing. The air, slab sea, land tiles and water stores all advance from the save. There is no recorded temperature field, target temperature, random storm or diagnosed steering wind.

**Use T21 with 10 layers for the mapped results.** T15 and T31 are available for comparisons. The presence of a resolution in the timing table does not certify its climate. The parameter set and numerical screens are described in the study. The short port tests below verify reproduction of a calculation. They cannot establish a climate.

## Run an actual forecast

From the directory containing `port4/`, run this as an ES module or use `node --input-type=module` on stdin.

```js
import {recording} from './port4/replay.mjs';
import {step, fields, grid, budget, save, load} from './port4/weather.mjs';

const {state: live, input} = recording('C');
const ahead = load(save(live));
for (let i = 0; i < 72; ++i) step(ahead, input(ahead.hour));

const {N, J, latitude} = grid(ahead);
const {U, V, Temp} = fields(ahead);
const p = Math.floor(J / 2) * N;
const h = (ahead.L - 1) * ahead.K + p;
console.log(latitude[Math.floor(p / N)], U[h], V[h], Temp[h],
            ahead.hourRain[p], ahead.CloudCover[p], budget(ahead).water);
```

`recording(name)` restores the binary state at the start of the evaluation period. `name` is A, A-bays, B, C, D1, D2, A15 or C15. A15 and C15 use T15 with seven levels. A-bays has the hypothetical coastal inlets and uses the A sky. B and D2 start **just before the first spinning hour**, with their pre-event relative winds. D2 follows a 12-hour continuation of the D1 sky to reach the event. C repeats at 56 days, D1 at 28 days. The two event tapes stop at their recorded ends. Each sky row consists of seven little-endian binary64 numbers giving the sidereal rotation rate, three components of the unit direction at the midpoint, and three at the endpoint. The adapter uses the absolute saved hour on input, and subtracts the tape's origin internally.

The production sky can supply `step(s,{omega,sun:[x,y,z]})` directly. Give the full affected hour its new sidereal rate in rad/s. The direction is the mid-hour unit vector with x east at longitude zero, y north and z toward latitude and longitude zero. All internal dynamics intervals in an hour use that same direction. One call mutates and returns the state and advances exactly one game hour. The game must checkpoint its own event choices and sky phase. Replay is conditional on the same future inputs.

To start cold, use `create({T:21,L:10,seed:20170817,...map(21,'recorded')})`, importing `create` from the runtime and `map` from the adapter. Without a map the planet is a flat ocean. Supply `dry:true` for Held–Suarez, which has no moist physics or surface exchange. A 32-bit unsigned seed selects only the initial small temperature perturbation. Loading a saved state takes the disturbance already in that state. A new seed has no effect on a restored snapshot. Independent weather from settled starts requires distinct snapshots or separate spin-ups.

## Layout and units

| T | Latitude rows J | Columns N | Grid cells K | Complex modes S | Internal interval |
|---|---:|---:|---:|---:|---:|
| 15 | 24 | 48 | 1,152 | 136 | 2 × 1,800 s |
| 21 | 32 | 64 | 2,048 | 253 | 2 × 1,800 s |
| 31 | 48 | 96 | 4,608 | 528 | 3 × 1,200 s |

Latitude increases northward. Cell `p=j*N+i` is at longitude `2πi/N` east. `grid(s)` returns copies of the Gaussian ring latitudes in radians, row weights, area **per cell** in m², pressure fractions at layer centres and edges, and `ds` layer thicknesses in sigma. The area-mean weight for each cell is `weight[j]/(2*N)`. Level index 0 is the top. Level-cell index `h=k*K+p` has layer mass `Ps[p]*ds[k]/9.81` in kg/m².

| Runtime field | Meaning |
|---|---|
| `Land, Height` | Static land fraction and filtered cell-mean relief in metres. |
| `Ps, Q, Cloud` | Surface pressure in Pa and the two atmospheric water species in kg/kg of dry air. |
| `fields(s)` | End-of-hour `U, V` east and north m/s, `Temp` K, `vort, divg` multiplied by 6,371,000 m, plus `Ps, Q, Cloud`. Divide the scaled fields by that radius to get s⁻¹. |
| `LandT, SeaT, IceFraction, SnowFraction` | Endpoint tile temperatures in K and tile fractional covers. |
| `CloudCover, Optical` | Endpoint fractional cover and area-mean optical depth calculated from the transported condensate. |
| `LandH, SeaH` | Tile enthalpies in J/m² including the latent heat of frozen water. |
| `Bucket, SnowMass, RunoffStore, SeaMass` | Water in kg/m² of the respective tile. Runoff is accumulated as a store until routing is available. Sea ice is part of sea mass. |
| `hourRain, hourSnow, hourEvap, hourRunoff` | Deposited liquid, deposited solid, evaporation and area-weighted land overflow over the last hour, each in kg/m² or mm liquid equivalent. |
| `hourConv` | Gross direct convective water before evaporation. Do not add it to rain. |
| `hourTOA, hourSW, hourLW, hourSurface, hourSens` | Integrated J/m², giving net top input, absorbed sunlight, outgoing thermal, net into surface and sensible into air. Divide by 3,600 for W/m². |
| `hourTauX, hourTauY` | Groundward east and north stress impulses in Pa s. |

Readouts are borrowed arrays. Copy a field to retain it when stepping again. `fields(s)` synthesizes air fields on demand. A caller can omit it during catch-up. `budget(s)` returns area-mean water in mm, energy in J/m² and the past hour's integrated fluxes. The full water sum adds vapour and condensate to land fraction times the three land stores and sea fraction times sea mass. Snow and sea ice fractions are diagnostic only. Hydrostatic air energy per layer mass is `cp*T + g*Height + Lv*Q + (U²+V²)/2`. For an interval, compare the change of total energy with the sum of `toa` and divide the difference by elapsed seconds. The model has a measurable numerical energy residual. External and dry modes return null for inapplicable totals.

The two spectral time levels are `X` and `Prev`. The four blocks in each hold radius-scaled vorticity, radius-scaled divergence, temperature, then log surface pressure relative to 100,000 Pa. Each of the first three blocks has L levels, the last has one. Within a level, real and imaginary parts alternate at `2*(m*(2*T+3-m)/2+l-m)` for `0≤m≤l≤T`. Keep both time levels when porting the semi-implicit leapfrog and Robert–Asselin filter. The first dynamical interval uses a one-level starter. Changing the rotation does not restart it.

## Replace the demonstration surface

[The host test](test-surface.mjs) is a complete implementation of a replacement surface. It reproduces the same atmosphere as the internal slab on a synthetic mosaic containing dry land, sea, snow and land overflow. It saves and restores the host separately while crossing the spin event.

1. Create the state with `externalSurface:true`, or switch a built-in save once with `load(bytes,{externalSurface:true})`. Copy or remap its surface stores into the host at that boundary. They remain inactive in the air save after handoff.
2. Pass `step(s,{omega,sun,surface:host})`. On every internal interval the air calls `host.read(inputArrays,dt)`, computes all columns, then calls `host.apply(fluxArrays,dt)`. The host supplies the next committed state on the next read. A final `read(inputArrays,0)` refreshes endpoint temperatures and ice. Only `apply` advances the host.
3. Fill the supplied `LandT, SeaT` in K, `LandWet, IceFraction, SnowFraction` in [0,1] and available `LandAvailable, SeaAvailable` in kg/m² of the corresponding tile. Fill both tiles with finite values, including where their area is zero. Set available water to the amount the tile really can relinquish in this interval.
4. Apply `LandFlux` and `SeaFlux` as **net energy into the respective tile** in J/m². They include the enthalpy of delivered snow relative to liquid at freezing. Apply `Rain + Snowfall - LandEv` and `Rain + Snowfall - SeaEv` as tile water changes in kg/m². Each precipitation flux is shared per unit area. Multiply tile totals by their own area when computing volumes. Do this once, with no further factor of dt. If the host separately debits 334,000 J/kg for snowfall, add that amount back to the net heat first.
5. `Evap, SurfaceNet, StressX, StressY, Sens, TOA, SWAbs, OLR, ConvRain` are whole-cell diagnostics or impulses for the same interval. They follow the sign and unit conventions above. Applying wind stress work to a moving ocean requires accounting for the corresponding work in the energy ledger. The included surface has no ocean current. The external host owns routing, its runoff output, water audit, checkpoint and any caches which affect its future.

Do not mutate the flux arrays, retain them across callbacks or re-enter a step. All host and atmospheric arrays should be copied together for a forecast. If a callback fails midway through the hour, restore both sides from their previous checkpoint. See [column physics](../study4/physics.md) for the equations.

## Replay and porting

`save(s)` returns new little-endian bytes. `load(bytes)` allocates a separate world and rebuilds the immutable transform tables. Each world owns all mutable scratch. Use one writer per world and do not modify fields exposed for readout. The binary header has four uint32 words for magic `GCM4`, version 1, T and L, then a binary64 game hour and two uint32 counts. Seven binary64 scalars and 33 binary64 arrays follow in [layout order](layout.h). The C++ [snapshot header](snapshot.h) uses this format on IEEE little-endian systems for the internal surface. The C++ and JS drivers both preserve endpoint pressure and gradients. Calling the pressure renormalization routine at load would perturb the saved state.

Use flat `double[]`, explicit loop ordering, integer index division and no floating-point contraction in the C# reference. The JS moist step calls **exp, log and sqrt**. The dry step also uses those functions. Other numeric helpers include min, max, abs, trunc and floor. Setup additionally uses sin, cos, asin and pow. The input adapter needs no trigonometry to play the shipped tapes. In the kernel, sigma-dependent logarithms and powers are cached once. Fixed seeds and order do not guarantee identical transcendentals or subnormal handling across languages and hardware. If bit identity between builds is essential, standardize the tables, math functions and floating-point mode. Version a save against the physical parameter set as well as the binary layout.

The tracer transport chooses the number of subdivisions from outgoing mass. `maxPieces` is a historical maximum, including spin-up. A value above 64 means the integrator reached a safety cap and that run should be rejected. Test finite fields, positive pressure and nonnegative water in production. A stable benchmark at the reference map does not guarantee stability at arbitrary relief or forcing.

## Verification

Commands run from the directory containing `port4/`. No npm dependencies are required.

```sh
node port4/test-surface.mjs
node port4/test-events.mjs
node port4/test.mjs 21x10
node port4/test-cases.mjs C A B D1 D2 A-bays C15 A15
node port4/benchmark.mjs 15x7 15x10 21x10 31x10 C A C15 A15
```

The [event test](event-tests.txt) makes a new forecast four hours before spin on each locked world. It compares the entire 8-hour rest straddling the jump and the 72-hour forecast, including the case where the year came first. These event histories are independent of the saved B and D2 experiments. Their live copies made full air readouts every hour. Their forecast copies omitted all readouts.

The [portable regression](regression.txt) starts C++ and JavaScript independently from a seed. It samples 18 diagnostics at 15 times over 72 hours for Held–Suarez, the moist ocean and an all-sea year-first spin. A save after hour 12 must reproduce **every byte** through hour 72. Omit the grid argument to run all four tested configurations. The [mapped regression](case-tests.txt) begins from the same C++ starting bytes on each side and includes independent 8-hour and 72-hour byte comparisons inside JavaScript. The 18 diagnostics cover global pressure, ground temperature, rain, snow, evaporation, cover, optical depth, net radiation, surface water, RMS wind, mean air temperature, vapour, cloud water, peak wind, temperature extrema, local near-surface air temperature and local pressure. The synthetic dry run ignores surface diagnostics.

To compare the full state against newly compiled C++ rather than the compact checkpoints alone, run the following. These commands require g++ on a little-endian host. The comparator compiles with contraction disabled, writes temporary files under `scratch4/port/` and removes its temporary executable.

```sh
node port4/test-native.mjs 21x10
node port4/test-cases.mjs --native
```

The [full-field tests](compare-all.txt) compare each independent initialization and eight selected one-hour transitions including the two sides of each spin event. Every saved scalar and array plus endpoint winds, temperature, scaled vorticity and divergence is checked against C++ starting from the same bytes. This isolates translation defects from long chaotic separation. The cross-language tolerance for both groups is `abs(js-cpp) / max(1, abs(cpp)) ≤ 1e-7`. It is distinct from the zero-byte tolerance for replay on this build.

For changes to the numerical headers, `python3 -B port4/build.py` translates the supported C-like subset to the self-contained module. It uses clang-format when available. The converter assumes this exact declaration and indexing style. Review every new integer division and conditional compilation branch. Run full-field comparisons after changing the headers. `node port4/fixtures.mjs` and `node port4/test-cases.mjs --refresh` overwrite the C++ reference fixtures, so use them only when intentionally rebuilding the reference. The checked-in module and portable tests do not require Python, a compiler or a network connection.

## Cost and test results on this host

One Node v22.23.1 worker ran at a time on an AMD Ryzen 9 9955HX. Each configuration started a new isolate, stepped 96 hours to warm up and timed the next 216 calls. The short blocks were timed separately on independent restored copies. These are wall times on a shared machine running other jobs. In particular the T15 locked run was much slower than the spinning run in this sample. A single 72-hour block is noisy. Excluded work includes generating the sky, constructing the copy, deployment-specific I/O and display. [All-sea timings](timings.txt) and [mapped timings](mapped-timings.txt) include p95, cloning and endpoint diagnosis costs. The all-sea cases are the early evolution from a fresh state. Mapped timings start from the stored climates.

| Case | T / levels | Median ms/h | Mean ms/h | 8 h ms | 72 h s | Save B | Live arrays B |
|---|---:|---:|---:|---:|---:|---:|---:|
| All sea | 15 / 7 | 10.00 | 10.21 | 129 | 0.75 | 492,120 | 2,331,568 |
| All sea | 15 / 10 | 13.78 | 13.93 | 139 | 1.19 | 586,584 | 3,088,192 |
| All sea | 21 / 10 | 29.03 | 30.41 | 366 | 2.72 | 1,053,880 | 5,553,644 |
| All sea | 31 / 10 | 142.97 | 163.68 | 1,051 | 8.95 | 2,330,200 | 12,545,824 |
| C | 21 / 10 | 38.51 | 38.17 | 385 | 3.08 | 1,053,880 | 5,553,644 |
| A | 21 / 10 | 37.20 | 37.47 | 363 | 3.15 | 1,053,880 | 5,553,644 |
| C15 | 15 / 7 | 12.79 | 12.90 | 157 | 1.11 | 492,120 | 2,331,568 |
| A15 | 15 / 7 | 25.53 | 24.32 | 303 | 1.83 | 492,120 | 2,331,568 |

`memory(s)` counts the typed array buffers in that world, including transform tables and scratch. Object headers, JIT code, transient save buffers and independent forecasts are extra. A T21L10 forecast clone allocates another 5.55 MB of buffers. In C# a host could share the immutable operator tables between clones. All scratch and both dynamic time levels must remain private.

All eight mapped trajectories reproduced the 8-hour and 72-hour JS states exactly from the original C++ binary starting states. The worst cross-language error over the 18 independent trajectory diagnostics was 1.62 × 10⁻¹² scaled. The worst local full-field step comparison was 2.60 × 10⁻⁹ scaled. The largest 72-hour water change was 8.37 × 10⁻¹¹ mm in absolute value. These are finite-horizon tests on this machine. They do not establish long-term trajectory identity between different implementations.
