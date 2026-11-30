"use client";

import { Fragment, useRef } from "react";
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { dots, registerChapter, unregisterChapter } from "@/lib/dots/store";
import { ShapeFallback } from "./Chapter";
import { site } from "@/content/site";

gsap.registerPlugin(SplitText, useGSAP);

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const counter = useRef<HTMLParagraphElement>(null);

  useGSAP(
    () => {
      const rec = registerChapter({ id: "hero", order: 0, shapes: ["hero"], slot: "hero", entry: 1 });
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const sub = root.current!.querySelector("[data-hero-sub]")!;
      const split = SplitText.create(sub, { type: "words", aria: "none" });
      // Transform only: the line is painted from the first frame (it can be the LCP element on phones).
      if (!reduce) gsap.from(split.words, { yPercent: 60, duration: 0.7, ease: "power3.out", stagger: 0.035, delay: 0.3 });

      // The counter reads the store from GSAP's ticker: no React state per frame.
      const el = counter.current!;
      const fmt = (n: number) => n.toLocaleString("en-US");
      let done = false;
      const tick = () => {
        if (!dots.webgl) {
          el.textContent = "";
          return;
        }
        if (done) return;
        const a = dots.assemble;
        if (a >= 1) {
          el.innerHTML = `<b>${fmt(dots.count)}</b> points, rebuilt from a photo`;
          done = true;
        } else {
          el.innerHTML = `Reconstructing · <b>${fmt(Math.round(dots.count * Math.pow(a, 0.7)))}</b> points`;
        }
      };
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        split.revert();
        unregisterChapter(rec);
      };
    },
    { scope: root },
  );

  const words = site.name.split(" ");
  return (
    <section ref={root} id="top" className="relative flex h-svh items-end md:items-center">
      <ShapeFallback id="hero" side="hero" />
      <div className="relative z-10 w-full px-6 pb-[12svh] md:max-w-[46rem] md:px-[7vw] md:pb-0">
        <h1 className="text-[clamp(3.25rem,9vw,8rem)] leading-[0.9] font-semibold tracking-[-0.035em]">
          {words.map((w, i) => (
            <Fragment key={w}>
              <span className="hero-word inline-block" style={{ animationDelay: `${0.12 + i * 0.09}s` }}>
                {w}
              </span>
              {i < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </h1>
        <p data-hero-sub className="mt-6 max-w-[26rem] text-lg leading-relaxed text-quiet text-pretty">
          {site.heroLine}
        </p>
        <p className="mt-10 font-mono text-xs text-quiet">
          <span className="[@media(hover:none)]:hidden">Move your mouse over the dots</span>
          <span className="hidden [@media(hover:none)]:inline">Drag across the dots</span>
          <span aria-hidden="true"> · scroll ↓</span>
        </p>
      </div>
      <p
        ref={counter}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 left-6 z-10 font-mono text-[11px] tracking-wide text-quiet md:left-[7vw] [&_b]:font-medium [&_b]:text-ink"
      />
    </section>
  );
}
