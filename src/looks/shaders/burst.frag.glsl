// Thick juice in the water as one sees it: it rolls, it glows, light goes into it on the side of the sun and gathers on the other, and around
// it the water is dyed.
in vec2 vAt;
out vec4 outColor;
uniform sampler2D uJuice, uBehind; // colour times how much, and how much
vec4 juiceAt(vec2 beside) { return textureLod(uJuice, beside / uView.zw + 0.5, 0.0); }
void main() {
  vec2 uv = vAt / uView.zw + 0.5;
  vec4 plain = textureLod(uJuice, uv, 0.0);
  if (plain.a < 0.004) discard;
  vec2 at = patternAt(vAt);
  // It curls: each place is taken from a little aside, and that place again.
  vec2 a = texture(uNoise, vec3(0.16 * at, 0.10 * uTime)).rg - 0.5, b = texture(uNoise, vec3(0.42 * at + 0.8 * a, 0.3 + 0.16 * uTime)).ba - 0.5;
  vec2 curl = uDrift.y * (1.5 * a + 0.75 * b);
  vec4 juice = juiceAt(vAt + curl);
  float fine = texture(uNoise, vec3(0.95 * at + 1.4 * b, 0.6 + 0.12 * uTime)).r - 0.5, thick = juice.a + 0.42 * fine * smoothstep(0.02, 0.45, juice.a);
  vec3 dye = juice.rgb / max(juice.a, 1e-3), mist = plain.rgb / plain.a;
  // The way its skin looks, from where it gets thicker.
  float e = 0.11 * uDrift.y;
  vec2 grows = vec2(juiceAt(vAt + curl + vec2(e, 0.0)).a - juiceAt(vAt + curl - vec2(e, 0.0)).a, juiceAt(vAt + curl + vec2(0.0, e)).a - juiceAt(vAt + curl - vec2(0.0, e)).a) + 0.55 * b * juice.a;
  vec3 n = normalize(vec3(-2.3 * grows, 0.50 + 0.25 * juice.a)), takes = absorbOf(dye), sun = sunAt(uView.y + vAt.y);
  float body = smoothstep(0.16, 0.30, thick), deep = clamp(thick, 0.0, 1.6), lit = max(dot(n, LIGHT), 0.0), gathers = pow(max(dot(vec3(n.xy, -n.z), -LIGHT), 0.0), 2.5);
  vec3 behind = textureLod(uBehind, clamp(uv - 0.9 * uDrift.y * n.xy / uView.zw, 0.004, 0.996), 0.0).rgb;
  vec3 light = mix(behind, vec3(luminance(behind)), 0.6) * exp(-takes * 0.75 * deep) + sun * exp(-takes * (0.16 + 0.28 * deep)) * (0.20 + 0.42 * lit + 0.85 * gathers) + 0.30 * dye * dye * deep;
  // Its edge is a clear skin, and what is wet on it shines.
  float rim = smoothstep(0.14, 0.21, thick) * smoothstep(0.40, 0.24, thick);
  light += sun * exp(-takes * 0.15) * 0.42 * rim + uLight * 0.85 * smoothstep(0.80, 0.93, dot(n, normalize(vec3(-0.42, 0.74, 0.52)))) * body;
  // Around it the water is dyed and glows.
  float around = 0.62 * (1.0 - exp(-2.6 * plain.a));
  vec3 dyed = waterAt(uView.y + vAt.y) * exp(-absorbOf(mist) * 0.22) + 0.42 * mist * mist;
  float alpha = mix(around, 0.96, body);
  outColor = vec4(developed(mix(dyed, light, body)) * alpha, alpha);
}
