import type { Source } from './engine';

const IS_MOBILE =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    /Android/i.test(navigator.userAgent));

const IMAGE_EXTS = new Set([
  'jpg', 'jpeg', 'jpe', 'jfif', 'png', 'webp', 'gif', 'bmp', 'avif',
  'heic', 'heif', 'hif', 'tif', 'tiff', 'svg', 'ico',
]);

const VIDEO_EXTS = new Set([
  'mp4', 'mov', 'm4v', 'webm', 'mkv', 'avi', 'ogv', 'ogg',
  '3gp', '3g2', 'mts', 'm2ts', 'ts', 'flv', 'wmv', 'asf',
  'mpeg', 'mpg', 'vob',
]);

export const FILE_ACCEPT = [
  'video/*',
  'image/*',
  ...[...IMAGE_EXTS, ...VIDEO_EXTS].map((ext) => `.${ext}`),
].join(',');

function extOf(file: File) {
  const parts = file.name.toLowerCase().split('.');
  return parts.length > 1 ? parts.pop()! : '';
}

export function isHeicFile(file: File) {
  const ext = extOf(file);
  const type = file.type.toLowerCase();
  return ext === 'heic' || ext === 'heif' || ext === 'hif' || type === 'image/heic' || type === 'image/heif';
}

export function isImageFile(file: File) {
  if (file.type.toLowerCase().startsWith('image/')) return true;
  return IMAGE_EXTS.has(extOf(file));
}

export function isVideoFile(file: File) {
  if (file.type.toLowerCase().startsWith('video/')) return true;
  return VIDEO_EXTS.has(extOf(file));
}

function sizeOf(src: Source) {
  if (src instanceof HTMLVideoElement) return { w: src.videoWidth, h: src.videoHeight };
  if (src instanceof HTMLImageElement) return { w: src.naturalWidth, h: src.naturalHeight };
  return { w: src.width, h: src.height };
}

function normalizeImageSize(src: Source): Source {
  const { w, h } = sizeOf(src);
  const maxDim = IS_MOBILE ? 1600 : 2400;
  if (!w || !h) throw new Error('Empty image');
  if (Math.max(w, h) <= maxDim && !(src instanceof HTMLImageElement)) return src;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(w * scale));
  out.height = Math.max(1, Math.round(h * scale));
  const ctx = out.getContext('2d');
  if (!ctx) return src;
  ctx.drawImage(src, 0, 0, out.width, out.height);
  if (typeof ImageBitmap !== 'undefined' && src instanceof ImageBitmap) {
    src.close();
  }
  return out;
}

function loadHtmlImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    const done = (ok: boolean, err?: Error) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      if (ok) resolve(img);
      else reject(err ?? new Error('Image decode failed'));
    };
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) done(true);
      else done(false, new Error('Image dimensions missing'));
    };
    img.onerror = () => done(false, new Error('Image decode failed'));
    img.src = url;
    if (typeof img.decode === 'function') {
      img.decode().then(
        () => {
          if (img.naturalWidth > 0 && img.naturalHeight > 0) done(true);
        },
        () => {},
      );
    }
  });
}

async function decodeBlobImage(blob: Blob): Promise<Source> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob);
      if (bmp.width > 0 && bmp.height > 0) {
        return normalizeImageSize(bmp);
      }
      bmp.close();
    } catch {}
  }
  const img = await loadHtmlImage(blob);
  return normalizeImageSize(img);
}

export async function loadImageSource(file: File, onStatus?: (msg: string) => void): Promise<Source> {
  try {
    return await decodeBlobImage(file);
  } catch (err) {
    if (!isHeicFile(file)) throw err;
  }

  onStatus?.('Converting HEIC photo…');
  const mod = await import('heic2any');
  const heic2any = mod.default;
  const converted = await heic2any({
    blob: file,
    toType: 'image/jpeg',
    quality: 0.92,
  });
  const blob = Array.isArray(converted) ? converted[0] : converted;
  if (!blob) throw new Error('HEIC conversion failed');
  return decodeBlobImage(blob);
}

export function prepareIosVideo(video: HTMLVideoElement) {
  video.defaultMuted = true;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
}

function waitVideoReady(video: HTMLVideoElement, url: string, timeoutMs = 8000): Promise<boolean> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (ok: boolean, err?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.onloadeddata = null;
      video.onloadedmetadata = null;
      video.oncanplay = null;
      video.onerror = null;
      if (ok) resolve(true);
      else reject(err ?? new Error('Video load failed'));
    };

    const check = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0 && video.readyState >= 1) {
        finish(true);
      }
    };

    const timer = window.setTimeout(() => {
      if (video.videoWidth > 0 && video.videoHeight > 0) finish(true);
      else finish(false, new Error('Video timeout'));
    }, timeoutMs);

    video.onloadedmetadata = check;
    video.onloadeddata = check;
    video.oncanplay = check;
    video.onerror = () => finish(false, new Error('Unsupported video'));

    prepareIosVideo(video);
    video.src = url;
    video.load();
  });
}

let ffmpegPromise: Promise<import('@ffmpeg/ffmpeg').FFmpeg> | null = null;

async function getFFmpeg(onStatus?: (msg: string) => void) {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
        import('@ffmpeg/ffmpeg'),
        import('@ffmpeg/util'),
      ]);
      const ff = new FFmpeg();
      const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.13.0/dist/esm';
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      ]);
      await ff.load({ coreURL, wasmURL });
      return ff;
    })().catch((err) => {
      ffmpegPromise = null;
      throw err;
    });
  }
  onStatus?.('Loading video converter…');
  return ffmpegPromise;
}

async function transcodeToMp4(file: File, onStatus?: (msg: string) => void): Promise<string> {
  const ext = extOf(file) || 'bin';
  const ff = await getFFmpeg(onStatus);
  const { fetchFile } = await import('@ffmpeg/util');

  const inputName = `in_${Date.now()}.${ext}`;
  const outputName = `out_${Date.now()}.mp4`;
  const onProgress = ({ progress }: { progress: number }) => {
    if (Number.isFinite(progress) && progress >= 0 && progress <= 1) {
      onStatus?.(`Converting ${ext.toUpperCase()}… ${Math.round(progress * 100)}%`);
    }
  };

  ff.on('progress', onProgress);
  try {
    onStatus?.(`Preparing ${ext.toUpperCase()}…`);
    await ff.writeFile(inputName, await fetchFile(file));

    const maxW = IS_MOBILE ? 720 : 960;
    const baseArgs = [
      '-fflags', '+genpts',
      '-i', inputName,
      '-vf', `scale='min(${maxW},iw)':-2`,
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '28',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
    ];

    let code = await ff.exec([...baseArgs, '-c:a', 'aac', '-b:a', '128k', outputName]);
    if (code !== 0) {
      try {
        await ff.deleteFile(outputName);
      } catch {}
      code = await ff.exec([...baseArgs, '-an', outputName]);
    }
    if (code !== 0) {
      throw new Error('Transcode failed');
    }

    const outData = await ff.readFile(outputName);
    if (!(outData instanceof Uint8Array) || outData.byteLength === 0) {
      throw new Error('Empty output');
    }
    const copy = new Uint8Array(outData.byteLength);
    copy.set(outData);
    const mp4Blob = new Blob([copy], { type: 'video/mp4' });
    return URL.createObjectURL(mp4Blob);
  } finally {
    ff.off('progress', onProgress);
    try {
      await ff.deleteFile(inputName);
    } catch {}
    try {
      await ff.deleteFile(outputName);
    } catch {}
  }
}

export async function loadVideoSource(
  file: File,
  video: HTMLVideoElement,
  onStatus?: (msg: string) => void,
): Promise<{ url: string; autoPlayed: boolean }> {
  const nativeUrl = URL.createObjectURL(file);
  try {
    await waitVideoReady(video, nativeUrl);
    let autoPlayed = true;
    try {
      await video.play();
    } catch {
      autoPlayed = false;
    }
    return { url: nativeUrl, autoPlayed };
  } catch {
    URL.revokeObjectURL(nativeUrl);
  }

  const convertedUrl = await transcodeToMp4(file, onStatus);
  try {
    await waitVideoReady(video, convertedUrl, 12000);
  } catch (err) {
    URL.revokeObjectURL(convertedUrl);
    throw err;
  }
  let autoPlayed = true;
  try {
    await video.play();
  } catch {
    autoPlayed = false;
  }
  return { url: convertedUrl, autoPlayed };
}
