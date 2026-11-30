# Status

What is real, what is placeholder, and what Dig must provide. Updated as the build goes.

## CommercePulse (left alone by request)

Dig is finishing CommercePulse in another window. The build did not clone, pull, build or run it and did not touch
ports 8000 or 5173. `public/shapes/commercepulse.bin` is a placeholder funnel (`placeholder: true`, the chapter shows
"sample data"). When the API or a saved funnel response is ready, re-run one of:

```powershell
# from a saved GET /api/v1/funnel response
uv run --with-requirements scripts/requirements.txt python scripts/shapes/commercepulse.py --json path\to\funnel.json
# or straight from the running API
uv run --with-requirements scripts/requirements.txt python scripts/shapes/commercepulse.py --api http://127.0.0.1:8000
# then refresh the no-WebGL preview image
npm run previews
```

Left out of the chapter until Dig adds them to docs/FACTS.md: dbt and pytest counts, Phase 6 (A/B experiments),
dashboard screenshot, cohorts keyframe.

## Shapes: real or placeholder

| Shape | Status | Source |
|---|---|---|
| hero | Real | Dig's photo through make_hero.py (not regenerated) |
| cme | Real | flask (commit 49943b5) chunked by CME's own chunker, all-MiniLM-L6-v2, UMAP; real top 8 for `questions[0]` of CME's flask eval set. **944 chunks at flask HEAD** vs the README's 941 (flask has moved since); the proof row quotes the README's 941, the shape caption says 944 at that commit |
| commercepulse | **Placeholder** (sample numbers 1000 → 640 → 230 → 120 → 70) | See the re-run command above |
| tasklane, tasklane-timeline | Real stage names (FACTS), drawn diagram | scripts/shapes/tasklane.py |
| georecon | **Placeholder** procedural terrain and path | Needs a point cloud Dig may publish, see below |
| landsync-a, landsync-b | Real parcels (LandSync's synthetic Pune Haveli demo, 30 parcels); the misregistration and the 5 conflicts are illustrative | scripts/shapes/landsync.py |
| documind-pages/chunks/answer | Drawn diagram (illustrative) | scripts/shapes/documind.py |
| stagesync | Drawn diagram | scripts/shapes/stagesync.py |
| stucart-out, stucart | Drawn diagram | scripts/shapes/stucart.py |
| about | Seeded starfield | scripts/shapes/about.py |

Rebuild everything: `npm run shapes` (runs every script through uv, then validates), then `npm run previews`.

### GeoRecon point cloud

Put a cloud Dig may publish (not NTRO problem data) at `assets/source/georecon.ply` (or `.las`; LAS needs laspy),
and optionally the flight path at `assets/source/georecon_path.csv` or a DJI `.SRT`, then:

```powershell
uv run --with-requirements scripts/requirements.txt python scripts/shapes/georecon.py
# for .las input:
uv run --with-requirements scripts/requirements.txt --with laspy python scripts/shapes/georecon.py
npm run previews
```

## Missing facts and assets
