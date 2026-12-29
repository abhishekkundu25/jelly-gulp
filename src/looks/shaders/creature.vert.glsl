// A creature that bends by itself: a wave runs through it from its nose to its tail, and a turn bends it like a bow.
in vec3 position, normal;
in vec4 paint; // the dye of the skin itself, and how much of that of the creature comes instead
in vec4 finish; // half of how thick it is (for a fin: where its rays are), what it is, how much it is pudding, and sugar (for a fin: how far out)
in vec4 eachPlace; // beside the middle of the view, how high it is, and where it looks: 1 to the right, -1 to the left
in vec4 eachWay; // how far its head points up or down as cosine and sine, how it turns, and the beat of its tail
in vec4 eachLook; // gold: 1 it fits, -1 it is only dim. How cold it is, how gold its tail, and how far away
in vec4 eachDye; // its juice, and 2 when it waves up and down as an eel does, not to the eye and away
in vec4 eachHeart; // the light in its middle, and a number for its own small differences
out vec3 vNormal, vDye, vRest;
out vec4 vFinish;
out vec2 vAt;
out float vCalm;
flat out float vYou; // 1 for you
out vec2 vIn;
flat out vec4 vLook, vHeart;
out vec3 vWay; // where its head points, and how large it is
uniform vec3 uKind; // of its kind: where its nose is, how long it is, and how much of its face it shows
void main() {
  vIn = position.xy;
  float width = eachPlace.z, side = eachPlace.w < 0.0 ? -1.0 : 1.0, roll = eachPlace.w, back = max(uKind.x - position.x, 0.0);
  vec3 at = position, up = normal;
  // A meal has no face any more, and gets round. It is told in `eachWay` how round, and how much it glows.
  bool isMeal = eachHeart.w > 1.5;
  if (isMeal) {
    vec3 ball = normalize(position + 1e-4);
    at = finish.y > 2.5 ? (eachWay.z < 0.06 ? position : vec3(0.0)) : mix(position, finish.y > 0.5 ? vec3(0.0) : 0.42 * ball, eachWay.z), up = normalize(mix(normal, ball, eachWay.z));
  }
#ifndef FAR
  // It trembles: taller and shorter, and flatter and longer.
  if (!isMeal && finish.y < 2.5) { float q = eachLook.w; at.y *= 1.0 + q, at.xz /= 1.0 + 0.6 * q, up.y /= 1.0 + q, up.xz *= 1.0 + 0.6 * q, up = normalize(up); }
#endif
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
  // Both of its sides are alike, so the one that is near stays near. And it always shows a little of its face.
  at.z *= side, up.z *= side;
  mat2 way = mat2(eachWay.x, eachWay.y, -eachWay.y, eachWay.x);
  at.xy = way * at.xy, up.xy = way * up.xy;
  float round_ = uKind.z + acos(clamp(roll, -1.0, 1.0)) * (1.0 - 2.0 * uKind.z / 3.14159265);
  vec2 f = vec2(cos(round_), sin(round_));
  at.xz = vec2(f.x * at.x - f.y * at.z, f.x * at.z + f.y * at.x), up.xz = vec2(f.x * up.x - f.y * up.z, f.x * up.z + f.y * up.x);
  vNormal = up, vDye = mix(paint.rgb, eachDye.rgb, paint.a), vFinish = isMeal ? vec4(mix(finish.x, 0.42, eachWay.z), finish.yzw) : finish, vLook = eachLook, vHeart = eachHeart, vWay = vec3(normalize(vec2(eachWay.x * (roll < 0.0 ? -1.0 : 1.0), eachWay.y) + 1e-5), width), vCalm = calm, vRest = position, vYou = eachDye.a > 0.5 && eachDye.a < 1.5 ? 1.0 : 0.0;
  vAt = eachPlace.xy + width * at.xy;
  gl_Position = vec4(vAt * uSea, 0.0, 1.0);
}
