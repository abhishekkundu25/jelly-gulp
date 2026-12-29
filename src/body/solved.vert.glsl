// Those that the solver moves, one after the other, with the same numbers for the fragment shader as many.vert.glsl gives.
precision highp float;
precision highp int;
uniform vec2 uSea;
uniform int uBody;
uniform vec4 uLook, uDye;
in vec3 position, normal;
in vec4 paint;
in vec2 place;
out vec3 vNormal, vRest;
out vec4 vPaint, vLook, vDye;
// How much jelly lies behind a point, in widths, how deep in the open mouth it is, and whether that is over somebody: then nothing is seen of it.
// `vOpen` goes to `smileAt` (smile.glsl).
out float vThick, vBag, vOpen;
out float vGlow;
flat out float vSock, vStrain, vBursts;
void main() {
  Bent b = bent(position, normal, place, uBody);
  vNormal = b.normal, vRest = position, vPaint = paint, vLook = uLook, vDye = vec4(b.dye, uDye.a);
  vThick = place.y > 0.5 ? 0.09 : 2.0 * abs(b.at.z - b.spine.z) / b.wide * (1.0 - 0.80 * max(b.covers, 0.0)), vThick = max(vThick, 0.34 * b.ring), vBag = b.bag, vGlow = b.glow + 0.35 * max(-b.covers, 0.0), vOpen = b.open, vStrain = b.strain, vBursts = b.bursts, vSock = b.isSock ? 1.0 : 0.0;
  gl_Position = vec4(b.at.xy * uSea, -b.at.z * uSea.y * 0.1, 1.0);
}
