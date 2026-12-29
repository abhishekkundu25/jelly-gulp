// The sea with nobody in it: water that is lighter above, three distances of gumdrop hills in it, light in shafts, and a ground of sugar.
// It is drawn at half the size, since all of it is soft, and jellies bend it. Alpha stays 0 until something else is drawn over it.
in vec2 vAt;
out vec4 outColor;
uniform vec3 uSweets[4]; // what the hills are made of

// A row of gumdrops, each of them over the one on its left: lit from above on the left, sugared at the top, and with its foot in mist.
vec3 gumdrops(vec3 light, vec3 water, vec2 p, float wide, float high, float near) {
  float cell = floor(p.x / wide), seed = 11.0 * near + 3.0, soft = 0.10 - 0.035 * near + 1.5 * uPixel;
  for (int i = -1; i <= 1; i++) {
    float c = cell + float(i), a = hash12(vec2(c, seed)), b = hash12(vec2(c, seed + 7.3)), d = (p.x - (c + 0.5 + 0.6 * (b - 0.5)) * wide) / (wide * (0.62 + 0.30 * a));
    if (abs(d) >= 1.0) continue;
    float own = high * (0.45 + 0.75 * a * b), below = own * pow(1.0 - pow(abs(d), 2.2), 0.86) - p.y, there = smoothstep(-soft, soft, below);
    if (there <= 0.0) continue;
    vec3 sweet = uSweets[int(4.0 * fract(3.7 * (a + b) + 0.13 * near))];
    float side = smoothstep(1.0, -1.0, d), low = clamp(below / own, 0.0, 1.0);
    vec3 lit = sweet * (0.52 + 0.30 * side) + uLight * sweet * 0.42 * exp(-2.2 * below) * (0.3 + 0.7 * side);
    light = mix(light, mix(water * 1.04, lit * mix(vec3(1.0), water * 1.5, 0.55), (0.20 + 0.17 * near) * (1.0 - 0.75 * smoothstep(0.1, 0.95, low))), there);
  }
  return light;
}

void main() {
  vec2 at = uView.xy + vAt, shown = vAt / uView.zw;
  vec3 water = waterAt(at.y), light = water;
  // The morning sun stands above on the left.
  light += uLight * 0.20 * exp(-2.6 * length((shown - vec2(-0.40, 0.62)) * vec2(1.0, 1.15)));
  float high = clamp(0.5 + shown.y, 0.0, 1.0);
  for (int i = 0; i < 3; i++) {
    float near = float(i);
    light += uLight * shaftsAt(vec2(uView.x * (0.2 + 0.2 * near) + vAt.x, at.y), 0.31 * near) * 0.085 * (0.25 + 0.75 * high * high);
    // What is farther moves less when one swims.
    light = gumdrops(light, water, vec2(uView.x * (0.18 + 0.22 * near) + vAt.x + 13.0 * near, at.y - 0.6 + 0.3 * near), 8.5 - 1.5 * near, 9.0 - 2.7 * near, near);
  }
  light += uLight * shaftsAt(at, 0.83) * 0.13 * (0.15 + 0.85 * high);
  // Under the surface it glitters.
  float up = smoothstep(uTall - 3.0, uTall, at.y + 0.5 * texture(uNoise, vec3(0.08 * at.x, 0.3, 0.05 * uTime)).r);
  light = mix(light, uLight * (1.0 + 0.5 * netAt(vec2(at.x, 6.0 * at.y))), 0.8 * up);

  // The ground: sugar in soft dunes with small ripples, where the net of light lies. Farther back it goes into the water.
  float below = duneAt(at.x) - at.y, sand = smoothstep(-0.06, 0.06, below);
  if (sand > 0.0) {
    float back = clamp(below / 2.4, 0.0, 1.0), stretch = mix(4.2, 1.7, back);
    float ripple = texture(uNoise, vec3(0.16 * at.x + 0.3 * below, 0.55 * below * stretch, 0.2)).b - 0.5;
    vec3 sugar = uGround * mix(vec3(1.0), water * 1.5, 0.24) * (0.90 + 0.22 * ripple + 0.10 * back) + uLight * uGround * 0.34 * netAt(vec2(2.0 * at.x, stretch * 2.0 * at.y)) * (0.35 + 0.65 * back);
    light = mix(light, mix(water * 1.12, sugar, 0.45 + 0.55 * smoothstep(0.0, 0.6, back)), sand);
  }
  outColor = vec4(light, 0.0);
}
