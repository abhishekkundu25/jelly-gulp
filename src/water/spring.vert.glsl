precision highp float;
uniform vec2 uSea;
uniform vec4 uView;
in vec4 eachPlace, eachLook;
out vec2 vAt; // across it, -1 to 1, and how high in the sea, in its half widths
out vec4 vLook;
void main() {
  vec2 at = vec2(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1));
  float high = mix(eachPlace.y, eachPlace.w, at.y);
  vAt = vec2(at.x, (high + uView.y) / eachPlace.z), vLook = eachLook;
  gl_Position = vec4(vec2(eachPlace.x + eachPlace.z * at.x, high) * uSea, 0.0, 1.0);
}
