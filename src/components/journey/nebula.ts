export const NEBULA_FRAG = `
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;     // 0..1
uniform float uScroll;   // page progress 0..1
uniform float uVel;      // smoothed scroll velocity, ~0..1

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.05;

  // domain warping: the nebula folds into itself, faster when scrolling fast
  vec2 q = vec2(fbm(p * 1.6 + t), fbm(p * 1.6 - t + 4.2));
  vec2 r = vec2(fbm(p * 2.0 + 3.0 * q + vec2(1.7, 9.2) + t * 1.5),
                fbm(p * 2.0 + 3.0 * q + vec2(8.3, 2.8) - t * 1.2));
  float n = fbm(p * 1.8 + (3.0 + uVel * 3.0) * r);

  // palette drifts from teal (top of page) through violet to rose (bottom)
  vec3 teal = vec3(0.10, 0.62, 0.58);
  vec3 violet = vec3(0.38, 0.24, 0.78);
  vec3 rose = vec3(0.72, 0.20, 0.45);
  vec3 tint = mix(mix(teal, violet, smoothstep(0.0, 0.55, uScroll)), rose, smoothstep(0.55, 1.0, uScroll));
  vec3 col = mix(vec3(0.02, 0.03, 0.06), tint, smoothstep(0.35, 0.95, n) * 0.55);
  col += tint * pow(length(r), 3.0) * 0.08;

  // cursor light
  vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float d = length(p - m);
  col += tint * 0.22 * exp(-d * d * 7.0);

  // faint perspective floor grid near the bottom, scrolling with the page
  float horizon = 0.18;
  if (uv.y < horizon + 0.25) {
    float z = 1.0 / max(horizon + 0.25 - uv.y, 0.02);
    vec2 g = vec2((uv.x - 0.5) * z * 2.0, z + uScroll * 40.0 + uTime * 0.3);
    vec2 gl = abs(fract(g) - 0.5) / fwidth(g);
    float line = 1.0 - min(min(gl.x, gl.y), 1.0);
    col += tint * line * 0.10 * smoothstep(horizon + 0.25, 0.0, uv.y);
  }

  // vignette + film grain
  col *= 1.0 - 0.55 * dot(uv - 0.5, uv - 0.5) * 2.0;
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.025;
  gl_FragColor = vec4(col, 1.0);
}
`;
