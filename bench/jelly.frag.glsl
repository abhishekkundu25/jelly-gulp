in vec3 vNormal; in vec3 vDye; in float vThick; in float vBag; in float vEye; in float vGlow; in vec3 vRest; in float vOpen; flat in float vSock; flat in float vStrain; flat in float vBursts;
out vec4 outColor;
uniform sampler2D uBehind;
uniform vec2 uPixels;
const vec3 LAMP = normalize(vec3(-0.45, 0.80, 0.55));
vec3 absorbOf(vec3 dye) { return -3.6 * log(max(dye, 0.02)); }
void main() {
  vec2 cracks = cracksAt(vRest, vStrain, vBursts);
  if (cracks.y < 0.0) discard;
  vec3 n = normalize(vNormal);
  if (n.z < 0.0) n.z = -n.z;
  float front = n.z, thick = vThick, turn = 1.0 - front;
  vec3 takes = absorbOf(vDye);
  vec2 uv = gl_FragCoord.xy / uPixels;
if (vEye > 0.5) {
  vec3 c = vec3(0.035, 0.02, 0.05) + 0.25 * pow(max(-n.y, 0.0), 2.0) * vDye;
  c += vec3(1) * smoothstep(0.955, 0.975, dot(n, normalize(vec3(-0.35, 0.5, 0.8)))) + 0.35 * smoothstep(0.97, 0.985, dot(n, normalize(vec3(0.35, -0.35, 0.85))));
  outColor = vec4(c, 1);
return; }
  vec3 beyond = texture(uBehind, uv - n.xy * 0.045 * min(thick, 1.2) * vec2(uPixels.y / uPixels.x, 1)).rgb;
  // In water all light is blue: a jelly keeps its own colour, or gold would be green.
  beyond = mix(beyond, vec3(dot(beyond, vec3(0.3, 0.5, 0.2)) * 1.35 + 0.10), 0.72 * smoothstep(0.0, 0.5, thick));
  vec3 left = exp(-takes * 0.34 * thick);
  // Light gathers on the side away from the lamp, in its own colour.
  float away = max(-dot(vec3(n.xy, n.z * 0.35), LAMP), 0.0), gathers = 0.75 * pow(away, 1.6) * smoothstep(0.0, 0.35, thick);
  vec3 c = beyond * left + exp(-takes * 0.16) * (gathers + 0.26 * (1.0 - exp(-1.6 * thick)) + 0.12 * turn);
  c *= exp(-takes * 0.10 * smoothstep(0.5, 1.0, turn));
  c *= 1.0 - 0.62 * smileAt(vRest, 0.72, vOpen);
  // Wet.
  vec3 off = reflect(vec3(0, 0, -1), n);
  float high = off.y * 0.5 + 0.5;
  c += (0.02 + 0.55 * pow(turn, 3.5)) * mix(vec3(0.10, 0.38, 0.50), vec3(0.85, 1.0, 1.0), smoothstep(0.35, 0.95, high));
  c += vec3(1.0, 1.0, 0.95) * (0.50 * smoothstep(0.90, 0.965, dot(off, LAMP)) + 0.6 * smoothstep(0.988, 0.996, dot(off, LAMP)));
  // The open mouth is the thin clear wall of a bag: what is in it and behind it is seen through that. Only its lip is lit.
  if (vSock > 0.5 && vBag > 0.03) discard;
  if (vBag > 0.0) {
    float in_ = smoothstep(0.0, 0.10, vBag);
    vec3 clear = texture(uBehind, uv - n.xy * 0.020).rgb;
    clear = mix(clear, vec3(dot(clear, vec3(0.3, 0.5, 0.2)) * 1.3 + 0.12), 0.35) * exp(-takes * 0.10) + exp(-takes * 0.10) * (0.10 + 0.22 * pow(max(n.y, 0.0), 1.5));
    c = mix(c, clear + 0.25 * smoothstep(0.93, 0.985, dot(off, LAMP)), in_);
    c += exp(-takes * 0.05) * 0.45 * smoothstep(0.0, 0.035, vBag) * smoothstep(0.13, 0.035, vBag);
  }
  c += vGlow * exp(-takes * 0.10) * (0.20 + 0.35 * front);
  // Light breaks out of the cracks, and a skin that is about to burst is thin and bright.
  c = mix(c, vec3(1.0, 0.94, 0.68) * 1.15, clamp(cracks.x, 0.0, 1.0)) + exp(-takes * 0.05) * 0.16 * vStrain * vStrain;
  outColor = vec4(c, 1);
}
