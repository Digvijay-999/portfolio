"use client";

import { useRef } from "react";
import { BriefcaseBusiness, FileText, House, Mail, Search, UserRound } from "lucide-react";
import { useLenis } from "lenis/react";
import { projects } from "@/content/projects";
import { site } from "@/content/site";
import { OPEN_PALETTE } from "./CommandPalette";
import { useGoTo } from "./useGoTo";

const btn =
  "inline-flex h-10 items-center gap-2 rounded-full px-3 text-[13px] text-quiet transition-colors hover:bg-secondary hover:text-ink focus-visible:text-ink";

/** Floating dock plus a thin scroll-progress bar. Work opens a native popover listing the eight projects. */
export default function Dock() {
  const goTo = useGoTo();
  const bar = useRef<HTMLDivElement>(null);
  const work = useRef<HTMLDivElement>(null);

  useLenis((l) => {
    if (bar.current) bar.current.style.transform = `scaleX(${l.progress})`;
  });

  const go = (hash: string) => {
    work.current?.hidePopover?.();
    goTo(hash);
  };

  return (
    <>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-0.5">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-accent" />
      </div>

      <div
        ref={work}
        id="work-menu"
        popover="auto"
        className="m-0 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-line bg-raised p-2 text-ink shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] [inset:auto_auto_5.25rem_50%] -translate-x-1/2"
      >
        <p className="px-3 pt-1 pb-2 font-mono text-[11px] text-quiet">Eight projects</p>
        <ul>
          {projects.map((p) => (
            <li key={p.slug}>
              <button type="button" onClick={() => go(`#${p.slug}`)} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-secondary focus-visible:bg-secondary">
                <span className="w-5 font-mono text-[11px] text-accent tabular">{p.number}</span>
                <span className="flex-1">{p.name}</span>
                <span className="font-mono text-[11px] text-quiet">{p.tag}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <nav
        aria-label="Site"
        className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-line bg-bg/85 p-1 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md"
      >
        <button type="button" className={btn} onClick={() => go("#top")}>
          <House className="size-4" aria-hidden="true" />
          <span className="dock-label sr-only sm:not-sr-only">Home</span>
        </button>
        <button type="button" className={btn} popoverTarget="work-menu">
          <BriefcaseBusiness className="size-4" aria-hidden="true" />
          <span className="dock-label sr-only sm:not-sr-only">Work</span>
        </button>
        <button type="button" className={btn} onClick={() => go("#about")}>
          <UserRound className="size-4" aria-hidden="true" />
          <span className="dock-label sr-only sm:not-sr-only">About</span>
        </button>
        <button type="button" className={btn} onClick={() => go("#contact")}>
          <Mail className="size-4" aria-hidden="true" />
          <span className="dock-label sr-only sm:not-sr-only">Contact</span>
        </button>
        <a href={site.links.resume} target="_blank" rel="noreferrer" className={btn}>
          <FileText className="size-4" aria-hidden="true" />
          <span className="dock-label sr-only sm:not-sr-only">Resume</span>
          <span className="sr-only"> (PDF)</span>
        </a>
        <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-line" />
        <button
          type="button"
          className={btn}
          onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE))}
        >
          <Search className="size-4" aria-hidden="true" />
          <span className="sr-only">Search</span>
          <kbd className="dock-label hidden font-mono text-[11px] md:inline">Ctrl K</kbd>
        </button>
      </nav>
    </>
  );
}
