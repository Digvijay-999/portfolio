# FACTS: the only claims and numbers the site may use

Everything on the site must trace to a line in this file, in docs/SPEC.md, or in the project's own README.
Never invent a number, a date, a metric, a testimonial, an employer or a feature. If a fact is missing,
leave the slot out of the UI (do not render "TODO" or a fake value) and list it in docs/STATUS.md.

## Person

- Name: Digvijay Patil. The site always uses the full name ("Dig" only in casual copy, if any).
- Role line: Full-stack developer, backend focus (resume: "Full Stack Developer (Backend)"). Also builds GenAI and data systems.
- Location: Pune, Maharashtra, India.
- Email: dypatil2007@gmail.com
- GitHub: https://github.com/Digvijay-999
- LinkedIn: https://www.linkedin.com/in/digvijay-patil-732035379
- LeetCode: https://leetcode.com/u/diggu__99/
- Resume PDF: /resume.pdf (the backend version, already in public/)
- Education: B.Tech Computer Science, Kalvium, MIT-ADT University, Pune, 2025–2029, CGPA 8.68 / 10.
- Certification: AWS Certified Cloud Practitioner, Amazon Web Services, 2026.
- Achievement: Smart India Hackathon (SIH) internal winner, 2025 and 2026; built GeoRecon AI's 3D reconstruction pipeline.
- Community: Member, AWS Student Builder Group, MIT-ADT University, 2026.
- Experience line: frontend development work. No company name (by request).
- Off the keyboard (goodbye footer only): a diploma in tabla, and basketball at state level.
- Removed by request, never mention: Brainstorm, Kulswamini Enterprises, CRIEYA, "Ask Dig", tabla bols, any design-side work.

## 01 Codebase Memory Engine (flagship)

- Repo: https://github.com/Digvijay-999/Codebase-Memory-Engine (MIT). The app inside is named ContextForge.
- Live demo: https://contextforge-dig.indiasouthcentral.cloudapp.azure.com
- Video walkthrough: https://youtu.be/h9O256LnUMY
- One line (README): "Ask questions about any GitHub repository and get answers that cite the actual code."
- How it works: clones a repo, splits code into chunks (each chunk starts with its file path and the symbols it defines), embeds them with all-MiniLM-L6-v2 (384 dimensions), stores them in ChromaDB, answers from the 8 most relevant chunks via OpenRouter, lists the files it used. Each repository's index is separate. Also generates an architecture report or README, exportable as Markdown.
- Stack: Python 3.11, FastAPI, ChromaDB, sentence embeddings, OpenRouter; React 19 frontend; Caddy + nginx on an Azure VM.
- Numbers (README, each with how it was measured):
  - Retrieval hit rate on 10 flask questions: top-5 7/10 → 9/10; top-10 8/10 → 10/10.
  - Docs report (/explain): timed out at 129 s → 10–32 s after routing whole-repo prompts to a faster model.
  - Indexing express (1,084 chunks) on a 1 GB VM: 626 s → 87 s, about 7x faster (embedding batch 64 → 8).
  - flask index: 941 chunks.
  - 70 backend tests.

## 02 CommercePulse (flagship)

- Repo: https://github.com/Digvijay-999/CommercePulse
- One line (README): "It turns raw e-commerce events (page views, add-to-carts, checkouts, purchases) into tested, trustworthy business metrics."
- Pipeline: synthetic events (Python + NumPy) → Parquet + manifest.json → DuckDB + dbt models and tests → read-only FastAPI (/api/v1) → React + TypeScript dashboard.
- API funnel endpoint: GET /api/v1/funnel → { sessions, steps: [{ step, sessions_reached, rate_of_sessions, rate_from_previous_step }] }, steps view_item → add_to_cart → begin_checkout → purchase.
- Generator defaults: seed 20261124, 20,000 users, 120,000 sessions, 180 days from 2026-05-01. Data is synthetic: label it.
- Claim (README): API tests prove every number equals independent SQL. Reconciliation checks counts and revenue at every layer.
- Being finished on 2026-11-30: re-read the README for final numbers (test counts, Phase 6 experiments) before writing copy.

## 03 Tasklane (flagship)

- Repo: https://github.com/Digvijay-999/Tasklane
- One line: durable job orchestration for long AI workloads; job state lives in PostgreSQL, so jobs survive crashes, duplicate messages, worker deaths and reconnecting browsers, and every retry, recovery and cancellation is recorded.
- Mechanics (README): transactional outbox; Redis only as transport; 60-second lease renewed by a heartbeat every 15 s; recovery loop retries jobs whose lease expired; up to 3 attempts with exponential backoff and jitter; stages deterministic and idempotent; retries resume after finished stages (checkpoints); cancellation at the next stage boundary; SSE event stream that replays then goes live; OpenTelemetry traces.
- pdf_ingest stages: validate_pdf → extract_text → chunk_document → summarize → write_artifacts.
- Dashboard pages: Overview, Jobs, New job, Job detail (live timeline: one row per attempt, one column per stage).
- Numbers (README): worker time per pdf_ingest job median 1.33 s; 40 jobs submitted at once: queue wait median 11.7 s, p95 21.8 s.
- Tests: end-to-end tests start real worker processes and kill them. Accessibility checked with axe (WCAG 2.2 AA).
- No hosted demo (local by design). A recovery demo script kills the worker mid-job.

## 04 GeoRecon AI (tag: SIH internal winner)

- Repo: https://github.com/Digvijay-999/GeoRecon
- One line (README): "Single-Pass Drone Video → Georeferenced 3D Model & Precision Spatial Intelligence".
- Smart India Hackathon 2026, problem statement PS 26158 (NTRO), team Not So Clueless.
- Pipeline: drone video + DJI telemetry (SRT/CSV) → keyframes (Laplacian sharpness, optical flow) → YOLOv8 masking of moving objects → reconstruction (OpenDroneMap 3.6.2, or a native engine on COLMAP) → RANSAC similarity (Umeyama Sim(3)) georeferencing.
- Outputs: point cloud (LAS, PLY), mesh (OBJ, GLB), DSM, orthophoto, web viewer with measurement tools. Presets: fast, balanced, accurate.
- Tests: 158 test functions.
- Data caution: do not publish NTRO problem data. Use footage Dig provides in assets/source/ or a generated placeholder.

## 05 LandSync AI

- Repo: https://github.com/Digvijay-999/LandSync
- One line (README): "AI-Powered Geospatial Data Harmonization for Creating Trusted, Traceable Unified Land Records".
- Tag: SIH 2026 project (PS 26013), team Not So Clueless. Not "winner".
- Mechanics: 14-stage harmonisation pipeline on PostGIS; feature matching by spatial IoU, Hausdorff distance, centroid proximity and Levenshtein name similarity; explainable confidence scores; contested parcels go to a human review queue (never resolved silently); unified land records split into active and quarantined; W3C PROV-O provenance; LangGraph copilot. Stack: FastAPI, PostGIS, React 18 + TypeScript + Vite, Docker Compose.
- Numbers (README, Pune Haveli demo): 2 ingested datasets; 210 feature matches evaluated; backend tests 98 collected: 97 passed, 0 failed, 1 skipped.
- Demo data: demo-data/synthetic/pune_haveli_demo_parcels.geojson (30 parcels).

## 06 DocuMind AI

- Repo: https://github.com/Digvijay-999/Documind
- One line: upload PDFs, search them semantically and get streamed answers from Groq Llama 3.3 70B, with autonomous multi-step agents and live cost, token and latency tracking.
- Mechanics: pdf-parse, recursive chunking (~500 tokens, 10% overlap), 2048-dimension NVIDIA Nemotron-3 embeddings via OpenRouter, ChromaDB; agents capped at 5 steps; evaluation framework; citation hallucination filter; guardrails.
- Stack: Next.js 16 frontend; Express + TypeScript API over PostgreSQL (Prisma), MongoDB, Redis, ChromaDB; JWT auth + RBAC; Redis caching and rate limiting; Socket.IO ingestion progress; SSE answers; Razorpay in test mode.

## 07 StageSync (team project)

- Repo: https://github.com/kalviumcommunity/S116-0826-Team-Shiny-Flutter-StageSync
- One line (README): "A real-time theatre production management platform for productions, casting, auditions, schedules, venues, and conflict-free coordination."
- Team Shiny: Kanishka (frontend and UI), Digvijay (backend and Firebase lead: auth, Firestore data model and repositories, storage, real-time sync, security rules), Yashraj (features and QA).
- Stack: Flutter, Dart, Firebase Auth, Cloud Firestore, Firebase Storage. Roles: director and cast member.

## 08 Stucart (team project)

- Repo: https://github.com/kalviumcommunity/Team-DAO
- One line: campus peer-to-peer marketplace (team project); Dig built the storefront frontend.
- Dig's part (resume): 11 of 14 storefront pages (catalog, product, cart, wishlist, sell, auth) in Next.js 16 and TypeScript; a 25-component UI library (forms, filters, gallery, cart, navigation) reused across teammates' pages; responsive layouts, a mobile bottom nav, Framer Motion variants honouring reduced motion.
- Team's work, not Dig's: accounts and roles, listing verification, live stock alerts, admin console. Say so plainly.
