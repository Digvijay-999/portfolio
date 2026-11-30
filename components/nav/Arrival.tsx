"use client";

import { useEffect } from "react";
import { useLenis } from "lenis/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { settle } from "@/lib/dots/transition";
import { sectionTop } from "./useGoTo";

/** Home page arrival: jump straight to a #section (e.g. back from a case study), then settle the dots. */
export default function Arrival() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    const id = requestAnimationFrame(() => {
      lenis.resize(); // Lenis still holds the previous page's scroll limit after a client navigation
      ScrollTrigger.refresh();
      const top = window.location.hash ? sectionTop(window.location.hash) : null;
      if (top !== null) {
        lenis.scrollTo(top, { immediate: true, force: true });
        ScrollTrigger.update();
      }
      settle();
    });
    return () => cancelAnimationFrame(id);
  }, [lenis]);
  return null;
}
