// A current: threads of light that lie along it from one side of the picture to the other, and under them one broad pale band. Its line is the same as `lineAt` in src/rules/currents.ts.
precision highp float;
uniform vec2 uSea;
uniform vec4 uView;
in vec4 eachPlace; // how high it lies, how far it swings, over what length, and where in that it is in the middle of the view
in vec4 eachLook; // from where to where, beside the middle of the view, the height at which it ends, and which way it runs
in vec4 eachDye; // how wide it is, how far beside its middle this thread lies (2: the band), a number of its own with 20 times how much there is of it before the point, and how far it has run
out vec2 vAt; // across it, and along it in units
out vec4 vLook;
out float vOwn;
void main() {
  float x = uView.z * 0.52 * (2.0 * float(gl_VertexID >> 1) / float(JOINTS - 1) - 1.0), side = float(gl_VertexID & 1) * 2.0 - 1.0;
  float left = eachLook.w > 0.0 ? eachLook.y - x : x - eachLook.x, line = eachPlace.x + eachPlace.y * sin(x / eachPlace.z + eachPlace.w);
  line += (eachLook.z - line) * smoothstep(3.0 * float(ENDS), 0.3 * float(ENDS), left);
  bool isBand = eachDye.y > 1.5;
  // Threads wander a little across it.
  float beside = isBand ? 0.0 : 0.42 * eachDye.x * (eachDye.y + 0.16 * sin(0.33 * x + 9.0 * fract(eachDye.z) + 0.4 * eachDye.w)), thick = isBand ? 0.5 * eachDye.x : max(0.07, 2.2 * uView.w / 900.0);
  float there = smoothstep(0.0, 0.5 * float(ENDS), x - eachLook.x) * smoothstep(0.0, 0.5 * float(ENDS), eachLook.y - x);
  vAt = vec2(side, eachLook.w * x - eachDye.w), vOwn = fract(eachDye.z), vLook = vec4(there * floor(eachDye.z) / 20.0, isBand ? 1.0 : 0.0, eachDye.y, 0.0);
  gl_Position = vec4(vec2(x, line - uView.y + beside + side * thick) * uSea, 0.0, 1.0);
}
