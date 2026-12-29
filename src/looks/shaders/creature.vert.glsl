// A creature that bends by itself: a wave runs through it from its nose to its tail, and a turn bends it like a bow.
in vec3 position, normal;
in vec4 paint; // the dye of the skin itself, and how much of that of the creature comes instead
in vec4 finish; // half of how thick it is (for a fin: where its rays are), what it is, how much it is pudding, and sugar (for a fin: how far out)
in vec4 eachPlace; // beside the middle of the view, how high it is, and how it rolls: 1 upright to the right, -1 upright to the left
in vec4 eachWay; // where its head points, how it turns, and the beat of its tail
in vec4 eachLook; // gold: 1 it fits, -1 it is only dim. How cold it is, how gold its tail, and how far away
in vec4 eachDye; // its juice, and whether it waves up and down as an eel or weed does, not to the eye and away
in vec4 eachHeart; // the light in its middle, and a number for its own small differences
out vec3 vNormal, vDye, vRest;
out vec4 vFinish;
out vec2 vAt;
out float vCalm;
flat out vec4 vLook, vHeart;
flat out vec3 vWay; // where its head points, and how large it is
uniform vec3 uBody; // of its kind: where its nose is, how long it is, and how much of its face it shows
void main() {
  float width = eachPlace.z, side = eachPlace.w < 0.0 ? -1.0 : 1.0, roll = eachPlace.w, lean = sqrt(max(0.0, 1.0 - roll * roll)), back = max(uBody.x - position.x, 0.0);
  vec3 at = position, up = normal;
  // Where the middle line of its body is at this place, and which way that goes there.
  float calm = back / uBody.y, beat = eachWay.w - 2.1 * calm * (1.0 + 1.6 * eachDye.a), much = (eachDye.a > 0.5 ? 0.13 * uBody.y : 0.17 * uBody.y) * calm * calm, swing = much * sin(beat), slope = 2.0 * much / max(back, 0.05) * sin(beat) - much * 2.1 * (1.0 + 1.6 * eachDye.a) / uBody.y * cos(beat);
  float c = 1.0 / sqrt(1.0 + slope * slope), s = slope * c;
  if (eachDye.a > 0.5) at = vec3(at.x + s * at.y, swing + c * at.y, at.z), up.xy = vec2(c * up.x + s * up.y, c * up.y - s * up.x);
  else at = vec3(at.x + s * at.z, at.y, swing + c * at.z), up.xz = vec2(c * up.x + s * up.z, c * up.z - s * up.x);
  float turned = -0.10 * eachWay.z * calm;
  vec2 t = vec2(cos(turned), sin(turned));
  at.xy = vec2(uBody.x, 0.0) + mat2(t.x, t.y, -t.y, t.x) * (at.xy - vec2(uBody.x, 0.0)), up.xy = mat2(t.x, t.y, -t.y, t.x) * up.xy;
  // It rolls over to have its back above. Both of its sides are alike, so the one that is near stays near.
  at.z *= side, up.z *= side;
  at.yz = vec2(at.y * roll - at.z * lean, at.z * roll + at.y * lean), up.yz = vec2(up.y * roll - up.z * lean, up.z * roll + up.y * lean);
  // It shows a little of its face.
  float shows = uBody.z * abs(roll);
  vec2 f = vec2(cos(shows), sin(shows));
  at.xz = vec2(f.x * at.x - f.y * at.z, f.x * at.z + f.y * at.x), up.xz = vec2(f.x * up.x - f.y * up.z, f.x * up.z + f.y * up.x);
  mat2 way = mat2(eachWay.x, eachWay.y, -eachWay.y, eachWay.x);
  at.xy = way * at.xy, up.xy = way * up.xy;
  vNormal = up, vDye = mix(paint.rgb, eachDye.rgb, paint.a), vFinish = finish, vLook = eachLook, vHeart = eachHeart, vWay = vec3(eachWay.xy, width), vCalm = calm, vRest = position;
  vAt = eachPlace.xy + width * at.xy;
  gl_Position = vec4(vAt * uSea, 0.0, 1.0);
}
