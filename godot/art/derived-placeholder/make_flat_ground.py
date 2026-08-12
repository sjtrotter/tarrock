#!/usr/bin/env python3
"""Derive FLAT-LIT interspersal art from the painterly blobs in `game-ready-sprites-v1`.

Why this exists
---------------
The pack's ground blobs are beautiful but each one is painted as a lit object: a
low-frequency light/dark gradient across the blob, and on some of them a dome
(`detail-stones`) or a pit (`detail-disturbed-earth`). Scattered at random rotations
those gradients disagree with each other, and the result reads as bumpy fake relief
on ground that is supposed to be flat - the director's "weird depth look".

The ground itself is now painted plates (`art/ground-plates-v1/`), so almost all of
those blobs are simply gone. What survives is one sparse interspersal pass of
flowers, and it has to be flat-lit or it puts the problem straight back.

  flatten  homomorphic: divide out the alpha-weighted low-frequency luminance, so the
           blob ends up at an even value with its brush detail intact. Domes, pits
           and edge vignettes go; painted petals and leaves stay.

The result is an INTERIM asset standing in for properly painted flat-lit scatter -
see the "flat-lit ground scatter" item in godot/art/ART-REQUESTS.md.

  python3 godot/art/derived-placeholder/make_flat_ground.py
"""
import os

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "game-ready-sprites-v1", "frames", "environment", "terrain")
OUT = os.path.join(HERE, "flat-ground")

## Radius of the low-frequency light the flattener removes. Well above the scale of a
## painted clump (30-60 px) and well below the blob (320 px), so brushwork survives
## and form shading does not.
BLUR_RADIUS = 34.0
## Residual contrast after flattening. 1.0 keeps every brush stroke; the blobs read a
## touch busy at that, so back it off slightly.
DETAIL_GAIN = 0.88
## Clamp on the flattening gain, so a genuinely near-black stroke is not blown out.
GAIN_LIMITS = (0.55, 1.9)

SOURCES = ["detail-flowers"]

## Cutting the flowers off their disc. `detail-flowers` is a whole blob of ground with
## flowers growing on it; dropped onto a painted plate the disc shows as a pale oval
## stain. Anything close in colour to its own local background is the disc, so it goes
## - what survives is the petals and the leaves that stand out from it.
CUTOUT_BACKGROUND_RADIUS = 11.0
## Colour distance (0-255 per channel, summed over RGB) at which a pixel is fully kept.
CUTOUT_KEEP_ABOVE = 78.0
CUTOUT_DROP_BELOW = 32.0
## Softens the cutout so petals do not come out with a crisp die-cut edge.
CUTOUT_FEATHER = 1.2


def flatten(path):
    """Remove the baked lighting from one RGBA blob, returning a float array."""
    image = np.asarray(Image.open(path).convert("RGBA"), dtype=np.float32)
    rgb, alpha = image[..., :3], image[..., 3:4] / 255.0

    luma = rgb.mean(axis=2, keepdims=True)

    # Alpha-weighted blur: the transparent surround must not drag the edges dark.
    # (Pillow only blurs 8-bit planes, so both inputs are carried in 0-255.)
    def blur(plane):
        source = Image.fromarray(np.clip(plane[..., 0], 0.0, 255.0).astype(np.uint8), "L")
        return np.asarray(
            source.filter(ImageFilter.GaussianBlur(BLUR_RADIUS)), dtype=np.float32
        )[..., None]

    low = blur(luma * alpha) / np.maximum(blur(alpha * 255.0) / 255.0, 1e-3)
    covered = alpha[..., 0] > 0.5
    target = float(luma[..., 0][covered].mean())
    gain = np.clip(target / np.maximum(low, 1e-4), *GAIN_LIMITS)
    flat = rgb * gain
    # Pull the remaining local contrast in a little.
    flat = target + (flat - target) * DETAIL_GAIN
    return np.concatenate([np.clip(flat, 0.0, 255.0), image[..., 3:4]], axis=2)


def cut_out(pixels):
    """Drop the blob's own ground disc, keeping only what stands out from it."""
    rgb = pixels[..., :3]
    background = np.asarray(
        Image.fromarray(rgb.astype(np.uint8), "RGB").filter(
            ImageFilter.GaussianBlur(CUTOUT_BACKGROUND_RADIUS)),
        dtype=np.float32,
    )
    distance = np.abs(rgb - background).sum(axis=2)
    keep = np.clip(
        (distance - CUTOUT_DROP_BELOW) / (CUTOUT_KEEP_ABOVE - CUTOUT_DROP_BELOW), 0.0, 1.0)
    keep = keep * keep * (3.0 - 2.0 * keep)
    keep = np.asarray(
        Image.fromarray((keep * 255.0).astype(np.uint8), "L").filter(
            ImageFilter.GaussianBlur(CUTOUT_FEATHER)),
        dtype=np.float32,
    ) / 255.0
    out = pixels.copy()
    out[..., 3] *= keep
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for index, source in enumerate(SOURCES):
        pixels = cut_out(flatten(os.path.join(SRC, source + ".png")))
        name = "flowers-%d.png" % index
        Image.fromarray(pixels.astype(np.uint8), "RGBA").save(os.path.join(OUT, name))
        print("wrote", name, "from", source)


if __name__ == "__main__":
    main()
