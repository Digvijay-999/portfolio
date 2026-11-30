import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WorkHeader from "@/components/work/WorkHeader";
import NextProject from "@/components/work/NextProject";
import { MetricCell } from "@/components/chapters/parts";
import { projectBySlug, projects, type Project } from "@/content/projects";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = projectBySlug(slug);
  if (!p) return {};
  return {
    title: `${p.name}: case study · Digvijay Patil`,
    description: p.oneLine,
    openGraph: { title: `${p.name} · Digvijay Patil`, description: p.oneLine, type: "article" },
  };
}

function Proof({ project }: { project: Project }) {
  return (
    <div className="my-8">
      {project.metrics.length ? (
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 md:gap-x-10">
          {project.metrics.map((m) => (
            <MetricCell key={m.label} m={m} />
          ))}
        </div>
      ) : null}
      {project.proof.length ? (
        <ul className="mt-6 space-y-1.5 text-[0.95rem] leading-relaxed text-quiet">
          {project.proof.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const project = projectBySlug(slug);
  if (!project) notFound();
  const { default: Body } = await import(`@/content/work/${slug}.mdx`);
  const i = projects.indexOf(project);
  const next = projects[(i + 1) % projects.length];

  return (
    <main>
      <WorkHeader project={project} />
      <article className="relative z-10 px-5 pb-24 md:px-[6vw]">
        <div className="max-w-[42rem]">
          <Body components={{ Proof: () => <Proof project={project} /> }} />
        </div>
      </article>
      <NextProject project={next} from={project} />
    </main>
  );
}
