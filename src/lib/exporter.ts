const IS_MOBILE =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    /Android/i.test(navigator.userAgent));

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), {
    href: url,
    download: name,
    rel: 'noopener',
  });
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function saveCanvasPng(canvas: HTMLCanvasElement, name: string) {
  if (canvas.toBlob) {
    canvas.toBlob((blob) => {
      if (blob) {
        download(blob, name);
        return;
      }
      const dataUrl = canvas.toDataURL('image/png');
      fetch(dataUrl)
        .then((res) => res.blob())
        .then((b) => download(b, name))
        .catch(() => {});
    }, 'image/png');
    return;
  }
  const dataUrl = canvas.toDataURL('image/png');
  fetch(dataUrl)
    .then((res) => res.blob())
    .then((b) => download(b, name))
    .catch(() => {});
}

export function record(canvas: HTMLCanvasElement, video: HTMLVideoElement | null, done: () => void) {
  if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    throw new Error('Recording unsupported');
  }
  const stream = canvas.captureStream(30);
  const source = video as (HTMLVideoElement & { captureStream?: () => MediaStream }) | null;
  try {
    source?.captureStream?.().getAudioTracks().forEach((track) => stream.addTrack(track));
  } catch {}

  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const type =
    typeof MediaRecorder.isTypeSupported === 'function'
      ? candidates.find((t) => MediaRecorder.isTypeSupported(t))
      : undefined;

  const bitrate = IS_MOBILE ? 6_000_000 : 12_000_000;
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(
      stream,
      type ? { mimeType: type, videoBitsPerSecond: bitrate } : { videoBitsPerSecond: bitrate },
    );
  } catch {
    recorder = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
  }

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  recorder.onstop = () => {
    if (chunks.length) {
      const mime = recorder.mimeType || type || 'video/webm';
      download(new Blob(chunks, { type: mime }), `asciision.${mime.includes('mp4') ? 'mp4' : 'webm'}`);
    }
    stream.getTracks().forEach((t) => {
      if (t.kind === 'video') t.stop();
    });
    done();
  };
  recorder.start(250);
  return recorder;
}
