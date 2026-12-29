import { vertex, fragment } from './shaders';
import { SETS, type SetName, type Settings } from './looks';

export type Source = HTMLVideoElement | HTMLCanvasElement | ImageBitmap;

function canvas2d(width: number, height: number) {
  const el = document.createElement('canvas');
  el.width = width; el.height = height;
  return [el, el.getContext('2d', { willReadFrequently: true })!] as const;
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function createEngine(out: HTMLCanvasElement) {
  const gl = out.getContext('webgl', { preserveDrawingBuffer: true });
  if (!gl) return null;
  const [small, ctx] = canvas2d(1, 1);
  const prog = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const unit of [0, 1]) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }
  const loc = (name: string) => gl.getUniformLocation(prog, name);
  gl.uniform1i(loc('img'), 0); gl.uniform1i(loc('atlas'), 1);
  const upload = (unit: number, el: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
  };

  let key = '', count = 0, lo = 0, hi = 1, tick = 0, lastMode = -1;

  function buildAtlas(name: SetName, w: number, h: number) {
    const style = (c: CanvasRenderingContext2D) => Object.assign(c, { font: `700 ${h}px "JetBrains Mono", monospace`, textAlign: 'center', textBaseline: 'middle', fillStyle: '#fff' });
    const [, m] = canvas2d(w, h); style(m);
    const chars = [...SETS[name]].map((char) => {
      m.clearRect(0, 0, w, h); m.fillText(char, w / 2, h / 2);
      const ink = m.getImageData(0, 0, w, h).data.reduce((s, v, i) => (i % 4 === 3 ? s + v : s), 0);
      return { char, ink };
    }).sort((a, b) => a.ink - b.ink);
    count = chars.length;
    const [sheet, x] = canvas2d(w * count, h); style(x);
    chars.forEach(({ char }, i) => {
      x.save(); x.beginPath(); x.rect(i * w, 0, w, h); x.clip();
      x.fillText(char, i * w + w / 2, h / 2); x.restore();
    });
    upload(1, sheet);
  }

  return {
    reset() { key = ''; },
    draw(src: Source, width: number, height: number, s: Settings, reveal: number) {
      const w = Math.max(5, Math.min(12, Math.round(1440 / s.cols))), h = 2 * Math.round(w / 1.2);
      const rows = Math.max(1, Math.round((s.cols * height * w) / (width * h)));
      const next = [s.cols, rows, s.set].join();
      const fresh = next !== key;
      if (fresh) {
        key = next;
        small.width = s.cols; small.height = rows; ctx.imageSmoothingQuality = 'high';
        out.width = s.cols * w; out.height = rows * h; gl.viewport(0, 0, out.width, out.height);
        buildAtlas(s.set, w, h);
      }
      ctx.globalAlpha = fresh ? 1 : 1 - s.smooth;
      ctx.drawImage(src, 0, 0, s.cols, rows);
      if (s.mode !== 2) { lo = 0; hi = 1; }
      else if (fresh || lastMode !== 2 || ++tick % 12 === 0) {
        const data = ctx.getImageData(0, 0, s.cols, rows).data, hist = new Uint32Array(256);
        for (let i = 0; i < data.length; i += 4) hist[(data[i] * 54 + data[i + 1] * 183 + data[i + 2] * 19) >> 8]++;
        const at = (p: number) => { let total = 0, i = 0; for (; i < 255; i++) { total += hist[i]; if (total >= p * s.cols * rows) break; } return i / 255; };
        lo = at(0.01); hi = at(0.99);
      }
      lastMode = s.mode;
      upload(0, small);
      gl.uniform2f(loc('grid'), s.cols, rows);
      const values = { n: count, lo, hi, con: s.con, bri: s.bri, sharp: s.sharp, mode: s.mode, inv: s.inv, rev: reveal };
      for (const [name, value] of Object.entries(values)) gl.uniform1f(loc(name), value);
      gl.uniform3fv(loc('ink'), rgb(s.ink)); gl.uniform3fv(loc('bg'), rgb(s.bg));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
