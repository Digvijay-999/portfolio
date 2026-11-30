import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { projectBySlug, projects } from "@/content/projects";

export const alt = "Case study by Digvijay Patil";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

const font = readFile(join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.ttf"));
const mono = readFile(join(process.cwd(), "node_modules/geist/dist/fonts/geist-mono/GeistMono-Regular.ttf"));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = projectBySlug(slug)!;
  const shape = p.shapes[p.shapes.length - 1];
  const png = await readFile(join(process.cwd(), "public/shapes/png", `${shape}.png`), "base64");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0a0a0b", color: "#ecebe6" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 72px", width: 640 }}>
          <div style={{ display: "flex", fontFamily: "GeistMono", fontSize: 22, color: "#8d8b85" }}>
            <span style={{ color: "#ff6a3d" }}>{p.number}</span>
            <span style={{ margin: "0 12px" }}>·</span>
            <span>{p.tag}</span>
          </div>
          <div style={{ fontFamily: "Geist", fontSize: 72, lineHeight: 1, letterSpacing: -2.5, marginTop: 20 }}>{p.name}</div>
          <div style={{ fontFamily: "Geist", fontSize: 26, lineHeight: 1.35, color: "#8d8b85", marginTop: 24 }}>{p.oneLine}</div>
          <div style={{ fontFamily: "GeistMono", fontSize: 20, color: "#8d8b85", marginTop: 40 }}>Digvijay Patil</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img */}
        <img src={`data:image/png;base64,${png}`} width={600} height={600} style={{ marginTop: 15 }} alt="" />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: await font, weight: 600 },
        { name: "GeistMono", data: await mono, weight: 400 },
      ],
    },
  );
}
