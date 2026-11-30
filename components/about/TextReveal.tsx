"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Sentences that brighten word by word as you scroll (scrubbed, so they dim again on the way back). */
export default function TextReveal({ sentences }: { sentences: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      gsap.fromTo(
        gsap.utils.toArray<HTMLElement>("[data-word]", root.current),
        // Colour, not opacity: the dim state is still quiet ink (#8d8b85), which passes AA contrast.
        { color: "#8d8b85" },
        {
          color: "#ecebe6",
          ease: "none",
          stagger: 0.1,
          scrollTrigger: { trigger: root.current, start: "top 78%", end: "bottom 45%", scrub: true },
        },
      );
    },
    { scope: root },
  );
  return (
    <div ref={root} className="max-w-[58rem]">
      {sentences.map((s) => (
        <p key={s} className="text-[clamp(1.6rem,3.6vw,3.25rem)] leading-[1.12] font-medium tracking-[-0.025em] text-balance">
          {s.split(" ").map((w, i) => (
            <span key={i} data-word className="inline">
              {w}{" "}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
