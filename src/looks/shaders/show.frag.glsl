// The sea on the screen, with the light of all who swim in it and with what is too fine for half the size: grains of sugar, and dust in the light.
in vec2 vAt;
out vec4 outColor;
uniform sampler2D uBehind;
uniform float uSnow, uFloor; // sugar snow that sinks, and how far there is a ground
uniform float uSparks; // how much glows by itself in the dark: small living lights that come and go
void main() {
  vec3 light = textureLod(uBehind, vAt / uView.zw + 0.5, 0.0).rgb;
  vec2 at = patternAt(vAt);
  float pixel = uPixel / uDrift.y;
  float sugar = uView.y + vAt.y < 1.6 ? smoothstep(0.0, 0.8, (duneAt(vAt.x) - uView.y - vAt.y) / uDrift.y) * uFloor : 0.0;
  if (sugar > 0.0) {
    vec2 grid = at * vec2(13.0, 17.0), cell = floor(grid);
    float a = hash12(cell), b = hash12(cell + 31.7), size = 0.14 + 0.24 * a, far = length(grid - cell - 0.5 - (1.0 - 2.0 * size) * vec2(b - 0.5, fract(61.0 * a) - 0.5)), grain = smoothstep(size + 13.0 * pixel, size * 0.4, far);
    light *= 1.0 + sugar * 0.34 * (b - 0.42) * grain * step(0.45, fract(23.0 * a + 7.0 * b));
    // A few of them look just into the light, and break it.
    float turned = 0.5 + 0.5 * sin(40.0 * a + 1.3 * uTime);
    light += sugar * 2.2 * step(0.972, fract(17.0 * b)) * grain * turned * turned * (0.55 + 0.45 * cos(6.2832 * (a * 5.0 + vec3(0.0, 0.33, 0.67))));
  }
  float over = uView.y + vAt.y - surfaceAt(vAt.x), depth = -over / uDrift.y;
  if (uFizz > 0.0 && over < 0.0) {
    // Strings of bubbles that rise from one place each, as in a glass, and larger ones that go by themselves.
    for (int i = 0; i < 3; i++) {
      float near = float(i), size = 1.05 + 0.75 * near, own = 0.4 + 0.25 * near;
      vec2 p = vec2(at.x * (0.55 + 0.22 * near) - uDrift.x * (0.55 + 0.22 * near) + uDrift.x * own, at.y * (0.6 + 0.2 * near)) * size;
      p.x += 0.07 * sin(1.6 * p.y - 1.3 * uTime + 5.0 * near);
      float column = floor(p.x), a = hash12(vec2(column, 3.0 + near)), rises = (1.0 + 0.8 * a) * uTime, y = p.y * (2.6 + 1.6 * a) - rises * 1.8, cell = floor(y), b = hash12(vec2(column + 0.5, cell));
      if (a > 0.34 || b > 0.80) continue;
      float r = (0.050 + 0.075 * b * b) * (0.8 + 0.5 * near), k = 2.6 + 1.6 * a;
      vec2 o = vec2(p.x - column - 0.35 - 0.3 * a, (y - cell - 0.5) / k) / r;
      float far = length(o), blur = clamp(1.6 * pixel * size / r + 0.35 * (2.0 - near) * 0.4, 0.06, 0.9);
      if (far > 1.0 + blur) continue;
      float seen = (1.0 - smoothstep(1.0 - blur, 1.0 + blur, far)) * (0.45 + 0.25 * near) * uFizz, ring = smoothstep(0.55, 0.96, far);
      light = mix(light, light * (1.10 - 0.16 * ring) + uLight * (0.10 + 0.34 * ring * smoothstep(-0.1, 0.9, dot(o, vec2(0.45, -0.88))) + 1.0 * smoothstep(0.40, 0.16, length(o - vec2(-0.36, 0.40)))), seen);
    }
  }
  vec4 glow = glowAt(vAt);
  light = light * (1.0 - min(glow.a, 0.75)) + glow.rgb;
  vec2 drift = at * 0.62 + vec2(0.05, 0.09) * uTime, cell = floor(drift);
  float one = hash12(cell + 5.5), size = 0.018 + 0.030 * fract(one * 57.0), far = length(drift - cell - 0.25 - 0.5 * vec2(fract(one * 91.0), fract(one * 37.0)));
  if (one < 0.30 && over < 0.0) light += uLight * 0.16 * smoothstep(size + 0.8 * pixel, size * 0.2, far);
  if (uSparks > 0.0 && over < 0.0) for (int i = 0; i < 2; i++) {
    float near = float(i);
    vec2 p = at * (0.75 + 0.55 * near) + vec2(0.06 * uTime, 0.10 * sin(0.3 * uTime + near)) + 17.0 * near, c = floor(p);
    float a = hash12(c + 9.1), b = hash12(c + 71.3), blinks = pow(0.5 + 0.5 * sin((0.5 + a) * uTime + 40.0 * b), 3.0), away = length(p - c - 0.2 - 0.6 * vec2(b, fract(37.0 * a)));
    if (a < 0.42) light += uSparks * mix(vec3(0.25, 0.85, 1.0), vec3(0.75, 0.45, 1.0), step(0.6, b)) * blinks * (1.6 * smoothstep(0.045 + pixel, 0.0, away) + 0.30 * exp(-16.0 * away));
  }
  if (uSnow > 0.0 && over < 0.0) for (int i = 0; i < 2; i++) {
    float near = float(i);
    vec2 p = at * (1.15 - 0.45 * near) + vec2(0.10 * uTime + 0.22 * sin(0.5 * uTime + at.y + 2.0 * near), (0.30 + 0.12 * near) * uTime) + 31.0 * near, c = floor(p);
    float a = hash12(c + 3.3), b = hash12(c + 57.1), size = (0.030 + 0.045 * b) * (1.0 + 0.5 * near), away = length(p - c - 0.2 - 0.6 * vec2(b, fract(41.0 * a)));
    if (a < 0.62) light += uSnow * uLight * (0.55 - 0.15 * near) * smoothstep(size + pixel, size * 0.25, away);
  }
  // Where the water ends: a wet bright line, light under it, and a soda that spits.
  float line = abs(over) / uDrift.y;
  light = mix(light, light * 0.6 + uLight * mix(uSky[0], vec3(1.0), 0.45) * 1.25, smoothstep(0.075 + pixel, 0.02, line));
  if (over < 0.0) light += uLight * mix(uMiddle, uSky[0], 0.5) * (0.42 * exp(-2.2 * depth) + 0.10 * exp(-0.6 * depth));
  if (uFizz > 0.0 && over > 0.0 && depth > -1.5) {
    vec2 q = vec2(at.x * 5.0, 0.0), cellS = floor(q);
    float a = hash12(cellS + 0.5), t = fract(0.9 * uTime + a * 7.0), high = (0.35 + 1.1 * fract(31.0 * a)) * 4.0 * t * (1.0 - t), size = 0.030 + 0.030 * fract(17.0 * a);
    light += uLight * 0.9 * smoothstep(size + pixel, size * 0.4, length(vec2((q.x - cellS.x - 0.5) / 5.0, -depth - high))) * step(a, 0.75) * uFizz;
  }
  outColor = vec4(developed(light), 1.0);
}
