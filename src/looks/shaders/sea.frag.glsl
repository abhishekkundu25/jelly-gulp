// The sea with nobody in it, in two goes with room between them for what is far away. First (without NEAR) the water, the surface seen from
// below with the sun in it, and the farthest hills. Then the nearer hills and the ground of sugar. Half the size will do, and jellies bend it.
in vec2 vAt;
out vec4 outColor;
uniform vec4 uCurrents[3]; // how high each lies, half as broad as it is, how far it winds and how fast it goes: src/seas/currents.ts
uniform float uAurora, uFloor; // northern lights in it, and how far there is a ground
uniform float uRise; // how high they stand, 1 as usual
uniform vec3 uSweets[4]; // the puddings that the hills are

// A row of puddings, each over the one on its left: turned out of a mould, clear, with light that gathers in them.
vec4 puddings(vec4 under, vec3 water, vec2 p, float wide, float high, float near) {
  if (uRise < 0.02) return under;
  high *= uRise;
  float cell = floor(p.x / wide), seed = 11.0 * near + 3.0, soft = 0.12 - 0.04 * near + 1.5 * uPixel / uDrift.y;
  for (int i = -1; i <= 1; i++) {
    float c = cell + float(i), a = hash12(vec2(c, seed)), b = hash12(vec2(c, seed + 7.3)), g = hash12(vec2(c, seed + 3.1));
    float half_ = wide * (0.44 + 0.22 * a), own = high * (0.42 + 0.72 * a * b + 0.10 * g), d = (p.x - (c + 0.5 + 0.5 * (b - 0.5)) * wide) / half_, v = max(p.y / own, 0.0);
    if (abs(d) >= 1.05 || v > 1.05) continue;
    // Narrower above, round at its shoulders, and some have a smaller one on top.
    float e = abs(d) / (1.0 - 0.30 * v), k = 2.6 + 2.4 * g, f = 1.0 - pow(pow(e, k) + pow(v / (g > 0.45 ? 0.68 : 1.0), k), 1.0 / k);
    vec2 on = vec2(e, v / (g > 0.45 ? 0.68 : 1.0));
    float rim = 0.0;
    if (uTerraces > 0.5) {
      // Terraces of sherbet, one on the other, each with a rim of sugar that hangs down in drops.
      f = -1.0;
      for (int j = 0; j < 3; j++) {
        float w = 1.0 - (0.27 + 0.05 * a) * float(j), top = j == 0 ? 0.40 + 0.12 * g : j == 1 ? 0.70 + 0.08 * b : 1.0, side = abs(d) / (w * (1.0 - 0.10 * v)), one = 1.0 - pow(pow(side, 7.0) + pow(v / top, 7.0), 1.0 / 7.0);
        if (one <= f) continue;
        float drops = 0.07 + 0.10 * texture(uNoise, vec3(1.6 * d + 0.37 * c + 0.31 * float(j), 0.5, 0.2)).r + 0.045 * abs(sin(17.0 * asin(clamp(d / w, -1.0, 1.0))));
        f = one, on = vec2(side, v / top), rim = smoothstep(top - drops - 0.015, top - drops + 0.015, v);
      }
    } else if (g > 0.45) { float e2 = abs(d) / (0.60 - 0.14 * v), f2 = 1.0 - pow(pow(e2, k) + pow(v, k), 1.0 / k); if (f2 > f) f = f2, on = vec2(e2, v); }
    float there = smoothstep(-soft, soft, f * min(half_, own));
    if (there <= 0.0) continue;
    float round_ = min(on.x, 0.999), turn = asin(round_) * sign(d), up = pow(min(on.y, 1.0), k - 1.0);
    // Flutes from the mould.
    float flute = cos(9.0 * turn) * (1.0 - 0.8 * up);
    vec3 n = normalize(vec3(sin(turn) + 0.30 * sin(9.0 * turn) * (1.0 - up), 1.25 * up + 0.10, max(cos(turn), 0.05) * (1.0 - 0.75 * up) + 0.05));
    vec3 sweet = uSweets[int(4.0 * fract(3.7 * (a + b) + 0.13 * near))], takes = absorbOf(sweet), sun = uLight * (0.55 + 0.45 * smoothstep(0.0, 1.0, v));
    float thick = sqrt(max(1.0 - round_ * round_, 0.0)) * (1.0 - 0.6 * up), lit = max(dot(n, LIGHT), 0.0), gathers = pow(max(dot(n, normalize(vec3(0.55, -0.42, 0.72))), 0.0), 3.0);
    vec3 net = netAt(vec2(0.17 * p.x + 0.07 * p.y, 0.07 * p.y + 0.30 * n.z)) * (0.12 + 0.88 * up);
    vec3 own_ = mix(water, vec3(luminance(water)), 0.75) * exp(-takes * (0.16 + 0.42 * thick)) * 0.75 + sun * exp(-takes * (0.10 + 0.26 * thick)) * (0.16 + 0.26 * lit + 0.75 * gathers + 0.07 * flute + 0.50 * net);
    // Its wet skin: the light above lies on its shoulder, in a long soft line down each flute.
    own_ += sun * (0.20 * smoothstep(0.62, 0.98, dot(n, normalize(vec3(-0.40, 0.75, 0.50)))) + 0.10 * smoothstep(0.80, 1.0, flute) * smoothstep(0.25, -0.9, d));
    own_ *= 1.0 - 0.22 * smoothstep(0.10, 0.0, f);
    own_ = mix(own_, sun * mix(uGround, vec3(1.0), 0.4) * (0.42 + 0.40 * lit + 0.35 * net) + 0.22 * water, 0.88 * rim);
    if (near < 0.5) own_ = mix(own_, water * luminance(own_) / luminance(water), 0.55);
    // The farther and the lower, the more water is before it.
    float clear_ = (near < 0.5 ? 0.26 : near < 1.5 ? 0.50 : 0.78) * (0.30 + 0.70 * smoothstep(0.0, 0.75, v));
    under = under * (1.0 - there) + vec4(mix(water * 1.05, own_, clear_), 1.0) * there;
  }
  return under;
}

#ifndef NEAR
// A heap of candy floss: many round tufts, each before the one behind it, soft as wool at their edges. `there` is how much of a cloud may be
// at a height, 0 to 1. Gives its light in rgb, from the side of the sun, and how thick it is.
vec4 flossAt(vec2 p, vec2 sun, float seed, float base, float tall) {
  // Its threads: every place is pulled a little aside.
  vec2 thread = vec2(texture(uNoise, vec3(0.42 * p, seed)).r, texture(uNoise, vec3(0.42 * p + 0.5, seed)).g) - 0.5, fine = vec2(texture(uNoise, vec3(1.7 * p, 0.4)).b, texture(uNoise, vec3(1.7 * p + 0.3, 0.8)).a) - 0.5;
  p += 0.16 * thread + 0.085 * fine;
  vec4 sum = vec4(0.0);
  float all = 0.0, clear_ = 1.0;
  for (int size = 0; size < 2; size++) {
    float s = size == 0 ? 1.0 : 1.9;
    vec2 q = p * s, cell = floor(q);
    for (int i = 0; i < 9; i++) {
      vec2 c = cell + vec2(i % 3, i / 3) - 1.0;
      float a = hash12(c + seed * 17.0 + float(size) * 31.0), b = hash12(c + 5.3 + seed * 11.0), height = (c.y + 0.5) / s;
      // Where a cloud stands: flat below, heaped up in its middle.
      float heap = smoothstep(0.44, 0.70, texture(uNoise, vec3(0.085 * (c.x + 0.5) / s + seed * 3.7, seed, 0.2)).r), up = (height - base) / (tall * heap + 0.01), much = heap * smoothstep(-0.12, 0.02, up) * smoothstep(1.05, 0.45, up);
      if (much < 0.10) continue;
      vec2 o = q - c - 0.5 - 0.62 * vec2(a - 0.5, b - 0.5);
      float r = (0.70 + 0.34 * a) * pow(much, 0.35), d = dot(o, o) / (r * r);
      if (d >= 1.0) continue;
      float z = sqrt(1.0 - d), weight = z * z * exp(7.0 * (z * r + 0.45 * b));
      vec3 n = vec3(o / r, z);
      // Round light on each tuft, and the ones low in the heap lie in the shade of the others.
      float lit = 0.5 + 0.5 * dot(n, normalize(vec3(sun, 0.55)));
      sum += vec4(lit, 0.55 + 0.45 * smoothstep(-0.1, 0.7, up), a, 1.0) * weight, all += weight;
      clear_ *= 1.0 - 0.96 * smoothstep(1.0, 0.50, d);
    }
  }
  return vec4(sum.rgb / max(all, 1e-3), 1.0 - clear_);
}
// What one sees above the water: the sea as far as the horizon with the way of the sun on it, a low sun, and clouds.
vec3 aboveAt(vec2 shown, float over) {
  // The higher one looks from, the more of the sea lies before one.
  float line = 0.055 + 0.16 * clamp(0.5 + (uView.y - uTall) / uView.w, 0.0, 1.2), up = over / uView.w - line;
  float wide = uView.z / uView.w, x = shown.x * wide, sunX = -0.23 * wide;
  vec2 sun = vec2(x - sunX, up - 0.085);
  float far = length(sun);
  if (up < 0.0) {
    float away = 1.0 / (-up + 0.012);
    vec3 net = netAt(vec2(0.055 * x * away + 0.02 * uDrift.x, 0.16 * away + 0.02 * uTime)), sea = mix(mix(uMiddle, uHigh, 0.45), uSky[1], 0.25 + 0.55 * smoothstep(line, 0.0, -up));
    float way = exp(-pow(abs(sun.x) / (0.055 + 0.75 * (-up)), 2.0));
    return sea + uLight * uSky[0] * (0.12 * net + (4.5 * net + 0.95) * way);
  }
  vec3 light = skyAt(up + 0.02);
  // A soft sun in a wide haze, and round it a ring as fine sugar in the air makes it.
  light += (1.0 - 0.85 * uStorm) * uLight * uSky[0] * (1.15 * exp(-6.0 * far) + 0.36 * exp(-1.8 * far) + 0.10 * exp(-pow((far - 0.27) / 0.035, 2.0)));
  light = mix(light, uLight * mix(uSky[0], vec3(1.0), 0.55) * 1.7, 0.92 * (1.0 - uStorm) * smoothstep(0.100, 0.060, far));
  light *= 1.0 - 0.45 * uStorm;
  // Three rows of clouds, the farther ones low, small and pale.
  for (int i = 0; i < 3; i++) {
    float near = float(i), size = 13.0 - 3.6 * near;
    vec2 p = vec2(x + (0.006 + 0.008 * near) * uDrift.x + 0.003 * uTime + 3.0 * near, up) * size;
    vec4 floss = flossAt(p, normalize(-sun + vec2(0.0, 0.10)), 0.21 + 0.27 * near, (near < 0.5 ? 0.020 : near < 1.5 ? 0.150 : 0.44) * size, near < 0.5 ? 1.5 : near < 1.5 ? 3.3 : 2.6);
    if (floss.a <= 0.0) continue;
    float lit = smoothstep(0.22, 0.90, floss.r) * floss.g;
    // Each heap is of two sugars, and where it is thin the sun shines through.
    vec3 other = mix(uSky[1], uSky[2], 0.45) * 1.25 + 0.12, own = mix(mix(uClouds[1], other, 0.55 * smoothstep(0.35, 0.8, floss.b)), uClouds[0], lit) * (0.80 + 0.36 * lit);
    own += uLight * uSky[0] * exp(-2.4 * far) * (0.24 * lit + 0.55 * (1.0 - floss.a));
    light = mix(light, mix(light, own * (1.0 - 0.5 * uStorm), 0.62 + 0.18 * near), floss.a);
  }
  if (uStorm > 0.0) {
    // A bolt that comes down out of the clouds with a few turns, and rain that slants.
    vec2 bolt = boltAt();
    float at = (bolt.y - 0.5) * wide + 0.10 * (texture(uNoise, vec3(1.3 * up, bolt.y, 0.3)).r - 0.5) + 0.05 * (texture(uNoise, vec3(5.0 * up, bolt.y, 0.7)).g - 0.5), off = abs(x - at);
    light += bolt.x * vec3(0.80, 0.82, 1.0) * (0.45 + 2.4 * smoothstep(0.006, 0.0, off) + 0.5 * exp(-22.0 * off));
    vec2 rain = vec2(x + 0.22 * up, up) * vec2(46.0, 3.2) + vec2(0.0, 5.5 * uTime), drop = floor(rain);
    float own = hash12(vec2(drop.x, 1.0)), falls = fract(rain.y + 7.0 * own);
    light += uStorm * 0.10 * step(0.55, own) * smoothstep(0.35, 0.0, falls) * smoothstep(0.5, 0.1, abs(fract(rain.x) - 0.5));
  }
  // The first stars.
  vec2 grid = vec2(x, up) * 26.0, cell = floor(grid);
  float star = hash12(cell);
  light += 0.8 * step(0.965, star) * smoothstep(0.09, 0.02, length(grid - cell - 0.5)) * smoothstep(0.42, 0.85, up) * (0.6 + 0.4 * sin(2.0 * uTime + 40.0 * star));
  return light;
}
#endif

void main() {
  vec2 at = patternAt(vAt), shown = vAt / uView.zw;
  vec3 water = waterAt(min(uView.y + vAt.y, uTall));
  float high = clamp(0.5 + shown.y, 0.0, 1.0);
  float over_ = uView.y + vAt.y - surfaceAt(vAt.x);
#ifndef NEAR
  if (over_ > 0.0) { outColor = vec4(aboveAt(shown, uView.y + vAt.y - uTall), 1.0); return; }
  vec4 light = vec4(water, 1.0);
  // The morning sun stands above on the left, broken by the waves.
  vec2 sun = (shown - vec2(-0.27, 0.56)) * vec2(1.0, 1.0) * vec2(uView.z / uView.w, 1.0);
  light.rgb += uLight * (0.34 * exp(-3.4 * length(sun)) + 0.10 * exp(-1.2 * length(sun)));
  // The surface from below: it comes nearer the higher one looks, and the light glitters in it.
  float top = min(0.5 + (uTall - uView.y) / uView.w, 1.0), edge = top - mix(0.20, 0.34, smoothstep(0.4, 1.0, uView.y / uTall)), over = high - edge;
  if (over > 0.0) {
    float away = 1.0 / (over + 0.045);
    vec2 on = vec2((vAt.x / uView.w) * away * 0.62 + 0.030 * uDrift.x, 0.80 * away + 0.012 * uTime);
    vec3 net = netAt(0.34 * on);
    float there = smoothstep(0.0, 0.16, over);
    light.rgb = mix(light.rgb, uHigh * 0.92 + uLight * 0.22 * there, 0.50 * there);
    light.rgb += uLight * net * there * (0.10 + 1.0 * exp(-2.4 * length(sun)));
  }
  if (uAurora > 0.0) for (int i = 0; i < 2; i++) {
    // Northern lights: curtains with a bright hem below that fold and wander, green there and violet above.
    float n = float(i), x = 0.034 * (0.30 * uDrift.x + vAt.x / uDrift.y) + 0.41 * n, fold = texture(uNoise, vec3(x, 0.3 + 0.3 * n, 0.010 * uTime)).r, rays = 0.5 * (texture(uNoise, vec3(2.3 * x + 1.1 * fold, 0.17 + 0.4 * n + 0.05 * high, 0.022 * uTime)).g + texture(uNoise, vec3(6.1 * x + 2.3 * fold, 0.6 + 0.3 * n + 0.10 * high, 0.031 * uTime)).b);
    float up = high - (0.32 + 0.62 * fold + 0.10 * n + 0.03 * sin(31.0 * x + 0.2 * uTime)), curtain = smoothstep(-0.24, 0.12, up) * exp(-3.0 * max(up, 0.0)) * (0.25 + 1.2 * smoothstep(0.26, 0.76, rays));
    light.rgb += uAurora * curtain * mix(vec3(0.06, 0.46, 0.30), vec3(0.34, 0.12, 0.62), smoothstep(-0.02, 0.36, up)) * (0.85 - 0.25 * n);
  }
  if (uStorm > 0.0) { vec2 bolt = boltAt(); light.rgb += bolt.x * vec3(0.62, 0.66, 0.95) * (0.08 + 0.40 * high * high) * exp(-1.4 * abs(shown.x + 0.5 - bolt.y)); }
  for (int i = 0; i < 3; i++) if (abs(uCurrents[i].w) > 0.05) {
    // A current: long threads of light that run with it, closer and quicker in its middle, and grains that it carries.
    vec4 c = uCurrents[i];
    vec2 p = uView.xy + vAt;
    float off = (p.y - c.x * uTall - c.z * sin(0.11 * p.x + 7.0 * c.x)) / c.y, in_ = max(1.0 - off * off, 0.0);
    if (in_ <= 0.0) continue;
    float s = p.x - 1.5 * c.w * uTime, threads = 0.6 * texture(uNoise, vec3(0.017 * s, 0.52 * off + 0.3 * float(i), 0.012 * uTime)).r + 0.4 * texture(uNoise, vec3(0.045 * s, 1.35 * off, 0.4)).g;
    vec2 q = vec2(0.42 * s, 2.6 * off + 9.0), cell = floor(q);
    float a = hash12(cell + 3.0 * float(i)), b = hash12(cell + 19.7), grain = smoothstep(1.0, 0.2, length((q - cell - 0.25 - 0.5 * vec2(a, b)) * vec2(3.6 + 2.0 * a, 14.0)));
    light.rgb += uLight * mix(uHigh, vec3(1.0), 0.62) * smoothstep(0.0, 0.55, in_) * min(abs(c.w), 2.0) * (0.075 + 0.42 * smoothstep(0.50, 0.68, threads) + 0.55 * grain * step(a, 0.5));
  }
  light = puddings(light, water, vec2(uDrift.x * 0.18 + vAt.x / uDrift.y, at.y - 0.4), 8.5, 8.2, 0.0);
  outColor = light;
#else
  if (over_ > 0.0) { outColor = vec4(0.0); return; }
  vec4 light = vec4(0.0);
  light = puddings(light, water, vec2(uDrift.x * 0.40 + vAt.x / uDrift.y + 13.0, at.y - 0.3), 7.2, 5.4, 1.0);
  light = puddings(light, water, vec2(uDrift.x * 0.62 + vAt.x / uDrift.y + 27.0, at.y), 6.0, 3.3, 2.0);
  // The ground: sugar in soft dunes with ripples, on which the net of light lies. Farther back it goes into the water.
  float below = (duneAt(vAt.x) - uView.y - vAt.y) / uDrift.y, sand = uFloor * smoothstep(-0.05, 0.05, below);
  if (sand > 0.0) {
    float back = below / 2.6, far = 1.0 / (0.22 + 0.42 * back);
    vec2 on = vec2(uDrift.x + vAt.x / uDrift.y * (0.50 + 0.30 * far), -2.4 * far);
    // Ripples across it, whose slopes are lit from the left.
    vec2 r = vec2(0.34 * on.x + 0.10 * on.y, 0.62 * on.y);
    float ripple = texture(uNoise, vec3(r, 0.2)).b - texture(uNoise, vec3(r + vec2(0.035, 0.02), 0.2)).b, broad = texture(uNoise, vec3(0.07 * on.x, 0.13 * on.y, 0.8)).r - 0.5;
    vec3 sun = uLight * (0.86 + 0.14 * smoothstep(0.5, -0.5, shown.x));
    vec3 sugar = uGround * (mix(vec3(1.0), water * 1.5, 0.13) * (0.90 + 0.60 * ripple + 0.16 * broad) + sun * netAt(0.20 * on + 0.03 * ripple) * 0.42);
    // The sugar is a little clear: light goes on in it, warm.
    sugar += uGround * vec3(1.0, 0.74, 0.40) * 0.16;
    vec4 glow = glowAt(vAt + vec2(-0.45, 1.3) * uDrift.y);
    sugar = sugar * (1.0 - 0.8 * min(glow.a, 0.8)) + 0.45 * glow.rgb * uGround;
    light = mix(light, vec4(mix(water * 1.10, sugar, 0.35 + 0.65 * smoothstep(0.0, 0.42, back)), 1.0), sand);
  }
  outColor = light;
#endif
}
