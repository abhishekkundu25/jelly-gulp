in vec2 vFrom;
in vec4 vColour;
out vec4 outColor;
void main() {
  float far = dot(vFrom, vFrom), much = max(1.0 - far, 0.0);
  much *= much * exp(-1.6 * far);
  outColor = vColour * much;
}
