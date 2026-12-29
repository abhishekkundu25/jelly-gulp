// Thick juice in the water: soft clear bodies that melt into each other, glossy, with light that gathers in them, and colours that run into one
// another. Never a smoke: what is red would look like something else then.
in vec2 vAt;
out vec4 outColor;
uniform sampler2D uJuice, uBehind; // colour times how much, and how much
const float SKIN = 0.30;
vec4 juiceAt(vec2 beside) { return textureLod(uJuice, beside / uView.zw + 0.5, 0.0); }
// How far its skin stands out to the eye.
float highAt(vec2 beside) { return sqrt(max(juiceAt(beside).a - SKIN, 0.0)); }
void main() {
  vec2 uv = vAt / uView.zw + 0.5, at = patternAt(vAt);
  vec4 plain = textureLod(uJuice, uv, 0.0);
  // Its skin rolls a little.
  vec2 a = texture(uNoise, vec3(0.15 * at, 0.14 * uTime)).rg - 0.5, beside = vAt + 0.60 * uDrift.y * a;
  vec4 juice = juiceAt(beside);
  if (max(plain.a, juice.a) < 0.004) discard;
  // Its colours curl much more than its form.
  vec2 b = texture(uNoise, vec3(0.30 * at + 0.7 * a, 0.3 + 0.16 * uTime)).ba - 0.5;
  vec4 swirl = juiceAt(beside + uDrift.y * (1.5 * a + 1.1 * b));
  vec3 dye = mix(juice.rgb / max(juice.a, 1e-3), swirl.rgb / max(swirl.a, 1e-3), smoothstep(0.05, 0.3, swirl.a));
  // Juice told as dark is that: like that of black cherries, with light only at its edge and on its skin.
  float bright = max(dye.r, max(dye.g, dye.b)), dark = smoothstep(0.60, 0.25, bright);
  dye = min(dye / max(bright, 1e-3), 0.985);
  // In whole steps of the small picture, or one would see its points as rings.
  float edge = max(fwidth(juice.a), 1e-4), body = smoothstep(-edge, edge, juice.a - SKIN), point = 4.0 * uPixel, e = point * max(floor(0.12 * uDrift.y / point + 0.5), 1.0), high = highAt(beside);
  // Beside how much there is, the slope of a drop grows evenly from its middle to its edge, as that of a ball.
  vec2 grows = 0.085 * uDrift.y / e * vec2(juiceAt(beside + vec2(e, 0.0)).a - juiceAt(beside - vec2(e, 0.0)).a, juiceAt(beside + vec2(0.0, e)).a - juiceAt(beside - vec2(0.0, e)).a) / (juice.a + 0.12);
  vec3 n = normalize(vec3(-0.85 * grows, 0.62)), takes = absorbOf(dye), sun = sunAt(uView.y + vAt.y), r = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
  float deep = min(1.3 * high, 1.2), turn = 1.0 - n.z, lit = max(dot(n, LIGHT), 0.0), gathers = pow(max(dot(vec3(n.xy, -n.z), -LIGHT), 0.0), 2.5);
  // Through deep juice one sees only the colour of what is behind it, or each glitter of the sea would lie in it as a ring.
  vec2 bent = uDrift.y * n.xy * (0.5 + 1.8 * turn);
  vec3 behind = mix(textureLod(uBehind, clamp(uv - bent / uView.zw, 0.004, 0.996), 0.0).rgb, waterAt(uView.y + vAt.y - bent.y), smoothstep(0.0, 0.35, deep)), clear_ = exp(-takes * (0.10 + 0.36 * deep));
  // It shines from within, in its own colour, whatever the light of the sea is: orange before violet water would be brown if it only let that through.
  vec3 hue = dye * dye * mix(dye, vec3(1.0), 0.35), pale = mix(dye, vec3(1.0), 0.14);
  vec3 light = 0.30 * luminance(behind) * clear_ + hue * (0.70 + 0.16 * deep + 0.18 * lit + 1.30 * gathers) + pale * (0.34 * gathers + 0.10 * netAt(0.13 * vec2(at.x + SLANT * at.y, 0.4 * at.y + 1.2 * n.y)) * smoothstep(0.0, 0.8, n.y));
  light *= 1.0 - dark * (0.70 + 0.16 * smoothstep(0.1, 0.8, deep));
  // A fine deep line at its edge, a bright one in it, and the surface of the sea mirrored on its skin.
  light *= 1.0 - 0.22 * smoothstep(0.55, 0.95, turn);
  light += (0.3 + 0.7 * smoothstep(0.10, 0.65, deep)) * pale * (1.0 - dark) * 0.26 * smoothstep(0.30, 0.50, turn) * smoothstep(0.80, 0.56, turn);
  // A small drop has only a glint, or nothing would be left of its colour.
  light += smoothstep(0.10, 0.65, deep) * uLight * (0.95 * smoothstep(0.965, 0.988, dot(n, normalize(vec3(-0.38, 0.62, 0.68)))) + 0.14 * smoothstep(0.52, 0.66, n.y) * smoothstep(0.86, 0.74, n.y) + 0.16 * netAt(0.20 * r.xz / (max(r.y, 0.0) + 0.70) + 0.05 * at) * smoothstep(0.15, 0.6, r.y));
  // The water around it takes on a breath of its colour, and its light.
  vec3 mist = min(plain.rgb / max(plain.a, 1e-3), 0.985), dyed = waterAt(uView.y + vAt.y) * exp(-absorbOf(mist) * 0.10) * (1.0 - 0.3 * dark) + 0.30 * mist * mist;
  float around = 0.20 * (1.0 - exp(-2.4 * plain.a)), alpha = mix(around, 0.95, body);
  outColor = vec4(developed(mix(dyed, light, body)) * alpha, alpha);
}
