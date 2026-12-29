// Light in the water around somebody, or shade: a soft round patch.
in vec3 position;
in vec4 eachPlace; // where, and half its width and height
in vec4 eachWay; // how it lies, and how much of it there is
in vec4 eachDye;
out vec2 vFrom;
out vec4 vColour;
void main() {
  vFrom = position.xy;
  vColour = vec4(eachDye.rgb, 1.0) * eachWay.z;
  vec2 at = mat2(eachWay.x, eachWay.y, -eachWay.y, eachWay.x) * (position.xy * eachPlace.zw);
  gl_Position = vec4((eachPlace.xy + at) * uSea, 0.0, 1.0);
}
