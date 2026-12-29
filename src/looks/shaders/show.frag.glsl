// The sea on the screen, with what is too fine for half the size: grains of sugar on the ground, and dust that floats in the light.
in vec2 vAt;
out vec4 outColor;
uniform sampler2D uBehind;
void main() {
  vec4 sea = textureLod(uBehind, vAt / uView.zw + 0.5, 0.0);
  vec3 light = sea.rgb;
  vec2 at = uView.xy + vAt;
  float sugar = at.y < 2.5 ? smoothstep(0.0, 0.8, duneAt(at.x) - at.y) * (1.0 - sea.a) : 0.0;
  if (sugar > 0.0) {
    vec2 grid = at * 15.0, cell = floor(grid);
    float a = hash12(cell), b = hash12(cell + 31.7), size = 0.10 + 0.22 * a, far = length(grid - cell - 0.5 - (1.0 - 2.0 * size) * vec2(b - 0.5, fract(61.0 * a) - 0.5)), grain = smoothstep(size + 15.0 * uPixel, size * 0.5, far);
    light *= 1.0 + sugar * 0.16 * (b - 0.45) * grain;
    // A few of them look just into the light.
    light += sugar * uLight * 0.7 * step(0.975, fract(17.0 * b)) * grain * (0.5 + 0.5 * sin(40.0 * a + 1.3 * uTime));
  }
  vec2 drift = at * 0.62 + vec2(0.05, 0.09) * uTime, cell = floor(drift);
  float one = hash12(cell + 5.5), size = 0.018 + 0.030 * fract(one * 57.0), far = length(drift - cell - 0.25 - 0.5 * vec2(fract(one * 91.0), fract(one * 37.0)));
  if (one < 0.30) light += uLight * 0.14 * smoothstep(size + 0.8 * uPixel, size * 0.2, far);
  outColor = vec4(developed(light), 1.0);
}
