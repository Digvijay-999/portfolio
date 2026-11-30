"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { gsap } from "gsap";
import { fillThen } from "@/lib/dots/transition";

/**
 * A link that plays the case-study transition: optional text slides away, the dots fill the screen, then the
 * route changes. Modified clicks (new tab) and reduced motion behave like a normal link.
 */
export default function TransitionLink({
  href,
  hide,
  className,
  children,
}: {
  href: string;
  /** Selector of text to slide away before the shape grows. */
  hide?: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (hide) gsap.to(hide, { autoAlpha: 0, x: -32, duration: 0.45, ease: "power2.in" });
    fillThen(
      () => router.push(href),
      () => hide && gsap.to(hide, { autoAlpha: 1, x: 0, duration: 0.3 }),
    );
  };
  return (
    <Link href={href} onClick={onClick} className={className}>
      {children}
    </Link>
  );
}
