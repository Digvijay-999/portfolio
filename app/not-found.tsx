import Link from "next/link";
import Regather from "@/components/Regather";

export default function NotFound() {
  return (
    <main className="relative z-10 flex min-h-svh items-end px-5 pb-28 md:items-center md:px-[6vw] md:pb-0">
      <Regather />
      <div className="max-w-[28rem]">
        <p className="font-mono text-xs text-quiet">404</p>
        <h1 className="mt-3 text-[clamp(2.25rem,5vw,4rem)] leading-[0.95] font-semibold tracking-[-0.035em]">
          Nothing here. The dots are finding their way back.
        </h1>
        <Link
          href="/"
          className="mt-8 inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-medium text-bg transition-colors hover:bg-accent"
        >
          Take me home
        </Link>
      </div>
    </main>
  );
}
