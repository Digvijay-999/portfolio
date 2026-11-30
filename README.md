# Digvijay Patil: portfolio

One WebGL cloud of 24,000 dots carries the whole site. It assembles into Dig at load, then, as you scroll,
shrinks, morphs into each project's shape, grows and settles beside that project's story. Eight projects,
eight shapes, most built from the project's own data. At the end the dots come back together as Dig.

- `/`: the hero, eight scroll chapters, about, experience, skills, contact and the goodbye footer
- `/work/<slug>`: one case study per project (MDX), with the live shape in the header
- `/colophon`: stack, credits and licences. `/resume.pdf`: the resume

Docs: [docs/SPEC.md](docs/SPEC.md) (the plan), [docs/FACTS.md](docs/FACTS.md) (the only allowed claims),
[docs/STATUS.md](docs/STATUS.md) (what is real, what is placeholder, what is missing),
[docs/DECISIONS.md](docs/DECISIONS.md) (choices made during the build), [docs/PROGRESS.md](docs/PROGRESS.md).

## Run it

Needs Node 24+ and npm. Shapes need [uv](https://docs.astral.sh/uv/) (Python is managed by uv).

```powershell
npm install
npm run dev          # http://localhost:3000
npm run build        # production build
npm start            # serve the build
npm run lint
npm run typecheck
npm run test:e2e     # Playwright: builds, starts on :3200, runs tests/ (first run: npx playwright install chromium)
```

`npm run test:e2e` writes the screenshot suite (every chapter at 0/50/100%, 1440x900 and 390x844, plus every
case study) to `tests/__screens__/` (gitignored).

## How it works

- `app/layout.tsx` mounts one fixed R3F canvas (`components/dots/DotCanvas.tsx`) that never remounts.
- `components/Chapter.tsx` owns two ScrollTriggers per chapter: the entry transition (shrink, morph, grow,
  settle) and the beats timeline (HTML beats, focus groups, in-place keyframes). Both write a plain store
  (`lib/dots/store.ts`); `DotCloud` reads it every frame. No React render happens per frame.
- Lenis runs on GSAP's ticker (`components/SmoothScroll.tsx`).
- Every shape is a DOTS v1 file in `public/shapes/` with exactly 24,000 points (format in `scripts/dotsfile.py`).
  Phones draw the first 12,000.
- Content: `content/projects.ts` and `content/site.ts` (structured facts), `components/chapters/stories.tsx`
  (chapter beats), `content/work/*.mdx` (case-study prose).
- Reduced motion: no assembly or drift; chapter changes become short fades. No WebGL2: static PNGs of each shape.

## Shapes

Each shape is made offline by `scripts/shapes/<id>.py`, validated with `scripts/dotsfile.py`, and rendered to a
PNG fallback by `scripts/render_previews.py`.

```powershell
npm run shapes                 # every script, then validate every .bin
npm run previews               # public/shapes/png/*.png (no-WebGL fallbacks and share images)

# one script at a time
uv run --with-requirements scripts/requirements.txt python scripts/shapes/cme.py
uv run --with-requirements scripts/requirements.txt python scripts/build_shapes.py cme tasklane
uv run --with-requirements scripts/requirements.txt python scripts/dotsfile.py public/shapes/cme.bin
```

Clones and models are cached in `scripts/.cache/` (gitignored). `cme.py` downloads all-MiniLM-L6-v2 and
installs PyTorch on its first run.

**CommercePulse** stays a placeholder until real numbers are given explicitly:

```powershell
uv run --with-requirements scripts/requirements.txt python scripts/shapes/commercepulse.py --json path\to\funnel.json
uv run --with-requirements scripts/requirements.txt python scripts/shapes/commercepulse.py --api http://127.0.0.1:8000
npm run previews
```

### Regenerating the hero

`public/shapes/hero.bin` is already built from Dig's photo. To rebuild it from a new photo (the original stays in
`assets/source/`, never committed), download Depth Anything V2 **Small** as ONNX (Apache-2.0, from
fabio-sim/Depth-Anything-ONNX) and run:

```powershell
uv run --with-requirements scripts/requirements.txt python scripts/make_hero.py assets\source\dig-photo.jpg scripts\.cache\depth_anything_v2_vits.onnx public\shapes\hero.bin 24000
npm run previews
```

## Contact form

Off unless both variables are set (see `.env.example`). Without them the page shows the email and links only.

```
RESEND_API_KEY=...
CONTACT_TO_EMAIL=...
CONTACT_FROM_EMAIL=...   # optional; a sender on a domain verified in Resend
```

The home page is static, so rebuild after changing them.

## Deploy

Push the repo to GitHub, then in the Vercel dashboard choose **Add New → Project**, import the repo and keep the
detected Next.js settings. It deploys to a free `*.vercel.app` address. Add the contact variables under
**Settings → Environment Variables** if you want the form, then redeploy.
