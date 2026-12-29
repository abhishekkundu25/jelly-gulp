// The skin of somebody that is about to burst: a net of cracks with light in them, that grows as the `strain` does, from 0 to 1, and runs wide
// open as it `bursts`. x is how much light comes out at a place of the shape, y is below 0 where there is no skin any more.
vec3 cellOf(vec3 c) { c = fract(c * vec3(0.1031, 0.1030, 0.0973)); c += dot(c, c.yxz + 33.33); return fract((c.xxy + c.yxx) * c.zyx); }
void nearer(vec3 cell, vec3 at, inout float one, inout float two, inout vec3 mine, vec3 c) {
  vec3 o = c + cellOf(cell + c) - at;
  float d = dot(o, o);
  if (d < one) two = one, one = d, mine = cell + c;
  else two = min(two, d);
}
vec2 cracksAt(vec3 rest, float strain, float bursts) {
  if (strain < 0.02 && bursts <= 0.0) return vec2(0.0, 1.0);
  vec3 p = rest * vec3(2.9, 3.3, 3.3) + 7.0, cell = floor(p), at = p - cell;
  float one = 9.0, two = 9.0;
  vec3 mine = vec3(0.0), side = mix(vec3(-1.0), vec3(1.0), step(0.5, at)), away = 0.5 + abs(at - 0.5);
  // Nobody sees on a shard that flies whether its edge is quite right.
  float nearest = min(away.x, min(away.y, away.z)) * (bursts > 0.0 ? 1.35 : 1.0);
  // First the eight cells around the corner that is nearest. Then those on the other side of it, but of each side only if any may be nearer than two that are known.
  for (int i = 0; i < 8; i++) nearer(cell, at, one, two, mine, side * vec3(i & 1, (i >> 1) & 1, i >> 2));
  if (bursts <= 0.0 || max(sqrt(two) - sqrt(one), sqrt(one) - nearest) >= 0.80 * bursts) {
    vec3 off = away * away + (nearest * nearest < two ? 0.0 : 9.0);
    if (off.x < two) for (int k = 0; k < 9; k++) nearer(cell, at, one, two, mine, side * vec3(-1, k % 3 - 1, k / 3 - 1));
    if (off.y < two) for (int k = 0; k < 6; k++) nearer(cell, at, one, two, mine, side * vec3(k & 1, -1, k / 2 - 1));
    if (off.z < two) for (int k = 0; k < 4; k++) nearer(cell, at, one, two, mine, side * vec3(k & 1, k >> 1, -1));
  } else return vec2(0.0, -1.0); // However near those may be, here is no skin any more: most of a shard is known to be gone by now.
  float edge = sqrt(two) - sqrt(one), own = cellOf(mine + 5.0).x;
  // First here and there, then everywhere.
  float much = clamp(1.7 * strain - 0.75 * own, 0.0, 1.0), wide = 0.055 * much;
  float light = much * (smoothstep(wide + 0.02, 0.2 * wide, edge) + 0.42 * exp(-edge / (0.03 + 0.09 * much)));
  return vec2(light * (1.0 - bursts), bursts > 0.0 ? edge - 1.15 * bursts * (0.7 + 0.6 * own) : 1.0);
}
