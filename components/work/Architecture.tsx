"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Step = { name: string; note?: string };

/** The README's pipeline as a diagram that draws itself as you scroll: the spine draws, each stage lights. */
export default function Architecture({ steps }: { steps: Step[] }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root.current, start: "top 75%", end: "bottom 55%", scrub: true },
      });
      tl.fromTo(q("[data-spine]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1 }, 0);
      q("[data-step]").forEach((el, i) => {
        // Only the marker lights; the text stays full contrast.
        tl.fromTo(el.querySelector("[data-dot]"), { opacity: 0.2, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.12 }, (i / Math.max(steps.length - 1, 1)) * 0.88);
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative my-8">
      <svg aria-hidden="true" className="absolute top-3 bottom-3 left-[7px] h-[calc(100%-1.5rem)] w-px overflow-visible" preserveAspectRatio="none" viewBox="0 0 1 100">
        <line x1="0.5" y1="0" x2="0.5" y2="100" stroke="#2a2a2c" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line data-spine x1="0.5" y1="0" x2="0.5" y2="100" stroke="#ff6a3d" strokeWidth="1.5" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray="1 1" />
      </svg>
      <ol className="relative space-y-5">
        {steps.map((s, i) => (
          <li key={s.name} data-step className="flex items-start gap-4">
            <span className="mt-1 grid size-[15px] shrink-0 place-items-center rounded-full border border-accent bg-bg">
              <span data-dot className="size-[5px] rounded-full bg-accent" />
            </span>
            <span className="min-w-0">
              <span className="font-mono text-[11px] text-quiet tabular">{String(i + 1).padStart(2, "0")}</span>{" "}
              <span className="font-medium text-ink">{s.name}</span>
              {s.note ? <span className="block text-sm text-quiet">{s.note}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
