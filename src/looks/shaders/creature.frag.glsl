// Clear jelly in water: light goes through it, takes its colour, and gathers on the side away from the sun; what is behind it is seen
// bent. And the one sign of the game: what fits has a warm lamp in it, what does not is quiet, what is larger is deep with a cold rim.
in vec3 vNormal, vDye;
in vec4 vFinish, vLook;
in vec2 vAt, vRest;
in float vSize;
out vec4 outColor;
#ifndef FAR
uniform sampler2D uBehind;
#endif
const vec3 GOLD = vec3(1.55, 1.02, 0.34), COLD = vec3(0.62, 1.02, 1.30);

vec3 behindAt(vec2 at) {
#ifdef FAR
  return waterAt(uView.y + at.y);
#else
  return textureLod(uBehind, clamp(at / uView.zw + 0.5, 0.002, 0.998), 0.0).rgb;
#endif
}
void show(vec3 light, float alpha) {
  // What is far away goes into the water.
  light = mix(light, waterAt(uView.y + vAt.y), vLook.w);
#ifdef FAR
  // It stands in the sugar of the ground.
  float high = uView.y + vAt.y;
  if (high < 2.0) alpha *= smoothstep(-0.55, 0.0, high - duneAt(uView.x + vAt.x));
  outColor = vec4(light * alpha, alpha);
#else
  outColor = vec4(developed(light) * alpha, alpha);
#endif
}

void main() {
  float what = vFinish.y, tail = vLook.z * smoothstep(0.52, 0.74, vRest.x), gold = max(max(vLook.x, 0.0), tail), cold = vLook.y * (1.0 - tail), dim = max(-vLook.x, 0.0);
  vec3 n = normalize(vNormal), takes = absorbOf(vDye), sun = uLight * (0.35 + 0.65 * clamp((uView.y + vAt.y) / uTall + 0.35, 0.0, 1.0));

  if (what > 3.5) {
    // A facet of rock candy: clear, with light along its edges.
    float edge = smoothstep(0.30, 0.0, vFinish.x), lit = 0.5 + 0.5 * dot(n, LIGHT);
    vec3 light = behindAt(vAt - 0.35 * vSize * n.xy) * exp(-takes * 0.30) * (0.30 + 0.45 * lit) + sun * exp(-takes * 0.25) * (0.24 + 0.34 * lit + 0.30 * edge * lit + 0.35 * pow(max(dot(n, LIGHT), 0.0), 6.0));
    show(light, 1.0);
    return;
  }
  if (what > 0.75 && what < 2.5) {
    // A fin: thin, with rays, and brighter at its rim. Light comes through it from behind.
    float rim = what - 1.0, ray = pow(0.5 + 0.5 * cos(6.2832 * vFinish.x), 5.0), smooth_ = clamp(rim / max(fwidth(rim), 1e-4), 0.0, 1.0), edge = smoothstep(0.42, 0.0, rim), lit = 0.6 + 0.4 * abs(dot(n, LIGHT));
    vec3 own = exp(-takes * 0.30), light = sun * own * (0.78 + 0.46 * ray + 0.40 * edge) * lit + 0.30 * behindAt(vAt - 0.10 * vSize * n.xy) * own;
    light = mix(light, sun * mix(exp(-takes * 0.55), vec3(0.20, 0.34, 0.80), 0.50) * (0.08 + 0.10 * ray) + COLD * 0.55 * edge * edge, cold);
    light = mix(light, GOLD * exp(-takes * 0.10) * (0.75 + 0.45 * ray + 0.6 * edge), 0.9 * gold);
    light = mix(light, waterAt(uView.y + vAt.y) * exp(-takes * 0.10), 0.85 * dim);
    light = mix(light, waterAt(uView.y + vAt.y) * 0.18, cold * vLook.w);
    float alpha = clamp(0.36 + 0.26 * ray + 0.38 * edge + 0.6 * vLook.w + 0.28 * gold + 0.34 * cold, 0.0, 0.97);
    show(mix(light, exp(-takes * 0.3) * waterAt(uView.y + vAt.y + 4.0), 0.6 * vFinish.z), smooth_ * mix(alpha, 0.95, vFinish.z));
    return;
  }
  // What is far away has a soft edge.
  float face = n.z, alpha = clamp(face / max(fwidth(face), 0.45 * vLook.w * vLook.w + 1e-4), 0.0, 1.0);
  if (face <= 0.0) discard;
  vec3 r = vec3(2.0 * face * n.xy, 2.0 * face * face - 1.0);
  if (what > 2.5) {
    // An eye is a small dark bead, wet, with a warm light in its depth and the sky in it.
    float low = max(dot(n, normalize(vec3(0.5, -0.6, 0.55))), 0.0);
    vec3 light = vec3(0.010, 0.006, 0.010) + vec3(0.16, 0.07, 0.05) * pow(low, 3.0) + uHigh * 0.30 * pow(1.0 - face, 3.0);
    light += (1.0 - vLook.w) * vec3(1.9) * smoothstep(0.875, 0.925, dot(n, normalize(vec3(-0.40, 0.52, 0.76)))) + vec3(0.55) * smoothstep(0.965, 0.985, dot(n, normalize(vec3(0.38, -0.30, 0.87))));
    show(light, alpha);
    return;
  }
  float deep = vFinish.x, thick = 2.0 * deep * face, own_ = min(thick, 1.2);
  // What is behind is seen through a lens.
  vec3 behind = behindAt(vAt - vSize * (0.22 * thick - 0.45 * pow(1.0 - face, 3.0)) * n.xy), left = exp(-takes * own_), pale = exp(-takes * 0.32);
  float lit = max(dot(n, LIGHT), 0.0), gathers = pow(max(dot(n, normalize(vec3(-LIGHT.xy, 0.42))), 0.0), 4.0), net = netAt(uView.xy + vAt + 0.8 * vSize * n.xy) * smoothstep(0.1, 0.8, n.y);
  vec3 light = behind * left + sun * pale * ((0.10 + 0.24 * lit) * (1.0 - exp(-2.4 * thick)) + 0.55 * gathers * exp(-takes * 0.25 * thick) + 0.22 * net);
  if (vFinish.z > 0.0) light = mix(light, exp(-takes * 0.40) * (sun * (0.16 + 0.62 * lit + 0.35 * net) + 0.42 * waterAt(uView.y + vAt.y + 3.0 * n.y)), vFinish.z);
  // Light along its edge: at least so wide that small ones have it too.
  float inside = deep * vSize * (1.0 - sqrt(max(1.0 - face * face, 0.0))), rim = max(smoothstep(2.6 * uPixel, 0.6 * uPixel, inside), 0.9 * pow(1.0 - face, 2.6)) * (1.0 - vLook.w);
  // Quiet: just as light as the water is there, and a breath of its colour.
  vec3 open_ = waterAt(uView.y + vAt.y);
  float around = luminance(open_);
  vec3 breath = mix(open_, open_ * pale / max(luminance(open_ * pale), 1e-3) * around, 0.55);
  light = mix(light, mix(light, breath * (0.64 + 0.22 * lit + 0.20 * gathers), 0.86), dim);
  // Deep: hardly any light gets through, only a glow where it gathers, and its edge is lit by the cold of the open water.
  vec3 wine = mix(exp(-takes * 0.42), vec3(0.20, 0.34, 0.80), 0.50), night = behind * left * 0.12 + sun * wine * (0.035 + 0.05 * lit + 0.42 * gathers * gathers + 0.06 * net);
  light = mix(light, mix(night + COLD * 0.80 * rim, waterAt(uView.y + vAt.y) * 0.18, vLook.w), cold);
  // You are nothing but clear: deeper where one looks along the skin, then light all along the edge, and a pool of it below.
  float you = (1.0 - cold) * (1.0 - max(gold, dim));
  light = mix(light, light * (1.0 - 0.34 * smoothstep(0.75, 0.25, face)) + sun * (0.85 * rim + 0.34 * gathers), you);
  // It fits: a lamp shines in it, in its own colour, brightest where light gathers, and gold along its edge.
  vec3 own = exp(-takes * (0.30 + 0.22 * thick));
  vec3 lamp = 0.34 * behind * left + sun * own * (0.54 + 0.26 * lit + 1.10 * gathers) + own * 0.35 * face * face * GOLD;
  lamp += max(1.42 * around - luminance(lamp), 0.0) * mix(own / max(luminance(own), 0.05), vec3(1.15, 0.98, 0.62), 0.46) * (0.35 + 0.65 * face * face);
  light = mix(light, lamp + GOLD * 0.62 * rim, 0.96 * gold);
  if (vFinish.w > 0.0) {
    // Sugar: a pale breath, and grains that catch the light one by one.
    vec2 grid = vRest * vec2(62.0, 34.0), cell = floor(grid);
    float a = hash12(cell), grain = smoothstep(0.34, 0.08, length(grid - cell - 0.5 - 0.4 * vec2(fract(37.0 * a) - 0.5, fract(91.0 * a) - 0.5)));
    light = mix(light, light + 0.16 * sun, vFinish.w * (0.4 + 0.6 * lit)) + vFinish.w * uLight * grain * (0.10 * a + 0.9 * step(0.93, a)) * (0.3 + lit) * smoothstep(1.5 * uPixel, 5.0 * uPixel, vSize * 0.05);
  }
  // Wet: the bright water above lies in it as one soft window, and the open water along its edge.
  float share = 0.04 + 0.80 * pow(1.0 - face, 4.0), high = smoothstep(-0.35, 0.90, r.y), window = smoothstep(0.80, 0.93, dot(r, normalize(vec3(-0.44, 0.80, 0.30)))) * (0.70 + 0.30 * smoothstep(0.2, 0.9, r.y));
  light = mix(light, mix(uLow, uHigh * 1.5, high), share * (1.0 - 0.75 * cold) * (1.0 - 0.7 * gold) * (1.0 - 0.6 * dim));
  light += smoothstep(0.5, 0.0, vLook.w) * uLight * (0.62 * window * (1.0 - 0.55 * dim) * (1.0 - 0.92 * cold) + 1.1 * smoothstep(0.988, 0.997, dot(r, normalize(vec3(-0.30, 0.86, 0.40)))) * (1.0 - 0.8 * dim));
  show(light, alpha);
}
