// A plain stand-in: clear in the middle, full at the edge, wet. The real jelly comes from src/looks.
precision highp float;
uniform vec3 uLight;
in vec3 vNormal, vRest;
in vec4 vPaint, vLook, vDye;
out vec4 colour;
void main() {
  vec3 n = normalize(vNormal);
  float face = clamp(n.z, 0.0, 1.0), edge = pow(1.0 - face, 2.0);
  float shine = pow(max(0.0, dot(n, normalize(vec3(-0.35, 0.75, 0.55)))), 60.0) + 0.35 * pow(max(0.0, dot(n, normalize(vec3(0.3, 0.8, 0.5)))), 9.0);
  if (vPaint.a < 0.5) { colour = vec4(pow(vPaint.rgb, vec3(2.2)) + 2.0 * shine, 1.0); return; }
  vec3 dye = pow(vDye.rgb, vec3(2.2));
  float through = 0.5 + 0.5 * dot(n, normalize(vec3(0.2, -0.8, 0.3)));
  vec3 light = dye * (0.65 + 0.75 * through) * uLight;
  float clear = vDye.a > 0.5 ? mix(0.34, 0.85, edge) : mix(0.72, 0.96, edge);
  light = mix(light, vec3(1.0, 0.60, 0.06) * 1.6, vLook.x * (0.15 + 0.85 * edge));
  clear *= 1.0 - 0.8 * clamp(vLook.z - 1.0, 0.0, 1.0);
  colour = vec4(light * clear + shine * 0.9, clear);
}
