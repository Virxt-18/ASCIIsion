export function drawHeart(canvas: HTMLCanvasElement, time: number) {
  const x = canvas.getContext('2d')!;
  const beat = 1 + 0.07 * Math.max(0, Math.sin(time / 260)) ** 6;
  x.fillStyle = '#000'; x.fillRect(0, 0, 480, 560);
  const g = x.createRadialGradient(240 + 90 * Math.cos(time / 900), 220 + 60 * Math.sin(time / 900), 10, 240, 280, 250);
  g.addColorStop(0, '#fff0f3'); g.addColorStop(0.35, '#ff5c8a'); g.addColorStop(1, '#5a0a2e');
  x.fillStyle = g; x.beginPath();
  for (let a = 0; a < 6.3; a += 0.05)
    x.lineTo(240 + 208 * beat * Math.sin(a) ** 3, 265 - 13 * beat * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)));
  x.fill();
}
