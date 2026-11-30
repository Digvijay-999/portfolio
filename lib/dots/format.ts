// DOTS v1 decoder. Format spec: scripts/dotsfile.py.
// Header (16 bytes, little-endian): "DOTS", u16 version 1, u16 reserved, u32 count, f32 scale.
// Body: i16 xyz * count, u8 luminance * count, u8 flags * count.

export const N_POINTS = 24000;

export const FLAG_ACCENT_BIG = 1;
export const FLAG_ACCENT_SMALL = 2;
export const FLAG_FLOW = 4;

export type Dots = {
  count: number;
  positions: Float32Array; // count * 3
  lum: Float32Array; // 0..1
  flags: Float32Array; // raw flag byte as float, decoded with ints in the shader
};

export function decodeDots(buf: ArrayBuffer, maxPoints?: number): Dots {
  if (buf.byteLength < 16) throw new Error("DOTS: file too short");
  const view = new DataView(buf);
  const magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  if (magic !== "DOTS") throw new Error("DOTS: bad magic");
  const version = view.getUint16(4, true);
  if (version !== 1) throw new Error(`DOTS: unsupported version ${version}`);
  const total = view.getUint32(8, true);
  const scale = view.getFloat32(12, true);
  if (buf.byteLength !== 16 + total * 8) throw new Error("DOTS: size does not match count");

  // The file is shuffled with a fixed seed, so any prefix is a fair subsample.
  const n = Math.min(total, maxPoints ?? total);
  const q = new Int16Array(buf, 16, total * 3);
  const l8 = new Uint8Array(buf, 16 + total * 6, total);
  const f8 = new Uint8Array(buf, 16 + total * 7, total);

  const positions = new Float32Array(n * 3);
  const lum = new Float32Array(n);
  const flags = new Float32Array(n);
  const k = scale / 32767;
  for (let i = 0; i < n * 3; i++) positions[i] = q[i] * k;
  for (let i = 0; i < n; i++) {
    lum[i] = l8[i] / 255;
    flags[i] = f8[i];
  }
  return { count: n, positions, lum, flags };
}
