"""About: a sparse, dim starfield filling the view behind the text (about.bin), from seeded random points."""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402
from dotsfile import N_POINTS  # noqa: E402

rng = np.random.default_rng(9)
pos = rng.uniform(-1, 1, (N_POINTS, 3)) * (1.0, 0.62, 0.6)
lum = 0.05 + 0.2 * rng.random(N_POINTS) ** 2  # mostly near the dim end
bright = rng.random(N_POINTS) < 0.02
lum[bright] = rng.uniform(0.5, 0.8, bright.sum())
dotsfile.write(ROOT / "public/shapes/about.bin", dotsfile.fit(pos, 1.0, 0.62), lum)
out = ROOT / "public/data/about.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps({"source": "Seeded random points", "placeholder": False}, indent=2) + "\n", encoding="utf-8")
