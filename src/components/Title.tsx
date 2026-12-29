import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import anime from 'animejs';

export default function Title({ text }: { text: string }) {
  const [shown, setShown] = useState(text);
  const [done, setDone] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !headingRef.current) return;
    const entrance = anime({
      targets: headingRef.current,
      translateY: [18, 0],
      opacity: [0, 1],
      duration: 850,
      easing: 'easeOutExpo',
    });
    return () => entrance.pause();
  }, []);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDone(true);
      return;
    }
    setDone(false);
    const state = { p: 0 }, glyphs = '@#%*+=:.';
    const animation = anime({
      targets: state,
      p: text.length,
      duration: 1300,
      easing: 'easeInOutQuad',
      update: () =>
        setShown(
          [...text]
            .map((c, i) => (i < state.p || c === ' ' ? c : glyphs[(Math.random() * glyphs.length) | 0]))
            .join(''),
        ),
      complete: () => {
        setShown(text);
        setDone(true);
      },
    });
    return () => animation.pause();
  }, [text]);

  return (
    <h1
      ref={headingRef}
      aria-label={text}
      className="bg-gradient-to-b from-white via-[#f2f2f5] to-white/60 bg-clip-text text-[2.9rem] font-bold leading-[0.98] tracking-[-0.038em] text-transparent sm:text-6xl md:text-[4.35rem]"
    >
      {shown}
      {!done && (
        <span
          aria-hidden="true"
          className="title-caret ml-1 inline-block h-[0.78em] w-[3px] rounded-sm bg-white/80 align-[-0.04em]"
        />
      )}
    </h1>
  );
}
