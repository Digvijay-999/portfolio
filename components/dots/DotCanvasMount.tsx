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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection must run on the client
    setOk(gl2);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return ok ? <DotCanvas /> : null;
}
