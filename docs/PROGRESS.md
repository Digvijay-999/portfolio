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
- [ ] content/projects.ts and content/site.ts from FACTS
- [ ] Hero  - [ ] 01  - [ ] 02  - [ ] 03  - [ ] 04 (sideways)  - [ ] 05  - [ ] 06  - [ ] 07  - [ ] 08
- [ ] Dock, ⌘K palette, scroll progress, phone layout
- [ ] Screenshots checked, reviewed, committed

## Phase 5: /work pages
- [ ] Eight MDX case studies  - [ ] Template and diagrams  - [ ] Transition  - [ ] Metadata and share images, committed

## Phase 6: About to goodbye
- [ ] About, experience, skills, GitHub calendar  - [ ] Contact  - [ ] Goodbye footer  - [ ] Colophon, 404, committed

## Phase 7: Quality
- [ ] Playwright suite, axe, reduced motion, no-WebGL  - [ ] Lighthouse targets  - [ ] Review fixes, committed

## Phase 8: Handover
- [ ] README  - [ ] STATUS.md  - [ ] Final commit and summary
