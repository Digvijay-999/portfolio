"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLenis } from "lenis/react";

/** Where a section "lands": chapters just past their entry transition, other sections at their top. */
export function sectionTop(hash: string): number | null {
  let el: HTMLElement | null = null;
  try {
    el = document.querySelector<HTMLElement>(hash);
  } catch {
    return null; // not a valid selector
  }
  if (!el) return null;
  const offset = el.dataset.chapter ? window.innerHeight * 0.62 : 0;
  return el.getBoundingClientRect().top + window.scrollY + offset;
}

/**
 * Scroll to a section of the home page. Chapters land just past their entry transition, so the shape has
 * settled and the header is showing. From another route, navigate home with the hash.
 */
export function useGoTo() {
  const lenis = useLenis();
  const router = useRouter();
  const pathname = usePathname();
  return (hash: string) => {
    if (pathname !== "/") {
      router.push(`/${hash}`);
      return;
    }
    const top = sectionTop(hash);
    if (top === null) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis) lenis.scrollTo(top, { immediate: reduce, duration: 1.4 });
    else window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    history.replaceState(null, "", hash === "#top" ? "/" : hash);
  };
}
