# Digvijay Patil: portfolio site

Read these before any work: docs/SPEC.md (the plan), docs/FACTS.md (the only allowed claims),
docs/PROGRESS.md (where the build stands). docs/BUILD_PROMPT.md is the full build brief.
docs/prototype/index.html is the working reference for the dot shader, the assembly and the morph timing
(it embeds an older headerless hero format; the real files use DOTS v1, see scripts/dotsfile.py).

## Machine
- Windows. Commands must work in PowerShell. Use npm scripts and `uv` for Python, no bash-only syntax in package.json.
- Python scripts run through uv: `uv run --with-requirements scripts/requirements.txt python scripts/...`
- Never commit assets/source/ (the original photo) or scripts/.cache/ (cloned repos, models).

## Architecture rules
- One persistent React Three Fiber canvas, mounted in app/layout.tsx. Never mount a second canvas.
- Scroll → store → useFrame. GSAP ScrollTrigger (scrub) writes progress to a plain store; DotCloud reads it every frame. No React state updates per frame.
- Lenis drives the scroll through GSAP's ticker: lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0).
- Every shape is a DOTS v1 file in public/shapes/ with exactly 24,000 points. Phones use the first 12,000.
- Text is always HTML, never drawn in WebGL. The name in the hero is the LCP element and must not wait for WebGL.
- Every animation respects prefers-reduced-motion (no assembly, no drift, morphs become short fades).
- No WebGL2 → static images of the shapes, the site still works.

## Look
- Background #0a0a0b, ink #ecebe6, quiet ink #8d8b85, lines #2a2a2c, one accent #ff6a3d. Dark only.
- Fonts: Geist Sans and Geist Mono (the `geist` package).
- Motion should feel engineered, not decorative: one idea per beat, eased, scrubbed by scroll.

## Content rules
- Only facts from docs/FACTS.md, docs/SPEC.md or the project READMEs. No invented numbers. Missing fact → omit the slot and log it in docs/STATUS.md.
- Never mention: Brainstorm, Kulswamini Enterprises, CRIEYA, Ask Dig, tabla bols. Tabla appears once, in the goodbye footer.
- Team projects (StageSync, Stucart) say "team project" and credit teammates.

## Done means
- `npm run build` passes, `npm run lint` passes, `npm run test:e2e` passes.
- Screenshots at 1440x900 and 390x844 of every section, looked at, no overlaps or cut-off text.
- docs/PROGRESS.md and docs/STATUS.md updated, work committed.
