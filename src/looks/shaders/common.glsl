precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
uniform vec4 uView; // the middle of what is seen, and how wide and high that is
uniform vec2 uSea; // turns a place beside that middle into one on the screen
uniform float uTime, uTall; // seconds, and how high the water stands
uniform float uPixel; // how wide a point of the picture is
uniform vec3 uHigh, uMiddle, uLow, uGround, uLight; // the water, the sugar on the ground and the light, as light
uniform sampler3D uNoise;
// The light comes from the upper left and a little from the eye.
const vec3 LIGHT = vec3(-0.444, 0.768, 0.462);
const float SLANT = 0.42;

float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float luminance(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// What a width of jelly takes from light, from how its dye is written.
vec3 absorbOf(vec3 dye) { return -3.6 * log(max(dye, 0.03)); }

// From light to what the screen shows, done wherever something is drawn.
#ifdef SHOWN
float interleaved(vec2 pixel) { return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715)))); }
float film(float x) {
  x = max(x, 0.0);
  float toe = x * x / (x + 0.03);
  return toe < 0.60 ? toe : 0.60 + 0.40 * (1.0 - exp(-(toe - 0.60) / 0.40));
}
vec3 encode(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 developed(vec3 light) {
  float peak = max(light.r, max(light.g, light.b));
  if (peak <= 0.0) return vec3(0.0);
  vec3 kept = light * (film(peak) / peak), each = vec3(film(light.r), film(light.g), film(light.b));
  float white = 1.0 - 1.0 / (1.0 + 0.10 * max(peak - 1.2, 0.0));
  return encode(clamp(mix(mix(kept, each, 0.30), vec3(film(peak)), white), 0.0, 1.0)) + (interleaved(gl_FragCoord.xy) + interleaved(gl_FragCoord.yx + 47.0) - 1.0) / 255.0;
}
#endif

// The water at a height: what one sees when nothing is there. It gets lighter up to the surface, and also up to the edge of what is
// seen, so that one always knows where above is.
vec3 waterAt(float high) {
  float t = 0.42 * clamp(high / uTall, 0.0, 1.0) + 0.58 * clamp(0.5 + (high - uView.y) / uView.w, 0.0, 1.0);
  return mix(mix(uLow, uMiddle, smoothstep(0.0, 0.42, t)), uHigh, smoothstep(0.30, 0.95, t));
}
// Light in shafts, which lean and wander.
float shaftsAt(vec2 at, float seed) {
  float across = (at.x + SLANT * at.y) * 0.055 + seed, wide = texture(uNoise, vec3(across, seed, 0.012 * uTime)).r, fine = texture(uNoise, vec3(2.7 * across, seed + 0.37, 0.020 * uTime)).g;
  return smoothstep(0.44, 0.80, wide) * (0.45 + 1.1 * smoothstep(0.35, 0.75, fine));
}
// The net of light that the waves above throw on everything: thin bright threads between dark cells.
float netAt(vec2 at) {
  vec2 warp = 1.1 * (texture(uNoise, vec3(0.050 * at, 0.020 * uTime)).rg - 0.5);
  float a = texture(uNoise, vec3(0.072 * at + 0.35 * warp + 0.006 * uTime, 0.024 * uTime)).r, b = texture(uNoise, vec3(0.105 * at.yx - 0.30 * warp - 0.008 * uTime, 0.021 * uTime + 0.4)).g;
  return pow(max(1.0 - 4.2 * abs(a - b), 0.0), 4.0) + 0.35 * pow(max(1.0 - 3.0 * abs(a - 0.5), 0.0), 5.0);
}
// How high the sugar lies at a place.
float duneAt(float x) { return 1.1 * (texture(uNoise, vec3(0.022 * x, 0.2, 0.6)).r + 0.4 * texture(uNoise, vec3(0.07 * x, 0.7, 0.1)).g); }
