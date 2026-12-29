precision highp float;
uniform vec2 uSea;
in vec4 eachPlace, eachDye, eachLook;
out vec2 vAt;
out vec4 vDye, vLook;
out float vKind;
void main() {
  vAt = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vDye = eachDye, vLook = eachLook, vKind = eachPlace.w;
  gl_Position = vec4((eachPlace.xy + eachPlace.z * vAt) * uSea, 0.0, 1.0);
}
