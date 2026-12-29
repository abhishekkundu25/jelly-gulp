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
    // What a dash has left: a bead of bright jelly, and a soft light around it that says that it can be eaten.
    float r = sqrt(far) * 2.6, wide = fwidth(r), there = smoothstep(1.0 + wide, 1.0 - wide, r), halo = pow(max(0.0, 1.0 - max(0.0, r - 0.9) / 1.7), 2.6) * 0.42 * vDye.a;
    vec3 m = vec3(vAt * 2.6, sqrt(max(0.0, 1.0 - r * r))), body = pow(vDye.rgb, vec3(1.25)) * (0.80 + 0.55 * max(0.0, -m.y) + 0.30 * m.z) + vec3(0.16, 0.12, 0.05) * m.z;
    float glint = smoothstep(0.90, 0.96, dot(m, normalize(vec3(-0.40, 0.62, 0.68)))), much = mix(0.80, 0.97, 1.0 - m.z);
    vec3 warm = mix(vDye.rgb, vec3(1.0, 0.86, 0.50), 0.6);
    colour = mix(vec4(warm * halo, 0.55 * halo), vec4(body * much + 0.95 * glint, much), there * vDye.a);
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
