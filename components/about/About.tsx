import ShapeSection from "@/components/ShapeSection";
import { site } from "@/content/site";
import TextReveal from "./TextReveal";
import Experience from "./Experience";
import Skills from "./Skills";
import Contributions from "./Contributions";

// Drafted from FACTS only; Dig's own three sentences replace these when he writes them (docs/STATUS.md).
const ABOUT = [
  "I'm Dig, a full-stack developer in Pune with a backend focus.",
  "I build backends, GenAI and data systems, and I measure them: hit rates, timings and test counts.",
  "The eight projects above show the work better than a list of skills could.",
];

const facts = [
  [site.education.degree, `${site.education.school}, ${site.education.years}. CGPA ${site.education.cgpa}.`],
  [site.certification.name, `${site.certification.by}, ${site.certification.year}.`],
  [site.achievement.name, `${site.achievement.years}.`],
  [site.community.name, `${site.community.where}, ${site.community.year}.`],
] as const;

const H2 = "text-[clamp(1.75rem,3.4vw,3rem)] leading-none font-semibold tracking-[-0.03em]";

export default function About() {
  return (
    <ShapeSection id="about" order={9} shape="about" slot="full" labelledBy="about-title" className="px-5 pt-[30svh] md:px-[6vw]">
      <h2 id="about-title" className="sr-only">
        About
      </h2>
      <TextReveal sentences={ABOUT} />

      <dl className="mt-20 grid max-w-[64rem] gap-x-10 gap-y-6 md:mt-28 md:grid-cols-2">
        {facts.map(([k, v]) => (
          <div key={k} className="border-t border-line pt-4">
            <dt className="font-medium text-ink">{k}</dt>
            <dd className="mt-1 text-sm text-quiet">{v}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="experience-title" className="mt-32 max-w-[64rem]">
        <h2 id="experience-title" className={H2}>
          Experience
        </h2>
        <Experience />
      </section>

      <section aria-labelledby="skills-title" className="mt-32 max-w-[72rem]">
        <h2 id="skills-title" className={H2}>
          Skills, proven by projects
        </h2>
        <p className="mt-4 max-w-[36rem] text-quiet">No logo wall: each skill links to the chapter that proves it.</p>
        <Skills />
        <Contributions username={site.githubUser} />
      </section>
    </ShapeSection>
  );
}
