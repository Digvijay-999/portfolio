import TransitionLink from "@/components/work/TransitionLink";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/format";
import type { Metric, Project } from "@/content/projects";

export function ChapterHeader({ project, sample }: { project: Project; sample?: string }) {
  return (
    <header>
      <h2
        id={`${project.slug}-title`}
        className="text-[clamp(1.75rem,3.9vw,3.5rem)] leading-[0.98] font-semibold tracking-[-0.03em] text-balance"
      >
        {project.name}
      </h2>
      <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-quiet">
        <span className="text-accent tabular">{project.number}</span>
        <span aria-hidden="true">·</span>
        <span>{project.tag}</span>
        {project.team && project.tag !== "Team project" ? (
          <>
            <span aria-hidden="true">·</span>
            <span>team project</span>
          </>
        ) : null}
        {sample ? (
          <span className="ml-1 rounded-full border border-accent/50 px-2 py-0.5 text-[10px] tracking-wide text-accent uppercase">
            {sample}
          </span>
        ) : null}
      </p>
      <p className="mt-3 max-w-[34rem] text-[0.875rem] leading-relaxed text-quiet text-pretty md:mt-4 md:text-base">
        {project.oneLine}
      </p>
    </header>
  );
}

export function BeatText({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h3 className="text-lg font-medium tracking-tight text-ink md:text-xl">{title}</h3>
      {children ? <div className="mt-2 text-sm leading-relaxed text-quiet text-pretty md:text-[0.95rem]">{children}</div> : null}
    </div>
  );
}

/** A quiet bordered panel for code, logs and tables. */
export function Panel({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div className={cn("mt-4 overflow-hidden rounded-lg border border-line bg-raised/80", className)}>
      {label ? (
        <div className="border-b border-line px-3 py-1.5 font-mono text-[10px] tracking-wide text-quiet">{label}</div>
      ) : null}
      <div className="px-3 py-2.5">{children}</div>
    </div>
  );
}

export function Chips({ items, className }: { items: readonly string[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Stack">
      {items.map((s) => (
        <li key={s} className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] leading-none text-ink/85">
          {s}
        </li>
      ))}
    </ul>
  );
}

export function MetricCell({ m }: { m: Metric }) {
  return (
    <div className="min-w-0">
      <p className="text-[clamp(1.35rem,2.3vw,2rem)] leading-none font-medium tracking-tight tabular whitespace-nowrap">
        {m.from ? <span className="text-quiet">{m.from}</span> : null}
        <span className="sr-only">{formatCount(m.value, m.decimals ?? 0)}</span>
        <span aria-hidden="true" data-count={m.value} data-decimals={m.decimals ?? 0}>
          {formatCount(m.value, m.decimals ?? 0)}
        </span>
        {m.suffix ? <span>{m.suffix}</span> : null}
      </p>
      <p className="mt-1.5 text-[13px] leading-snug text-ink/90">{m.label}</p>
      <a
        href={m.source}
        target="_blank"
        rel="noreferrer"
        className="mt-0.5 block text-[11px] leading-snug text-quiet underline decoration-line underline-offset-2 hover:text-ink hover:decoration-quiet"
      >
        {m.how}
      </a>
    </div>
  );
}

export function ProofBeat({ project }: { project: Project }) {
  return (
    <div>
      {project.team && project.role ? (
        <p className="mb-4 text-[13px] leading-relaxed text-quiet text-pretty">{project.role}</p>
      ) : null}
      {project.metrics.length ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-4 md:gap-x-8 md:gap-y-5">
          {project.metrics.map((m) => (
            <MetricCell key={m.label} m={m} />
          ))}
        </div>
      ) : null}
      {project.proof.length ? (
        <ul className={cn("space-y-1 text-[13px] leading-snug text-quiet", project.metrics.length ? "mt-4 hidden md:block" : "")}>
          {project.proof.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
      <Chips items={project.stack} className="mt-4 hidden md:flex" />
      <Actions project={project} />
    </div>
  );
}

export function Actions({ project, caseStudy = true }: { project: Project; caseStudy?: boolean }) {
  return (
    <div className="mt-4 flex flex-wrap gap-1.5 md:mt-5 md:gap-2">
      {caseStudy ? (
      <TransitionLink
        href={`/work/${project.slug}`}
        hide={`#${project.slug} .chapter-text`}
        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-medium md:h-9 md:px-4 md:text-sm text-bg transition-colors hover:bg-accent"
      >
        Open the case study
      </TransitionLink>
      ) : null}
      {project.links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1 rounded-full border border-line px-3 text-[13px] text-ink md:h-9 md:px-3.5 md:text-sm transition-colors hover:border-quiet"
        >
          {l.label}
          <ArrowUpRight aria-hidden="true" className="size-3.5 text-quiet" />
        </a>
      ))}
    </div>
  );
}
