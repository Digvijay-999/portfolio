# Portfolio Website Build Plan — Digvijay Patil

Nov 30, 2026 · @diggz

## What changed, and the big idea

**One object runs the whole site.** 24,000 dots assemble into you, standing, in 3D. When you scroll, the cloud shrinks to the centre, morphs into the next project's shape, grows, and settles beside that project's story. Eight projects, eight shapes, each built from that project's own data where it can be. At the very end the dots come back together as you, for the goodbye.

**Try the working prototype:** [Hero and morph prototype](https://claude.ai/artifact/4qu3uw8CLyRs2jvTrwzmtu). The hero there is built from your photo; the four project shapes are placeholders.

| Change | What the plan does now |
| --- | --- |
| Projects | All eight get a full scroll chapter with its own choreography, and each gets its own page at /work/… No project is a card. |
| Order | Codebase Memory Engine, CommercePulse, Tasklane, GeoRecon, LandSync, DocuMind, StageSync, Stucart |
| Flagships | Codebase Memory Engine and Tasklane, with CommercePulse as the third. They get the longest chapters and a "Flagship" tag; every chapter gets the same finish. |
| Hero | You as a 3D dot cloud: the dots assemble at load, drift, turn with the mouse and part around the cursor |
| Thread | One persistent dot cloud carries from section to section and from page to page |
| Removed | Brainstorm (now an unnamed frontend line), the design side, Kulswamini Enterprises, the CRIEYA section, Ask Dig, the tabla section and bols |
| Tabla | One line in the goodbye footer, next to basketball |
| Awards | "SIH internal winner" on GeoRecon |
| Hosting | Vercel Hobby on a free vercel.app address for now |

## The hero: you, rebuilt from dots

### What a visitor sees

1. **0 to 0.4 s.** A dark screen, dots scattered in a wide sphere, drifting.
2. **0.4 to 2.6 s.** The dots fly in and assemble into you, standing with arms crossed. A small counter reads "Reconstructing · 0 → 24,000 points", a nod to GeoRecon.
3. **Idle.** Every dot breathes a little. The figure turns a few degrees with the mouse so the depth shows, and the cursor pushes dots aside before they spring back. On a phone, dragging does the same.
4. **Text.** Your name and one line sit in HTML beside the cloud, revealed word by word with GSAP SplitText. The name is the page's largest paint, so it must never wait for WebGL.
5. **First scroll.** The cloud shrinks to the centre and becomes the Codebase Memory Engine's embedding space.

**More motion, if you want it.** Each of these is a few lines in the same shader:

- **Scan line.** After assembly an accent line sweeps top to bottom once and brightens the dots it passes, like a LiDAR pass.
- **Click to rebuild.** A click scatters the cloud and replays the assembly.
- **Depth swell.** Hovering your name pushes the depth relief from 0.55 to 0.8 and back.
- **Idle turn.** After 6 s with no input, the figure turns slowly 15° each way.

### How the cloud is made (offline, once)

Already run on your photo: crop 628 × 988 px, 24,000 points, 168,000 bytes, on CPU, with no GPU needed.

1. **Cut you out.** rembg with the `u2net_human_seg` model (MIT) gives a person mask. Crop to it with 20 px of padding.
2. **Estimate depth.** Depth Anything V2 **Small** (Apache-2.0), as ONNX from fabio-sim/Depth-Anything-ONNX, on CPU. The Base, Large and Giant checkpoints are CC-BY-NC-4.0, so keep them off a public site. Blur the depth map (sigma 3) so 8-bit steps don't show as layers.
3. **Stipple.** Put dots where the photo is bright or has edges: weight = silhouette × (light + edges), from a CLAHE-equalised grey image and Sobel edges. This is what makes your face read with only 24,000 dots.
4. **Lift to 3D.** x and y come from the pixel, z from depth (relief 0.55 of the height), plus one brightness value per dot.
5. **Pack.** Positions as int16 and brightness as uint8: 7 bytes a dot. Phones load the first 12,000; the sampling is random, so any prefix is a fair subsample.

The script goes in the repo as `scripts/make_hero.py`:

```
python scripts/make_hero.py photo.jpg models/depth_anything_v2_vits.onnx public/shapes/hero.bin 24000
```

### Getting a better result

- The current photo works. A re-shoot helps most with a plain wall behind you, soft light from the front, knees up or full body, the camera at chest height and a high-resolution file.
- Try two or three poses (arms crossed, hands in pockets, a half turn) and keep the one that reads best as dots.

### Upgrades for later

- **Apple SHARP (ml-sharp).** One photo to a 3D Gaussian splat in under a second on a GPU, so the side view holds up when the figure turns further. Check its licence (Apple's research licence) before using the output on a public site.
- **A real scan.** Scaniverse is free and scans on the phone, and it exports PLY. A friend walks around you, and you thin the full 360° cloud to 24,000 points.
- **Stretch, and the best story.** Reconstruct yourself with your own GeoRecon pipeline from a phone video orbit, so the hero can say "this portrait was made by project 04". You need to stand very still in front of a textured background.

**Prior art to study** (ideas, not code to paste): Phantom.land's face particle system, built from a photo and its depth map (about 78,400 particles on a 280 × 280 grid); UntilLabs' photo-to-point-cloud particle field (60,000 particles); Codrops' Interactive Particles with Three.js, which handles the mouse through an off-screen texture; and the open-source Three.js Depth Portrait guide.

**What the prototype proves.** One HTML file of raw WebGL2: your 24,000-point cloud assembles, idles, turns and parts around the cursor, then the scroll drives shrink, morph, grow and settle through four placeholder shapes. It was checked in headless Chrome at 1440 × 900 and 390 × 844 with no console errors. In the real build the same shader moves into React Three Fiber.

## Site map

> Diagram (text form): `/` is one long scroll: Hero (you, in dots) → 01 Codebase Memory Engine (vector space) → 02 CommercePulse (funnel) → 03 Tasklane (job lanes) → 04 GeoRecon AI (drone terrain) → 05 LandSync (parcel map) → 06 DocuMind (pages to answer) → 07 StageSync (phone schedule) → 08 Stucart (shopping bag) → About, experience, skills (starfield) → Contact and goodbye (you, again). Chapters 01–08 each link to /work/<slug>; About links /resume.pdf; the footer links /colophon. Flagships: 01, 02, 03. Root layout holds one persistent canvas so the same 24,000 dots carry across every page.

The home page is one long scroll: the hero, eight project chapters, then about, contact and the goodbye. Each chapter ends with "Open the case study", which leads to that project's own page. The canvas lives in the root layout, so the dots never reload: they carry the current shape into a project page and back out again.

- **/** holds the hero, chapters 01 to 08, about, experience, skills, contact and the goodbye footer.
- **/work/[slug]** holds eight case-study pages, generated statically at build time.
- **/resume.pdf** is your one-page resume.
- **/colophon** lists the stack, the credits and the licence of every borrowed component.
- **404** scatters the dots and slowly re-forms them into you, with one link home.
- **Navigation** is a small floating dock at the bottom (Home, Work, About, Contact, Resume). Work opens an overlay listing all eight projects, and ⌘K opens a command palette (cmdk) that jumps to any of them.

## The morph: one object, many forms

> Diagram (text form): one scroll gesture per project change, about 1.3 screens long, scrubbed: 1 Shrink (0–30%: slides to the centre and shrinks to a third) → 2 Morph (30–65%: each dot flies to its spot in the next shape) → 3 Grow (65–88%: scales up to just past its full size) → 4 Settle (88–100%: glides to its side; chapter text fades in).

**How it works.** Every shape has exactly the same number of dots: 24,000 on desktop, 12,000 on phones. Dot *i* in one shape flies to dot *i* in the next, so a morph is a single number going from 0 to 1 in the vertex shader. Each dot starts a little after the last (a per-dot random delay), and halfway through it swings outward before landing, so the change reads as a swarm rather than a crossfade. The scroll drives it: GSAP ScrollTrigger with `scrub` writes the progress, Lenis smooths the scroll, and the canvas reads the progress every frame without a React re-render.

**The four phases.** These are the prototype's numbers; tune them by feel.

| Phase | Scroll through the chapter | What the dots do |
| --- | --- | --- |
| Shrink | 0–30% | Slide from their side to the centre and scale down to about a third |
| Morph | 30–65% | Fly to the next shape, staggered, swirling out mid-way |
| Grow | 65–88% | Scale up to just past full size |
| Settle | 88–100% | Glide to the new side and drop to full size while the chapter text fades in |

Sides alternate: the hero stands right of your name, chapter 01's shape sits left of its text, chapter 02's on the right, and so on. On phones the shape always sits in the top half with the text below.

**The real data behind each shape.** These replace the prototype's placeholders. Each is made offline by a small script in `scripts/shapes/` and saved as a .bin file, like the hero.

| # | Project | Shape | Where the dots come from |
| --- | --- | --- | --- |
| 0 | Hero | You, standing | Your photo, through make\_hero.py |
| 1 | Codebase Memory Engine | Clusters of code chunks, a question point, beams to the chunks it retrieves | Index flask with CME itself (the repo your hit-rate test uses), reduce the 384-dimension chunk embeddings to 3D with UMAP and give each chunk a small cluster of dots. The highlighted chunks are the real top 8 for one real question. |
| 2 | CommercePulse | A funnel with tiers to scale | Step counts from your API's funnel endpoint; each tier's width is its count against the first step's |
| 3 | Tasklane | Three worker lanes with stage boxes and jobs moving along them | The real stages of the pdf\_ingest workflow; job dots move along the lanes in the shader |
| 4 | GeoRecon | A terrain point cloud with the drone's path above it | A real reconstruction from your pipeline thinned to 24,000 points, plus the flight path from the DJI telemetry |
| 5 | LandSync | Two parcel maps that slide into register | Parcel outlines from your Pune Haveli demo datasets, sampled along their edges |
| 6 | DocuMind | A stack of pages that breaks into chunks, then lines of an answer | A sample PDF's page outlines and its real chunk count |
| 7 | StageSync | A phone outline holding a week's schedule | The app's schedule grid; two overlapping bookings for one actor glow as the conflict |
| 8 | Stucart | A shopping bag with products flying in | An outline traced from the storefront's bag icon |
| 9 | About | A loose starfield behind the text | Seeded random points |
| 10 | Goodbye | You again | hero.bin |

**Cost.** Each shape is 24,000 × 8 bytes (int16 xyz, a uint8 brightness, a uint8 for accent and motion flags), 192 KB before compression. The hero loads with the page; each next shape is fetched when its chapter is one screen away.

**Reduced motion.** With `prefers-reduced-motion` on, there is no assembly and no idle drift, and the morph becomes a short fade between shapes in place.

## Project chapters: all eight, each with its own story

Every chapter uses the same frame, so the site reads as one piece: a sticky stage with the dots on one side and HTML on the other, a pinned scroll that plays the project's own story in four to six beats, a proof row, then "Open the case study". What changes from chapter to chapter is the story the dots tell. Flagship chapters run about 400vh of scroll and the others about 280vh.

The parts every chapter has:

- **Number and tag**, such as "01 · Flagship" or "04 · SIH internal winner".
- **Name and one line** taken from the README, so the site and the repo say the same thing.
- **Beats** that the scroll scrubs through. Scrolling back plays them backwards.
- **Proof row.** Numbers count up (Magic UI Number Ticker), and under each a small line says how it was measured, linked to the README.
- **Stack chips** and **buttons**: Case study, Live demo or Video, GitHub (magnetic buttons).

### 01 · Codebase Memory Engine · Flagship

*Ask questions about any GitHub repository and get answers that cite the actual code.* The repo and live app are named ContextForge.

**Story: ask the codebase.** The dots are flask's 941 indexed chunks as clusters in 3D space.

1. A search bar types one of the ten real flask questions from your eval set (docs/eval/flask\_questions.json).
2. A bright query point appears in the cloud, and eight beams fire to the eight chunks it retrieves. Those clusters turn accent.
3. Beside the cloud, the eight chunks stack up as code cards (file path plus first lines) in rank order.
4. The answer streams in with its cited files as chips. Hovering a chip lights its cluster.
5. **Proof.** Retrieval hit rate on 10 flask questions: top-5 7/10 → 9/10, top-10 8/10 → 10/10. The /explain report went from timing out at 129 s to 10–32 s. Indexing express on a 1 GB VM went from 626 s to 87 s, about 7× faster. 70 backend tests.

**On top:** a terminal-style typed question (Magic UI Terminal or Aceternity Encrypted Text), code cards, Number Ticker. **Links:** live demo on Azure, video walkthrough, GitHub (MIT).

### 02 · CommercePulse · Flagship

*Turns raw e-commerce events into tested, trustworthy business metrics.*

**Story: watch the funnel leak.** The dots are a funnel whose tiers are drawn to scale from your API.

1. A pipeline strip draws left to right and lights each stage as it is reached: synthetic events (NumPy) → Parquet → dbt models and tests on DuckDB → read-only FastAPI → React dashboard.
2. Dots pour into the top of the funnel like sand. At each step some spill out the sides (the drop-off), and the step's conversion rate counts up beside it.
3. The funnel flattens into a cohort grid: each cell is a cluster of dots whose brightness is the retention.
4. A reconciliation table ticks PASS row by row, from your `poe reconcile` task: counts and revenue match at every layer.
5. **Proof.** The generated data's size (by default 20,000 users, 120,000 sessions, 180 days), the dbt test count, the pytest count, and the README's claim that every API number equals independent SQL. Label the data as synthetic and show the seed.

**Fill in tonight:** the funnel step counts, both test counts, a dashboard screenshot, and the A/B experiments view if Phase 6 lands.

### 03 · Tasklane · Flagship

*Durable job orchestration: job state lives in PostgreSQL, so jobs survive crashes, duplicate messages, worker deaths and reconnecting browsers.*

**Story: kill the worker.** The dots are three worker lanes with stage boxes and jobs moving along them.

1. Jobs flow along the lanes and each stage box pulses as a job passes. A small ring around one job shows its 60-second lease, renewed by the heartbeat every 15 s.
2. The kill beat: one lane flashes accent and goes dark, and its job freezes mid-stage. The HTML log reads "Worker lost".
3. The lease ring drains to zero, the recovery loop takes the job back, and it jumps to a healthy lane. The stages it had finished stay lit and are skipped, because their checkpoints are verified by SHA-256.
4. The dots regroup into your dashboard's job timeline, one row per attempt and one column per stage: attempt 1 ends in "Worker lost" and attempt 2 reuses the finished stages and succeeds. It is the same picture as the README's screenshot.
5. An event log beside it replays from the start, then goes live (SSE with Last-Event-ID).
6. **Proof.** Worker time per pdf\_ingest job: median 1.33 s. 40 jobs submitted at once: queue wait p95 21.8 s. Up to 3 attempts with exponential backoff and jitter. Dashboard audited with axe against WCAG 2.2 AA. End-to-end tests that kill real worker processes.

**Links:** GitHub and a screen recording of your recovery demo script. There is no live demo because Tasklane runs locally by design; the recording stands in for one.

### 04 · GeoRecon AI · SIH internal winner

*Single-pass drone video in, a georeferenced 3D model and spatial measurements out.*

**Story: fly over it.** This is the one chapter that scrolls sideways, on a pinned horizontal track. The dots are a real point cloud from your pipeline.

1. The drone's path draws across the screen from the DJI telemetry, with a small drone marker on it.
2. Video frames appear along the path as cards. Blurry ones (Laplacian sharpness) fall away, near-duplicates (optical flow) fade, and the chosen keyframes stay.
3. YOLOv8 boxes moving objects in the keyframes and masks them out.
4. The cloud rises out of the frames and turns as you scroll. A RANSAC similarity fit (Umeyama Sim(3)) snaps it onto map coordinates while a map grid fades in underneath.
5. The outputs fan out as chips: point cloud (LAS, PLY), mesh (OBJ, GLB), DSM, orthophoto, and the web viewer with measurement tools.
6. **Proof.** Two engines (OpenDroneMap 3.6.2 and a native COLMAP engine), three presets (fast, balanced, accurate), 158 test functions. Smart India Hackathon 2026, problem PS 26158 (NTRO), team Not So Clueless.

**Check first:** which drone footage and clouds you may publish (see Open decisions).

### 05 · LandSync AI

*AI-powered geospatial data harmonisation for trusted, traceable unified land records.*

**Story: make two maps agree.** The dots are two parcel maps that start out of register.

1. Two parcel layers drift in, in two tones and misaligned: the demo parcels and the municipal survey.
2. Scrolling pulls them into register. Matched parcels lock with a confidence score built from shape overlap (IoU), edge distance (Hausdorff), centroid distance and name similarity (Levenshtein).
3. Conflicts flash accent and drop into a review queue on the side. Nothing contested is resolved silently; a reviewer decision clears one.
4. A provenance trail draws from one final record back to its source datasets, match run and review decision (W3C PROV-O).
5. **Proof.** Pune Haveli demo: 210 feature matches evaluated, the conflicts flagged, and the unified record split into active and quarantined parcels. A 14-stage pipeline on PostGIS, a LangGraph copilot, and 98 backend tests (97 passed, 1 skipped).

### 06 · DocuMind AI

*Upload a PDF, ask questions, and get streamed answers that cite the document, with multi-step agents and live cost tracking.*

**Story: ask a document.** The dots are a stack of pages that breaks into chunks, then into the lines of an answer.

1. A PDF card drops into the scene and the dots form its pages.
2. The pages split into chunks (about 500 tokens with 10% overlap) and scatter into embedding space (2048-dimension Nemotron-3 vectors).
3. A question arrives. An agent step tracker ticks through its steps (capped at 5) while retrieval lights the chunks it uses.
4. The answer streams in with citation markers. A citation that matches no retrieved chunk is struck out: your hallucination filter at work.
5. Cost, token and latency meters tick in real time, as the app's own monitor does.
6. **Proof.** Groq Llama 3.3 70B over SSE, ChromaDB, PostgreSQL, MongoDB and Redis, an evaluation framework and guardrails, JWT with role-based access, and Razorpay in test mode.

### 07 · StageSync · Team project

*Real-time theatre production management: productions, casting, auditions, schedules and venues, with conflict-free coordination.* Your role: backend and Firebase lead in a team of three.

**Story: two rehearsals, one actor.** The dots are a phone holding a week's schedule.

1. Real app screens slide inside a phone frame (Magic UI iPhone or Android) as you scroll.
2. The week fills in, block by block.
3. Two rehearsals booked for the same actor collide. The overlap glows accent and a conflict card appears.
4. A second phone appears; an edit on one shows on the other at once (Firestore real-time listeners).
5. A small rules panel shows who can read and write what, director against cast member.
6. **Proof.** Flutter with Firebase Auth, Cloud Firestore and Firebase Storage. Your part: authentication, the Firestore data model and repositories, storage, real-time sync and security rules. Credit Kanishka (frontend and UI) and Yashraj (features and QA) by name.

### 08 · Stucart · Team project

*A campus marketplace for students.* Your role: the storefront frontend, 11 of its 14 pages in Next.js 16 and TypeScript, plus a 25-component UI library.

**Story: built for campus.** The dots are a shopping bag.

1. Product cards fly into the bag and a cart counter ticks up.
2. The storefront pages you built stack and fan out as you scroll (React Bits ScrollStack).
3. The 25 components pop into a grid, then assemble into one finished page.
4. **Proof.** Next.js 16, React 19, Tailwind v4 and Framer Motion. Say plainly that the marketplace's backend features (accounts and roles, listing verification, live stock alerts, the admin console) were the team's work, and link the team repo.

## Project pages: /work/[slug]

Every project gets its own page, and all eight share one template written in MDX, so you edit words without touching components.

**Getting there.** "Open the case study" grows the chapter's dot shape to fill the screen while the chapter text slides away. The page loads underneath and the shape settles into its header. Back plays it in reverse. A direct visit starts with the shape already in place.

**The page, top to bottom**

1. **Header.** The project's dot shape, live and turning slowly, with the name, one line, tags, your role, the dates and the links (repo, live demo or video).
2. **The problem** in three or four sentences.
3. **What I built.** Your part, stated plainly. On team projects, who did what.
4. **Architecture.** A diagram that draws itself as you scroll (SVG paths drawn with GSAP), redrawn from the README's own diagram.
5. **Three decisions.** One card each: what you chose, the alternative, and why. For example, Tasklane keeps job state in PostgreSQL and uses Redis only as transport.
6. **Proof.** Numbers with how they were measured, test counts, the CI badge, screenshots in a browser or phone frame, and the video.
7. **Limits and next steps,** taken from the README's own limits, such as Tasklane's at-least-once delivery.
8. **Next project.** The next shape previews at the bottom. Scrolling past the end morphs into it and opens that page.

**Content files.** `content/work/<slug>.mdx` with frontmatter for the title, one line, tag, order, shape file, role, stack, links and metrics (each metric with a value, a label, how it was measured and a source link). `generateStaticParams` builds the eight pages, and each gets its own title, description and share image made with `next/og`.

## About, experience, skills, contact and goodbye

After chapter 08 the dots loosen into a quiet starfield behind these sections, so the text leads.

**About.** Three short sentences, brightening word by word as you scroll, then the facts: B.Tech in Computer Science at Kalvium, MIT-ADT University, Pune (2025–2029), CGPA 8.68; AWS Certified Cloud Practitioner; Smart India Hackathon internal winner in 2025 and 2026; member of the AWS Student Builder Group.

**Experience** as a timeline that draws as you scroll (Aceternity Timeline or Tracing Beam):

- Smart India Hackathon internal winner, 2025 and 2026. Built GeoRecon AI's 3D reconstruction pipeline.
- Frontend development work, with no company name, as you asked.
- Team projects: StageSync (backend and Firebase lead) and Stucart (storefront frontend).
- AWS Certified Cloud Practitioner, 2026.

**Skills, proven by projects.** No logo wall. Each skill links to the chapter that proves it, and hovering one shows that chapter's shape in miniature.

| Group | Skills | Proven in |
| --- | --- | --- |
| Backend | FastAPI, Express with TypeScript, Celery, Redis, PostgreSQL, PostGIS | Tasklane, Codebase Memory Engine, LandSync, DocuMind |
| GenAI | RAG, embeddings, ChromaDB, OpenRouter, Groq, agents, evals, LangGraph | Codebase Memory Engine, DocuMind, LandSync |
| Data | dbt, DuckDB, Parquet, NumPy, GeoPandas | CommercePulse, LandSync |
| 3D and geospatial | COLMAP, OpenDroneMap, YOLOv8, point clouds, Three.js | GeoRecon |
| Frontend | React 19, Next.js 16, TypeScript, Tailwind v4, Motion | Stucart, Codebase Memory Engine, DocuMind, Tasklane's dashboard |
| Mobile | Flutter, Firebase | StageSync |
| Cloud and ops | AWS (certified), Azure VM, Docker, CI, OpenTelemetry | Codebase Memory Engine, Tasklane |

Under the table, your GitHub contribution grid (react-github-calendar).

**Contact.** One large line inviting a message, your email as text with a Copy button, then GitHub, LinkedIn and the resume. A short form (name, email, message) sends through Resend from a server action, with a hidden honeypot field and a rate limit. Buttons are magnetic.

**Goodbye footer.** As you reach the bottom, the starfield gathers back into you, smaller, beside a sign-off. Below it, one line off the keyboard: *a diploma in tabla, and basketball at state level.* Then your local time in Pune and "Built with Next.js, Three.js and 24,000 dots · colophon". The footer reveals from under the page, and if the visitor keeps pulling past the end, the dots drift apart slowly. No tabla section, no bols, no sound.

## Stack and the morph engine

**Packages.** Latest versions on npm, checked 30 November 2026.

| Package | Version | Job |
| --- | --- | --- |
| next | 16.4.6 | App Router, static pages, the contact form's server action |
| react | 19.3.1 | UI |
| tailwindcss | 4.3.5 | Styling |
| three | 0.187.0 | WebGL |
| @react-three/fiber | 9.8.2 | React renderer for Three; needs React 19 below 19.4, so pin React |
| @react-three/drei | 10.7.9 | Helpers |
| gsap, @gsap/react | 3.15.1, 2.1.2 | ScrollTrigger and SplitText; every plugin is free, commercial use included |
| lenis | 1.3.29 | Smooth scroll |
| motion | 14.14.0 | Hover, layout and enter or exit motion in the UI |
| cmdk | 1.1.1 | ⌘K palette |
| resend | 6.41.0 | Contact email |
| geist | 1.9.2 | Geist Sans and Mono (OFL) |
| react-github-calendar | 5.0.9 | Contribution grid |
| shadcn (CLI) | 4.23.1 | Pulls Aceternity, Magic UI and React Bits components into your repo |

Dropped since v1: the AI SDK packages (Ask Dig is gone), howler and use-sound (no sound), and Spline (the dots replace it).

**How the engine fits together**

```
app/layout.tsx
  <SmoothScroll>           Lenis, driven by GSAP's ticker
  <DotCanvas />            one fixed, full-screen R3F <Canvas> that never unmounts
  {children}               home chapters, /work/[slug]
lib/dots/store.ts          small store: fromShape, toShape, morph, slot, scale
lib/dots/shapes.ts         fetch and decode .bin files, cache them, prefetch the next
components/dots/DotCloud.tsx   points + shader material; reads the store in useFrame
components/Chapter.tsx     one ScrollTrigger (scrub) per chapter, writing to the store
public/shapes/*.bin        hero, cme, commercepulse, tasklane, … (24,000 points each)
scripts/make_hero.py, scripts/shapes/*.py   offline generators
```

1. **One canvas, never remounted.** DotCanvas lives in the root layout. Next.js layouts keep their state and don't re-render on navigation, so the dots and their GPU buffers survive the move to a /work page.
2. **The scroll writes, the frame reads.** Each chapter's ScrollTrigger writes its progress to the store, and DotCloud reads it inside `useFrame` to set uniforms. No React state changes per frame.
3. **Two buffers, swapped.** The geometry holds `aFrom` and `aTo`. When a chapter becomes current, its two shapes' buffers are bound and the shader mixes them with `uMorph`, exactly as in the prototype.
4. **Lenis and GSAP,** wired as the Lenis README shows:

```
lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add((time) => lenis.raf(time * 1000))
gsap.ticker.lagSmoothing(0)
```

5. **Route changes.** Kill a page's ScrollTriggers when it unmounts and call `ScrollTrigger.refresh()` once the new page has painted. If you turn on Cache Components, Next.js keeps up to three visited routes alive but hidden, so refresh again when one comes back.

**Performance budget**

- Core Web Vitals in the "good" band at the 75th percentile: LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1. Your name, as HTML text, is the LCP element; the canvas fades in after it.
- Pixel ratio capped at 2, and 1.5 on phones. 12,000 points on phones and on slow GPUs, decided by a short frame-time test at load.
- Stop rendering when the tab is hidden, and pause idle drift while the canvas is covered.
- Shapes load as they're needed, one screen ahead.
- No WebGL2: show a still image of the dot portrait and a static SVG for each shape.

## Components to copy

The dots are yours; everything around them can come from these libraries. Install with the shadcn CLI so the code lands in your repo and you can edit it: `npx shadcn@latest add @aceternity/<slug>`, `@magicui/<name>` or `@react-bits/<Name>-TS-TW`.

| Component | Used for | From | Licence |
| --- | --- | --- | --- |
| Lenis | Smooth scroll everywhere | darkroomengineering/lenis | MIT |
| ScrollTrigger, SplitText | Scrubbed chapters, word-by-word reveals | GSAP | Free, commercial use included |
| Dot cloud and morph shader | Hero, every chapter, footer | Your prototype | Yours |
| Terminal | Codebase Memory Engine's typed question | Magic UI | MIT |
| Encrypted Text | Alternative typed question, labels decoding in | Aceternity (free tier) | Check their terms |
| Code Block | Codebase Memory Engine's chunk cards | Aceternity (free tier) | Check their terms |
| Number Ticker | Every proof row | Magic UI | MIT |
| Animated Beam | CommercePulse's pipeline strip, architecture diagrams | Magic UI | MIT |
| Safari, iPhone, Android frames | Screenshots, StageSync's phone | Magic UI | MIT |
| File Tree | Cited files, project page repo maps | Magic UI | MIT |
| Draggable Card | DocuMind's PDF dropping in | Aceternity (free tier) | Check their terms |
| ScrollStack | Stucart's storefront pages | React Bits | MIT + Commons Clause |
| Timeline or Tracing Beam | Experience | Aceternity (free tier) | Check their terms |
| Floating Dock or Dock | Navigation | Aceternity (free tier) or Magic UI | Check terms or MIT |
| cmdk | ⌘K project palette | cmdk | MIT |
| Text Reveal, Text Generate Effect | About text, streamed answers | Magic UI, Aceternity | MIT, check terms |
| Scroll Progress | A thin progress bar at the top | Magic UI | MIT |
| Dotted Map | Pune pin in About, LandSync's location | Magic UI | MIT |
| Card Spotlight | Decision cards on project pages | Aceternity (free tier) | Check their terms |
| Link Preview | Hover previews of repo and demo links | Aceternity (free tier) | Check their terms |
| ClickSpark | Small accent sparks on clicks | React Bits | MIT + Commons Clause |
| Magnetic button, sticky footer reveal | CTAs, the goodbye footer | Olivier Larose's tutorials | No licence stated: rebuild the idea yourself |

## Where to build it: Claude Code

**Use Claude Code**, in the terminal or in its VS Code extension (the same agent), working in a GitHub repo you create. It fits this project for four reasons:

- **It works in your real repo.** It runs `npm run dev`, the Playwright tests, the Python shape scripts and git, and fixes what fails.
- **It can look at its own work.** With the Chrome integration it opens the page and takes screenshots. A scroll animation that compiles can still look wrong, so this matters more here than on most sites.
- **Plan mode** lets you approve each phase's plan before any code changes.
- **A short CLAUDE.md** carries the design and motion rules into every session.

Antigravity, which you've used, can build this too. The workflow below matters more than the tool; just keep to one tool per phase so edits don't collide.

### Setup, once

1. Create the app (`npx create-next-app@latest portfolio`, choosing TypeScript, Tailwind and the App Router), push it to GitHub and import it into Vercel. Every push then gets a preview URL, and main deploys to your free vercel.app address.
2. Export this doc as Markdown into `docs/SPEC.md`, and copy the prototype's HTML into `docs/prototype/index.html` as the reference for the shader and the timings.
3. Run `claude` in the repo, then `/init` to draft CLAUDE.md. Cut it down to the rules that matter:

```
# Portfolio: rules for every session
- Spec: docs/SPEC.md. Shader and timing reference: docs/prototype/index.html
- One persistent R3F canvas in app/layout.tsx. Never mount a second canvas.
- Scroll -> store -> useFrame. No React state updates per frame.
- Every animation respects prefers-reduced-motion.
- Text is HTML, never drawn in WebGL. The name is the LCP element.
- Colours: bg #0a0a0b, ink #ecebe6, accent #ff6a3d. Fonts: Geist Sans, Geist Mono.
- Before saying done: npm run build, npm run test:e2e, screenshots at 1440x900 and 390x844.
```

4. Add Playwright (`npm init playwright@latest`) with one test that scrolls through every chapter and saves screenshots. That is how Claude checks its own work, and how you catch regressions.
5. Connect Chrome so Claude can open the running page.

### The loop, once per phase

1. Start clean with `/clear`, then switch to plan mode (Shift+Tab, or start with `claude --permission-mode plan`). Ask for the phase's plan, edit it with Ctrl+G if needed, and approve it.
2. Let it build. It runs the dev server and takes screenshots when it needs to see the result.
3. Review with `/code-review` and a look at the Vercel preview on your own phone.
4. Commit and push. If a phase goes wrong, `/rewind` (or Esc twice) rolls back to before it.
5. For a measurable finish line, `/goal` keeps it working until a condition holds, for example "all e2e tests pass and mobile Lighthouse performance is at least 90".

### First prompts

- **Phase 0:** "Read docs/SPEC.md and docs/prototype/index.html. Plan Phase 0: Lenis and GSAP wired as in the spec, and a persistent DotCanvas in the root layout that loads public/shapes/hero.bin and renders it with the prototype's shader, assembly and counter. Include a Playwright test that screenshots the hero at 1440×900 and 390×844."
- **A chapter:** "Build chapter 01 from the spec. First write scripts/shapes/cme.py to turn flask's chunk embeddings into public/shapes/cme.bin, then the chapter's beats. Show me screenshots at 0, 25, 50, 75 and 100% of the chapter."
- **Content:** "Interview me about Tasklane until you can write its case study, then write content/work/tasklane.mdx."

## Content checklist

**For each of the eight projects**

- [ ] One line and a three-sentence problem statement
- [ ] Your role; on team projects, who did what
- [ ] Three numbers, each with how it was measured and a link
- [ ] A 60–90 second screen recording, compressed, with a poster frame
- [ ] Three screenshots (desktop, plus phone where it applies)
- [ ] The data for its dot shape (see the morph table)
- [ ] Repo public, README current, licence file present

**Site-wide**

- [ ] Photo: keep the current one or re-shoot (see the hero section)
- [ ] Resume PDF: pick which of your four versions goes on the site
- [ ] Email, GitHub and LinkedIn links
- [ ] Three sentences for About
- [ ] Share image and favicon

**Project-specific**

- [ ] CommercePulse: funnel step counts, dbt and pytest counts and a dashboard screenshot, once you finish tonight
- [ ] GeoRecon: a point cloud and footage you're allowed to publish
- [ ] Tasklane: a recording of the recovery demo
- [ ] StageSync: app screenshots, and your teammates' OK to be named
- [ ] Stucart: the list of the 11 pages you built

## Build roadmap

> Diagram (text form): W1 Setup and hero → W2 Morph engine → W3–4 Flagship chapters → W5–6 Five more chapters → W7 Project pages → W8 About to goodbye → W9 Polish and launch. (In the one-shot build these become phases, not weeks.)

Build the engine before any chapter. Once one shape morphs into another reliably, each new chapter is a shape script plus HTML beats, and the work becomes repetitive in a good way. If time runs short, launch after the five extra chapters with each chapter linking to GitHub, and add the /work pages after launch.

## Copying rules and open decisions

### Copying rules

- **MIT code** (Magic UI, Motion Primitives, Lenis, cmdk, Codrops demos): copy and edit freely, keep the licence notice and list it on /colophon.
- **React Bits** (MIT plus Commons Clause): fine inside your site; you just can't sell the components themselves.
- **Aceternity's free tier:** installs through the shadcn registry. Read their licence page once before launch and note it on /colophon.
- **GSAP:** free, every plugin included, commercial use allowed.
- **Tutorials with no licence** (Olivier Larose) **and sites you admire** (Awwwards, Instagram): take the idea, write your own code, and never copy a whole layout.
- **Models:** Depth Anything V2 Small (Apache-2.0) and rembg (MIT) are fine on a public site. Skip the CC-BY-NC Depth Anything checkpoints, and check ml-sharp's licence before using its output.
- **Teammates' work:** StageSync and Stucart say "team project" and name who did what.

### Open decisions

The default is in brackets; build with it unless you decide otherwise.

1. **CommercePulse data:** the synthetic source or the GA4 sample? [Synthetic, labelled as such, seed shown]
2. **GeoRecon footage:** can data from the NTRO problem statement be public? [Assume not: use footage you shoot or a public drone sample, and say so]
3. **LandSync's tag:** also "SIH internal winner", or "SIH 2026 project"? [SIH 2026 project; your resume line names GeoRecon]
4. **Project name:** "Codebase Memory Engine" on the site with ContextForge as the app's name, or one name everywhere? [Codebase Memory Engine, with ContextForge on the live-demo button]
5. **Location:** Pune, as on your resume, or Nashik? [Pune]
6. **Leadership:** leave CRIEYA out entirely, or one line in Experience? [Out, as you asked]
7. **Domain:** stay on vercel.app, or take a free .me, .dev or .tech from the GitHub Student Developer Pack later? [vercel.app for now]
8. **Photo:** keep the current one or re-shoot? [Keep it while building; re-shoot before launch if you can]
9. **Resume on the site:** which of your four versions? [Backend]
10. **Sound:** none at all? [None]

## Sources

**Your repositories**

- [Codebase-Memory-Engine (ContextForge)](https://github.com/Digvijay-999/Codebase-Memory-Engine)
- [CommercePulse](https://github.com/Digvijay-999/CommercePulse)
- [Tasklane](https://github.com/Digvijay-999/Tasklane)
- [GeoRecon](https://github.com/Digvijay-999/GeoRecon)
- [LandSync](https://github.com/Digvijay-999/LandSync)
- [DocuMind](https://github.com/Digvijay-999/Documind)
- [StageSync (Team Shiny)](https://github.com/kalviumcommunity/S116-0826-Team-Shiny-Flutter-StageSync)
- [Stucart (Team DAO)](https://github.com/kalviumcommunity/Team-DAO)

**The hero**

- [Depth Anything V2](https://github.com/DepthAnything/Depth-Anything-V2) and its [ONNX exports](https://github.com/fabio-sim/Depth-Anything-ONNX)
- [rembg](https://github.com/danielgatis/rembg)
- [Apple ml-sharp](https://github.com/apple/ml-sharp)
- [Scaniverse](https://scaniverse.com)
- [Codrops: the UntilLabs living particle system](https://tympanus.net/codrops/2025/12/10/simulating-life-in-the-browser-creating-a-living-particle-system-for-the-untillabs-website/)
- [Codrops: Phantom.land's 3D face particle system](https://tympanus.net/codrops/2025/06/30/invisible-forces-the-making-of-phantom-lands-interactive-grid-and-3d-face-particle-system/)
- [Codrops: Interactive Particles with Three.js](https://tympanus.net/codrops/2019/01/17/interactive-particles-with-three-js/)
- [Codrops: Relighting Images with Depth Maps and Three.js](https://tympanus.net/codrops/2026/08/19/relighting-images-with-depth-maps-and-three-js/)
- [Three.js Depth Portrait](https://flavioow.github.io/threejs-depth-portrait/)
- [Scroll-driven point cloud morph (CodePen)](https://codepen.io/sohrabzia/pen/bNgpwjN)

**The engine**

- [Lenis](https://github.com/darkroomengineering/lenis)
- [GSAP](https://github.com/greensock/GSAP)
- [Next.js: layouts and pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages)
- [Next.js: preserving UI state](https://nextjs.org/docs/app/guides/preserving-ui-state)
- [React Three Fiber](https://github.com/pmndrs/react-three-fiber)
- [npm registry](https://www.npmjs.com) for every version number

**Components**

- [Aceternity UI](https://ui.aceternity.com)
- [Magic UI](https://magicui.design)
- [React Bits](https://reactbits.dev)
- [Motion Primitives](https://motion-primitives.com)
- [Olivier Larose's tutorials](https://blog.olivierlarose.com)
- [Codrops](https://tympanus.net/codrops/)

**Workflow and hosting**

- [Claude Code best practices](https://code.claude.com/docs/en/best-practices)
- [Vercel pricing](https://vercel.com/pricing)
- [GitHub Student Developer Pack](https://education.github.com/pack)
- [Web Vitals](https://web.dev/articles/vitals)
