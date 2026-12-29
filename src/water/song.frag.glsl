// A song: rings of light that spread from where the whale is. Three of them, close behind each other, bent a little by the water.
precision highp float;
in vec2 vAt; // beside the middle of the view
in vec4 vLook; // how far it has come, how much of it is left, and from where
out vec4 colour;
void main() {
  vec2 from = vAt - vLook.zw;
  float a = atan(from.y, from.x), far = length(from) - vLook.x + 0.14 * sin(7.0 * a + 1.3 * uTime) + 0.05 * sin(19.0 * a - 2.0 * uTime), much = 0.0;
  for (int i = 0; i < 3; i++) { float d = far + 1.9 * float(i), wide = 0.42 + 0.14 * float(i); much += (0.85 - 0.22 * float(i)) * (d < 0.0 ? exp(-abs(d) / (1.5 * wide)) : exp(-d * d / (wide * wide * 0.12))); }
  colour = vec4(mix(uLight, vec3(1.0, 0.88, 0.66), 0.6), 1.0) * clamp(much * vLook.y, 0.0, 0.8);
}
