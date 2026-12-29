import { useEffect, useRef } from 'react';
import anime from 'animejs';
import { SITE, type SocialId, type SocialLink } from '../config/site';

export function GithubIcon({ className = 'h-[18px] w-[18px]' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function SocialLogo({ id }: { id: SocialId }) {
  switch (id) {
    case 'github':
      return <GithubIcon />;
    case 'instagram':
      return (
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'x':
      return (
        <svg className="h-[16px] w-[16px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M21.582 6.186a2.506 2.506 0 0 0-1.768-1.768C18.254 4 12 4 12 4s-6.254 0-7.814.418A2.506 2.506 0 0 0 2.418 6.186C2 7.746 2 12 2 12s0 4.254.418 5.814a2.506 2.506 0 0 0 1.768 1.768C5.746 20 12 20 12 20s6.254 0 7.814-.418a2.506 2.506 0 0 0 1.768-1.768C22 16.254 22 12 22 12s0-4.254-.418-5.814ZM10 15.464V8.536L16 12l-6 3.464Z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125ZM7.119 20.452H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
        </svg>
      );
    case 'email':
      return (
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m3.5 7 8.5 6 8.5-6" />
        </svg>
      );
  }
}

export default function Socials({ onNotice }: { onNotice: (msg: string) => void }) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const head = el.querySelector('[data-social-head]');
    const cards = el.querySelectorAll('[data-social-card]');
    anime.set([head, cards], { opacity: 0, translateY: 20 });

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        anime({
          targets: head,
          opacity: [0, 1],
          translateY: [20, 0],
          duration: 700,
          easing: 'easeOutExpo',
        });
        anime({
          targets: cards,
          opacity: [0, 1],
          translateY: [20, 0],
          delay: anime.stagger(65, { start: 100 }),
          duration: 700,
          easing: 'easeOutExpo',
          complete: () => {
            cards.forEach((c) => { (c as HTMLElement).style.transform = ''; });
          },
        });
        observer.disconnect();
      },
      { threshold: 0.14 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleClick = (s: SocialLink) => {
    if (!s.url) {
      onNotice(`// ${s.name.toLowerCase()} link coming soon`);
    }
  };

  return (
    <section
      id="socials"
      ref={sectionRef}
      className="border-t border-[var(--line)] py-16 sm:py-20"
    >
      <div data-social-head className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono-ui block text-[10.5px] tracking-[0.16em] text-white/35">
            // connect
          </span>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-white/95 sm:text-3xl">
            Find {SITE.author} around the web
          </h2>
        </div>

        {SITE.sourceUrl ? (
          <a
            href={SITE.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="fx-bracket inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-white/[0.025] px-4 py-2 text-[12.5px] font-medium text-white/80"
          >
            <SocialLogo id="github" />
            <span>View source</span>
            <svg className="fx-arrow h-3.5 w-3.5 text-white/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17 17 7M8 7h9v9" />
            </svg>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onNotice('// source repo coming soon')}
            className="fx-bracket inline-flex items-center gap-2 rounded-full border border-dashed border-white/[0.16] bg-white/[0.02] px-4 py-2 text-[12.5px] font-medium text-white/70"
          >
            <SocialLogo id="github" />
            <span>Source code</span>
            <span className="font-mono-ui rounded bg-white/[0.07] px-1.5 py-0.5 text-[9.5px] tracking-[0.06em] text-white/45">
              soon
            </span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SITE.socials.map((s) => {
          const style = { '--brand': s.accent } as React.CSSProperties;
          const content = (
            <>
              <span className="social-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.03] text-white/75">
                <SocialLogo id={s.id} />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-[14px] font-medium tracking-[-0.01em] text-white/90">
                  {s.name}
                </span>
                <span className="font-mono-ui block truncate text-[11px] text-white/40">
                  {s.handle}
                </span>
              </span>
              <svg
                className="social-arrow h-4 w-4 shrink-0 text-white/30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            </>
          );

          if (s.url) {
            return (
              <a
                key={s.id}
                data-social-card
                href={s.url}
                target={s.id === 'email' ? undefined : '_blank'}
                rel={s.id === 'email' ? undefined : 'noreferrer'}
                style={style}
                className="social-card"
              >
                {content}
              </a>
            );
          }

          return (
            <button
              key={s.id}
              data-social-card
              type="button"
              style={style}
              onClick={() => handleClick(s)}
              className="social-card w-full"
            >
              {content}
            </button>
          );
        })}
      </div>
    </section>
  );
}
