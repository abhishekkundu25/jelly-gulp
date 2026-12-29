precision highp float;
uniform sampler2D uScene;
in vec2 vAt;
out vec4 colour;
void main() {
  vec3 light = texture(uScene, 0.5 + 0.5 * vAt).rgb;
  light = light / (1.0 + max(vec3(0.0), light - 0.8) * 0.8);
  colour = vec4(pow(clamp(light, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}
