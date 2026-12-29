import { useLayoutEffect, useRef, useState } from 'react';
import anime from 'animejs';
import type { Player } from '../hooks/useAsciiPlayer';
import { LOOKS, SETS, type LookName, type SetName } from '../lib/looks';

const SLIDERS = [
  ['cols', 'Detail', 60, 300, 2],
  ['con', 'Contrast', 0.5, 2.5, 0.05],
  ['bri', 'Brightness', -0.4, 0.4, 0.02],
  ['sharp', 'Edges', 0, 3, 0.1],
  ['smooth', 'Motion smoothing', 0, 0.8, 0.05],
] as const;

export default function Controls({ player }: { player: Player }) {
  const { settings, look, pick, update, customColor } = player;
  const pillsRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !pillsRef.current) return;
    const buttons = pillsRef.current.querySelectorAll('button');
    const anim = anime({
      targets: buttons,
      translateY: [10, 0],
      opacity: [0, 1],
      delay: anime.stagger(55, { start: 340 }),
      duration: 650,
      easing: 'easeOutExpo',
      complete: () => {
        buttons.forEach((b) => { (b as HTMLElement).style.transform = ''; });
      },
    });
    return () => anim.pause();
  }, []);

  const handlePick = (name: LookName, el: HTMLButtonElement) => {
    pick(name);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      anime.remove(el);
      anime({
        targets: el,
        scale: [0.92, 1],
        duration: 380,
        easing: 'easeOutElastic(1, 0.65)',
        complete: () => { el.style.transform = ''; },
      });
    }
  };

  return (
    <>
      <div className="mt-7">
        <span className="font-mono-ui mb-2.5 block select-none text-[10px] tracking-[0.14em] text-white/35">
          // presets
        </span>
        <div ref={pillsRef} className="flex flex-wrap gap-2">
          {(Object.keys(LOOKS) as LookName[]).map((name) => (
            <button
              key={name}
              aria-pressed={look === name}
              onClick={(e) => handlePick(name, e.currentTarget)}
              className={`btn ${look === name ? 'btn-active' : ''}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`mt-7 rounded-2xl border bg-[#0a0a0e]/95 transition-colors duration-300 ${
          open ? 'border-white/[0.14]' : 'border-[var(--line)] hover:border-white/[0.13]'
        }`}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls="fine-tune-panel"
          onClick={() => setOpen((prev) => !prev)}
          className="fx-accordion flex w-full cursor-pointer select-none items-center justify-between rounded-2xl px-4 py-3 text-[13px] font-medium text-white/85 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/35"
        >
          <span className="flex items-center gap-2">
            <svg
              className="h-3.5 w-3.5 text-white/50"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            >
              <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h14" />
              <circle cx="16" cy="6" r="2" />
              <circle cx="10" cy="12" r="2" />
              <circle cx="20" cy="18" r="2" />
            </svg>
            Fine tune
            <span className="font-mono-ui ml-1 text-[10px] text-white/30">
              {`{ ${SLIDERS.length + 3} }`}
            </span>
          </span>
          <svg
            className={`h-3.5 w-3.5 text-white/40 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              open ? 'rotate-180' : ''
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        <div
          id="fine-tune-panel"
          aria-hidden={!open}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            open ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`grid select-none gap-4 border-t border-[var(--line)] px-4 py-4 text-[12px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:grid-cols-2 ${
                open ? 'translate-y-0' : '-translate-y-1.5'
              }`}
            >
              {SLIDERS.map(([key, label, min, max, step]) => (
                <label key={key} className="block space-y-1.5 text-white/75">
                  <span className="flex items-center justify-between">
                    <span>{label}</span>
                    <span className="font-mono-ui tabular-nums text-[11px] text-white/45">
                      {key === 'cols' ? settings[key] : Number(settings[key]).toFixed(2)}
                    </span>
                  </span>
                  <input
                    type="range"
                    tabIndex={open ? 0 : -1}
                    className="w-full"
                    min={min}
                    max={max}
                    step={step}
                    value={settings[key]}
                    onChange={(e) => update({ [key]: Number(e.target.value) })}
                  />
                </label>
              ))}

              <label className="block space-y-1.5 text-white/75">
                <span>Characters</span>
                <div className="relative mt-1">
                  <select
                    tabIndex={open ? 0 : -1}
                    className="block w-full cursor-pointer appearance-none rounded-lg border border-[var(--line)] bg-[#07070a] py-1.5 pl-2.5 pr-8 text-[12px] text-white/90 transition-colors [color-scheme:dark] hover:border-white/25 focus:border-white/35 focus:outline-none"
                    value={settings.set}
                    onChange={(e) => update({ set: e.target.value as SetName })}
                  >
                    {Object.keys(SETS).map((name) => (
                      <option key={name} value={name} className="bg-[#0b0b0f] text-white">
                        {name}
                      </option>
                    ))}
                  </select>
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-white/45"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
              </label>

              <label className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-white/[0.02] px-3 py-2 text-white/75 transition-colors hover:border-white/20">
                <span>Text color</span>
                <input
                  type="color"
                  tabIndex={open ? 0 : -1}
                  value={settings.ink}
                  onChange={(e) => customColor({ ink: e.target.value, mode: 0 })}
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-white/[0.02] px-3 py-2 text-white/75 transition-colors hover:border-white/20 sm:col-span-2">
                <span>Background</span>
                <input
                  type="color"
                  tabIndex={open ? 0 : -1}
                  value={settings.bg}
                  onChange={(e) => customColor({ bg: e.target.value })}
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
