precision highp float;
uniform vec2 uSea;
uniform float uTime; // seconds
uniform vec4 uGroundAt; // the last of it: how far all that stands on the ground is there in a new sea, 0 to 1
in vec4 eachPlace, eachLook;
out vec2 vAt;
out vec3 vOut;
out vec2 vSeed;
out float vBefore; // 1 for one of the place before
void main() {
  float grown = max(0.01, uGroundAt.w), u = float(gl_VertexID >> 1) / float(JOINTS - 1), side = float(gl_VertexID & 1) * 2.0 - 1.0, high = eachPlace.z * grown, m = eachLook.x, t = eachLook.y;
  // A soft line through its foot, its middle and its tip, and the further it bends the lower that lies.
  float a = 4.0 * m - t, b = 2.0 * t - 4.0 * m, x = a * u + b * u * u, slope = (a + 2.0 * b * u) / high, low = 1.0 / sqrt(1.0 + 0.55 * (t * t) / (high * high));
  x += 0.018 * high * sin(7.0 * u - 1.6 * uTime + 6.28 * eachLook.z) * u;
  vec2 along = normalize(vec2(slope, low)), across = vec2(along.y, -along.x);
  float wide = eachPlace.w * grown * (0.55 + 0.45 * sin(3.1416 * min(1.0, 0.15 + 0.9 * u))) * sqrt(max(0.0, 1.0 - pow(u, 6.0))) * (1.0 + 0.10 * sin(16.0 * u + 20.0 * eachLook.z));
  vAt = vec2(side, u), vOut = vec3(across, 0.0), vSeed = vec2(eachLook.z, mod(eachLook.w, 2.0)), vBefore = floor(0.5 * eachLook.w);
  gl_Position = vec4((eachPlace.xy + vec2(x, u * high * low) + across * side * wide) * uSea, 0.0, 1.0);
}
