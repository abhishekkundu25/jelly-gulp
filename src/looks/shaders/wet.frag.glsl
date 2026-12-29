in vec2 vAt;
out vec4 outColor;
uniform sampler2D uWet; // juice in the water as it is seen, at half the size, since all of it is smooth
void main() { outColor = textureLod(uWet, vAt / uView.zw + 0.5, 0.0); }
