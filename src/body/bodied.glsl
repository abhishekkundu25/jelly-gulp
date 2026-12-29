// Bends any `Shape` along with the body that it belongs to (src/body). Needs the texture that `Bodies.rows` fills, and which `row`.
// `fin` is `loose` of the shape. All comes back beside the middle of the view, in units of the sea.
#define ALONG 32
#define AROUND 12
#define ROWS 16
uniform highp sampler2D uBodies;
// How deep in the open mouth a place is, 0 to 1.
struct Bent { float bag; float covers; float open; float strain; float bursts; bool isSock; vec3 at; vec3 normal; vec3 dye; vec3 spine; float wide; mat3 frame; };
vec4 station(int row, int i, int body) { return texelFetch(uBodies, ivec2(clamp(i, 0, ALONG - 1), body * ROWS + row), 0); }
// The mouth is a soft clear bag: only as much of the nose as the meal needs goes in, and the lip around it rolls out, trembles and folds.
vec3 opened(vec3 p, float open, float gape, float time) {
  if (p.x > 0.60) return p;
  float far = length(p.yz * vec2(1.0, 1.08)), turn = atan(p.z, p.y), wide = max(open, 0.0), lip = gape * (0.86 + 0.14 * wide) * (1.0 + wide * (0.045 * sin(3.0 * turn + 9.0 * time) + 0.030 * sin(5.0 * turn - 13.0 * time + 1.0)));
  float in_ = max(1.0 - far * far / (lip * lip), 0.0), roll = exp(-pow((far - 1.06 * lip) / (0.30 * lip + 0.03), 2.0));
  p.yz *= 1.0 + 0.20 * wide * roll;
  p.x += (0.22 + 0.85 * gape) * max(open, -0.10) * in_ * (2.0 - in_) - 0.10 * open * roll * (0.5 + gape);
  return p;
}
Bent bent(vec3 rest, vec3 normal, vec2 fin, int body) {
  vec4 one = station(3, 0, body), two = station(3, 1, body), three_ = station(3, 2, body);
  float open = one.x, long_ = one.y, gape = two.w, time = three_.x;
  // Here all is told from the nose backwards.
  rest.x = two.y - rest.x, normal.x = -normal.x;
  // Fins hang back by themselves, the more the farther out.
  float loose = fin.x * fin.x;
  // An eye stays round: only its middle goes with the body.
  bool isEye = fin.y > 2.5;
  vec3 ball = normal;
  if (isEye) rest -= fin.x * normal;
  else if (fin.y < 0.5) rest.z += loose * 0.26 * one.z;
  else if (fin.y < 1.5) rest += loose * vec3(0.20 * one.w, 0.0, 0.10 * one.z);
  else rest += loose * vec3(0.14 * one.w, 0.20 * two.x, 0.0);
  vec3 p = rest;
  if (abs(open) > 0.002 && rest.x < 0.60 && (fin.y < 0.5 || isEye)) {
    const float e = 0.004;
    p = opened(rest, open, gape, time);
    vec3 a = opened(rest + vec3(e, 0, 0), open, gape, time) - p, b = opened(rest + vec3(0, e, 0), open, gape, time) - p, c = opened(rest + vec3(0, 0, e), open, gape, time) - p;
    normal = normal.x * cross(b, c) + normal.y * cross(c, a) + normal.z * cross(a, b);
    normal = normalize(normal + 1e-12);
  }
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
  // Pressed flat it gets wider to the other side: it keeps its volume.
  float flat_ = three_.y * smoothstep(1.0, 0.55, p.x / long_), taller = 1.0 + flat_, wider = 1.0 / (1.0 + 0.8 * flat_);
  p.y *= taller, p.z *= wider, normal.y /= taller, normal.z /= wider;
  p.y *= 1.0 - (P.w * w.x + Q.w * w.y + R.w * w.z);
  // How far the skin stands out there, softly between nine places, and how that changes.
  float far = max(length(p.yz), 1e-4), fades = smoothstep(0.0, 0.24, far), v = atan(p.z, p.y) * float(AROUND) / 6.2831853;
  int k = int(floor(v + 0.5));
  float g = v - float(k), out_ = 0.0, outX = 0.0, outV = 0.0;
  vec3 y = vec3(0.5 * (0.5 - g) * (0.5 - g), 0.75 - g * g, 0.5 * (0.5 + g) * (0.5 + g)), z = vec3(g - 0.5, -2.0 * g, g + 0.5);
  for (int n = -1; n <= 1; n++) {
    int row = 4 + ((k + n + 2 * AROUND) % AROUND);
    vec3 three = vec3(station(row, i - 1, body).x, station(row, i, body).x, station(row, i + 1, body).x);
    float here = dot(three, w);
    out_ += y[n + 1] * here, outX += y[n + 1] * dot(three, d), outV += z[n + 1] * here;
  }
  vec2 way = p.yz / far;
  // Pulled over somebody the skin lies in soft folds, most of all behind the lip.
  if (two.z > 0.5 && fin.y < 0.5) {
    float back = p.x / 0.55, much = 0.030 * exp(-back), a = v / float(AROUND) * 6.2831853, wave = sin(9.0 * a + 2.0 * sin(3.0 * p.x + 2.0 * time)) + 0.6 * sin(14.0 * a - 5.0 * p.x + 3.0 * time), slope = 9.0 * cos(9.0 * a + 2.0 * sin(3.0 * p.x + 2.0 * time)) + 8.4 * cos(14.0 * a - 5.0 * p.x + 3.0 * time);
    out_ += much * wave, outX -= much * wave / 0.55, outV += much * slope * 6.2831853 / float(AROUND);
  }
  float t = clamp(far / 0.24, 0.0, 1.0), fadesBy = 6.0 * t * (1.0 - t) / 0.24, angle = outV * float(AROUND) / 6.2831853, wide = spine.w;
  vec2 q = p.yz + way * out_ * fades;
  // What becomes of a small step along each of the three.
  vec2 qy = vec2(1, 0) + out_ * fades * vec2(way.y * way.y, -way.x * way.y) / far + way * (out_ * fadesBy * way.x - angle * fades * way.y / far);
  vec2 qz = vec2(0, 1) + out_ * fades * vec2(-way.x * way.y, way.x * way.x) / far + way * (out_ * fadesBy * way.y + angle * fades * way.x / far);
  vec2 qx = way * outX * fades;
  vec3 dx = goes.xyz + wide * (turns * q.x + sideTurns * q.y + back * qx.x + side * qx.y) + goes.w * (back * q.x + side * q.y), dy = wide * (back * qy.x + side * qy.y), dz = wide * (back * qz.x + side * qz.y);
  Bent o;
  o.bag = fin.y < 0.5 && rest.x < 0.45 ? clamp(open, 0.0, 1.0) * max(1.0 - dot(rest.yz, rest.yz) / (gape * gape * 0.86), 0.0) : 0.0;
  o.covers = station(2, i - 1, body).w * w.x + station(2, i, body).w * w.y + station(2, i + 1, body).w * w.z;
  o.at = spine.xyz + wide * (back * q.x + side * q.y);
  o.normal = -normalize(normal.x * cross(dy, dz) + normal.y * cross(dz, dx) + normal.z * cross(dx, dy));
  o.dye = station(2, i - 1, body).rgb * w.x + station(2, i, body).rgb * w.y + station(2, i + 1, body).rgb * w.z;
  o.open = max(open, two.z), o.strain = three_.z, o.bursts = three_.w, o.isSock = two.z > 0.5, o.spine = spine.xyz, o.wide = wide, o.frame = mat3(-ahead * length(goes.xyz), back * wide, side * wide);
  if (isEye) o.normal = normalize(ahead * ball.x + back * ball.y + side * ball.z), o.at += fin.x * wide * o.normal;
  return o;
}
