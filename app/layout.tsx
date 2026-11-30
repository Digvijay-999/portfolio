import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import SmoothScroll from "@/components/SmoothScroll";
import DotCanvasMount from "@/components/dots/DotCanvasMount";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digvijay Patil · Full-stack developer",
  description:
    "Digvijay Patil (Dig): full-stack developer with a backend focus, building GenAI and data systems. Pune, India.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  colorScheme: "dark",
};

// Marks JS before first paint so scrubbed elements start hidden only when they can be revealed.
const boot = `document.documentElement.classList.add('js')`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <DotCanvasMount />
        <SmoothScroll>
          <div className="relative z-10">{children}</div>
        </SmoothScroll>
      </body>
    </html>
  );
}
