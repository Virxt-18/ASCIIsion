import { useEffect, useRef, useState } from 'react';
import { createEngine, type Source } from '../lib/engine';
import { download, record } from '../lib/exporter';
import { drawHeart } from '../lib/heart';
import { DEFAULTS, LOOKS, type LookName, type Settings } from '../lib/looks';

export type Kind = 'demo' | 'loading' | 'image' | 'video';
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useAsciiPlayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const seekRef = useRef<HTMLInputElement>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [look, setLook] = useState<LookName | null>('True color');
  const [kind, setKind] = useState<Kind>('demo');
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const r = useRef({ settings: DEFAULTS, kind: 'demo' as Kind, image: null as ImageBitmap | null, engine: null as ReturnType<typeof createEngine>, dirty: true, start: 0, reveal: -1, url: '' }).current;

  const update = (patch: Partial<Settings>) => {
    r.settings = { ...r.settings, ...patch }; r.dirty = true;
    setSettings(r.settings);
  };
  const replay = () => { r.start = performance.now(); };
  const pick = (name: LookName) => { setLook(name); update(LOOKS[name]); replay(); };
  const customColor = (patch: Partial<Settings>) => { setLook(null); update(patch); };

  async function load(file?: File) {
    const video = videoRef.current!;
    if (!file || !r.engine) return;
    stopRecording(); r.kind = 'loading'; setError(''); video.pause();
    try {
      let next: Kind = 'image';
      if (file.type.startsWith('image/')) r.image = await createImageBitmap(file);
      else {
        next = 'video';
        URL.revokeObjectURL(r.url); r.url = URL.createObjectURL(file);
        const ready = new Promise((ok, fail) => { video.onloadeddata = ok; video.onerror = fail; });
        video.src = r.url; video.play().catch(() => setPlaying(false));
        await ready;
      }
      const name: LookName = r.settings.mode === 2 ? 'Mono HD' : 'True color';
      update({ ...LOOKS[name], con: 1, bri: 0 }); setLook(name);
      r.engine.reset(); r.kind = next; setKind(next); replay();
    } catch {
      r.kind = 'demo'; r.dirty = true; setKind('demo');
      setError('That file didn’t open. Try an MP4 (H.264), JPG or PNG.');
    }
  }

  useEffect(() => {
    const demo = Object.assign(document.createElement('canvas'), { width: 480, height: 560 });
    const video = videoRef.current!;
    video.muted = true;
    drawHeart(demo, 400);
    r.engine = createEngine(canvasRef.current!);
    if (!r.engine) { setError('WebGL is turned off in this browser.'); return; }
    document.fonts.load('700 16px "JetBrains Mono"').catch(() => {}).then(() => { r.engine?.reset(); r.dirty = true; });
    r.start = performance.now();
    let frame = 0, lastTime = -1;
    const loop = (t: number) => {
      const reduced = still();
      const reveal = reduced ? 1 : Math.min(1, Math.max(0, (t - r.start) / 1800));
      if (reveal !== r.reveal) { r.reveal = reveal; r.dirty = true; }
      const draw = (src: Source, w: number, h: number) => r.engine!.draw(src, w, h, r.settings, reveal);
      if (r.kind === 'demo') {
        if (!reduced) drawHeart(demo, t);
        if (!reduced || r.dirty) draw(demo, 480, 560);
      } else if (r.kind === 'image' && r.image) {
        if (r.dirty) draw(r.image, r.image.width, r.image.height);
      } else if (r.kind === 'video' && video.readyState >= 2 && (r.dirty || video.currentTime !== lastTime)) {
        draw(video, video.videoWidth, video.videoHeight);
        lastTime = video.currentTime;
        if (seekRef.current && video.duration) seekRef.current.value = String((lastTime / video.duration) * 1000);
      }
      if (r.kind !== 'loading') r.dirty = recorderRef.current?.state === 'recording';
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    const over = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => { e.preventDefault(); load(e.dataTransfer?.files[0]); };
    addEventListener('dragover', over); addEventListener('drop', drop);
    return () => { cancelAnimationFrame(frame); removeEventListener('dragover', over); removeEventListener('drop', drop); };
  }, []);

  const togglePlay = () => { const v = videoRef.current!; v.paused ? v.play() : v.pause(); };
  const toggleSound = () => { videoRef.current!.muted = !muted; setMuted(!muted); };
  const seek = (value: number) => { const v = videoRef.current!; v.currentTime = (value / 1000) * v.duration; };

  const savePicture = () => canvasRef.current!.toBlob((blob) => blob && download(blob, 'asciision.png'));
  const stopRecording = () => { if (recorderRef.current?.state === 'recording') recorderRef.current.stop(); };

  async function saveVideo() {
    if (recorderRef.current?.state === 'recording') return stopRecording();
    const video = r.kind === 'video' ? videoRef.current! : null;
    let timer = 0;
    try {
      if (video) { video.pause(); video.loop = false; video.currentTime = 0; }
      replay();
      recorderRef.current = record(canvasRef.current!, video, () => {
        clearTimeout(timer); setRecording(false);
        if (video) { video.onended = null; video.loop = true; video.play().catch(() => {}); }
      });
      r.dirty = true; setRecording(true);
      if (video) { video.onended = stopRecording; await video.play(); }
      else timer = window.setTimeout(stopRecording, 4000);
    } catch {
      stopRecording();
      setError('This browser couldn’t export video. Try the latest Chrome.');
    }
  }

  return { recording, savePicture, saveVideo, canvasRef, videoRef, seekRef, settings, look, kind, error, playing, muted, setPlaying, update, pick, customColor, replay, load, togglePlay, toggleSound, seek };
}
export type Player = ReturnType<typeof useAsciiPlayer>;
