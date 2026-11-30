"""Run every shape script in scripts/shapes/, then validate every .bin in public/shapes/.

    uv run --with-requirements scripts/requirements.txt python scripts/build_shapes.py [id ...]

With ids (e.g. `cme tasklane`), only those scripts run. Each script runs in its own process so one
failure doesn't hide the others; the exit code is non-zero if any failed.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHAPES = ROOT / "scripts" / "shapes"


def main() -> int:
    wanted = set(sys.argv[1:])
    scripts = sorted(p for p in SHAPES.glob("*.py") if not p.name.startswith("_"))
    if wanted:
        scripts = [p for p in scripts if p.stem in wanted]
    failed = []
    for script in scripts:
        print(f"== {script.stem}", flush=True)
        if subprocess.run([sys.executable, str(script)], cwd=ROOT).returncode != 0:
            failed.append(script.stem)
    bins = sorted(str(p) for p in (ROOT / "public" / "shapes").glob("*.bin"))
    print("== validate", flush=True)
    if subprocess.run([sys.executable, str(ROOT / "scripts" / "dotsfile.py"), *bins], cwd=ROOT).returncode != 0:
        failed.append("validate")
    if failed:
        print("FAILED: " + ", ".join(failed), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
