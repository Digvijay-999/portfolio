"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis, useLenis } from "lenis/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { settle } from "@/lib/dots/transition";

gsap.registerPlugin(ScrollTrigger);

/** Drives Lenis from GSAP's ticker once the instance exists (ReactLenis creates it in an effect). */
function LenisOnGsapTicker() {
  const lenis = useLenis(ScrollTrigger.update);
  useEffect(() => {
    if (!lenis) return;
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(tick);
  }, [lenis]);

  // On client navigation, start the new page at the top (unless it targets a hash) and re-measure triggers.
  const pathname = usePathname();
  const last = useRef(pathname);
  useEffect(() => {
    if (!lenis || last.current === pathname) return;
    last.current = pathname;
    lenis.resize();
    if (!window.location.hash) lenis.scrollTo(0, { immediate: true, force: true });
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      settle(); // whatever page this is, never leave the cloud filling the screen
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, lenis]);
  return null;
}

/** Lenis driven by GSAP's ticker, so ScrollTrigger and the smooth scroll share one clock. */
export default function SmoothScroll({ children }: { children: ReactNode }) {
  const [reduce] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  return (
    <ReactLenis root autoRaf={false} options={{ smoothWheel: !reduce, lerp: 0.1 }}>
      <LenisOnGsapTicker />
      {children}
    </ReactLenis>
  );
}
