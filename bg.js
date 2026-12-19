/* =========================================================
   Background: glowing, twisting ribbons of colour moving
   slowly across a black canvas (behind every page).
   Each ribbon is many thin strands. Their spread follows a
   sine, so the band looks like it twists as it travels.
   ========================================================= */
(function () {
  const canvas = document.getElementById("bg");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Colours along each ribbon, left to right (like the reference image).
  const RIBBONS = [
    { y: 0.42, amp: 0.10, width: 0.085, freq: 1.25, speed: 0.10, twist: 1.6, phase: 0.0, alpha: 0.75,
      stops: ["#ff8a00", "#ff2fb4", "#8a3cff", "#2f7bff", "#21e6c1", "#ffe14d"] },
    { y: 0.62, amp: 0.08, width: 0.06, freq: 1.7, speed: -0.07, twist: 2.2, phase: 2.1, alpha: 0.35,
      stops: ["#2f7bff", "#a63cff", "#ff2fb4", "#ff8a00", "#ffe14d"] },
    { y: 0.24, amp: 0.06, width: 0.045, freq: 2.1, speed: 0.05, twist: 2.8, phase: 4.2, alpha: 0.22,
      stops: ["#21e6c1", "#2f7bff", "#8a3cff", "#ff2fb4"] },
  ];
  const STRANDS = 26, STEPS = 90;

  let W = 0, H = 0, scale = 1, grads = [];
  function resize() {
    // Draw at a reduced resolution; the soft look hides it and it saves battery.
    scale = Math.min(window.devicePixelRatio || 1, 1.5) * (innerWidth < 700 ? 0.6 : 0.75);
    W = Math.round(innerWidth * scale);
    H = Math.round(innerHeight * scale);
    canvas.width = W;
    canvas.height = H;
    grads = RIBBONS.map((r) => {
      const g = ctx.createLinearGradient(0, 0, W, 0);
      r.stops.forEach((c, i) => g.addColorStop(i / (r.stops.length - 1), c));
      return g;
    });
  }

  function draw(t) {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#050507";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    const unit = Math.min(W, H * 1.6);

    RIBBONS.forEach((r, ri) => {
      ctx.strokeStyle = grads[ri];
      // Soft glow: one wide, faint stroke along the middle of the band.
      ctx.globalAlpha = r.alpha * 0.16;
      ctx.lineWidth = unit * r.width * 1.8;
      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const u = i / STEPS;
        const x = u * (W + 200 * scale) - 100 * scale;
        const y = H * r.y + unit * r.amp * (Math.sin(u * Math.PI * 2 * r.freq + t * r.speed * 6 + r.phase) + Math.sin(u * Math.PI * 3.3 - t * r.speed * 4 + r.phase * 1.7) * 0.35);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let s = 0; s < STRANDS; s++) {
        const k = s / (STRANDS - 1) - 0.5; // -0.5 … 0.5 across the band
        // Edge strands are thin and faint, the middle ones glow more.
        ctx.globalAlpha = r.alpha * (0.25 + 0.75 * (1 - Math.abs(k) * 2)) * 0.85;
        ctx.lineWidth = (s % 5 === 0 ? 2.2 : 1) * scale;
        ctx.beginPath();
        for (let i = 0; i <= STEPS; i++) {
          const u = i / STEPS;
          const x = u * (W + 200 * scale) - 100 * scale;
          const wave = Math.sin(u * Math.PI * 2 * r.freq + t * r.speed * 6 + r.phase);
          const wave2 = Math.sin(u * Math.PI * 3.3 - t * r.speed * 4 + r.phase * 1.7) * 0.35;
          // Twist: the band narrows and flips as it moves along x.
          const spread = Math.sin(u * Math.PI * r.twist + t * 0.35 + r.phase + k * 0.9);
          const y = H * r.y + unit * r.amp * (wave + wave2) + unit * r.width * k * spread * 2.2;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }

  let raf = 0, t0 = performance.now(), running = false, visible = true;
  function frame(now) {
    draw((now - t0) / 1000);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!running && !still && visible && !document.hidden) { running = true; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  // The rays live on the first screen only. As you scroll down they slide up
  // more slowly than the page (parallax) and fade out, leaving plain black.
  // They stop drawing once they're gone.
  const shade = document.querySelector(".bg-shade");
  const PARALLAX = 0.45; // 0.45 = the rays move at 45% of the scroll speed
  function onScroll() {
    const y = Math.max(0, scrollY);
    const o = Math.max(0, 1 - y / (innerHeight * 1.1));
    const shift = `translate3d(0, ${(-y * PARALLAX).toFixed(1)}px, 0)`;
    canvas.style.opacity = o.toFixed(3);
    canvas.style.transform = shift;
    if (shade) { shade.style.opacity = o.toFixed(3); shade.style.transform = shift; }
    const now = o > 0.01;
    if (now !== visible) { visible = now; visible ? start() : stop(); }
  }
  addEventListener("scroll", onScroll, { passive: true });

  resize();
  draw(8);
  onScroll();
  start();
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { resize(); draw((performance.now() - t0) / 1000); onScroll(); }, 120); });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
})();
