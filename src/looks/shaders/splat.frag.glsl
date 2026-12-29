in vec2 vFrom;
in vec4 vDye;
out vec4 outColor;
void main() {
  float much = max(1.0 - dot(vFrom, vFrom), 0.0);
  outColor = vec4(vDye.rgb, 1.0) * much * much * vDye.a;
}
