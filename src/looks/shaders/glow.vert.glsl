// The light that somebody throws around, or takes away: a soft round patch.
in vec3 position;
in vec4 eachPlace; // where, and half its width and height
in vec4 eachWay; // how it lies, how much light, and how much it takes
in vec4 eachDye;
out vec2 vFrom;
out vec4 vColour;
void main() {
  vFrom = position.xy;
  vColour = vec4(eachDye.rgb * eachWay.z, eachWay.w);
  vec2 at = mat2(eachWay.x, eachWay.y, -eachWay.y, eachWay.x) * (position.xy * eachPlace.zw);
  gl_Position = vec4((eachPlace.xy + at) * uSea, 0.0, 1.0);
}
