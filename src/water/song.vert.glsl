precision highp float;
uniform vec4 uView;
in vec4 eachLook;
out vec2 vAt;
out vec4 vLook;
void main() {
  vec2 at = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vAt = 0.5 * at * uView.zw, vLook = eachLook;
  gl_Position = vec4(at, 0.0, 1.0);
}
