in vec3 position; in vec3 normal; in vec4 paint; in vec2 place;
uniform vec4 uView;
uniform int uBody;
uniform float uDeep;
#ifdef FLOATS
uniform vec4 uAt, uTurn;
uniform vec3 uDye;
#endif
out vec3 vNormal; out vec3 vDye; out float vThick; out float vBag; out float vEye; out float vGlow; out vec3 vRest; out float vOpen; flat out float vSock; flat out float vStrain; flat out float vBursts;
void main() {
#ifdef FLOATS
  vec3 ball = normalize(position + 1e-4), p = (paint.a < 0.5 ? vec3(0.0) : mix(position, 0.42 * ball, uTurn.z)) * uAt.w, n = normalize(mix(normal, ball, uTurn.z));
  mat2 m = mat2(uTurn.x, uTurn.y, -uTurn.y, uTurn.x);
  p.xy = m * p.xy, n.xy = m * n.xy, p += uAt.xyz;
  vNormal = n, vDye = uDye, vThick = 1.8 * abs(position.z), vBag = vSock = 0.0;
#else
  Bent b = bent(position, normal, place, uBody);
  vec3 p = b.at;
  vNormal = b.normal, vDye = b.dye, vThick = place.y > 0.5 ? 0.09 : 2.0 * abs(b.at.z - b.spine.z) / b.wide * (1.0 - 0.80 * max(b.covers, 0.0)), vThick = max(vThick, 0.34 * b.ring), vBag = b.bag, vSock = b.isSock ? 1.0 : 0.0;
#endif
  vRest = position;
#ifdef FLOATS
  vOpen = 1.0, vGlow = uTurn.w, vStrain = vBursts = 0.0;
#else
  vOpen = b.open, vGlow = b.glow + 0.35 * max(-b.covers, 0.0), vStrain = b.strain, vBursts = b.bursts;
#endif
  vEye = 1.0 - paint.a;
  gl_Position = vec4(p.xy * uView.zw, -(p.z + uDeep) * 0.02, 1.0);
}
