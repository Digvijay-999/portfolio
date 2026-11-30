import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Digvijay Patil: 24,000 dots, rebuilt from a photo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const [png, font, mono] = await Promise.all([
    readFile(join(process.cwd(), "public/shapes/png/hero.png"), "base64"),
    readFile(join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.ttf")),
    readFile(join(process.cwd(), "node_modules/geist/dist/fonts/geist-mono/GeistMono-Regular.ttf")),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0a0a0b", color: "#ecebe6" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 80px", width: 660 }}>
          <div style={{ fontFamily: "Geist", fontSize: 104, lineHeight: 0.92, letterSpacing: -4 }}>Digvijay Patil</div>
          <div style={{ fontFamily: "Geist", fontSize: 28, lineHeight: 1.35, color: "#8d8b85", marginTop: 28 }}>
            Full-stack developer with a backend focus. I also build GenAI and data systems.
          </div>
          <div style={{ display: "flex", fontFamily: "GeistMono", fontSize: 20, color: "#8d8b85", marginTop: 44 }}>
            <span style={{ color: "#ff6a3d" }}>24,000</span>&nbsp;points, rebuilt from a photo
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img */}
        <img src={`data:image/png;base64,${png}`} width={560} height={560} style={{ marginTop: 35 }} alt="" />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: font, weight: 600 },
        { name: "GeistMono", data: mono, weight: 400 },
      ],
    },
  );
}
