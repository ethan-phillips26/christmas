export function startSnow(canvas) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  const flakes = [];
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(130, (w * h) / 14000));
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
  }
  function make(anywhere) {
    const z = Math.random();
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r: 0.6 + z * 2.2,
      v: 14 + z * 38,
      d: (Math.random() - 0.5) * 14,
      p: Math.random() * 6.28,
      a: 0.25 + z * 0.5,
    };
  }
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.v * dt;
      f.p += dt * 0.8;
      f.x += (f.d + Math.sin(f.p) * 10) * dt;
      if (f.y > h + 10 || f.x < -20 || f.x > w + 20) Object.assign(f, make(false), { x: Math.random() * w });
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,248,235,${f.a})`;
      ctx.arc(f.x, f.y, f.r, 0, 6.283);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(tick);
}
