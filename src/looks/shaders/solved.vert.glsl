// A creature that the solver has bent (src/body/bodied.glsl), with the same numbers for the fragment shader as one that bends by itself.
in vec3 position, normal;
in vec4 paint, finish;
out vec3 vNormal, vDye, vRest, vWay;
out vec4 vFinish;
out vec2 vAt;
out float vCalm;
flat out float vYou; // 1 for you
flat out vec4 vLook, vHeart;
// How deep in the open mouth a place is, how much it is only a veil over somebody, and how far the mouth is open.
out vec3 vMouth;
out float vGlow;
out vec4 vShade; // of lips that are shut: what the jelly is dyed there, and how near a place is to the middle of the line
out vec2 vLips; // of lips: how far they are open, and how much there is of them
out float vEnd; // 0 where the skin that has rolled in at the mouth ends
out float vNear; // how far it lies on the side of whoever looks
out vec2 vIn; // its place on the straight body, as the mouth is just now
flat out vec2 vInner; // how far its heart is left behind, on the straight body
uniform int uBody;
uniform vec3 uOwn; // the juice that is its own: what differs from that has just been swallowed
uniform vec4 uGate, uGateHow, uRoom; // lips through which it goes into somebody (`aside.gate` in contract.ts): where, and which way is out; how wide, how much it is held to them, their tilt, and which side of them is drawn, 2 all of it. And the room in there
uniform vec2 uEnds; // how deep in and how far out it may be
out float vGate;
uniform float uShows; // how far it is the solver that has it: whom that takes or leaves goes over from the way in which it bends by itself
// The tip of an arm that has you winds round you. It comes on straight, and from where it gets to you it goes round, closer and closer, and a little on along you. `uGate`: that place, and which way it comes. `uGateHow.x`: how wide it lies.
// `uRoom.xy`: so far all of it is drawn on. `uEnds`: which way it goes on along you, and round which side of you first. Its curl goes in depth: it comes on behind you, and one half of each turn is before you. Gives how far before you its middle line is there.
float winds(inout vec3 at, inout vec3 up, float left, float bends) {
  at.xy += uRoom.xy;
  vec2 way = uGate.zw, off = at.xy - uGate.xy, a = vec2(cos(uEnds.x), sin(uEnds.x)), b = vec2(-a.y, a.x);
  float along = dot(off, way), beside = dot(off, vec2(-way.y, way.x)), deep = at.z;
  at.z -= 1.0;
  if (along <= 0.0) return -1.0;
  // Once it is round you it does not sway any more, or it would slide up and down along you.
  b *= uEnds.y, beside -= bends * smoothstep(0.0, 1.0, along);
  float R = uGateHow.x + 0.23 * eachPlace.z * pow(clamp(left, 0.0, 1.0), 0.8), first = atan(dot(way, b), dot(way, a)), round_ = 0.0, on = 0.0, slant = first, d = along / 14.0;
  for (int i = 0; i < 14; i++) slant = mix(first, 1.36, smoothstep(0.0, 1.1, (float(i) + 0.5) * d)), round_ += sin(slant) * d / R, on += cos(slant) * d;
  slant = mix(first, 1.36, smoothstep(0.0, 1.1, along));
  // It begins behind you. The side of it that looks at us does so again before you: it turns over on its way there, slowly, or its skin would tear.
  vec3 goes = vec3(a * cos(slant) + b * sin(slant) * cos(round_), sin(slant) * sin(round_)), in_ = vec3(-b * sin(round_), cos(round_)), to = cross(in_, goes);
  float turns = 3.1415927 * smoothstep(0.0, 1.9, round_);
  vec3 near = cos(turns) * in_ + sin(turns) * to, side = cross(near, goes);
  at = vec3(uGate.xy + a * on + b * R * sin(round_), -R * cos(round_)) + beside * side + deep * near;
  up = goes * dot(up.xy, way) + side * dot(up.xy, vec2(-way.y, way.x)) + near * up.z;
  return -cos(round_);
}
void main() {
  // A mouth goes with the skin that it lies on.
  bool isMouth = finish.y > 4.5;
  vec3 rest = position, out_ = normal;
  float bends = rolls(rest, out_, station(3, 11, uBody).x, eachWay.w);
  reaches(rest, eachWay.w, station(3, 11, uBody).x);
  folds(rest, finish, station(3, 11, uBody).x);
  // A beak lifts, so that the mouth below it has room: `finish.w` is -2 there.
  if (finish.y < 0.2 && finish.w < -1.5) {
    float lifts = 0.10 * station(3, 6, uBody).x;
    vec2 root = vec2(uKind.x - 0.10, 0.06), off = rest.xy - root;
    rest.xy = root + mat2(cos(lifts), sin(lifts), -sin(lifts), cos(lifts)) * off, out_.xy = mat2(cos(lifts), sin(lifts), -sin(lifts), cos(lifts)) * out_.xy;
  }
  float near = 0.0, fades = 1.0;
  Mouth mouth = mouthOf(uBody);
  if (isMouth) smiles(rest, out_, finish, place.x, mouth.beam, station(3, 7, uBody).w * uLips.w);
  else if (finish.y < 0.2) bulges(rest, out_, uBody);
  Bent b = bent(rest, out_, isMouth ? vec2(0.0, 0.6) : place, uBody);
  vec3 ahead = -b.frame[0] / max(length(b.frame[0]), 1e-5), at = b.at, up = b.normal;
  // It shows a little of its face, less while it rolls over.
  float shows = uKind.z * (1.0 - abs(b.frame[1].z) / max(length(b.frame[1]), 1e-5)), s = sin(shows), c = cos(shows), along = dot(up, ahead);
  at.xy += ahead.xy * (at.z - b.spine.z) * s;
  up += ahead * ((c - 1.0) * along + s * up.z), up.z += (c - 1.0) * up.z - s * along;
  if (isMouth) opens(at, up, finish, place.x, mouth, near, fades);
  // Only the trunk runs out into its lips: a hammer, a beak or a hood stays what it is.
  else if (finish.y < 0.2 && place.x <= 0.0) faces(at, up, mouth);
  if (uShows < 1.0) {
    Swum is = swims(position, normal, finish, false);
    at.xy = mix(eachPlace.xy + eachPlace.z * is.at.xy, at.xy, uShows), up = normalize(mix(is.up, up, uShows) + 1e-5);
  }
  bool isWound = uRolls.y != 0.0 && uGateHow.x > 0.0;
  float before = 0.0;
  if (isWound) before = winds(at, up, (uKind.x - position.x) / uKind.y, bends * eachPlace.z);
  // It is folded to those lips: nothing of it is deeper in or farther out than it may be by now. What would be is laid closer together, never flat, or one would see a cut:
  // as long as it is at the lips along the near one of them, which hides it, and farther in round like a drop.
  vec2 off = at.xy - uGate.xy, aside = vec2(-uGate.w, uGate.z);
  float along_ = dot(off, uGate.zw), beside = dot(off, aside), R = max(uGateHow.x, 1e-4), was = along_, half_w = max(0.5 * b.wide, 1e-4), near_ = uEnds.y - half_w;
  // As narrow as they are, all of it round its own middle, so that it stays a fish: its spine goes through the middle of them.
  float deep_ = max(along_, -uEnds.x), mid = dot(b.spine.xy - uGate.xy, aside), room = 0.92 * R + (deep_ > 0.0 ? 0.9 : 0.5) * abs(deep_), to = mid * (1.0 - 1.0 / (1.0 + deep_ * deep_ / (4.0 * R * R))) + (beside - mid) * room / sqrt(room * room + half_w * half_w);
  to = room * tanh(to / room);
  float lip_ = -uGateHow.z * sqrt(max(R * R - to * to, 0.0)), floor_ = max(uEnds.x * (1.0 - 0.75 * to * to / (room * room)), 0.03 * R);
  if (along_ < lip_) along_ = lip_ + floor_ * (exp(max((along_ - lip_) / floor_, -30.0)) - 1.0);
  if (along_ > near_) along_ = uEnds.y - half_w * exp(max((near_ - along_) / half_w, -30.0));
  at.xy += ((along_ - was) * uGate.zw + (to - beside) * aside) * uGateHow.y, along_ = mix(was, along_, uGateHow.y);
  // The near lip is what hides it: half an oval, as one sees that ring from the side.
  vGate = isWound ? before * uGateHow.w + 0.05 : uGateHow.w > 1.5 ? 1.0 : (along_ - lip_) * uGateHow.w;
  // A rod that is bowed: the more the nearer to its end.
  if (uRoom.z < 0.0) { float t = clamp((position.y - uRoom.w) / 0.4, 0.0, 1.0); at.xy += uRoom.xy * t * t; }
  // In there nothing gets out through the skin.
  if (uRoom.z > 0.0) {
    off = at.xy - uRoom.xy;
    float far = length(vec2(dot(off, uGate.zw) / uRoom.w, dot(off, aside) / uRoom.z));
    at.xy -= off * (1.0 - tanh(far) / max(far, 1e-3)) * mix(1.0, smoothstep(0.0, uRoom.z, -along_), uGateHow.y);
  }
  vNormal = up, vRest = position, vFinish = finish, vLook = eachLook, vHeart = eachHeart, vCalm = max(uKind.x - position.x, 0.0) / uKind.y;
  vDye = mix(paint.rgb, mix(eachDye.rgb, b.dye, smoothstep(0.05, 0.40, distance(b.dye, uOwn)) * (eachDye.a == 1.0 ? 0.16 : 1.0)), paint.a);
  vWay = vec3(normalize(ahead.xy + 1e-5), b.wide), vMouth = vec3(b.ring, max(b.covers, 0.0) * (1.0 - b.ring), b.open), vGlow = b.glow + 0.35 * max(-b.covers, 0.0);
  vInner = vec2(dot(b.lags, ahead.xy), dot(b.lags, b.frame[1].xy / b.wide)) / b.wide;
  vIn = vec2(uKind.x - b.inside.x, b.inside.y);
  float half_ = b.isSock ? LIP : station(3, 5, uBody).z;
  vEnd = b.ring > 0.0 && half_ > 0.004 ? length(position.yz) / half_ : 1.0;
  vNear = (b.at.z - b.spine.z) / b.wide;
  // Eyes are told where they look and how far they are shut, and lips how they lie before what goes in.
  vec4 looks = station(3, 7, uBody);
  if (finish.y > 2.5 && finish.y < 3.2) vRest = vec3(looks.xy, 0.0), vMouth = vec3(station(3, 8, uBody).xy, looks.z);
  // Lights that fill as it winds up go by its mouth, which opens just as slowly.
  if (finish.y > 3.2 && finish.y < 4.5 && finish.w < 0.0) vMouth.z = station(3, 6, uBody).x;
  vLips = vec2(0.0), vShade = vec4(0.0);
  if (isMouth) {
    // Open they are the jelly of the head itself. Inside one is told how one looks into it, for the depth.
    float open = smoothstep(0.05, 0.40, mouth.open), round_ = 6.2831853 * place.x;
    vec2 beside = vec2(-cos(round_), sin(round_)) * (finish.y > 5.5 ? finish.x : 1.0);
    vNear = near, vLips = vec2(mouth.open, mix(1.0, fades, open)), vMouth = vec3(finish.y < 5.5 ? smoothstep(0.42, 0.0, finish.x) : 0.0, 0.0, 0.0);
    vDye = finish.y > 5.5 ? vec3(-mouth.side.z, -mouth.up.z, -mouth.to.z) : eachDye.rgb, vShade = vec4(paint.rgb, sin(6.2831853 * finish.x));
    vIn = finish.y > 5.5 ? beside : uLips.xy, vRest = vec3(uLips.xy + vec2(0.0, 0.2 * beside.y), 0.2), vCalm = 0.05, vFinish = vec4(finish.y > 5.5 ? finish.x : 0.42, finish.y, 0.0, 0.0);
  }
  vAt = at.xy, vYou = eachDye.a > 0.5 && eachDye.a < 1.5 ? 1.0 : 0.0;
  gl_Position = vec4(vAt * uSea, 0.0, 1.0);
  if (isMouth && (b.isSock || (half_ > 0.02 && uLips.w > 0.0))) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
