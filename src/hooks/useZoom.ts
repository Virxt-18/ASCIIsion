import { useEffect, useRef, useState } from 'react';

const START = { scale: 1, x: 0, y: 0 };

export function useZoom(onTap: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(START);
  const tap = useRef(onTap);
  tap.current = onTap;

  const zoom = (factor: number, px = 0, py = 0, dx = 0, dy = 0) =>
    setView((v) => {
      const box = ref.current!;
      const scale = Math.min(8, Math.max(1, v.scale * factor)), k = scale / v.scale;
      const limit = (value: number, size: number) => {
        const max = (size * (scale - 1)) / 2;
        return Math.min(max, Math.max(-max, value));
      };
      return { scale, x: limit(px - (px - v.x) * k + dx, box.clientWidth), y: limit(py - (py - v.y) * k + dy, box.clientHeight) };
    });

  useEffect(() => {
    const box = ref.current!;
    const points = new Map<number, { x: number; y: number }>();
    let moved = 0;
    const centred = (x: number, y: number) => {
      const b = box.getBoundingClientRect();
      return [x - b.left - b.width / 2, y - b.top - b.height / 2] as const;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015), ...centred(e.clientX, e.clientY));
    };
    const down = (e: PointerEvent) => {
      moved = points.size ? 99 : 0;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      box.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const old = points.get(e.pointerId);
      if (!old) return;
      const now = { x: e.clientX, y: e.clientY };
      const dx = now.x - old.x, dy = now.y - old.y;
      moved += Math.hypot(dx, dy);
      const other = [...points].find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const before = Math.hypot(old.x - other.x, old.y - other.y), after = Math.hypot(now.x - other.x, now.y - other.y);
        const [px, py] = centred((old.x + other.x) / 2, (old.y + other.y) / 2);
        if (before) zoom(after / before, px, py, dx / 2, dy / 2);
      } else zoom(1, 0, 0, dx, dy);
      points.set(e.pointerId, now);
    };
    const up = (e: PointerEvent) => {
      if (points.delete(e.pointerId) && !points.size && moved < 8 && e.type === 'pointerup') tap.current();
    };
    box.addEventListener('wheel', wheel, { passive: false });
    box.addEventListener('pointerdown', down);
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    return () => {
      box.removeEventListener('wheel', wheel);
      box.removeEventListener('pointerdown', down);
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerup', up);
      box.removeEventListener('pointercancel', up);
    };
  }, []);

  return { ref, view, zoom, reset: () => setView(START) };
}
