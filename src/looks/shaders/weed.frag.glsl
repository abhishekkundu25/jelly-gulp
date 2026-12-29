// A blade of clear green jelly (src/water bends it): what is behind it is seen bent through it, and light goes through it, most at its tip.
in vec2 vAt; // across it and along it
in vec3 vOut;
in vec2 vSeed;
out vec4 outColor;
uniform sampler2D uBehind;
in float vBefore;
uniform vec3 uWeedBefore[2], uWeed[2]; // as dyes
void main() {
  float v = vAt.x, face = sqrt(max(0.0, 1.0 - v * v)), turn = 1.0 - face;
  vec2 beside = gl_FragCoord.xy * uPixel - 0.5 * uView.zw, at = patternAt(beside);
  vec3 n = normalize(vec3(vOut.xy * v, face + 0.05)), dye = mix(mix(uWeed[0], uWeed[1], fract(7.0 * vSeed.x)), mix(uWeedBefore[0], uWeedBefore[1], fract(7.0 * vSeed.x)), vBefore), takes = absorbOf(dye), sun = sunAt(uView.y + beside.y);
  vec3 behind = textureLod(uBehind, clamp((beside - uDrift.y * n.xy * (0.30 + 1.6 * turn)) / uView.zw + 0.5, 0.004, 0.996), 0.0).rgb;
  behind = mix(behind, vec3(1.1 * luminance(behind)), 0.35);
  float thick = face * mix(0.75, 0.35, vAt.y), lit = max(dot(n, LIGHT), 0.0), gathers = pow(max(dot(vec3(n.xy, -face), -LIGHT), 0.0), 3.0);
  vec3 net = netAt(0.13 * vec2(at.x + SLANT * at.y, 0.4 * at.y + 0.6 * n.x)), pale = exp(-takes * (0.12 + 0.25 * thick));
  vec3 light = behind * exp(-takes * (0.05 + 0.70 * thick)) + sun * pale * (0.07 + 0.16 * vAt.y + 0.34 * gathers + 0.16 * net + 0.10 * lit) + glowAt(beside).rgb * pale * 0.6;
  // Its middle rib, a fine dark edge, light within that, and the wet line on the side of the sun.
  light *= 1.0 - 0.10 * smoothstep(0.14, 0.0, abs(v)) - 0.30 * smoothstep(0.86, 1.0, abs(v));
  light += sun * pale * 0.30 * smoothstep(0.60, 0.78, abs(v)) * smoothstep(0.96, 0.84, abs(v)) + uLight * 0.34 * smoothstep(0.55, 0.68, dot(n.xy, vec2(-0.75, 0.66))) * smoothstep(0.90, 0.76, dot(n.xy, vec2(-0.75, 0.66)));
  // Those that are farther stand in more water.
  light = mix(light, waterAt(uView.y + beside.y), (1.0 - vSeed.y) * (0.10 + 0.30 * fract(13.0 * vSeed.x)));
  // Where light is taken away it gets dim: around whoever hides between them.
  vec4 near_ = glowAt(beside);
  light = light * (1.0 - 0.85 * min(near_.a, 0.75)) + 0.35 * near_.rgb;
  float alpha = smoothstep(1.0, 1.0 - 1.5 * max(fwidth(v), 0.02), abs(v)) * smoothstep(-0.65, -0.05, (uView.y + beside.y - duneAt(beside.x)) / uDrift.y);
  // Whoever swims behind one that is near is still seen.
  alpha *= mix(1.0, 0.62 + 0.30 * smoothstep(0.55, 0.95, abs(v)), vSeed.y);
  vec4 there = glowAt(beside);
  alpha *= 1.0 - 0.75 * vSeed.y * clamp(1.6 * there.a + 1.8 * luminance(there.rgb), 0.0, 1.0);
  outColor = vec4(developed(inDark(light, beside, 0.0)) * alpha, alpha);
}
