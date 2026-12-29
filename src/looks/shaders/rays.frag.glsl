// Light in shafts through all of the water, before everybody who swims in it. A small picture that is laid over the large one.
in vec2 vAt;
out vec4 outColor;
void main() {
  vec2 at = patternAt(vAt);
  float high = clamp(0.5 + vAt.y / uView.w, 0.0, 1.0), side = clamp(0.5 - vAt.x / uView.z, 0.0, 1.0);
  float rays = shaftsAt(at, 0.83) * (0.10 + 0.90 * pow(high, 1.4)) * (0.45 + 0.55 * side) + 0.55 * shaftsAt(at * 1.35 + 7.0, 0.27) * pow(high, 2.0);
  rays *= smoothstep(0.0, -0.4 * uDrift.y, uView.y + vAt.y - uTall);
  outColor = vec4(uLight * rays * 0.17, 0.0);
}
