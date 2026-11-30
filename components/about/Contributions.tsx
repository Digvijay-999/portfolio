"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

// The calendar fetches the public contribution count from github-contributions-api.jogruber.de, so it only
// loads when it is about to scroll into view.
const GitHubCalendar = dynamic(() => import("react-github-calendar").then((m) => m.GitHubCalendar), { ssr: false });

export default function Contributions({ username }: { username: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShow(true), { rootMargin: "400px" });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="mt-14 min-h-[170px] overflow-x-auto text-quiet" data-lenis-prevent-horizontal>
      <p className="mb-4 font-mono text-xs text-quiet">
        GitHub contributions ·{" "}
        <a href={`https://github.com/${username}`} target="_blank" rel="noreferrer" className="text-ink underline decoration-line underline-offset-4 hover:decoration-accent">
          {username}
        </a>
      </p>
      {show ? (
        <GitHubCalendar
          username={username}
          colorScheme="dark"
          blockSize={11}
          blockMargin={3}
          fontSize={12}
          theme={{ dark: ["#161618", "#4a2a20", "#7a3a24", "#c4532f", "#ff6a3d"] }}
          errorMessage="The contribution calendar could not load right now."
        />
      ) : null}
    </div>
  );
}
