// A mouth. At rest it is a line that smiles and goes with the skin. Open it is a round rim of its own jelly at the front of the head, which stands
// in the world by itself, so that it stays round. It looks where the head looks, and a little to whoever sees it. What it is made of comes from Form.mouth: `place.x` is how far
// round, `finish.x` how far round the lip itself or, inside, how far out.
uniform vec4 uLips; // where its middle is on the body at rest, how thick its lips are when it is open, and whether there is one
struct Mouth { vec3 at; vec3 to; vec3 up; vec3 side; float open; float gape; float beam; float wide; float much; }; // `much`: how far around it the head goes with it, 1 yours

Mouth mouthOf(int body) {
  vec4 a = station(3, 6, body), b = station(3, 9, body);
  vec2 ahead = normalize(station(0, 0, body).xy - station(0, 3, body).xy + 1e-5);
  Mouth m;
  m.wide = b.w, m.open = a.x * uLips.w;
  // It looks a little down, as the head does there, and comes forward as it opens.
  vec3 back = normalize(station(1, 1, body).xyz);
  m.to = normalize(vec3(0.90 * ahead, 0.44) - 0.16 * back), m.much = station(3, 11, body).y, m.at = b.xyz + (0.045 + 0.05 * station(3, 8, body).z) * m.much * m.wide * m.open * m.to, m.gape = a.y, m.beam = a.z * uLips.w;
  // Up is where its back is, so that the smile becomes the ring and not one turned over.
  m.up = normalize(back - m.to * dot(back, m.to)), m.side = cross(m.to, m.up);
  return m;
}
// What is swallowed makes a round bulge that runs down inside, and before that the cheeks are full: something round grows out of the skin.
void bulges(inout vec3 p, inout vec3 normal, int body) {
  float much = station(3, 6, body).w * uLips.w;
  vec4 two = station(3, 10, body) * uLips.w;
  for (int i = 0; i < 2; i++) {
    vec2 one = i == 0 ? two.xy : two.zw;
    if (one.y < 0.002) continue;
    float d = (uKind.x - p.x - one.x) / 0.25, high = one.y * exp(-d * d);
    p += normal * high, normal = normalize(normal - 2.0 * d * high / 0.25 * (vec3(1.0, 0.0, 0.0) - normal * normal.x));
  }
  if (much < 0.01) return;
  for (float s = -1.0; s < 2.0; s += 2.0) {
    vec3 d = (p - vec3(uLips.x - 0.17, uLips.y - 0.03, 0.34 * s)) / 0.17;
    float high = 0.055 * much * exp(-dot(d, d));
    p += normal * high, normal = normalize(normal + 11.8 * high * (d - normal * dot(d, normal)));
  }
}
// How far before the plane of the opening its rim stands at `r` from the middle, and how that goes on: round at the lip, and from there in one curve
// back into the head. The skin of the head and the lip that lies on it both ask here, so that there is no seam.
vec2 rimAt(float r, Mouth m) {
  float t = uLips.z, on = r - m.gape - t, past = on - 0.447 * t;
  return past < 0.0 ? vec2(sqrt(max(t * t - on * on, 0.0)), -on / sqrt(max(t * t - on * on, 1e-6))) : vec2(0.894 * t - (0.5 + 2.2 * past) * past, -0.5 - 4.4 * past);
}
// The head runs out into its lips.
void faces(inout vec3 at, inout vec3 up, Mouth m) {
  if (m.open < 0.01) return;
  vec3 off = (at - m.at) / m.wide;
  float high = dot(off, m.to), wide = min(0.34, 0.12 + 1.2 * m.gape) * m.much, from = m.gape + uLips.z + 0.05 * m.much, r = length(off - m.to * high), x = clamp((r - from) / wide, 0.0, 1.0), front = smoothstep(-0.95, -0.45, high / m.much) * m.open;
  if (x >= 1.0 || front <= 0.0) return;
  vec3 out_ = (off - m.to * high) / max(r, 1e-3);
  vec2 rim = r < m.gape + uLips.z ? vec2(-0.05, 0.0) : rimAt(r, m);
  // Where the head already stands before that it stays as it is, or there would be a dent above the lips.
  // With hunters, whose mouth sits low, that is most of the forehead, and it goes over softly.
  float soft = m.much < 0.995 ? 2.4 : 1.0;
  front *= 1.0 - smoothstep(-0.02 * soft, 0.05 * soft, high - rim.x) * smoothstep(-0.02 * soft, 0.05 * soft, r - m.gape - uLips.z);
  float k = (1.0 - x * x * (3.0 - 2.0 * x)) * front, less = -6.0 * x * (1.0 - x) / wide * front, faces_ = dot(up, m.to);
  vec3 was = -(up - m.to * faces_) / max(faces_, 0.22);
  at += m.wide * m.to * (rim.x - high) * k;
  up = normalize(mix(up, normalize(m.to - out_ * (k * rim.y + less * (rim.x - high)) - (1.0 - k) * was), smoothstep(0.2, 0.95, k)));
}
// Glad, the lower lip goes down and one sees in, and the corners go up.
// Shut it is turned a little round the head to whoever looks, or one would see no more than its end. `finish.z` is where the middle of that round front is.
void smiles(inout vec3 p, inout vec3 normal, vec4 finish, float round_, float beam, float turned) {
  float a = 6.2831853 * round_, k = finish.y > 5.5 ? finish.x : 1.0, c = cos(a) * k, to = 0.50 * turned;
  p.y += beam * (0.035 * c * c - 0.070 * (1.0 - c * c) * max(-sin(a), 0.0) * k), p.x += 0.02 * beam - finish.z;
  // Round a head that is longer than broad it goes on an ellipse: `finish.w` is below 0 then and tells that.
  float flat_ = finish.w < 0.0 ? -finish.w : 1.0;
  mat2 aside = mat2(cos(to), sin(to), -sin(to), cos(to));
  p.z /= flat_, p.xz = aside * p.xz, p.z *= flat_, normal.xz = aside * normal.xz, p.x += finish.z;
}
// `near` is how far that place of the lips is before whatever goes in, -1 to 1, and `fades` how much of it there is: at its outer edge it goes over into the head.
void opens(inout vec3 at, inout vec3 up, vec4 finish, float round_, Mouth m, out float near, out float fades) {
  float a = 6.2831853 * round_, t = uLips.z;
  vec3 out_ = m.up * sin(a) - m.side * cos(a), to, normal = m.to;
  near = clamp(1.5 * out_.z, -1.0, 1.0), fades = 1.0;
  if (finish.y > 5.5) to = out_ * (m.gape + 0.25 * t) * finish.x - m.to * 0.35 * t;
  else if (finish.x < 0.6) { float f = mix(-1.0, 2.0346, finish.x / 0.6); normal = m.to * sin(f) - out_ * cos(f), to = out_ * (m.gape + t - t * cos(f)) + m.to * t * sin(f); }
  else { float r = m.gape + 1.447 * t + (m.much < 0.995 ? 0.030 : 0.07) * m.much * (finish.x - 0.6) / 0.4; vec2 rim = rimAt(r, m); normal = normalize(m.to - rim.y * out_), to = out_ * r + m.to * rim.x, fades = smoothstep(1.0, 0.66, finish.x); }
  at = mix(at, m.at + m.wide * to, m.open), up = normalize(mix(up, normal, m.open));
}
