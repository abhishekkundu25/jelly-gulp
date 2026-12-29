// The juice in you. Its surface stays level whichever way you turn, but for how it sloshes, and what you have swallowed swirls in it.
uniform vec4 uLevel; // the middle of your belly beside that of the view, how large you are, and how high the juice stands there
uniform vec4 uSlosh; // where above is for the juice, and how far its two longest waves stand out just now
uniform vec4 uBlob[6]; // colours that have come in: where on your shape, how wide each has spread, and how much of it is left
uniform vec4 uBlobDye[6]; // which, and how fresh it is
const vec3 OWN = vec3(1.0, 0.74, 0.30), OWN_TOO = vec3(1.0, 0.56, 0.36);

// How far a place lies above the surface, in your widths.
float aboveJuice(vec2 beside) {
  vec2 p = (beside - uLevel.xy) / uLevel.z;
  float along = dot(p, vec2(uSlosh.y, -uSlosh.x));
  return dot(p, uSlosh.xy) - uLevel.w - uSlosh.z * sin(2.6 * along) - uSlosh.w * cos(5.4 * along) - 0.008 * sin(13.0 * along + 5.0 * uTime);
}
// The dye at a place of the shape, and how fresh it is. Colours do not lie beside each other as blots, they curl into one another.
vec4 juiceDye(vec2 q) {
  vec2 a = texture(uNoise, vec3(0.42 * q, 0.045 * uTime)).rg - 0.5;
  q += 0.62 * a;
  vec2 b = texture(uNoise, vec3(1.05 * q + 0.3, 0.4 + 0.07 * uTime)).ba - 0.5;
  q += 0.30 * b;
  vec4 sum = vec4(mix(OWN, OWN_TOO, smoothstep(0.35, 0.68, texture(uNoise, vec3(0.9 * q, 0.7)).r)), 0.0) * 0.10;
  float all = 0.10;
  for (int i = 0; i < 6; i++) {
    vec2 d = (q - uBlob[i].xy) / max(uBlob[i].z, 0.02);
    float much = uBlob[i].w * exp(-1.6 * dot(d, d));
    much *= much, sum += uBlobDye[i] * much, all += much;
  }
  return sum / all;
}
