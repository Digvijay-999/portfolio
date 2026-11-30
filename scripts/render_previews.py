"""Render every public/shapes/*.bin (or the ids given) to public/shapes/png/<id>.png.

Orthographic front view (x right, y up) on #0a0a0b, 1200x1200, the box [-1.25, 1.25] mapped to the image so all
shapes keep their relative scale. Dots are additive soft discs sized by brightness, like the WebGL render.
Usage: uv run --with-requirements scripts/requirements.txt python scripts/render_previews.py [ids...]
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dotsfile  # noqa: E402

SHAPES = Path(__file__).resolve().parent.parent / "public" / "shapes"
SIZE, BOX = 1200, 1.25
BG = np.array([0x0A, 0x0A, 0x0B], np.float32) / 255
INK = np.array([0xEC, 0xEB, 0xE6], np.float32) / 255
ACCENT = np.array([0xFF, 0x6A, 0x3D], np.float32) / 255
ALPHA = 0.55  # per-dot opacity before additive accumulation


def render(path: Path) -> Image.Image:
    pos, lum, flags = dotsfile.read(path)
    px = (pos[:, 0] + BOX) / (2 * BOX) * SIZE
    py = (BOX - pos[:, 1]) / (2 * BOX) * SIZE
    big = (flags & dotsfile.ACCENT_BIG) > 0
    acc = (flags & (dotsfile.ACCENT_BIG | dotsfile.ACCENT_SMALL)) > 0
    radius = np.where(big, 4.5, 0.8 + 1.4 * lum)
    col = np.where(acc[:, None], ACCENT[None], INK[None] * (0.3 + 0.7 * lum)[:, None]) * ALPHA
    img = np.zeros((SIZE, SIZE, 3), np.float32)
    ix, iy = np.round(px).astype(int), np.round(py).astype(int)
    for d in range(-5, 6):
        for e in range(-5, 6):
            dist = np.hypot(d + ix - px, e + iy - py)
            w = np.clip(radius + 0.5 - dist, 0, 1)  # anti-aliased disc
            m = (w > 0) & (ix + d >= 0) & (ix + d < SIZE) & (iy + e >= 0) & (iy + e < SIZE)
            np.add.at(img, (iy[m] + e, ix[m] + d), col[m] * w[m, None])
    return Image.fromarray((np.clip(BG + img, 0, 1) * 255).astype(np.uint8))


def main(ids: list[str]) -> None:
    paths = [SHAPES / f"{i}.bin" for i in ids] if ids else sorted(SHAPES.glob("*.bin"))
    out = SHAPES / "png"
    out.mkdir(exist_ok=True)
    for p in paths:
        render(p).save(out / f"{p.stem}.png")
        print(f"{p.stem}.png")


if __name__ == "__main__":
    main(sys.argv[1:])
