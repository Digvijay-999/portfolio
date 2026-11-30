"use client";

import { hover, maskOf } from "@/lib/dots/store";

/** A chip that lights its groups in the dot cloud while hovered or focused. */
export default function FocusChip({ label, groups, chapter }: { label: string; groups: number[]; chapter: string }) {
  const on = () => {
    hover.mask = maskOf(groups);
    hover.id = chapter;
  };
  const off = () => (hover.mask = 0);
  return (
    <button
      type="button"
      onPointerEnter={on}
      onPointerLeave={off}
      onFocus={on}
      onBlur={off}
      className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] leading-none text-ink/90 transition-colors hover:border-accent hover:text-accent focus-visible:border-accent"
    >
      {label}
    </button>
  );
}
