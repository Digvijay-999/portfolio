"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { ShapeId } from "@/lib/dots/shapes";
import { registerChapter, unregisterChapter, type SlotName } from "@/lib/dots/store";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * A normal (unpinned) section that owns a shape: as it scrolls in, the cloud runs the same shrink, morph,
 * grow and settle into `slot`. About uses the starfield; the goodbye footer brings the hero back.
 */
export default function ShapeSection({
  id,
  order,
  shape,
  slot,
  start = "top 85%",
  end = "top 15%",
  className,
  children,
  as: Tag = "section",
  labelledBy,
}: {
  id: string;
  order: number;
  shape: ShapeId;
  slot: SlotName;
  start?: string;
  end?: string;
  className?: string;
  children: ReactNode;
  as?: "section" | "footer";
  labelledBy?: string;
}) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const rec = registerChapter({ id, order, shapes: [shape], slot });
      ScrollTrigger.create({
        trigger: root.current,
        start,
        end,
        onUpdate: (s) => (rec.entry = s.progress),
        onRefresh: (s) => (rec.entry = s.progress),
      });
      return () => unregisterChapter(rec);
    },
    { scope: root },
  );
  return (
    <Tag ref={root as never} id={id} aria-labelledby={labelledBy} className={cn("relative", className)}>
      {children}
    </Tag>
  );
}
