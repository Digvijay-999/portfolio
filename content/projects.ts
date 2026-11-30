// The eight projects. Every claim traces to docs/FACTS.md or docs/SPEC.md; nothing here is invented.
import type { ShapeId } from "@/lib/dots/shapes";

export type Metric = {
  /** Shown before the ticker, e.g. "7/10 →". */
  from?: string;
  /** The number the ticker counts to. */
  value: number;
  decimals?: number;
  /** Shown after the ticker, e.g. "/10" or " s". */
  suffix?: string;
  label: string;
  /** How it was measured, one short line. */
  how: string;
  source: string;
};

export type LinkKind = "repo" | "demo" | "video";
export type ProjectLink = { kind: LinkKind; label: string; href: string };

export type Project = {
  slug: string;
  number: string;
  name: string;
  tag: string;
  flagship: boolean;
  team: boolean;
  oneLine: string;
  role: string;
  stack: string[];
  links: ProjectLink[];
  metrics: Metric[];
  /** Plain-text proof lines that are facts but not numbers. */
  proof: string[];
  /** Shapes: the first is the entry shape, the rest are in-place keyframes. */
  shapes: ShapeId[];
  /** Side the dots sit on; the text takes the other side. */
  side: "left" | "right";
  /** Chapter scroll length in vh. */
  height: number;
  repo: string;
};

const readme = (repo: string) => `${repo}#readme`;

const CME = "https://github.com/Digvijay-999/Codebase-Memory-Engine";
const CP = "https://github.com/Digvijay-999/CommercePulse";
const TL = "https://github.com/Digvijay-999/Tasklane";
const GR = "https://github.com/Digvijay-999/GeoRecon";
const LS = "https://github.com/Digvijay-999/LandSync";
const DM = "https://github.com/Digvijay-999/Documind";
const SS = "https://github.com/kalviumcommunity/S116-0826-Team-Shiny-Flutter-StageSync";
const SC = "https://github.com/kalviumcommunity/Team-DAO";

export const projects: Project[] = [
  {
    slug: "codebase-memory-engine",
    number: "01",
    name: "Codebase Memory Engine",
    tag: "Flagship",
    flagship: true,
    team: false,
    oneLine: "Ask questions about any GitHub repository and get answers that cite the actual code.",
    role: "The app inside is named ContextForge.",
    stack: ["Python 3.11", "FastAPI", "ChromaDB", "all-MiniLM-L6-v2", "OpenRouter", "React 19", "Caddy", "nginx", "Azure VM"],
    links: [
      { kind: "demo", label: "Live demo (ContextForge)", href: "https://contextforge-dig.indiasouthcentral.cloudapp.azure.com" },
      { kind: "video", label: "Video walkthrough", href: "https://youtu.be/h9O256LnUMY" },
      { kind: "repo", label: "GitHub (MIT)", href: CME },
    ],
    metrics: [
      { from: "7/10 →", value: 9, suffix: "/10", label: "Top-5 retrieval hit rate", how: "10 flask questions; top-10 went 8/10 → 10/10", source: readme(CME) },
      { from: "129 s → 10–", value: 32, suffix: " s", label: "Docs report (/explain)", how: "Timed out at 129 s until whole-repo prompts went to a faster model", source: readme(CME) },
      { from: "626 s →", value: 87, suffix: " s", label: "Indexing express, about 7× faster", how: "1,084 chunks on a 1 GB VM; embedding batch 64 → 8", source: readme(CME) },
      { value: 70, label: "Backend tests", how: "Counted in the README", source: readme(CME) },
    ],
    proof: ["flask's index: 941 chunks (README)."],
    shapes: ["cme"],
    side: "left",
    height: 400,
    repo: CME,
  },
  {
    slug: "commercepulse",
    number: "02",
    name: "CommercePulse",
    tag: "Flagship",
    flagship: true,
    team: false,
    oneLine:
      "It turns raw e-commerce events (page views, add-to-carts, checkouts, purchases) into tested, trustworthy business metrics.",
    role: "",
    stack: ["Python", "NumPy", "Parquet", "DuckDB", "dbt", "FastAPI", "React", "TypeScript"],
    links: [{ kind: "repo", label: "GitHub", href: CP }],
    metrics: [
      { value: 20000, label: "Synthetic users", how: "Generator defaults, seed 20261124", source: readme(CP) },
      { value: 120000, label: "Synthetic sessions", how: "Generator defaults, seed 20261124", source: readme(CP) },
      { value: 180, label: "Days of events", how: "From 2026-05-01, generator defaults", source: readme(CP) },
    ],
    proof: [
      "API tests prove every number equals independent SQL.",
      "Reconciliation checks counts and revenue at every layer.",
      "All data is synthetic (seed 20261124).",
    ],
    shapes: ["commercepulse"],
    side: "right",
    height: 400,
    repo: CP,
  },
  {
    slug: "tasklane",
    number: "03",
    name: "Tasklane",
    tag: "Flagship",
    flagship: true,
    team: false,
    oneLine:
      "Durable job orchestration for long AI workloads: job state lives in PostgreSQL, so jobs survive crashes, duplicate messages, worker deaths and reconnecting browsers.",
    role: "Local by design: there is no hosted demo.",
    stack: ["FastAPI", "PostgreSQL", "Redis", "SSE", "OpenTelemetry", "React"],
    links: [{ kind: "repo", label: "GitHub", href: TL }],
    metrics: [
      { value: 1.33, decimals: 2, suffix: " s", label: "Worker time per pdf_ingest job (median)", how: "Measured in the README's benchmark", source: readme(TL) },
      { value: 21.8, decimals: 1, suffix: " s", label: "Queue wait p95, 40 jobs at once", how: "Median 11.7 s in the same run", source: readme(TL) },
      { value: 3, label: "Attempts at most", how: "Exponential backoff with jitter", source: readme(TL) },
    ],
    proof: [
      "End-to-end tests start real worker processes and kill them.",
      "Dashboard checked with axe against WCAG 2.2 AA.",
    ],
    shapes: ["tasklane", "tasklane-timeline"],
    side: "left",
    height: 400,
    repo: TL,
  },
  {
    slug: "georecon",
    number: "04",
    name: "GeoRecon AI",
    tag: "SIH internal winner",
    flagship: false,
    team: true,
    oneLine: "Single-pass drone video in, a georeferenced 3D model and spatial measurements out.",
    role: "Smart India Hackathon 2026, problem PS 26158 (NTRO), team Not So Clueless. I built the 3D reconstruction pipeline.",
    stack: ["Python", "OpenDroneMap 3.6.2", "COLMAP", "YOLOv8", "RANSAC", "Three.js"],
    links: [{ kind: "repo", label: "GitHub", href: GR }],
    metrics: [
      { value: 2, label: "Reconstruction engines", how: "OpenDroneMap 3.6.2 and a native COLMAP engine", source: readme(GR) },
      { value: 3, label: "Presets", how: "fast, balanced, accurate", source: readme(GR) },
      { value: 158, label: "Test functions", how: "Counted in the README", source: readme(GR) },
    ],
    proof: ["Smart India Hackathon internal winner."],
    shapes: ["georecon"],
    side: "right",
    height: 320,
    repo: GR,
  },
  {
    slug: "landsync",
    number: "05",
    name: "LandSync AI",
    tag: "SIH 2026 project",
    flagship: false,
    team: true,
    oneLine: "AI-powered geospatial data harmonisation for creating trusted, traceable unified land records.",
    role: "Smart India Hackathon 2026 (PS 26013), team Not So Clueless.",
    stack: ["FastAPI", "PostGIS", "LangGraph", "React 18", "TypeScript", "Vite", "Docker Compose"],
    links: [{ kind: "repo", label: "GitHub", href: LS }],
    metrics: [
      { value: 210, label: "Feature matches evaluated", how: "Pune Haveli demo, 2 ingested datasets", source: readme(LS) },
      { value: 14, label: "Pipeline stages on PostGIS", how: "Described in the README", source: readme(LS) },
      { value: 97, suffix: "/98", label: "Backend tests passed", how: "98 collected: 97 passed, 0 failed, 1 skipped", source: readme(LS) },
    ],
    proof: ["Contested parcels go to a human review queue, never resolved silently."],
    shapes: ["landsync-a", "landsync-b"],
    side: "left",
    height: 280,
    repo: LS,
  },
  {
    slug: "documind",
    number: "06",
    name: "DocuMind AI",
    tag: "GenAI",
    flagship: false,
    team: false,
    oneLine:
      "Upload PDFs, search them semantically and get streamed answers from Groq Llama 3.3 70B, with autonomous multi-step agents and live cost, token and latency tracking.",
    role: "",
    stack: ["Next.js 16", "Express", "TypeScript", "PostgreSQL", "Prisma", "MongoDB", "Redis", "ChromaDB", "Socket.IO"],
    links: [{ kind: "repo", label: "GitHub", href: DM }],
    metrics: [
      { value: 2048, label: "Embedding dimensions", how: "NVIDIA Nemotron-3 via OpenRouter", source: readme(DM) },
      { value: 5, label: "Agent steps, at most", how: "The cap on each autonomous run", source: readme(DM) },
      { value: 500, label: "Tokens per chunk, about", how: "Recursive chunking with 10% overlap", source: readme(DM) },
    ],
    proof: [
      "Groq Llama 3.3 70B, streamed over SSE.",
      "Evaluation framework, citation hallucination filter and guardrails.",
      "JWT auth with role-based access; Razorpay in test mode.",
    ],
    shapes: ["documind-pages", "documind-chunks", "documind-answer"],
    side: "right",
    height: 300,
    repo: DM,
  },
  {
    slug: "stagesync",
    number: "07",
    name: "StageSync",
    tag: "Team project",
    flagship: false,
    team: true,
    oneLine:
      "A real-time theatre production management platform for productions, casting, auditions, schedules, venues, and conflict-free coordination.",
    role: "Team Shiny. I was backend and Firebase lead: auth, the Firestore data model and repositories, storage, real-time sync and security rules. Kanishka built the frontend and UI; Yashraj built features and ran QA.",
    stack: ["Flutter", "Dart", "Firebase Auth", "Cloud Firestore", "Firebase Storage"],
    links: [{ kind: "repo", label: "Team repo", href: SS }],
    metrics: [],
    proof: ["Two roles: director and cast member."],
    shapes: ["stagesync"],
    side: "left",
    height: 280,
    repo: SS,
  },
  {
    slug: "stucart",
    number: "08",
    name: "Stucart",
    tag: "Team project",
    flagship: false,
    team: true,
    oneLine: "A campus peer-to-peer marketplace for students.",
    role: "Team DAO. I built the storefront frontend. Accounts and roles, listing verification, live stock alerts and the admin console were the team's work, not mine.",
    stack: ["Next.js 16", "React 19", "TypeScript", "Tailwind v4", "Framer Motion"],
    links: [{ kind: "repo", label: "Team repo", href: SC }],
    metrics: [
      { value: 11, suffix: "/14", label: "Storefront pages I built", how: "Catalog, product, cart, wishlist, sell, auth (resume)", source: "/resume.pdf" },
      { value: 25, label: "Components in the UI library", how: "Reused across teammates' pages (resume)", source: "/resume.pdf" },
    ],
    proof: ["Responsive layouts, a mobile bottom nav, motion variants that honour reduced motion."],
    shapes: ["stucart-out", "stucart"],
    side: "right",
    height: 280,
    repo: SC,
  },
];

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
