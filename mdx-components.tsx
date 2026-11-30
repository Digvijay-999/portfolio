import type { MDXComponents } from "mdx/types";
import type { ComponentPropsWithoutRef } from "react";
import Architecture from "@/components/work/Architecture";
import Decision from "@/components/work/Decision";

const slug = (children: unknown) =>
  String(children)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const components: MDXComponents = {
  h2: ({ children }) => (
    <h2 id={slug(children)} className="mt-20 mb-5 scroll-mt-24 text-[clamp(1.6rem,2.6vw,2.25rem)] font-semibold tracking-[-0.025em] text-ink first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => <h3 className="mt-10 mb-3 text-lg font-medium text-ink">{children}</h3>,
  p: ({ children }) => <p className="my-4 text-[1.0625rem] leading-[1.7] text-ink/85 text-pretty">{children}</p>,
  ul: ({ children }) => <ul className="my-4 list-disc space-y-2 pl-5 text-[1.0625rem] leading-[1.65] text-ink/85 marker:text-quiet">{children}</ul>,
  ol: ({ children }) => <ol className="my-4 list-decimal space-y-2 pl-5 text-[1.0625rem] leading-[1.65] text-ink/85 marker:text-quiet">{children}</ol>,
  a: (props: ComponentPropsWithoutRef<"a">) => {
    const external = props.href?.startsWith("http");
    return (
      <a
        {...props}
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
        className="text-ink underline decoration-quiet/60 underline-offset-[3px] hover:decoration-accent"
      />
    );
  },
  code: ({ children }) => <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-[0.85em] text-ink">{children}</code>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  Architecture,
  Decision,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
