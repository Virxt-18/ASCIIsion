import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import anime from 'animejs';
import type { Player } from '../hooks/useAsciiPlayer';
import { useZoom } from '../hooks/useZoom';

export default function Stage({ player: p }: { player: Player }) {
  const [clean, setClean] = useState(false);
  const [bar, setBar] = useState(true);
  const { ref, view, zoom, reset } = useZoom(() => {
    if (clean) setBar((shown) => !shown);
  });
  const close = () => {
    setClean(false);
    setBar(true);
    reset();
  };

  const frameRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(reset, [p.kind]);

  useEffect(() => {
    if (!clean) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', esc);
      document.body.style.overflow = '';
    };
  }, [clean]);

  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tl = anime.timeline({ easing: 'easeOutExpo' });
    if (frameRef.current) {
      tl.add({
        targets: frameRef.current,
        opacity: [0, 1],
        scale: [0.975, 1],
        translateY: [20, 0],
        duration: 920,
        complete: () => {
          if (frameRef.current) frameRef.current.style.transform = '';
        },
      });
    }
    if (barRef.current) {
      tl.add(
        {
          targets: barRef.current.querySelectorAll('[data-ctrl]'),
          opacity: [0, 1],
          translateY: [8, 0],
          delay: anime.stagger(40),
          duration: 500,
          complete: () => {
            if (barRef.current) {
              barRef.current.querySelectorAll('[data-ctrl]').forEach((el) => {
                (el as HTMLElement).style.transform = '';
              });
            }
          },
        },
        '-=540',
      );
    }
    return () => tl.pause();
  }, []);

  useEffect(() => {
    if (clean && frameRef.current) {
      anime.remove(frameRef.current);
      frameRef.current.style.transform = '';
      frameRef.current.style.opacity = '';
    }
  }, [clean]);

  return (
    <section className="relative min-w-0">
      {!clean && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 -z-10 rounded-[30px] bg-gradient-to-b from-white/[0.045] via-transparent to-transparent blur-2xl"
        />
      )}

      <div
        className={
          clean
            ? 'fixed inset-0 z-50 flex flex-col bg-[var(--page)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]'
            : 'flex flex-col gap-3'
        }
      >
        <div
          ref={frameRef}
          className={
            clean
              ? 'relative flex min-h-0 flex-1 flex-col'
              : 'stage-shell bg-[var(--surface)]/70'
          }
        >
          {!clean && (
            <div className="flex h-9 items-center justify-between border-b border-white/[0.06] bg-white/[0.015] px-3.5">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2 w-2 rounded-full bg-white/[0.14]" />
                  <span className="h-2 w-2 rounded-full bg-white/[0.1]" />
                  <span className="h-2 w-2 rounded-full bg-white/[0.07]" />
                </span>
                <span className="font-mono-ui ml-1.5 text-[10.5px] tracking-[0.04em] text-white/40">
                  render.glsl
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {p.recording && (
                  <span className="font-mono-ui inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-red-300">
                    <span className="live-dot h-1.5 w-1.5 rounded-full bg-red-400" />
                    rec
                  </span>
                )}
                <span className="font-mono-ui tabular-nums text-[10px] tracking-[0.06em] text-white/35">
                  {p.settings.cols}cols · {p.settings.set.toLowerCase()}
                </span>
              </div>
            </div>
          )}

          <div
            ref={ref}
            style={{
              background: p.settings.bg,
              touchAction: clean || view.scale > 1 ? 'none' : 'pan-y',
            }}
            className={`relative flex select-none items-center justify-center overflow-hidden ${
              clean ? 'min-h-0 flex-1' : 'min-h-[340px] p-3.5 sm:p-4'
            } ${view.scale > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
          >
            {!clean && (
              <>
                <span aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-2.5 w-2.5 border-l border-t border-white/20" />
                <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 h-2.5 w-2.5 border-r border-t border-white/20" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-white/20" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-white/20" />
              </>
            )}

            <canvas
              ref={p.canvasRef}
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
              className={
                clean
                  ? 'absolute inset-0 h-full w-full object-contain'
                  : 'h-auto w-auto max-h-[72vh] max-w-full rounded-[8px]'
              }
            />
            <video
              ref={p.videoRef}
              loop
              muted
              autoPlay
              playsInline
              preload="auto"
              onPlay={() => p.setPlaying(true)}
              onPause={() => p.setPlaying(false)}
              className="pointer-events-none absolute h-px w-px opacity-[0.001]"
            />
          </div>
        </div>

        {clean && bar && (
          <button
            className="btn font-mono-ui absolute right-3 top-3 mt-[env(safe-area-inset-top)] bg-[#0b0b0f]/85 text-[12px] backdrop-blur-md"
            onClick={close}
          >
            ✕ Close
          </button>
        )}

        <div
          ref={barRef}
          className={`flex flex-col gap-2 ${clean ? 'bg-[var(--page)]/85 p-3 backdrop-blur-md' : ''} ${
            clean && !bar ? 'hidden' : ''
          }`}
        >
          {p.kind === 'video' && (
            <div
              data-ctrl
              className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)]/75 px-2 py-1.5 backdrop-blur-md"
            >
              <button
                className="btn fx-play !border-transparent !bg-white/[0.04] !px-3 !py-1 hover:!bg-white/[0.1]"
                disabled={p.recording}
                onClick={p.togglePlay}
              >
                {p.playing ? (
                  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16" rx="1" />
                    <rect x="14" y="4" width="4" height="16" rx="1" />
                  </svg>
                ) : (
                  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 4l15 8-15 8V4z" />
                  </svg>
                )}
                {p.playing ? 'Pause' : 'Play'}
              </button>

              <input
                ref={p.seekRef}
                aria-label="Seek"
                type="range"
                min={0}
                max={1000}
                defaultValue={0}
                disabled={p.recording}
                className="min-w-[80px] flex-1"
                onChange={(e) => p.seek(Number(e.target.value))}
              />

              <button
                className="btn fx-sound !border-transparent !bg-white/[0.04] !px-3 !py-1 hover:!bg-white/[0.1]"
                onClick={p.toggleSound}
              >
                {p.muted ? (
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <path d="M23 9l-6 6M17 9l6 6" />
                  </svg>
                ) : (
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                )}
                {p.muted ? 'Sound on' : 'Sound off'}
              </button>
            </div>
          )}

          <div className={`flex flex-wrap items-center gap-2 ${clean ? 'justify-center' : ''}`}>
            <div
              data-ctrl
              className="inline-flex items-center overflow-hidden rounded-full border border-[var(--line)] bg-white/[0.025] backdrop-blur-sm"
            >
              <button className="btn-seg fx-zoom-minus border-r border-white/[0.07]" aria-label="Zoom out" onClick={() => zoom(1 / 1.3)}>
                <span>−</span>
              </button>
              <button
                className="btn-seg fx-zoom-reset font-mono-ui min-w-[52px] tabular-nums border-r border-white/[0.07] text-[11px]"
                aria-label="Reset zoom"
                onClick={reset}
              >
                <span>{Math.round(view.scale * 100)}%</span>
              </button>
              <button className="btn-seg fx-zoom-plus" aria-label="Zoom in" onClick={() => zoom(1.3)}>
                <span>+</span>
              </button>
            </div>

            {!clean && (
              <button
                data-ctrl
                className="btn fx-expand"
                onClick={() => {
                  setClean(true);
                  reset();
                  p.replay();
                }}
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                </svg>
                Clean view
              </button>
            )}

            <button data-ctrl className="btn fx-spin" onClick={p.replay}>
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              Replay animation
            </button>

            <button data-ctrl className="btn fx-dip" onClick={p.savePicture}>
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="m7 10 5 5 5-5M12 15V3" />
              </svg>
              Save picture
            </button>

            <button
              data-ctrl
              className={`btn fx-record ${p.recording ? 'btn-recording' : 'border-white/20 bg-white/[0.06] text-white/95 hover:bg-white/[0.11]'}`}
              onClick={p.saveVideo}
            >
              {p.recording ? (
                <span className="live-dot h-2 w-2 rounded-full bg-red-400" aria-hidden="true" />
              ) : (
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="6" width="14" height="12" rx="2" />
                  <path d="m16 10 6-3v10l-6-3" />
                </svg>
              )}
              {p.recording ? 'Stop and save' : 'Export video'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
