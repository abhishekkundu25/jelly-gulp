precision highp float;
in vec2 vAt;
in vec4 vLook;
in float vOwn;
out vec4 colour;
void main() {
  float a = abs(vAt.x);
  if (vLook.y > 0.5) {
    // The band: hardly more than a breath, with slow swells that run along.
    float swell = 0.55 + 0.45 * sin(0.55 * vAt.y + 1.3 * sin(0.21 * vAt.y));
    colour = vec4(mix(uHigh, uLight, 0.45), 1.0) * 0.36 * pow(max(1.0 - a * a, 0.0), 1.5) * swell * vLook.x;
    return;
  }
  // A thread: sparks with long tails, one behind the other.
  float far = vAt.y / 6.5 + 7.0 * vOwn, part = fract(far), spark = pow(part, 2.0) * smoothstep(1.0, 0.985, part), middle = 1.0 - 0.6 * abs(vLook.z);
  float much = (1.0 - a * a) * (0.34 + spark) * middle * vLook.x;
  colour = vec4(mix(uHigh, uLight, 0.75) * (0.75 + 0.5 * pow(part, 12.0)), 1.0) * clamp(0.95 * much, 0.0, 1.0);
}
