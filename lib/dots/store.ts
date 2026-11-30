// A plain mutable store, not React state. ScrollTriggers write chapter progress into the registry;
// DotCloud calls resolve() every frame and reads `dots`. No React render happens per frame.
import type { ShapeId } from "./shapes";

export type Mode = "chapter" | "inplace";
export type SlotName = "hero" | "left" | "right" | "full" | "footer" | "header" | "center";

/** What the cloud draws this frame. */
export const dots = {
  fromId: "hero" as ShapeId,
  toId: "hero" as ShapeId,
  morph: 0,
  mode: "inplace" as Mode,
  /** 0..1 assembly from the scatter sphere (hero intro). */
  assemble: 0,
  scale: 0.92,
  offset: { x: 0, y: 0 },
  /** Bit g set = group g is focused. */
  focusMask: 0,
  focusAmount: 0,
  /** 0..1, multiplies brightness (reduced-motion fades). */
  opacity: 1,
  /** Current yaw/pitch of the cloud (mouse turn + idle sway), for HTML pinned to the canvas. */
  rot: { x: 0, y: 0 },
  /** Smoothed cursor on the shape plane (world units; 9 = away) and when it last moved (ms). */
  pointer: { x: 9, y: 9, t: 0 },
  /** Extra outward drift (goodbye footer overscroll, 404). */
  spread: 0,
  /** Transition phase for debugging: -1 settled, 0 shrink, 1 morph, 2 grow, 3 settle. */
  phase: -1,
  /** Points drawn: 24,000 or 12,000. */
  count: 24000,
  /** False when WebGL2 is unavailable; sections show PNG fallbacks. */
  webgl: true,
  reducedMotion: false,
  /** Set when the hero has finished assembling (or was skipped). */
  assembled: false,
};

/** One registered scroll section that owns a shape. Written by ScrollTriggers, read by resolve(). */
export type ChapterRec = {
  id: string;
  order: number;
  /** First shape is the entry shape; the rest are in-place keyframes; the last is the exit shape. */
  shapes: ShapeId[];
  slot: SlotName;
  /** Entry transition progress 0..1 (shrink → morph → grow → settle). */
  entry: number;
  /** Keyframe position 0..shapes.length-1, written by the beats timeline. */
  kf: number;
  focusMask: number;
  focusAmount: number;
  /** Optional scale multiplier for this chapter's slot. */
  scaleMul?: number;
};

const recs: ChapterRec[] = [];

/** Groups lit by pointer or keyboard focus on an HTML control; 0 = none. */
export const hover = { mask: 0, id: "" };

export function registerChapter(rec: Omit<ChapterRec, "entry" | "kf" | "focusMask" | "focusAmount"> & Partial<ChapterRec>) {
  const full: ChapterRec = { entry: 0, kf: 0, focusMask: 0, focusAmount: 0, ...rec };
  const i = recs.findIndex((r) => r.id === rec.id);
  if (i >= 0) recs.splice(i, 1);
  recs.push(full);
  recs.sort((a, b) => a.order - b.order);
  return full;
}

export function unregisterChapter(rec: ChapterRec) {
  const i = recs.indexOf(rec);
  if (i >= 0) recs.splice(i, 1);
}

export const chapters = (): readonly ChapterRec[] => recs;

// ---------- slots (from the prototype's slotOf) ----------
export type View = { aspect: number; halfH: number };
export type Slot = { x: number; y: number; s: number };

export const HALF_H = Math.tan((17.5 * Math.PI) / 180) * 3.2; // fov 35, shapes at z = -3.2

export function slotOf(name: SlotName, v: View, mul = 1): Slot {
  const narrow = v.aspect < 0.95;
  const halfW = v.halfH * v.aspect;
  const side = Math.min(halfW * 0.45, 1.05);
  let s: Slot;
  switch (name) {
    case "hero":
      s = narrow ? { x: 0, y: 0.56, s: 0.42 } : { x: side, y: 0, s: 0.92 };
      break;
    case "right":
      s = narrow ? { x: 0, y: 0.6, s: 0.48 } : { x: side, y: 0, s: 0.86 };
      break;
    case "left":
      s = narrow ? { x: 0, y: 0.6, s: 0.48 } : { x: -side, y: 0, s: 0.86 };
      break;
    case "full":
      // The starfield spans x in [-1, 1], y in [-0.62, 0.62]; cover the whole view.
      s = { x: 0, y: 0, s: Math.max(halfW / 1.0, v.halfH / 0.62) * 1.04 };
      break;
    case "footer":
      s = narrow ? { x: 0, y: 0.42, s: 0.36 } : { x: Math.min(halfW * 0.42, 0.95), y: 0.04, s: 0.5 };
      break;
    case "header":
      s = narrow ? { x: 0, y: 0.42, s: 0.6 } : { x: Math.min(halfW * 0.48, 1.1), y: 0.02, s: 0.95 };
      break;
    case "center":
    default:
      s = { x: 0, y: narrow ? 0.3 : 0, s: narrow ? 0.7 : 1.1 };
  }
  // Project shapes are up to 0.72 wide; on narrow screens keep them inside the width.
  if (narrow && (name === "left" || name === "right" || name === "header")) s.s = Math.min(s.s, (halfW * 0.92) / 0.72);
  s.s *= mul;
  return s;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const SMALL = 0.34;

/**
 * Page-level overrides, tweened by GSAP outside the scroll: `over` 0..1 blends the resolved slot toward a
 * full-screen slot (the case-study transition); `dim` 0..1 fades the cloud behind long reading text.
 */
export const view = { over: 0, dim: 0 };
const FILL = { x: 0, y: 0, s: 2.3 };

/** Turn the registry into this frame's `dots` state, then apply the page overrides. */
export function resolve(v: View) {
  resolveScroll(v);
  if (view.over > 0) {
    const t = view.over;
    dots.scale = lerp(dots.scale, FILL.s, t);
    dots.offset.x = lerp(dots.offset.x, FILL.x, t);
    dots.offset.y = lerp(dots.offset.y, FILL.y, t);
  }
}

/** Mirrors the prototype's scrollState(). */
function resolveScroll(v: View) {
  if (!recs.length) {
    // A page with no sections of its own (colophon): the quiet starfield.
    const s = slotOf("full", v);
    Object.assign(dots, { mode: "inplace", fromId: "about", toId: "about", morph: 0, scale: s.s, focusMask: 0, focusAmount: 0, opacity: 1, phase: -1 });
    dots.offset.x = s.x;
    dots.offset.y = s.y;
    return;
  }
  let k = 0;
  for (let i = 1; i < recs.length; i++) if (recs[i].entry > 0) k = i;
  const cur = recs[k];
  const to = slotOf(cur.slot, v, cur.scaleMul);
  dots.opacity = 1;

  if (k === 0 || cur.entry >= 1) {
    // Settled in this section: in-place keyframes and focus, driven by its beats.
    const last = cur.shapes.length - 1;
    const kf = Math.min(Math.max(cur.kf, 0), last);
    const i = Math.min(Math.floor(kf), Math.max(last - 1, 0));
    dots.mode = "inplace";
    dots.fromId = cur.shapes[i];
    dots.toId = cur.shapes[Math.min(i + 1, last)];
    dots.morph = last === 0 ? 0 : kf - i;
    if (dots.reducedMotion) {
      // In-place keyframes become a short fade around the midpoint.
      const m = dots.morph;
      dots.opacity = Math.min(1, Math.abs(m - 0.5) * 10);
      dots.morph = m < 0.5 ? 0 : 1;
    }
    dots.scale = to.s;
    dots.offset.x = to.x;
    dots.offset.y = to.y;
    // A hovered or focused control (e.g. a cited-file chip) overrides the beat's focus.
    const hovered = hover.mask && hover.id === cur.id;
    dots.focusMask = hovered ? hover.mask : cur.focusMask;
    dots.focusAmount = hovered ? 1 : cur.focusAmount;
    dots.phase = -1;
    return;
  }

  const prev = recs[k - 1];
  const from = slotOf(prev.slot, v, prev.scaleMul);
  const p = clamp01(cur.entry);
  dots.mode = "chapter";
  // Leave from the shape actually on screen at the end of the previous section.
  const lastKf = Math.min(Math.max(Math.round(prev.kf), 0), prev.shapes.length - 1);
  dots.fromId = prev.shapes[lastKf];
  dots.toId = cur.shapes[0];
  // The previous section's focus fades out over the first part of the shrink instead of snapping off.
  dots.focusMask = prev.focusMask;
  dots.focusAmount = prev.focusAmount * (1 - Math.min(1, cur.entry / 0.15));

  if (dots.reducedMotion) {
    // No shrink, swirl or glide: a short fade at the midpoint swaps shape and slot.
    const after = p >= 0.5;
    const s = after ? to : from;
    dots.morph = after ? 1 : 0;
    dots.scale = s.s;
    dots.offset.x = s.x;
    dots.offset.y = s.y;
    dots.opacity = Math.min(1, Math.abs(p - 0.5) * 8);
    dots.phase = -1;
    return;
  }

  let x: number, y: number, sc: number, morph: number, phase: number;
  if (p < 0.3) {
    const t = ease(p / 0.3);
    x = lerp(from.x, 0, t);
    y = lerp(from.y, 0, t);
    sc = lerp(from.s, SMALL, t);
    morph = 0;
    phase = 0;
  } else if (p < 0.65) {
    x = 0;
    y = 0;
    sc = SMALL;
    morph = (p - 0.3) / 0.35;
    phase = 1;
  } else if (p < 0.88) {
    const t = ease((p - 0.65) / 0.23);
    x = 0;
    y = 0;
    sc = lerp(SMALL, to.s * 1.12, t);
    morph = 1;
    phase = 2;
  } else {
    const t = ease((p - 0.88) / 0.12);
    x = lerp(0, to.x, t);
    y = lerp(0, to.y, t);
    sc = lerp(to.s * 1.12, to.s, t);
    morph = 1;
    phase = 3;
  }
  dots.morph = morph;
  dots.scale = sc;
  dots.offset.x = x;
  dots.offset.y = y;
  dots.phase = phase;
}

// ---------- discrete events for the few HTML bits that need them ----------
type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function notify() {
  listeners.forEach((fn) => fn());
}

/** Bit mask from a list of group ids (0..31). */
export const maskOf = (groups: readonly number[]) => groups.reduce((m, g) => (m | (1 << g)) >>> 0, 0);
