// Canvas particle celebration: falling petals or rising bukhoor smoke.
export function celebrate(kind = 'petals', ms = 6500) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60';
  document.body.append(c);
  const dpr = Math.min(devicePixelRatio || 1, 2), W = (c.width = innerWidth * dpr), H = (c.height = innerHeight * dpr), x = c.getContext('2d');
  const cols = kind === 'petals' ? ['#f6b8c8', '#fbe0e6', '#ffffff', '#e891ab', '#d9c9ec'] : ['#fff1d6', '#f3d9a8', '#e8dcc4'];
  const N = kind === 'petals' ? 70 : 46, P = [];
  const mk = (i) => kind === 'petals'
    ? { x: Math.random() * W, y: -Math.random() * H * 0.8, r: (6 + Math.random() * 9) * dpr, vy: (0.8 + Math.random() * 1.6) * dpr, vx: (Math.random() - 0.5) * dpr, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.08, ph: Math.random() * 6.28, c: cols[i % cols.length], d: 0 }
    : { x: W * (0.15 + Math.random() * 0.7), y: H + Math.random() * H * 0.3, r: (30 + Math.random() * 70) * dpr, vy: -(0.7 + Math.random() * 1.1) * dpr, vx: 0, a: 0, va: 0, ph: Math.random() * 6.28, c: cols[i % cols.length], d: 0 };
  for (let i = 0; i < N; i++) P.push(mk(i));
  const t0 = performance.now();
  (function frame(t) {
    const el = t - t0; x.clearRect(0, 0, W, H);
    const fade = el > ms - 1200 ? Math.max(0, (ms - el) / 1200) : 1;
    for (const p of P) {
      p.ph += 0.02; p.y += p.vy; p.x += p.vx + Math.sin(p.ph) * (kind === 'petals' ? 1.2 : 0.7) * dpr; p.a += p.va;
      if (kind === 'petals') {
        x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.ph)));
        x.globalAlpha = 0.9 * fade; x.fillStyle = p.c; x.beginPath(); x.ellipse(0, 0, p.r * 0.55, p.r, 0, 0, 6.28); x.fill(); x.restore();
        if (p.y > H + 30 && el < ms - 1500) Object.assign(p, mk(1), { y: -20 });
      } else {
        const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, p.c); g.addColorStop(1, 'rgba(255,241,214,0)');
        x.globalAlpha = 0.16 * fade * Math.min(1, (H - p.y) / (H * 0.2) + 0.2); x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.28); x.fill();
        p.r += 0.12 * dpr; if (p.y < -p.r && el < ms - 1500) Object.assign(p, mk(1));
      }
    }
    el < ms ? requestAnimationFrame(frame) : c.remove();
  })(t0);
}
