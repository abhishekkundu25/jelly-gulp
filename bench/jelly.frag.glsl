in vec3 vWorld; in vec3 vNormal; in vec3 vRest; in vec3 vDye; in float vThick; in float vWide; in float vBag;
out vec4 outColor;
uniform sampler2D uBehind;
uniform vec2 uPixels;
uniform bool isSock;
const vec3 LAMP = normalize(vec3(-0.45, 0.80, 0.55));
vec3 absorbOf(vec3 dye) { return -3.6 * log(max(dye, 0.02)); }
void main() {
  vec3 n = normalize(vNormal);
  if (n.z < 0.0) n.z = -n.z;
  float front = n.z, thick = vThick / vWide, turn = 1.0 - front;
  vec3 takes = absorbOf(vDye);
  vec2 uv = gl_FragCoord.xy / uPixels;
#ifdef EYES
  vec3 c = vec3(0.035, 0.02, 0.05) + 0.25 * pow(max(-n.y, 0.0), 2.0) * vDye;
  c += vec3(1) * smoothstep(0.955, 0.975, dot(n, normalize(vec3(-0.35, 0.5, 0.8)))) + 0.35 * smoothstep(0.97, 0.985, dot(n, normalize(vec3(0.35, -0.35, 0.85))));
  outColor = vec4(c, 1);
#else
  vec3 beyond = texture(uBehind, uv - n.xy * 0.045 * min(thick, 1.2) * vec2(uPixels.y / uPixels.x, 1)).rgb;
  // In water all light is blue: a jelly keeps its own colour, or gold would be green.
  beyond = mix(beyond, vec3(dot(beyond, vec3(0.3, 0.5, 0.2)) * 1.35 + 0.10), 0.72 * smoothstep(0.0, 0.5, thick));
  vec3 left = exp(-takes * 0.34 * thick);
  // Light gathers on the side away from the lamp, in its own colour.
  float away = max(-dot(vec3(n.xy, n.z * 0.35), LAMP), 0.0), gathers = 0.75 * pow(away, 1.6) * smoothstep(0.0, 0.35, thick);
  vec3 c = beyond * left + exp(-takes * 0.16) * (gathers + 0.26 * (1.0 - exp(-1.6 * thick)) + 0.12 * turn);
  c *= exp(-takes * 0.10 * smoothstep(0.5, 1.0, turn));
  // Wet.
  vec3 off = reflect(vec3(0, 0, -1), n);
  float high = off.y * 0.5 + 0.5;
  c += (0.02 + 0.55 * pow(turn, 3.5)) * mix(vec3(0.10, 0.38, 0.50), vec3(0.85, 1.0, 1.0), smoothstep(0.35, 0.95, high));
  c += vec3(1.0, 1.0, 0.95) * (0.50 * smoothstep(0.90, 0.965, dot(off, LAMP)) + 0.6 * smoothstep(0.988, 0.996, dot(off, LAMP)));
  // Into the open mouth one sees deep jelly, and its rim is lit.
  if (vBag > 0.02 && isSock) discard;
  if (vBag > 0.0) c = mix(c, exp(-takes * 0.30) * (0.34 + 0.40 * smoothstep(0.1, -0.9, n.y)), 0.92 * smoothstep(0.0, 0.10, vBag)) + exp(-takes * 0.08) * 0.35 * smoothstep(0.0, 0.03, vBag) * smoothstep(0.10, 0.03, vBag);
  outColor = vec4(c, 1);
#endif
}
