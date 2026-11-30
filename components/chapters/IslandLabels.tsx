"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { dots, view } from "@/lib/dots/store";
import cme from "@/public/data/cme.json";

gsap.registerPlugin(useGSAP);

const F = 1 / Math.tan((17.5 * Math.PI) / 180); // the canvas camera: fov 35, shapes at z = -3.2
const shift = { start: "translate(0, -50%)", end: "translate(-100%, -50%)", middle: "translate(-50%, -50%)" } as const;

/**
 * Names of Codebase Memory Engine's islands, pinned to the canvas: each frame projects the island's anchor
 * (written by scripts/shapes/cme.py) with the same rotation, scale, offset and perspective as the shader.
 */
export default function IslandLabels() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const els = Array.from(root.current!.children) as HTMLElement[];
      let shown = -1;
      const widths: number[] = [];
      const tick = () => {
        const on = dots.fromId === "cme" && dots.toId === "cme" && dots.mode === "inplace" && view.over < 0.01;
        if (+on !== shown) {
          shown = +on;
          root.current!.style.opacity = on ? "1" : "0";
        }
        if (!on) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const cy = Math.cos(dots.rot.x), sy = Math.sin(dots.rot.x), cx = Math.cos(dots.rot.y), sx = Math.sin(dots.rot.y);
        cme.islands.forEach((isl, i) => {
          // yaw then pitch, as in the vertex shader (z = 0 at the anchor)
          const x1 = cy * isl.x;
          const z1 = -sy * isl.x;
          const y2 = cx * isl.y - sx * z1;
          const z2 = sx * isl.y + cx * z1;
          const px = x1 * dots.scale + dots.offset.x;
          const py = y2 * dots.scale + dots.offset.y;
          const depth = 3.2 - z2 * dots.scale;
          const sxp = ((F * h) / w) * (px / depth);
          const syp = F * (py / depth);
          const top = ((1 - syp) / 2) * h;
          // Phones: the text sits under the shape, so a label low enough to reach it is hidden.
          els[i].style.visibility = w / h < 0.95 && top > h * 0.32 ? "hidden" : "visible";
          // Keep every label inside the screen: measure once, then clamp the anchor for its alignment.
          const lw = (widths[i] ||= els[i].offsetWidth);
          const a = isl.align;
          const minL = a === "start" ? 6 : a === "end" ? lw + 6 : lw / 2 + 6;
          const maxL = a === "start" ? w - lw - 6 : a === "end" ? w - 6 : w - lw / 2 - 6;
          els[i].style.left = `${Math.min(Math.max(((sxp + 1) / 2) * w, minL), maxL)}px`;
          els[i].style.top = `${top}px`;
        });
      };
      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    },
    { scope: root },
  );

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500">
      {cme.islands.map((isl) => (
        <span
          key={isl.name}
          className="absolute font-mono text-[10px] whitespace-nowrap text-quiet md:text-[11px]"
          style={{ transform: shift[isl.align as keyof typeof shift] }}
        >
          {isl.name}
        </span>
      ))}
    </div>
  );
}
