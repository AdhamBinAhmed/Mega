// app/components/webgl/mercury-shader.ts

export const vertex = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

// WebGL1-safe (no dFdx/dFdy extensions required): analytical finite-difference
// normals on a domain-warped liquid-mercury heightfield with brushed anisotropy,
// theme-reactive alloy colors, Kiln Volt grazing ridge speculars, and RTL-aware
// quiet zone (uRtl = 1.0 mirrors the quiet text zone to the right side).
export const fragment = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  varying vec2 vUv;

  uniform float uTime;      // seconds
  uniform float uScroll;    // 0..1 page progress
  uniform float uZone;      // 0..1 bench zone
  uniform float uQuality;   // 1.0 (mobile tier 1) or 2.0 (desktop tier 2)
  uniform float uRtl;       // 0.0 (LTR) or 1.0 (RTL)
  uniform float uTheme;     // 0.0 (Porcelain light) or 1.0 (Anode dark)
  uniform vec2  uRes;
  uniform vec2  uPointer;   // 0..1 smoothed
  uniform vec3  uBase;      // --canvas
  uniform vec3  uPlate;     // --plate
  uniform vec3  uAlloy;     // --seam
  uniform vec3  uSpecular;  // --ink (specular reflection tint)
  uniform vec3  uVolt;      // --volt (#B8F200)

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.53);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = mat2(0.8, 0.6, -0.6, 0.8) * p * 1.95;
      a *= 0.5;
      if (float(i) >= uQuality) break;
    }
    return v;
  }

  // Smooth liquid-mercury ribbon heightfield sharing precomputed domain warp q
  float heightFieldFast(vec2 p, vec2 ptr, vec2 q, float t, float scrollShift) {
    float dist = distance(p, ptr);
    float lens = exp(-dist * dist * 4.5) * 0.24;
    float ribbon = sin((p.x * 2.1 - p.y * 1.35) + q.x * 3.4 - t * 1.2 + scrollShift);
    float ripple = noise(p * 2.4 + q * 1.4);
    return ribbon * 0.44 + ripple * 0.56 + lens;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y - 0.5);
    vec2 ptr = vec2((uPointer.x - 0.5) * aspect, uPointer.y - 0.5);

    // Precompute domain warp once per fragment (total 2 FBM calls per pixel)
    float t = uTime * 0.14;
    float scrollShift = uScroll * 1.6 + uZone * 0.4;
    vec2 q = vec2(
      fbm(p * 1.15 + vec2(t, -scrollShift * 0.4)),
      fbm(p * 1.15 + vec2(-t * 0.7, scrollShift * 0.35 + 4.1))
    );

    // Finite-difference surface normal (WebGL1 compatible)
    float eps = 0.016;
    float h0 = heightFieldFast(p, ptr, q, t, scrollShift);
    float hx = heightFieldFast(p + vec2(eps, 0.0), ptr, q, t, scrollShift);
    float hy = heightFieldFast(p + vec2(0.0, eps), ptr, q, t, scrollShift);
    vec3 n = normalize(vec3((h0 - hx) / eps, (h0 - hy) / eps, 1.65));

    // Brushed metallic anisotropic micro-grain (static spatial ridges)
    float brushed = sin((vUv.y * 280.0 + vUv.x * 40.0) + h0 * 6.0) * 0.015;

    // Key studio light + grazing rim light
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 lightDir = normalize(vec3(0.45 + (ptr.x * 0.35), 0.65 - (ptr.y * 0.25), 0.9));
    vec3 halfVec = normalize(lightDir + viewDir);
    float diff = clamp(dot(n, lightDir), 0.0, 1.0);
    float spec = pow(clamp(dot(n, halfVec), 0.0, 1.0), 28.0);
    float fresnel = pow(1.0 - clamp(dot(n, viewDir), 0.0, 1.0), 3.2);

    // Quiet text-safe zone: keeps hero text legibility rock-solid on start side (mirrors in RTL)
    float xLogical = mix(vUv.x, 1.0 - vUv.x, uRtl);
    float quietMask = mix(smoothstep(0.18, 0.78, xLogical), 0.85, smoothstep(0.25, 0.75, uZone));

    // Metallic alloy shading
    vec3 col = mix(uBase, uPlate, smoothstep(0.15, 0.85, h0) * 0.75 * quietMask);
    col = mix(col, uAlloy, diff * 0.34 * quietMask);

    // Crisp liquid-mercury specular ribbon (subtle in light porcelain, sharp in dark anode)
    float specStrength = mix(0.22, 0.42, uTheme);
    col = mix(col, uSpecular, spec * specStrength * quietMask);

    // Razor-thin Kiln Volt grazing rim along sharpest liquid-metal crests only (<= 4% area)
    float voltCrest = smoothstep(0.74, 0.96, fresnel * spec * 2.4 + smoothstep(0.86, 0.98, spec) * 0.5);
    float voltStrength = mix(0.24, 0.52, uTheme);
    col = mix(col, uVolt, voltCrest * voltStrength * quietMask);

    col = clamp(col + brushed * quietMask, 0.0, 1.0);
    gl_FragColor = vec4(col, 1.0);
  }
`;
