"""Chapter 01 (Codebase Memory Engine): flask's chunks as islands by repo area, a question star, 8 beams.

Clones Codebase-Memory-Engine and pallets/flask into scripts/.cache/, chunks flask exactly the way CME does
(its scan/read/chunk functions, copied below), embeds every chunk with all-MiniLM-L6-v2, reduces to 3D with
UMAP (PCA fallback), and groups the chunks into islands by repo area (src/flask, sansio, json, examples,
project files, tests) on a ring, keeping each island's own UMAP structure. The question (questions[0] of CME's
docs/eval/flask_questions.json) is a star in the centre with beams to its real top-8 chunks, drawn large in accent;
everything else is dim. Island label positions (shape coordinates) go into the JSON.
Writes public/shapes/cme.bin and public/data/cme.json.
"""
import json
import os
import re
import subprocess
import sys
from bisect import bisect_left
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
CACHE = ROOT / "scripts" / ".cache"
os.environ.setdefault("HF_HOME", str(CACHE / "hf"))
os.environ.setdefault("SENTENCE_TRANSFORMERS_HOME", str(CACHE / "hf"))

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dotsfile  # noqa: E402
from dotsfile import ACCENT_BIG, ACCENT_SMALL, N_POINTS, group_flag  # noqa: E402

CME = CACHE / "Codebase-Memory-Engine"
FLASK = CACHE / "flask"
OUT_BIN = ROOT / "public" / "shapes" / "cme.bin"
OUT_JSON = ROOT / "public" / "data" / "cme.json"


def clone(url, dest):
    if not dest.exists():
        # autocrlf off: CME runs on Linux, CRLF would shift every chunk boundary
        subprocess.run(["git", "-c", "core.autocrlf=false", "clone", "--depth", "1", url, str(dest)], check=True)


# ---- Copied from Codebase-Memory-Engine/backend (importing it needs python-dotenv via config/settings.py).
# Settings defaults from backend/config/settings.py.
MAX_FILE_SIZE_BYTES = 500 * 1024
CHUNK_SIZE = 800
CHUNK_OVERLAP = 100

# backend/services/file_service.py
SUPPORTED_EXTENSIONS = {".py", ".js", ".jsx", ".ts", ".tsx", ".java", ".cpp", ".c", ".cs", ".go", ".rs", ".html",
                        ".css", ".json", ".md", ".sql", ".toml", ".yaml", ".yml", ".txt"}
IGNORED_DIRS = {".git", "node_modules", "__pycache__", "venv", ".venv", "dist", "build", ".next", ".nuxt", ".turbo",
                ".cache", "repos", "chroma_db", "models", ".gemini", ".agents", ".vscode", ".idea",
                ".system_generated", "coverage"}
IGNORED_FILES = {"package-lock.json", "yarn.lock", "pnpm-lock.yaml", "poetry.lock", "Cargo.lock", "composer.lock",
                 "Gemfile.lock"}
IGNORED_SUFFIXES = (".min.js", ".min.css", ".bundle.js", ".map")


def scan_repository(repo_path: str):
    files = []
    if not os.path.exists(repo_path):
        return files
    repo_real = os.path.realpath(repo_path)
    for root, dirs, filenames in os.walk(repo_path):
        dirs[:] = [d for d in dirs if d not in IGNORED_DIRS and not d.startswith(".")]
        for filename in filenames:
            if filename in IGNORED_FILES or filename.startswith("."):
                continue
            if any(filename.endswith(suffix) for suffix in IGNORED_SUFFIXES):
                continue
            if os.path.splitext(filename)[1].lower() in SUPPORTED_EXTENSIONS:
                full_path = os.path.join(root, filename)
                if os.path.islink(full_path) or os.path.commonpath([repo_real, os.path.realpath(full_path)]) != repo_real:
                    continue
                try:
                    file_size = os.path.getsize(full_path)
                    if file_size > MAX_FILE_SIZE_BYTES or file_size == 0:
                        continue
                except OSError:
                    continue
                files.append(os.path.relpath(full_path, repo_path))
    return files


# backend/services/content_service.py
def read_repository(repo_path: str, files: list):
    documents = []
    for file in files:
        full_path = os.path.join(repo_path, file)
        try:
            if os.path.getsize(full_path) > MAX_FILE_SIZE_BYTES:
                continue
            with open(full_path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
            if content.strip():
                documents.append({"file": file.replace("\\", "/"), "content": content})
        except Exception:
            continue
    return documents


# backend/services/chunk_service.py
_DEF = re.compile(r"^[ \t]*(?:export\s+)?(?:async\s+)?(?:def|class|function|func|fn|interface|struct)\s+(\w+)", re.M)


def _header(filename, defs, start, end):
    i = bisect_left(defs, (start,))
    names = ([defs[i - 1][1]] if i else []) + [name for pos, name in defs[i:] if pos < end]
    header = f"# File: {filename}\n"
    if names:
        header += "# Symbols: " + ", ".join(dict.fromkeys(names)) + "\n"
    return header


def chunk_documents(documents, chunk_size=CHUNK_SIZE, overlap=CHUNK_OVERLAP):
    chunks = []
    for document in documents:
        text, filename = document["content"], document["file"]
        if not text or not text.strip():
            continue
        defs = [(m.start(), m.group(1)) for m in _DEF.finditer(text)]
        start, text_length = 0, len(text)
        while start < text_length:
            end = min(start + chunk_size, text_length)
            chunk = text[start:end]
            if chunk.strip():
                # "raw"/"start" are ours (for the JSON's code lines); CME stores file + content only
                chunks.append({"file": filename, "content": _header(filename, defs, start, end) + chunk,
                               "raw": chunk, "start": start, "full": text})
            if end >= text_length:
                break
            start += max(1, chunk_size - overlap)
    return chunks
# ---- end of copied CME code


def code_lines(c, n=6):
    """First n lines of the chunk's own code (no CME header); a leading partial line is dropped."""
    lines = c["raw"].split("\n")
    if c["start"] > 0 and c["full"][c["start"] - 1] != "\n":
        lines = lines[1:]
    while lines and not lines[0].strip():
        lines = lines[1:]
    return [ln.rstrip() for ln in lines[:n]]


# Islands: areas of the repo, in ring order. Label = what the site shows.
AREAS = ["src/flask", "src/flask/sansio", "src/flask/json", "examples", "project files", "tests"]


def AREA_OF(path: str) -> str:
    if path.startswith("src/flask/sansio/"):
        return "src/flask/sansio"
    if path.startswith("src/flask/json/"):
        return "src/flask/json"
    if path.startswith("src/flask/"):
        return "src/flask"
    if path.startswith("tests/"):
        return "tests"
    if path.startswith("examples/"):
        return "examples"
    return "project files"  # pyproject, README, LICENSE, docs/conf.py


def reduce_3d(emb, q):
    try:
        import umap
        model = umap.UMAP(n_components=3, metric="cosine", n_neighbors=15, min_dist=0.25, random_state=7)
        return model.fit_transform(emb), model.transform(q[None])[0], "umap"
    except Exception as e:  # noqa: BLE001
        print(f"UMAP failed ({e!r}); using PCA")
        mu = emb.mean(0)
        _, _, vt = np.linalg.svd(emb - mu, full_matrices=False)
        return (emb - mu) @ vt[:3].T, (q - mu) @ vt[:3].T, "pca"


def main():
    clone("https://github.com/Digvijay-999/Codebase-Memory-Engine", CME)
    clone("https://github.com/pallets/flask", FLASK)
    commit = subprocess.run(["git", "-C", str(FLASK), "rev-parse", "--short", "HEAD"],
                            capture_output=True, text=True, check=True).stdout.strip()

    chunks = chunk_documents(read_repository(str(FLASK), scan_repository(str(FLASK))))
    print(f"flask @ {commit}: {len(chunks)} chunks")
    question = json.loads((CME / "docs" / "eval" / "flask_questions.json").read_text("utf-8"))["questions"][0]["question"]

    from sentence_transformers import SentenceTransformer
    st = SentenceTransformer("all-MiniLM-L6-v2")
    emb = st.encode([c["content"] for c in chunks], batch_size=64, normalize_embeddings=True)
    q = st.encode([question.strip()], normalize_embeddings=True)[0]
    scores = emb @ q
    top = np.argsort(-scores)[:8]
    for r, i in enumerate(top, 1):
        print(f"  {r}. {scores[i]:.3f} {chunks[i]['file']}")

    p3, _, reduction = reduce_3d(emb, q)
    n = len(chunks)
    rank = np.zeros(n, int)
    rank[top] = np.arange(1, 9)
    rng = np.random.default_rng(7)

    # ---- Islands: one per area of the repo, spaced on a ring; UMAP structure kept inside each island.
    area = np.array([AREA_OF(c["file"]) for c in chunks])
    names = [a for a in AREAS if (area == a).any()]
    m = len(names)
    centre_xy, radius, local = {}, {}, np.zeros((n, 3))
    for k, a in enumerate(names):
        idx = np.where(area == a)[0]
        ang = np.pi / 2 - 2 * np.pi * k / m
        centre_xy[a] = np.array([1.05 * np.cos(ang), 0.82 * np.sin(ang)])
        radius[a] = 0.11 + 0.2 * np.sqrt(len(idx) / 336)
        loc = p3[idx] - p3[idx].mean(0)
        if len(idx) > 2:  # this island's own principal axes, so it spreads flat toward the viewer
            _, _, vt = np.linalg.svd(loc, full_matrices=False)
            loc = loc @ vt.T
        r = np.linalg.norm(loc[:, :2], axis=1)
        loc *= radius[a] / max(np.percentile(r, 85), 1e-6)
        loc[:, :2] *= np.minimum(1, (1.15 * radius[a]) / np.maximum(np.linalg.norm(loc[:, :2], axis=1), 1e-9))[:, None]
        loc[:, 2] *= 0.25
        local[idx] = loc
    # The retrieved chunks sit close together in embedding space. Each stays in its own island, but they fan out
    # along the island's inner edge (facing the question) so 8 beams land on 8 distinct points.
    for a in names:
        t_idx = [i for i in top if area[i] == a]
        if not t_idx:
            continue
        inward = np.arctan2(-centre_xy[a][1], -centre_xy[a][0])
        spread = np.linspace(-1, 1, len(t_idx)) * (1.45 if len(t_idx) > 1 else 0)
        for i, sp in zip(t_idx, spread):
            ang = inward + sp
            local[i, :2] = 0.85 * radius[a] * np.array([np.cos(ang), np.sin(ang)])
    centre = np.array([np.r_[centre_xy[a], 0] for a in area])
    p = centre + local

    # ---- Dot budget: the question star, 8 beams, the 8 retrieved chunks (large), everything else (dim).
    n_star, n_halo, n_beam, n_top, n_big = 6, 120, 45, 150, 4
    n_rest = N_POINTS - n_star - n_halo - 8 * n_beam - 8 * (n_top + n_big)
    others = np.where(rank == 0)[0]
    w = np.sqrt([len(chunks[i]["raw"]) for i in others])
    share = w / w.sum() * n_rest
    counts = np.floor(share).astype(int)
    counts[np.argsort(share - counts)[::-1][: n_rest - counts.sum()]] += 1

    pos, lum, flags = [], [], []
    for i, k in zip(others, counts):
        pos.append(p[i] + rng.normal(0, 0.013, (k, 3)))
        lum.append(rng.uniform(0.0, 0.08, k))  # renders at roughly a third of the retrieved chunks' brightness
        flags.append(np.zeros(k))
    for r, i in enumerate(top, 1):
        pos.append(p[i] + rng.normal(0, 0.02, (n_top, 3)))
        lum.append(rng.uniform(0.75, 1.0, n_top))
        flags.append(np.full(n_top, ACCENT_SMALL | group_flag(r)))
        pos.append(p[i] + rng.normal(0, 0.004, (n_big, 3)))
        lum.append(np.ones(n_big))
        flags.append(np.full(n_big, ACCENT_BIG | group_flag(r)))
    # the question: a bright star in the centre
    pos.append(rng.normal(0, 0.004, (n_star, 3)))
    lum.append(np.ones(n_star))
    flags.append(np.full(n_star, ACCENT_BIG))
    pos.append(rng.normal(0, 0.03, (n_halo, 3)) * [1, 1, 0.3])
    lum.append(rng.uniform(0.6, 1.0, n_halo))
    flags.append(np.full(n_halo, ACCENT_SMALL))
    # 8 clean beams from the star to each retrieved chunk
    t = 0.06 + 0.88 * (np.arange(n_beam) + 0.5) / n_beam
    for i in top:
        pos.append(t[:, None] * p[i] + rng.normal(0, 0.0015, (n_beam, 3)))
        lum.append(np.full(n_beam, 0.85))
        flags.append(np.full(n_beam, ACCENT_SMALL | group_flag(9)))

    raw = np.concatenate(pos)
    pos = dotsfile.fit(raw, 0.72, 0.6)
    # Same transform for the label anchors (fit centres x/y on the bounding box, then scales uniformly).
    lo, hi = raw[:, :2].min(0), raw[:, :2].max(0)
    mid = (lo + hi) / 2
    kscale = pos[0, 0] / (raw[0, 0] - mid[0]) if raw[0, 0] != mid[0] else pos[1, 0] / (raw[1, 0] - mid[0])
    zmax = np.abs(pos[:, 2]).max()
    if zmax > 0.45:
        pos[:, 2] *= 0.45 / zmax
    lum, flags = np.concatenate(lum), np.concatenate(flags).astype(np.uint8)
    assert len(pos) == N_POINTS and (flags & ACCENT_BIG).sum() == n_star + 8 * n_big

    islands = []
    for a in names:
        c = centre_xy[a]
        out = c / np.linalg.norm(c)
        anchor = (c + out * (radius[a] + 0.07) - mid) * kscale
        align = "start" if anchor[0] > 0.08 else "end" if anchor[0] < -0.08 else "middle"
        islands.append({"name": a, "chunks": int((area == a).sum()), "x": round(float(anchor[0]), 4),
                        "y": round(float(anchor[1]), 4), "align": align})
    dotsfile.write(OUT_BIN, pos, lum, flags)

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps({
        "source": f"pallets/flask chunked by Codebase Memory Engine's own chunker, embedded with all-MiniLM-L6-v2, "
                  f"reduced to 3D with {reduction.upper()}; top 8 by cosine for the first question of its flask eval set.",
        "placeholder": False,
        "repo": "pallets/flask",
        "commit": commit,
        "question": question,
        "chunk_count": n,
        "model": "all-MiniLM-L6-v2",
        "reduction": reduction,
        "islands": islands,
        "top": [{"rank": r, "file": chunks[i]["file"], "score": round(float(scores[i]), 3),
                 "lines": code_lines(chunks[i])} for r, i in enumerate(top, 1)],
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {OUT_BIN} and {OUT_JSON} ({reduction})")


if __name__ == "__main__":
    main()
