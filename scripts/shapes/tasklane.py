"""Tasklane: three worker lanes with the five pdf_ingest stage boxes and job packets moving along them
(tasklane.bin), and the dashboard's job timeline, one row per attempt and one column per stage
(tasklane-timeline.bin). Both are built in the same point order so one morphs in place into the other.
Stage names come from docs/FACTS.md; everything else is a drawn diagram, not data."""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402
from dotsfile import ACCENT_SMALL, FLOW, N_POINTS, group_flag  # noqa: E402

STAGES = ["validate_pdf", "extract_text", "chunk_document", "summarize", "write_artifacts"]
LANE_Y = [0.42, 0.0, -0.42]
STAGE_X = [-0.8, -0.4, 0.0, 0.4, 0.8]
BOX_W, BOX_H = 0.3, 0.2
JOB = 60
JOBS_PER_LANE = 10
DUST = 1440

rng = np.random.default_rng(3)


def rrect_outline(n, cx, cy, w, h, r):
    """n points spread along the perimeter of a rounded rectangle."""
    sx, sy = w - 2 * r, h - 2 * r
    per = 2 * sx + 2 * sy + 2 * np.pi * r
    s = rng.random(n) * per
    out = np.zeros((n, 2))
    segs = [sx, np.pi * r / 2, sy, np.pi * r / 2, sx, np.pi * r / 2, sy, np.pi * r / 2]
    edges = np.cumsum([0] + segs)
    k = np.searchsorted(edges, s, side="right") - 1
    u = s - edges[k]
    corners = [(sx / 2, -sy / 2, -np.pi / 2), (sx / 2, sy / 2, 0), (-sx / 2, sy / 2, np.pi / 2), (-sx / 2, -sy / 2, np.pi)]
    for i in range(n):
        seg = k[i]
        if seg == 0:   # bottom, left to right
            out[i] = (-sx / 2 + u[i], -h / 2)
        elif seg == 2:  # right, upward
            out[i] = (w / 2, -sy / 2 + u[i])
        elif seg == 4:  # top, right to left
            out[i] = (sx / 2 - u[i], h / 2)
        elif seg == 6:  # left, downward
            out[i] = (-w / 2, sy / 2 - u[i])
        else:
            ccx, ccy, a0 = corners[seg // 2]
            a = a0 + u[i] / r
            out[i] = (ccx + r * np.cos(a), ccy + r * np.sin(a))
    return out + (cx, cy)


def rrect_fill(n, cx, cy, w, h, r):
    pts = []
    while sum(len(p) for p in pts) < n:
        p = (rng.random((n, 2)) - 0.5) * (w, h)
        qx, qy = np.maximum(np.abs(p[:, 0]) - (w / 2 - r), 0), np.maximum(np.abs(p[:, 1]) - (h / 2 - r), 0)
        pts.append(p[qx * qx + qy * qy <= r * r])
    return np.concatenate(pts)[:n] + (cx, cy)


def z(n, s=0.012):
    return rng.normal(0, s, (n, 1))


def lanes():
    """Returns (pos, lum, flags) for the lanes picture; part order: killed job, structure, dust."""
    P, L, F = [], [], []

    def add(xy, lum, flag, zs=0.012):
        P.append(np.hstack([xy, z(len(xy), zs)]))
        L.append(np.broadcast_to(lum, len(xy)).astype(float))
        F.append(np.full(len(xy), flag, np.uint8))

    # the job that gets killed: lane 2, frozen inside stage 3's box, not FLOW
    add(rng.normal(0, 0.018, (JOB, 2)) + (STAGE_X[2] + 0.03, LANE_Y[1]), 1.0, group_flag(10), 0.02)
    for li, y in enumerate(LANE_Y):
        g = group_flag(li + 1)
        n = 1600  # track: a faint line across the full lane
        add(np.column_stack([rng.uniform(-1, 1, n), y + rng.normal(0, 0.005, n)]), 0.1 + 0.08 * rng.random(n), g, 0.01)
        for x in STAGE_X:
            add(rrect_outline(480, x, y, BOX_W, BOX_H, 0.035), 0.6 + 0.25 * rng.random(480), g, 0.008)
            add(rrect_fill(560, x, y, BOX_W, BOX_H, 0.035), 0.07 + 0.05 * rng.random(560), g, 0.008)
        # FLOW jobs evenly spread over the lane extent (staggered per lane) so the shader's wrap reads smoothly
        for k in range(JOBS_PER_LANE):
            x0 = -1 + 2 * (k + 0.5 + li / 3 + rng.uniform(-0.15, 0.15)) / JOBS_PER_LANE
            x0 = (x0 + 1) % 2 - 1
            p = rng.normal(0, 0.024, (JOB, 2)) + (x0, y)
            p[:, 0] = np.clip(p[:, 0], -1, 1)
            add(p, 1.0, FLOW, 0.02)
    used = sum(len(p) for p in P)
    n = N_POINTS - DUST - used
    assert n >= 0, n
    if n:  # any leftover goes to faint track
        add(np.column_stack([rng.uniform(-1, 1, n), rng.choice(LANE_Y, n) + rng.normal(0, 0.005, n)]), 0.2, 0)
    add(np.column_stack([rng.uniform(-1.02, 1.02, DUST), rng.uniform(-0.6, 0.6, DUST)]), 0.05 + 0.07 * rng.random(DUST), 0, 0.15)
    return np.concatenate(P), np.concatenate(L), np.concatenate(F)


COL_X = [-0.84, -0.42, 0.0, 0.42, 0.84]
ROW_Y = [0.2, -0.2]
CW, CH, CR = 0.34, 0.27, 0.04


def timeline():
    """Returns (pos, lum, flags); part order: fracture cell (first JOB dots are its core), structure, dust."""
    P, L, F = [], [], []

    def add(xy, lum, flag, zs=0.01):
        P.append(np.hstack([xy, z(len(xy), zs)]))
        L.append(np.broadcast_to(lum, len(xy)).astype(float))
        F.append(np.full(len(xy), flag, np.uint8))

    # attempt 1, stage 3: "Worker lost", the cell breaks into offset shards
    cx, cy = COL_X[2], ROW_Y[0]
    pts = np.vstack([rrect_outline(380, 0, 0, CW, CH, CR), rrect_fill(520, 0, 0, CW, CH, CR)])
    shard = (pts[:, 0] * 1.3 + pts[:, 1] > 0.02).astype(int) + (pts[:, 0] - 0.8 * pts[:, 1] > 0.05)
    offs = np.array([[-0.02, 0.01], [0.035, -0.045], [0.09, -0.11]])
    rot = np.array([0.04, -0.14, -0.34])
    out = np.empty_like(pts)
    for s in range(3):
        m = shard == s
        c, sn = np.cos(rot[s]), np.sin(rot[s])
        out[m] = pts[m] @ np.array([[c, sn], [-sn, c]]) + offs[s]
    loose = rng.random(len(pts)) < 0.16  # a few dots drift off the break
    out[loose] += rng.normal(0, 0.025, (loose.sum(), 2)) + (0.08, -0.07)

    lum = np.where(np.arange(len(pts)) < 380, 0.9, 0.5)
    order = np.argsort(np.where(np.arange(len(pts)) < 380, 1, 0) + rng.random(len(pts)))  # mix so the core is mixed
    add(out[order] + (cx, cy), lum[order], ACCENT_SMALL | group_flag(13), 0.02)

    guides = 2400  # faint column and row guides
    gv = guides // 2
    xs = np.array([-1.05, -0.63, -0.21, 0.21, 0.63, 1.05])
    add(np.column_stack([rng.choice(xs, gv), rng.uniform(-0.4, 0.4, gv)]), 0.1, 0, 0.004)
    gh = guides - gv
    add(np.column_stack([rng.uniform(-1.05, 1.05, gh), rng.choice([0.4, 0.0, -0.4], gh)]), 0.1, 0, 0.004)

    # cells: bright = ran, dim = reused checkpoint, empty = never ran
    kind = {(0, 0): "b", (0, 1): "b", (0, 3): "e", (0, 4): "e", (1, 0): "d", (1, 1): "d", (1, 2): "b", (1, 3): "b", (1, 4): "b"}
    outline = {"b": 500, "d": 400, "e": 300}
    fixed = 900 + guides + sum(outline[k] for k in kind.values()) + DUST
    weight = {"b": 1.0, "d": 0.3, "e": 0.0}

    per = (N_POINTS - fixed) / sum(weight[k] for k in kind.values())
    fills = {k: int(per * w) for k, w in weight.items()}
    spare = N_POINTS - fixed - sum(fills[k] for k in kind.values())
    for (r, c), k in kind.items():
        g = group_flag(11 + r * 5 + c)
        x, y = COL_X[c], ROW_Y[r]
        ol = {"b": 0.9, "d": 0.3, "e": 0.12}[k]
        add(rrect_outline(outline[k], x, y, CW, CH, CR), ol + 0.08 * rng.random(outline[k]), g)
        nf = fills[k] + (spare if (r, c) == (1, 4) else 0)
        if nf:
            add(rrect_fill(nf, x, y, CW, CH, CR), {"b": 0.28, "d": 0.05}[k]
 + 0.05 * rng.random(nf), g)
    add(np.column_stack([rng.uniform(-1.05, 1.05, DUST), rng.uniform(-0.6, 0.6, DUST)]), 0.05 + 0.07 * rng.random(DUST), 0, 0.15)
    return np.concatenate(P), np.concatenate(L), np.concatenate(F)


def main():
    a, b = lanes(), timeline()
    assert len(a[0]) == len(b[0]) == N_POINTS
    # pair dots: killed job -> fracture core, structure by x rank (so dots regroup vertically), dust -> dust
    s, e = JOB, N_POINTS - DUST
    ia = np.r_[np.arange(s), s + np.argsort(a[0][s:e, 0], kind="stable"), np.arange(e, N_POINTS)]
    ib = np.r_[np.arange(s), s + np.argsort(b[0][s:e, 0], kind="stable"), np.arange(e, N_POINTS)]
    a = [v[ia] for v in a]
    b = [v[ib] for v in b]
    dotsfile.write(ROOT / "public/shapes/tasklane.bin", dotsfile.fit(a[0], 0.72, 0.5), a[1], a[2])
    dotsfile.write(ROOT / "public/shapes/tasklane-timeline.bin", dotsfile.fit(b[0], 0.72, 0.6), b[1], b[2])
    data = {
        "source": "Stage names of the pdf_ingest workflow from the Tasklane README; lanes and jobs are a drawn diagram.",
        "placeholder": False,
        "workflow": "pdf_ingest",
        "stages": STAGES,
        "lanes": len(LANE_Y),
    }
    out = ROOT / "public/data/tasklane.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
