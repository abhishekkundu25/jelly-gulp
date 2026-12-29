// A mouth. At rest it is a line that smiles and goes with the skin. Open it is a round, thick ring of lips at the front of the head, which stands
// in the world by itself, so that it stays round and one always sees a little into it. What it is made of comes from Form.mouth: `place.x` is how far
// round, `finish.x` how far round the lip itself or, inside, how far out.
uniform vec4 uLips; // where its middle is on the body at rest, how thick its lips are when it is open, and whether there is one
struct Mouth { vec3 at; vec3 to; vec3 up; vec3 side; float open; float gape; float beam; float cheeks; float wide; };
Mouth mouthOf(int body) {
  vec4 a = station(3, 6, body), b = station(3, 9, body);
  vec2 ahead = normalize(station(0, 0, body).xy - station(0, 3, body).xy + 1e-5);
  Mouth m;
  m.at = b.xyz, m.wide = b.w, m.to = normalize(vec3(0.74 * ahead, 0.67)), m.open = a.x * uLips.w, m.gape = a.y, m.beam = a.z * uLips.w, m.cheeks = a.w * uLips.w;
  // Up is where its back is, so that the smile becomes the ring and not one turned over.
  vec3 back = station(1, 1, body).xyz;
  m.up = normalize(back - m.to * dot(back, m.to)), m.side = cross(m.to, m.up);
  return m;
}
// The cheeks are full for a moment: something round grows out of the skin.
void cheeks(inout vec3 p, inout vec3 normal, float much) {
  if (much < 0.01) return;
  for (float s = -1.0; s < 2.0; s += 2.0) {
    vec3 d = (p - vec3(uLips.x - 0.17, uLips.y - 0.03, 0.34 * s)) / 0.17;
    float high = 0.085 * much * exp(-dot(d, d));
    p += normal * high, normal = normalize(normal + 11.8 * high * (d - normal * dot(d, normal)));
  }
}
// The skin comes forward to its lips.
void faces(inout vec3 at, inout vec3 up, Mouth m) {
  if (m.open < 0.01) return;
  vec3 off = (at - m.at) / m.wide;
  float high = dot(off, m.to), far = length(off - m.to * high), rim = m.gape + uLips.z, near = smoothstep(rim + 0.20, rim - 0.02, far) * smoothstep(-0.42, -0.20, high) * m.open;
  at += m.wide * m.to * (-0.02 - high) * near;
  up = normalize(up + 0.8 * near * (off - m.to * high) / max(far, 0.05));
}
// Glad, the lower lip goes down and one sees in, and the corners go up.
void smiles(inout vec3 p, vec4 finish, float round_, float beam) {
  float a = 6.2831853 * round_, k = finish.y > 5.5 ? finish.x : 1.0, c = cos(a) * k;
  p.y += beam * (0.035 * c * c - 0.070 * (1.0 - c * c) * max(-sin(a), 0.0) * k), p.x += 0.02 * beam;
}
// `near` is how far that place of the lips is before whatever goes in, -1 to 1.
void opens(inout vec3 at, inout vec3 up, vec4 finish, float round_, Mouth m, out float near) {
  float a = 6.2831853 * round_;
  vec3 out_ = m.up * sin(a) - m.side * cos(a), to, normal;
  near = clamp(1.5 * out_.z, -1.0, 1.0);
  if (finish.y > 5.5) to = out_ * m.gape * finish.x + m.to * 0.02, normal = normalize(m.to - 0.8 * finish.x * out_);
  else { float f = 6.2831853 * finish.x; normal = out_ * cos(f) + m.to * sin(f), to = out_ * m.gape + m.to * 0.035 + uLips.z * normal; }
  at = mix(at, m.at + m.wide * to, m.open), up = normalize(mix(up, normal, m.open));
}
