import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import anime from 'animejs';
import Title from './components/Title';
import Controls from './components/Controls';
import Stage from './components/Stage';
import Socials, { GithubIcon } from './components/Socials';
import { SITE } from './config/site';
import { useAsciiPlayer } from './hooks/useAsciiPlayer';
import { FILE_ACCEPT } from './lib/media';

const STEPS = [
  ['Shrink', 'shrink()', 'Each frame is scaled down until one pixel stands for one character.'],
  ['Measure', 'measure()', 'Brightness decides which character fits. Dense ones like @ carry the light.'],
  ['Paint', 'paint()', 'Your graphics chip draws every character at once, so motion stays fluid.'],
];

function AsciiHeartGlyph({ className = 'h-[14px] w-[16px]' }: { className?: string }) {
  return (
    <svg className={className} viewBox="12 17 40 35" fill="currentColor" aria-hidden="true">
      <rect x="16" y="18" width="5" height="5" rx="1.2" opacity="0.6" />
      <rect x="23" y="18" width="5" height="5" rx="1.2" opacity="0.95" />
      <rect x="36" y="18" width="5" height="5" rx="1.2" opacity="0.95" />
      <rect x="43" y="18" width="5" height="5" rx="1.2" opacity="0.6" />
      <rect x="13" y="25" width="5" height="5" rx="1.2" opacity="0.7" />
      <rect x="20" y="25" width="5" height="5" rx="1.2" />
      <rect x="27" y="25" width="5" height="5" rx="1.2" opacity="0.9" />
      <rect x="32" y="25" width="5" height="5" rx="1.2" opacity="0.9" />
      <rect x="39" y="25" width="5" height="5" rx="1.2" />
      <rect x="46" y="25" width="5" height="5" rx="1.2" opacity="0.7" />
      <rect x="16" y="32" width="5" height="5" rx="1.2" opacity="0.8" />
      <rect x="23" y="32" width="5" height="5" rx="1.2" />
      <rect x="30" y="32" width="4" height="5" rx="1.2" opacity="0.92" />
      <rect x="36" y="32" width="5" height="5" rx="1.2" />
      <rect x="43" y="32" width="5" height="5" rx="1.2" opacity="0.8" />
      <rect x="22" y="39" width="5" height="5" rx="1.2" opacity="0.85" />
      <rect x="29.5" y="39" width="5" height="5" rx="1.2" />
      <rect x="37" y="39" width="5" height="5" rx="1.2" opacity="0.85" />
      <rect x="29.5" y="46" width="5" height="5" rx="1.2" opacity="0.95" />
    </svg>
  );
}

export default function App() {
  const player = useAsciiPlayer();
  const navRef = useRef<HTMLElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLElement>(null);
  const toastTimer = useRef<number>();
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState('');

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setNotice(''), 2200);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  useEffect(() => {
    let depth = 0;
    const enter = () => { depth += 1; setDragging(true); };
    const leave = () => { depth = Math.max(0, depth - 1); if (depth === 0) setDragging(false); };
    const drop = () => { depth = 0; setDragging(false); };
    addEventListener('dragenter', enter);
    addEventListener('dragleave', leave);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragenter', enter);
      removeEventListener('dragleave', leave);
      removeEventListener('drop', drop);
    };
  }, []);

  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tl = anime.timeline({ easing: 'easeOutExpo' });
    if (navRef.current) {
      tl.add({
        targets: navRef.current,
        translateY: [-10, 0],
        opacity: [0, 1],
        duration: 650,
      });
    }
    if (heroCopyRef.current) {
      const items = heroCopyRef.current.querySelectorAll('[data-reveal]');
      tl.add(
        {
          targets: items,
          translateY: [16, 0],
          opacity: [0, 1],
          delay: anime.stagger(80),
          duration: 750,
          complete: () => {
            items.forEach((el) => { (el as HTMLElement).style.transform = ''; });
          },
        },
        '-=420',
      );
    }
    return () => tl.pause();
  }, []);

  useEffect(() => {
    const el = stepsRef.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = el.querySelectorAll('[data-step]');
    const rules = el.querySelectorAll('[data-rule]');
    anime.set(cards, { opacity: 0, translateY: 24 });
    anime.set(rules, { scaleX: 0, transformOrigin: '0% 50%' });

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        anime({
          targets: rules,
          scaleX: [0, 1],
          duration: 900,
          delay: anime.stagger(120),
          easing: 'easeOutExpo',
        });
        anime({
          targets: cards,
          opacity: [0, 1],
          translateY: [24, 0],
          duration: 850,
          delay: anime.stagger(120, { start: 80 }),
          easing: 'easeOutExpo',
        });
        observer.disconnect();
      },
      { threshold: 0.14 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative min-h-screen">
      <div aria-hidden="true" className="ambient-bg" />
      <div aria-hidden="true" className="ambient-grid" />
      <div aria-hidden="true" className="ambient-grain" />

      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-3 z-40 flex items-center justify-center rounded-3xl border border-dashed border-white/40 bg-black/35 backdrop-blur-[2px] transition-opacity duration-200 ${
          dragging ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span className="font-mono-ui rounded-full border border-white/25 bg-[#0b0b0f]/90 px-4 py-2 text-[12px] tracking-[0.06em] text-white/90">
          drop file → load()
        </span>
      </div>

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 transition-all duration-200 sm:left-auto sm:right-6 sm:translate-x-0 ${
          notice ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        <span className="font-mono-ui block whitespace-nowrap rounded-full border border-white/20 bg-[#0b0b0f]/95 px-4 py-2 text-[11.5px] text-white/85 shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
          {notice}
        </span>
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <nav
          ref={navRef}
          className="flex items-center justify-between gap-4 border-b border-white/[0.06] py-5"
        >
          <div className="flex select-none items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.03] transition-colors duration-200 hover:border-white/30">
              <img src="/favicon.svg" alt="" className="h-5 w-5 rounded-[4px]" />
            </span>
            <b className="text-[16px] font-semibold tracking-[-0.025em] text-white/95">
              {SITE.name}
            </b>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <a
              href="#how"
              className="fx-underline inline-flex select-none items-center gap-1.5 text-[13px] text-[var(--muted)] transition-colors hover:text-white"
            >
              <span className="relative">
                How it works
                <span aria-hidden="true" className="fx-underline-bar" />
              </span>
              <svg
                className="fx-down h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 5v14M6 13l6 6 6-6" />
              </svg>
            </a>

            {SITE.sourceUrl ? (
              <a
                href={SITE.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="fx-bracket inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/[0.025] px-3 py-1.5 text-[12px] font-medium text-white/80"
              >
                <GithubIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Source</span>
                <svg className="fx-arrow h-3 w-3 text-white/45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7M8 7h9v9" />
                </svg>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => showNotice('// source repo coming soon')}
                className="fx-bracket inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/[0.025] px-3 py-1.5 text-[12px] font-medium text-white/75"
                aria-label="Source code repository coming soon"
              >
                <GithubIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Source</span>
              </button>
            )}
          </div>
        </nav>

        <main className="grid items-start gap-10 pt-8 md:grid-cols-[1fr_1.12fr] md:gap-12 md:pt-14">
          <section ref={heroCopyRef}>
            <div
              data-reveal
              className="mb-5 inline-flex select-none items-center gap-2 rounded-full border border-[var(--line)] bg-white/[0.025] px-3 py-1"
            >
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-white/85" />
              <span className="font-mono-ui text-[10px] tracking-[0.1em] text-white/60">
                webgl.shader · on-device
              </span>
            </div>

            <Title text="Your video, typed out." />

            <p
              data-reveal
              className="mt-5 max-w-md text-[17px] leading-[1.6] text-[var(--muted)]"
            >
              Drop in a clip of your favourite person and watch every frame turn into letters. It stays on your device.
            </p>

            <div data-reveal className="mt-7 flex flex-wrap items-center gap-4">
              <label className="cta-pill select-none">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4M7 9l5-5 5 5" />
                  <path d="M20 16v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3" />
                </svg>
                Choose a video or photo
                <input
                  type="file"
                  accept={FILE_ACCEPT}
                  className="sr-only"
                  onChange={(e) => {
                    player.load(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              <span className="font-mono-ui select-none text-[11px] text-white/35">
                or drag &amp; drop
              </span>
            </div>

            {player.status && (
              <p
                role="status"
                aria-live="polite"
                className="font-mono-ui mt-3.5 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[12px] text-white/80"
              >
                <span className="live-dot h-1.5 w-1.5 rounded-full bg-white/80" />
                {player.status}
              </p>
            )}

            {player.error && (
              <p
                role="alert"
                className="mt-3.5 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[13px] text-[var(--accent)]"
              >
                {player.error}
              </p>
            )}

            <Controls player={player} />
          </section>

          <Stage player={player} />
        </main>

        <section
          id="how"
          ref={stepsRef}
          className="mt-20 grid gap-8 border-t border-[var(--line)] py-16 sm:py-20 md:grid-cols-3 md:gap-10"
        >
          {STEPS.map(([title, fn, body], idx) => (
            <div key={title} className="how-card group relative">
              <div
                data-rule
                className="how-line mb-5 h-px w-full bg-gradient-to-r from-white/30 via-white/10 to-transparent"
              />
              <div data-step>
                <div className="flex items-center gap-2">
                  <span className="font-mono-ui text-[11px] tracking-[0.16em] text-white/35">
                    0{idx + 1}
                  </span>
                  <span className="text-white/15">·</span>
                  <span className="font-mono-ui text-[11px] tracking-[0.04em] text-white/45 transition-colors group-hover:text-white/75">
                    {fn}
                  </span>
                </div>
                <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.025em] text-white/95 transition-colors group-hover:text-white sm:text-[1.75rem]">
                  {title}
                </h2>
                <p className="mt-2.5 max-w-xs text-[15px] leading-[1.6] text-[var(--muted)]">
                  {body}
                </p>
              </div>
            </div>
          ))}
        </section>

        <Socials onNotice={showNotice} />

        <footer className="flex flex-col items-center gap-6 border-t border-white/[0.06] py-12 text-center">
          <div
            className="ascii-credit group inline-flex items-center gap-1.5"
            tabIndex={0}
            aria-label={`Made with heart by ${SITE.author}`}
            onClick={() => showNotice(`built by ${SITE.author}`)}
          >
            <p className="font-mono-ui flex items-center gap-1.5 text-[12px] tracking-[0.04em] text-white/50">
              <span>made with</span>
              <span className="heart-glyph heart-beat">
                <AsciiHeartGlyph className="h-[15px] w-[17px]" />
              </span>
              <span>by</span>
              <span className="font-semibold text-white/85 transition-colors group-hover:text-white">
                {SITE.author}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-white/35">
            <span className="font-mono-ui">~/asciision</span>
            <span aria-hidden="true" className="text-white/15">·</span>
            <span className="font-mono-ui">webgl · local-only</span>
            <span aria-hidden="true" className="text-white/15">·</span>
            {SITE.sourceUrl ? (
              <a
                href={SITE.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="fx-bracket font-mono-ui rounded px-1.5 py-0.5 text-white/45"
              >
                source_code
              </a>
            ) : (
              <button
                type="button"
                onClick={() => showNotice('// source repo coming soon')}
                className="font-mono-ui rounded px-1.5 py-0.5 text-white/40 transition-colors hover:bg-white/[0.05] hover:text-white/80 active:scale-95"
              >
                source_code (soon)
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
