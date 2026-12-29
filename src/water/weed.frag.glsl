// Clear green jelly: light goes through it, most at its thin edges and its tip.
precision highp float;
uniform vec3 uLight, uLow;
in vec2 vAt;
in vec3 vOut;
in vec2 vSeed;
out vec4 colour;
void main() {
  float v = vAt.x, round_ = sqrt(max(0.0, 1.0 - v * v));
  vec3 n = normalize(vec3(vOut.xy * v, round_ + 0.05)), dye = mix(vec3(0.05, 0.42, 0.20), vec3(0.42, 0.72, 0.14), 0.75 * vAt.y + 0.25 * vSeed.x);
  float edge = 1.0 - round_, shine = pow(max(0.0, dot(n, normalize(vec3(-0.4, 0.55, 0.73)))), 40.0);
  vec3 light = dye * (0.55 + 0.55 * vAt.y + 0.55 * edge) * uLight + 0.05 * shine;
  light = mix(pow(uLow, vec3(2.2)), light, 0.55 + 0.25 * vSeed.y + 0.20 * vAt.y);
  // Whoever swims behind it is still seen.
  float much = (0.66 - 0.20 * vSeed.y + 0.24 * edge) * smoothstep(1.0, 0.90, abs(v)) * smoothstep(0.0, 0.05, vAt.y);
  colour = vec4(light * much + 0.35 * shine * much, much);
}
