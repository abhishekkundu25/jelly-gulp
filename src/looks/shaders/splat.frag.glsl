in vec2 vFrom;
in vec4 vDye;
out vec4 outColor;
void main() {
  float far = dot(vFrom, vFrom), much = max(1.0 - far, 0.0);
  outColor = vec4(vDye.rgb, 1.0) * much * much * vDye.a;
}
