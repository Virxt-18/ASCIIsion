export function download(blob: Blob, name: string) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function record(canvas: HTMLCanvasElement, video: HTMLVideoElement | null, done: () => void) {
  const stream = canvas.captureStream(30);
  const source = video as (HTMLVideoElement & { captureStream?: () => MediaStream }) | null;
  source?.captureStream?.().getAudioTracks().forEach((track) => stream.addTrack(track));
  const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.onstop = () => {
    if (chunks.length) download(new Blob(chunks, { type: recorder.mimeType }), `asciision.${recorder.mimeType.includes('mp4') ? 'mp4' : 'webm'}`);
    done();
  };
  recorder.start();
  return recorder;
}
