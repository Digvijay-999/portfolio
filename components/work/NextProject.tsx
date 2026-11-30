"use client";

import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Chapter from "@/components/Chapter";
import TransitionLink from "./TransitionLink";
import { view } from "@/lib/dots/store";
import type { Project } from "@/content/projects";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** The next project previews at the bottom: the header shape morphs into the next one as you arrive. */
export default function NextProject({ project, from }: { project: Project; from: Project }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      // Undim the cloud as the preview comes into view.
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "top 70%",
        scrub: true,
        onUpdate: (s) => (view.dim = 1 - s.progress),
      });
    },
    { scope: root },
  );

  return (
    <div ref={root}>
      <Chapter
        id={`next-${from.slug}`}
        order={1}
        shapes={[project.shapes[0]]}
        side={from.side === "left" ? "right" : "left"}
        height={170}
        beats={[]}
        header={
          <div>
            <p className="font-mono text-xs text-quiet">Next project</p>
            <h2 className="mt-3 text-[clamp(2rem,3.9vw,3.5rem)] leading-[0.98] font-semibold tracking-[-0.03em]">
              {project.name}
            </h2>
            <p className="mt-4 max-w-[32rem] text-quiet text-pretty">{project.oneLine}</p>
            <TransitionLink
              href={`/work/${project.slug}`}
              hide={`#next-${from.slug} .chapter-text`}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-bg transition-colors hover:bg-accent"
            >
              Open the case study
              <ArrowRight className="size-4" aria-hidden="true" />
            </TransitionLink>
          </div>
        }
      />
    </div>
  );
}
