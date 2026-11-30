"use client";

import { Fragment, useRef } from "react";
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { dots, registerChapter, unregisterChapter } from "@/lib/dots/store";
import { ShapeFallback } from "./Chapter";
import { site } from "@/content/site";
import { projects } from "@/content/projects";
import { useGoTo } from "./nav/useGoTo";
import { usePuneTime } from "./usePuneTime";
import Magnetic from "./Magnetic";
import HeroReadout from "./HeroReadout";

gsap.registerPlugin(SplitText, useGSAP);

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const goTo = useGoTo();
  const time = usePuneTime();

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
  const chip = "rounded-full border border-line px-2.5 py-1 font-mono text-[11px] leading-none text-ink/80";
  return (
    <section ref={root} id="top" className="relative flex h-svh items-end md:items-center">
      <ShapeFallback id="hero" side="hero" />
      <HeroReadout />
      <div className="relative z-10 w-full px-6 pb-[var(--dock-safe)] md:max-w-[46rem] md:px-[7vw] md:pb-0">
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
        <p data-hero-sub className="mt-4 font-mono text-sm tracking-[0.08em] text-quiet uppercase md:mt-6">
          {site.heroLine}
        </p>
        <ul className="mt-5 flex flex-wrap gap-1.5 md:mt-7" aria-label="Credentials">
          {site.heroCredentials.map((c) => (
            <li key={c} className={chip}>
              {c}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-2 md:mt-8">
          <Magnetic>
            <a
              href={`#${projects[0].slug}`}
              onClick={(e) => {
                e.preventDefault();
                goTo(`#${projects[0].slug}`);
              }}
              className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-medium text-bg transition-colors hover:bg-accent"
            >
              See the work
            </a>
          </Magnetic>
          <Magnetic>
            <a
              href={site.links.resume}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center rounded-full border border-line px-5 text-sm text-ink transition-colors hover:border-quiet"
            >
              Resume
            </a>
          </Magnetic>
        </div>
        <nav aria-label="Featured projects" className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-[11px] text-quiet md:mt-10">
          <span>Featured</span>
          {projects
            .filter((p) => p.flagship)
            .map((p) => (
              <a
                key={p.slug}
                href={`#${p.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  goTo(`#${p.slug}`);
                }}
                className="text-ink/85 underline decoration-line underline-offset-4 hover:text-ink hover:decoration-accent"
              >
                <span className="text-accent">{p.number}</span> {p.name}
              </a>
            ))}
        </nav>
      </div>
      <p className="pointer-events-none absolute bottom-[var(--dock-safe)] left-6 z-10 hidden gap-x-2 font-mono text-[11px] tracking-wide text-quiet md:left-[7vw] md:flex">
        <span ref={counter} aria-hidden="true" className="[&_b]:font-medium [&_b]:text-ink" />
        <span aria-hidden="true">·</span>
        <span className="tabular">Pune, India{time ? ` · ${time} IST` : ""}</span>
      </p>
    </section>
  );
}
