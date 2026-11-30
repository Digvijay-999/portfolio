import { decodeDots, FLAG_FLOW, N_POINTS, type Dots } from "./format";

export const SHAPE_IDS = [
  "hero",
  "cme",
  "commercepulse",
  "tasklane",
  "tasklane-timeline",
  "georecon",
  "landsync-a",
  "landsync-b",
  "documind-pages",
  "documind-chunks",
  "documind-answer",
  "stagesync",
  "stucart-out",
  "stucart",
  "about",
] as const;

export type ShapeId = (typeof SHAPE_IDS)[number];

export type Shape = Dots & {
  id: ShapeId;
  /** Half-width that FLOW dots wrap within (0 when the shape has none). */
  flowExtent: number;
};

export const shapeUrl = (id: ShapeId) => `/shapes/${id}.bin`;
export const shapePng = (id: ShapeId) => `/shapes/png/${id}.png`;

const cache = new Map<ShapeId, Shape>();
const inflight = new Map<ShapeId, Promise<Shape>>();

function withFlow(id: ShapeId, d: Dots): Shape {
  let ext = 0;
  for (let i = 0; i < d.count; i++) {
    if ((d.flags[i] & FLAG_FLOW) !== 0) ext = Math.max(ext, Math.abs(d.positions[i * 3]));
  }
  return { ...d, id, flowExtent: ext };
}

/** Always decodes the full file; callers draw a prefix (setDrawRange) on phones. */
export function loadShape(id: ShapeId, n: number = N_POINTS): Promise<Shape> {
  const hit = cache.get(id);
  if (hit) return Promise.resolve(n >= hit.count ? hit : slice(hit, n));
  let p = inflight.get(id);
  if (!p) {
    p = fetch(shapeUrl(id))
      .then((r) => {
        if (!r.ok) throw new Error(`${id}: HTTP ${r.status}`);
        return r.arrayBuffer();
      })
      .then((buf) => {
        const s = withFlow(id, decodeDots(buf));
        cache.set(id, s);
        return s;
      })
      .finally(() => inflight.delete(id));
    inflight.set(id, p);
  }
  return p.then((s) => (n >= s.count ? s : slice(s, n)));
}

function slice(s: Shape, n: number): Shape {
  return {
    ...s,
    count: n,
    positions: s.positions.subarray(0, n * 3),
    lum: s.lum.subarray(0, n),
    flags: s.flags.subarray(0, n),
  };
}

/** Synchronous cache read for the render loop. */
export const getShape = (id: ShapeId): Shape | undefined => cache.get(id);

const failed = new Set<ShapeId>();
export function prefetch(id: ShapeId): void {
  if (cache.has(id) || inflight.has(id) || failed.has(id)) return;
  loadShape(id).catch((e) => {
    failed.add(id);
    console.warn("[dots]", e);
  });
}
