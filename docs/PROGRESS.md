# Progress

Tick items as they finish. A new session continues from the first unticked item.

## Phase 1: Scaffold
- [x] Next.js app scaffolded and merged into the root, git initialised, .gitignore extended
- [x] Dependencies installed (React pinned if R3F requires), shadcn initialised, registries working
- [x] Theme tokens and Geist fonts, npm scripts, DECISIONS.md and STATUS.md created, committed

## Phase 2: Dots engine
- [x] format.ts, shapes.ts, store.ts
- [x] DotCanvas (persistent, client-only) and DotCloud shader ported from the prototype
- [x] SmoothScroll (Lenis + GSAP ticker) and Chapter (entry transition + beats)
- [x] Hero intro, counter, cursor, quality tiers, reduced motion, no-WebGL fallback
- [x] Verified both scroll directions, no per-frame React renders, reviewed, committed

## Phase 3: Shapes
- [x] cme  - [x] commercepulse  - [x] tasklane  - [x] georecon  - [x] landsync
- [x] documind  - [x] stagesync  - [x] stucart  - [x] about
- [x] All validated with dotsfile.py, previews rendered, committed

## Phase 4: Home page
- [x] content/projects.ts and content/site.ts from FACTS
- [x] Hero  - [x] 01  - [x] 02  - [x] 03  - [x] 04 (sideways)  - [x] 05  - [x] 06  - [x] 07  - [x] 08
- [x] Dock, ⌘K palette, scroll progress, phone layout
- [x] Screenshots checked, reviewed, committed

## Phase 5: /work pages
- [x] Eight MDX case studies  - [x] Template and diagrams  - [x] Transition  - [x] Metadata and share images, committed

## Phase 6: About to goodbye
- [x] About, experience, skills, GitHub calendar  - [x] Contact  - [x] Goodbye footer  - [x] Colophon, 404, committed

## Phase 7: Quality
- [x] Playwright suite, axe, reduced motion, no-WebGL  - [x] Lighthouse (LCP and CLS met; performance 79–85, see STATUS)  - [x] Review fixes, committed

## Phase 8: Handover
- [ ] README  - [ ] STATUS.md  - [ ] Final commit and summary
