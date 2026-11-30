"use client";

import type { PointerEvent } from "react";

/** A decision card: the choice, the alternative, why. A soft spotlight follows the pointer (CSS only). */
export default function Decision({ choice, alternative, why }: { choice: string; alternative: string; why: string }) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <div
      onPointerMove={move}
      className="group relative my-4 overflow-hidden rounded-xl border border-line bg-raised p-5 transition-colors hover:border-quiet/50 md:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: "radial-gradient(260px circle at var(--x, 50%) var(--y, 50%), rgba(255,106,61,0.09), transparent 70%)" }}
      />
      <dl className="relative grid gap-3 md:grid-cols-[6.5rem_1fr] md:gap-x-5">
        <dt className="font-mono text-[11px] text-accent">Chose</dt>
        <dd className="font-medium text-ink">{choice}</dd>
        <dt className="font-mono text-[11px] text-quiet">Over</dt>
        <dd className="text-quiet">{alternative}</dd>
        <dt className="font-mono text-[11px] text-quiet">Why</dt>
        <dd className="text-sm leading-relaxed text-ink/90">{why}</dd>
      </dl>
    </div>
  );
}
