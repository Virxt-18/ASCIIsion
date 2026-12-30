import { useEffect, useRef, useState } from 'react';
import { createEngine, type Source } from '../lib/engine';
import { record, saveCanvasPng } from '../lib/exporter';
import { drawHeart } from '../lib/heart';
import { LOOKS, DEFAULTS, type LookName, type Settings } from '../lib/looks';
import { isImageFile, isVideoFile, loadImageSource, loadVideoSource, prepareIosVideo } from '../lib/media';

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
  const [status, setStatus] = useState('');
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const r = useRef({
    settings: DEFAULTS,
    kind: 'demo' as Kind,
    image: null as Source | null,
    engine: null as ReturnType<typeof createEngine>,
    dirty: true,
    start: 0,
    reveal: -1,
    url: '',
  }).current;

  const update = (patch: Partial<Settings>) => {
    r.settings = { ...r.settings, ...patch };
    r.dirty = true;
    setSettings(r.settings);
  };
  const replay = () => {
    r.start = performance.now();
  };
  const pick = (name: LookName) => {
    setLook(name);
    update(LOOKS[name]);
    replay();
  };
  const customColor = (patch: Partial<Settings>) => {
    setLook(null);
    update(patch);
  };

  async function load(file?: File) {
    const video = videoRef.current;
    if (!file || !r.engine || !video) return;
    stopRecording();
    const prevKind = r.kind;
    r.kind = 'loading';
    setError('');
    setStatus('');
    video.pause();

    try {
      let next: Kind;
      if (isImageFile(file)) {
        next = 'image';
        const img = await loadImageSource(file, setStatus);
        if (r.image && typeof ImageBitmap !== 'undefined' && r.image instanceof ImageBitmap) {
          r.image.close();
        }
        r.image = img;
      } else if (isVideoFile(file)) {
        next = 'video';
        const { url, autoPlayed } = await loadVideoSource(file, video, setStatus);
        if (r.url && r.url !== url) URL.revokeObjectURL(r.url);
        r.url = url;
        setPlaying(autoPlayed);
      } else {
        try {
          next = 'image';
          const img = await loadImageSource(file, setStatus);
          if (r.image && typeof ImageBitmap !== 'undefined' && r.image instanceof ImageBitmap) {
            r.image.close();
          }
          r.image = img;
        } catch {
          next = 'video';
          const { url, autoPlayed } = await loadVideoSource(file, video, setStatus);
          if (r.url && r.url !== url) URL.revokeObjectURL(r.url);
          r.url = url;
          setPlaying(autoPlayed);
        }
      }

      const name: LookName = r.settings.mode === 2 ? 'Mono HD' : 'True color';
      update({ ...LOOKS[name], con: 1, bri: 0 });
      setLook(name);
      r.engine.reset();
      r.kind = next;
      r.dirty = true;
      setKind(next);
      setStatus('');
      replay();
    } catch {
      r.kind = prevKind === 'loading' ? 'demo' : prevKind;
      r.dirty = true;
      setKind(r.kind);
      setStatus('');
      setError('Could not open that file. Try another video or photo format.');
    }
  }

  useEffect(() => {
    const demo = Object.assign(document.createElement('canvas'), { width: 480, height: 560 });
    const video = videoRef.current!;
    prepareIosVideo(video);
    drawHeart(demo, 400);
    r.engine = createEngine(canvasRef.current!);
    if (!r.engine) {
      setError('Graphics rendering is unavailable in this browser.');
      return;
    }
    if (document.fonts?.load) {
      document.fonts
        .load('700 16px "JetBrains Mono"')
        .catch(() => {})
        .then(() => {
          r.engine?.reset();
          r.dirty = true;
        });
    }
    r.start = performance.now();
    let frame = 0;
    let lastTime = -1;
    const loop = (t: number) => {
      const reduced = still();
      const reveal = reduced ? 1 : Math.min(1, Math.max(0, (t - r.start) / 1800));
      if (reveal !== r.reveal) {
        r.reveal = reveal;
        r.dirty = true;
      }
      const draw = (src: Source, w: number, h: number) => r.engine!.draw(src, w, h, r.settings, reveal);
      if (r.kind === 'demo') {
        if (!reduced) drawHeart(demo, t);
        if (!reduced || r.dirty) draw(demo, 480, 560);
      } else if (r.kind === 'image' && r.image) {
        if (r.dirty) {
          const w = r.image instanceof HTMLImageElement ? r.image.naturalWidth : r.image.width;
          const h = r.image instanceof HTMLImageElement ? r.image.naturalHeight : r.image.height;
          if (w > 0 && h > 0) draw(r.image, w, h);
        }
      } else if (
        r.kind === 'video' &&
        video.readyState >= 1 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        (r.dirty || video.currentTime !== lastTime)
      ) {
        draw(video, video.videoWidth, video.videoHeight);
        lastTime = video.currentTime;
        if (seekRef.current && video.duration && Number.isFinite(video.duration)) {
          seekRef.current.value = String((lastTime / video.duration) * 1000);
        }
      }
      if (r.kind !== 'loading') r.dirty = recorderRef.current?.state === 'recording';
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    const over = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => {
      e.preventDefault();
      load(e.dataTransfer?.files[0]);
    };
    addEventListener('dragover', over);
    addEventListener('drop', drop);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('dragover', over);
      removeEventListener('drop', drop);
      if (r.url) URL.revokeObjectURL(r.url);
    };
  }, []);

  const togglePlay = () => {
    const v = videoRef.current!;
    if (v.paused) {
      v.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      v.pause();
      setPlaying(false);
    }
  };
  const toggleSound = () => {
    const nextMuted = !muted;
    const v = videoRef.current!;
    v.muted = nextMuted;
    if (!nextMuted) v.removeAttribute('muted');
    else v.setAttribute('muted', '');
    setMuted(nextMuted);
  };
  const seek = (value: number) => {
    const v = videoRef.current!;
    if (v.duration && Number.isFinite(v.duration)) {
      v.currentTime = (value / 1000) * v.duration;
      r.dirty = true;
    }
  };

  const savePicture = () => {
    const canvas = canvasRef.current;
    if (canvas) saveCanvasPng(canvas, 'asciision.png');
  };
  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  };

  async function saveVideo() {
    if (recorderRef.current?.state === 'recording') return stopRecording();
    const video = r.kind === 'video' ? videoRef.current! : null;
    let timer = 0;
    try {
      if (video) {
        video.pause();
        video.loop = false;
        video.currentTime = 0;
      }
      replay();
      recorderRef.current = record(canvasRef.current!, video, () => {
        clearTimeout(timer);
        setRecording(false);
        if (video) {
          video.onended = null;
          video.loop = true;
          video.play().catch(() => {});
        }
      });
      r.dirty = true;
      setRecording(true);
      if (video) {
        video.onended = stopRecording;
        await video.play();
      } else {
        timer = window.setTimeout(stopRecording, 4000);
      }
    } catch {
      stopRecording();
      setError('This browser cannot export video directly. Use Clean view to screen-record or try Chrome/Safari 18+.');
    }
  }

  return {
    recording,
    savePicture,
    saveVideo,
    canvasRef,
    videoRef,
    seekRef,
    settings,
    look,
    kind,
    error,
    status,
    playing,
    muted,
    setPlaying,
    update,
    pick,
    customColor,
    replay,
    load,
    togglePlay,
    toggleSound,
    seek,
  };
}
export type Player = ReturnType<typeof useAsciiPlayer>;
