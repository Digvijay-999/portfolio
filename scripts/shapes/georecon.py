"""GeoRecon: a terrain point cloud with the drone's flight path above it (georecon.bin).
Uses assets/source/georecon.ply or .las (a real reconstruction) when present, with the path from
assets/source/georecon_path.csv or a DJI .SRT; otherwise a procedural terrain (the prototype's height field
plus a road and a few building blocks), marked placeholder."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402
from dotsfile import ACCENT_SMALL, N_POINTS, group_flag  # noqa: E402

SRC = ROOT / "assets/source"
PATH_N, DRONE_N = 900, 40
GROUND_N = N_POINTS - PATH_N - DRONE_N
TILT = -0.62
rng = np.random.default_rng(4)


def h(x, z):  # the prototype's height field
    return (0.16 * np.sin(x * 2.3 + 0.4) * np.cos(z * 1.7) + 0.09 * np.sin(x * 5.1 + z * 3.7)
            + 0.05 * np.cos(x * 9.3 - z * 7.1) + 0.03 * np.sin(x * 17.0 + z * 13.0))


def road_z(x):
    return -0.05 + 0.28 * np.sin(x * 1.6 + 0.6)


BLOCKS = [  # x, z, half width, half depth, height
    (0.38, 0.18, 0.05, 0.04, 0.09), (0.50, 0.20, 0.035, 0.05, 0.13), (0.45, 0.32, 0.06, 0.035, 0.07),
    (0.30, 0.31, 0.04, 0.04, 0.11), (0.60, 0.33, 0.04, 0.03, 0.06), (0.56, 0.06, 0.05, 0.035, 0.08),
]


def procedural():
    """(x, height, z) ground points and luminance."""
    gx = int(np.sqrt(GROUND_N * 1.9 / 1.5))
    gz = GROUND_N // gx + 1
    X, Z = np.meshgrid(np.linspace(-0.95, 0.95, gx), np.linspace(-0.75, 0.75, gz))
    x = (X.ravel() + rng.uniform(-0.5, 0.5, X.size) * 1.9 / gx)[:GROUND_N]
    z = (Z.ravel() + rng.uniform(-0.5, 0.5, Z.size) * 1.5 / gz)[:GROUND_N]
    y = h(x, z) - 0.1
    lum = 0.12 + 0.48 * np.clip((y + 0.35) / 0.55, 0, 1)
    # the town sits on a levelled patch; the road is cut along a curve
    town = np.exp(-(((x - 0.45) / 0.22) ** 2 + ((z - 0.2) / 0.18) ** 2))
    base = h(0.45, 0.2) - 0.1
    y = y * (1 - town) + base * town
    d = np.abs(z - road_z(x))
    road = np.clip(1.5 - d / 0.025, 0, 1)
    y = y * (1 - 0.6 * road) + (h(x, road_z(x)) * 0.7 - 0.1) * 0.6 * road
    lum = np.maximum(lum * (1 - 0.6 * np.clip(1 - d / 0.07, 0, 1)), 0.8 * (d < 0.014))  # dark verge, bright road line
    # building blocks: points on a footprint go up to the roof; a share of those form the walls
    for bx, bz, hw, hd, bh in BLOCKS:
        hw, hd = hw * 1.3, hd * 1.3
        m = (np.abs(x - bx) < hw) & (np.abs(z - bz) < hd)

        idx = np.flatnonzero(m)
        wall = idx[: len(idx) // 2]
        roof = idx[len(idx) // 2:]
        y[roof] = base + bh
        lum[roof] = 0.8
        # walls: push to the nearest footprint edge, random height
        ex, ez = (x[wall] - bx) / hw, (z[wall] - bz) / hd
        side_x = np.abs(ex) > np.abs(ez)
        x[wall] = np.where(side_x, bx + np.sign(ex) * hw, x[wall])
        z[wall] = np.where(side_x, z[wall], bz + np.sign(ez) * hd)
        y[wall] = base + rng.random(len(wall)) * bh
        lum[wall] = 0.3

    return np.column_stack([x, y, z]), lum


def flight_path():
    u = np.arange(PATH_N) / PATH_N
    x = -0.85 + 1.7 * u
    z = 0.45 * np.sin(u * np.pi * 1.6)
    y = 0.52 + 0.04 * np.sin(u * 9.0)
    return np.column_stack([x + rng.normal(0, 0.004, PATH_N), y, z])


def read_ply(p: Path):
    """Vertices (x, y, z) and optional rgb from an ascii or binary_little_endian PLY."""
    b = p.read_bytes()
    end = b.index(b"end_header") + len(b"end_header")
    end = b.index(b"\n", end) + 1
    head = b[:end].decode("ascii", "replace").splitlines()
    fmt = next(line.split()[1] for line in head if line.startswith("format"))
    props, n, in_vertex = [], 0, False
    for line in head:
        t = line.split()
        if t[:2] == ["element", "vertex"]:
            n, in_vertex = int(t[2]), True
        elif t and t[0] == "element":
            in_vertex = False
        elif in_vertex and t[0] == "property" and t[1] != "list":
            props.append((t[2], t[1]))
    if fmt == "ascii":
        arr = np.loadtxt(b[end:].decode().splitlines()[:n], ndmin=2)
        col = {name: arr[:, i] for i, (name, _) in enumerate(props)}
    elif fmt == "binary_little_endian":
        types = {"float": "<f4", "float32": "<f4", "double": "<f8", "float64": "<f8", "uchar": "u1", "uint8": "u1",
                 "char": "i1", "int8": "i1", "short": "<i2", "int16": "<i2", "ushort": "<u2", "uint16": "<u2",
                 "int": "<i4", "int32": "<i4", "uint": "<u4", "uint32": "<u4"}
        rec = np.frombuffer(b, np.dtype([(nm, types[ty]) for nm, ty in props]), n, end)
        col = {nm: rec[nm].astype(np.float64) for nm, _ in props}
    else:
        raise ValueError(f"{p}: unsupported PLY format {fmt}")
    xyz = np.column_stack([col["x"], col["y"], col["z"]])
    rgb = np.column_stack([col[c] for c in ("red", "green", "blue")]) / 255 if "red" in col else None
    return xyz, rgb


def read_las(p: Path):
    import laspy  # run with `uv run --with laspy ...` when a LAS file is used

    las = laspy.read(p)
    xyz = np.column_stack([las.x, las.y, las.z])
    rgb = np.column_stack([las.red, las.green, las.blue]) / 65535 if "red" in las.point_format.dimension_names else None
    return xyz, rgb


def read_track():
    """(east, north, alt) samples of the flight, or None. CSV: latitude/longitude/altitude columns (or x,y,z)."""
    csv = SRC / "georecon_path.csv"
    if csv.exists():
        lines = csv.read_text(encoding="utf-8").splitlines()
        hdr = [c.strip().lower() for c in lines[0].split(",")]
        rows = np.array([[float(v) for v in ln.split(",")] for ln in lines[1:] if ln.strip()])
        pick = lambda *names: rows[:, next(i for i, c in enumerate(hdr) if c in names)]  # noqa: E731
        try:
            return lonlat(pick("longitude", "lon"), pick("latitude", "lat"), pick("altitude", "alt", "rel_alt"))
        except StopIteration:
            return np.column_stack([pick("x"), pick("y"), pick("z")])
    srt = next(iter(sorted(SRC.glob("*.SRT")) + sorted(SRC.glob("*.srt"))), None)
    if srt:
        t = srt.read_text(encoding="utf-8", errors="replace")
        num = r"(-?\d+\.?\d*)"
        lat = [float(v) for v in re.findall(r"latitude:\s*" + num, t)]
        lon = [float(v) for v in re.findall(r"longitude:\s*" + num, t)]
        alt = [float(v) for v in re.findall(r"rel_alt:\s*" + num, t)] or [0.0] * len(lat)
        if not lat:  # older DJI format: GPS(lon,lat,alt)
            g = re.findall(r"GPS\(\s*" + num + r"\s*,\s*" + num + r"\s*,\s*" + num, t)
            lon, lat, alt = ([float(v[k]) for v in g] for k in range(3))
        if lat:
            return lonlat(np.array(lon), np.array(lat), np.array(alt))
    return None


def lonlat(lon, lat, alt):
    R = 6371000.0
    return np.column_stack([np.radians(lon - lon.mean()) * np.cos(np.radians(lat.mean())) * R,
                            np.radians(lat - lat.mean()) * R, alt])


def real(cloud: Path):
    xyz, rgb = read_ply(cloud) if cloud.suffix == ".ply" else read_las(cloud)
    keep = rng.choice(len(xyz), min(GROUND_N, len(xyz)), replace=False)
    if len(keep) < GROUND_N:
        keep = np.r_[keep, rng.choice(len(xyz), GROUND_N - len(keep))]
    xyz = xyz[keep] - xyz[keep].mean(0)
    rgb = rgb[keep] if rgb is not None else None
    s = 0.95 / np.abs(xyz[:, :2]).max()
    pts = np.column_stack([xyz[:, 0], xyz[:, 2], xyz[:, 1]]) * s  # z-up cloud -> x right, y up, z north
    pts[:, 1] -= np.median(pts[:, 1]) + 0.1
    if rgb is not None:
        lum = 0.25 + 0.75 * (rgb @ [0.299, 0.587, 0.114])
    else:
        lum = 0.3 + 0.7 * np.clip((pts[:, 1] - pts[:, 1].min()) / np.ptp(pts[:, 1]), 0, 1)
    track = read_track()
    if track is None:
        path = flight_path()
    else:
        # shortcut: the track is fitted onto the cloud's footprint, not georeferenced; use the Sim(3) fit when it is exported
        tr = track - track.mean(0)
        tr = tr / np.abs(tr[:, :2]).max() * 0.85
        idx = np.linspace(0, len(tr) - 1, PATH_N)
        tr = np.column_stack([np.interp(idx, np.arange(len(tr)), tr[:, k]) for k in range(3)])
        path = np.column_stack([tr[:, 0], pts[:, 1].max() + 0.15 + 0.1 * tr[:, 2], tr[:, 1]])
    return pts, lum, path


def main():
    cloud = next((p for p in (SRC / "georecon.ply", SRC / "georecon.las") if p.exists()), None)
    if cloud:
        ground, glum, path = real(cloud)
    else:
        (ground, glum), path = procedural(), flight_path()
    # drone marker: a tight cluster at the start of the path
    drone = path[0] + rng.normal(0, 0.012, (DRONE_N, 3)) * (1.6, 0.5, 1.6)
    pos = np.vstack([ground, path, drone])
    lum = np.r_[glum, np.full(PATH_N, 0.9), np.full(DRONE_N, 1.0)]
    flags = np.r_[np.zeros(GROUND_N, np.uint8), np.full(PATH_N + DRONE_N, ACCENT_SMALL | group_flag(1), np.uint8)]
    ct, st = np.cos(TILT), np.sin(TILT)
    x, y, z = pos.T
    pos = np.column_stack([x, y * ct - z * st - 0.05, y * st + z * ct])
    dotsfile.write(ROOT / "public/shapes/georecon.bin", dotsfile.fit(pos, 0.72, 0.6), lum, flags)
    data = {"source": f"Reconstruction from the GeoRecon pipeline ({cloud.name})." if cloud
            else "Procedural height field with a drawn flight path.", "placeholder": cloud is None}
    if cloud is None:
        data["note"] = "Procedural terrain; not from NTRO problem data."
    out = ROOT / "public/data/georecon.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
