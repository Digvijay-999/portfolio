"""DocuMind: pages → chunks → answer, a 3-keyframe sequence drawn by script (illustrative, no real document).

All three files share one point order: the 24,000 dots are 48 parts of 500. Part (page p, band b) is the text
and edge of one horizontal band of a page, then one chunk block, then one run of the answer in reading order.
Writes public/shapes/documind-{pages,chunks,answer}.bin and public/data/documind.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent.parent
PAGES, BANDS = 6, 8
PER = dotsfile.N_POINTS // (PAGES * BANDS)  # 500 dots per part
rng = np.random.default_rng(23)


def reading_order(p: np.ndarray) -> np.ndarray:
    """Indices sorting points top row first, left to right (rows ~0.03 apart), so parts pair up spatially."""
    return np.lexsort((p[:, 0], -np.round(p[:, 1] / 0.03)))


def words(m, x0, x1, lo, hi, gap, g):
    """x of m dots spread over words (lengths lo..hi from g, gaps between) filling x0..x1."""
    edges, x = [], x0
    while x < x1 - 0.02:
        ln = min(g.uniform(lo, hi), x1 - x)
        edges.append((x, ln))
        x += ln + gap
    a, ln = np.array(edges).T
    wi = rng.choice(len(a), m, p=ln / ln.sum())
    return a[wi] + rng.uniform(0, 1, m) * ln[wi]


def rect_outline(m, w, h):
    t = rng.uniform(0, 2 * (w + h), m)
    x = np.where(t < w, t, np.where(t < w + h, w, np.where(t < 2 * w + h, 2 * w + h - t, 0)))
    y = np.where(t < w, 0, np.where(t < w + h, t - w, np.where(t < 2 * w + h, h, 2 * (w + h) - t)))
    return np.c_[x - w / 2, y - h / 2]


# ---------- keyframe 1: six fanned pages ----------
def fan(x, y, depth, H):
    """Sheet `depth` (0 = front) turns 4 degrees per step about its bottom centre and slides left."""
    a = np.radians(depth * 4.0)
    y0 = y + H / 2
    return x * np.cos(a) - y0 * np.sin(a) - depth * 0.03, x * np.sin(a) + y0 * np.cos(a) - H / 2 + depth * 0.012


def unfan(x, y, depth, H):
    a = np.radians(depth * 4.0)
    x, y0 = x + depth * 0.03, y + H / 2 - depth * 0.012
    return x * np.cos(a) + y0 * np.sin(a), -x * np.sin(a) + y0 * np.cos(a) - H / 2



def pages():
    W, H = 0.85, 1.1
    pos, lum = np.zeros((dotsfile.N_POINTS, 3)), np.zeros(dotsfile.N_POINTS)
    band_h = H / BANDS
    for p in range(PAGES):
        front = p == PAGES - 1
        depth = PAGES - 1 - p  # 0 = front
        n_edge = 170 if front else 150  # back sheets are mostly edge so they don't wash out the front one
        for b in range(BANDS):
            i0 = (p * BANDS + b) * PER
            y_top = H / 2 - b * band_h
            # edge: both sides of the band, plus the top / bottom edge on the first / last band
            m_side = n_edge if 0 < b < BANDS - 1 else n_edge // 2
            side = rng.choice([-1, 1], m_side)
            e = np.c_[side * W / 2, y_top - rng.uniform(0, band_h, m_side)]
            if b in (0, BANDS - 1):
                m_tb = n_edge - m_side
                e = np.vstack([e, np.c_[rng.uniform(-W / 2, W / 2, m_tb), np.full(m_tb, H / 2 if b == 0 else -H / 2)]])
            # text: two lines per band, ragged right, words with gaps
            m_txt = PER - len(e)
            line = rng.integers(0, 2, m_txt)
            ly = y_top - band_h * (0.3 + 0.42 * line)
            seed_len = np.random.default_rng(p * 100 + b)
            right = -W / 2 + 0.08 + (W - 0.16) * np.where(seed_len.random(2) < 0.25, seed_len.uniform(0.4, 0.7, 2), seed_len.uniform(0.85, 1.0, 2))
            x = np.zeros(m_txt)
            for L in (0, 1):
                x[line == L] = words(int((line == L).sum()), -W / 2 + 0.08, right[L], 0.05, 0.16, 0.025, seed_len)
            t = np.c_[x, ly + rng.normal(0, 0.006, m_txt)]
            local = np.vstack([e, t])
            # fan: rotate around the bottom centre, spread sideways, step back in z
            xr, yr = fan(local[:, 0], local[:, 1], depth, H)
            bright = 1.0 if front else 0.6 - depth * 0.06
            l = np.r_[rng.uniform(0.75, 1.0, len(e)), rng.uniform(0.4, 0.6, m_txt)] * bright
            # additive dots have no occlusion: dots of a sheet covered by a nearer sheet move onto its visible strip
            hidden = np.zeros(PER, bool)
            for d in range(depth):
                lx, ly = unfan(xr, yr, d, H)
                hidden |= (np.abs(lx) < W / 2 - 0.01) & (np.abs(ly) < H / 2 - 0.01)
            if hidden.any() and not hidden.all():
                src = rng.choice(np.flatnonzero(~hidden), hidden.sum())
                xr[hidden], yr[hidden] = xr[src] + rng.normal(0, 0.004, len(src)), yr[src] + rng.normal(0, 0.004, len(src))
                l[hidden] = l[src] * 0.35
            pos[i0:i0 + PER] = np.c_[xr, yr, -depth * 0.08 + rng.normal(0, 0.004, PER)]
            lum[i0:i0 + PER] = l
    return pos, lum, np.zeros(dotsfile.N_POINTS, np.uint8)


# ---------- keyframe 2: 48 chunk blocks scattered in depth ----------
def chunks():
    pos, lum = np.zeros((dotsfile.N_POINTS, 3)), np.zeros(dotsfile.N_POINTS)
    cols, rows = 8, 6
    for c in range(PAGES * BANDS):
        i0 = c * PER
        gx, gy = c % cols, c // cols
        cx = -1.05 + gx * 0.3 + rng.normal(0, 0.05)
        cy = 0.62 - gy * 0.25 + rng.normal(0, 0.04)
        cz = rng.uniform(-0.45, 0.45)
        w, h = rng.uniform(0.17, 0.22), rng.uniform(0.1, 0.13)
        n_e = 200
        e = rect_outline(n_e, w, h)
        f = np.c_[rng.uniform(-w / 2 + 0.02, w / 2 - 0.02, PER - n_e), rng.uniform(-h / 2 + 0.02, h / 2 - 0.02, PER - n_e)]
        local = np.vstack([e, f])
        pos[i0:i0 + PER] = np.c_[cx + local[:, 0], cy + local[:, 1], cz + rng.normal(0, 0.004, PER)]
        far = 0.75 + 0.25 * (cz + 0.45) / 0.9  # nearer blocks a touch brighter
        lum[i0:i0 + PER] = np.r_[rng.uniform(0.6, 0.9, n_e), rng.uniform(0.15, 0.3, PER - n_e)] * far
    return pos, lum, np.zeros(dotsfile.N_POINTS, np.uint8)


# ---------- keyframe 3: nine lines of answer with citation markers ----------
def marker(n, struck):
    """A '[n]'-like glyph: two brackets, a digit stroke, and for the struck one a line through it."""
    w, h = 0.09, 0.09
    nb = n // 2 - (8 if struck else 4)
    t = rng.uniform(0, 1, nb)
    seg = rng.integers(0, 3, nb)  # bracket: vertical, top tick, bottom tick
    bx = np.where(seg == 0, 0, t * 0.015)
    by = np.where(seg == 0, (t - 0.5) * h, np.where(seg == 1, h / 2, -h / 2))
    left = np.c_[-w / 2 + bx, by]
    right = np.c_[w / 2 - bx, by]
    m_mid = n - 2 * nb
    mid = np.c_[rng.normal(0, 0.003, m_mid), rng.uniform(-h / 2.6, h / 2.6, m_mid)]
    pts = np.vstack([left, right, mid])
    kind = np.r_[np.zeros(2 * nb), np.ones(m_mid)]
    if struck:
        m_s = 2 * (n // 2 - nb)
        pts[2 * nb:2 * nb + m_s] = np.c_[rng.uniform(-w * 0.75, w * 0.75, m_s), rng.normal(0, 0.002, m_s)]
        kind[2 * nb:2 * nb + m_s] = 2
    return pts, kind


def answer():
    widths = [1.0, 0.96, 0.99, 0.9, 0.97, 0.93, 1.0, 0.86, 0.52]
    cites = {1: 1, 4: 2, 6: 3}  # line -> citation number (group)
    struck_line = 3
    full, lh = 1.6, 0.13
    m_marker = 64
    n_text = dotsfile.N_POINTS - m_marker * (len(cites) + 1)
    lens = np.array(widths) * full
    per_line = np.round(n_text * lens / lens.sum()).astype(int)
    per_line[0] += n_text - per_line.sum()
    pos, lum, flags = [], [], []
    for k, (wl, m) in enumerate(zip(widths, per_line)):
        y = 0.52 - k * lh
        x0 = -full / 2
        xs = words(m, x0, x0 + wl * full, 0.06, 0.2, 0.035, np.random.default_rng(500 + k))
        ys = y + rng.uniform(-0.018, 0.018, m)
        p = np.c_[xs, ys, rng.normal(0, 0.006, m)]
        pos.append(p[np.argsort(p[:, 0])])
        lum.append(rng.uniform(0.2, 0.36, m))
        flags.append(np.zeros(m, np.uint8))
        if k in cites or k == struck_line:
            struck = k == struck_line
            mp, kind = marker(m_marker, struck)
            mx = x0 + wl * full + 0.075
            pos.append(np.c_[mx + mp[:, 0], y + mp[:, 1], rng.normal(0, 0.004, m_marker)])
            lum.append(np.where(kind == 1, 1.0, 0.9))
            if struck:
                fl = np.full(m_marker, dotsfile.ACCENT_SMALL | dotsfile.group_flag(4))
            else:
                fl = np.full(m_marker, dotsfile.ACCENT_SMALL | dotsfile.group_flag(cites[k]))
                big = np.flatnonzero(kind == 1)[:: max(1, (kind == 1).sum() // 4)][:4]  # 4 big dots on the digit
                fl[big] = dotsfile.ACCENT_BIG | dotsfile.group_flag(cites[k])
            flags.append(fl.astype(np.uint8))
    return np.vstack(pos), np.concatenate(lum), np.concatenate(flags)


def main():
    kf = {"pages": pages(), "chunks": chunks(), "answer": answer()}
    # pair the parts: within each part of 500, sort every keyframe's dots in reading order
    perm_parts = np.random.default_rng(5).permutation(PAGES * BANDS)  # which chunk lands on which answer run
    out = {}
    for name, (pos, lum, flags) in kf.items():
        assert len(pos) == dotsfile.N_POINTS, (name, len(pos))
        idx = []
        for part in range(PAGES * BANDS):
            src = perm_parts[part] if name == "answer" else part
            sl = np.arange(src * PER, (src + 1) * PER)
            idx.append(sl[reading_order(pos[sl])])
        idx = np.concatenate(idx)
        out[name] = (pos[idx], lum[idx], flags[idx])
    for name, (pos, lum, flags) in out.items():
        dotsfile.write(ROOT / f"public/shapes/documind-{name}.bin", dotsfile.fit(pos, 0.72, 0.6), lum, flags)
    p = ROOT / "public/data/documind.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps({"source": "Diagram drawn by script", "placeholder": False, "illustrative": True}, indent=2) + "\n", "utf-8")
    print("wrote documind-pages.bin, documind-chunks.bin, documind-answer.bin, documind.json")


if __name__ == "__main__":
    main()
