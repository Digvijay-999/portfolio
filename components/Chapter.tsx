"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/format";
import { shapePng, type ShapeId } from "@/lib/dots/shapes";
import { maskOf, registerChapter, unregisterChapter, type ChapterRec, type SlotName } from "@/lib/dots/store";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type BeatSpec = {
  /** Groups to light (flag bits 3-7). */
  focus?: readonly number[];
  /** Keyframe index into the chapter's shapes (fractions allowed). Defaults to the previous beat's. */
  kf?: number;
};

export type Beat = { spec: BeatSpec; content: ReactNode; label?: string };

export type ChapterProps = {
  id: string;
  order: number;
  shapes: ShapeId[];
  /** Where the dots sit; the text takes the other side. */
  side: "left" | "right";
  /** Scroll length in vh (flagships ~400, others ~280; phones are capped at 250). */
  height?: number;
  header: ReactNode;
  beats: Beat[];
  /** Beats slide sideways on a pinned horizontal track instead of fading in place. */
  track?: boolean;
  /** A full-stage layer behind the text (e.g. GeoRecon's flight path). */
  stage?: ReactNode;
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
 *
 * Inside a beat, these attributes are scrubbed by the same timeline, so everything plays backwards too:
 *   data-type          the text types in            data-count="n" [data-decimals]  counts up to n
 *   data-stagger       children appear in order     data-light   children light up in order
 */
export default function Chapter({
  id,
  order,
  shapes,
  side,
  height = 280,
  header,
  beats,
  track = false,
  stage,
  timeline,
  className,
}: ChapterProps) {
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
        { opacity: 0, y: dy(28) },
        { opacity: 1, y: 0, duration: 0.12, ease: "power2.out" },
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
      // The dock shrinks to icons while this chapter's last (proof/CTA) beat shows; written only on change.
      const html = document.documentElement;
      const setCompact = (on: boolean) => {
        if (on && html.dataset.dockCompact !== id) html.dataset.dockCompact = id;
        else if (!on && html.dataset.dockCompact === id) delete html.dataset.dockCompact;
      };
      const apply = (p: number) => {
        const b = Math.min(p * n, n - 1e-6);
        const i = Math.floor(b);
        const local = b - i;
        const prevKf = i ? kfs[i - 1] : 0; // beat 0 starts from the entry shape
        rec.kf = prevKf + (kfs[i] - prevKf) * smooth(0, 0.45, local);
        const mask = masks[i];
        const keep = i < n - 1 && masks[i + 1] === mask;
        const keptFromPrev = i > 0 && masks[i - 1] === mask;
        setCompact(i === n - 1 && p > 0 && p < 1);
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
          onToggle: (s) => !s.isActive && setCompact(false),
        },
      });
      tl.to({}, { duration: n }, 0);

      const row = q("[data-beats]")[0];
      q("[data-beat]").forEach((node, i) => {
        if (track) {
          if (i > 0) tl.to(row, { xPercent: -100 * i, duration: 0.32, ease: "power2.inOut" }, i - 0.16);
          tl.fromTo(node, { opacity: 0, pointerEvents: "none" }, { opacity: 1, pointerEvents: "auto", duration: 0.2 }, Math.max(i - 0.1, 0));
          if (i < n - 1) tl.to(node, { opacity: 0, pointerEvents: "none", duration: 0.2 }, i + 0.86);
        } else {
          // Opacity only (never visibility), so every beat stays in the accessibility tree; hidden beats
          // don't take clicks meant for the visible one stacked in the same grid cell.
          tl.fromTo(
            node,
            { opacity: 0, y: dy(24), pointerEvents: "none" },
            { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.18 },
            i === 0 ? 0 : i + 0.02,
          );
          if (i < n - 1)
            tl.to(node, { opacity: 0, y: dy(-18), pointerEvents: "none", duration: 0.14, ease: "power2.in" }, i + 0.86);
        }

        node.querySelectorAll<HTMLElement>("[data-type]").forEach((t) => {
          const full = t.textContent ?? "";
          if (reduce || !full) return;
          const o = { n: 0 };
          t.textContent = ""; // the tween's start state; screen readers get the full text from a sibling
          tl.fromTo(
            o,
            { n: 0 },
            { n: full.length, duration: 0.42, ease: "none", onUpdate: () => (t.textContent = full.slice(0, Math.round(o.n))) },
            i + 0.08,
          );
        });
        node.querySelectorAll<HTMLElement>("[data-count]").forEach((c) => {
          const to = Number(c.dataset.count);
          const dec = Number(c.dataset.decimals ?? 0);
          if (reduce || !Number.isFinite(to)) return;
          const o = { v: 0 };
          c.textContent = formatCount(0, dec);
          tl.fromTo(
            o,
            { v: 0 },
            { v: to, duration: 0.45, ease: "power2.out", onUpdate: () => (c.textContent = formatCount(o.v, dec)) },
            i + 0.1,
          );
        });
        node.querySelectorAll<HTMLElement>("[data-stagger]").forEach((list) => {
          const kids = Array.from(list.children);
          if (!kids.length) return;
          tl.fromTo(
            kids,
            { opacity: 0, y: dy(8) },
            { opacity: 1, y: 0, duration: 0.12, stagger: 0.5 / kids.length },
            i + 0.14,
          );
        });
        node.querySelectorAll<HTMLElement>("[data-light]").forEach((list) => {
          const kids = Array.from(list.children);
          if (!kids.length) return;
          tl.fromTo(kids, { opacity: 0.28 }, { opacity: 1, duration: 0.1, stagger: 0.55 / kids.length }, i + 0.12);
        });
      });

      q("[data-tick]").forEach((tick, i) => {
        tl.fromTo(tick, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: "none" }, i);
      });
      timeline?.(tl, q);

      // Keyboard users: focusing a control inside a beat scrolls to that beat so it is the one showing.
      const onFocus = (e: FocusEvent) => {
        const beat = (e.target as Element).closest?.("[data-beat]");
        const st = tl.scrollTrigger;
        if (!beat || !st) return;
        const i = Number((beat as HTMLElement).dataset.beat);
        const target = st.start + ((i + 0.5) / n) * (st.end - st.start);
        if (Math.abs(window.scrollY - target) > ((st.end - st.start) / n) * 0.5) window.scrollTo({ top: target });
      };
      el.addEventListener("focusin", onFocus);

      return () => {
        setCompact(false);
        el.removeEventListener("focusin", onFocus);
        unregisterChapter(rec);
      };
    },
    { scope: root, dependencies: [] },
  );

  const textSide = side === "left" ? "md:justify-end" : "md:justify-start";
  return (
    <section
      ref={root}
      id={id}
      data-chapter={id}
      aria-labelledby={`${id}-title`}
      className={cn("chapter relative", className)}
      style={{ ["--ch-h" as string]: `${height}vh` }}
    >
      <div className="sticky top-0 flex h-svh w-full overflow-hidden">
        <ShapeFallback id={shapes[0]} side={side} />
        {stage ? <div className="pointer-events-none absolute inset-0 z-0">{stage}</div> : null}
        <div
          className={cn(
            "relative z-10 flex w-full items-end justify-center px-5 pt-6 pb-[var(--dock-safe)] md:items-center md:px-[6vw]",
            textSide,
          )}
        >
          <div className="chapter-text w-full max-w-[34rem] md:w-[min(34rem,42vw)]">
            <div data-chapter-header>{header}</div>
            <div aria-hidden="true" className="mt-5 flex gap-1 md:mt-7">
              {beats.map((_, i) => (
                <span key={i} className="relative h-px flex-1 overflow-hidden bg-line">
                  <span data-tick className="absolute inset-0 origin-left scale-x-0 bg-ink/70" />
                </span>
              ))}
            </div>
            <div className={cn("mt-4 md:mt-6", track ? "overflow-clip" : "")}>
              <div data-beats className={track ? "flex" : "grid"}>
                {beats.map((b, i) => (
                  <div
                    key={i}
                    data-beat={i}
                    className={track ? "w-full shrink-0 pr-6" : "col-start-1 row-start-1"}
                  >
                    {b.content}
                  </div>
                ))}
              </div>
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
