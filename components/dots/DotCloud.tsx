"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { N_POINTS } from "@/lib/dots/format";
import { getShape, loadShape, prefetch, type ShapeId } from "@/lib/dots/shapes";
import { chapters, dots, HALF_H, notify, resolve, view } from "@/lib/dots/store";
import { fragmentShader, vertexShader } from "./shader";

const ASSEMBLE_DELAY = 0.4; // s of scattered drift before the dots fly in
const ASSEMBLE_DUR = 2.2;

declare global {
  interface Window {
    __dots?: typeof dots;
    __dotsRenders?: number;
    __dotsFrames?: number;
  }
}

function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Side = "F" | "T";

// One cloud for the life of the page (the canvas never remounts), so its GPU objects live at module scope.
let cloud: { geometry: THREE.BufferGeometry; material: THREE.ShaderMaterial } | null = null;
const bound: { F: ShapeId | null; T: ShapeId | null } = { F: null, T: null };

function getCloud() {
  if (cloud) return cloud;
  const g = new THREE.BufferGeometry();
  const from = new THREE.BufferAttribute(new Float32Array(N_POINTS * 3), 3);
  g.setAttribute("position", from); // three needs `position` for the draw count; it shares aFrom
  g.setAttribute("aFrom", from);
  g.setAttribute("aTo", new THREE.BufferAttribute(new Float32Array(N_POINTS * 3), 3));
  g.setAttribute("aLumF", new THREE.BufferAttribute(new Float32Array(N_POINTS), 1));
  g.setAttribute("aLumT", new THREE.BufferAttribute(new Float32Array(N_POINTS), 1));
  g.setAttribute("aFlagF", new THREE.BufferAttribute(new Float32Array(N_POINTS), 1));
  g.setAttribute("aFlagT", new THREE.BufferAttribute(new Float32Array(N_POINTS), 1));
  const rand = new Float32Array(N_POINTS);
  const R = seeded(20261130);
  for (let i = 0; i < N_POINTS; i++) rand[i] = R();
  g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);

  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader,
    fragmentShader,
    uniforms: {
      uMorph: { value: 0 },
      uAssemble: { value: 0 },
      uTime: { value: 0 },
      uScale: { value: 0.92 },
      uPR: { value: 1 },
      uIdle: { value: 1 },
      uSwirl: { value: 1 },
      uFlowF: { value: 0 },
      uFlowT: { value: 0 },
      uFocusAmount: { value: 0 },
      uFocusMask: { value: 0 },
      uSpread: { value: 0 },
      uOpacity: { value: 1 },
      uOffset: { value: new THREE.Vector2() },
      uMouse: { value: new THREE.Vector2(9, 9) },
      uRot: { value: new THREE.Vector2() },
      uInk: { value: new THREE.Vector3(0.925, 0.92, 0.9) },
      uAccent: { value: new THREE.Vector3(1.0, 0.416, 0.239) },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  cloud = { geometry: g, material: m };
  return cloud;
}

/** Copy a loaded shape into the from/to buffers. False while it is still loading. */
function bind(side: Side, id: ShapeId): boolean {
  if (bound[side] === id) return true;
  const s = getShape(id);
  if (!s) {
    prefetch(id);
    return false;
  }
  const { geometry, material } = getCloud();
  const pos = geometry.getAttribute(side === "F" ? "aFrom" : "aTo") as THREE.BufferAttribute;
  const lum = geometry.getAttribute(`aLum${side}`) as THREE.BufferAttribute;
  const flg = geometry.getAttribute(`aFlag${side}`) as THREE.BufferAttribute;
  (pos.array as Float32Array).set(s.positions);
  (lum.array as Float32Array).set(s.lum);
  (flg.array as Float32Array).set(s.flags);
  pos.needsUpdate = lum.needsUpdate = flg.needsUpdate = true;
  material.uniforms[`uFlow${side}`].value = s.flowExtent;
  bound[side] = id;
  return true;
}

export default function DotCloud({ lowTier }: { lowTier: boolean }) {
  const gl = useThree((s) => s.gl);

  // Dev check that the cloud never re-renders per frame: counts commits, read by the e2e test.
  useEffect(() => {
    window.__dotsRenders = (window.__dotsRenders ?? 0) + 1;
  });

  // Quality tier: phones and slow machines draw the first 12,000 points (the files are shuffled).
  const probe = useRef({ frames: 0, time: 0, done: false });
  useEffect(() => {
    const n = lowTier ? N_POINTS / 2 : N_POINTS;
    getCloud().geometry.setDrawRange(0, n);
    dots.count = n;
    notify();
  }, [lowTier]);

  // Pointer, from window listeners (the canvas itself ignores pointer events).
  const pointer = useRef({ tx: 9, ty: 9, mx: 9, my: 9, rx: 0, ry: 0, last: 0 });
  useEffect(() => {
    const p = pointer.current;
    const move = (e: PointerEvent) => {
      p.tx = (e.clientX / window.innerWidth) * 2 - 1;
      p.ty = -((e.clientY / window.innerHeight) * 2 - 1);
      p.last = performance.now();
    };
    const leave = () => {
      p.tx = 9;
      p.ty = 9;
    };
    // Touch has no hover: when the finger lifts or the browser takes over to scroll, let the dots settle.
    const up = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") leave();
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
    };
  }, []);

  // Assembly clock starts once the hero shape is in memory.
  const clock = useRef({ start: -1, t: 0 });
  useEffect(() => {
    let live = true;
    loadShape("hero").then(
      () => {
        if (live) clock.current.start = performance.now() / 1000;
      },
      () => {
        // Without the hero there is nothing to assemble: fall back to the still images.
        dots.webgl = false;
        document.documentElement.classList.add("no-webgl");
        notify();
      },
    );
    return () => {
      live = false;
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const { geometry, material } = getCloud();
    const u = material.uniforms;
    const reduce = dots.reducedMotion;
    const now = performance.now() / 1000;
    window.__dotsFrames = (window.__dotsFrames ?? 0) + 1;

    // Frame-time probe while the intro runs: under ~45 fps drops to 12,000 points.
    const pr = probe.current;
    // Hitches (tab switches, decode work) are skipped so one long frame can't lock in the low tier.
    if (!pr.done && clock.current.start > 0 && delta < 0.1) {
      pr.frames++;
      pr.time += delta;
      if (pr.frames >= 90) {
        pr.done = true;
        if (pr.time / pr.frames > 1 / 45 && dots.count > N_POINTS / 2) {
          geometry.setDrawRange(0, N_POINTS / 2);
          dots.count = N_POINTS / 2;
          notify();
        }
      }
    }

    const aspect = state.size.width / Math.max(state.size.height, 1);
    resolve({ aspect, halfH: HALF_H });

    // Keep the current and next sections' shapes warm.
    const list = chapters();
    for (const r of list) if (r.entry > 0 || r.order === 0) r.shapes.forEach(prefetch);
    const k = list.findLastIndex((r) => r.entry > 0);
    list[k + 1]?.shapes.forEach(prefetch);

    // Bind the pair; if the target isn't loaded yet, hold on the source.
    const okF = bind("F", dots.fromId);
    const okT = bind("T", dots.toId);
    if (!okF && okT) bind("F", dots.toId);
    const morph = okT ? dots.morph : 0;

    // Assembly
    const c = clock.current;
    let asm = 0;
    if (c.start > 0) asm = reduce ? 1 : Math.min(1, Math.max(0, (now - c.start - ASSEMBLE_DELAY) / ASSEMBLE_DUR));
    dots.assemble = asm;
    if (asm >= 1 && !dots.assembled) {
      dots.assembled = true;
      notify();
    }
    if (!reduce) c.t += dt;

    // Mouse: world coords at the shape plane, smoothed; no repel when the pointer is away.
    const p = pointer.current;
    const halfW = HALF_H * aspect;
    const away = p.tx === 9;
    const k1 = 1 - Math.pow(1 - 0.15, dt * 60);
    const k2 = 1 - Math.pow(1 - 0.05, dt * 60);
    if (away) {
      p.mx = 9;
      p.my = 9;
    } else {
      const wx = p.tx * halfW;
      const wy = p.ty * HALF_H;
      p.mx = p.mx === 9 ? wx : p.mx + (wx - p.mx) * k1;
      p.my = p.my === 9 ? wy : p.my + (wy - p.my) * k1;
    }
    const trx = away ? 0 : p.tx * 0.35;
    const trY = away ? 0 : -p.ty * 0.18;
    p.rx += ((reduce ? 0 : trx + Math.sin(c.t * 0.25) * 0.08) - p.rx) * k2;
    p.ry += ((reduce ? 0 : trY) - p.ry) * k2;

    u.uMorph.value = morph;
    u.uAssemble.value = asm;
    u.uTime.value = c.t;
    u.uIdle.value = reduce ? 0 : 1;
    u.uSwirl.value = reduce ? 0 : 1;
    u.uScale.value = dots.scale;
    u.uPR.value = state.gl.getPixelRatio();
    u.uFocusMask.value = dots.focusMask >>> 0;
    u.uFocusAmount.value = dots.focusAmount;
    u.uSpread.value = dots.spread;
    u.uOpacity.value = dots.opacity * (1 - 0.82 * view.dim);
    (u.uOffset.value as THREE.Vector2).set(dots.offset.x, dots.offset.y);
    (u.uMouse.value as THREE.Vector2).set(reduce ? 9 : p.mx, reduce ? 9 : p.my);
    (u.uRot.value as THREE.Vector2).set(p.rx, p.ry);
    dots.pointer.x = p.mx;
    dots.pointer.y = p.my;
    dots.pointer.t = p.last;
    dots.rot.x = p.rx;
    dots.rot.y = p.ry;
  });

  useEffect(() => {
    window.__dots = dots;
    gl.setClearColor("#0a0a0b", 1);
  }, [gl]);

  const c = getCloud();
  return <points geometry={c.geometry} material={c.material} frustumCulled={false} />;
}
