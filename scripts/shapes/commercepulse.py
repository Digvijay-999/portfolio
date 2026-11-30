"""CommercePulse: a 5-tier funnel (sessions → view_item → add_to_cart → begin_checkout → purchase) as dots.

Default run uses obvious PLACEHOLDER numbers and makes no network calls. Real numbers only when asked:
  --json <file>      a saved GET /api/v1/funnel response
  --api <base_url>   GET <base_url>/api/v1/funnel (timeout 10 s)
Writes public/shapes/commercepulse.bin and public/data/commercepulse.json.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent.parent
STEPS = ["view_item", "add_to_cart", "begin_checkout", "purchase"]
PLACEHOLDER = {"sessions": 1000, "view_item": 640, "add_to_cart": 230, "begin_checkout": 120, "purchase": 70}
MIN_RADIUS = 0.06  # in units of the sessions tier's radius
TILT = 0.34  # sin of the view tilt: discs read as ellipses this flat in front view


def load(args) -> tuple[dict, str, bool]:
    """Return ({name: count}, source sentence, placeholder?)."""
    if args.json:
        data, source = json.loads(Path(args.json).read_text("utf-8")), f"Saved CommercePulse GET /api/v1/funnel response ({Path(args.json).name})."
    elif args.api:
        import requests

        r = requests.get(args.api.rstrip("/") + "/api/v1/funnel", timeout=10)
        r.raise_for_status()
        data, source = r.json(), "CommercePulse GET /api/v1/funnel, fetched by scripts/shapes/commercepulse.py --api."
    else:
        return dict(PLACEHOLDER), "Placeholder sample numbers, not real data: run with --json or --api for the real funnel.", True
    # validate the response: it is outside data
    sessions = data.get("sessions")
    steps = {s.get("step"): s.get("sessions_reached") for s in data.get("steps", [])}
    if not isinstance(sessions, (int, float)) or sessions <= 0:
        raise SystemExit("funnel response: 'sessions' must be a positive number")
    if list(steps) != STEPS:
        raise SystemExit(f"funnel response: steps must be {STEPS}, got {list(steps)}")
    if any(not isinstance(v, (int, float)) or v < 0 for v in steps.values()):
        raise SystemExit("funnel response: every sessions_reached must be a number >= 0")
    return {"sessions": sessions, **steps}, source, False


def build(counts: list[float], rng) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    n = dotsfile.N_POINTS
    radii = np.maximum(MIN_RADIUS, np.array(counts) / counts[0])
    ys = np.linspace(1.0, -1.0, len(counts))
    n_wall, n_spill = 7600, 1800
    n_tier = n - n_wall - n_spill
    n_rim = np.maximum(240, (0.45 * n_tier * radii / radii.sum()).astype(int))
    n_fill = np.maximum(80, (0.55 * n_tier * radii**2 / (radii**2).sum()).astype(int))
    n_fill[0] += n_tier - n_rim.sum() - n_fill.sum()  # exact total
    pos, lum, flags = [], [], []

    def ring(r, y, a, rad_jitter=0.0):
        rr = r * (1 + rad_jitter)
        s = np.sin(a) * rr  # disc tilted toward the viewer
        return np.c_[np.cos(a) * rr, y + s * TILT + rng.normal(0, 0.004, len(a)), s * np.sqrt(1 - TILT**2) * 0.5]

    for k, (r, y) in enumerate(zip(radii, ys)):
        fl = dotsfile.group_flag(k + 1) | (dotsfile.ACCENT_SMALL if k == len(radii) - 1 else 0)
        a = rng.uniform(0, 2 * np.pi, n_rim[k])
        pos.append(ring(r, y, a, rng.normal(0, 0.008, n_rim[k])))
        lum.append(rng.uniform(0.8, 1.0, n_rim[k]))
        a = rng.uniform(0, 2 * np.pi, n_fill[k])
        pos.append(ring(r * np.sqrt(rng.uniform(0, 0.9, n_fill[k])), y, a))
        lum.append(rng.uniform(0.1, 0.22, n_fill[k]))
        flags.append(np.full(n_rim[k] + n_fill[k], fl))
    # faint wall between consecutive tiers, dots per gap ~ mean radius
    gap_w = (radii[:-1] + radii[1:]) / 2
    per_gap = np.round(n_wall * gap_w / gap_w.sum()).astype(int)
    per_gap[0] += n_wall - per_gap.sum()
    for k, m in enumerate(per_gap):
        f = rng.uniform(0, 1, m)
        a = rng.uniform(0, 2 * np.pi, m)
        pos.append(ring(radii[k] + f * (radii[k + 1] - radii[k]), ys[k] + f * (ys[k + 1] - ys[k]), a))
        lum.append(rng.uniform(0.15, 0.32, m))
        flags.append(np.zeros(m, np.uint8))
    # spill: the drop-off between tiers drifts off both sides, more dots where more sessions are lost
    drop = np.maximum(np.array(counts[:-1]) - np.array(counts[1:]), 0)
    per_spill = np.round(n_spill * drop / max(drop.sum(), 1e-9)).astype(int) if drop.sum() else np.full(len(drop), n_spill // len(drop))
    per_spill[np.argmax(per_spill)] += n_spill - per_spill.sum()
    for k, m in enumerate(per_spill):
        f = rng.uniform(0.1, 0.9, m)
        side = rng.choice([-1, 1], m)
        r_wall = radii[k] + f * (radii[k + 1] - radii[k])
        out = np.minimum(rng.exponential(0.07, m), 0.22) + 0.03
        x = side * (r_wall + out)
        y = ys[k] + f * (ys[k + 1] - ys[k]) - out * 0.8  # falls as it drifts away
        pos.append(np.c_[x, y, rng.normal(0, 0.05, m)])
        lum.append(np.clip(0.55 - out * 1.5, 0.15, 0.55) * rng.uniform(0.7, 1, m))
        flags.append(np.zeros(m, np.uint8))
    return np.vstack(pos), np.concatenate(lum), np.concatenate(flags).astype(np.uint8)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    src = ap.add_mutually_exclusive_group()
    src.add_argument("--json", help="saved GET /api/v1/funnel response")
    src.add_argument("--api", help="base URL of a running CommercePulse API")
    args = ap.parse_args()
    c, source, placeholder = load(args)
    names = ["sessions", *STEPS]
    counts = [float(c[k]) for k in names]

    pos, lum, flags = build(counts, np.random.default_rng(11))
    assert len(pos) == dotsfile.N_POINTS, len(pos)
    dotsfile.write(ROOT / "public/shapes/commercepulse.bin", dotsfile.fit(pos, 0.72, 0.6), lum, flags)

    steps, prev = [], counts[0]
    for k in STEPS:
        steps.append({
            "step": k,
            "sessions_reached": c[k],
            "rate_of_sessions": round(c[k] / counts[0], 4),
            "rate_from_previous_step": round(c[k] / prev, 4) if prev else 0.0,
        })
        prev = c[k]
    out = {
        "source": source,
        "placeholder": placeholder,
        "sessions": c["sessions"],
        "steps": steps,
        "min_radius": MIN_RADIUS,
        "note": "Tier radius = count / sessions (sessions tier = 1), never below min_radius so tiny tiers stay visible."
        + (" Numbers are placeholders." if placeholder else ""),
    }
    p = ROOT / "public/data/commercepulse.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", "utf-8")
    print(f"wrote commercepulse.bin and commercepulse.json (placeholder={placeholder})")


if __name__ == "__main__":
    main()
