"""DOTS v1: the one binary format every dot shape on the site uses.

Layout (little-endian):
  header, 16 bytes
    magic    4 bytes  b"DOTS"
    version  uint16   1
    reserved uint16   0
    count    uint32   number of points (24,000 for every shape on the site)
    scale    float32  positions are int16 / 32767 * scale (1.2)
  body
    positions  int16[count * 3]   x, y, z interleaved
    luminance  uint8[count]       0..255 brightness of each dot
    flags      uint8[count]       bit 0  accent, big dot
                                  bit 1  accent, small dot (beams, paths, highlights)
                                  bit 2  flow: the shader moves this dot along x (Tasklane jobs)
                                  bits 3-7  group id 0..31, per shape (chapter beats light groups)

Coordinates: the shape fits inside x, y in [-1, 1] (height 2 units), z roughly [-0.6, 0.6].
Points are shuffled with a fixed seed, so the first half is a fair 12,000-point subsample for phones.
"""
from __future__ import annotations

import struct
from pathlib import Path

import numpy as np

MAGIC = b"DOTS"
VERSION = 1
SCALE = 1.2
N_POINTS = 24000

ACCENT_BIG = 1
ACCENT_SMALL = 2
FLOW = 4


def group_flag(group: int) -> int:
    if not 0 <= group <= 31:
        raise ValueError("group must be 0..31")
    return group << 3


def fit(pos: np.ndarray, bx: float = 1.0, by: float = 1.0) -> np.ndarray:
    """Centre the shape and scale it uniformly so |x| <= bx and |y| <= by."""
    pos = pos.astype(np.float64).copy()
    lo, hi = pos[:, :2].min(0), pos[:, :2].max(0)
    pos[:, :2] -= (lo + hi) / 2
    k = min(bx / max(np.abs(pos[:, 0]).max(), 1e-9), by / max(np.abs(pos[:, 1]).max(), 1e-9))
    return pos * k


def write(path: str | Path, pos, lum, flags=None, *, seed: int = 7, shuffle: bool = True) -> Path:
    pos = np.asarray(pos, dtype=np.float64)
    lum = np.asarray(lum, dtype=np.float64)
    n = pos.shape[0]
    if pos.shape != (n, 3) or lum.shape != (n,):
        raise ValueError(f"bad shapes: pos {pos.shape}, lum {lum.shape}")
    if n != N_POINTS:
        raise ValueError(f"every shape must have exactly {N_POINTS} points, got {n}")
    flags = np.zeros(n, np.uint8) if flags is None else np.asarray(flags, dtype=np.uint8)
    if np.abs(pos).max() > SCALE:
        raise ValueError(f"positions exceed +/-{SCALE}; call fit() first")
    if shuffle:
        order = np.random.default_rng(seed).permutation(n)
        pos, lum, flags = pos[order], lum[order], flags[order]
    q = np.clip(np.round(pos / SCALE * 32767), -32767, 32767).astype("<i2")
    l8 = np.clip(np.round(np.clip(lum, 0, 1) * 255), 0, 255).astype(np.uint8)
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sHHIf", MAGIC, VERSION, 0, n, SCALE))
        f.write(q.tobytes())
        f.write(l8.tobytes())
        f.write(flags.astype(np.uint8).tobytes())
    return path


def read(path: str | Path):
    b = Path(path).read_bytes()
    magic, version, _, n, scale = struct.unpack("<4sHHIf", b[:16])
    if magic != MAGIC or version != VERSION:
        raise ValueError(f"{path}: not a DOTS v1 file")
    o = 16
    q = np.frombuffer(b, "<i2", n * 3, o).reshape(n, 3); o += n * 6
    lum = np.frombuffer(b, np.uint8, n, o) / 255.0; o += n
    flags = np.frombuffer(b, np.uint8, n, o); o += n
    if o != len(b):
        raise ValueError(f"{path}: {len(b) - o} trailing bytes")
    return q.astype(np.float64) / 32767 * scale, lum, flags


if __name__ == "__main__":
    import sys

    for p in sys.argv[1:]:
        pos, lum, flags = read(p)
        print(
            f"{p}: {len(pos)} points, x [{pos[:,0].min():.2f}, {pos[:,0].max():.2f}], "
            f"y [{pos[:,1].min():.2f}, {pos[:,1].max():.2f}], z [{pos[:,2].min():.2f}, {pos[:,2].max():.2f}], "
            f"accent {int((flags & 3).astype(bool).sum())}, flow {int((flags & 4).astype(bool).sum())}, "
            f"groups {sorted(set((flags >> 3).tolist()))}"
        )
