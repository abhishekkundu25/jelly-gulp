in vec2 place; // how far out it is on something loose, and what that is; of an eye how large that is
// How a creature lies that bends by itself: a wave runs through it from its nose to its tail, and a turn bends it like a bow. Whoever the solver takes or
// leaves goes over from this into that (solved.vert.glsl), so it is told only here.
in vec4 eachPlace; // beside the middle of the view, how high it is, and where it looks: 1 to the right, -1 to the left
in vec4 eachWay; // how far its head points up or down as cosine and sine, how it turns, and the beat of its tail
in vec4 eachLook; // gold: 1 it fits, -1 it is only dim. How cold it is, how gold its tail, and how far away: of one that is near, how much taller it is just now
in vec4 eachDye; // its juice, and 1 for you, 2 when it waves up and down as an eel does, not to the eye and away. Up to 0.4 more: how large its eyes are with fright
in vec4 eachHeart; // the light in its middle, and a number for its own small differences
uniform vec3 uKind; // of its kind: where its nose is, how long it is, and how much of its face it shows
uniform vec3 uArms; // where its arms begin, how far they open and close, and how far each one waves by itself
uniform float uFans; // how much of its fins lies folded, of a kind that can open them. Below 0: so many times as wide it can spread its arms
uniform vec2 uRolls; // of a long arm: from where on its tip rolls up, and how far round that goes in all. 0: it does not
// It rolls up like a leaf of fern, closer and closer towards its tip, and stretches out again. Gives how far it has bent aside there by itself.
float rolls(inout vec3 at, inout vec3 up, float much, float beat) {
  float far = at.x - uRolls.x, long_ = uKind.x - uRolls.x;
  if (uRolls.y == 0.0) return 0.0;
  // It never lies still: soft bends run along it, less where it is wide.
  float along = clamp((at.x + uKind.x) / (2.0 * uKind.x), 0.0, 1.0), sway = 5.2 * along - 0.55 * beat, off = uKind.x * 0.056 * (0.25 + along) * (1.0 - 0.7 * smoothstep(0.75, 1.0, along)) * sin(sway);
  at.y += off;
  if (far <= 0.0) return off;
  vec2 p = vec2(uRolls.x, 0.0);
  for (int i = 0; i < 14; i++) { float a = much * uRolls.y * pow((float(i) + 0.5) / 14.0 * far / long_, 1.6); p += far / 14.0 * vec2(cos(a), sin(a)); }
  float a = much * uRolls.y * pow(far / long_, 1.6), c = cos(a), s = sin(a);
  at.xy = p + at.y * vec2(-s, c), up.xy = vec2(c * up.x - s * up.y, s * up.x + c * up.y);
  return off;
}
// Arms are drawn together at once as it shoots off, and open slowly like a flower as it glides. That runs along them from their roots.
void reaches(inout vec3 at, float beat, float open) {
  float far = uArms.x - at.x;
  if (uArms.y == 0.0 || far <= 0.0) return;
  float along = far / (uArms.x - uKind.x + uKind.y), turn = 0.62 * beat - 1.5 * along;
  float waves = uArms.z * along * along * sin(0.45 * beat - 2.6 * along + 4.0 * at.y + 3.0 * at.z);
  at.yz *= 1.0 + uArms.y * smoothstep(0.0, 0.5, along) * cos(turn + 0.7 * sin(turn));
  // As it winds up they open like a flower.
  if (uFans < 0.0) at.yz *= 1.0 - uFans * open * smoothstep(0.0, 0.40, along) * (1.0 - 0.80 * smoothstep(0.45, 0.95, along)), at.x += 0.10 * open * along * far;
  at.y += waves;
}
// Folded they lie back along its body, the more the farther out. Their roots stay. `open` 0 to 1, and a little more as they spring open.
void folds(inout vec3 at, vec4 finish, float open) {
  // A bubble of its own skin, as the hood of a seal, folds in the same way: what is told of its sugar is below 0 there.
  float out_ = finish.y < 0.2 && finish.w > -1.5 ? max(-finish.w, 0.0) : finish.y >= 1.0 && finish.y <= 2.0 ? finish.w : 0.0;
  if (uFans <= 0.0 || out_ == 0.0) return;
  float much = uFans * (1.0 - open) * out_;
  at.yz *= 1.0 - much;
  if (finish.y < 0.2) at.x = mix(at.x, 0.62 * uKind.x, much);
  else at.x -= 0.34 * uKind.x * much * smoothstep(0.0, 0.5, abs(at.y) + abs(at.z));
}
// `at` beside its middle, in its widths, and which way is out there.
struct Swum { vec3 at; vec3 up; float calm; };
Swum swims(vec3 position, vec3 normal, vec4 finish, bool isMeal) {
  float width = eachPlace.z, side = eachPlace.w < 0.0 ? -1.0 : 1.0, roll = eachPlace.w, back = max(uKind.x - position.x, 0.0);
  vec3 at = position, up = normal;
  // What stands on the ground keeps its foot there, and the water sways it: the higher the more.
  if (eachHeart.w < 0.0) {
    at.x += eachWay.z * at.y * at.y * sin(eachWay.w - 1.6 * at.y + 0.8 * at.x), at.x *= side, up.x *= side;
    at.xy = mat2(eachWay.x, eachWay.y, -eachWay.y, eachWay.x) * at.xy, up.xy = mat2(eachWay.x, eachWay.y, -eachWay.y, eachWay.x) * up.xy;
    return Swum(at, up, 0.0);
  }
  if (!isMeal) { rolls(at, up, 0.30, eachWay.w); reaches(at, eachWay.w, 0.0); }
  folds(at, finish, 0.0);
  // In fright every eye gets half as large again as it is, whoever it belongs to. `eachDye.a` has 0.4 of that.
  // A meal has no face any more, and gets round. It is told in `eachWay` how round, and how much it glows.
  if (!isMeal && finish.y > 2.5 && finish.y < 3.2) at += 1.25 * place.x * (eachDye.a > 1.5 ? eachDye.a - 2.0 : eachDye.a < 0.5 ? eachDye.a : 0.0) * normal;
  if (isMeal) {
    vec3 ball = normalize(position + 1e-4);
    at = finish.y > 2.5 ? (eachWay.z < 0.06 ? position : vec3(0.0)) : mix(position, finish.y > 0.5 ? vec3(0.0) : 0.42 * ball, eachWay.z), up = normalize(mix(normal, ball, eachWay.z));
  }
#ifndef FAR
  // It trembles: taller and shorter, and flatter and longer. Its eyes go with it, and stay round.
  if (!isMeal) {
    float q = eachLook.w, w = 1.0 / (1.0 + 0.6 * q), eye = finish.y > 2.5 ? 0.07 : 0.0;
    vec3 by = vec3(w, 1.0 + q, w);
    at = (at - eye * up) * by + eye * up;
    if (finish.y < 2.5) up = normalize(up / by);
  }
#endif
  // Both of its sides are alike, so the one that is near stays near. That is the shape alone: how it swings and bends goes on as it was.
  at.z *= side, up.z *= side;
  // Where the middle line of its body is at this place, and which way that goes there.
  float calm = back / uKind.y, wave = eachDye.a > 1.5 ? 7.5 : 2.1, beat = eachWay.w - wave * calm, much = eachDye.a > 1.5 ? 0.062 * uKind.y * calm * (1.4 - 0.4 * calm) : 0.17 * uKind.y * calm * calm, swing = much * sin(beat), slope = (eachDye.a > 1.5 ? 1.0 : 2.0) * much / max(back, 0.05) * sin(beat) - much * wave / uKind.y * cos(beat);
  if (isMeal) swing = slope = 0.0;
  float c = 1.0 / sqrt(1.0 + slope * slope), s = slope * c;
  if (eachDye.a > 1.5) at = vec3(at.x + s * at.y, swing + c * at.y, at.z), up.xy = vec2(c * up.x + s * up.y, c * up.y - s * up.x);
  else at = vec3(at.x + s * at.z, at.y, swing + c * at.z), up.xz = vec2(c * up.x + s * up.z, c * up.z - s * up.x);
  float turned = isMeal ? 0.0 : -0.10 * eachWay.z * calm;
  vec2 t = vec2(cos(turned), sin(turned));
  at.xy = vec2(uKind.x, 0.0) + mat2(t.x, t.y, -t.y, t.x) * (at.xy - vec2(uKind.x, 0.0)), up.xy = mat2(t.x, t.y, -t.y, t.x) * up.xy;
  // Its head goes up or down, and then it looks to the right or to the left. In between it turns past whoever looks, its back always up.
  // And it always shows a little of its face.
  mat2 way = mat2(eachWay.x, eachWay.y, -eachWay.y, eachWay.x);
  at.xy = way * at.xy, up.xy = way * up.xy;
  float round_ = uKind.z + acos(clamp(roll, -1.0, 1.0)) * (1.0 - 2.0 * uKind.z / 3.14159265);
  vec2 f = vec2(cos(round_), sin(round_));
  at.xz = vec2(f.x * at.x - f.y * at.z, f.x * at.z + f.y * at.x), up.xz = vec2(f.x * up.x - f.y * up.z, f.x * up.z + f.y * up.x);
  // What is sucked in gets long like a noodle, and thinner towards the lips. Its eyes stay round.
  float long_ = isMeal ? length(eachHeart.xy) : 0.0;
  if (long_ > 0.01) {
    bool isEye = finish.y > 2.5 && finish.y < 3.2;
    if (isEye) at -= 0.09 * up;
    vec2 d = eachHeart.xy / long_, across = vec2(-d.y, d.x);
    float a = dot(at.xy, d), b = dot(at.xy, across), thin = 1.0 - 0.40 * clamp(long_ - 1.0, 0.0, 1.0) * smoothstep(-0.2, 0.7, a);
    at = vec3(d * a * long_ + across * b * thin, at.z * thin);
    if (isEye) at += 0.09 * up;
    else up.xy = d * dot(up.xy, d) / long_ + across * dot(up.xy, across) / thin, up = normalize(up);
  }
  return Swum(at, up, calm);
}
