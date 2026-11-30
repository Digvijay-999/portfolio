// The case-study transition: the shape grows to fill the screen, the next page loads under it, then it
// settles into its new slot. Tweens `view.over` (see store.resolve); the canvas never remounts.
import { gsap } from "gsap";
import { view } from "./store";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Grow the cloud to fill the screen, then run `done` (the navigation). */
export function fillThen(done: () => void, onCancel?: () => void) {
  if (reduced()) {
    done();
    return;
  }
  // Back (or any history move) during the fill cancels it and gives the page back.
  const cancel = () => {
    tween.kill();
    settle();
    onCancel?.();
  };
  const tween = gsap.to(view, {
    over: 1,
    duration: 0.7,
    ease: "power3.inOut",
    overwrite: true,
    onComplete: () => {
      window.removeEventListener("popstate", cancel);
      done();
    },
  });
  window.addEventListener("popstate", cancel, { once: true });
}

/** Called by a page once it has registered its slot: settle from full screen into it. */
export function settle() {
  if (view.over <= 0) return;
  if (reduced()) {
    view.over = 0;
    return;
  }
  gsap.to(view, { over: 0, duration: 1.05, ease: "power3.out", delay: 0.05, overwrite: true });
}
