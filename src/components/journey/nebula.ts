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

  // the sky drifts from marigold dusk through plum to a rose dawn
  vec3 dusk = vec3(0.78, 0.36, 0.08);
  vec3 plum = vec3(0.42, 0.16, 0.66);
  vec3 dawn = vec3(0.80, 0.24, 0.36);
  vec3 tint = mix(mix(dusk, plum, smoothstep(0.0, 0.4, uScroll)), dawn, smoothstep(0.6, 1.0, uScroll));
  vec3 col = mix(vec3(0.045, 0.02, 0.08), tint, smoothstep(0.35, 0.95, n) * 0.5);
  col += tint * pow(length(r), 3.0) * 0.08;

  // cursor light
  vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float d = length(p - m);
  col += tint * 0.22 * exp(-d * d * 7.0);

  // city glow along the bottom
  col += mix(dusk, tint, 0.5) * 0.22 * exp(-uv.y * 4.5);

  // vignette + film grain
  col *= 1.0 - 0.55 * dot(uv - 0.5, uv - 0.5) * 2.0;
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.025;
  gl_FragColor = vec4(col, 1.0);
}
`;
