export function startSnow(canvas) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  // one soft flake, drawn once and stamped at different sizes
  const flake = document.createElement('canvas');
  flake.width = flake.height = 32;
  const fx = flake.getContext('2d');
  const g = fx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,249,236,1)');
  g.addColorStop(0.45, 'rgba(255,249,236,.8)');
  g.addColorStop(1, 'rgba(255,249,236,0)');
  fx.fillStyle = g;
  fx.fillRect(0, 0, 32, 32);

  let w = 0, h = 0;
  const flakes = [];
  const make = (anywhere) => {
    const z = Math.random() ** 2; // mostly small and far, a few large and near
    return {
      x: Math.random() * w, y: anywhere ? Math.random() * h : -12,
      r: 1.2 + z * 6, v: 16 + z * 46, d: (Math.random() - 0.5) * 12,
      p: Math.random() * 6.28, a: 0.7 - z * 0.4,
    };
  };
  function resize() {
    // flakes are soft blurs: one canvas pixel per CSS pixel looks the same and is a quarter of the work on a phone
    // phone toolbars sliding in and out change only the height: keep the flakes where they are
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (canvas.width === w && canvas.height === h) return; // toolbar slid: nothing to rebuild
    canvas.width = w; canvas.height = h;
    const n = Math.round(Math.min(110, (w * h) / 8000));
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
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
      if (f.y > h + 12 || f.x < -20 || f.x > w + 20) Object.assign(f, make(false));
      ctx.globalAlpha = f.a;
      ctx.drawImage(flake, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    requestAnimationFrame(tick);
  }
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(tick);
}
