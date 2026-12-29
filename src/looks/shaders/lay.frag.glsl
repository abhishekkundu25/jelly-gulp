in vec2 vAt;
out vec4 outColor;
uniform sampler2D uRays;
void main() { outColor = vec4(textureLod(uRays, vAt / uView.zw + 0.5, 0.0).rgb, 0.0); }
