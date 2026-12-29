// Creatures that bend by themselves: a wave runs through them from the head to the tail, and a turn bends them.
precision highp float;
uniform vec2 uSea;
in vec3 position, normal;
in vec4 paint, eachPlace, eachWay, eachLook, eachDye;
out vec3 vNormal, vRest;
out vec4 vPaint, vLook, vDye;
void main() {
  float width = eachPlace.z, roll = eachPlace.w, back = clamp(0.5 - position.x, 0.0, 2.0);
  vec3 at = position, up = normal;
  // A meal has no face any more, and gets round: `eachLook.z` is 1 and more, `y` how round, `x` below 0 how much it glows.
  bool isMeal = eachLook.z >= 1.0;
  if (isMeal) {
    vec3 ball = normalize(position + 1e-4);
    at = paint.a < 0.5 ? vec3(0.0) : mix(position, 0.42 * ball, eachLook.y), up = normalize(mix(normal, ball, eachLook.y));
  }
  // The mouth opens towards the nose.
  if (!isMeal) at.y += eachLook.y * 0.22 * sign(at.y) * smoothstep(0.55, 0.95, at.x);
  // The tail beats towards the eye and away, which one sees as it gets shorter and longer.
  float beat = 0.42 * back * sin(eachWay.w - 1.7 * back);
  at.x += 0.30 * beat * at.z - 0.10 * back * sin(eachWay.w - 1.7 * back) * sin(eachWay.w - 1.7 * back), at.z += beat * 0.8;
  // A turn bends the body like a bow.
  float turned = -0.055 * eachWay.z * back;
  vec2 c = vec2(cos(turned), sin(turned));
  at.xy = vec2(0.5, 0.0) + mat2(c.x, c.y, -c.y, c.x) * (at.xy - vec2(0.5, 0.0)), up.xy = mat2(c.x, c.y, -c.y, c.x) * up.xy;
  // It rolls over to have its back above.
  float lean = sqrt(max(0.0, 1.0 - roll * roll));
  at.yz = vec2(at.y * roll - at.z * lean, at.z * roll + at.y * lean), up.yz = vec2(up.y * roll - up.z * lean, up.z * roll + up.y * lean);
  mat2 way = mat2(eachWay.x, eachWay.y, -eachWay.y, eachWay.x);
  at.xy = way * at.xy, up.xy = way * up.xy;
  vNormal = up, vRest = position, vPaint = paint, vLook = eachLook, vDye = eachDye;
  gl_Position = vec4((eachPlace.xy + width * at.xy) * uSea, -0.5 * width * at.z * uSea.y * 0.2, 1.0);
}
