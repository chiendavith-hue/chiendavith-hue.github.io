(function () {
  const lineCanvas = document.getElementById('bg-canvas');
  const glowCanvas = document.getElementById('bg-glow');
  if (!lineCanvas || !glowCanvas) return;

  const lineCtx = lineCanvas.getContext('2d');
  const glowCtx = glowCanvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PAD = 80;
  const GLOW_SCALE = 0.35;
  const PALETTES = [
    ['34, 211, 238', '59, 130, 246', '139, 92, 246'],
    ['59, 130, 246', '139, 92, 246', '34, 211, 238'],
    ['14, 165, 233', '34, 211, 238', '99, 102, 241']
  ];

  let W = 0;
  let H = 0;
  let curves = [];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function gradient(ctx, x0, x1, pal, alpha) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, `rgba(${pal[0]}, 0)`);
    g.addColorStop(0.2, `rgba(${pal[0]}, ${alpha})`);
    g.addColorStop(0.5, `rgba(${pal[1]}, ${alpha})`);
    g.addColorStop(0.8, `rgba(${pal[2]}, ${alpha})`);
    g.addColorStop(1, `rgba(${pal[2]}, 0)`);
    return g;
  }

  function build() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    lineCanvas.width = Math.round(W * dpr);
    lineCanvas.height = Math.round(H * dpr);
    lineCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gw = W + PAD * 2;
    const gh = H + PAD * 2;
    glowCanvas.width = Math.round(gw * GLOW_SCALE);
    glowCanvas.height = Math.round(gh * GLOW_SCALE);
    glowCtx.setTransform(GLOW_SCALE, 0, 0, GLOW_SCALE, PAD * GLOW_SCALE, PAD * GLOW_SCALE);

    const count = W < 760 ? 7 : 11;
    curves = Array.from({ length: count }, (_, i) => {
      const pal = PALETTES[i % PALETTES.length];
      return {
        y: ((i + 0.5) / count) * H,
        amp: rand(40, 110),
        freq: rand(0.001, 0.0024),
        speed: rand(0.00006, 0.00013) * (i % 2 ? 1 : -1),
        phase: rand(0, Math.PI * 2),
        amp2: rand(14, 38),
        freq2: rand(0.0026, 0.0055),
        speed2: rand(0.00004, 0.0001),
        phase2: rand(0, Math.PI * 2),
        pal,
        glowWidth: rand(26, 60),
        glowAlpha: rand(0.14, 0.26),
        lineWidth: rand(0.9, 1.5),
        lineAlpha: rand(0.35, 0.6),
        pulse: i % 2 === 0,
        pulseSpeed: rand(0.04, 0.09),
        pulseOffset: rand(0, W)
      };
    });
  }

  function yAt(c, x, t) {
    return (
      c.y +
      c.amp * Math.sin(c.freq * x + c.phase + t * c.speed) +
      c.amp2 * Math.sin(c.freq2 * x + c.phase2 - t * c.speed2)
    );
  }

  function tracePath(ctx, c, t, x0, x1, step) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += step) {
      const y = yAt(c, x, t);
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }

  function drawGlow(t) {
    glowCtx.clearRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);
    glowCtx.lineCap = 'round';
    for (const c of curves) {
      tracePath(glowCtx, c, t, -PAD, W + PAD, 24);
      glowCtx.strokeStyle = gradient(glowCtx, 0, W, c.pal, c.glowAlpha);
      glowCtx.lineWidth = c.glowWidth;
      glowCtx.stroke();
    }
  }

  function drawLines(t) {
    lineCtx.clearRect(0, 0, W, H);
    lineCtx.lineCap = 'round';
    for (const c of curves) {
      tracePath(lineCtx, c, t, -10, W + 10, 8);
      lineCtx.strokeStyle = gradient(lineCtx, 0, W, c.pal, c.lineAlpha * 0.55);
      lineCtx.lineWidth = c.lineWidth;
      lineCtx.stroke();

      if (c.pulse && !reduced) {
        const span = W + 400;
        const head = ((t * c.pulseSpeed + c.pulseOffset) % span) - 200;
        const tail = 170;
        if (head > 0 && head - tail < W) {
          const x0 = Math.max(-10, head - tail);
          const x1 = Math.min(W + 10, head);
          const tg = lineCtx.createLinearGradient(head - tail, 0, head, 0);
          tg.addColorStop(0, `rgba(${c.pal[0]}, 0)`);
          tg.addColorStop(1, `rgba(${c.pal[1]}, ${Math.min(c.lineAlpha + 0.3, 0.9)})`);
          tracePath(lineCtx, c, t, x0, x1, 4);
          lineCtx.strokeStyle = tg;
          lineCtx.lineWidth = c.lineWidth + 1.2;
          lineCtx.stroke();

          if (head < W) {
            const y = yAt(c, head, t);
            const halo = lineCtx.createRadialGradient(head, y, 0, head, y, 22);
            halo.addColorStop(0, `rgba(${c.pal[0]}, 0.7)`);
            halo.addColorStop(0.4, `rgba(${c.pal[1]}, 0.25)`);
            halo.addColorStop(1, `rgba(${c.pal[1]}, 0)`);
            lineCtx.fillStyle = halo;
            lineCtx.beginPath();
            lineCtx.arc(head, y, 22, 0, Math.PI * 2);
            lineCtx.fill();
          }
        }
      }
    }
  }

  function frame(t) {
    drawGlow(t);
    drawLines(t);
  }

  function loop(t) {
    frame(t);
    requestAnimationFrame(loop);
  }

  build();
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      build();
      if (reduced) frame(0);
    }, 150);
  });

  if (reduced) frame(0);
  else requestAnimationFrame(loop);
})();
