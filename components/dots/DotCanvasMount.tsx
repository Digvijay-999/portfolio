"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { dots, notify } from "@/lib/dots/store";

const DotCanvas = dynamic(() => import("./DotCanvas"), { ssr: false });

function hasWebGL2() {
  try {
    const ctx = document.createElement("canvas").getContext("webgl2");
    ctx?.getExtension("WEBGL_lose_context")?.loseContext(); // release the probe context
    return !!ctx;
  } catch {
    return false;
  }
}

/** Client wrapper: the HTML paints first; the canvas loads after, or never when WebGL2 is missing. */
export default function DotCanvasMount() {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      dots.reducedMotion = mq.matches;
      notify();
    };
    sync();
    mq.addEventListener("change", sync);

    const gl2 = hasWebGL2();
    dots.webgl = gl2;
    document.documentElement.classList.toggle("no-webgl", !gl2);
    notify();
    // The canvas (and three.js) loads after the page has loaded and the main thread is idle, so it never
    // competes with the first paint of the text.
    let idle = 0;
    const start = () => {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idle = ric(() => setOk(gl2), { timeout: 1500 });
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("load", start);
      window.cancelIdleCallback?.(idle);
    };
  }, []);

  return ok ? <DotCanvas /> : null;
}
