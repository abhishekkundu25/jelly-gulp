in vec2 vUv; out vec4 outColor;
uniform vec4 uView; uniform float uClock;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
void main() {
  vec2 p = uView.xy + (vUv * 2.0 - 1.0) / uView.zw;
  float h = vUv.y;
  vec3 c = mix(vec3(0.02, 0.24, 0.40), vec3(0.20, 0.72, 0.80), smoothstep(0.0, 1.0, h));
  float ray = noise(vec2((p.x + 0.45 * p.y) * 0.9 + 0.1 * uClock, 0.15 * uClock));
  c += vec3(0.20, 0.26, 0.20) * pow(ray, 3.0) * h;
  // Something behind, to see how it is bent.
  for (int i = 0; i < 3; i++) { float s = float(i); vec2 q = p * (0.55 + 0.2 * s) + vec2(7.0 * s, 3.0 * s), cell = floor(q); vec2 o = q - cell - 0.5 - 0.25 * (vec2(hash(cell), hash(cell + 9.0)) - 0.5); float r = 0.08 + 0.12 * hash(cell + 4.0); c = mix(c, c * 1.25 + 0.05, 0.55 * smoothstep(r, r - 0.03, length(o)) * step(0.45, hash(cell + 2.0))); }
  outColor = vec4(c, 1);
}
