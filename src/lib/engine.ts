import { vertex, fragment } from './shaders';
import { SETS, type SetName, type Settings } from './looks';

export type Source = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageBitmap;

const IS_MOBILE =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    /Android/i.test(navigator.userAgent));

function canvas2d(width: number, height: number) {
  const el = document.createElement('canvas');
  el.width = Math.max(1, width);
  el.height = Math.max(1, height);
  return [el, el.getContext('2d', { willReadFrequently: true })!] as const;
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function measureSortedChars(name: SetName, w: number, h: number) {
  const font = `700 ${h}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
  const style = (c: CanvasRenderingContext2D) =>
    Object.assign(c, { font, textAlign: 'center', textBaseline: 'middle', fillStyle: '#fff' });
  const [, m] = canvas2d(w, h);
  style(m);
  const chars = [...SETS[name]]
    .map((char) => {
      m.clearRect(0, 0, w, h);
      m.fillText(char, w / 2, h / 2);
      const data = m.getImageData(0, 0, w, h).data;
      let ink = 0;
      for (let i = 3; i < data.length; i += 4) ink += data[i];
      return { char, ink };
    })
    .sort((a, b) => a.ink - b.ink);
  return { chars, style };
}

function computeCellSize(cols: number, width: number, height: number, maxOutSide: number) {
  const baseW = Math.max(5, Math.min(12, Math.round((IS_MOBILE ? 1080 : 1440) / cols)));
  let w = baseW;
  let h = Math.max(6, 2 * Math.round(w / 1.2));
  let rows = Math.max(1, Math.round((cols * height * w) / (width * h)));
  if (cols * w > maxOutSide || rows * h > maxOutSide) {
    const scale = Math.min(maxOutSide / (cols * w), maxOutSide / (rows * h));
    w = Math.max(4, Math.floor(w * scale));
    h = Math.max(6, 2 * Math.max(3, Math.floor((h * scale) / 2)));
    rows = Math.max(1, Math.round((cols * height * w) / (width * h)));
  }
  return { w, h, rows };
}

function computeLevels(data: Uint8ClampedArray, total: number) {
  const hist = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    hist[(data[i] * 54 + data[i + 1] * 183 + data[i + 2] * 19) >> 8]++;
  }
  const at = (p: number) => {
    let sum = 0;
    let i = 0;
    for (; i < 255; i++) {
      sum += hist[i];
      if (sum >= p * total) break;
    }
    return i / 255;
  };
  return { lo: at(0.01), hi: at(0.99) };
}

function create2dFallback(out: HTMLCanvasElement) {
  const outCtx = out.getContext('2d');
  if (!outCtx) return null;
  const [small, ctx] = canvas2d(1, 1);
  let key = '';
  let sortedChars: string[] = [];
  let lo = 0;
  let hi = 1;
  let tick = 0;
  let lastMode = -1;
  let cellW = 8;
  let cellH = 14;
  let rows = 1;
  let font = '700 14px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  const maxSide = IS_MOBILE ? 1280 : 1920;

  return {
    reset() {
      key = '';
    },
    draw(src: Source, width: number, height: number, s: Settings, reveal: number) {
      if (!width || !height || !Number.isFinite(width) || !Number.isFinite(height)) return;
      const cols = Math.max(16, Math.round(s.cols));
      const sized = computeCellSize(cols, width, height, maxSide);
      const next = [cols, sized.rows, s.set].join();
      const fresh = next !== key;
      if (fresh) {
        key = next;
        cellW = sized.w;
        cellH = sized.h;
        rows = sized.rows;
        small.width = cols;
        small.height = rows;
        try {
          ctx.imageSmoothingQuality = 'high';
        } catch {}
        out.width = cols * cellW;
        out.height = rows * cellH;
        const measured = measureSortedChars(s.set, cellW, cellH);
        sortedChars = measured.chars.map((item) => item.char);
        font = `700 ${cellH}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
      }
      ctx.globalAlpha = fresh ? 1 : 1 - s.smooth;
      try {
        ctx.drawImage(src, 0, 0, cols, rows);
      } catch {
        return;
      }
      const img = ctx.getImageData(0, 0, cols, rows).data;
      if (s.mode !== 2) {
        lo = 0;
        hi = 1;
      } else if (fresh || lastMode !== 2 || ++tick % 12 === 0) {
        const levels = computeLevels(img, cols * rows);
        lo = levels.lo;
        hi = levels.hi;
      }
      lastMode = s.mode;

      outCtx.fillStyle = s.bg;
      outCtx.fillRect(0, 0, out.width, out.height);
      outCtx.font = font;
      outCtx.textAlign = 'center';
      outCtx.textBaseline = 'middle';

      const n = sortedChars.length;
      const range = Math.max(hi - lo, 0.08);
      const luma = (x: number, y: number) => {
        const cx = x < 0 ? 0 : x >= cols ? cols - 1 : x;
        const cy = y < 0 ? 0 : y >= rows ? rows - 1 : y;
        const k = (cy * cols + cx) * 4;
        return (0.2126 * img[k] + 0.7152 * img[k + 1] + 0.0722 * img[k + 2]) / 255;
      };

      for (let y = 0; y < rows; y++) {
        const py = y * cellH + cellH / 2;
        for (let x = 0; x < cols; x++) {
          const hcX = x % 256;
          const hcY = y % 256;
          const raw = Math.sin(hcX * 12.9898 + hcY * 78.233) * 43758.5453;
          const h = raw - Math.floor(raw);
          const t = reveal * 1.5 - (y / Math.max(rows, 1)) * 0.8 - h * 0.35;
          if (t < 0) continue;

          let l = luma(x, y);
          const around = (luma(x + 1, y) + luma(x - 1, y) + luma(x, y + 1) + luma(x, y - 1)) * 0.25;
          l += s.sharp * (l - around);
          if (s.mode > 1.5) {
            const wide = (luma(x + 4, y) + luma(x - 4, y) + luma(x, y + 4) + luma(x, y - 4)) * 0.25;
            l += 0.6 * (l - wide);
          }
          l = clamp01((clamp01((l - lo) / range) - 0.5) * s.con + 0.5 + s.bri);
          if (s.inv > 0.5) l = 1 - l;

          const idx =
            t < 0.35
              ? Math.floor(((h + reveal * 7) % 1) * n)
              : Math.min(n - 1, Math.max(0, Math.floor(l * (n - 1) + 0.5)));
          const ch = sortedChars[idx];
          if (ch === ' ') continue;

          if (s.mode > 1.5) {
            const v = Math.round(Math.min(l * 1.3 + 0.1, 1) * 255);
            outCtx.fillStyle = `rgb(${v},${v},${v})`;
          } else if (s.mode > 0.5) {
            const k = (y * cols + x) * 4;
            const r = img[k] / 255;
            const g = img[k + 1] / 255;
            const b = img[k + 2] / 255;
            const cm = Math.max(r, g, b, 0.08);
            const rr = Math.round((r + r / cm) * 0.5 * 255);
            const gg = Math.round((g + g / cm) * 0.5 * 255);
            const bb = Math.round((b + b / cm) * 0.5 * 255);
            outCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
          } else {
            outCtx.fillStyle = s.ink;
          }
          outCtx.fillText(ch, x * cellW + cellW / 2, py);
        }
      }
    },
  };
}

function createWebGLEngine(out: HTMLCanvasElement) {
  const opts: WebGLContextAttributes = {
    preserveDrawingBuffer: true,
    alpha: false,
    antialias: false,
    powerPreference: 'default',
  };
  const gl =
    (out.getContext('webgl', opts) as WebGLRenderingContext | null) ||
    (out.getContext('experimental-webgl', opts) as WebGLRenderingContext | null);
  if (!gl) return null;

  const prog = gl.createProgram();
  if (!prog) return null;

  const shaders: WebGLShader[] = [];
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    gl.attachShader(prog, shader);
    shaders.push(shader);
  }

  gl.bindAttribLocation(prog, 0, 'p');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    shaders.forEach((sh) => gl.deleteShader(sh));
    gl.deleteProgram(prog);
    return null;
  }

  gl.useProgram(prog);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const attrib = gl.getAttribLocation(prog, 'p');
  const attrLoc = attrib >= 0 ? attrib : 0;
  gl.enableVertexAttribArray(attrLoc);
  gl.vertexAttribPointer(attrLoc, 2, gl.FLOAT, false, 0, 0);

  for (const unit of [0, 1]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }

  const loc = (name: string) => gl.getUniformLocation(prog, name);
  const uGrid = loc('grid');
  const uInk = loc('ink');
  const uBg = loc('bg');
  const uMap = {
    n: loc('n'),
    lo: loc('lo'),
    hi: loc('hi'),
    con: loc('con'),
    bri: loc('bri'),
    sharp: loc('sharp'),
    mode: loc('mode'),
    inv: loc('inv'),
    rev: loc('rev'),
  };
  gl.uniform1i(loc('img'), 0);
  gl.uniform1i(loc('atlas'), 1);

  const maxTex = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 2048;
  const maxSide = Math.min(maxTex, IS_MOBILE ? 1440 : 1920);
  const [small, ctx] = canvas2d(1, 1);

  const upload = (unit: number, el: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
  };

  let lost = false;
  let key = '';
  let count = 0;
  let rows = 1;
  let lo = 0;
  let hi = 1;
  let tick = 0;
  let lastMode = -1;

  out.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  out.addEventListener('webglcontextrestored', () => {
    lost = false;
    key = '';
  });

  function buildAtlas(name: SetName, w: number, h: number) {
    const measured = measureSortedChars(name, w, h);
    count = measured.chars.length;
    const sheetW = w * count;
    const useW = sheetW > maxTex ? Math.max(1, Math.floor(maxTex / count)) : w;
    const [sheet, x] = canvas2d(useW * count, h);
    measured.style(x);
    measured.chars.forEach(({ char }, i) => {
      x.save();
      x.beginPath();
      x.rect(i * useW, 0, useW, h);
      x.clip();
      x.fillText(char, i * useW + useW / 2, h / 2);
      x.restore();
    });
    upload(1, sheet);
  }

  return {
    reset() {
      key = '';
    },
    draw(src: Source, width: number, height: number, s: Settings, reveal: number) {
      if (lost || gl.isContextLost() || !width || !height || !Number.isFinite(width) || !Number.isFinite(height)) return;
      const cols = Math.max(16, Math.round(s.cols));
      const sized = computeCellSize(cols, width, height, maxSide);
      const next = [cols, sized.rows, s.set].join();
      const fresh = next !== key;
      if (fresh) {
        key = next;
        rows = sized.rows;
        small.width = cols;
        small.height = rows;
        try {
          ctx.imageSmoothingQuality = 'high';
        } catch {}
        out.width = cols * sized.w;
        out.height = rows * sized.h;
        gl.viewport(0, 0, out.width, out.height);
        buildAtlas(s.set, sized.w, sized.h);
      }
      ctx.globalAlpha = fresh ? 1 : 1 - s.smooth;
      try {
        ctx.drawImage(src, 0, 0, cols, rows);
      } catch {
        return;
      }
      if (s.mode !== 2) {
        lo = 0;
        hi = 1;
      } else if (fresh || lastMode !== 2 || ++tick % 12 === 0) {
        const data = ctx.getImageData(0, 0, cols, rows).data;
        const levels = computeLevels(data, cols * rows);
        lo = levels.lo;
        hi = levels.hi;
      }
      lastMode = s.mode;
      upload(0, small);
      gl.useProgram(prog);
      gl.uniform2f(uGrid, cols, rows);
      gl.uniform1f(uMap.n, count);
      gl.uniform1f(uMap.lo, lo);
      gl.uniform1f(uMap.hi, hi);
      gl.uniform1f(uMap.con, s.con);
      gl.uniform1f(uMap.bri, s.bri);
      gl.uniform1f(uMap.sharp, s.sharp);
      gl.uniform1f(uMap.mode, s.mode);
      gl.uniform1f(uMap.inv, s.inv);
      gl.uniform1f(uMap.rev, reveal);
      gl.uniform3fv(uInk, rgb(s.ink));
      gl.uniform3fv(uBg, rgb(s.bg));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function probeWebGL() {
  const probe = document.createElement('canvas');
  probe.width = 1;
  probe.height = 1;
  const opts: WebGLContextAttributes = { preserveDrawingBuffer: true, alpha: false, antialias: false };
  const gl =
    (probe.getContext('webgl', opts) as WebGLRenderingContext | null) ||
    (probe.getContext('experimental-webgl', opts) as WebGLRenderingContext | null);
  if (!gl) return false;
  const prog = gl.createProgram();
  if (!prog) return false;
  const compiled: WebGLShader[] = [];
  let ok = true;
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const sh = gl.createShader(type);
    if (!sh) {
      ok = false;
      break;
    }
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      ok = false;
      break;
    }
    gl.attachShader(prog, sh);
    compiled.push(sh);
  }
  if (ok) {
    gl.bindAttribLocation(prog, 0, 'p');
    gl.linkProgram(prog);
    ok = Boolean(gl.getProgramParameter(prog, gl.LINK_STATUS));
  }
  compiled.forEach((sh) => gl.deleteShader(sh));
  gl.deleteProgram(prog);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return ok;
}

export function createEngine(out: HTMLCanvasElement) {
  if (probeWebGL()) {
    const glEngine = createWebGLEngine(out);
    if (glEngine) return glEngine;
  }
  return create2dFallback(out);
}
