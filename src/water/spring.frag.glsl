// Bubbles that rise in a stream. A column is a calm one, a jet is thin while it gathers and then white with speed.
precision highp float;
in vec2 vAt;
in vec4 vLook; // how strong it blows, how far it has gathered, and whether it is a jet
out vec4 colour;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  float blows = vLook.x, gathers = vLook.y * (1.0 - blows), jet = vLook.z, much = max(blows, 0.55 * gathers * gathers);
  float x = vAt.x + 0.10 * sin(1.3 * vAt.y - 3.0 * uTime * (1.0 + 2.0 * jet)) + 0.05 * sin(3.1 * vAt.y - 7.0 * uTime), thin = mix(1.0, 0.45, gathers), off = abs(x) / (0.80 * thin);
  float inside = smoothstep(1.0, 0.35, off), core = exp(-4.0 * off * off);
  vec3 light = vec3(1.0, 0.95, 0.93);
  // Light that stands in it, in long streaks that rise.
  float streak = 0.5 + 0.5 * sin(9.0 * x + 1.6 * sin(0.9 * vAt.y - 4.0 * uTime * (1.0 + jet)));
  float veil = much * inside * (0.10 + 0.08 * streak + jet * (0.26 * core + 0.30 * core * streak));
  vec4 sum = vec4(light * veil, veil);
  for (int i = 0; i < 4; i++) {
    float n = float(i), k = 3.0 + 1.9 * n, fast = (3.4 - 0.45 * n) * mix(1.0, 3.6, jet), tall_ = mix(1.0, 0.55, jet * blows);
    vec2 p = vec2(x * k + 7.3 * n, (vAt.y - fast * uTime) * k * tall_), cell = floor(p);
    float a = hash(cell + 17.0 * n), b = hash(cell + 5.1 + 3.0 * n), r = 0.14 + 0.32 * a * a;
    vec2 o = (p - cell - 0.5 - (1.0 - 2.0 * r) * vec2(b - 0.5, fract(37.0 * a) - 0.5)) / r;
    float far = dot(o, o);
    if (fract(53.0 * b + 11.0 * a) > (0.62 + 0.26 * jet) * much * inside + 0.05 * much || far > 1.0) continue;
    vec3 m = vec3(o, sqrt(1.0 - far));
    float rim = smoothstep(1.0, 0.86, far), edge = 1.0 - m.z, shine = smoothstep(0.93, 0.98, dot(m, normalize(vec3(-0.40, 0.62, 0.68)))), there = rim * (0.12 + 0.62 * edge * edge + 0.25 * jet * blows) * smoothstep(1.05, 0.85, off);
    sum = vec4(light * there + shine * rim * 0.95, there) + sum * (1.0 - there);
  }
  colour = sum;
}
