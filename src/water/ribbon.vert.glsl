// What a dash leaves for a moment: two clear ribbons of light, from behind the fins at your sides to where they have closed behind you.
precision highp float;
uniform vec2 uSea;
uniform vec4 uPath[2 * JOINTS]; // beside the middle of the view, and how far aside its edge is
in vec4 eachDye; // its colour, and how much of it one sees
out vec2 vAt;
out vec4 vDye;
void main() {
  int i = gl_VertexID >> 1;
  float side = float(gl_VertexID & 1) * 2.0 - 1.0;
  vec4 at = uPath[gl_InstanceID * JOINTS + i];
  vAt = vec2(side, float(i) / float(JOINTS - 1)), vDye = eachDye;
  gl_Position = vec4((at.xy + side * at.zw) * uSea, 0.0, 1.0);
}
