# Decisions and assumptions

Defaults taken from SPEC "Open decisions" and choices made during the build. Newest last.

| # | Decision | Why |
|---|---|---|
| 1 | CommercePulse data: synthetic, labelled, seed shown (SPEC default) | SPEC open decision 1 |
| 2 | GeoRecon: no NTRO data; procedural placeholder terrain until Dig provides a cloud he may publish | SPEC open decision 2, FACTS data caution |
| 3 | LandSync tag: "SIH 2026 project", not "winner" | SPEC open decision 3, FACTS |
| 4 | Name: "Codebase Memory Engine" on the site, "ContextForge" on the live-demo button | SPEC open decision 4 |
| 5 | Location: Pune | SPEC open decision 5 |
| 6 | CRIEYA: left out entirely | SPEC open decision 6, FACTS |
| 7 | Hosting: vercel.app | SPEC open decision 7 |
| 8 | Photo: the current hero.bin is kept, not regenerated | SPEC open decision 8, BUILD_PROMPT |
| 9 | Resume: the backend version already in public/resume.pdf | SPEC open decision 9 |
| 10 | Sound: none | SPEC open decision 10 |
| 11 | Scaffolded into `_scaffold/portfolio` (npm refuses package names starting with `_`); package name is `portfolio` | create-next-app naming rule |
| 12 | No `src/` dir; `cacheComponents` and `partialPrefetching` turned off | CLAUDE.md expects `app/layout.tsx`; Cache Components keeps hidden routes alive, which would leave the home page's ScrollTriggers running under /work pages |
| 13 | React and react-dom pinned to exactly 19.3.1 | @react-three/fiber 9.8.2 peer range is `>=19 <19.4`; 19.3.1 is the newest it allows |
| 14 | Registries `@magicui`, `@aceternity`, `@react-bits` are built into shadcn 4.23.1; components.json needs no `registries` entry | Verified with `npx shadcn@latest view` |
| 15 | shadcn's `--accent` token is the site accent (#ff6a3d); Tailwind `accent` means orange everywhere | One accent colour, per CLAUDE.md |
| 16 | CommercePulse is left alone (Dig is finishing it): no clone, pull, build or run, nothing on ports 8000/5173. The shape is a placeholder funnel (`placeholder: true`) until Dig runs the script with `--json` or `--api`. No cohorts keyframe. The chapter uses only FACTS; test counts and Phase 6 are left out | Dig's instruction, 30 Nov 2026 |
| 17 | Card Spotlight not installed: its reveal effect mounts its own R3F `<Canvas>` (breaks the one-canvas rule). Decision cards get a CSS-only spotlight instead | Registry check, Phase 1 |
| 18 | Link Preview not installed as-is: it calls api.microlink.io at runtime. Previews use local shape images or are skipped | No third-party calls from visitors' browsers |
| 19 | ScrollStack and Text Reveal run their own scroll listeners; they are rebuilt small on GSAP ScrollTrigger so Lenis stays the only scroll driver | Scroll → store → useFrame rule |
| 20 | `@magicui/iphone-15-pro` doesn't exist; `@magicui/iphone` does | Registry check |
| 21 | Proof-row counters are scrubbed by the chapter's beats timeline (`data-count`), not Magic UI's Number Ticker: the registry ticker starts on an in-view spring timer, so in a sticky stage it fires while the proof beat is still hidden, and its server HTML shows 0 | Scrubbed by scroll, readable without JS |
| 22 | Terminal typing, code cards, pipeline strip, event log and step trackers are small local components scrubbed by the beats timeline, not the registry Terminal/Animated Beam (they run on their own timers) | Motion is scrubbed by scroll, per CLAUDE.md |
| 23 | Craft rule: no eyebrow label above headings. The hero has no kicker; each chapter's number and tag (SPEC) sit on a meta line under the name | Design skill floor, SPEC kept |
| 24 | Case-study MDX holds only the prose; title, one line, tag, role, stack, links and metrics come from content/projects.ts (single source). `@next/mdx` has no frontmatter support, and duplicating the data would let it drift | Next 16 MDX guide |
| 25 | "Next project" plays the morph into the next shape and offers a link; it does not open the page by itself on overscroll | Auto-navigation on scroll hijacks the reader |
| 26 | Beats fade with opacity only (never visibility) so every beat stays in the accessibility tree; focusing a control in a hidden beat scrolls to that beat | Phase 4 review |
| 27 | The hover highlight from a cited-file chip is scoped to its own chapter | Phase 4 review |
| 28 | Case-study transition: `view.over` blends the resolved slot toward a full-screen slot (fill), the route changes under it, the new page settles it. Back reverses to `/#slug`. Lenis is resized on every route change | Phase 5 |
| 29 | "Solo project" removed from roles: FACTS doesn't say so | Phase 4 review |
| 30 | CommercePulse's checks panel says "what the tests check (README)" instead of PASS badges | FACTS states a claim, not a run result |
| 31 | About's three sentences are drafted from FACTS (SPEC's checklist asks Dig for them); replace in components/about/About.tsx | Missing content, logged in STATUS |
| 32 | Contact form renders only when RESEND_API_KEY and CONTACT_TO_EMAIL are set at build time; rate limit is per server instance (in-memory) | Never fake a sent state; no new infra |
| 33 | Footer "reveal from under the page" is a scrubbed rise (yPercent + opacity), not a fixed underlay: an opaque page above it would hide the dot canvas | One canvas behind everything |
| 34 | Magnetic buttons skipped | Decorative; the CTAs already have hover states |
| 35 | Pages without a section of their own (colophon) show the quiet starfield | Phase 2 review note |
| 36 | The canvas mounts after the load event when the main thread is idle; the hero name and line reveal with transforms only, so they are painted at first paint | Lighthouse: LCP 4.1 s → 0.9 s |
| 37 | Dim/reveal states use colour (quiet → ink), never low opacity, wherever text is on screen; off-track GeoRecon beats are fully hidden | axe colour contrast |
| 38 | Every route change settles the transition (`view.over` → 0) and Back during the fill cancels it | Phase 5–6 review |
| 39 | A failed contact send keeps what was typed; the honeypot field is named so autofill ignores it; Resend failures are logged server-side only | Phase 5–6 review |
