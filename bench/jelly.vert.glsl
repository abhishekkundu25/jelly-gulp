in vec3 position;
in vec3 normal;
in vec2 place;
uniform vec4 uView;
uniform int uBody;
uniform float uDeep;
#ifdef EYES
uniform vec3 uEye; // where on the body, for the left one
uniform float uEyeSize;
in float which;
#endif
out vec3 vWorld;
out vec3 vNormal;
out vec3 vRest;
out vec3 vDye;
out float vThick;
out float vWide;
out float vBag;
void main() {
#ifdef EYES
  vec3 at = vec3(uEye.xy, uEye.z * which);
  Bent b = bent(at, vec3(0, 0, which), vec2(0), uBody);
  vNormal = normalize(b.frame * position);
  vWorld = b.at + uEyeSize * b.wide * vNormal * vec3(1) , vRest = position, vThick = 0.0;
#else
  Bent b = bent(position, normal, place, uBody);
  vWorld = b.at, vNormal = b.normal, vRest = position, vThick = place.y > 0.5 ? 0.09 * b.wide : 2.0 * abs(b.at.z - b.spine.z);
#endif
  vDye = b.dye, vWide = b.wide, vBag = b.bag;
  gl_Position = vec4((vWorld.xy - uView.xy) * uView.zw, -(vWorld.z + uDeep) * 0.02, 1.0);
}
