"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { registerChapter, unregisterChapter, view } from "@/lib/dots/store";
import { fillThen, settle } from "@/lib/dots/transition";
import { ShapeFallback } from "@/components/Chapter";
import { Actions, Chips } from "@/components/chapters/parts";
import type { Project } from "@/content/projects";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Case-study header: the project's shape lives in the header slot and dims as the reading starts. */
export default function WorkHeader({ project }: { project: Project }) {
  const root = useRef<HTMLElement>(null);
  const router = useRouter();
  const shape = project.shapes[project.shapes.length - 1];

  useGSAP(
    () => {
      const rec = registerChapter({ id: `work-${project.slug}`, order: 0, shapes: [shape], slot: "header", entry: 1 });
      ScrollTrigger.create({
        trigger: root.current,
        start: "bottom 85%",
        end: "bottom 30%",
        scrub: true,
        onUpdate: (s) => (view.dim = s.progress),
      });
      return () => {
        unregisterChapter(rec);
        view.dim = 0;
      };
    },
    { scope: root },
  );

  // Not inside useGSAP: reverting that context on unmount would restore view.over to 1.
  useEffect(() => {
    view.dim = 0;
    settle();
  }, []);

  const back = () => {
    gsap.to(root.current!.querySelector("[data-header-text]"), { autoAlpha: 0, x: -32, duration: 0.45, ease: "power2.in" });
    fillThen(() => router.push(`/#${project.slug}`));
  };

  return (
    <header ref={root} className="relative flex min-h-svh items-end md:items-center">
      <ShapeFallback id={shape} side="right" />
      <div data-header-text className="relative z-10 w-full px-5 pt-[46svh] pb-16 md:max-w-[44rem] md:px-[6vw] md:pt-24">
        <button
          type="button"
          onClick={back}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-quiet transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to the chapter
        </button>
        <h1 className="mt-6 text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance">
          {project.name}
        </h1>
        <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-quiet">
          <span className="text-accent tabular">{project.number}</span>
          <span aria-hidden="true">·</span>
          <span>{project.tag}</span>
          {project.team && project.tag !== "Team project" ? (
            <>
              <span aria-hidden="true">·</span>
              <span>team project</span>
            </>
          ) : null}
        </p>
        <p className="mt-5 max-w-[38rem] text-lg leading-relaxed text-ink/90 text-pretty">{project.oneLine}</p>
        {project.role ? (
          <p className="mt-3 max-w-[38rem] text-sm leading-relaxed text-quiet text-pretty">{project.role}</p>
        ) : null}
        <Chips items={project.stack} className="mt-6" />
        <Actions project={project} caseStudy={false} />
      </div>
    </header>
  );
}
