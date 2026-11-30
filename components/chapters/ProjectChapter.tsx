"use client";

import Chapter, { type Beat } from "@/components/Chapter";
import type { Project } from "@/content/projects";
import { ChapterHeader } from "./parts";
import IslandLabels from "./IslandLabels";

const FLIGHT = "M -20 70 C 160 20, 300 120, 480 60 S 760 18, 1020 80";

/** GeoRecon's stage: the flight path draws across the screen, then a map grid fades in under the cloud. */
function GeoStage() {
  return (
    <svg viewBox="0 0 1000 600" preserveAspectRatio="none" className="absolute inset-0 hidden h-full w-full md:block" aria-hidden="true">
      <g data-grid opacity="0">
        {Array.from({ length: 11 }, (_, i) => (
          <line key={`v${i}`} x1={i * 100} y1="0" x2={i * 100} y2="600" stroke="#2a2a2c" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 100} x2="1000" y2={i * 100} stroke="#2a2a2c" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <path data-flight d={FLIGHT} fill="none" stroke="#ff6a3d" strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" pathLength={1} />
      <circle data-drone r="5" fill="#ff6a3d" opacity="0" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function ProjectChapter({
  project,
  order,
  beats,
  sample,
}: {
  project: Project;
  order: number;
  beats: Beat[];
  sample?: string;
}) {
  const geo = project.slug === "georecon";
  return (
    <Chapter
      id={project.slug}
      order={order}
      shapes={project.shapes}
      side={project.side}
      height={project.height}
      header={<ChapterHeader project={project} sample={sample} />}
      beats={beats}
      track={geo}
      stage={geo ? <GeoStage /> : project.slug === "codebase-memory-engine" ? <IslandLabels /> : undefined}
      timeline={
        geo
          ? (tl, q) => {
              if (!window.matchMedia("(min-width: 768px)").matches) return; // the stage is hidden on phones
              const path = q("[data-flight]")[0] as SVGPathElement;
              const drone = q("[data-drone]")[0] as SVGCircleElement;
              let len = 0;
              let box = { x: 0, width: 1 };
              try {
                len = path.getTotalLength();
                box = path.getBBox();
              } catch {
                return;
              }
              const o = { t: 0 };
              // The dashed path is revealed left to right with a clip, and the drone dot rides its leading edge.
              tl.fromTo(path, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0);
              tl.fromTo(
                o,
                { t: 0 },
                {
                  t: 1,
                  duration: 0.85,
                  ease: "none",
                  onUpdate: () => {
                    const pt = path.getPointAtLength(o.t * len);
                    drone.setAttribute("cx", String(pt.x));
                    drone.setAttribute("cy", String(pt.y));
                    const edge = Math.min(1, Math.max(0, (pt.x - box.x) / box.width));
                    path.style.clipPath = `inset(0 ${(1 - edge) * 100}% 0 0)`;
                  },
                },
                0.05,
              );
              tl.fromTo(drone, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.05);
              tl.to([path, drone], { opacity: 0.25, duration: 0.3 }, 1.2);
              tl.fromTo(q("[data-grid]"), { opacity: 0 }, { opacity: 0.6, duration: 0.4 }, 3.1);
            }
          : undefined
      }
    />
  );
}
