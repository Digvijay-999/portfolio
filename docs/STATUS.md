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

## Missing facts and assets

(filled in as the build finds them)
