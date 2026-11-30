"""Chapter 01 (Codebase Memory Engine): flask's code chunks as a constellation, a question point, 8 beams.

Clones Codebase-Memory-Engine and pallets/flask into scripts/.cache/, chunks flask exactly the way CME does
(its scan/read/chunk functions, copied below), embeds every chunk with all-MiniLM-L6-v2, reduces to 3D with
UMAP (PCA fallback), gives each chunk a small gaussian cluster of dots, then embeds questions[0] of CME's
docs/eval/flask_questions.json and draws beams from the question point to its real top-8 chunks.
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

    p3, qp, reduction = reduce_3d(emb, q)
    # Normalise for display: principal axes (widest spread along x), unit spread per axis, then a soft radial
    # squash so a few far islands don't shrink the rest when fit() scales to the frame.
    mu = p3.mean(0)
    _, _, vt = np.linalg.svd(p3 - mu, full_matrices=False)
    p3, qp = (p3 - mu) @ vt.T, (qp - mu) @ vt.T
    sd = p3.std(0)
    p3, qp = p3 / sd, qp / sd

    def squash(p, r0=2.2):
        r = np.linalg.norm(p, axis=-1, keepdims=True) + 1e-9
        return p * (r0 * np.tanh(r / r0) / r)

    p3, qp = squash(p3) / 2.2, squash(qp) / 2.2
    print("beam lengths:", np.round(np.linalg.norm(p3[top] - qp, axis=1), 3))

    rng = np.random.default_rng(7)
    n = len(chunks)
    n_query, n_beam = 5, 40
    n_cluster = N_POINTS - n_query - 8 * n_beam
    # cluster size scales mildly with chunk length (largest-remainder split of the budget)
    w = np.sqrt([len(c["raw"]) for c in chunks])
    share = w / w.sum() * n_cluster
    counts = np.floor(share).astype(int)
    counts[np.argsort(share - counts)[::-1][: n_cluster - counts.sum()]] += 1

    rank = np.zeros(n, int)
    rank[top] = np.arange(1, 9)
    pos, lum, flags = [], [], []
    for i in range(n):
        k = counts[i]
        sigma = 0.009 * (1 + 0.6 * (counts[i] / counts.mean() - 1))
        pts = p3[i] + rng.normal(0, sigma, (k, 3))
        pos.append(pts)
        if rank[i]:
            lum.append(rng.uniform(0.5, 0.75, k))
            flags.append(np.full(k, group_flag(rank[i])))
        else:
            lum.append(rng.uniform(0.1, 0.26, k))
            flags.append(np.zeros(k))
    # the question: one bright point
    pos.append(qp + rng.normal(0, 0.004, (n_query, 3)))
    lum.append(np.ones(n_query))
    flags.append(np.full(n_query, ACCENT_BIG))
    # 8 beams, query point -> each top chunk centre
    t = (np.arange(n_beam) + 0.5) / n_beam
    for i in top:
        pos.append(qp + t[:, None] * (p3[i] - qp) + rng.normal(0, 0.002, (n_beam, 3)))
        lum.append(np.full(n_beam, 0.9))
        flags.append(np.full(n_beam, ACCENT_SMALL | group_flag(9)))

    pos = dotsfile.fit(np.concatenate(pos), 0.72, 0.6)
    zmax = np.abs(pos[:, 2]).max()
    if zmax > 0.45:
        pos[:, 2] *= 0.45 / zmax
    lum, flags = np.concatenate(lum), np.concatenate(flags).astype(np.uint8)
    assert len(pos) == N_POINTS and (flags & ACCENT_BIG).sum() == n_query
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
        "top": [{"rank": r, "file": chunks[i]["file"], "score": round(float(scores[i]), 3),
                 "lines": code_lines(chunks[i])} for r, i in enumerate(top, 1)],
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {OUT_BIN} and {OUT_JSON} ({reduction})")


if __name__ == "__main__":
    main()
