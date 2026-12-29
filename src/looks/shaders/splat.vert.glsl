// Thick juice in the water, first as soft spots that add up: where many are, it is one body.
in vec4 eachPlace; // beside the middle of the view, how large, and a number of its own
in vec4 eachDye; // its colour, and how much of it there is
out vec2 vFrom;
out vec4 vDye;
void main() {
  vFrom = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vDye = eachDye;
  gl_Position = vec4((eachPlace.xy + eachPlace.z * vFrom) * uSea, 0.0, 1.0);
}
