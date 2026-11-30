// Each chapter's beats: SPEC's "Story" list for that project, built only from FACTS, SPEC and the shape data.
// Beats whose media is missing (app screenshots, footage, recordings) keep their text and drop the media.
import type { ReactNode } from "react";
import type { Beat } from "@/components/Chapter";
import type { Project } from "@/content/projects";
import cme from "@/public/data/cme.json";
import funnel from "@/public/data/commercepulse.json";
import tasklane from "@/public/data/tasklane.json";
import { BeatText, Panel, ProofBeat } from "./parts";
import FocusChip from "./FocusChip";

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const Mono = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <span className={`font-mono text-[12px] ${className}`}>{children}</span>
);

function cmeBeats(p: Project): Beat[] {
  const files = [...new Set(cme.top.map((t) => t.file))];
  const firstCode = (lines: string[]) => lines.find((l) => l.trim())?.trim() ?? "";
  return [
    {
      spec: {},
      content: (
        <>
          <BeatText title="Ask the codebase">
            The dots are flask&apos;s source: {cme.chunk_count} chunks at commit {cme.commit}, embedded with{" "}
            {cme.model}, one island per part of the repo. Every chunk starts with its file path and the symbols it
            defines.
          </BeatText>
          <Panel label="question 1 of the 10-question flask eval">
            <p className="font-mono text-[12.5px] leading-relaxed text-ink">
              <span aria-hidden="true" className="text-accent">❯ </span>
              <span className="sr-only">{cme.question}</span>
              <span aria-hidden="true" data-type>
                {cme.question}
              </span>
            </p>
          </Panel>
        </>
      ),
    },
    {
      spec: { focus: range(1, 9) },
      content: (
        <BeatText title="Eight beams, eight chunks">
          The question is the star in the middle. CME answers from the 8 most relevant chunks, and the beams fire
          to them: six in src/flask, one in sansio, one in tests. These are the real top 8 for this question,
          computed with the same model.
        </BeatText>
      ),
    },
    {
      spec: { focus: range(1, 9) },
      content: (
        <>
          <BeatText title="The chunks it read, in rank order" />
          <Panel className="mt-3" label="top 8 by cosine similarity">
            <ol data-stagger className="space-y-1.5">
              {cme.top.map((t) => (
                <li key={t.rank} className="grid grid-cols-[1.25rem_1fr_auto] gap-x-2 font-mono text-[11.5px] leading-snug">
                  <span className="text-quiet tabular">{t.rank}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-ink">{t.file}</span>
                    <span className="hidden truncate text-quiet md:block">{firstCode(t.lines)}</span>
                  </span>
                  <span className="text-quiet tabular">{t.score.toFixed(3)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </>
      ),
    },
    {
      spec: { focus: range(1, 9) },
      content: (
        <>
          <BeatText title="Answers cite the files they used">
            The answer comes from those 8 chunks through OpenRouter, and it lists the files it used. Point at a file
            to light its chunks.
          </BeatText>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {files.map((f) => (
              <FocusChip
                key={f}
                chapter={p.slug}
                label={f.split("/").pop()!}
                groups={cme.top.filter((t) => t.file === f).map((t) => t.rank)}
              />
            ))}
          </div>
        </>
      ),
    },
    { spec: {}, content: <ProofBeat project={p} /> },
  ];
}

function commercePulseBeats(p: Project): Beat[] {
  const stages = [
    ["Synthetic events", "Python + NumPy"],
    ["Parquet", "+ manifest.json"],
    ["dbt models and tests", "on DuckDB"],
    ["Read-only FastAPI", "/api/v1"],
    ["Dashboard", "React + TypeScript"],
  ];
  return [
    {
      spec: {},
      content: (
        <>
          <BeatText title="From raw events to metrics" />
          <ol data-light className="mt-4 space-y-2">
            {stages.map(([a, b], i) => (
              <li key={a} className="flex items-baseline gap-3">
                <Mono className="w-4 text-accent tabular">{i + 1}</Mono>
                <span className="text-sm text-ink">{a}</span>
                <Mono className="text-quiet">{b}</Mono>
              </li>
            ))}
          </ol>
        </>
      ),
    },
    {
      spec: { focus: range(1, 5) },
      content: (
        <>
          <BeatText title="Watch the funnel leak">
            Each tier is drawn to scale against sessions; the dots that spill are the drop-off.
            {funnel.placeholder ? " These are sample numbers until the real funnel is plugged in." : ""}
          </BeatText>
          <Panel className="mt-3" label={funnel.placeholder ? "sample data · rate from the previous step" : "rate from the previous step"}>
            <ul data-stagger className="space-y-1">
              {funnel.steps.map((s) => (
                <li key={s.step} className="flex justify-between font-mono text-[12px]">
                  <span className="text-ink">{s.step}</span>
                  <span className="text-quiet tabular">
                    <span data-count={Math.round(s.rate_from_previous_step * 100)}>
                      {Math.round(s.rate_from_previous_step * 100)}
                    </span>
                    %
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      ),
    },
    {
      spec: {},
      content: (
        <>
          <BeatText title="Every number, checked twice">
            API tests prove every number equals independent SQL, and reconciliation checks counts and revenue at
            every layer.
          </BeatText>
          <Panel className="mt-3" label="what the tests check (README)">
            <ul data-stagger className="space-y-1 font-mono text-[12px]">
              {["API numbers = independent SQL", "Counts reconcile at every layer", "Revenue reconciles at every layer"].map(
                (r) => (
                  <li key={r} className="flex justify-between gap-4">
                    <span className="text-ink">{r}</span>
                    <span className="text-quiet">tested</span>
                  </li>
                ),
              )}
            </ul>
          </Panel>
        </>
      ),
    },
    { spec: {}, content: <ProofBeat project={p} /> },
  ];
}

function tasklaneBeats(p: Project): Beat[] {
  return [
    {
      spec: { focus: [1, 2, 3] },
      content: (
        <>
          <BeatText title="Jobs move through their stages">
            Each job holds a 60-second lease, renewed by a heartbeat every 15 s. Redis is only the transport; the job
            state lives in PostgreSQL.
          </BeatText>
          <ol data-light className="mt-4 flex flex-wrap gap-x-1.5 gap-y-1 font-mono text-[11.5px] text-ink">
            {tasklane.stages.map((s, i) => (
              <li key={s}>
                {s}
                {i < tasklane.stages.length - 1 ? <span className="text-quiet"> →</span> : null}
              </li>
            ))}
          </ol>
        </>
      ),
    },
    {
      spec: { focus: [10] },
      content: (
        <>
          <BeatText title="Kill the worker">One lane goes dark mid-job. Its job freezes inside chunk_document.</BeatText>
          <Panel className="mt-3" label="worker log (illustration)">
            <ul data-stagger className="space-y-0.5 font-mono text-[12px] text-quiet">
              <li>chunk_document · running</li>
              <li>heartbeat · missed</li>
              <li className="text-accent">Worker lost</li>
            </ul>
          </Panel>
        </>
      ),
    },
    {
      spec: { focus: [10] },
      content: (
        <BeatText title="The lease runs out; the job comes back">
          The recovery loop takes back jobs whose lease expired and retries them, up to 3 attempts with exponential
          backoff and jitter. Finished stages are checkpoints, verified by SHA-256, so the retry skips them.
        </BeatText>
      ),
    },
    {
      spec: { kf: 1, focus: range(11, 20) },
      content: (
        <BeatText title="One row per attempt">
          The dots regroup into the dashboard&apos;s job timeline. Attempt 1 ends in &ldquo;Worker lost&rdquo;; attempt
          2 reuses the finished stages and succeeds.
        </BeatText>
      ),
    },
    {
      spec: { kf: 1, focus: range(16, 20) },
      content: (
        <>
          <BeatText title="Replay, then live">
            The event stream replays every recorded event from the start, then goes live. A reconnecting browser picks
            up where it left off (SSE with Last-Event-ID). Every retry, recovery and cancellation is recorded.
          </BeatText>
        </>
      ),
    },
    { spec: { kf: 1 }, content: <ProofBeat project={p} /> },
  ];
}

function geoReconBeats(p: Project): Beat[] {
  const frames = ["sharp", "blurry", "sharp", "duplicate", "sharp", "blurry", "sharp"];
  return [
    {
      spec: { focus: [1] },
      content: (
        <BeatText title="Fly over it once">
          A single pass of drone video goes in with its DJI telemetry (SRT or CSV). The terrain here is a stand-in
          until a published reconstruction replaces it.
        </BeatText>
      ),
    },
    {
      spec: {},
      content: (
        <>
          <BeatText title="Keep only the frames that help">
            Blurry frames drop out on Laplacian sharpness; near-duplicates drop out on optical flow.
          </BeatText>
          <ul data-stagger className="mt-4 flex gap-1.5" aria-label="Frames">
            {frames.map((f, i) => (
              <li
                key={i}
                className={`flex h-12 flex-1 items-end rounded-[3px] border px-1 pb-0.5 font-mono text-[10px] ${f === "sharp" ? "border-ink/60 text-ink" : "border-line text-quiet line-through"}`}
              >
                {f}
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      spec: {},
      content: (
        <BeatText title="Mask what moves">
          YOLOv8 finds moving objects in the keyframes and masks them out before reconstruction.
        </BeatText>
      ),
    },
    {
      spec: { focus: [1] },
      content: (
        <BeatText title="Rebuild it, then pin it to the map">
          OpenDroneMap 3.6.2, or a native engine on COLMAP, reconstructs the scene. A RANSAC similarity fit (Umeyama
          Sim(3)) snaps it onto map coordinates.
        </BeatText>
      ),
    },
    {
      spec: {},
      content: (
        <>
          <BeatText title="What comes out">Three presets: fast, balanced, accurate.</BeatText>
          <ul data-stagger className="mt-4 flex flex-wrap gap-1.5">
            {["Point cloud · LAS, PLY", "Mesh · OBJ, GLB", "DSM", "Orthophoto", "Web viewer with measurement tools"].map((o) => (
              <li key={o} className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-ink/90">
                {o}
              </li>
            ))}
          </ul>
        </>
      ),
    },
    { spec: {}, content: <ProofBeat project={p} /> },
  ];
}

function landSyncBeats(p: Project): Beat[] {
  return [
    {
      spec: { kf: 0 },
      content: (
        <BeatText title="Two maps that disagree">
          LandSync&apos;s 30 Pune Haveli demo parcels, and a second layer of the same land that is out of register.
          The misalignment here is illustrative.
        </BeatText>
      ),
    },
    {
      spec: { kf: 1, focus: [1, 2] },
      content: (
        <>
          <BeatText title="Pull them into register">
            Matched parcels lock with an explainable confidence score built from four signals.
          </BeatText>
          <ul data-light className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-[12px] text-ink">
            <li>shape overlap · IoU</li>
            <li>edge distance · Hausdorff</li>
            <li>centroid distance</li>
            <li>name · Levenshtein</li>
          </ul>
        </>
      ),
    },
    {
      spec: { kf: 1, focus: [3] },
      content: (
        <>
          <BeatText title="Conflicts go to a person">
            Contested parcels drop into a human review queue. Nothing contested is resolved silently; the unified
            record splits into active and quarantined parcels.
          </BeatText>
          <Panel className="mt-3" label="review queue (illustrative)">
            <ul data-stagger className="space-y-0.5 font-mono text-[12px]">
              {range(1, 5).map((i) => (
                <li key={i} className="flex justify-between">
                  <span className="text-ink">contested parcel {i}</span>
                  <span className="text-accent">in review</span>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      ),
    },
    {
      spec: { kf: 1 },
      content: (
        <>
          <BeatText title="A trail back to the source">
            Every unified record carries W3C PROV-O provenance back to where it came from.
          </BeatText>
          <ol data-stagger className="mt-4 space-y-1.5 border-l border-line pl-4 font-mono text-[12px] text-ink">
            <li>unified record</li>
            <li className="text-quiet">← review decision</li>
            <li className="text-quiet">← match run</li>
            <li className="text-quiet">← source datasets</li>
          </ol>
        </>
      ),
    },
    { spec: { kf: 1 }, content: <ProofBeat project={p} /> },
  ];
}

function docuMindBeats(p: Project): Beat[] {
  return [
    {
      spec: { kf: 0 },
      content: (
        <BeatText title="A PDF arrives">
          pdf-parse reads it, and Socket.IO reports ingestion progress as it goes.
        </BeatText>
      ),
    },
    {
      spec: { kf: 1 },
      content: (
        <BeatText title="Pages become chunks">
          Recursive chunking, about 500 tokens with 10% overlap. Each chunk becomes a 2048-dimension NVIDIA
          Nemotron-3 vector in ChromaDB.
        </BeatText>
      ),
    },
    {
      spec: { kf: 1 },
      content: (
        <>
          <BeatText title="An agent works the question">Autonomous multi-step agents, capped at 5 steps.</BeatText>
          <ol data-light className="mt-4 flex gap-1.5" aria-label="Agent steps">
            {range(1, 5).map((i) => (
              <li key={i} className="flex h-8 flex-1 items-center justify-center rounded-md border border-ink/50 font-mono text-[11px] text-ink">
                step {i}
              </li>
            ))}
          </ol>
        </>
      ),
    },
    {
      spec: { kf: 2, focus: [1, 2, 3, 4] },
      content: (
        <>
          <BeatText title="Answers that cite, and a filter that checks">
            Groq Llama 3.3 70B streams the answer over SSE with citation markers. A citation that matches no retrieved
            chunk is struck out: the hallucination filter at work.
          </BeatText>
          <p className="mt-4 flex gap-1.5 font-mono text-[12px]">
            {["[1]", "[2]", "[3]"].map((c) => (
              <span key={c} className="rounded border border-accent/60 px-1.5 py-0.5 text-accent">
                {c}
              </span>
            ))}
            <span className="rounded border border-line px-1.5 py-0.5 text-quiet line-through">[4]</span>
          </p>
        </>
      ),
    },
    {
      spec: { kf: 2 },
      content: (
        <BeatText title="Cost, tokens and latency, live">
          Every answer is metered as it streams, with live cost, token and latency tracking. Redis handles caching and
          rate limiting, with guardrails and an evaluation framework around the model.
        </BeatText>
      ),
    },
    { spec: { kf: 2 }, content: <ProofBeat project={p} /> },
  ];
}

function stageSyncBeats(p: Project): Beat[] {
  return [
    {
      spec: { focus: [1] },
      content: (
        <BeatText title="A week, block by block">
          Productions, casting, auditions, schedules and venues in one Flutter app. Rehearsals fill the week as they
          are booked.
        </BeatText>
      ),
    },
    {
      spec: { focus: [2] },
      content: (
        <>
          <BeatText title="Two rehearsals, one actor">
            Two bookings for the same cast member overlap, and the overlap shows up as a conflict: the app is built
            for conflict-free coordination.
          </BeatText>
          <Panel className="mt-3 border-accent/40" label="conflict">
            <p className="font-mono text-[12px] text-ink">Same actor · overlapping rehearsals</p>
          </Panel>
        </>
      ),
    },
    {
      spec: {},
      content: (
        <BeatText title="Edit on one phone, see it on the other">
          Cloud Firestore real-time listeners push every change to every device at once.
        </BeatText>
      ),
    },
    {
      spec: {},
      content: (
        <BeatText title="Who can read and write what">
          Two roles, director and cast member, and Firestore security rules that decide what each can read and write.
        </BeatText>
      ),
    },
    {
      spec: {},
      content: (
        <ProofBeat project={p} />
      ),
    },
  ];
}

function stucartBeats(p: Project): Beat[] {
  const pages = ["Catalog", "Product", "Cart", "Wishlist", "Sell", "Auth"];
  return [
    {
      spec: { kf: 1, focus: range(1, 6) },
      content: (
        <BeatText title="Built for campus">
          A peer-to-peer marketplace for students. I built the storefront the products land in.
        </BeatText>
      ),
    },
    {
      spec: { kf: 1 },
      content: (
        <>
          <BeatText title="Eleven of fourteen storefront pages">In Next.js 16 and TypeScript.</BeatText>
          <ul data-stagger className="mt-4 flex flex-wrap gap-1.5">
            {pages.map((pg) => (
              <li key={pg} className="rounded-md border border-line bg-raised px-3 py-2 text-sm text-ink">
                {pg}
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      spec: { kf: 1 },
      content: (
        <>
          <BeatText title="A 25-component UI library">
            Forms, filters, gallery, cart and navigation, reused across teammates&apos; pages.
          </BeatText>
          <ul data-stagger aria-hidden="true" className="mt-4 grid grid-cols-10 gap-1">
            {range(0, 24).map((i) => (
              <li key={i} className="h-5 rounded-[3px] border border-ink/40" />
            ))}
          </ul>
        </>
      ),
    },
    {
      spec: { kf: 1 },
      content: (
        <ProofBeat project={p} />
      ),
    },
  ];
}

const builders: Record<string, (p: Project) => Beat[]> = {
  "codebase-memory-engine": cmeBeats,
  commercepulse: commercePulseBeats,
  tasklane: tasklaneBeats,
  georecon: geoReconBeats,
  landsync: landSyncBeats,
  documind: docuMindBeats,
  stagesync: stageSyncBeats,
  stucart: stucartBeats,
};

export const beatsFor = (p: Project): Beat[] => builders[p.slug](p);
