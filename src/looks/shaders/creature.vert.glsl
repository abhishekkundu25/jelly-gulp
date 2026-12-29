// A creature that bends by itself (swims.glsl).
in vec3 position, normal;
in vec4 paint; // the dye of the skin itself, and how much of that of the creature comes instead
in vec4 finish; // half of how thick it is (for a fin: where its rays are), what it is, how much it is pudding, and sugar (for a fin: how far out)
out vec3 vNormal, vDye, vRest;
out vec4 vFinish;
out vec2 vAt;
out float vCalm;
flat out float vYou; // 1 for you
out vec2 vIn;
flat out vec4 vLook, vHeart;
out vec3 vWay; // where its head points, and how large it is
void main() {
  vIn = position.xy;
  bool isMeal = eachHeart.w > 1.5;
  float width = eachPlace.z, roll = eachPlace.w;
  Swum is = swims(position, normal, finish, isMeal);
  vec3 at = is.at, up = is.up;
  vNormal = up, vDye = mix(paint.rgb, eachDye.rgb, paint.a), vFinish = isMeal ? vec4(mix(finish.x, 0.42, eachWay.z), finish.yzw) : finish, vLook = eachLook, vHeart = isMeal ? vec4(0.0, 0.0, 0.0, eachHeart.w) : eachHeart, vWay = vec3(normalize(vec2(eachWay.x * roll, eachWay.y) + 1e-5), width), vCalm = is.calm, vRest = position, vYou = eachDye.a > 0.5 && eachDye.a < 1.5 ? 1.0 : 0.0;
  vAt = eachPlace.xy + width * at.xy;
  gl_Position = vec4(vAt * uSea, 0.0, 1.0);
}
