"""LandSync: two parcel maps in two tones, out of register (landsync-a.bin) and registered (landsync-b.bin).
Parcels come from LandSync's demo-data/synthetic/pune_haveli_demo_parcels.geojson (cloned into scripts/.cache/).
Layer A is the parcels as given; layer B is the same parcels with a synthetic misregistration (rotation,
shift, per-vertex noise). Both files share one point order, so the morph is layer B sliding onto layer A."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402
from dotsfile import ACCENT_SMALL, N_POINTS, group_flag  # noqa: E402

REPO = ROOT / "scripts/.cache/LandSync"
GEOJSON = REPO / "demo-data/synthetic/pune_haveli_demo_parcels.geojson"
HALF = N_POINTS // 2
EDGE_SHARE = 0.7
N_CONFLICTS = 5
rng = np.random.default_rng(5)


def load():
    if not GEOJSON.exists():
        REPO.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["git", "clone", "--depth", "1", "https://github.com/Digvijay-999/LandSync", str(REPO)], check=True)
    feats = json.loads(GEOJSON.read_text(encoding="utf-8"))["features"]
    rings = []
    for f in feats:
        g = f["geometry"]
        ring = g["coordinates"][0] if g["type"] == "Polygon" else g["coordinates"][0][0]
        rings.append(np.array(ring, float)[:, :2])
    allp = np.vstack(rings)
    lon0, lat0 = allp.mean(0)
    R = 6371000.0
    proj = lambda r: np.column_stack([np.radians(r[:, 0] - lon0) * np.cos(np.radians(lat0)) * R,  # noqa: E731
                                      np.radians(r[:, 1] - lat0) * R])
    return feats, [proj(r) for r in rings]


def pick_conflicts(feats):
    """Deterministic: parcels flagged 'Boundary Overlap' first, then 'Boundary Review', by parcel id."""
    def rank(f):
        flags = f["properties"].get("risk_flags") or []
        return (0 if "Boundary Overlap" in flags else 1 if "Boundary Review" in flags else 2, f["properties"]["parcel_id"])
    order = sorted(range(len(feats)), key=lambda i: rank(feats[i]))
    return set(order[:N_CONFLICTS])


def edge_samples(rings, n):
    """(parcel index, edge index, t) for n points spread over all edges by length."""
    segs = [(pi, ei, np.linalg.norm(r[ei + 1] - r[ei])) for pi, r in enumerate(rings) for ei in range(len(r) - 1)]
    L = np.array([s[2] for s in segs])
    k = rng.choice(len(segs), n, p=L / L.sum())
    return np.array([segs[i][0] for i in k]), np.array([segs[i][1] for i in k]), rng.random(n)


def interior_samples(rings, n):
    """(parcel index, point) inside parcels, area-weighted, by rejection on each bbox."""
    area = np.array([0.5 * abs(np.dot(r[:-1, 0], r[1:, 1]) - np.dot(r[1:, 0], r[:-1, 1])) for r in rings])
    pis = rng.choice(len(rings), n, p=area / area.sum())
    pts = np.empty((n, 2))
    for i, pi in enumerate(pis):
        r = rings[pi]
        lo, hi = r.min(0), r.max(0)
        while True:
            p = lo + rng.random(2) * (hi - lo)
            if inside(p, r):
                pts[i] = p
                break
    return pis, pts


def inside(p, r):
    x, y = p
    c = False
    for (x1, y1), (x2, y2) in zip(r[:-1], r[1:]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            c = not c
    return c


def layer(rings, n):
    ne = int(n * EDGE_SHARE)
    return edge_samples(rings, ne), interior_samples(rings, n - ne)


def place(rings, samples):
    (ep, ee, et), (ip, ipts) = samples
    edge = np.array([rings[p][e] + (rings[p][e + 1] - rings[p][e]) * t for p, e, t in zip(ep, ee, et)])
    return np.vstack([edge, ipts]), np.r_[ep, ip], len(ep)


def main():
    feats, rings = load()
    conflicts = pick_conflicts(feats)
    allp = np.vstack(rings)
    c, ext = allp.mean(0), np.ptp(allp, 0).max()
    noisy = [r + rng.normal(0, 0.004 * ext, r.shape) for r in rings]  # layer B's own survey error
    for r in noisy:
        r[-1] = r[0]  # keep rings closed
    a = np.radians(4.0)
    rot = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
    shift = np.array([0.05, -0.035]) * ext  # about 6% of the extent
    moved = [(r - c) @ rot + c + shift for r in noisy]

    sa, sb = layer(rings, HALF), layer(rings, N_POINTS - HALF)
    pa, parcel_a, ea = place(rings, sa)
    pb_off, parcel_b, eb = place(moved, sb)
    # interior points of B follow the same rigid transform (they were sampled in A's frame)
    pb_off[eb:] = (pb_off[eb:] - c) @ rot + c + shift
    pb_on = place(noisy, sb)[0]  # registered: only the per-vertex residual remains


    n = N_POINTS
    edge = np.r_[np.arange(HALF) < ea, np.arange(n - HALF) < eb]
    parcel = np.r_[parcel_a, parcel_b]
    is_a = np.arange(n) < HALF
    lum = np.where(is_a, np.where(edge, 0.85, 0.14), np.where(edge, 0.45, 0.07))
    lum = lum + rng.uniform(-0.04, 0.04, n)
    flags_a = np.where(is_a, group_flag(1), group_flag(2)).astype(np.uint8)
    hot = edge & np.isin(parcel, list(conflicts))
    flags_b = flags_a.copy()
    flags_b[hot] = ACCENT_SMALL | group_flag(3)

    za, zb = rng.normal(0, 0.004, n), rng.normal(0, 0.004, n)
    pos_a = np.column_stack([np.vstack([pa, pb_off]), np.where(is_a, 0.1, -0.1) + za])
    pos_b = np.column_stack([np.vstack([pa, pb_on]), np.where(is_a, 0.008, -0.008) + zb])
    pos_a[:, 2] *= ext  # z is in map units until fit
    pos_b[:, 2] *= ext
    both = dotsfile.fit(np.vstack([pos_a, pos_b]), 0.72, 0.6)  # one scale for both, so layer A stays put
    dotsfile.write(ROOT / "public/shapes/landsync-a.bin", both[:n], lum, flags_a)
    dotsfile.write(ROOT / "public/shapes/landsync-b.bin", both[n:], lum, flags_b)

    data = {
        "source": "Parcels from LandSync's synthetic Pune Haveli demo dataset (demo-data/synthetic/pune_haveli_demo_parcels.geojson).",
        "placeholder": False,
        "parcels": len(feats),
        "conflicts": N_CONFLICTS,
        "illustrative": "Layer B is a synthetic misregistration of the same demo parcels; the 5 conflicts are illustrative.",
    }
    out = ROOT / "public/data/landsync.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
