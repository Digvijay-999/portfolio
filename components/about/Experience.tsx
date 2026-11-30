"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { experience } from "@/content/site";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** A timeline whose line draws as you scroll; each entry lights as the line reaches it. */
export default function Experience() {
  const root = useRef<HTMLOListElement>(null);
  useGSAP(
    () => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root.current, start: "top 75%", end: "bottom 60%", scrub: true },
      });
      tl.fromTo("[data-line]", { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);
      gsap.utils.toArray<HTMLElement>("[data-entry]", root.current).forEach((el, i, all) => {
        tl.fromTo(el.querySelector("[data-dot]"), { backgroundColor: "#0a0a0b" }, { backgroundColor: "#ff6a3d", duration: 0.15 }, (i / all.length) * 0.9);
      });
    },
    { scope: root },
  );
  return (
    <ol ref={root} className="relative mt-10 space-y-10 pl-8">
      <span aria-hidden="true" className="absolute top-1 bottom-1 left-[5px] w-px bg-line" />
      <span data-line aria-hidden="true" className="absolute top-1 bottom-1 left-[5px] w-px origin-top bg-accent" />
      {experience.map((e) => (
        <li key={e.title} data-entry className="relative">
          <span data-dot aria-hidden="true" className="absolute top-1.5 -left-8 size-[11px] rounded-full border border-accent bg-bg" />
          {e.when ? <p className="font-mono text-xs text-quiet tabular">{e.when}</p> : null}
          <h3 className="mt-1 text-lg font-medium text-ink md:text-xl">
            {"href" in e && e.href ? (
              <a href={e.href} className="underline decoration-line underline-offset-4 hover:decoration-accent">
                {e.title}
              </a>
            ) : (
              e.title
            )}
          </h3>
          {e.body ? <p className="mt-1 max-w-[40rem] text-quiet">{e.body}</p> : null}
        </li>
      ))}
    </ol>
  );
}
