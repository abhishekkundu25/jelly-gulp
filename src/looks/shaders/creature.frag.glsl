// Clear jelly in water. What is behind it is seen through it, bent, and the more so the nearer to its edge. Light comes in on the side of
// the sun, is caught on its way, and gathers bright on the other side. It is deep in colour where it is thick. Its skin is wet: the bright
// surface lies on its back as a long line. And the one sign of the game: in what fits there is a lamp, what does not is quiet, what is
// larger is dark with a light deep in it and a cold rim.
// Your belly and the light in you are only in the shader that draws you: the one that the solver has bent, or with `MINE` a bench.
#ifdef SOLVED
#define MINE
#endif
in vec3 vNormal, vDye, vRest;
in vec4 vFinish;
in vec2 vAt;
in float vCalm;
flat in float vYou;
in vec2 vIn; // its place on the straight body, for what lies in it
flat in vec4 vLook, vHeart;
in vec3 vWay;
#ifdef SOLVED
in vec3 vMouth;
in float vGlow;
in float vNear;
in vec2 vLips;
in vec4 vShade;
in float vEnd;
uniform vec4 uRoom; // below 0 in z: a rod, and how much darker whoever holds it is
in float vGate; // below 0: beyond the lips through which it goes
uniform int uPart; // 0 all of it, 1 only the near half of the lips, which lies before what goes in, 2 only its eyes, which lie before everything
flat in vec2 vInner;
flat in vec3 vTorn;
#endif
out vec4 outColor;
uniform vec2 uChange; // how far a light has run through you, and how strong that is
uniform float uOwnFins; // how far your fins shine in their own colour: clear ones have that of the water, which would make rose grey and gold green
uniform vec3 uTide, uGift; // the colour of the light that runs through you, and that of your patterns
uniform vec4 uShimmer, uTraits; // of yours: what shimmers in its back, and how much there is of shields, spots, a glow from within, and lamps along its side
uniform vec4 uKeeps; // of a great fish: the light in which its fins and its milk shine by themselves, and how much of its colour it keeps although it is larger than you
uniform vec3 uNight; // what the dark jelly of a hunter swallows of the light: that is the colour of its night
uniform float uMyRim; // how far your own rim is dark
uniform float uStill; // how far time stands still: then all that is wet flashes
uniform vec4 uHeart; // of its kind: where the light in its middle is, how large, and how thick it is there
#ifndef FAR
uniform sampler2D uBehind;
#endif
const vec3 GOLD = vec3(1.50, 1.02, 0.36), COLD = vec3(0.62, 1.05, 1.35);
const float TAU = 6.2832;

vec3 behindAt(vec2 at) {
#ifdef FAR
  return waterAt(uView.y + at.y);
#else
  return textureLod(uBehind, clamp(at / uView.zw + 0.5, 0.004, 0.996), 0.0).rgb;
#endif
}
// How much of what is drawn just now glows by itself.
float burns = 0.0;
void show(vec3 light, float alpha) {
#ifdef FAR
  // What goes back into the water is gone at last, also where the dark makes it darker than that.
  if (vHeart.w < 0.0) alpha *= smoothstep(1.0, 0.76, vLook.w);
  if (uDark > 0.0) light = mix(light, max(0.6 * light, 1.6 * shadeAt(uView.y + vAt.y)), uDark);
  outColor = vec4(light * alpha, alpha);
#else
  // Plants stand in the sugar of the ground.
  if (vHeart.w < 0.0) alpha *= smoothstep(-0.65, -0.05, (uView.y + vAt.y - duneAt(vAt.x)) / uDrift.y);
  // Water lies before what stands there, and the more the deeper a rock goes down.
  if (vHeart.w < 0.0) alpha *= smoothstep(1.0, 0.90, vLook.w);
  if (vHeart.w < 0.0) light = mix(light, waterAt(uView.y + vAt.y), vFinish.y < 0.1 && vFinish.x > 1.5 ? max(vLook.w, vFinish.x - 2.0) : vLook.w);
  light = inDark(light, vAt, burns);
#ifdef SOLVED
  if (uRoom.z < -1.0 && uDark > 0.0) light = mix(light, shadeAt(uView.y + vAt.y), (-1.0 - uRoom.z) * smoothstep(uRoom.w + 0.10, uRoom.w, vRest.y));
#endif
  outColor = vec4(developed(light) * alpha, alpha);
#endif
}

#ifdef MINE
// How near a place is to the edge of its hexagon, 0 there and 0.5 in the middle, and a number of that one.
vec2 hexAt(vec2 p) {
  const vec2 r = vec2(1.0, 1.7320508), h = 0.5 * r;
  vec2 a = mod(p, r) - h, b = mod(p - h, r) - h, g = dot(a, a) < dot(b, b) ? a : b;
  return vec2(0.5 - max(abs(g.x), dot(abs(g), 0.5 * r)), hash12(floor((p - g) * 4.0 + 0.5)));
}
// What you have swallowed melts, and its light rises in you like a tide: out of the belly, through all of the body and into the fins, and there it sinks in.
vec3 changed(vec3 light, float lit) {
  float far = length(vRest.xy - vec2(0.10, -0.08)), front = 3.4 * uChange.x, d = (far - front) / 0.34, much = smoothstep(front, front - 0.55, far) * smoothstep(0.0, 0.06, uChange.x) * smoothstep(1.0, 0.60, uChange.x);
  vec3 own = uTide;
  return mix(light, own * (0.30 + 1.05 * luminance(light)), 0.72 * uChange.y * much) + own * lit * 0.55 * uChange.y * exp(-d * d) * smoothstep(0.0, 0.10, uChange.x) * smoothstep(1.0, 0.75, uChange.x);
}
// What you have taken from the great fish lies in your jelly as light.
vec3 traitsAt(vec3 n, vec3 sun, float turn) {
  float back = uKind.x - vRest.x, ends = smoothstep(0.18, 0.75, back) * smoothstep(uKind.y * 0.86, uKind.y * 0.55, back), high = smoothstep(-0.10, 0.30, vRest.y / (0.5 + 1e-3)), at = atan(vRest.z, max(vRest.y, 0.02));
  vec2 scales = hexAt(vec2(7.0 * vRest.x, 3.2 * at + 0.15 * vRest.x));
  // Each scale gives light for a moment as the sun or the body goes on.
  float glints = pow(0.5 + 0.5 * cos(TAU * (scales.y + 0.10 * uTime) + 9.0 * n.x + 5.0 * n.y), 10.0), shimmers = uShimmer.a * ends * high * (0.16 * smoothstep(0.0, 0.10, scales.x) * (1.0 - turn) + 0.75 * glints * smoothstep(0.02, 0.22, scales.x));
  vec3 light = uShimmer.rgb * shimmers * (0.6 + 0.4 * sun);
  if (uTraits.x > 0.0) {
    vec2 one = hexAt(vec2(3.0 * vRest.x + 0.2, 1.45 * at));
    light += uTraits.x * ends * high * (uGift * (0.65 * smoothstep(0.11, 0.03, one.x) + 0.22 * smoothstep(0.05, 0.40, one.x) * (0.5 + one.y)));
  }
  if (uTraits.y > 0.0) {
    vec2 grid = vec2(4.2 * vRest.x, 4.2 * vRest.y + 2.1 * step(0.5, fract(2.1 * vRest.x))), cell = floor(grid);
    float a = hash12(cell + 3.0), far = length(grid - cell - 0.5 - 0.3 * vec2(a - 0.5, fract(7.0 * a) - 0.5));
    light += uTraits.y * ends * vec3(1.0, 0.86, 0.72) * 0.75 * smoothstep(0.10 + 0.16 * a, 0.04 + 0.10 * a, far) * step(0.35, a);
  }
  light += uTraits.z * uGift * (0.10 + 0.34 * (1.0 - turn) * (1.0 - turn)) * (0.9 + 0.1 * sin(1.1 * uTime));
  if (uTraits.w > 0.0) {
    float row = 6.5 * back, k = floor(row), lamp = length(vec2((row - k - 0.5) / 6.5, vRest.y - 0.02 - 0.10 * sin(1.4 * back)));
    light += uTraits.w * smoothstep(0.45, 0.62, back) * smoothstep(uKind.y * 0.95, uKind.y * 0.75, back) * uGift * (1.7 * smoothstep(0.034, 0.018, lamp) + 0.40 * exp(-260.0 * lamp * lamp)) * (0.75 + 0.25 * sin(2.4 * uTime - 0.9 * k));
  }
  return light;
}
#endif

#ifdef SOLVED
/** Whether somebody else's skin lies over this place, 0 to 1. */
float underSkin() { return (1.0 - vYou) * smoothstep(0.15, 0.34, vGlow); }
#endif
void main() {
  float what = vFinish.y, size = vWay.z, tail = vLook.z < 0.0 ? -vLook.z * smoothstep(0.18, 0.09, vCalm) : vLook.z * smoothstep(0.52, 0.74, vCalm), gold = max(max(vLook.x, 0.0), tail), larger = vLook.y * (1.0 - tail), cold = larger * (1.0 - uKeeps.a), dim = max(-vLook.x, 0.0);
  float world = uView.y + vAt.y, scale = uDrift.y;
  vec2 at = patternAt(vAt);
  vec3 n = normalize(vNormal);
  if (what < 0.75 && n.z <= 0.0) discard;
  vec3 takes = absorbOf(vDye), sun = sunAt(world), water = waterAt(world);
  float around = luminance(water);

#ifdef SOLVED
  // Only where one is going to see them.
  vec2 torn = (what < 0.75 ? n.z > 0.0 : vTorn.z > 0.0) ? cracksAt(vRest, vTorn.y, what < 0.75 ? vTorn.z : vTorn.z > 0.0 ? max(1e-3, 1.25 * vTorn.z - 0.25) : 0.0) : vec2(0.0, 1.0);
  if (vGate < 0.0) discard;
  if (torn.y < 0.0 || (uPart == 1 && (vMouth.x < 0.02 || vNear < -0.06 || what > 0.2) && what < 4.5) || (uPart == 2 && (what < 2.5 || what > 4.5))) discard;
#endif
  // What grows up from the ground ends at the waves, or it would be a wall in the sky.
  if (vHeart.w < 0.0 && vHeart.w > -1.5 && world > uTall - 2.0 && world > surfaceAt(vAt.x)) discard;
#ifdef FAR
  // Somebody large far away: only as dark as the water between lets it be, with light along the back.
  float face_ = what < 0.75 ? max(n.z, 0.0) : 1.0, edge_ = what < 0.75 ? smoothstep(0.0, 0.30, face_) : smoothstep(0.0, vHeart.w < 0.0 ? 0.05 : 0.30, what - 1.0) * smoothstep(0.0, vHeart.w < 0.0 ? 0.02 : 0.35, vFinish.w);
  // Above the waves it stands against the sky, in the deep colours of the sea.
  if (world > uTall) water = mix(uMiddle, water, 0.10);
  if (what > 4.5) discard;
  if (what > 3.2 && what < 3.5) { show(vDye * vDye * (0.70 + 0.80 * n.z) * (1.0 - 0.5 * vLook.w), smoothstep(0.0, 0.25, n.z)); return; }
  if (what > 2.5) { show(mix(water, sun, 0.55 * smoothstep(0.80, 0.95, dot(n, normalize(vec3(-0.4, 0.5, 0.76))))), 0.50 * edge_); return; }
  if (what < 0.75 && n.z <= 0.0) discard;
  // The far shapes of a land have no light of the waves on them.
  float above = what < 0.75 && vHeart.w >= 0.0 ? smoothstep(0.10, 1.0, n.y) : 0.0;
  vec3 deep_ = mix(water * vec3(0.30, 0.46, 0.58), water, vLook.w);
  // Icing is seen far away too.
  if (vHeart.w < 0.0 && vFinish.z > 0.97 && what < 0.75) deep_ = mix(water * 1.9 + 0.16 * sun, water, 0.6 * vLook.w);
  if (what < 2.5 && what > 0.75) deep_ *= 1.0 - 0.10 * smoothstep(0.1, 0.8, vFinish.w);
  deep_ += sun * above * (0.14 + 0.16 * netAt(0.08 * vec2(at.x + 0.3 * at.y, 0.3 * at.y + 2.0 * n.z))) + uLow * 0.10 * (1.0 - face_) * smoothstep(0.2, -0.8, n.y);
  // The foot of a range lies in haze.
  if (vHeart.w < 0.0 && vFinish.x > 1.5) deep_ = mix(deep_, water, vFinish.x - 2.0);
  show(deep_, edge_);
#else
  vec4 near = glowAt(vAt + 0.55 * size * n.xy);
  // A mouth. Its rim is the jelly of the head and goes on below; shut it is only a line.
  bool isLips = what > 4.5 && what < 5.5;
  // The light that is its own, as a colour alone.
  float brightest = max(vHeart.r, max(vHeart.g, vHeart.b));
  vec3 own = brightest > 1e-3 ? max(vHeart.rgb, 0.0) / brightest : vec3(0.46, 0.10, 1.0);
  // Whoever has no heart that shines glows in the light of its fins, softly, and in lilac where that has hardly a colour.
  if (brightest <= 1e-3 && uKeeps.a > 0.0) { own = sqrt(uKeeps.rgb / max(max(uKeeps.r, uKeeps.g), max(uKeeps.b, 1e-3))); own = mix(vec3(0.62, 0.45, 1.0), own, smoothstep(0.10, 0.35, 1.0 - min(own.r, min(own.g, own.b)))); }
#ifdef SOLVED
  if (what > 5.5) {
    // One looks into a hollow, through its clear jelly, which bends the light inwards: from the opening on to its far wall. It glows from its depth, and at its edge there is a breath of rose.
    if (uPart == 1) discard;
    vec3 ray = normalize(vDye * vec3(0.42, 0.42, 1.0)), from = vec3(vIn, 0.0), middle = vec3(0.0, 0.0, -0.75);
    float along = dot(from - middle, ray), wall = -along + sqrt(max(along * along - dot(from - middle, from - middle) + 1.5625, 0.0));
    vec3 hit = from + wall * ray, inwards = (middle - hit) / 1.25;
    float deep = clamp(-hit.z / 2.0, 0.0, 1.0), ends = length(hit - vec3(0.0, -0.15, -1.9)), glow = exp(-1.6 * ends * ends), lit = 0.72 + 0.34 * inwards.y + 0.20 * inwards.z, edge = smoothstep(0.72, 1.0, length(vIn));
    vec3 light = vYou > 0.5 ? mix(vec3(0.95, 0.42, 0.42), vec3(1.55, 0.58, 0.26), smoothstep(0.15, 0.80, deep)) * lit + vec3(2.0, 1.75, 0.95) * glow : mix(0.05 * own * own, 0.62 * own * own, smoothstep(0.20, 0.90, deep)) * lit + (0.16 + 1.25 * own) * own * glow;
    show(mix(light, light * mix(vec3(0.92, 0.66, 0.70), vec3(0.45), cold), edge) * (0.80 + 0.20 * around), 1.0);
    return;
  }
#endif
  if (isLips) what = 0.0;
#ifndef SOLVED
  if (what > 3.5) {
    // Rock candy: each facet shows another place behind it, and breaks the light into its colours.
    float edge = smoothstep(0.22, 0.0, vFinish.x), lit = 0.5 + 0.5 * dot(n, LIGHT), flash = pow(max(dot(n, normalize(vec3(-0.35 + 0.25 * sin(0.4 * uTime + 9.0 * n.x), 0.62, 0.70))), 0.0), 24.0);
    vec2 bent = scale * (-1.9 * n.xy - 0.25 * vRest.xy);
    vec3 through = vec3(behindAt(vAt + 0.90 * bent).r, behindAt(vAt + bent).g, behindAt(vAt + 1.12 * bent).b);
    vec3 light = through * exp(-takes * 0.26) * (0.62 + 0.30 * lit) + sun * exp(-takes * 0.20) * (0.10 + 0.20 * lit * lit + 0.22 * smoothstep(0.7, 0.0, vRest.y));
    light += sun * (0.75 * flash + 0.55 * edge * lit + 0.16 * netAt(0.16 * at + 0.4 * n.xy) * lit) + near.rgb * 0.8;
    light += 0.30 * sun * edge * cos(TAU * (0.6 * vRest.y + n.x + vec3(0.0, 0.33, 0.67)));
    show(light, 0.96);
    return;
  }
#endif
  if (what > 0.75 && what < 2.5) {
    // A fin: a thin clear veil. Light runs out in it along its rays, and it is brightest at its rim.
    float rim = what - 1.0, out_ = vFinish.w, ray = pow(0.5 + 0.5 * cos(TAU * vFinish.x), 4.0), fine = 0.5 + 0.5 * cos(3.0 * TAU * vFinish.x), sharp = clamp(rim / max(fwidth(rim), 1e-4), 0.0, 1.0), edge = smoothstep(0.30, 0.02, rim), lit = 0.65 + 0.35 * abs(dot(n, LIGHT));
    takes = mix(takes, 0.30 * vec3(takes.rg, min(takes.b, 1.0)) + max(0.62 * uNight - vec3(0.1, 0.05, 0.5), 0.2), cold);
    vec3 own = exp(-takes * 0.34), pale = exp(-takes * 0.12), sheen = 0.5 + 0.5 * cos(TAU * (0.55 * out_ + 0.8 * n.x + 0.3 * vFinish.x + vec3(0.0, 0.33, 0.67)));
    vec3 light = behindAt(vAt - 0.35 * size * n.xy - 0.05 * size * vec2(ray)) * own * 0.95;
    light += sun * lit * (own * (0.16 + 0.10 * fine) + pale * (0.34 * ray * (1.0 - 0.5 * out_) + 0.62 * edge)) + sun * 0.13 * sheen * out_ + near.rgb * own * 0.5;
#ifndef SOLVED
    // A fan coral has a light of its own.
    if (vHeart.w < 0.0) light = mix(light, sun * exp(-takes * 0.26) * (0.42 + 0.30 * ray + 0.18 * fine + 0.45 * edge) + 0.16 * water, 0.62);
#endif
    light += max(vHeart.rgb, 0.0) * pale * (0.75 * (1.0 - out_) * (0.4 + 0.6 * ray));
    vec3 night = behindAt(vAt - 0.35 * size * n.xy) * exp(-takes * 0.9) * 0.55 + sun * exp(-takes * 0.8) * (0.06 + 0.12 * fine * out_ + 0.16 * ray) + vHeart.rgb * (0.10 + 0.75 * (1.0 - out_) * (0.4 + ray)) + COLD * 0.50 * edge * edge * edge;
    light = mix(light, night, cold);
    // Of a great fish it shines by itself, or the water behind it would take its colour.
    light = mix(light, light * 0.42 + uKeeps.rgb * (0.50 + 0.75 * ray * (1.0 - 0.4 * out_) + 0.75 * edge) + COLD * 0.55 * larger * edge * edge * edge, 0.85 * step(1e-3, uKeeps.a) * (1.0 - 0.6 * dim));
    light = mix(light, light * 0.55 + GOLD * pale * (0.34 + 0.40 * ray + 0.52 * edge), 0.95 * gold);
    light = mix(light, water * mix(vec3(1.0), pale, 0.7) * (0.80 + 0.12 * ray), 0.88 * dim);
    light = mix(light, vec3(1.42, 0.92, 0.08) * (0.30 + 0.34 * ray + 0.55 * edge), 0.86 * tail);
#ifdef MINE
    if (vYou > 0.5) light = mix(light, light * 0.40 + vDye * vDye * (0.42 + 0.34 * ray * (1.0 - 0.4 * out_) + 0.55 * edge) * (0.55 + 0.45 * sun), uOwnFins);
    if (vYou > 0.5) light = changed(light, 0.6 + 0.4 * ray);
    if (vYou > 0.5) light = mix(light, vec3(0.10, 0.07, 0.24), 0.84 * uMyRim * smoothstep(0.22, 0.03, rim));
#endif
#ifdef SOLVED
    // Of whoever lies under your skin the thin parts would drown in that: there they have their own full colour, never a dark one, and a fine light rim.
    light = mix(light, vDye * vDye * (0.86 + 0.30 * ray) + 0.7 * vDye * edge * edge, 0.8 * underSkin());
    // Those beside a belly are no more than a veil while somebody sits in there.
    sharp *= 1.0 - 0.85 * vMouth.y * smoothstep(0.12, 0.30, abs(vRest.z));
#endif
    show(light, sharp * smoothstep(0.0, 0.22, out_) * clamp(0.72 + 0.28 * max(edge, ray) + 0.16 * cold, 0.0, 1.0));
    return;
  }
  float face = n.z;
  if (face <= 0.0) discard;
  float alpha = clamp(face / max(fwidth(face), 1e-4), 0.0, 1.0);
  // In the dark one sees lamps and eyes of themselves, and a glimmer of what fits.
  burns = what > 3.2 && what < 3.5 ? 1.0 : what > 2.5 && what < 3.2 ? 0.75 : 0.30 * gold;
  if (what > 3.2) {
    // A light under its skin: cold, and brighter when its heart is.
    vec3 dye = vDye * vDye;
    // A bulb: it shines by itself, brightest in its middle, and has no edge.
    if (vFinish.w > 1.5) {
      float lit = 0.92 + 0.08 * sin(2.3 * uTime + TAU * vHeart.w);
      show((dye * (0.55 + 0.75 * face) + vec3(1.0, 0.98, 0.90) * 0.95 * pow(face, 3.0)) * lit, alpha * smoothstep(0.0, 0.45, face) * (1.0 - 0.5 * vLook.w));
      return;
    }
    // In a row of them the light runs from the head to the tail.
    if (vFinish.w > 0.0) dye *= 0.45 + 2.4 * pow(0.5 + 0.5 * cos(TAU * (1.5 * vFinish.w - 0.42 * uTime)), 5.0);
    // Or it fills from the tail to the head as it winds up, so that one can read when it will rush.
    if (vFinish.w < 0.0) {
      float lit = 0.0, first = 0.0, seen = alpha * smoothstep(0.0, 0.55, face);
#ifdef SOLVED
      float goes = 1.15 * vMouth.z + vFinish.w;
      lit = smoothstep(-0.10, 0.03, goes), first = lit * exp(-40.0 * goes * goes), seen *= 1.0 - 0.6 * vMouth.y;
#endif
      show(mix(dye * 0.30, (dye.r > 2.0 * dye.b ? 1.7 * dye + 0.10 : vec3(1.05, 0.98, 0.86)) + 0.8 * first, lit) * (0.55 + 0.6 * face * face), seen * (0.55 + 0.45 * lit));
      return;
    }
    show(dye * (0.42 + 1.1 * face * face) * (0.55 + 5.0 * luminance(vHeart.rgb)) + vec3(0.8) * pow(face, 9.0) * (0.4 + 4.0 * luminance(vHeart.rgb)), alpha * smoothstep(0.0, 0.55, face)
#ifdef SOLVED
      * (1.0 - 0.6 * vMouth.y)
#endif
    );
    return;
  }
  if (what > 2.5) {
    // An eye is a wet dark bead with a warm light in its depth and the sky in it. Yours lie in white, so that one finds them.
    float low = max(dot(n, normalize(vec3(0.5, -0.6, 0.55))), 0.0);
    vec3 light = vec3(0.012, 0.007, 0.012) + vec3(0.22, 0.09, 0.06) * pow(low, 3.0) + uHigh * 0.30 * pow(1.0 - face, 3.0);
    if (vDye.r > 0.5) {
      vec3 looks = vec3(0.30 * vWay.xy, 0.95);
#ifdef SOLVED
      looks.xy = mix(looks.xy, 0.52 * vRest.xy, min(1.0, 1.4 * length(vRest.xy)));
      float small = 0.10 * max(vMouth.z - 0.4, 0.0);
#else
      float small = 0.0;
#endif
      float pupil = dot(n, normalize(looks)) - small, wide = fwidth(pupil);
      vec3 white = vec3(0.98, 0.97, 0.95) * (0.62 + 0.55 * max(dot(n, LIGHT), 0.0)) + 0.16 * vHeart.rgb * max(-n.y, 0.0);
      light = mix(white, light, smoothstep(0.62 - wide, 0.62 + wide, pupil));
    }
    light += vec3(2.4) * smoothstep(0.885, 0.925, dot(n, normalize(vec3(-0.34, 0.46, 0.80)))) + vec3(0.55) * smoothstep(0.965, 0.985, dot(n, normalize(vec3(0.34, -0.28, 0.88))));
    if (vFinish.z > 0.0) {
      // A heavy lid of its own jelly, which lies lower towards its nose. It only is as heavy as long as one had better keep away.
      vec2 ahead = normalize(vWay.xy + 1e-5), above = ahead.x < 0.0 ? vec2(ahead.y, -ahead.x) : vec2(-ahead.y, ahead.x);
      float high = dot(n.xy, above) + 0.55 * dot(n.xy, ahead), edge = 1.0 - vFinish.z * (0.4 + 1.3 * cold), wide = fwidth(high) + 0.01;
      light = mix(light, mix(0.30 * water, vec3(0.040, 0.014, 0.090), cold) + 0.10 * sun * max(dot(n, LIGHT), 0.0) + COLD * 0.55 * smoothstep(0.16, 0.02, abs(high - edge - 0.06)), smoothstep(edge - wide, edge + wide, high));
    }
#ifdef SOLVED
    // Just before it bursts it blinks: two lids of its own jelly, and a line where they meet.
    float shut = max(smoothstep(0.80, 0.94, vTorn.y), vMouth.x), glad = vMouth.y;
    vec3 lid_ = water * 0.30 + sun * vec3(0.92, 0.95, 0.90) * (0.75 + 0.6 * max(dot(n, LIGHT), 0.0));
    if (glad > 0.01) {
      // Glad, its cheek comes up from below, round.
      float up = n.y + 0.50 * n.x * n.x - mix(-1.02, 0.02, glad), soft = fwidth(up) + 0.01;
      light = mix(light, lid_, smoothstep(soft, -soft, up)), light *= 1.0 - 0.70 * smoothstep(0.09, 0.03, abs(up)) * smoothstep(0.2, 0.7, glad);
    }
    float meets = -0.10 + 0.30 * n.x * n.x, lid = smoothstep(1.02 - 1.04 * shut, 0.98 - 1.04 * shut, abs(n.y - meets) - 0.02);
    if (shut > 0.0) light = mix(light, lid_, (1.0 - lid) * step(0.01, shut));
    if (shut > 0.6) light *= 1.0 - 0.85 * smoothstep(0.10, 0.04, abs(n.y - meets));
#endif
    show(light, alpha);
    return;
  }

  float deep = vHeart.w < 0.0 ? min(vFinish.x, 0.3) : vFinish.x, thick = 2.0 * deep * face, turn = 1.0 - face, points = size / uPixel;
  // What is larger is as dark as blackberries.
  takes = mix(takes, 0.45 * vec3(takes.rg, min(takes.b, 1.0)) + uNight, cold);
  // It is poured, so it is not the same all the way through.
  vec3 stir = texture(uNoise, 0.42 * vRest + vec3(0.0, 0.02 * uTime, 7.0 * vHeart.w)).rgb - 0.5;
  vec3 dense = takes * (1.35 - 0.45 * max(gold, dim) + 0.9 * stir.x) + 0.08;
  // A lens: in its middle one sees what is behind a little larger, along its edge what lies far on the other side.
  vec2 bent = -n.xy * (0.30 * size * thick + scale * (2.6 * turn * turn + 0.5 * turn));
  vec3 behind = behindAt(vAt + bent);
  // Blue water would leave nothing of a red jelly: part of what comes through is the white light of the sun.
  behind = mix(behind, vec3(1.15 * luminance(behind)), 0.60 * clamp(0.5 * max(takes.r, max(takes.g, takes.b)), 0.0, 1.0) * (1.0 - 0.8 * dim));
  // What the way through it catches of the light that comes in from the sun.
  vec3 caught = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float into = (float(i) + 0.5) / 3.0;
    vec3 at = vec3(n.xy, face * (1.0 - 2.0 * into)) * 0.98;
    float along = dot(at, LIGHT), wall = sqrt(max(along * along + 1.0 - dot(at, at), 0.0)) - along;
    caught += exp(-dense * deep * (0.25 + 1.25 * wall) - dense * thick * into * 0.8);
  }
  // Clear jelly catches hardly any of it.
  caught *= sun * (1.0 - exp(-1.5 * thick)) / 3.0 * clamp(0.35 * max(takes.r, max(takes.g, takes.b)), 0.10, 1.0);
  float focus = max(dot(vec3(n.xy, -face), -LIGHT), 0.0), gathers = (0.55 * pow(focus, 3.0) + 1.5 * pow(focus, 16.0)) * (1.0 - exp(-6.0 * thick));
  vec3 left = exp(-dense * mix(0.06 + 0.80 * thick * thick, 0.30 + 0.90 * thick, cold)), pale = exp(-dense * (0.26 + 0.30 * thick)), net = netAt(0.13 * vec2(at.x + SLANT * at.y, 0.4 * at.y + 1.6 * size / scale * n.z)) * smoothstep(0.0, 0.8, n.y);
  vec3 light = 0.95 * behind * left + 0.42 * caught + sun * pale * (0.80 * gathers + 0.34 * net) + near.rgb * pale * (0.35 + 0.65 * turn);
  light = mix(light, exp(-takes * 0.30) * (sun * (0.20 + 0.50 * max(dot(n, LIGHT), 0.0) + 0.4 * net) + 0.35 * water), 0.8 * vFinish.z);
#ifndef SOLVED
  // A coral has a light of its own, or it would be only grey in blue water.
  if (vHeart.w < 0.0) light += vFinish.z * exp(-takes * 0.40) * sun * (0.22 + 0.42 * face);
#endif
#ifdef MINE
  // So has the crest that you have taken from somebody.
  if (vYou > 0.5) light += uOwnFins * vFinish.z * exp(-takes * 0.40) * (0.5 + 0.5 * sun) * (0.40 + 0.80 * face);
#endif
  light += uKeeps.rgb * (1.0 - 0.8 * dim) * (0.10 + 0.95 * vFinish.z) * (0.45 + 0.55 * face);

  float full = 0.0; // how far one looks into juice here
#ifdef MINE
  if (vYou > 0.5 && !isLips) {
    // Between the juice and the water there is a clear skin.
    float nearest = sqrt(max(1.0 - face * face, 0.0)) / 0.86, soft = max(fwidth(nearest), 0.01), room = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, nearest), half_ = sqrt(max(1.0 - nearest * nearest, 0.0));
    vec2 inIt = bellyAt(vIn);
    float back = 0.22 * half_ * deep * 2.0, above = aboveJuice(inIt), behindIt = aboveJuice(inIt - back * uUp), point = max(fwidth(above), 1e-4);
    vec4 dyed = juiceDye(above < 0.03 ? inIt : inIt - back * uUp);
    vec3 takesIn = absorbOf(dyed.rgb / max(max(dyed.r, max(dyed.g, dyed.b)), 0.01) * 0.98), denseIn = takesIn * (1.75 + 1.0 * stir.x) + 0.05;
    float way = 2.0 * deep * 0.86 * half_;
    // Light on its way through it, in four steps, and what each of them catches.
    vec3 seen = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      float into = (float(i) + 0.5) / 4.0;
      vec3 q = vec3(n.xy / 0.86, half_ * (1.0 - 2.0 * into));
      float along = dot(q, LIGHT), wall = sqrt(max(along * along + 1.0 - dot(q, q), 0.0)) - along;
      seen += exp(-denseIn * deep * (0.16 + 1.05 * wall) - denseIn * way * into * 0.9);
    }
    vec3 clearIn = exp(-denseIn * (0.22 + 0.26 * way)), ground = mix(behind, vec3(1.2 * luminance(behind)), 0.55);
    vec3 inside = 0.85 * ground * exp(-denseIn * (0.10 + 0.95 * way)) + sun * seen * 0.17 * (1.0 - exp(-2.6 * way)) + sun * clearIn * (0.95 * gathers + 0.32 * net);
    // It has a light of its own, most where something fresh has just come in.
    inside += clearIn * clearIn * (0.14 + 0.90 * dyed.a) * (0.35 + 0.65 * half_);
    // Its surface: a bright line where it meets the skin before one, behind that the surface itself, and the line at the far side.
    float level = looksUp(inIt), under = smoothstep(point, -point, above), top = (1.0 - under) * smoothstep(0.022 + point, -0.022 - point, behindIt);
    inside *= 1.0 - 0.22 * level * smoothstep(-0.075, -0.012, above);
    inside += (sun * clearIn * 1.1 + 0.25 * uLight) * level * smoothstep(0.026 + point, 0.008, abs(above + 0.012));
    vec3 surface = sun * clearIn * (0.80 + 0.75 * netAt(0.5 * vRest.xy + 0.05 * at).g) + 0.30 * uHigh ;
    full = room * under;
    light = mix(light, inside, full), light = mix(light, surface, room * top * 0.62);
    light = airIn(light, inIt, sun, room);
    // The skin in which it lies: a fine dark line, and a bright one.
    light *= 1.0 - 0.26 * smoothstep(0.90, 0.985, nearest) * smoothstep(1.06, 1.0, nearest) * full;
  }
#endif

  // A light in its middle, seen through all of the jelly before it.
  float beats = 1.0 + 0.10 * sin(1.9 * uTime + TAU * vHeart.w);
  vec2 off = (vRest.xy + 0.16 * n.xy * thick - uHeart.xy) / uHeart.z;
#ifdef SOLVED
  off -= vInner / uHeart.z;
#endif
  float heart = exp(-1.5 * dot(off, off)) * beats, core = exp(-9.0 * dot(off, off));
  light *= mix(vec3(1.0), vec3(1.0, 0.36, 0.26), step(1e-3, vHeart.r) * (1.0 - cold) * min(1.15 * heart, 1.0));
  light += vHeart.rgb * (1.30 * heart * (1.0 + 0.3 * cold) + 0.08 * (1.0 - turn * turn) + 0.35 * gathers + 1.2 * core) + vHeart.r * vec3(0.55, 0.62, 0.20) * core * (1.0 - cold);

#ifdef MINE
  if (vYou > 0.5) light = changed(light + traitsAt(n, sun, turn), 0.35 + 0.65 * face);
  // Yours is the brightest thing in you, through all of the juice.
  if (vYou > 0.5) { float ember = exp(-3.4 * dot(off, off)) * beats; light = mix(light, vec3(1.0, 0.125, 0.045) + vec3(0.30, 0.28, 0.08) * core * core, 0.96 * ember); }
#endif

  // It fits: a lamp shines in it, in its own colour. It stays clear.
  if (gold > 0.0) {
    vec3 own = exp(-dense * (0.24 + 0.30 * thick)), lamp = light * 0.95 + own * vec3(1.22, 1.00, 0.60) * (0.07 + 0.16 * face * face + 0.62 * focus * focus * focus) * gold;
    lamp += max(0.80 * around - luminance(lamp), 0.0) * mix(own / max(luminance(own), 0.12), vec3(1.15, 0.90, 0.50), 0.22 + 0.55 * tail) * (0.25 + 0.75 * face * face);
    light = mix(light, lamp, min(1.0, 1.4 * gold));
    // Where one can begin with somebody large, however dark it is: honey.
    light = mix(light, (vLook.z < 0.0 ? mix(vec3(1.30, 0.42, 0.03), vec3(1.60, 1.02, 0.20), smoothstep(0.15, 0.95, face)) * (0.42 + 0.62 * face * face + 0.70 * focus * focus) : vec3(1.42, 0.92, 0.08) * (0.34 + 0.40 * face + 0.55 * focus * focus)) + 0.30 * sun * net, 0.88 * smoothstep(0.0, 0.55, tail));
  }
  // It is as large as you: as light as the water is there and nearly of its colour. Grey would be brown in a warm sea.
  if (dim > 0.0) { vec3 grey = mix(light, luminance(light) * water / max(around, 1e-3), 0.58); light = mix(light, mix(grey * (0.72 * around / max(luminance(grey), 1e-3)), behind * mix(vec3(1.0), mix(vec3(luminance(pale)), pale, 0.45), 0.6) * 0.80, 0.50), 0.92 * dim); }

  // Air in it: a dark ring, light on the other side, and a glint.
  if (points > 34.0 && deep > 0.12 && vHeart.w >= 0.0) {
    vec2 grid = vRest.xy * 5.5 + 9.0 * vHeart.w, cell = floor(grid);
    float a = hash12(cell + 0.5), b = hash12(cell + 13.7), r = 0.07 + 0.15 * a * a;
    vec2 o = (grid - cell - 0.5 - (0.96 - 2.0 * r) * vec2(b - 0.5, fract(41.0 * a) - 0.5)) / r;
    float far = length(o), blur = clamp(5.5 / (points * r), 0.05, 0.7);
    if (b < 0.42 && face > 0.35 && far < 1.0 + blur) {
      o = vec2(vWay.x * o.x - vWay.y * o.y, vWay.y * o.x + vWay.x * o.y) * vec2(1.0, sign(vWay.x + 1e-3));
      float ring = smoothstep(0.45, 0.95, far);
      light = mix(light, light * (1.12 - 0.40 * ring) + sun * pale * (0.50 * ring * smoothstep(0.1, 0.9, dot(o, vec2(0.5, -0.86))) + 1.2 * smoothstep(0.42, 0.18, length(o - vec2(-0.34, 0.42)))), 1.0 - smoothstep(1.0 - blur, 1.0 + blur, far));
    }
  }
  if (vFinish.w > 0.0) {
    vec2 grid = vRest.xy * vec2(34.0, 34.0), cell = floor(grid);
    float a = hash12(cell), grain = smoothstep(0.36, 0.08, length(grid - cell - 0.5 - 0.4 * vec2(fract(37.0 * a) - 0.5, fract(91.0 * a) - 0.5)));
    light += vFinish.w * sun * grain * (0.10 * a + 1.1 * step(0.90, a)) * (0.3 + max(dot(n, LIGHT), 0.0)) * smoothstep(20.0, 60.0, points);
  }

  light *= 1.0 - 0.30 * cold;

  // At its edge light goes astray: a fine line, darker in its own colour, and within it a bright one.
  float edge = smoothstep(0.50, 1.0, turn), inner = smoothstep(0.42, 0.62, turn) * smoothstep(0.90, 0.66, turn);
  light *= exp(-(0.40 * takes + 0.45 * (1.0 - cold)) * edge * (1.0 - 0.75 * gold));
  light += inner * sun * pale * (0.10 + 0.26 * smoothstep(-0.2, 0.9, n.y) + 0.20 * smoothstep(0.2, -0.9, n.y)) * (1.0 - 0.7 * dim) * (1.0 - 0.6 * cold);
  // Wet: the surface above lies on its back as a long line that swells and breaks, and below it a faint one of the ground.
  vec4 uneven = texture(uNoise, vec3(0.55 * vRest.x, 0.25 * vRest.y, 0.3 + vHeart.w));
  vec3 m = normalize(n + vec3(0.30, 0.34, 0.20) * (uneven.rgb - 0.5));
  float shines = (1.0 - 0.93 * dim) * (1.0 + 0.4 * uStill), line = smoothstep(0.60, 0.70, m.y) * smoothstep(0.90, 0.80, m.y) * smoothstep(0.10, 0.40, m.z), broken = 0.45 + 0.75 * smoothstep(0.40, 0.62, uneven.a);
  light += uLight * shines * mix(vec3(1.0), COLD * 0.55, cold) * (0.78 * line * broken + 0.14 * smoothstep(0.30, 0.56, m.y) * smoothstep(0.64, 0.56, m.y) * m.z);
  light += uGround * 0.13 * shines * smoothstep(-0.55, -0.72, m.y) * smoothstep(-0.94, -0.80, m.y) * smoothstep(0.1, 0.4, m.z);
  light += uLight * shines * 2.2 * smoothstep(0.9935, 0.998, dot(n, normalize(vec3(-0.36, 0.62, 0.70))));
  // The glittering surface of the sea lies in it, small and bent: whatever moves the skin moves that much more.
  vec3 r = vec3(2.0 * m.z * m.xy, 2.0 * m.z * m.z - 1.0);
  if (points > 24.0 && r.y > 0.05) light += uLight * shines * (1.0 - 0.5 * cold) * 0.50 * netAt(0.24 * r.xz / (r.y + 0.22) + 0.02 * at) * smoothstep(0.05, 0.55, r.y) * (0.35 + 0.65 * turn);
  float mirror = 0.03 + 0.65 * pow(turn, 5.0);
  light = mix(light, mix(uGround * 0.55, uHigh * 1.35, smoothstep(-0.5, 0.5, n.y)), mirror * (1.0 - 0.6 * dim) * (1.0 - 0.7 * cold) * (1.0 - 0.6 * gold));
  // And at the very edge the rim of the sign, at least two points wide.
  float inside = deep * size * (1.0 - sqrt(max(1.0 - face * face, 0.0))), rim = max(smoothstep(2.6 * uPixel, 0.6 * uPixel, inside), 0.85 * pow(turn, 3.2));
  light += rim * (COLD * 0.72 * larger + GOLD * 0.45 * gold + (sun * 0.55 + vHeart.rgb * 0.5) * step(1e-3, luminance(vHeart.rgb)) * (1.0 - cold));
#ifdef MINE
  if (vYou > 0.5) light = mix(light, vec3(0.055, 0.035, 0.16), 0.80 * uMyRim * smoothstep(0.62, 0.90, turn));
#endif
#ifdef SOLVED
  // The lips of an open mouth are the same clear skin, only thicker: light gathers along the inner side of the ring, and its edges are wet.
  float lip = vMouth.x * smoothstep(0.03, 0.25, vMouth.z) * smoothstep(-0.10, 0.16, vNear), wet = smoothstep(0.50, 0.80, turn) * smoothstep(1.0, 0.90, turn), glint = smoothstep(0.90, 0.97, dot(n, normalize(vec3(-0.30, 0.60, 0.74))));
  light += lip * (1.0 - 0.7 * cold) * (sun * pale * (0.10 + 0.30 * gathers + 0.42 * wet) + uLight * 0.60 * glint);
  alpha *= 1.0 - 0.45 * clamp(vMouth.z, 0.0, 1.0) * smoothstep(0.50, 0.15, uKind.x - vRest.x) * (1.0 - edge) * (1.0 - 0.5 * lip);
  // The end of the skin that has rolled in is nothing one sees, or it would stand there as a thin point.
  alpha *= mix(1.0, smoothstep(0.22, 0.60, vEnd), smoothstep(0.03, 0.15, vMouth.z));
  // Before what goes in only that is drawn of them which is not simply clear.
  if (uPart == 1) alpha *= (isLips ? smoothstep(-0.05, 0.35, vNear) * smoothstep(0.10, 0.40, vLips.x) : lip) * clamp((isLips ? 0.55 : 0.13) + 0.62 * wet + 0.75 * glint, 0.0, 1.0);
  // Under your skin its trunk keeps a breath of a contour.
  light = mix(light, vDye * vDye, 0.4 * underSkin() * edge);
  // Over somebody it is only a veil: its skin, its rim and what is wet on it.
  light += (1.0 - vYou) * vGlow * (0.45 * pale + 0.12);
  alpha *= 1.0 - 0.80 * vMouth.y * (1.0 - max(edge, 0.5 * line));
  light += clamp(torn.x, 0.0, 1.0) * vec3(1.9, 1.5, 0.85);
#endif
  // A mouth that opens is no line any more.
#ifdef SOLVED
  if (what > 0.2 && vCalm < 0.25) alpha *= 1.0 - smoothstep(0.05, 0.30, vMouth.z);
#endif
  if (isLips) {
#ifdef SOLVED
    // Shut it is no more than a shade of rose in the jelly, soft at its edges, and gone where the skin turns away. Open, what glows in there shines on its inner side.
    float opens = smoothstep(0.05, 0.40, vLips.x), shade = smoothstep(0.05, 0.95, vShade.a) * smoothstep(0.10, 0.42, face);
    vec3 rose = mix(mix(light, vShade.rgb * vShade.rgb * 0.98, 0.80), mix(vShade.rgb, 0.25 + 0.75 * own, 0.5) * 0.55, cold);
    light = mix(rose, light + vMouth.x * mix(vec3(0.34, 0.12, 0.08), 0.75 * own + 0.05, cold), opens), alpha *= mix(shade, vLips.y, opens);
#else
    light = mix(light, vDye * vDye, 0.8);
#endif
  }
  if (vHeart.w > 1.5) alpha *= 0.86 - 0.75 * vLook.w * vLook.w;
  show(light, alpha);
#endif
}
