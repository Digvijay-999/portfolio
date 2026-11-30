import Hero from "@/components/Hero";
import Arrival from "@/components/nav/Arrival";
import About from "@/components/about/About";
import Contact from "@/components/contact/Contact";
import Footer from "@/components/Footer";
import ProjectChapter from "@/components/chapters/ProjectChapter";
import { beatsFor } from "@/components/chapters/stories";
import { projects } from "@/content/projects";
import funnel from "@/public/data/commercepulse.json";
import georecon from "@/public/data/georecon.json";

const sampleLabel: Record<string, string | undefined> = {
  commercepulse: funnel.placeholder ? "sample data" : undefined,
  georecon: georecon.placeholder ? "illustrative terrain" : undefined,
};

export default function Home() {
  return (
    <>
    <main>
      <Arrival />
      <Hero />
      {projects.map((p, i) => (
        <ProjectChapter key={p.slug} project={p} order={i + 1} beats={beatsFor(p)} sample={sampleLabel[p.slug]} />
      ))}
      <About />
      <Contact />
    </main>
    <Footer />
    </>
  );
}
