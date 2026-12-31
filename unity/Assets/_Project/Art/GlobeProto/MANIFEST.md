# The village road

21 binary FBX files · 44 mesh objects · 6 attachment empties · 19 model colour textures · 5 emission masks · 6 standalone textures

[Full models and scale](sheet_assets.png) · [LOD comparisons](sheet_lods.png) · [Viewing distances](sheet_distance.png) · [Ground and moon](sheet_ground.png)

## Lights and window glow

[Models and village at night](sheet_lights.png) · [Colour atlases, masks and night previews](sheet_emission.png)

The six new files have ten meshes and **one empty named `FlamePoint` per file**. The empty is a sibling of the meshes so it stays active across LOD changes. All six files use the same Y-up metre convention as the village. The five fixtures contain no flame geometry, light object or animation.

### Re-import measurements

The table uses local **FBX X × Y × Z** in metres, with Y up. Bounds include the buried portions. The mesh origins all measured **(0, 0, 0)** with unit scale and zero rotation. Attachment positions were read back through both Blender importers and compared with the Y-up translations in the binary. The listed counts are measurements. No triangle limits were specified for these additions.

| File | Mesh | Triangles | Full bounds · m | Vertical range · m | Origin reference | FlamePoint (X, Y, Z) · m |
|---|---|---:|---|---|---|---|
| [TorchPost](TorchPost.fbx) | `TorchPost_LOD0` | 1,192 | 0.380 × 2.509 × 0.373 | -0.300 to 2.209 | Post foot | (0, 2.200, 0) |
| [TorchPost](TorchPost.fbx) | `TorchPost_LOD1` | 256 | 0.380 × 2.500 × 0.380 | -0.300 to 2.200 | Post foot | (0, 2.200, 0) |
| [WallTorch](WallTorch.fbx) | `WallTorch_LOD0` | 1,522 | 0.380 × 0.893 × 0.636 | -0.234 to 0.659 | Back of wall plate | (0, 0.650, 0.450) |
| [Brazier](Brazier.fbx) | `Brazier_LOD0` | 1,420 | 0.825 × 1.297 × 0.825 | -0.300 to 0.997 | Tripod centre | (0, 0.930, 0) |
| [Brazier](Brazier.fbx) | `Brazier_LOD1` | 356 | 0.815 × 1.292 × 0.815 | -0.300 to 0.992 | Tripod centre | (0, 0.930, 0) |
| [Campfire](Campfire.fbx) | `Campfire_LOD0` | 1,420 | 1.100 × 0.635 × 1.100 | -0.300 to 0.335 | Stone ring centre | (0, 0.256, 0) |
| [Campfire](Campfire.fbx) | `Campfire_LOD1` | 408 | 1.100 × 0.629 × 1.100 | -0.300 to 0.329 | Stone ring centre | (0, 0.256, 0) |
| [LanternPost](LanternPost.fbx) | `LanternPost_LOD0` | 1,336 | 0.990 × 2.109 × 0.375 | -0.300 to 1.809 | Post foot | (0.600, 0.913, 0) |
| [LanternPost](LanternPost.fbx) | `LanternPost_LOD1` | 318 | 0.990 × 2.107 × 0.368 | -0.300 to 1.807 | Post foot | (0.600, 0.913, 0) |
| [Flame](Flame.fbx) | `Flame` | 6 | 0.200 × 0.350 × 0.173 | 0.000 to 0.350 | Card bases | (0, 0, 0) |

Use the imported `FlamePoint` transform for placement. The conversion from Blender to the table is (x, z, −y). If the engine reflects X when converting handedness, the lantern follows the arm automatically.

- **TorchPost and WallTorch** carry tarred bundles in forged cradles. Small chips rise 9 mm above the wick at full detail. The back face of the wall plate is flush at Z = 0. The bracket projects along +Z and puts the wick 0.450 m from the wall. Mount the plate origin at the desired wall height.
- **Brazier and Campfire** place the flame between the upper billets. Their masks pick out hot fissures in the coal bed and loose cinders. The three legs, twelve stones and both standing posts extend 0.30 m below grade.
- **LanternPost** pivots about its planted foot. Its wick is inside the six opaque horn panes. Use the pane emission for the visible glow. If the lantern blocks its own light, exclude the shell from the wick light’s shadow casters or disable shadows on that light. The post arm extends along file +X.
- **Flame** is one mesh with three 0.20 × 0.35 m upright cards set 60° apart. Each has its own UV strip and painted tongue. Its `FlamePoint` coincides with the base origin. Use the straight alpha in `Flame_Color.png`, render both faces, disable shadow casting and use a tintable unlit transparent material. The core is brightest near the bottom. No LOD group is needed.

### Colour and emission textures

Each mask is an external **8-bit single-channel greyscale PNG**. Use UV0 with no offset or rescaling, import the mask as linear data with sRGB off, and multiply it by the desired emission colour and intensity at night. Black remains unlit. The colour atlas uses sRGB. All colour maps are opaque RGB except the flame.

| Asset | Colour texture | Emission mask | Verified pixels | Luminous areas or reason for omission |
|---|---|---|---|---|
| Cottage | [Cottage_BaseColor.png](textures/Cottage_BaseColor.png) | [Cottage_BaseColor_Emission.png](textures/Cottage_BaseColor_Emission.png) | 1024 × 1024 each | Two leaded windows and the gap above the front step. The attic vents stay dark. |
| Inn | [Inn_BaseColor.png](textures/Inn_BaseColor.png) | [Inn_BaseColor_Emission.png](textures/Inn_BaseColor_Emission.png) | 2048 × 2048 each | Leaded windows on both floors, gables and dormers, plus the front threshold. |
| Stable | [Stable_BaseColor.png](textures/Stable_BaseColor.png) | — | 1024 × 1024 | Open bays and solid boards. No glazed window or lamp. |
| Shrine | [Shrine_BaseColor.png](textures/Shrine_BaseColor.png) | — | 1024 × 1024 | Open canopy and a carved standing stone. No window or lamp niche. |
| CardHouse | [CardHouse_BaseColor.png](textures/CardHouse_BaseColor.png) | — | 2048 × 2048 | Blank parchment and patterned backs. No window or enclosed room. |
| Brazier | [Brazier_BaseColor.png](textures/Brazier_BaseColor.png) | [Brazier_BaseColor_Emission.png](textures/Brazier_BaseColor_Emission.png) | 1024 × 1024 each | Cracks between coals and in cinders inside the basket. |
| Campfire | [Campfire_BaseColor.png](textures/Campfire_BaseColor.png) | [Campfire_BaseColor_Emission.png](textures/Campfire_BaseColor_Emission.png) | 1024 × 1024 each | Coals beneath and between the logs. Stones and wood stay dark. |
| LanternPost | [LanternPost_BaseColor.png](textures/LanternPost_BaseColor.png) | [LanternPost_BaseColor_Emission.png](textures/LanternPost_BaseColor_Emission.png) | 1024 × 1024 each | Six horn panes. The lead lines, brass stars and frame stay dark. |
| TorchPost | [TorchPost_BaseColor.png](textures/TorchPost_BaseColor.png) | — | 1024 × 1024 | Unlit head. Attach the separate flame. |
| WallTorch | [WallTorch_BaseColor.png](textures/WallTorch_BaseColor.png) | — | 1024 × 1024 | Unlit head. Attach the separate flame. |
| Flame | [Flame_Color.png](textures/Flame_Color.png) | — | 1024 × 1024 | RGBA. Colour and opacity are in one file. |

All five masks match their colour files in pixel dimensions and atlas orientation. The building masks follow the original brushwork, including the narrow diamond leading. The new masks use the same chart rotations and dimensions as the colour paintings. Coverage checks found active texels on each imported LOD and verified that the other material charts remain black. Edge filtering softens transitions over roughly one or two pixels.

The night view uses the re-imported FBXs, separate flames, warm preview lights and a moonlit sky. The lights, sky and bloom are confined to the sheets. The tightest visual compromises are the more angular stones at Campfire LOD1 and the omitted individual brass studs at Brazier LOD1. The flame cards can reveal their crossing from steep overhead views. Unity and live URP alpha sorting, bloom and emission intensity were unavailable for testing.

## Woodland revision

The three trees and the bush each have their own opaque atlas. The night update leaves all 15 accepted models, the original colour textures, the terrain, the moon and the first four sheets unchanged.

- **Tree_Broadleaf** keeps its near and middle trunk geometry and all 11 original bark paintings. Each crown has a light yellow-green top, a cool green underside and broken scalloped ink strokes. The far mesh uses 12 triangles for a flared trunk and 48 for four overlapping lobes.
- **Tree_Conifer** has six staggered tiers. Each full-detail tier curves back under the drooping tips, with dark hollows above sprays of inked needles. The middle mesh retains all six tiers.
- **Tree_Broadleaf_B** is an 11 m silver birch with a slender, bending trunk, pale flaking bark and hanging leaf bunches. **Bush** is a 1.4 m hedgerow shrub with a 2 × 1.795 m spread. Its cooler foliage runs to the soil.
- **Ground_Rock** shows the inclined beds, weathering and fractures of exposed cliff rock. **Ground_Cobble** retains the previous stone pattern for village yards. All five grounds wrap across 1,024 distinct sample positions per axis.

## Village and woodland inventory

Dimensions are full **width × depth × height** in metres, including the buried portions, eaves, sign and rigging. These are Blender X × Y × Z after re-import, equivalent to Unity X × Z × Y. The vertical range uses the placement origin as zero. Triangle counts show the measured value followed by the budget.

| Asset | Level | Triangles / limit | Bounds · m | Vertical range · m | Texture in `textures/` |
|---|---|---:|---|---|---|
| [Tree_Broadleaf](Tree_Broadleaf.fbx) | LOD0 | 1,464 / 1,500 | 9.443 × 7.488 × 9.300 | -0.300 to 9.000 | [Tree_Broadleaf_BaseColor.png](textures/Tree_Broadleaf_BaseColor.png) |
| [Tree_Broadleaf](Tree_Broadleaf.fbx) | LOD1 | 400 / 400 | 9.301 × 7.678 × 9.300 | -0.300 to 9.000 | [Tree_Broadleaf_BaseColor.png](textures/Tree_Broadleaf_BaseColor.png) |
| [Tree_Broadleaf](Tree_Broadleaf.fbx) | LOD2 | 60 / 60 | 9.440 × 7.495 × 9.300 | -0.300 to 9.000 | [Tree_Broadleaf_BaseColor.png](textures/Tree_Broadleaf_BaseColor.png) |
| [Tree_Conifer](Tree_Conifer.fbx) | LOD0 | 1,194 / 1,200 | 5.395 × 5.353 × 12.300 | -0.300 to 12.000 | [Tree_Conifer_BaseColor.png](textures/Tree_Conifer_BaseColor.png) |
| [Tree_Conifer](Tree_Conifer.fbx) | LOD1 | 300 / 300 | 5.367 × 5.249 × 12.300 | -0.300 to 12.000 | [Tree_Conifer_BaseColor.png](textures/Tree_Conifer_BaseColor.png) |
| [Tree_Conifer](Tree_Conifer.fbx) | LOD2 | 40 / 40 | 5.470 × 5.426 × 12.300 | -0.300 to 12.000 | [Tree_Conifer_BaseColor.png](textures/Tree_Conifer_BaseColor.png) |
| [Tree_Broadleaf_B](Tree_Broadleaf_B.fbx) | LOD0 | 1,200 / 1,200 | 5.016 × 4.512 × 11.300 | -0.300 to 11.000 | [Tree_Broadleaf_B_BaseColor.png](textures/Tree_Broadleaf_B_BaseColor.png) |
| [Tree_Broadleaf_B](Tree_Broadleaf_B.fbx) | LOD1 | 344 / 350 | 5.106 × 4.445 × 11.300 | -0.300 to 11.000 | [Tree_Broadleaf_B_BaseColor.png](textures/Tree_Broadleaf_B_BaseColor.png) |
| [Tree_Broadleaf_B](Tree_Broadleaf_B.fbx) | LOD2 | 50 / 50 | 4.961 × 4.539 × 11.300 | -0.300 to 11.000 | [Tree_Broadleaf_B_BaseColor.png](textures/Tree_Broadleaf_B_BaseColor.png) |
| [Bush](Bush.fbx) | LOD0 | 300 / 300 | 2.000 × 1.795 × 1.700 | -0.300 to 1.400 | [Bush_BaseColor.png](textures/Bush_BaseColor.png) |
| [Bush](Bush.fbx) | LOD1 | 80 / 80 | 2.000 × 1.795 × 1.700 | -0.300 to 1.400 | [Bush_BaseColor.png](textures/Bush_BaseColor.png) |
| [Bush](Bush.fbx) | LOD2 | 24 / 24 | 2.000 × 1.795 × 1.700 | -0.300 to 1.400 | [Bush_BaseColor.png](textures/Bush_BaseColor.png) |
| [Rock_A](Rock_A.fbx) | LOD0 | 280 / 300 | 0.600 × 0.417 × 0.213 | 0.000 to 0.213 | [Rocks_BaseColor.png](textures/Rocks_BaseColor.png) |
| [Rock_A](Rock_A.fbx) | LOD1 | 80 / 80 | 0.600 × 0.417 × 0.213 | 0.000 to 0.213 | [Rocks_BaseColor.png](textures/Rocks_BaseColor.png) |
| [Rock_B](Rock_B.fbx) | LOD0 | 280 / 300 | 1.200 × 0.930 × 0.870 | 0.000 to 0.870 | [Rocks_BaseColor.png](textures/Rocks_BaseColor.png) |
| [Rock_B](Rock_B.fbx) | LOD1 | 80 / 80 | 1.200 × 0.930 × 0.870 | 0.000 to 0.870 | [Rocks_BaseColor.png](textures/Rocks_BaseColor.png) |
| [Rock_C](Rock_C.fbx) | LOD0 | 280 / 300 | 2.500 × 1.900 × 1.520 | 0.000 to 1.520 | [Rocks_BaseColor.png](textures/Rocks_BaseColor.png) |
| [Rock_C](Rock_C.fbx) | LOD1 | 80 / 80 | 2.500 × 1.900 × 1.520 | 0.000 to 1.520 | [Rocks_BaseColor.png](textures/Rocks_BaseColor.png) |
| [Cottage](Cottage.fbx) | LOD0 | 2,446 / 2,500 | 7.240 × 6.276 × 6.967 | -0.300 to 6.667 | [Cottage_BaseColor.png](textures/Cottage_BaseColor.png) |
| [Cottage](Cottage.fbx) | LOD1 | 294 / 300 | 7.240 × 6.167 × 6.967 | -0.300 to 6.667 | [Cottage_BaseColor.png](textures/Cottage_BaseColor.png) |
| [Inn](Inn.fbx) | LOD0 | 3,996 / 4,000 | 15.164 × 9.725 × 10.737 | -0.300 to 10.437 | [Inn_BaseColor.png](textures/Inn_BaseColor.png) |
| [Inn](Inn.fbx) | LOD1 | 394 / 400 | 15.130 × 9.414 × 10.737 | -0.300 to 10.437 | [Inn_BaseColor.png](textures/Inn_BaseColor.png) |
| [Stable](Stable.fbx) | LOD0 | 1,164 / 1,200 | 7.890 × 5.081 × 4.191 | -0.300 to 3.891 | [Stable_BaseColor.png](textures/Stable_BaseColor.png) |
| [Stable](Stable.fbx) | LOD1 | 150 / 150 | 7.890 × 5.018 × 4.191 | -0.300 to 3.891 | [Stable_BaseColor.png](textures/Stable_BaseColor.png) |
| [Well](Well.fbx) | LOD0 | 800 / 800 | 1.944 × 1.626 × 2.823 | -0.300 to 2.523 | [Well_BaseColor.png](textures/Well_BaseColor.png) |
| [Well](Well.fbx) | LOD1 | 100 / 100 | 1.918 × 1.536 × 2.808 | -0.300 to 2.508 | [Well_BaseColor.png](textures/Well_BaseColor.png) |
| [Shrine](Shrine.fbx) | LOD0 | 652 / 800 | 2.516 × 2.516 × 3.800 | -0.300 to 3.500 | [Shrine_BaseColor.png](textures/Shrine_BaseColor.png) |
| [Shrine](Shrine.fbx) | LOD1 | 100 / 100 | 2.500 × 2.500 × 3.800 | -0.300 to 3.500 | [Shrine_BaseColor.png](textures/Shrine_BaseColor.png) |
| [DistancePost](DistancePost.fbx) | LOD0 | 146 / 150 | 0.698 × 0.370 × 1.500 | -0.300 to 1.200 | [DistancePost_BaseColor.png](textures/DistancePost_BaseColor.png) |
| [DistancePost](DistancePost.fbx) | LOD1 | 26 / 30 | 0.698 × 0.319 × 1.500 | -0.300 to 1.200 | [DistancePost_BaseColor.png](textures/DistancePost_BaseColor.png) |
| [CardHouse](CardHouse.fbx) | LOD0 | 1,424 / 1,500 | 6.178 × 6.999 × 11.668 | -0.300 to 11.368 | [CardHouse_BaseColor.png](textures/CardHouse_BaseColor.png) |
| [CardHouse](CardHouse.fbx) | LOD1 | 184 / 200 | 6.173 × 6.999 × 11.681 | -0.300 to 11.381 | [CardHouse_BaseColor.png](textures/CardHouse_BaseColor.png) |
| [Boat](Boat.fbx) | LOD0 | 1,440 / 1,500 | 6.000 × 2.136 × 5.110 | -0.480 to 4.630 | [Boat_BaseColor.png](textures/Boat_BaseColor.png) |
| [Boat](Boat.fbx) | LOD1 | 200 / 200 | 6.000 × 2.086 × 5.090 | -0.480 to 4.610 | [Boat_BaseColor.png](textures/Boat_BaseColor.png) |

The village and woodland base colours are opaque RGB PNGs in sRGB. Inn and CardHouse use 2048 × 2048. The other model atlases use 1024 × 1024. The three rocks share `Rocks_BaseColor.png`. Each tree has its own atlas.

| Standalone texture | Pixels | Mapping |
|---|---:|---|
| [Ground_Grass.png](textures/Ground_Grass.png) | 1024 × 1024 | Repeat in both directions, 4 × 4 m per tile |
| [Ground_Dirt.png](textures/Ground_Dirt.png) | 1024 × 1024 | Repeat in both directions, 4 × 4 m per tile |
| [Ground_Rock.png](textures/Ground_Rock.png) | 1024 × 1024 | Repeat in both directions, 4 × 4 m per tile |
| [Ground_Sand.png](textures/Ground_Sand.png) | 1024 × 1024 | Repeat in both directions, 4 × 4 m per tile |
| [Ground_Cobble.png](textures/Ground_Cobble.png) | 1024 × 1024 | Repeat in both directions, 4 × 4 m per tile |
| [Moon_Albedo.png](textures/Moon_Albedo.png) | 2048 × 1024 | Equirectangular sphere, repeat longitude and clamp latitude |

## Village and woodland placement

- **Ground contact.** Place the local origin on the tangent plane. The building walls, supports and footings, roots, card feet and post reach 0.30 m below it at authored scale. The quoted tree heights are above grade. Uniform scaling also scales burial depth to 0.24–0.39 m at 0.8–1.3×. Greater local ground drops need a placement adjustment.
- **Rocks.** Start at the base, then lower by up to one fifth of the height. The available offsets are approximately 0.043 m for A, 0.174 m for B and 0.304 m for C. The three forms are a low slab, a tilted wedge and a broad crag.
- **Buildings.** Front doors and the stable opening face Blender −Y. The cottage encloses 6 × 4.8 m at the walls. The inn has a 13.5 × 6.6 m lower storey under a projecting 14 × 7 m upper floor. The stable occupies about 7 × 4 m at the posts. Roof overhangs and the inn bracket extend beyond these footprints. The cottage and inn have closed doors and exterior detailing only. The well measures about 1.6 m across the stone coping.
- **CardHouse.** Each card measures 12 m along the leaning edge and 7 m along the ridge, with about 0.17 m of thickness and lightly worn edges. The 12 m includes the buried foot. Follow Blender Y through the arch. The patterned backs face out. The painted parchment faces, inn sign and roadside plaque are blank. Clipping every triangle to the 0–3 m height band gives a centred clear width of 4.045 m at LOD0 and 4.012 m at LOD1 along the whole passage.
- **Boat.** Place the origin at sea level. The waterline is **0.48 m above the keel** at both levels. The hull runs along Blender X with the bow at +X. The 5 m waterline runs from −2.50 m to +2.50 m at both levels and is about 1.875 m wide amidships. Its interior floor sits above sea level.
- **Materials.** Use opaque URP Lit with the supplied base colour, low smoothness and zero metallic. Painted ink marks joints, creases, roof courses and material boundaries. The colours include local crevice depth and vertical variation. Lighting and cast shadows come from the scene. Only the separate flame uses alpha. The pack has no baked sun direction, silhouette stroke or normal maps.

## Review and validation

Each asset has one material and one UV set per mesh. The LODs reuse the material and painted regions. The geometry apart from the requested flame cards consists of closed solids, with intersections between separately built parts. All four vegetation models retain volumetric foliage at every level.

The build checks binary FBX 7.4 model nodes, Y-up conversion, metre units, identity mesh transforms and external relative texture paths. It imports every file into a new empty Blender scene, compares its vertices with the source, and measures object names, materials, dimensions and origins. It checks for loose vertices, degenerate triangles, inverted shells, open or nonmanifold edges, self-crossings, floating pieces and overlapping UV triangles. The three flame cards are the only intentionally open surfaces. All levels passed. Cameras, backdrops, ground receivers and lamps exist only in the illustration scenes.

A second pass through Blender’s native FBX importer independently confirmed the world dimensions, triangle counts and material assignments.

The first four plates cover the previously accepted village and woodland. The first plate includes enlarged studies and a lineup at one common scale. The second fixes the viewing angle and scale within each LOD comparison. The upper three rows of the distance sheet use independent perspective crops at native size from a 1440 px high frame, 60° vertical field of view and 1.7 m eye height. At 30, 150 and 600 m the vegetation uses LOD0, LOD1 and LOD2. The buildings use LOD0, LOD1 and LOD1. These are flat-ground checks without atmospheric extinction or planetary occlusion.

The wood is a single perspective render from 1.7 m eye height, 40 m from the centre of the stand. It uses 9 oaks, 10 birches, 9 firs and 12 bushes on a gently rolling bank covered in `Ground_Grass`. All instances use LOD0 with random rotations about the vertical axis and random uniform scale from 0.8 to 1.3. The wider view uses its own resolution so individual brush marks remain visible. The scale pairs below it show LOD2 from another angle. The shrub pair is enlarged fourfold. The exact planting is recorded in `work/planting.json`.

The terrain plate includes 6 × 6 plane renders, close texture samples, a four-corner join on the cliff and two views of the moon. The ground wrap check compares the average absolute RGB difference across each wrap with the average between interior neighbours. The ten ratios range from **0.87 to 1.18**. A duplicated row or column would give zero. The textures also passed a visual check at 20 × 20 repeats.

## Weakest matches and limits

1. **Tree_Broadleaf_B at LOD2.** The 50-triangle birch keeps its pale trunk and three crown groups, but its fine forks disappear. The separated lower bunches have the most visible change when enlarged.
2. **Tree_Conifer at LOD2.** Three angular masses replace six rolled tiers at 40 triangles. The loss of depth along the hems is clearest from below. Repeated tall firs are the easiest shapes to pick out in the mixed wood.
3. **Tree_Broadleaf and Bush at LOD2.** The oak keeps separate lobes, though their shoulders are more angular. The shrub merges eight clumps into one rounded 24-triangle volume. These changes show most clearly if the far meshes are used at close range.

Unity was unavailable in this workspace. The FBX and Blender checks cover the interchange data. Live URP lighting, importer behaviour, mip filtering and LOD transitions on the globe remain untested. Ground maps repeat every four metres by design. Their broad contrast is subdued so the engine can add larger colour variation.

## Rebuild

Run `./rebuild.sh` from the project root. The command preserves approved files already present in `out/` and regenerates missing ones from source. It reads the generators in `scripts/`, keeps intermediate files in `work/` and writes the pack to `out/`. It re-imports every FBX, keeps the original four plates when present and rebuilds the lights, masks and both night plates. An empty `work/` forces fresh renders. The build is offline and uses headless Blender 5.2.4 LTS with Cycles, Python 3.14, NumPy, Pillow, SciPy, Shapely and PyOpenColorIO. It creates a local linear Rec.709 and sRGB preview configuration to accommodate the installed OpenColorIO version. The sheet fonts are Linux Libertine and Montserrat, with Liberation fallbacks. Detailed measurements are in `work/report.json`, `work/light-report.json` and `work/emission-report.json`. Further placement decisions are in [QUESTIONS.md](../QUESTIONS.md).
