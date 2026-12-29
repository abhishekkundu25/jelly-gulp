// The light on the ground of a pool, worked out and not painted: waves bend it, and where their light meets it is bright. A tile, the
// same at its left and right end, and each colour a little beside the others, as water breaks them.
in vec2 vAt;
out vec4 outColor;
const vec4 WAVES[8] = vec4[8](vec4(1, 2, 0.0, 1.0), vec4(2, -1, 1.9, 1.0), vec4(-2, 3, 4.1, 0.62), vec4(3, 1, 0.7, 0.66), vec4(-1, -4, 2.6, 0.46), vec4(4, -3, 5.2, 0.34), vec4(5, 2, 3.3, 0.30), vec4(-3, -5, 1.2, 0.26));

float bright(vec2 on, float far) {
  vec2 from = on;
  float xx = 0.0, yy = 0.0, xy = 0.0;
  for (int turn = 0; turn < 4; turn++) {
    vec2 bent = vec2(0.0);
    xx = yy = xy = 0.0;
    for (int i = 0; i < 8; i++) {
      vec4 w = WAVES[i];
      float long_ = length(w.xy), at = 6.2832 * dot(w.xy, from) + w.z + 0.50 * sqrt(long_) * uTime, high = w.w / (long_ * long_), s = sin(at), c = cos(at);
      bent -= high * w.xy * s, xx -= high * w.x * w.x * c, yy -= high * w.y * w.y * c, xy -= high * w.x * w.y * c;
    }
    from = on - far * bent / 6.2832;
  }
  return 1.0 / max(abs((1.0 + far * xx) * (1.0 + far * yy) - far * far * xy * xy), 0.09);
}
void main() {
  vec2 on = vAt / uView.zw + 0.5;
  vec3 light = vec3(bright(on, 0.66), bright(on, 0.70), bright(on, 0.74));
  outColor = vec4(min(max(light - 0.62, 0.0) * 0.42, 2.6), 1.0);
}
