// The line of a closed mouth on each side of the nose, 0 to 1. `rest` is the place on the shape, `nose` how far that reaches ahead, `open` how far
// the mouth is open: then there is none.
float smileAt(vec3 rest, float nose, float open) {
  float back = nose - rest.x, high = -0.115 + 3.6 * (back - 0.035) * (back - 0.035), wide = 0.013 * smoothstep(0.24, 0.14, back);
  return smoothstep(wide + 0.010, wide, abs(rest.y - high)) * step(back, 0.24) * smoothstep(0.05, 0.12, abs(rest.z)) * smoothstep(0.25, 0.0, open);
}
