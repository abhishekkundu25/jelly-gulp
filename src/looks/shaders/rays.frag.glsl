// Light in shafts through all of the water, before everybody who swims in it. A small picture that is laid over the large one.
in vec2 vAt;
out vec4 outColor;
uniform sampler2D uJuice;
uniform float uBeams;
void main() {
  vec2 at = patternAt(vAt);
  float high = clamp(0.5 + vAt.y / uView.w, 0.0, 1.0), side = clamp(0.5 - vAt.x / uView.z, 0.0, 1.0);
  float rays = shaftsAt(at, 0.83) * (0.10 + 0.90 * pow(high, 1.4)) * (0.45 + 0.55 * side) + 0.55 * shaftsAt(at * 1.35 + 7.0, 0.27) * pow(high, 2.0);
  rays *= smoothstep(0.0, -0.4 * uDrift.y, uView.y + vAt.y - uTall);
  // Whatever juice hangs in the water on the way of the light dyes it from there on.
  vec3 dyed = vec3(1.0);
  float glows = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 juice = textureLod(uJuice, (vAt + uDrift.y * (0.4 + 1.5 * float(i)) * vec2(-SLANT, 1.0)) / uView.zw + 0.5, 0.0);
    float much = 1.0 - exp(-1.6 * juice.a);
    dyed *= mix(vec3(1.0), juice.rgb / max(juice.a, 1e-3), 0.85 * much), glows += 0.30 * much;
  }
  outColor = vec4(uLight * dyed * dyed * (uBeams * rays * (1.0 + 1.2 * glows) + 0.45 * glows * (0.4 + 0.6 * high)) * 0.17, 0.0);
}
