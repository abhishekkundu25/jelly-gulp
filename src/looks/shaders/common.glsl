precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
uniform vec4 uView; // the middle of what is seen, and how wide and high that is
uniform vec2 uSea; // turns a place beside that middle into one on the screen
uniform float uTime, uTall; // seconds, and how high the water stands
uniform float uPixel; // how wide a point of the picture is
uniform vec4 uGroundAt; // where its waves are in the middle of the view, how high it has grown in a new sea, and how far its waves are there: between two seas it is even
uniform vec2 uDrift; // where the pattern of the sea has come to in the middle of the view, and how large one unit of it is just now
uniform vec3 uHigh, uMiddle, uLow, uGround, uLight; // the water, the sugar on the ground and the light, as light
uniform vec3 uSky[3], uClouds[2]; // the sky just over the horizon, in the middle and high up, and its clouds in the sun and in the shade
uniform float uStorm; // how much of a storm there is above
uniform float uFizz, uTerraces; // how much it is a soda, and how far its hills are terraces
uniform sampler3D uNoise;
// The light comes from the upper left and a little from the eye.
const vec3 LIGHT = vec3(-0.444, 0.768, 0.462);
const float SLANT = 0.42;

// A place of the pattern of the sea, which grows with what one sees, but not quite as much.
vec2 patternAt(vec2 beside) { return vec2(uDrift.x + beside.x / uDrift.y, (uView.y + beside.y) / uDrift.y); }

float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float luminance(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// What a width of jelly takes from light, from how its dye is written.
vec3 absorbOf(vec3 dye) { return -3.6 * log(max(dye, 0.03)); }

#ifdef SHOWN
// From light to what the screen shows, done wherever something is drawn.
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

#ifndef TILE
uniform sampler2D uNet; // light that the waves above have bent together, a tile that goes on without an end
uniform sampler2D uGlow; // the light that all who swim here throw around them, and how much they take away
vec3 netAt(vec2 at) {
  // Two of them at once, or one would see it come again.
  vec3 a = textureLod(uNet, at, 0.0).rgb, b = textureLod(uNet, mat2(0.62, 0.41, -0.41, 0.62) * at + 0.37, 0.0).rgb;
  return 0.42 * (a + b) + 0.9 * a * b;
}
vec4 glowAt(vec2 beside) { return textureLod(uGlow, beside / uView.zw + 0.5, 0.0); }
#endif

uniform vec4 uWaves[6]; // what stands out of the surface or runs over it: where beside the middle of the view, how wide, how high, and how far a ring has run
// Lightning: about every seven seconds a soft double flash, and where across the picture it is, 0 to 1.
vec2 boltAt() {
  float each = uTime / 6.7, n = floor(each), a = hash12(vec2(n, 3.7)), since = 6.7 * fract(each) - 0.8 - 3.6 * a;
  float flash = since < 0.0 ? 0.0 : smoothstep(0.0, 0.07, since) * (0.75 * exp(-5.0 * since) + 0.9 * smoothstep(0.24, 0.31, since) * exp(-3.4 * max(since - 0.31, 0.0)));
  return vec2(uStorm * flash, 0.12 + 0.76 * hash12(vec2(n, 9.1)));
}
// How high the water stands beside the middle of the view: it swings a little.
float surfaceAt(float beside) {
  float more = 0.0;
  for (int i = 0; i < 6; i++) if (uWaves[i].z > 0.0) { float off = (abs(beside - uWaves[i].x) - uWaves[i].w) / uWaves[i].y; more += uWaves[i].z * exp(-off * off); }
  float x = uDrift.x + beside / uDrift.y;
  return uTall + more + (1.0 + 1.6 * uStorm) * uDrift.y * (0.14 * sin(0.9 * x + 0.8 * uTime) + 0.08 * sin(2.1 * x - 1.1 * uTime + 1.0) + 0.03 * sin(5.3 * x + 1.9 * uTime));
}
// The sky without clouds, `over` the water in heights of the view.
vec3 skyAt(float over) { return mix(mix(uSky[0], uSky[1], smoothstep(0.02, 0.34, over)), uSky[2], smoothstep(0.26, 0.95, over)); }

// The water at a height: what one sees when nothing is there. It gets lighter up to the surface, and also up to the edge of what is
// seen, so that one always knows where above is.
vec3 waterAt(float high) {
  if (high > uTall) return skyAt((high - uTall) / uView.w);
  float t = 0.42 * clamp(high / uTall, 0.0, 1.0) + 0.58 * clamp(0.5 + (high - uView.y) / uView.w, 0.0, 1.0);
  return mix(mix(uLow, uMiddle, smoothstep(0.0, 0.40, t)), uHigh, smoothstep(0.28, 0.80, t));
}
#ifndef TILE
uniform sampler2D uLamps; // in a dark sea: what all that glows throws on what is near
uniform float uDark; // how dark it is where nothing does
// The water in the dark: its own colours, a little deeper, and never quite black below.
vec3 nightAt(float y) { return 0.86 * waterAt(y) + 0.05 * uMiddle; }
// A shade in it: a little darker than that.
vec3 shadeAt(float y) { return 0.48 * nightAt(y) + 0.06 * uMiddle; }
// What is seen of something in the dark: near a lamp itself, in the light of that, and elsewhere only a shade, a little darker than the water and never black. `burns`: it glows by itself.
vec3 inDark(vec3 light, vec2 beside, float burns) {
  if (uDark <= 0.0) return light;
  vec3 lamps = textureLod(uLamps, beside / uView.zw + 0.5, 0.0).rgb;
  float most = max(lamps.r, max(lamps.g, lamps.b)), much = clamp(1.5 * most, 0.0, 1.0);
  return mix(light, mix(shadeAt(uView.y + beside.y), light * mix(vec3(1.0), lamps / max(most, 1e-3), 0.40 * (1.0 - burns)), max(much, burns)), uDark);
}
#endif
// How much of the sun gets to a height.
vec3 sunAt(float high) { return uLight * (0.55 + 0.45 * clamp(0.5 + (high - uView.y) / uView.w, 0.0, 1.0)); }
// Light in shafts, which lean and wander.
float shaftsAt(vec2 at, float seed) {
  float across = (at.x + SLANT * at.y) * 0.055 + seed, wide = texture(uNoise, vec3(across, seed, 0.012 * uTime)).r, fine = texture(uNoise, vec3(2.7 * across, seed + 0.37, 0.020 * uTime)).g, thin = texture(uNoise, vec3(9.1 * across, seed + 0.71, 0.031 * uTime)).b;
  return smoothstep(0.42, 0.78, wide) * (0.35 + 1.0 * smoothstep(0.35, 0.75, fine) + 0.55 * smoothstep(0.45, 0.8, thin));
}
// How high the sugar lies beside the middle of the view: the same as `groundAt` in src/water/weed.ts.
float duneAt(float beside) { return uGroundAt.z * (0.9 + uGroundAt.w * (0.35 * sin(0.31 * beside + uGroundAt.x) + 0.2 * sin(0.83 * beside + uGroundAt.y))); }
