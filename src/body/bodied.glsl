// Bends any `Shape` along with the body that it belongs to (src/body). Needs the texture that `Bodies.rows` fills, and which `row`.
// `fin` is `loose` of the shape. All comes back beside the middle of the view, in units of the sea.
#define ALONG 32
#define AROUND 12
#define ROWS 16
uniform highp sampler2D uBodies;
// `inside`: how far a place is behind the nose and how high, on the straight body, but with its mouth as it is.
// `covers`: how far it lies over somebody, below 0 how far somebody lies over it. `ring`: the lip that is pulled over somebody. `glow`: light in it.
struct Bent { float ring; float glow; vec2 inside; float covers; float open; float strain; float bursts; bool isSock; vec3 at; vec3 normal; vec3 dye; vec3 spine; float wide; mat3 frame; vec2 lags; };
vec4 station(int row, int i, int body) { return texelFetch(uBodies, ivec2(clamp(i, 0, ALONG - 1), body * ROWS + row), 0); }
// An open mouth, and one that is pulled over somebody, is one thick, even, elastic ring, `half_` as wide: all of the nose rolls up to that.
// It lies `edge` behind the nose. Also gives its normal.
const float LIP = 0.30, RING = 0.070;
vec3 rolled(vec3 p, float sock, float half_, float edge, inout vec3 normal, out float ring) {
  float far = length(p.yz), thick = min(mix(0.052, RING, sock), 0.40 * half_);
  ring = p.x < edge + 0.10 ? smoothstep(half_ + 0.03, half_, far) : 0.0;
  if (p.x > edge + 0.10 || far > half_) return p;
  vec2 way = p.yz / max(far, 1e-5);
  float turn = mix(-2.3, 2.6, far / half_);
  normal = vec3(-cos(turn), way * sin(turn));
  return vec3(edge - thick * (cos(turn) + 0.857), way * (half_ + thick * (sin(turn) - 0.515)));
}
Bent bent(vec3 rest, vec3 normal, vec2 fin, int body) {
  vec4 one = station(3, 0, body), two = station(3, 1, body), three_ = station(3, 2, body), four = station(3, 3, body), five = station(3, 4, body);
  float open = one.x, long_ = one.y, gape = two.w, time = three_.x;
  // Here all is told from the nose backwards.
  rest.x = two.y - rest.x, normal.x = -normal.x;
  // Fins hang back by themselves, the more the farther out.
  float loose = fin.x * fin.x, ring = 0.0;
  bool isSock = two.z > 0.5;
  // Where there is no room they are laid against the body.
  if (fin.y > 0.5 && fin.y < 2.5) rest.yz *= 1.0 - 0.42 * five.x * fin.x, rest.x += 0.25 * five.x * loose;
  // An eye stays round: only its middle goes with the body.
  bool isEye = fin.y > 2.5;
  vec3 ball = normal;
  float eye = fin.x * (1.0 + 0.22 * station(3, 7, body).z), forehead = 0.0;
  if (isEye) {
    rest -= fin.x * normal;
    // With effort both come together on the side of whoever looks, one behind the other, and get wide. The far one ahead, as at rest, where the face is turned a little to whoever looks: so they never pass through each other.
    bool isNear = rest.z * four.z > 0.0;
    rest.x = mix(rest.x, four.y + (isNear ? 0.25 : 0.0), four.x), forehead = 0.94 * (isNear ? five.w : five.z), eye *= 1.0 + 0.25 * four.x;
  }
  else if (fin.y < 0.5) rest.z += loose * 0.26 * one.z;
  else if (fin.y < 1.5) rest += loose * vec3(0.20 * one.w, 0.0, 0.10 * one.z);
  else rest += loose * vec3(0.14 * one.w, 0.20 * two.x, 0.0);
  vec3 p = rest;
  vec4 six = station(3, 5, body);
  if (isSock && fin.y < 0.5) p = rolled(rest, 1.0, LIP, four.w, normal, ring);
  else if (!isSock && six.z > 0.004 && fin.y < 0.5) {
    // The lips reach out a little for what comes.
    p = rolled(rest, four.x, six.z, six.w, normal, ring);
    p.x -= 0.16 * six.z * (1.0 - four.x) * exp(-4.0 * p.x);
  }
  vec2 inside = p.xy;
  // Where it is along the spine, softly between three stations.
  float u = clamp(p.x / long_, 0.0, 1.0) * float(ALONG - 1);
  int i = int(floor(u + 0.5));
  float f = u - float(i), per = float(ALONG - 1) / long_;
  vec3 w = vec3(0.5 * (0.5 - f) * (0.5 - f), 0.75 - f * f, 0.5 * (0.5 + f) * (0.5 + f)), d = vec3(f - 0.5, -2.0 * f, f + 0.5) * per;
  vec4 A = station(0, i - 1, body), B = station(0, i, body), C = station(0, i + 1, body), spine = A * w.x + B * w.y + C * w.z, goes = A * d.x + B * d.y + C * d.z;
  vec4 P = station(1, i - 1, body), Q = station(1, i, body), R = station(1, i + 1, body);
  vec3 back = P.xyz * w.x + Q.xyz * w.y + R.xyz * w.z, turns = P.xyz * d.x + Q.xyz * d.y + R.xyz * d.z, ahead = normalize(goes.xyz);
  back = normalize(back - ahead * dot(back, ahead)), turns -= ahead * dot(turns, ahead);
  vec3 side = -cross(ahead, back), sideTurns = -cross(ahead, turns);
  // However it has rolled just now, its face is turned to whoever looks, and up.
  if (forehead > 0.0) p.yz = mix(p.yz, forehead * normalize(vec2(dot(back, vec3(0.0, 0.55, 0.84)), dot(side, vec3(0.0, 0.55, 0.84))) + 1e-4), four.x);
  // Pressed flat it gets wider to the other side: it keeps its volume.
  float flat_ = three_.y * smoothstep(1.0, 0.55, p.x / long_), taller = 1.0 + flat_, wider = 1.0 / (1.0 + 0.8 * flat_);
  p.y *= taller, p.z *= wider, normal.y /= taller, normal.z /= wider;
  if (ring > 0.0) p.y /= taller, p.z /= wider;
  p.y *= 1.0 - (P.w * w.x + Q.w * w.y + R.w * w.z);
  // How far the skin stands out there, softly between nine places, and how that changes.
  float far = max(length(p.yz), 1e-4), fades = smoothstep(0.0, 0.24, far), v = (length(p.yz) > 0.0 ? atan(p.z, p.y) : 0.0) * float(AROUND) / 6.2831853;
  int k = int(floor(v + 0.5));
  float g = v - float(k), out_ = 0.0, outX = 0.0, outV = 0.0;
  // And how far its flesh lags, swings and is pressed in there, beside all that the spine does.
  vec3 off = vec3(0.0), offX = vec3(0.0), offV = vec3(0.0);
  vec3 y = vec3(0.5 * (0.5 - g) * (0.5 - g), 0.75 - g * g, 0.5 * (0.5 + g) * (0.5 + g)), z = vec3(g - 0.5, -2.0 * g, g + 0.5);
  for (int n = -1; n <= 1; n++) {
    int row = 4 + ((k + n + 2 * AROUND) % AROUND);
    vec4 a = station(row, i - 1, body), b = station(row, i, body), c = station(row, i + 1, body), here = a * w.x + b * w.y + c * w.z, more = a * d.x + b * d.y + c * d.z;
    out_ += y[n + 1] * here.x, outX += y[n + 1] * more.x, outV += z[n + 1] * here.x;
    off += y[n + 1] * here.yzw, offX += y[n + 1] * more.yzw, offV += z[n + 1] * here.yzw;
  }
  vec2 way = p.yz / far;
  // Pulled over somebody the skin lies in a few long, soft folds behind the lip, and the cheeks below the eyes are full of air.
  if (four.x > 0.01 && fin.y < 0.5) {
    float a = v / float(AROUND) * 6.2831853, more = p.x - four.w, much = 0.016 * four.x * smoothstep(0.02, 0.22, more) * exp(-1.1 * more), wave = sin(5.0 * a + 0.8 * sin(1.5 * p.x));
    out_ += much * wave, outX -= 1.1 * much * wave, outV += much * 5.0 * cos(5.0 * a + 0.8 * sin(1.5 * p.x)) * 6.2831853 / float(AROUND);
    vec2 cheek = vec2((p.x - four.y - 0.10) / 0.20, (a - four.z * 1.75) / 0.55);
    float puff = 0.105 * four.x * exp(-dot(cheek, cheek));
    out_ += puff, outX -= puff * 2.0 * cheek.x / 0.20, outV -= puff * 2.0 * cheek.y / 0.55 * 6.2831853 / float(AROUND);
  }
  float t = clamp(far / 0.24, 0.0, 1.0), fadesBy = 6.0 * t * (1.0 - t) / 0.24, angle = outV * float(AROUND) / 6.2831853, wide = spine.w;
  vec2 q = p.yz + way * out_ * fades;
  // What becomes of a small step along each of the three.
  vec2 qy = vec2(1, 0) + out_ * fades * vec2(way.y * way.y, -way.x * way.y) / far + way * (out_ * fadesBy * way.x - angle * fades * way.y / far);
  vec2 qz = vec2(0, 1) + out_ * fades * vec2(-way.x * way.y, way.x * way.x) / far + way * (out_ * fadesBy * way.y + angle * fades * way.x / far);
  vec2 qx = way * outX * fades;
  vec3 dx = goes.xyz + wide * (turns * q.x + sideTurns * q.y + back * qx.x + side * qx.y) + goes.w * (back * q.x + side * q.y), dy = wide * (back * qy.x + side * qy.y), dz = wide * (back * qz.x + side * qz.y);
  // That grows evenly from the middle to the skin, and beyond it soon no more: fins go along.
  float beyond = far / 0.62, grown = pow(1.0 + beyond * beyond * beyond * beyond, -0.25), reach = far * grown, reachBy = pow(grown, 5.0);
  if (fin.x > 0.0 && fin.y < 2.5 && reach > 0.14) reach = 0.14, reachBy = 0.0;
  offV *= float(AROUND) / 6.2831853 / max(far, 0.05), dx += offX * reach, dy += off * reachBy * way.x - offV * reach * way.y, dz += off * reachBy * way.y + offV * reach * way.x;
  Bent o;
  o.ring = ring, o.glow = five.y;
  o.inside = inside;
  o.covers = station(2, i - 1, body).w * w.x + station(2, i, body).w * w.y + station(2, i + 1, body).w * w.z;
  // Lips reach out before its nose.
  o.at = spine.xyz + goes.xyz * min(p.x, 0.0) + wide * (back * q.x + side * q.y) + off * reach;
  o.normal = -normalize(normal.x * cross(dy, dz) + normal.y * cross(dz, dx) + normal.z * cross(dx, dy));
  o.dye = station(2, i - 1, body).rgb * w.x + station(2, i, body).rgb * w.y + station(2, i + 1, body).rgb * w.z;
  o.open = max(open, four.x), o.strain = three_.z, o.bursts = three_.w, o.isSock = isSock, o.spine = spine.xyz, o.wide = wide, o.frame = mat3(-ahead * length(goes.xyz), back * wide, side * wide);
  // What swims in it comes later than its skin, the eyes a little.
  o.lags = six.xy;
  if (isEye) o.at.xy += 0.30 * o.lags;
  if (isEye) o.normal = normalize(ahead * ball.x + back * ball.y + side * ball.z), o.at += eye * wide * (o.normal - 0.42 * station(3, 8, body).w * back * ball.y) * (1.0 - smoothstep(0.3, 0.9, -o.covers));
  return o;
}
