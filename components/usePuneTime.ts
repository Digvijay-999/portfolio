"use client";

import { useEffect, useState } from "react";
import { site } from "@/content/site";

/** Local time in Pune ("14:05"), or "" until the client has rendered (no hydration mismatch). */
export function usePuneTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: site.timezone });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  return time;
}
