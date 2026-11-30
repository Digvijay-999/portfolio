"""Stucart: a shopping bag with six products, drawn by script (illustrative). A keyframe pair, same point order:
stucart-out.bin has the products in an arc above the bag, stucart.bin has them stacked inside it.
The bag's dots are identical in both. Writes public/shapes/stucart{-out,}.bin and public/data/stucart.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent.parent
rng = np.random.default_rng(41)
TOP_W, BOT_W, BAG_H = 1.15, 0.95, 0.95  # tote: wider at the opening
RIM_Y = 0.0


def segment(m, a, b):
    t = rng.uniform(0, 1, m)[:, None]
    return np.asarray(a) + t * (np.asarray(b) - np.asarray(a))


def outline(m, corners):
    """m points on a closed polygon, spread by edge length."""
    c = np.asarray(corners, float)
    nxt = np.roll(c, -1, 0)
    ln = np.linalg.norm(nxt - c, axis=1)
    k = rng.choice(len(c), m, p=ln / ln.sum())
    t = rng.uniform(0, 1, m)[:, None]
    return c[k] + t * (nxt[k] - c[k])


def fill(m, corners):
    """m points inside a convex polygon (rejection sampling in its box)."""
    c = np.asarray(corners, float)
    lo, hi = c.min(0), c.max(0)
    out = np.zeros((0, 2))
    while len(out) < m:
        p = rng.uniform(lo, hi, (m * 3, 2))
        inside = np.ones(len(p), bool)
        for a, b in zip(c, np.roll(c, -1, 0)):
            inside &= (b[0] - a[0]) * (p[:, 1] - a[1]) - (b[1] - a[1]) * (p[:, 0] - a[0]) >= 0
        out = np.vstack([out, p[inside]])
    return out[:m]


def bag():
    body = [(-BOT_W / 2, RIM_Y - BAG_H), (BOT_W / 2, RIM_Y - BAG_H), (TOP_W / 2, RIM_Y), (-TOP_W / 2, RIM_Y)]  # CCW
    pts, lum = [], []
    m = 4200
    pts.append(outline(m, body) + rng.normal(0, 0.003, (m, 2)))
    lum.append(rng.uniform(0.8, 1.0, m))
    m = 900  # rim band: a second line just under the opening
    pts.append(segment(m, (-TOP_W / 2 + 0.01, RIM_Y - 0.05), (TOP_W / 2 - 0.01, RIM_Y - 0.05)))
    lum.append(rng.uniform(0.45, 0.65, m))
    m = 5200
    pts.append(fill(m, body))
    lum.append(rng.uniform(0.1, 0.2, m))
    for sx in (-1, 1):  # two arched handles
        m = 1400
        a = rng.uniform(0, np.pi, m)
        cx = sx * 0.2
        pts.append(np.c_[cx + 0.16 * np.cos(a), RIM_Y + 0.33 * np.sin(a)] + rng.normal(0, 0.004, (m, 2)))
        lum.append(rng.uniform(0.75, 1.0, m))
    p = np.vstack(pts)
    return np.c_[p, rng.normal(0, 0.01, len(p))], np.concatenate(lum)


def product(kind, m):
    """One product's dots centred at 0: bright outline (40%) and dim fill."""
    m_e = int(m * 0.4)
    if kind == "ball":
        a = rng.uniform(0, 2 * np.pi, m_e)
        e = np.c_[np.cos(a), np.sin(a)] * 0.11
        r = 0.11 * np.sqrt(rng.uniform(0, 0.85, m - m_e))
        a = rng.uniform(0, 2 * np.pi, m - m_e)
        f = np.c_[np.cos(a) * r, np.sin(a) * r]
    else:
        poly = {
            "box": [(-0.13, -0.1), (0.13, -0.1), (0.13, 0.1), (-0.13, 0.1)],
            "tall": [(-0.07, -0.16), (0.07, -0.16), (0.07, 0.16), (-0.07, 0.16)],
            "bottle": [(-0.07, -0.17), (0.07, -0.17), (0.07, 0.06), (0.03, 0.12), (0.03, 0.19), (-0.03, 0.19), (-0.03, 0.12), (-0.07, 0.06)],
            "flat": [(-0.15, -0.05), (0.15, -0.05), (0.15, 0.05), (-0.15, 0.05)],
            "cup": [(-0.08, -0.12), (0.08, -0.12), (0.1, 0.12), (-0.1, 0.12)],
        }[kind]
        e = outline(m_e, poly)
        # the bottle is not convex: fill its body and neck separately
        if kind == "bottle":
            n_body = int((m - m_e) * 0.85)
            f = np.vstack([fill(n_body, poly[:3] + [poly[-1]]), fill(m - m_e - n_body, [(-0.03, 0.06), (0.03, 0.06), (0.03, 0.19), (-0.03, 0.19)])])
        else:
            f = fill(m - m_e, poly)
    return np.vstack([e, f]), np.r_[rng.uniform(0.8, 1.0, m_e), rng.uniform(0.25, 0.4, m - m_e)]


KINDS = ["box", "bottle", "ball", "flat", "tall", "cup"]
# outside: an arc over the bag (x, y, tilt in degrees); inside: stacked in the opening, tops above the rim
OUT = [(-0.82, 0.25, -20), (-0.55, 0.62, -12), (-0.19, 0.85, -5), (0.19, 0.85, 6), (0.55, 0.62, 14), (0.82, 0.25, 22)]
IN = [(-0.33, 0.02, -6), (-0.13, 0.1, 4), (0.08, 0.03, 0), (0.3, -0.04, 8), (0.42, 0.08, -10), (-0.4, -0.14, 3)]


def place(p, x, y, deg, z):
    a = np.radians(deg)
    r = np.c_[p[:, 0] * np.cos(a) - p[:, 1] * np.sin(a), p[:, 0] * np.sin(a) + p[:, 1] * np.cos(a)]
    return np.c_[r + [x, y], np.full(len(p), z) + rng.normal(0, 0.004, len(p))]


def main():
    bag_pos, bag_lum = bag()
    m_prod = (dotsfile.N_POINTS - len(bag_pos)) // len(KINDS)
    extra = dotsfile.N_POINTS - len(bag_pos) - m_prod * len(KINDS)
    out_pos, in_pos, lum, flags = [bag_pos], [bag_pos], [bag_lum], [np.zeros(len(bag_pos), np.uint8)]
    for g, kind in enumerate(KINDS):
        m = m_prod + (extra if g == 0 else 0)
        local, l = product(kind, m)
        out_pos.append(place(local, *OUT[g], z=0.08))
        in_pos.append(place(local, *IN[g], z=0.06 * (g % 3) - 0.06))
        lum.append(l)
        flags.append(np.full(m, dotsfile.group_flag(g + 1), np.uint8))
    out_pos, in_pos = np.vstack(out_pos), np.vstack(in_pos)
    lum, flags = np.concatenate(lum), np.concatenate(flags)
    assert len(out_pos) == len(in_pos) == dotsfile.N_POINTS
    # fit both with one transform so the bag stays put between the keyframes
    both = dotsfile.fit(np.vstack([out_pos, in_pos]), 0.72, 0.6)
    n = dotsfile.N_POINTS
    assert np.allclose(both[:len(bag_pos)], both[n:n + len(bag_pos)])
    dotsfile.write(ROOT / "public/shapes/stucart-out.bin", both[:n], lum, flags)
    dotsfile.write(ROOT / "public/shapes/stucart.bin", both[n:], lum, flags)
    p = ROOT / "public/data/stucart.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps({"source": "Diagram drawn by script", "placeholder": False}, indent=2) + "\n", "utf-8")
    print("wrote stucart-out.bin, stucart.bin and stucart.json")


if __name__ == "__main__":
    main()
