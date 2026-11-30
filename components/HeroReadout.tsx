"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { dots } from "@/lib/dots/store";
import { getShape } from "@/lib/dots/shapes";
import { formatCount } from "@/lib/format";

gsap.registerPlugin(useGSAP);

const f = (v: number) => (v >= 0 ? " " : "") + v.toFixed(2);

/**
 * A live point-cloud readout beside the hero figure: the cursor's position on the cloud (x/y from the projected
 * mouse, z from the nearest point of the portrait). Reads the store from GSAP's ticker; no React renders.
 */
export default function HeroReadout() {
  const root = useRef<HTMLDivElement>(null);
  const xyz = useRef<HTMLSpanElement>(null);
  const pts = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    let lastT = -1;
    let shown = -1;
    const tick = () => {
      const el = root.current!;
      const p = dots.pointer;
      const now = performance.now();
      const live = dots.webgl && dots.assembled && dots.fromId === "hero" && dots.toId === "hero" && now - p.t < 2500 && p.x !== 9;
      // Idle: the values fade to quiet ink (colour, not opacity, so the text keeps AA contrast).
      const state = !dots.webgl ? 0 : live ? 2 : 1;
      if (state !== shown) {
        shown = state;
        el.style.opacity = state ? "1" : "0";
        el.toggleAttribute("data-idle", state === 1);
      }
      const n = formatCount(dots.count);
      if (pts.current!.textContent !== n) pts.current!.textContent = n;
      if (!live || p.t === lastT) return;
      lastT = p.t;
      // Back into the portrait's own coordinates (undo the slot's offset and scale; the turn is a few degrees).
      const x = (p.x - dots.offset.x) / dots.scale;
      const y = (p.y - dots.offset.y) / dots.scale;
      const hero = getShape("hero");
      let z = 0;
      let best = 0.0025; // within ~0.05 units, otherwise the cursor is off the figure
      if (hero) {
        const pos = hero.positions;
        for (let i = 0; i < hero.count; i++) {
          const dx = pos[i * 3] - x;
          const dy = pos[i * 3 + 1] - y;
          const d = dx * dx + dy * dy;
          if (d < best) {
            best = d;
            z = pos[i * 3 + 2];
          }
        }
      }
      xyz.current!.textContent = best < 0.0025 ? `x${f(x)}  y${f(y)}  z${f(z)}` : `x${f(x)}  y${f(y)}  z  —`;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  });

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="group pointer-events-none absolute top-[max(4rem,8%)] left-[37%] z-10 hidden font-mono text-[11px] leading-[1.9] text-quiet opacity-0 transition-opacity duration-700 md:block"
    >
      <p>
        points <span ref={pts} className="text-ink transition-colors duration-700 group-data-[idle]:text-quiet">24,000</span>
      </p>
      <p className="whitespace-pre">
        cursor <span ref={xyz} className="text-ink transition-colors duration-700 group-data-[idle]:text-quiet">x —  y —  z —</span>
      </p>
      <p>
        depth model <span className="text-ink transition-colors duration-700 group-data-[idle]:text-quiet">Depth Anything V2</span>
      </p>
    </div>
  );
}
