(function () {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TEAL = '14, 116, 144';
  const NAVY = '15, 42, 67';

  let W = 0;
  let H = 0;
  let curves = [];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function build() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = W < 760 ? 8 : 13;
    curves = Array.from({ length: count }, (_, i) => {
      const rgb = i % 3 === 0 ? NAVY : TEAL;
      const alpha = rand(0.18, 0.34);
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, `rgba(${rgb}, 0)`);
      grad.addColorStop(0.25, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(0.75, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      return {
        y: ((i + 0.5) / count) * H,
        amp: rand(28, 85),
        freq: rand(0.0012, 0.0028),
        speed: rand(0.00007, 0.00016) * (i % 2 ? 1 : -1),
        phase: rand(0, Math.PI * 2),
        amp2: rand(10, 30),
        freq2: rand(0.003, 0.006),
        speed2: rand(0.00005, 0.00012),
        phase2: rand(0, Math.PI * 2),
        width: rand(0.8, 1.6),
        grad,
        rgb,
        pulse: i % 3 === 1,
        pulseSpeed: rand(0.03, 0.06),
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

  function draw(t) {
    ctx.clearRect(0, 0, W, H);

    for (const c of curves) {
      ctx.beginPath();
      for (let x = -10; x <= W + 10; x += 8) {
        const y = yAt(c, x, t);
        if (x === -10) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = c.grad;
      ctx.lineWidth = c.width;
      ctx.stroke();

      if (c.pulse && !reduced) {
        const span = W + 240;
        const x = ((t * c.pulseSpeed + c.pulseOffset) % span) - 120;
        if (x > 0 && x < W) {
          const y = yAt(c, x, t);
          const glow = ctx.createRadialGradient(x, y, 0, x, y, 16);
          glow.addColorStop(0, `rgba(${c.rgb}, 0.55)`);
          glow.addColorStop(1, `rgba(${c.rgb}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(x, y, 16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function loop(t) {
    draw(t);
    requestAnimationFrame(loop);
  }

  build();
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      build();
      if (reduced) draw(0);
    }, 150);
  });

  if (reduced) draw(0);
  else requestAnimationFrame(loop);
})();
