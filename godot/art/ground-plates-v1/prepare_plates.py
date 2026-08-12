#!/usr/bin/env python3
"""Turn the raw Codex ground plates into the four files the Cliff ships.

Three things happen here, in this order:

  1. GROW. The generator's ragged transparent edge tracks the island polygon closely
     but not exactly, so in places it cuts a few tens of pixels INSIDE the island and
     leaves a hole. Paint is bled outward until the polygon is covered edge to edge.
     Anything that spills past the polygon is clipped in-engine by the base fill, so
     the smeared colour out there is never seen.
  2. FEATHER. Every plate but the north-west one overlaps its already-drawn
     neighbours by `OVERLAP` world px. That overlap is ramped from transparent to
     opaque so plates cross-fade instead of butting on a visible line.
  3. RESAMPLE to exactly one texel per world pixel and save as lossy WebP - the plates
     are 3-6 MB each as PNG and this is a git repository.

Run it from the raw plate directory:

  python3 godot/art/ground-plates-v1/prepare_plates.py <dir-with-plate-{nw,ne,sw,se}.png>

`<dir>` defaults to the scratch directory the plates were generated in. The finished
files land next to this script.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))

## Must match `CliffGround.ISLAND` in godot/scripts/cliff_ground.gd.
ISLAND = [
    (700, 900), (1000, 675), (1200, 525), (1500, 300), (2200, 260), (2900, 340),
    (3500, 560), (4050, 900), (4400, 1350), (4480, 1900), (4300, 2400),
    (3900, 2800), (3300, 3060), (2600, 3140), (1900, 3050), (1300, 2800),
    (850, 2400), (620, 1850), (600, 1350),
]
OVERLAP = 160
## World rect and feathered edges per plate. Must match `CliffGround.GROUND_PLATES`.
PLATES = [
    ("nw", (600, 260, 1940, 1440), []),
    ("ne", (2380, 260, 2100, 1440), ["left"]),
    ("sw", (600, 1540, 1940, 1600), ["top"]),
    ("se", (2380, 1540, 2100, 1600), ["left", "top"]),
]
## How far paint is bled outward, in world px. Comfortably more than the observed
## drift between the generated silhouette and the polygon.
GROW_DISTANCE = 64
WEBP_QUALITY = 92


def grow(image, distance):
    """Bleed painted colour outward into the transparent surround."""
    grown = image
    step = 8.0
    for _ in range(int(round(distance / step))):
        bled = grown.filter(ImageFilter.GaussianBlur(step * 0.75))
        pixels = np.asarray(bled, dtype=np.float32)
        # Push the bled alpha back up: a blur halves it, and we want solid paint out
        # there, not a fog.
        pixels[..., 3] = np.clip(pixels[..., 3] * 3.0, 0, 255)
        bled = Image.fromarray(pixels.astype(np.uint8), "RGBA")
        grown = Image.alpha_composite(bled, grown)
    return grown


def feather(image, rect, edges):
    """Ramp the alpha to nothing across the strip that overlaps an earlier plate."""
    if not edges:
        return image
    _, _, width, height = rect
    scale_x = image.width / float(width)
    scale_y = image.height / float(height)
    pixels = np.asarray(image, dtype=np.float32).copy()
    alpha = pixels[..., 3]
    if "left" in edges:
        span = max(1, int(round(OVERLAP * scale_x)))
        ramp = np.clip(np.arange(image.width) / float(span), 0.0, 1.0)
        alpha *= ramp[None, :]
    if "top" in edges:
        span = max(1, int(round(OVERLAP * scale_y)))
        ramp = np.clip(np.arange(image.height) / float(span), 0.0, 1.0)
        alpha *= ramp[:, None]
    pixels[..., 3] = alpha
    return Image.fromarray(pixels.astype(np.uint8), "RGBA")


def island_mask(rect):
    """The island polygon, in this plate's own pixel space."""
    x, y, width, height = rect
    mask = Image.new("L", (width, height), 0)
    ImageDraw.Draw(mask).polygon([(px - x, py - y) for px, py in ISLAND], fill=255)
    return np.asarray(mask) > 127


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else HERE
    coverage = {}
    for name, rect, edges in PLATES:
        path = os.path.join(source, "plate-%s.png" % name)
        image = Image.open(path).convert("RGBA")
        _, _, width, height = rect
        image = image.resize((width, height), Image.LANCZOS)
        image = grow(image, GROW_DISTANCE)

        inside = island_mask(rect)
        alpha = np.asarray(image, dtype=np.float32)[..., 3] / 255.0
        holes = int((inside & (alpha < 0.99)).sum())
        coverage[name] = (holes, int(inside.sum()))

        image = feather(image, rect, edges)
        out = os.path.join(HERE, "plate-%s.webp" % name)
        image.save(out, "WEBP", quality=WEBP_QUALITY, method=6)
        print("%s  %dx%d  holes inside the island: %d / %d  -> %s (%.1f MB)"
              % (name, width, height, holes, inside.sum(), os.path.basename(out),
                 os.path.getsize(out) / 1e6))
    if any(holes for holes, _ in coverage.values()):
        print("WARNING: a plate does not cover its share of the island - raise GROW_DISTANCE")


if __name__ == "__main__":
    main()
