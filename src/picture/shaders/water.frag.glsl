// A plain stand-in for the light in the water and the ground, until src/looks draws them.
precision highp float;
uniform vec4 uView;
uniform float uTime, uTall;
uniform vec3 uHigh, uMiddle, uLow, uGround, uLight;
in vec2 vAt;
out vec4 colour;
void main() {
  vec2 at = uView.xy + 0.5 * vAt * uView.zw;
  float high = clamp(at.y / uTall, 0.0, 1.0), size = uView.w;
  vec3 low = pow(uLow, vec3(2.2)), middle = pow(uMiddle, vec3(2.2)), top = pow(uHigh, vec3(2.2));
  float shown = 0.5 + 0.5 * vAt.y;
  vec3 light = mix(mix(low, middle, smoothstep(-0.1, 0.55, 0.5 * high + 0.5 * shown)), top, smoothstep(0.45, 1.15, 0.5 * high + 0.55 * shown));
  float aslant = (at.x + 0.35 * at.y) / size;
  float rays = sin(9.0 * aslant + 0.3 * uTime) * sin(5.3 * aslant - 0.21 * uTime + 1.0) + 0.5 * sin(17.0 * aslant + 0.17 * uTime);
  light += pow(uLight, vec3(2.2)) * 0.10 * max(0.0, rays) * smoothstep(0.0, 1.0, shown);
  float ground = 0.9 + 0.35 * sin(0.31 * at.x) + 0.2 * sin(0.83 * at.x + 1.0);
  light = mix(light, pow(uGround, vec3(2.2)) * (0.75 + 0.25 * shown), smoothstep(0.02 * size, -0.02 * size, at.y - ground));
  colour = vec4(light, 1.0);
}
