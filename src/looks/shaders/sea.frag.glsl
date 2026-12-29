// The sea with nobody in it, in two goes with room between them for what is far away. First (without NEAR) the water, the surface seen from
// below with the sun in it, and the farthest hills. Then the nearer hills and the ground of sugar. Half the size will do, and jellies bend it.
in vec2 vAt;
out vec4 outColor;
uniform vec3 uSweets[4]; // the puddings that the hills are

// A row of puddings, each over the one on its left: turned out of a mould, clear, with light that gathers in them.
vec4 puddings(vec4 under, vec3 water, vec2 p, float wide, float high, float near) {
  float cell = floor(p.x / wide), seed = 11.0 * near + 3.0, soft = 0.12 - 0.04 * near + 1.5 * uPixel / uDrift.y;
  for (int i = -1; i <= 1; i++) {
    float c = cell + float(i), a = hash12(vec2(c, seed)), b = hash12(vec2(c, seed + 7.3)), g = hash12(vec2(c, seed + 3.1));
    float half_ = wide * (0.44 + 0.22 * a), own = high * (0.42 + 0.72 * a * b + 0.10 * g), d = (p.x - (c + 0.5 + 0.5 * (b - 0.5)) * wide) / half_, v = max(p.y / own, 0.0);
    if (abs(d) >= 1.05 || v > 1.05) continue;
    // Narrower above, round at its shoulders, and some have a smaller one on top.
    float e = abs(d) / (1.0 - 0.30 * v), k = 2.6 + 2.4 * g, f = 1.0 - pow(pow(e, k) + pow(v / (g > 0.45 ? 0.68 : 1.0), k), 1.0 / k);
    vec2 on = vec2(e, v / (g > 0.45 ? 0.68 : 1.0));
    if (g > 0.45) { float e2 = abs(d) / (0.60 - 0.14 * v), f2 = 1.0 - pow(pow(e2, k) + pow(v, k), 1.0 / k); if (f2 > f) f = f2, on = vec2(e2, v); }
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
    if (near < 0.5) own_ = mix(own_, water * luminance(own_) / luminance(water), 0.55);
    // The farther and the lower, the more water is before it.
    float clear_ = (near < 0.5 ? 0.26 : near < 1.5 ? 0.50 : 0.78) * (0.30 + 0.70 * smoothstep(0.0, 0.75, v));
    under = under * (1.0 - there) + vec4(mix(water * 1.05, own_, clear_), 1.0) * there;
  }
  return under;
}

void main() {
  vec2 at = patternAt(vAt), shown = vAt / uView.zw;
  vec3 water = waterAt(uView.y + vAt.y);
  float high = clamp(0.5 + shown.y, 0.0, 1.0);
#ifndef NEAR
  vec4 light = vec4(water, 1.0);
  // The morning sun stands above on the left, broken by the waves.
  vec2 sun = (shown - vec2(-0.27, 0.56)) * vec2(1.0, 1.0) * vec2(uView.z / uView.w, 1.0);
  light.rgb += uLight * (0.34 * exp(-3.4 * length(sun)) + 0.10 * exp(-1.2 * length(sun)));
  // The surface from below: it comes nearer the higher one looks, and the light glitters in it.
  float edge = mix(0.80, 0.55, smoothstep(0.4, 1.0, uView.y / uTall)), over = high - edge;
  if (over > 0.0) {
    float away = 1.0 / (over + 0.045);
    vec2 on = vec2((vAt.x / uView.w) * away * 0.62 + 0.030 * uDrift.x, 0.80 * away + 0.012 * uTime);
    vec3 net = netAt(0.34 * on);
    float there = smoothstep(0.0, 0.16, over);
    light.rgb = mix(light.rgb, uHigh * 0.92 + uLight * 0.22 * there, 0.50 * there);
    light.rgb += uLight * net * there * (0.10 + 1.0 * exp(-2.4 * length(sun)));
  }
  light = puddings(light, water, vec2(uDrift.x * 0.18 + vAt.x / uDrift.y, at.y - 0.4), 8.5, 8.2, 0.0);
  outColor = light;
#else
  vec4 light = vec4(0.0);
  light = puddings(light, water, vec2(uDrift.x * 0.40 + vAt.x / uDrift.y + 13.0, at.y - 0.3), 7.2, 5.4, 1.0);
  light = puddings(light, water, vec2(uDrift.x * 0.62 + vAt.x / uDrift.y + 27.0, at.y), 6.0, 3.3, 2.0);
  // The ground: sugar in soft dunes with ripples, on which the net of light lies. Farther back it goes into the water.
  float below = (duneAt(vAt.x) - uView.y - vAt.y) / uDrift.y, sand = smoothstep(-0.05, 0.05, below);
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
