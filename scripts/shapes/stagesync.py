"""StageSync: a phone outline holding a 7-day x 6-slot week schedule, drawn by script (illustrative).

Booking blocks are dot-filled rectangles (group 1); two overlapping bookings for one actor are the conflict
(group 2, accent). Writes public/shapes/stagesync.bin and public/data/stagesync.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent.parent
rng = np.random.default_rng(31)
PW, PH, PR = 0.8, 1.6, 0.11  # phone width, height, corner radius
GX0, GX1, GY0, GY1 = -0.33, 0.33, -0.66, 0.5  # grid area on the screen
DAYS, SLOTS = 7, 6
CW, CH = (GX1 - GX0) / DAYS, (GY1 - GY0) / SLOTS
# (day, first slot, slots) for the ordinary bookings
BOOKINGS = [(0, 0, 2), (0, 3, 1), (1, 1, 2), (2, 0, 1), (2, 4, 2), (3, 2, 1), (4, 0, 2),
            (1, 4, 1), (5, 1, 1), (5, 4, 1), (6, 2, 2), (6, 5, 1)]
CONFLICT_DAY, CONFLICT_SLOT = 3, 3  # actor booked twice: second block offset by half a slot and part of a column


def rounded_rect(m, w, h, r):
    """m points on a rounded rectangle centred at 0."""
    straight = 2 * (w - 2 * r) + 2 * (h - 2 * r)
    t = rng.uniform(0, straight + 2 * np.pi * r, m)
    pts = np.zeros((m, 2))
    on_arc = t >= straight
    a = (t[on_arc] - straight) / r  # 0..2pi around the four corners
    q = np.minimum((a // (np.pi / 2)).astype(int), 3)
    cx = np.array([1, -1, -1, 1])[q] * (w / 2 - r)
    cy = np.array([1, 1, -1, -1])[q] * (h / 2 - r)
    pts[on_arc] = np.c_[cx + r * np.cos(a), cy + r * np.sin(a)]
    s = t[~on_arc]
    hw, hh = w - 2 * r, h - 2 * r
    x = np.where(s < hw, -hw / 2 + s, np.where(s < hw + hh, w / 2, np.where(s < 2 * hw + hh, hw / 2 - (s - hw - hh), -w / 2)))
    y = np.where(s < hw, h / 2, np.where(s < hw + hh, hh / 2 - (s - hw), np.where(s < 2 * hw + hh, -h / 2, -hh / 2 + (s - 2 * hw - hh))))
    pts[~on_arc] = np.c_[x, y]
    return pts


def block(m, x0, y0, w, h):
    """A booking: bright 30% outline, dim fill."""
    m_e = int(m * 0.3)
    t = rng.uniform(0, 2 * (w + h), m_e)
    ex = np.where(t < w, t, np.where(t < w + h, w, np.where(t < 2 * w + h, 2 * w + h - t, 0)))
    ey = np.where(t < w, 0, np.where(t < w + h, t - w, np.where(t < 2 * w + h, h, 2 * (w + h) - t)))
    f = np.c_[rng.uniform(0, w, m - m_e), rng.uniform(0, h, m - m_e)]
    pts = np.vstack([np.c_[ex, ey], f]) + [x0, y0]
    return pts, np.r_[rng.uniform(0.7, 0.95, m_e), rng.uniform(0.2, 0.35, m - m_e)]


def main():
    pos, lum, flags = [], [], []

    def add(p2, l, f, z=0.0):
        pos.append(np.c_[p2, z + rng.normal(0, 0.004, len(p2))])
        lum.append(l)
        flags.append(np.full(len(p2), f, np.uint8))

    # phone body, screen edge and notch
    m = 3200
    add(rounded_rect(m, PW, PH, PR) + rng.normal(0, 0.003, (m, 2)), rng.uniform(0.75, 1.0, m), 0)
    m = 1300
    add(rounded_rect(m, PW - 0.07, PH - 0.07, PR - 0.03), rng.uniform(0.25, 0.4, m), 0)
    m = 400
    notch = rounded_rect(m, 0.2, 0.045, 0.02) + [0, PH / 2 - 0.07]
    add(notch, rng.uniform(0.7, 0.95, m), 0)
    # day header: a short bar per day above the grid
    m = 700
    d = rng.integers(0, DAYS, m)
    add(np.c_[GX0 + (d + 0.5) * CW + rng.uniform(-0.25, 0.25, m) * CW, GY1 + 0.05 + rng.normal(0, 0.004, m)], rng.uniform(0.45, 0.65, m), 0)
    # faint grid lines
    m = 2600
    vert = rng.random(m) < 0.5
    k = np.where(vert, rng.integers(0, DAYS + 1, m), rng.integers(0, SLOTS + 1, m))
    u = rng.random(m)
    gx = np.where(vert, GX0 + k * CW, GX0 + u * (GX1 - GX0))
    gy = np.where(vert, GY0 + u * (GY1 - GY0), GY0 + k * CH)
    add(np.c_[gx, gy], rng.uniform(0.15, 0.28, m), 0)
    # bookings fill the rest, the conflict pair gets a fixed share
    m_conf = 900
    m_book = dotsfile.N_POINTS - sum(len(p) for p in pos) - 2 * m_conf
    area = np.array([s for _, _, s in BOOKINGS], float)
    per = np.floor(m_book * area / area.sum()).astype(int)
    per[0] += m_book - per.sum()
    inset = 0.012
    for (day, slot, span), m in zip(BOOKINGS, per):
        p, l = block(m, GX0 + day * CW + inset, GY1 - (slot + span) * CH + inset, CW - 2 * inset, span * CH - 2 * inset)
        add(p, l, dotsfile.group_flag(1), 0.02)
    conf = dotsfile.group_flag(2) | dotsfile.ACCENT_SMALL
    x0, y0 = GX0 + CONFLICT_DAY * CW + inset, GY1 - (CONFLICT_SLOT + 2) * CH + inset
    w, h = CW * 1.0 - 2 * inset, 2 * CH - 2 * inset
    p, l = block(m_conf, x0, y0, w, h)
    add(p, l * 0.8, conf, 0.03)
    p, l = block(m_conf, x0 + CW * 0.45, y0 - CH * 0.7, w, h)  # same actor, overlapping time
    add(p, l * 0.8, conf, 0.05)

    pos, lum, flags = np.vstack(pos), np.concatenate(lum), np.concatenate(flags)
    assert len(pos) == dotsfile.N_POINTS, len(pos)
    dotsfile.write(ROOT / "public/shapes/stagesync.bin", dotsfile.fit(pos, 0.4, 0.62), lum, flags)
    p = ROOT / "public/data/stagesync.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps({"source": "Diagram drawn by script", "placeholder": False}, indent=2) + "\n", "utf-8")
    print("wrote stagesync.bin and stagesync.json")


if __name__ == "__main__":
    main()
