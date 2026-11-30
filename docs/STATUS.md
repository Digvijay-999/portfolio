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
| cme | Real | flask (commit 49943b5) chunked by CME's own chunker, all-MiniLM-L6-v2, UMAP inside 6 islands by repo area (src/flask, sansio, json, examples, project files, tests); the 8 retrieved chunks are fanned along their island's inner edge so each beam lands on its own point; real top 8 for `questions[0]` of CME's flask eval set. **944 chunks at flask HEAD** vs the README's 941 (flask has moved since); the proof row quotes the README's 941, the shape caption says 944 at that commit |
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

Left out of the site until Dig adds them to docs/FACTS.md (or provides the file):

| What | Where it would go | Notes |
|---|---|---|
| CommercePulse dbt and pytest counts, Phase 6 experiments, dashboard screenshot | Chapter 02 proof row, /work/commercepulse | Left out by request |
| LandSync: which part Dig built | Chapter 05, /work/landsync "What I built" | FACTS names the team, not Dig's part; the case study describes the team's entry and claims no individual work |
| GeoRecon test count | Chapter 04 proof | FACTS says 158 test functions; the README now says "All 151 unit and integration tests should pass". The site shows FACTS (158); please confirm |
| StageSync status | /work/stagesync | The README says the MVP is still in progress (success items unchecked); the case study lists that as a limit. Please confirm |
| Project dates | /work headers | No start/end dates in FACTS or READMEs, so the headers show none |
| About: Dig's own three sentences | components/about/About.tsx (`ABOUT`) | Drafted from FACTS until Dig writes them |
| Resend key for the contact form | `.env.local` / Vercel env: RESEND_API_KEY, CONTACT_TO_EMAIL (optional CONTACT_FROM_EMAIL) | Without them the form is hidden; the email and links still show. Rebuild after setting |
| Resume email | public/resume.pdf | The PDF still shows the old address (digvijay.patil.s.116@kalvium.community); the site now uses dypatil2007@gmail.com. Replace the PDF |
| CME answer text | Chapter 01 beat 4 | No real answer text is recorded, so the beat shows the cited files only (no invented answer) |
| App screenshots (StageSync phone screens, Stucart storefront pages, CME, DocuMind, Tasklane dashboard) | Chapter beats, /work proof | Beats keep their text and drop the media |
| Videos: Tasklane recovery-demo recording | Chapter 03 links, /work/tasklane | Not linked until a URL exists |
| GeoRecon footage / point cloud Dig may publish | Chapter 04, georecon.bin | See "GeoRecon point cloud" above |

## Quality (Phase 7, production build)

- `npm run build`, `npm run lint`, `npm run typecheck` pass. `npm run test:e2e`: 17 tests pass (no console errors,
  every chapter and case study reachable, screenshot suite at 1440x900 and 390x844 in `tests/__screens__/`, axe with
  no serious or critical violations on `/` and `/work/tasklane`, keyboard reach, reduced motion, no-WebGL fallback).
- Lighthouse 13.6, mobile preset, local production server:

  | Page | Performance | LCP | CLS | TBT | Accessibility | Best practices | SEO |
  |---|---|---|---|---|---|---|---|
  | `/` | 79–82 | 0.9 s | 0 | 660–820 ms | 100 | 100 | 100 |
  | `/work/tasklane` | 85 | 0.8 s | 0 | 570 ms | 100 | – | – |

  LCP and CLS meet the targets. Performance is short of 90 because of blocking time when three.js and the dot cloud start
  (the canvas already loads only after the page's load event, when the browser is idle). Lighthouse's 4x CPU throttling and
  its software WebGL in headless Chrome exaggerate this; check on a real phone. Next lever if needed: start the canvas on
  first scroll or pointer movement instead of at idle.

## Case-study claims taken from READMEs (not in FACTS), please check

The MDX was written from FACTS, SPEC and each README. Claims below come from the READMEs only:

- documind.mdx: "17 Jest test suites with 93+ unit and integration tests"; quizzes 1–10 questions; 4,000-character queries.
- georecon.mdx: remeshing "about 5 to 9 minutes … instead of 40+"; Docker memory requirements.
- tasklane.mdx: benchmark on a Windows 11 laptop with two worker processes and the stub summarizer.
- stucart.mdx: stock alerts every 30 seconds; payments on the roadmap.
- stagesync.mdx: Kanishka and Yashraj described as leads (README team table; FACTS says "frontend and UI" and "features and QA").
- landsync.mdx: 24 active and 6 quarantined records.
- codebase-memory-engine.mdx: 800-character chunks, 60 s / 85 s deadlines, other "Engineering highlights" details.
