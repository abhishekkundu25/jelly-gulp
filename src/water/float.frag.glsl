// Clouds of juice, drops of it, and bubbles.
precision highp float;
in vec2 vAt;
in vec4 vDye, vLook;
in float vKind;
out vec4 colour;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
void main() {
  float far = dot(vAt, vAt);
  if (far > 1.0) discard;
  if (vKind < 0.5) {
    // It curls: thin where the noise is low, and lit from above.
    vec2 p = vAt * 1.6 + 19.0 * vLook.x;
    float curls = noise(p + 0.9 * noise(1.7 * p + 0.8 * vLook.y)) , there = (1.0 - far) * (1.0 - far) * smoothstep(0.12, 0.75, curls + 0.35 * (1.0 - far));
    float much = there * vDye.a;
    colour = vec4(pow(vDye.rgb, vec3(1.5)) * (0.85 + 0.45 * vAt.y * there + 0.25 * curls), 1.0) * much;
    return;
  }
  if (vKind > 4.5) {
    // A pearl of a dash: a clear ball with a drop of juice in it. Once one can have it, it has a rim of gold and a soft light around it.
    vec2 p = 2.0 * vAt, q = (p - vec2(0.03, -0.07)) / 0.70;
    float r = length(p), wide = fwidth(r), ball = smoothstep(1.0 + wide, 1.0 - wide, r), high = sqrt(max(0.0, 1.0 - r * r)), gold = smoothstep(0.05, 0.12, vLook.y), s = length(q), drop = smoothstep(1.0 + 1.6 * wide, 1.0 - 1.6 * wide, s), deep = sqrt(max(0.0, 1.0 - s * s));
    vec3 m = vec3(p, high), k = vec3(q, deep), light = normalize(vec3(-0.40, 0.62, 0.68));
    vec3 juice = vDye.rgb * (0.78 + 0.50 * max(0.0, -k.y) + 0.25 * deep) + 0.35 * vDye.rgb * vDye.rgb, rim = mix(vec3(0.93, 1.0, 0.98), vec3(1.0, 0.80, 0.28), gold), shell = mix(vec3(0.90, 1.0, 0.98), vDye.rgb, 0.30);
    float edge = smoothstep(0.74, 0.95, r), clear_ = 0.30 + 0.30 * r * r;
    vec4 pearl = vec4(shell * clear_, clear_);
    pearl = mix(pearl, vec4(juice, 1.0), 0.95 * drop), pearl = mix(pearl, vec4(rim, 1.0), 0.85 * edge);
    pearl.rgb += vec3(1.0) * smoothstep(0.925, 0.965, dot(m, light)) + 0.25 * smoothstep(0.94, 0.98, dot(m, normalize(vec3(0.45, -0.60, 0.66))));
    float halo = pow(max(0.0, 2.0 - max(r, 1.0)), 2.5) * (0.10 + 0.32 * gold);
    vec3 around = mix(vec3(0.85, 1.0, 0.97), vec3(1.0, 0.84, 0.44), gold);
    colour = mix(vec4(around * halo, 0.6 * halo), pearl, ball) * vDye.a;
    return;
  }
  vec3 n = vec3(vAt, sqrt(1.0 - far));
  float edge = 1.0 - n.z, rim = smoothstep(1.0, 0.90, far), shine = smoothstep(0.94, 0.985, dot(n, normalize(vec3(-0.40, 0.62, 0.68))));
  if (vKind < 1.5) {
    // Clear jelly: light gathers low in it.
    vec3 dye = pow(vDye.rgb, vec3(1.4)), light = dye * (0.55 + 0.75 * max(0.0, -n.y) + 0.25 * edge);
    float much = mix(0.62, 0.95, edge) * rim * vDye.a;
    colour = vec4(light * much + shine * rim, much);
    return;
  }
  if (vKind > 3.5) {
    // A ripple: a thin ring that bends the light a little.
    float ring = exp(-pow((sqrt(far) - 0.80) / 0.085, 2.0)) * (0.55 + 0.45 * vAt.y);
    colour = vec4(vDye.rgb, 0.35) * ring * vDye.a;
    return;
  }
  if (vKind > 2.5) { colour = vec4(vDye.rgb * (0.8 + 0.3 * vAt.y), 1.0) * smoothstep(1.0, 0.45, far) * vDye.a; return; }
  float thin = 0.10 + 0.55 * edge * edge;
  colour = vec4(vec3(0.80, 0.97, 1.0) * thin + 0.9 * shine + 0.25 * smoothstep(0.90, 0.98, dot(n, normalize(vec3(0.45, -0.62, 0.64)))), thin * 0.7) * rim * vDye.a;
}
