// Ported from docs/prototype/index.html. GLSL3 through THREE.ShaderMaterial (three adds #version and
// the fragment shader declares its own output). Flags are decoded with ints: bit 0 big accent, bit 1 small accent,
// bit 2 flow, bits 3-7 group id.

export const vertexShader = /* glsl */ `
in vec3 aFrom;
in vec3 aTo;
in float aLumF;
in float aLumT;
in float aFlagF;
in float aFlagT;
in float aRand;

uniform float uMorph;
uniform float uAssemble;
uniform float uTime;
uniform float uScale;
uniform float uPR;
uniform float uIdle;
uniform float uSwirl;
uniform float uFlowF;
uniform float uFlowT;
uniform float uFocusAmount;
uniform float uSpread;
uniform uint uFocusMask;
uniform vec2 uOffset;
uniform vec2 uMouse;
uniform vec2 uRot;

out float vLum;
out float vAcc;
out float vFade;
out float vFocus;

float hash(float n) { return fract(sin(n) * 43758.5453); }
float inMask(int g) { return g == 0 ? 0.0 : float((uFocusMask >> uint(g)) & 1u); }

void main() {
  float r = aRand;
  float d = r * 0.4;
  float m = smoothstep(d, d + 0.6, uMorph);
  vec3 dir = normalize(vec3(hash(r * 13.1) - 0.5, hash(r * 7.7) - 0.5, hash(r * 3.3) - 0.5) + 1e-4);

  int fF = int(aFlagF + 0.5);
  int fT = int(aFlagT + 0.5);

  // FLOW dots travel along x and wrap inside their own shape's extent.
  vec3 a = aFrom;
  vec3 b = aTo;
  float run = uTime * 0.08 * (0.7 + r * 0.6);
  if ((fF & 4) != 0 && uFlowF > 0.0) a.x = -uFlowF + mod(a.x + uFlowF + run, 2.0 * uFlowF);
  if ((fT & 4) != 0 && uFlowT > 0.0) b.x = -uFlowT + mod(b.x + uFlowT + run, 2.0 * uFlowT);

  vec3 p = mix(a, b, m);
  p += dir * sin(m * 3.14159) * 0.22 * uSwirl;
  p += uIdle * 0.007 * vec3(sin(uTime * 1.3 + r * 40.0), cos(uTime * 1.1 + r * 31.0), sin(uTime * 0.9 + r * 17.0));
  p += dir * uSpread * (0.5 + hash(r * 5.3));

  // Assembly from a wide scatter sphere.
  vec3 sc = dir * (2.0 + 1.6 * hash(r * 91.7));
  float gather = smoothstep(r * 0.55, r * 0.55 + 0.45, uAssemble);
  p = mix(sc, p, gather);

  float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
  p *= uScale;
  p.xy += uOffset;

  // The cursor parts the dots.
  vec2 dm = p.xy - uMouse;
  float dl = length(dm);
  p.xy += (dm / max(dl, 1e-4)) * 0.08 * smoothstep(0.2, 0.0, dl) * gather;

  vec4 cp = projectionMatrix * vec4(p.x, p.y, p.z - 3.2, 1.0);
  gl_Position = cp;

  float lum = mix(aLumF, aLumT, m);
  float accF = (fF & 3) != 0 ? 1.0 : 0.0;
  float accT = (fT & 3) != 0 ? 1.0 : 0.0;
  float bigF = (fF & 1) != 0 ? 1.0 : 0.0;
  float bigT = (fT & 1) != 0 ? 1.0 : 0.0;
  float acc = mix(accF, accT, m);
  float big = step(0.5, mix(bigF, bigT, m));
  float focus = mix(inMask(fF >> 3), inMask(fT >> 3), m);

  float size = (1.5 + 1.7 * lum + big * 9.0) * (1.0 + 0.55 * focus * uFocusAmount);
  gl_PointSize = size * uPR * (3.2 / cp.w) * mix(0.75, 1.0, min(uScale, 1.0));

  vLum = lum;
  vAcc = acc;
  vFade = 0.35 + 0.65 * gather;
  vFocus = focus;
}
`;

export const fragmentShader = /* glsl */ `
in float vLum;
in float vAcc;
in float vFade;
in float vFocus;

uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uFocusAmount;
uniform float uOpacity;

out vec4 outColor;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float s = smoothstep(0.5, 0.12, d);
  float ac = smoothstep(0.3, 0.5, vAcc);
  vec3 col = mix(uInk * (0.30 + 0.70 * vLum), uAccent, ac);
  // Focused groups warm toward the accent and brighten; the rest dims.
  col = mix(col, uAccent, vFocus * uFocusAmount * 0.85);
  float k = s * vFade * (0.42 + 0.48 * vLum + 0.4 * ac);
  k *= mix(1.0, mix(0.42, 1.8, vFocus), uFocusAmount);
  outColor = vec4(col * k * uOpacity, 1.0);
}
`;
