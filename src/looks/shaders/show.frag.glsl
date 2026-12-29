// The sea on the screen, with the light of all who swim in it and with what is too fine for half the size: grains of sugar, and dust in the light.
in vec2 vAt;
out vec4 outColor;
uniform sampler2D uBehind;
void main() {
  vec3 light = textureLod(uBehind, vAt / uView.zw + 0.5, 0.0).rgb;
  vec2 at = patternAt(vAt);
  float pixel = uPixel / uDrift.y;
  float sugar = uView.y + vAt.y < 1.6 ? smoothstep(0.0, 0.8, (duneAt(vAt.x) - uView.y - vAt.y) / uDrift.y) : 0.0;
  if (sugar > 0.0) {
    vec2 grid = at * vec2(13.0, 17.0), cell = floor(grid);
    float a = hash12(cell), b = hash12(cell + 31.7), size = 0.14 + 0.24 * a, far = length(grid - cell - 0.5 - (1.0 - 2.0 * size) * vec2(b - 0.5, fract(61.0 * a) - 0.5)), grain = smoothstep(size + 13.0 * pixel, size * 0.4, far);
    light *= 1.0 + sugar * 0.34 * (b - 0.42) * grain * step(0.45, fract(23.0 * a + 7.0 * b));
    // A few of them look just into the light, and break it.
    float turned = 0.5 + 0.5 * sin(40.0 * a + 1.3 * uTime);
    light += sugar * 2.2 * step(0.972, fract(17.0 * b)) * grain * turned * turned * (0.55 + 0.45 * cos(6.2832 * (a * 5.0 + vec3(0.0, 0.33, 0.67))));
  }
  vec4 glow = glowAt(vAt);
  light = light * (1.0 - min(glow.a, 0.75)) + glow.rgb;
  vec2 drift = at * 0.62 + vec2(0.05, 0.09) * uTime, cell = floor(drift);
  float one = hash12(cell + 5.5), size = 0.018 + 0.030 * fract(one * 57.0), far = length(drift - cell - 0.25 - 0.5 * vec2(fract(one * 91.0), fract(one * 37.0)));
  if (one < 0.30) light += uLight * 0.16 * smoothstep(size + 0.8 * pixel, size * 0.2, far);
  outColor = vec4(developed(light), 1.0);
}
