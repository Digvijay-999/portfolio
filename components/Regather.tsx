"use client";

import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { dots, registerChapter, unregisterChapter, view } from "@/lib/dots/store";

gsap.registerPlugin(useGSAP);

/** 404: the dots scatter, then slowly re-form into Digvijay. */
export default function Regather() {
  useGSAP(() => {
    const rec = registerChapter({ id: "not-found", order: 0, shapes: ["hero"], slot: "hero", entry: 1 });
    view.over = 0;
    view.dim = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) gsap.fromTo(dots, { spread: 2.4 }, { spread: 0, duration: 4, ease: "power3.inOut", delay: 0.4 });
    return () => {
      gsap.killTweensOf(dots);
      dots.spread = 0;
      unregisterChapter(rec);
    };
  });
  return null;
}
