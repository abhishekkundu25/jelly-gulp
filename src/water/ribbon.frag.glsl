precision highp float;
in vec2 vAt;
in vec4 vDye;
out vec4 colour;
void main() {
  // A thin film: clear in its middle, bright where it is turned to its edge, with one fine line of light on it.
  float a = abs(vAt.x), rim = smoothstep(0.35, 0.85, a) * smoothstep(1.0, 0.88, a), line = exp(-pow((vAt.x + 0.35) / 0.16, 2.0)), there = smoothstep(0.0, 0.10, vAt.y) * pow(1.0 - vAt.y, 0.8) * vDye.a;
  vec3 light = vDye.rgb * (0.60 + 0.80 * rim) + vec3(1.1) * line;
  float much = clamp(0.34 + 0.60 * rim + 0.60 * line, 0.0, 1.0) * smoothstep(1.0, 0.90, a) * there;
  colour = vec4(light, 1.0) * much;
}
