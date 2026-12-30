export const vertex = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

export const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D img, atlas;
uniform vec2 grid;
uniform float n, lo, hi, con, bri, sharp, mode, inv, rev;
uniform vec3 ink, bg;
varying vec2 uv;
float L(vec2 p) {
  return dot(texture2D(img, clamp(p, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
}
float around(vec2 p, vec2 d) {
  return (L(p + vec2(d.x, 0.0)) + L(p - vec2(d.x, 0.0)) + L(p + vec2(0.0, d.y)) + L(p - vec2(0.0, d.y))) * 0.25;
}
void main() {
  vec2 g = uv * grid;
  vec2 cell = floor(g);
  vec2 f = fract(g);
  vec2 p = (cell + 0.5) / grid;
  vec2 d = 1.0 / grid;
  vec3 c = texture2D(img, clamp(p, 0.0, 1.0)).rgb;
  float l = L(p);
  l += sharp * (l - around(p, d));
  if (mode > 1.5) l += 0.6 * (l - around(p, 4.0 * d));
  l = clamp((clamp((l - lo) / max(hi - lo, 0.08), 0.0, 1.0) - 0.5) * con + 0.5 + bri, 0.0, 1.0);
  if (inv > 0.5) l = 1.0 - l;
  vec2 hc = mod(cell, 256.0);
  float h = fract(sin(dot(hc, vec2(12.9898, 78.233))) * 43758.5453);
  float t = rev * 1.5 - cell.y / max(grid.y, 1.0) * 0.8 - h * 0.35;
  float i = t < 0.35 ? floor(fract(h + rev * 7.0) * n) : floor(l * (n - 1.0) + 0.5);
  i = clamp(i, 0.0, max(n - 1.0, 0.0));
  vec2 auv = vec2(clamp((i + f.x) / max(n, 1.0), 0.0, 1.0), clamp(f.y, 0.0, 1.0));
  float a = texture2D(atlas, auv).a;
  float cmax = max(max(c.r, c.g), max(c.b, 0.08));
  vec3 fg = mode > 1.5 ? vec3(min(l * 1.3 + 0.1, 1.0)) : mode > 0.5 ? mix(c, c / cmax, 0.5) : ink;
  gl_FragColor = vec4(t < 0.0 ? bg : mix(bg, fg, a), 1.0);
}`;
