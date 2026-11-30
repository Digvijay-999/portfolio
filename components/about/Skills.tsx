"use client";

import { useState } from "react";
import { skills } from "@/content/skills";
import { projectBySlug } from "@/content/projects";
import { shapePng, type ShapeId } from "@/lib/dots/shapes";
import { useGoTo } from "@/components/nav/useGoTo";

/** Skills table: every skill group links to the chapters that prove it; hovering one previews its shape. */
export default function Skills() {
  const goTo = useGoTo();
  const [preview, setPreview] = useState<{ shape: ShapeId; name: string } | null>(null);

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_15rem]">
      <table className="block w-full border-collapse text-left md:table">
        <thead className="sr-only">
          <tr>
            <th scope="col">Group</th>
            <th scope="col">Skills</th>
            <th scope="col">Proven in</th>
          </tr>
        </thead>
        <tbody className="block md:table-row-group">
          {skills.map((row) => (
            <tr key={row.group} className="block border-t border-line py-4 align-top md:table-row md:py-0">
              <th scope="row" className="block font-medium text-ink md:table-cell md:w-40 md:py-4 md:pr-4">
                {row.group}
              </th>
              <td className="mt-1 block text-sm leading-relaxed text-quiet md:table-cell md:py-4 md:pr-6">{row.items.join(", ")}</td>
              <td className="mt-3 block md:table-cell md:py-4">
                <ul className="flex flex-wrap gap-1.5">
                  {row.proof.map((slug) => {
                    const p = projectBySlug(slug)!;
                    const show = () => setPreview({ shape: p.shapes[p.shapes.length - 1], name: p.name });
                    return (
                      <li key={slug}>
                        <a
                          href={`#${slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            goTo(`#${slug}`);
                          }}
                          onPointerEnter={show}
                          onFocus={show}
                          onPointerLeave={() => setPreview(null)}
                          onBlur={() => setPreview(null)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12px] whitespace-nowrap text-ink/90 transition-colors hover:border-accent hover:text-accent"
                        >
                          <span className="font-mono text-[10px] text-accent">{p.number}</span>
                          {p.name}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* Hover preview: decoration only; the link text already names the chapter. */}
      <div aria-hidden="true" className="sticky top-24 hidden h-60 self-start overflow-hidden rounded-xl border border-line bg-bg lg:block">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- small static preview
          <img src={shapePng(preview.shape)} alt="" className="h-full w-full object-contain" />
        ) : (
          <p className="grid h-full place-items-center px-6 text-center font-mono text-[11px] text-quiet">
            Point at a project to see its shape
          </p>
        )}
      </div>
    </div>
  );
}
