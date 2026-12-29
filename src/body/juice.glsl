// What sloshes in your clear belly (src/body/juice.ts), seen through its skin. `p` is how far behind the nose and how high, on the straight body.
uniform sampler2D uJuice; // what is left of white light, times how much of it is there
uniform vec2 uUp; // where up is on the straight body
uniform vec4 uBubbles[16];
vec4 juiceAt(vec2 p) { return texture(uJuice, (p - vec2(-0.06, -0.65)) / vec2(1.5, 1.3)); }
vec3 juiceIn(vec3 light, vec2 p, vec3 n, float thick, vec3 behind, vec3 sun, vec3 gathers) {
  // Its surface is seen a little from above: behind the line where it ends at the skin lies more of it.
  vec4 here = juiceAt(p), below = juiceAt(p - 0.075 * n.z * uUp);
  float soft = max(1.2 * fwidth(here.a), 0.03), is = smoothstep(0.42 - soft, 0.42 + soft, here.a), top = smoothstep(0.42 - soft, 0.42 + soft, below.a) * (1.0 - is), through = 0.30 + 0.85 * thick;
  vec3 takes = absorbOf(here.rgb / max(here.a, 1e-3)), pale = exp(-0.26 * takes), under = absorbOf(below.rgb / max(below.a, 1e-3));
  vec3 juice = behind * exp(-0.80 * through * takes) * 0.75 + sun * pale * (0.20 + gathers + 0.20 * max(dot(n, LIGHT), 0.0)) + sun * exp(-0.60 * takes) * 0.22;
  // Light gathers under its surface.
  juice += sun * pale * 0.34 * is * smoothstep(0.75, 0.45, here.a) * max(dot(normalize(n.xy + uUp.yy * vec2(0.0, 1.0)), vec2(0.0, 1.0)), 0.0);
  light = mix(light, sun * exp(-0.10 * under) * 0.62 + 0.30 * behind * exp(-0.12 * under), 0.80 * top);
  light = mix(light, juice, 0.94 * is);
  for (int i = 0; i < 16; i++) {
    vec4 b = uBubbles[i];
    vec2 o = (p - b.xy) / max(b.z, 1e-4);
    float far = dot(o, o);
    if (b.z > 0.004 && far < 1.0) light = mix(light, light * (1.10 - 0.35 * far) + sun * (0.55 * smoothstep(0.55, 0.95, far) * smoothstep(0.1, -0.9, o.y) + 1.1 * smoothstep(0.16, 0.05, length(o - vec2(0.34, 0.38)))), smoothstep(1.0, 0.85, far));
  }
  return light;
}
