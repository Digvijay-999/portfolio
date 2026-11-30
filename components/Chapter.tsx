"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";
import { shapePng, type ShapeId } from "@/lib/dots/shapes";
import { maskOf, registerChapter, unregisterChapter, type ChapterRec, type SlotName } from "@/lib/dots/store";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type BeatSpec = {
  /** Groups to light (flag bits 3-7). */
  focus?: readonly number[];
  /** Keyframe index into the chapter's shapes (fractions allowed). Defaults to the previous beat's. */
  kf?: number;
};

export type ChapterProps = {
  id: string;
  order: number;
  shapes: ShapeId[];
  /** Where the dots sit; the text takes the other side. */
  side: "left" | "right";
  /** Scroll length in vh (flagships ~400, others ~280; phones are capped). */
  height?: number;
  header: ReactNode;
  beats: { spec: BeatSpec; content: ReactNode }[];
  /** Extra scrubbed tweens on the beats timeline; 1 unit of time = 1 beat. */
  timeline?: (tl: gsap.core.Timeline, q: (sel: string) => Element[]) => void;
  className?: string;
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * One chapter: a sticky stage plus beats. Two ScrollTriggers:
 * 1. entry, "top 75%" → "top -55%" (the prototype's top - 0.75vh → top + 0.55vh): shrink, morph, grow, settle;
 * 2. beats, from the end of the entry to the end of the pin: HTML beats, focus groups, in-place keyframes.
 */
export default function Chapter({ id, order, shapes, side, height = 280, header, beats, timeline, className }: ChapterProps) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const rec: ChapterRec = registerChapter({ id, order, shapes, slot: side });
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const dy = (v: number) => (reduce ? 0 : v);
      const q = gsap.utils.selector(el);

      // 1. Entry transition; the chapter header fades in during the settle.
      const entry = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top 75%",
          end: "top -55%",
          scrub: true,
          onUpdate: (s) => (rec.entry = s.progress),
          onRefresh: (s) => (rec.entry = s.progress),
        },
      });
      entry.to({}, { duration: 1 }, 0);
      entry.fromTo(
        q("[data-chapter-header]"),
        { autoAlpha: 0, y: dy(28) },
        { autoAlpha: 1, y: 0, duration: 0.12, ease: "power2.out" },
        0.86,
      );

      // 2. Beats.
      const n = beats.length;
      if (!n) return () => unregisterChapter(rec);
      const kfs: number[] = [];
      const masks: number[] = [];
      beats.forEach((b, i) => {
        kfs.push(b.spec.kf ?? (i ? kfs[i - 1] : 0));
        masks.push(maskOf(b.spec.focus ?? []));
      });
      const apply = (p: number) => {
        const b = Math.min(p * n, n - 1e-6);
        const i = Math.floor(b);
        const local = b - i;
        const prevKf = i ? kfs[i - 1] : kfs[0];
        rec.kf = prevKf + (kfs[i] - prevKf) * smooth(0, 0.45, local);
        const mask = masks[i];
        const keep = i < n - 1 && masks[i + 1] === mask;
        const keptFromPrev = i > 0 && masks[i - 1] === mask;
        rec.focusMask = mask;
        rec.focusAmount = mask
          ? (keptFromPrev ? 1 : smooth(0.02, 0.22, local)) * (keep || i === n - 1 ? 1 : 1 - smooth(0.82, 0.98, local))
          : 0;
      };

      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: {
          trigger: el,
          start: "top -55%",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (s) => apply(s.progress),
          onRefresh: (s) => apply(s.progress),
        },
      });
      tl.to({}, { duration: n }, 0);
      q("[data-beat]").forEach((node, i) => {
        tl.fromTo(node, { autoAlpha: 0, y: dy(24) }, { autoAlpha: 1, y: 0, duration: 0.18 }, i === 0 ? 0 : i + 0.02);
        if (i < n - 1) tl.to(node, { autoAlpha: 0, y: dy(-18), duration: 0.14, ease: "power2.in" }, i + 0.86);
      });
      timeline?.(tl, q);

      return () => unregisterChapter(rec);
    },
    { scope: root, dependencies: [] },
  );

  const textSide = side === "left" ? "md:justify-end" : "md:justify-start";
  return (
    <section
      ref={root}
      id={id}
      data-chapter={id}
      className={cn("chapter relative", className)}
      style={{ ["--ch-h" as string]: `${height}vh` }}
    >
      <div className="sticky top-0 flex h-svh w-full overflow-hidden">
        <ShapeFallback id={shapes[0]} side={side} />
        <div
          className={cn(
            "relative z-10 flex w-full items-end justify-center px-6 pb-[7svh] md:items-center md:px-[7vw] md:pb-0",
            textSide,
          )}
        >
          <div className="chapter-text w-full max-w-[30rem] md:w-[min(30rem,40vw)]">
            <div data-chapter-header>
              {header}
            </div>
            <div className="mt-6 grid">
              {beats.map((b, i) => (
                <div key={i} data-beat={i} className="col-start-1 row-start-1">
                  {b.content}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** No-WebGL fallback: a still of the shape where the dots would be. Hidden unless html.no-webgl. */
export function ShapeFallback({ id, side }: { id: ShapeId; side: SlotName }) {
  const pos =
    side === "left"
      ? "md:left-[4vw] md:right-auto"
      : side === "right" || side === "hero"
        ? "md:right-[4vw] md:left-auto"
        : "md:left-1/2 md:-translate-x-1/2";
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static fallback, sized by CSS
    <img
      src={shapePng(id)}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={cn(
        "shape-fallback pointer-events-none absolute top-[3svh] left-1/2 h-[46svh] w-auto -translate-x-1/2 md:top-1/2 md:h-[80svh] md:-translate-y-1/2 md:translate-x-0",
        pos,
      )}
    />
  );
}
