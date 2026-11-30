"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import ShapeSection from "./ShapeSection";
import { dots } from "@/lib/dots/store";
import { site } from "@/content/site";

gsap.registerPlugin(ScrollTrigger, useGSAP);

function PuneTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: site.timezone });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular">{time ? `${time} in Pune` : "Pune, India"}</span>;
}

/** Goodbye: the starfield gathers back into Dig, smaller, beside a sign-off. Pulling past the end drifts the dots apart. */
export default function Footer() {
  const inner = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    // Reveals from under the page: the content rises out of a lower offset as the footer arrives.
    gsap.fromTo(
      inner.current,
      { yPercent: -28, opacity: 0.2 },
      { yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: inner.current, start: "top bottom", end: "bottom bottom", scrub: true } },
    );
  });

  // Overscroll at the very bottom (wheel or touch) pushes the dots apart; they drift back when it stops.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const atEnd = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    let touchY = 0;
    const push = (d: number) => {
      if (d > 0 && atEnd()) dots.spread = Math.min(0.9, dots.spread + d * 0.0008);
    };
    const wheel = (e: WheelEvent) => push(e.deltaY);
    const tstart = (e: TouchEvent) => (touchY = e.touches[0].clientY);
    const tmove = (e: TouchEvent) => {
      push((touchY - e.touches[0].clientY) * 0.6);
      touchY = e.touches[0].clientY;
    };
    const relax = () => {
      if (dots.spread > 0.001) dots.spread *= 0.985;
      else dots.spread = 0;
    };
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchstart", tstart, { passive: true });
    window.addEventListener("touchmove", tmove, { passive: true });
    gsap.ticker.add(relax);
    return () => {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", tstart);
      window.removeEventListener("touchmove", tmove);
      gsap.ticker.remove(relax);
      dots.spread = 0;
    };
  }, []);

  return (
    <ShapeSection
      as="footer"
      id="goodbye"
      order={10}
      shape="hero"
      slot="footer"
      start="top 70%"
      end="top 5%"
      labelledBy="goodbye-title"
      className="overflow-hidden"
    >
      <div ref={inner} className="flex min-h-svh flex-col justify-end px-5 pb-28 md:justify-center md:px-[6vw] md:pb-0">
        <div className="max-w-[30rem] pt-[48svh] md:pt-0">
          <h2 id="goodbye-title" className="text-[clamp(2.25rem,5vw,4.5rem)] leading-[0.95] font-semibold tracking-[-0.035em]">
            Thanks for scrolling.
          </h2>
          <p className="mt-5 text-lg text-quiet">
            That&apos;s me, rebuilt from 24,000 dots one more time. If something here is useful to you, my inbox is open.
          </p>
          <p className="mt-10 text-ink/90">Off the keyboard: {site.offKeyboard.charAt(0).toLowerCase() + site.offKeyboard.slice(1)}</p>
          <p className="mt-8 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-quiet">
            <PuneTime />
            <span aria-hidden="true">·</span>
            <span>
              Built with Next.js, Three.js and 24,000 dots ·{" "}
              <Link href="/colophon" className="text-ink underline decoration-line underline-offset-4 hover:decoration-accent">
                colophon
              </Link>
            </span>
          </p>
        </div>
      </div>
    </ShapeSection>
  );
}
