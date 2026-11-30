"use client";

import { useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import DotCloud from "./DotCloud";

function PauseWhenHidden() {
  const setFrameloop = useThree((s) => s.setFrameloop);
  useEffect(() => {
    const on = () => setFrameloop(document.hidden ? "never" : "always");
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, [setFrameloop]);
  return null;
}

/** The one canvas. Mounted once in app/layout.tsx; never remounts across navigation. */
export default function DotCanvas() {
  const [ready, setReady] = useState(false);
  const [env] = useState(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const cores = navigator.hardwareConcurrency || 8;
    return { coarse, low: coarse || cores <= 4 };
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-700"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <Canvas
        dpr={[1, env.coarse ? 1.5 : 2]}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        camera={{ fov: 35, near: 0.1, far: 20, position: [0, 0, 0] }}
        flat
        linear
        events={undefined}
        style={{ pointerEvents: "none" }}
        onCreated={() => requestAnimationFrame(() => setReady(true))}
      >
        <PauseWhenHidden />
        <DotCloud lowTier={env.low} />
      </Canvas>
    </div>
  );
}
