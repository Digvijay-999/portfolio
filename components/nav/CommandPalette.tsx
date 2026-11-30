"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { projects } from "@/content/projects";
import { site } from "@/content/site";
import { useGoTo } from "./useGoTo";

export const OPEN_PALETTE = "palette:open";

const itemCls =
  "flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm text-ink data-[selected=true]:bg-secondary";

/** ⌘K / Ctrl+K: jump to any project, section, case study or link. */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const goTo = useGoTo();
  const router = useRouter();

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const ev = () => setOpen(true);
    window.addEventListener("keydown", key);
    window.addEventListener(OPEN_PALETTE, ev);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener(OPEN_PALETTE, ev);
    };
  }, []);

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Jump to a project or section"
      overlayClassName="fixed inset-0 z-[60] bg-bg/70 backdrop-blur-[2px]"
      contentClassName="fixed top-[14vh] left-1/2 z-[61] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-raised shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]"
    >
      <Command.Input
        placeholder="Jump to a project, section or link…"
        className="h-12 w-full border-b border-line bg-transparent px-4 text-[15px] text-ink outline-none placeholder:text-quiet"
      />
      <Command.List className="max-h-[min(26rem,60vh)] overflow-y-auto p-2" data-lenis-prevent>
        <Command.Empty className="px-3 py-6 text-center text-sm text-quiet">Nothing matches that.</Command.Empty>
        <Command.Group heading="Projects" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-quiet">
          {projects.map((p) => (
            <Command.Item key={p.slug} value={`${p.number} ${p.name} ${p.tag}`} onSelect={() => run(() => goTo(`#${p.slug}`))} className={itemCls}>
              <span className="w-5 font-mono text-[11px] text-accent tabular">{p.number}</span>
              <span className="flex-1">{p.name}</span>
              <span className="font-mono text-[11px] text-quiet">{p.tag}</span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Case studies" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-quiet">
          {projects.map((p) => (
            <Command.Item key={p.slug} value={`case study ${p.name}`} onSelect={() => run(() => router.push(`/work/${p.slug}`))} className={itemCls}>
              <span className="flex-1">{p.name}: case study</span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Sections and links" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-quiet">
          <Command.Item value="top home" onSelect={() => run(() => goTo("#top"))} className={itemCls}>Top</Command.Item>
          <Command.Item value="about experience skills" onSelect={() => run(() => goTo("#about"))} className={itemCls}>About, experience, skills</Command.Item>
          <Command.Item value="contact email" onSelect={() => run(() => goTo("#contact"))} className={itemCls}>Contact</Command.Item>
          <Command.Item value={`email ${site.email}`} onSelect={() => run(() => (window.location.href = `mailto:${site.email}`))} className={itemCls}>
            Email {site.email}
          </Command.Item>
          <Command.Item value="resume pdf" onSelect={() => run(() => window.open(site.links.resume, "_blank", "noopener,noreferrer"))} className={itemCls}>Resume (PDF)</Command.Item>
          <Command.Item value="github" onSelect={() => run(() => window.open(site.links.github, "_blank", "noopener,noreferrer"))} className={itemCls}>GitHub</Command.Item>
          <Command.Item value="linkedin" onSelect={() => run(() => window.open(site.links.linkedin, "_blank", "noopener,noreferrer"))} className={itemCls}>LinkedIn</Command.Item>
          <Command.Item value="leetcode" onSelect={() => run(() => window.open(site.links.leetcode, "_blank", "noopener,noreferrer"))} className={itemCls}>LeetCode</Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
