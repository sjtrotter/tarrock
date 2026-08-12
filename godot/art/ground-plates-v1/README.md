# Ground plates — the Cliff (v1)

The whole ground of the Cliff, as four large painted images instead of ~565 scattered
blob sprites. Generated with Codex image generation, post-processed by
[`prepare_plates.py`](prepare_plates.py), consumed by
[`../../scripts/cliff_ground.gd`](../../scripts/cliff_ground.gd) → `GROUND_PLATES`.

## Why plates

The director's note on the blob ground was three things:

1. **"paint-mixing look"** — every blob was multiplied by a zone colour sampled at its
   own centre, so the island was a continuous mush of slightly different greens.
2. **"weird depth look"** on the bare and stony spots — the blobs carry baked
   directional light, and `detail-stones` is a *dome* while `detail-disturbed-earth`
   is a *pit*. Scattered at random rotations their light directions disagree, and flat
   ground grew fake relief.
3. Repetition — four meadow variants across 565 placements.

Plates fix all three by construction: the zoning is **in the paint**, painted once
against a layout rendered from the constants in `cliff_ground.gd`, with flat ambient
light mandated and no cast shadows anywhere. There is no `modulate` on any ground
node, and `ground_coverage_test.gd` asserts that.

## The set

| Plate | World rect (x, y, w, h) | Feathered into |
|---|---|---|
| `plate-nw.webp` | 600, 260, 1940, 1440 | — (drawn first) |
| `plate-ne.webp` | 2380, 260, 2100, 1440 | left 160 px, over NW |
| `plate-sw.webp` | 600, 1540, 1940, 1600 | top 160 px, over NW |
| `plate-se.webp` | 2380, 1540, 2100, 1600 | left + top 160 px, over SW/NE/NW |

One texel per world pixel. Lossy WebP (quality 92) — as PNG the set is ~22 MB, which
does not belong in a git repository, and the plates are painterly ground where WebP
artefacts are invisible.

`BASE_GROUND_COLOR` in `cliff_ground.gd` is the mean colour of the four plates, so a
sliver of base showing anywhere reads as more ground rather than as a hole.

## Regenerating

1. Render the layout reference from the scene data — island polygon, path polyline,
   campsites, dead tree, rim band, bowl — as a flat colour-coded map. The zone shapes
   come from `ISLAND`, `PATH_POINTS`, `CAMPSITES`, `BOWL_CENTRE`/`BOWL_RADIUS`,
   `EXPOSURE_DEPTH`, `DEAD_TREE_POSITION`/`SHADE_RADIUS`. **If any of those constants
   change, the plates are stale.**
2. Crop the layout per plate rect, at exactly the pixel size you want back (the
   generator matches the reference image's dimensions), and burn the colour key into
   the crop.
3. One `codex exec -s workspace-write -i <layout crop> -i <the accepted NW plate>
   -i <style anchor sheet> -- "<prompt>" < /dev/null` per plate, **one at a time**.
4. `python3 prepare_plates.py <dir with plate-{nw,ne,sw,se}.png>` — grows the paint
   outward to cover the polygon, feathers the overlaps, resamples, writes the WebPs
   here, and reports any hole left inside the island.
5. `godot --headless --path godot --script tests/ground_coverage_test.gd`.

### Prompt lessons (paid for once already)

- `codex exec`'s `-i/--image` is **variadic**: the prompt must come after a `--`
  separator or the last `-i` swallows it and Codex reports "No prompt provided via
  stdin".
- Give the model the **accepted neighbouring plate** as a reference and tell it to
  match the look and *not* the composition. The first NE attempt copied NW's worn
  path straight across a quadrant that has no path in it.
- State, per plate, which zones **are** present and which are **absent**, with the
  absent ones called out as a failure condition. Percentages of the area help.
- Spell the flat-lighting rule out as a list of specific prohibitions — no cast
  shadows, no directional light, no form shading, no vignette, no highlights — and
  give the test for it: *if a viewer can point at a spot and say "the light comes from
  over there", it is wrong.*
- Expect the generated silhouette to drift from the polygon by tens of pixels either
  way. That is what `prepare_plates.py`'s grow step is for; do not try to fix it in
  the prompt.

## Status

Interim. These are generated art standing in for painted art, and they are a large
improvement on what they replaced, not a final answer. The known weaknesses:

- Resolution. The generator emits ~1450 px on the long edge and the plates are
  upsampled to their world size, so the brushwork is slightly softer than the
  character sprites it sits under.
- Zone boundaries are a little harder-edged than the "grass thins out into dirt" the
  brief asked for, especially where the dry rim meets the bowl on `plate-ne`.
- `plate-ne`'s dry rim is more uniform than `plate-nw`'s.
