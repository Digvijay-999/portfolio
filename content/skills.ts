// Skills, proven by projects (SPEC "Skills, proven by projects"). Each links to the chapter that proves it.
export const skills: { group: string; items: string[]; proof: string[] }[] = [
  {
    group: "Backend",
    items: ["FastAPI", "Express with TypeScript", "Celery", "Redis", "PostgreSQL", "PostGIS"],
    proof: ["tasklane", "codebase-memory-engine", "landsync", "documind"],
  },
  {
    group: "GenAI",
    items: ["RAG", "embeddings", "ChromaDB", "OpenRouter", "Groq", "agents", "evals", "LangGraph"],
    proof: ["codebase-memory-engine", "documind", "landsync"],
  },
  { group: "Data", items: ["dbt", "DuckDB", "Parquet", "NumPy", "GeoPandas"], proof: ["commercepulse", "landsync"] },
  {
    group: "3D and geospatial",
    items: ["COLMAP", "OpenDroneMap", "YOLOv8", "point clouds", "Three.js"],
    proof: ["georecon"],
  },
  {
    group: "Frontend",
    items: ["React 19", "Next.js 16", "TypeScript", "Tailwind v4", "Motion"],
    proof: ["stucart", "codebase-memory-engine", "documind", "tasklane"],
  },
  { group: "Mobile", items: ["Flutter", "Firebase"], proof: ["stagesync"] },
  {
    group: "Cloud and ops",
    items: ["AWS (certified)", "Azure VM", "Docker", "CI", "OpenTelemetry"],
    proof: ["codebase-memory-engine", "tasklane"],
  },
];
