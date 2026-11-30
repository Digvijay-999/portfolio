# Build brief: Digvijay Patil's portfolio, in one run

You are building the whole portfolio site in this folder, end to end, in one autonomous run.
Read CLAUDE.md, docs/SPEC.md, docs/FACTS.md and docs/prototype/index.html first. SPEC is the design;
FACTS is the only source of claims; the prototype is the working reference for the shader and the timing.

What is already here:

| Path | What it is |
|---|---|
| CLAUDE.md | Standing rules for every session |
| docs/SPEC.md | The full plan (hero, morph, eight chapters, pages, stack, components) |
| docs/FACTS.md | Every allowed fact, number and link |
| docs/prototype/index.html | Raw WebGL2 prototype: hero assembly, cursor, shrink → morph → grow → settle |
| public/shapes/hero.bin | The hero: Dig's photo as 24,000 dots, DOTS v1 format |
| public/resume.pdf | Dig's resume |
| scripts/dotsfile.py | DOTS v1 writer, reader and validator (the format spec is in its docstring) |
| scripts/make_hero.py | Regenerates hero.bin from a photo (only if asked) |
| scripts/requirements.txt | Python deps for the shape scripts |
| assets/source/dig-photo.jpg | The original photo. Never commit it, never ship it |

---

## 0. How to work

- **Work through every phase below without stopping for approval or questions.** Where something is
  undecided, use the default in SPEC's "Open decisions" and log the assumption in docs/DECISIONS.md.
- **Stop only for what you cannot do alone:** secrets (Resend key), interactive logins (Vercel, GitHub),
  or files only Dig has (GeoRecon point cloud, app screenshots, videos). Never block on them: build the
  feature so it works without them, and list what is missing in docs/STATUS.md.
- **Track progress.** Create a task list for the phases. Keep docs/PROGRESS.md current (tick items as they
  finish). Commit at the end of every phase: `git commit -m "phase N: <what>"`. Never push, never add a remote.
- **If the session is compacted or restarted,** re-read CLAUDE.md and docs/PROGRESS.md and continue from the
  first unticked item.
- **Skills.** Look at the skills you have before starting. If a frontend or design skill is available
  (for example one named frontend-design), load it before Phase 4 and follow it for layout, type and motion.
  If a skill for testing web apps with Playwright is available, use it in Phase 7. Use a code-review skill or
  /code-review at the end of Phases 2, 4 and 7 if available. Only use skills that are actually listed.
- **Subagents.** Use them for independent work that doesn't touch the same files: checking component
  registries and install names, writing separate shape scripts in parallel, and a fresh-eyes review of a
  finished phase. Never let two agents edit the same file.
- **Verify by looking.** After every UI phase: build, run the screenshot suite, open the PNGs and look at them.
  Fix overlaps, cut-off text, empty gaps and anything that looks broken. If Claude in Chrome is connected,
  also scroll the running site in it.
- **Windows.** Dig's machine is Windows. Use PowerShell-safe commands and cross-platform npm scripts.
  Run Python through uv: `uv run --with-requirements scripts/requirements.txt python <script>`.

---

## Phase 1: Scaffold

1. `create-next-app` refuses a non-empty folder, so scaffold into `_scaffold/` (check `npx create-next-app@latest --help`
   for current flags; choose TypeScript, Tailwind, ESLint, App Router, no src dir, alias `@/*`, npm), move its
   files into the root without overwriting anything that exists, then remove `_scaffold/`.
2. `git init` if there is no repo. `.gitignore` must also cover: `assets/source/`, `scripts/.cache/`,
   `scripts/.venv/`, `test-results/`, `playwright-report/`, `tests/__screens__/`, `*.mask.png`, `*.depth.png`, `.env*` (but not `.env.example`).
3. Install: `three @react-three/fiber @react-three/drei gsap @gsap/react lenis motion cmdk resend geist zustand react-github-calendar @next/mdx @mdx-js/loader @mdx-js/react @types/mdx @types/three`
   and dev: `@playwright/test @axe-core/playwright`. Check `npm view @react-three/fiber peerDependencies`;
   if it caps React below the installed version, pin `react` and `react-dom` to the newest version it allows.
4. `npx shadcn@latest init`. Make the Aceternity (`@aceternity`), Magic UI (`@magicui`) and React Bits (`@react-bits`)
   registries installable; if a namespace isn't built in, add it to components.json following that library's docs.
5. Tailwind v4 tokens in `app/globals.css` (`@theme`): the colours and fonts from CLAUDE.md. Geist Sans and Mono via `geist`.
6. package.json scripts: `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test:e2e` (`playwright test`),
   `shapes` (runs every shape script through uv), `previews` (renders shape PNGs).
7. Create docs/PROGRESS.md ticks for this phase, docs/DECISIONS.md, docs/STATUS.md. Commit.

---

## Phase 2: The dots engine (port the prototype, carefully)

This is the heart of the site. Port docs/prototype/index.html's behaviour exactly first, then improve.

**Files**

- `lib/dots/format.ts`: `decodeDots(buf, maxPoints?)` for DOTS v1 (see scripts/dotsfile.py): check magic and
  version, return `positions: Float32Array(n*3)`, `lum: Float32Array(n)`, `flags: Float32Array(n)`. Taking the
  first N points must work (phones).
- `lib/dots/shapes.ts`: shape registry (id → `/shapes/<id>.bin`), `loadShape(id, n)` with a cache and in-flight
  de-duplication, `prefetch(id)`.
- `lib/dots/store.ts`: a plain mutable store, not React state: `fromId, toId, morph, assemble, scale, offset,
  focusMask, focusAmount, mode ('chapter' | 'inplace')`, plus `subscribe` for the few HTML bits that need it.
- `components/dots/DotCanvas.tsx` (client): a fixed, full-screen R3F `<Canvas>` behind the content
  (`pointer-events: none`; read the pointer from window listeners). dpr `[1, 2]`, 1.5 max on phones.
  `gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}`. Camera like the prototype
  (fov 35, shapes at z = -3.2). Stop rendering when the tab is hidden. Mount it in `app/layout.tsx` through a
  client wrapper with `dynamic(() => import(...), { ssr: false })`, so HTML paints first.
- `components/dots/DotCloud.tsx`: `THREE.Points` with attributes `aFrom, aTo, aLumF, aLumT, aFlagF, aFlagT, aRand`
  and a `ShaderMaterial` with `glslVersion: THREE.GLSL3`, ported from the prototype:
  per-dot staggered morph (`smoothstep(r*0.4, r*0.4+0.6, uMorph)`), outward swirl mid-morph (`sin(m*π)*0.22`),
  FLOW dots moving along x and wrapping, idle drift, assembly from a scatter sphere, mouse yaw/pitch, cursor repel
  (radius 0.2, push 0.08), point size from brightness, additive blending, accent colour for accent flags.
  Decode flags in the shader with ints: `int f = int(aFlag + 0.5); bool big = (f & 1) != 0; int group = f >> 3;`.
  Add `uFocusMask` (32-bit mask of groups) and `uFocusAmount`: focused groups brighten and grow, others dim.
  Swap the buffers when the shape pair changes; read the store in `useFrame`. No React re-render per frame.
- `components/SmoothScroll.tsx`: Lenis driven by GSAP's ticker (`lenis/react` with `autoRaf: false`;
  `lenis.on('scroll', ScrollTrigger.update)`; `gsap.ticker.add(t => lenis.raf(t * 1000))`; `gsap.ticker.lagSmoothing(0)`).
- `components/Chapter.tsx`: one chapter = a sticky stage plus beats. It owns two ScrollTriggers:
  1. **Entry transition**, scrubbed from `top - 0.75vh` to `top + 0.55vh` (as the prototype): shrink 0–0.30
     (slide to centre, scale to 0.34), morph 0.30–0.65, grow 0.65–0.88 (to 1.12 × target scale), settle 0.88–1.0
     (glide to the slot, drop to target scale). Copy the prototype's `scrollState()` maths and easing.
  2. **Beats**, scrubbed across the rest of the chapter while the stage is pinned: a GSAP timeline that drives
     the HTML beats, `focusMask`, and in-place keyframe morphs (mode `inplace`: morph without shrink or move).
  Slots, from the prototype's `slotOf()`: desktop x = ±min(halfWidth × 0.45, 1.05), scale 0.86 (hero 0.92);
  narrow screens (aspect < 0.95) x 0, y 0.38, scale 0.62 (hero y 0.47, scale 0.5). Sides alternate as SPEC says.
  Prefetch the next chapter's shapes when the current chapter starts.
- **Hero intro:** when hero.bin is loaded, assemble over about 2.2 s; an HTML counter reads
  "Reconstructing · N points", then "24,000 points, rebuilt from a photo". Name and line revealed with SplitText.
- **Quality tier:** 24,000 points by default; 12,000 when `(pointer: coarse)`, few CPU cores, or a short
  frame-time probe at load shows under ~45 fps (use `geometry.setDrawRange`).
- **Reduced motion:** no assembly, no drift, no swirl; chapter changes become a short fade; beats still
  readable. **No WebGL2:** no canvas; each section shows `/shapes/png/<id>.png` (Phase 3) instead.

**Done when:** the hero assembles, drifts, turns and parts around the cursor; with two temporary shapes
the scroll morph scrubs smoothly both ways; a dev-only render counter proves no per-frame React renders.
Code review, commit.

---

## Phase 3: Shapes from real data

Every script: `scripts/shapes/<id>.py`, imports `scripts/dotsfile.py`, writes exactly 24,000 points with
`dotsfile.fit` then `dotsfile.write` to `public/shapes/<id>.bin`, plus `public/data/<id>.json` for any text the
chapter shows, always with `"source"` and `"placeholder": true|false`. Fixed seeds. Cache clones and models in
`scripts/.cache/`. Group ids (flag bits 3–7) let chapter beats light parts of a shape. Validate everything with
`python scripts/dotsfile.py public/shapes/*.bin`. A placeholder shape must look good too, and the chapter shows a
small "sample data" label when its JSON says `placeholder: true`.

| Shape file(s) | Build it from | Groups and flags |
|---|---|---|
| `hero.bin` | Already done. Don't regenerate. | none |
| `cme.bin` | Clone Codebase-Memory-Engine and pallets/flask. Chunk flask with CME's own code (`backend/services/file_service.scan_repository`, `content_service.read_repository`, `chunk_service.chunk_documents`; add `backend` to `sys.path`, or copy just those functions if imports have side effects). Embed with `all-MiniLM-L6-v2` (sentence-transformers, normalised). UMAP to 3D (`random_state=7`; PCA if UMAP fails). Share 24,000 dots across the chunks as small clusters. Question = `questions[0]` from CME's `docs/eval/flask_questions.json`; top 8 chunks by cosine. Query point from `umap.transform`, 8 beams of 40 dots. JSON: question, chunk count, model, top 8 with rank, file, score, first 6 lines. | top-8 chunks groups 1–8 by rank; query point ACCENT_BIG; beams ACCENT_SMALL group 9 |
| `commercepulse.bin` (+ `commercepulse-cohorts.bin` if data exists) | Order: (1) `GET http://127.0.0.1:8000/api/v1/funnel` if the API is running; (2) clone or pull CommercePulse, `uv sync`, `uv run poe refresh`, then query `data/warehouse/synthetic.duckdb` with the same SQL as `backend/app/routes.py` (`mart_funnel`, all dates); (3) placeholder. Tiers: sessions, view_item, add_to_cart, begin_checkout, purchase. Tier width proportional to its count against sessions (min radius 0.06 so tiny tiers stay visible; note that in the JSON). Cohort grid from the cohorts endpoint or mart if present (read `backend/app/schemas.py`). | tiers groups 1–5; last tier ACCENT_SMALL |
| `tasklane.bin`, `tasklane-timeline.bin` | Stage names from FACTS (5 stages). Lanes: 3 tracks, 5 stage boxes each (outlines), job packets of ~60 dots with FLOW. Timeline keyframe: 2 rows (attempts) × 5 columns (stages): attempt 1 fills stages 1–2, stage 3 breaks off in accent ("Worker lost"); attempt 2 shows stages 1–2 dim (reused) and 3–5 bright (succeeded). | lanes 1–3; the job that gets killed group 10; timeline cells groups 11–20 |
| `georecon.bin` | If `assets/source/georecon.ply` (or `.las`) exists: read it, downsample to 24,000 minus the path, normalise, tilt like the prototype, brightness from colour. Flight path from `assets/source/georecon_path.csv` or a DJI `.SRT` if present. Otherwise the prototype's procedural terrain and path, `placeholder: true`. | path ACCENT_SMALL group 1 |
| `landsync-a.bin`, `landsync-b.bin` | Clone LandSync; read `demo-data/synthetic/pune_haveli_demo_parcels.geojson` (30 parcels). Project lon/lat to local metres, sample dots along every parcel edge plus faint interior dots. Layer A = the parcels. Layer B = the same parcels misregistered (rotate ~4°, shift ~6% of the extent, small per-vertex noise). `a` = misaligned, `b` = aligned with a residual wobble. Mark 5 fixed parcels as conflicts in `b` and say "illustrative" in the JSON. | layer A group 1, layer B group 2, conflicts ACCENT_SMALL group 3 |
| `documind-pages.bin`, `documind-chunks.bin`, `documind-answer.bin` | Pages: 6 slightly fanned sheets with text-line dots. Chunks: about 48 small blocks scattered in depth. Answer: 9 lines of text dots with 3 citation markers and 1 struck-out citation. | citations groups 1–3 ACCENT_BIG; struck-out group 4 |
| `stagesync.bin` | Phone outline (rounded rectangle, notch) holding a 7-day × 6-slot week grid; blocks are dot-filled rectangles. Two overlapping blocks for one actor = the conflict. | blocks group 1; conflict group 2 ACCENT_SMALL |
| `stucart-out.bin`, `stucart.bin` | A shopping bag (trapezoid body, two handles). 6 product clusters: outside and above the bag in `-out`, inside it in the final shape. | products groups 1–6 |
| `about.bin` | A sparse, dim, seeded starfield. | none |

Then `scripts/render_previews.py`: render every .bin to `public/shapes/png/<id>.png` (orthographic, background
#0a0a0b, 1200 × 1200, dots sized by brightness, accent dots in #ff6a3d). These are the no-WebGL fallbacks and the
base of the share images. Add `npm run shapes` and `npm run previews`. Commit.

**CommercePulse note:** Dig is finishing CommercePulse on 30 Nov 2026. Pull the latest. If neither the API nor the
refresh works, ship the placeholder and put the exact re-run command in docs/STATUS.md.

---

## Phase 4: The home page

Load the design skill now if you have one. Build everything SPEC describes for `/`, in this order:
hero → 01 Codebase Memory Engine → 02 CommercePulse → 03 Tasklane → 04 GeoRecon AI → 05 LandSync AI →
06 DocuMind AI → 07 StageSync → 08 Stucart → About, experience, skills → Contact → Goodbye footer.

- **Content lives in data, not JSX:** `content/projects.ts` (typed: slug, number, name, tag, oneLine, role, stack,
  links, metrics with value/label/how/source, beats, shapes, slot, flagship) built only from FACTS.
  `content/site.ts` for name, links, education, experience.
- **Every chapter** follows SPEC's frame: number and tag, name, one line, beats, proof row (Number Ticker with a
  "how measured" line linked to the README), stack chips, buttons (Case study, Live demo or Video, GitHub).
  Flagships about 400vh, others about 280vh. Each chapter's beats are exactly SPEC's "Story" list for that project,
  driven by the Chapter beats timeline (HTML beats, `focusMask`, in-place keyframes). The beats must read in
  reverse when scrolling up.
- **GeoRecon is the sideways chapter:** a pinned horizontal track (drone path, keyframe cards, masks, outputs).
- **Components:** pull from the registries per SPEC's "Components to copy" table (Terminal, Number Ticker,
  Animated Beam, device frames, File Tree, Draggable Card, ScrollStack, Timeline or Tracing Beam, Dock,
  Text Reveal, Scroll Progress, Dotted Map, Card Spotlight, Link Preview, ClickSpark). If a name isn't found,
  check the registry index; if it truly isn't there, build a small version yourself. Restyle everything to the
  site's tokens: no default gradients, no stock purple.
- **Navigation:** a small floating dock (Home, Work, About, Contact, Resume) and a ⌘K / Ctrl+K palette (cmdk)
  listing all eight projects and sections. Thin scroll progress bar.
- **Phones:** shape in the top half, text below; shorter pins (at most ~250vh); no hover-only information.
- **Missing assets** (screenshots, videos): don't render empty frames. Hide that beat's media, keep the beat's
  text, and list the asset in docs/STATUS.md.

Screenshot every chapter at 0, 50 and 100% at 1440 × 900 and 390 × 844, look at them, fix, then review and commit.

---

## Phase 5: Project pages, /work/[slug]

- `content/work/<slug>.mdx` for all eight, written from FACTS and the project README (fetch the README from
  GitHub or the cached clone): the problem, what Dig built (on team projects who did what), the architecture,
  three decisions (choice, alternative, why), proof, limits and next steps. No invented facts.
- Template per SPEC: header with the live dot shape, problem, what I built, an architecture diagram that draws on
  scroll (SVG + GSAP, from the README's own diagram), decisions as cards, proof, limits, next project.
- `generateStaticParams`, per-page metadata, share images with `next/og` using the shape previews.
- Transition: "Open the case study" grows the shape to fill the screen, the page loads under it, the shape settles
  into the header. Back reverses. Direct visits start settled. The canvas never remounts.
- Commit.

---

## Phase 6: About, contact, goodbye and the small pages

- About, experience timeline, skills table (each skill links to its chapter; hover previews that shape), GitHub
  contribution calendar for `Digvijay-999`: all per SPEC and FACTS.
- Contact: email as text with a Copy button, GitHub, LinkedIn, LeetCode, resume. A form (name, email, message,
  hidden honeypot, simple rate limit) through a server action with Resend, enabled only when `RESEND_API_KEY` and
  `CONTACT_TO_EMAIL` are set. Without them the form is not shown. Never fake a "sent" state. Add `.env.example`.
- Goodbye footer: the starfield gathers back into the hero shape, smaller, beside a sign-off; the one tabla and
  basketball line from FACTS; local time in Pune; "Built with Next.js, Three.js and 24,000 dots · colophon";
  footer reveals from under the page; pulling past the end slowly drifts the dots apart.
- `/colophon` (stack, credits and licence of every borrowed component), `not-found` (dots scatter and re-form, one
  link home), `/resume.pdf` already in `public/`.
- Commit.

---

## Phase 7: Quality

- **Playwright tests** in `tests/`: home loads with no console errors; every chapter and every /work page reachable;
  screenshot suite (0/50/100% of each chapter, 1440 × 900 and 390 × 844) into `tests/__screens__/`; axe scan of `/`
  and one /work page with no serious or critical violations; reduced-motion emulation shows all content without
  the assembly; a run with WebGL disabled shows the fallback images.
- **Performance:** production build (`npm run build && npm start`), then Lighthouse on mobile
  (`npx lighthouse http://localhost:3000 --preset=perf` or the form your version supports). Targets: LCP ≤ 2.5 s,
  CLS ≤ 0.1, performance score 90 or close. The canvas and shapes must not block first paint.
- **Accessibility:** keyboard reachable dock, palette, buttons and form; visible focus; the canvas is
  `aria-hidden`; headings in order; colour contrast passes.
- Review the whole diff with fresh eyes (code-review skill, /code-review, or a review subagent). Fix what it finds.
- Commit.

---

## Phase 8: Handover

- `README.md`: what the site is, how to run it, how shapes are made (`npm run shapes`, the uv commands), how to
  regenerate the hero, how to deploy (import the repo in the Vercel dashboard; free vercel.app address).
- `docs/STATUS.md`: what is real and what is placeholder, shape by shape; what Dig must provide (GeoRecon cloud,
  app screenshots, videos, Resend key) and the exact command to run after adding each; the CommercePulse
  re-run command.
- Final commit. Do not deploy, do not push, do not create remotes.

When everything is done, reply with: what was built, what is placeholder, the commands Dig should run next,
and the three things most worth his review.
