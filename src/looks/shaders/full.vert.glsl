out vec2 vAt; // beside the middle of the view
void main() {
  vec2 uv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
  vAt = (uv - 0.5) * uView.zw;
}
