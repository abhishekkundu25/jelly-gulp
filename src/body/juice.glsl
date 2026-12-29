// The liquid in your clear belly (src/body/juice.ts), for whoever draws it. All places are on your straight body: how far behind the nose, and how high.
uniform vec3 uKind; // of its kind: where its nose is
uniform sampler2D uBelly; // its dye as light, times how much of it is there
uniform vec2 uUp; // where up is there
uniform vec2 uFront; // where its front is behind the nose, and whether it has drawn back there
uniform float uFresh; // whether something fresh has just come in, 0 to 1
uniform vec4 uBubbles[16]; // air in it: where, and how large
vec2 bellyAt(vec2 rest) { return vec2(uKind.x - rest.x, rest.y); }
vec4 lies(vec2 p) { return textureLod(uBelly, (p - vec2(-0.06, -0.65)) / vec2(1.5, 1.3), 0.0); }
// How far a place lies above its surface, in widths. Only near it that is right.
float aboveJuice(vec2 p) { return (0.40 - lies(p).a) * 0.17; }
// Whether the surface there is open, and not a wall of the belly: it looks up, or to an open mouth.
float looksUp(vec2 p) {
  float front = uFront.x + 2.4 * uFront.y * min((p.y + 0.10) * (p.y + 0.10), 0.20);
  return max(smoothstep(0.10, 0.34, lies(p - 0.05 * uUp).a - lies(p + 0.05 * uUp).a), uFront.y * smoothstep(0.07, 0.03, abs(p.x - front)));
}
// The dye there, and how fresh it is.
vec4 juiceDye(vec2 p) { vec4 a = lies(p); return vec4(a.rgb / max(a.a, 0.02), uFresh); }
vec3 airIn(vec3 light, vec2 p, vec3 sun, float room) {
  for (int i = 0; i < 16; i++) {
    vec4 b = uBubbles[i];
    if (b.z < 0.004) continue;
    vec2 o = (p - b.xy) / b.z;
    float far = dot(o, o);
    if (far < 1.0) light = mix(light, light * (1.12 - 0.40 * far) + sun * (0.50 * smoothstep(0.55, 0.95, far) * smoothstep(0.1, -0.9, o.y) + 1.1 * smoothstep(0.16, 0.05, length(o - vec2(0.34, 0.38)))), room * smoothstep(1.0, 0.85, far));
  }
  return light;
}
