import type { Metadata } from "next";
import Link from "next/link";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const metadata: Metadata = {
  title: "Colophon · Digvijay Patil",
  description: "How this site is built: the stack, the dot engine, and the licence of everything borrowed.",
};

const version = (pkg: string) => {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), "node_modules", pkg, "package.json"), "utf8")).version as string;
  } catch {
    return "";
  }
};

const stack: [string, string, string][] = [
  ["next", "App Router, static pages, the contact form's server action", "MIT"],
  ["react", "UI", "MIT"],
  ["three", "WebGL", "MIT"],
  ["@react-three/fiber", "React renderer for Three; one canvas for the whole site", "MIT"],
  ["gsap", "ScrollTrigger and SplitText (every plugin is free, commercial use included)", "GSAP standard licence"],
  ["lenis", "Smooth scroll, driven by GSAP's ticker", "MIT"],
  ["tailwindcss", "Styling", "MIT"],
  ["cmdk", "The Ctrl/⌘K palette", "MIT"],
  ["@next/mdx", "Case studies written in MDX", "MIT"],
  ["react-github-calendar", "Contribution grid (data from github-contributions-api.jogruber.de)", "MIT"],
  ["resend", "Contact email, when it is switched on", "MIT"],
  ["lucide-react", "Icons", "ISC"],
  ["geist", "Geist Sans and Geist Mono", "SIL Open Font License 1.1"],
  ["shadcn", "Project setup and tokens", "MIT"],
];

const credits: [string, string][] = [
  ["The dot cloud and morph shader", "Written for this site, ported from its own WebGL2 prototype."],
  ["The portrait", "Digvijay Patil's photo, cut out with rembg (u2net_human_seg, MIT) and lifted to 3D with Depth Anything V2 Small (Apache-2.0)."],
  ["Codebase Memory Engine's shape", "pallets/flask (BSD-3-Clause) chunked by the project's own chunker and embedded with all-MiniLM-L6-v2 (Apache-2.0), reduced with UMAP (BSD-3-Clause)."],
  ["LandSync's shape", "The synthetic Pune Haveli demo parcels from the LandSync repository."],
  ["Component ideas", "Number Ticker, Terminal, Text Reveal, Scroll Progress and Dock (Magic UI, MIT); Card Spotlight and Timeline (Aceternity). The ideas were rebuilt small for this site and scrubbed by scroll; no registry code ships."],
  ["Footer reveal", "An idea from Olivier Larose's tutorials, written from scratch."],
];

export default function Colophon() {
  return (
    <main className="relative z-10 px-5 pt-28 pb-40 md:px-[6vw]">
      <div className="max-w-[46rem]">
        <Link href="/" className="font-mono text-xs text-quiet hover:text-ink">
          ← Home
        </Link>
        <h1 className="mt-6 text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-semibold tracking-[-0.035em]">Colophon</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink/85">
          One WebGL canvas carries 24,000 dots (12,000 on phones) across every page. Each shape is a binary file built offline from that
          project&apos;s own data where it can be, and the scroll drives every change. Everything you read is HTML.
        </p>

        <h2 className="mt-16 text-2xl font-semibold tracking-tight">Stack</h2>
        <table className="mt-6 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="font-mono text-[11px] text-quiet">
              <th scope="col" className="pb-2 font-normal">Package</th>
              <th scope="col" className="pb-2 font-normal">Job</th>
              <th scope="col" className="pb-2 font-normal">Licence</th>
            </tr>
          </thead>
          <tbody>
            {stack.map(([pkg, job, lic]) => (
              <tr key={pkg} className="border-t border-line align-top">
                <td className="py-3 pr-4 font-mono text-[12.5px] whitespace-nowrap text-ink">
                  {pkg} <span className="text-quiet">{version(pkg)}</span>
                </td>
                <td className="py-3 pr-4 text-quiet">{job}</td>
                <td className="py-3 text-quiet">{lic}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="mt-16 text-2xl font-semibold tracking-tight">Credits</h2>
        <dl className="mt-6 space-y-5">
          {credits.map(([k, v]) => (
            <div key={k} className="border-t border-line pt-4">
              <dt className="font-medium text-ink">{k}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-quiet">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </main>
  );
}
