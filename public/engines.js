/* ==========================================================================
   Morouhi Portfolio — Subtle 2D / 3D / 4D Spatial Motion Engines
   Executive-grade ambient light-mesh, architectural data beams & depth arcs
   Zero dependencies · DPR-aware · IntersectionObserver auto-pause
   ========================================================================== */

(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const PALETTE = {
    sky: [56, 189, 248],
    indigo: [99, 102, 241],
    teal: [45, 212, 191],
    ice: [224, 242, 254],
    white: [248, 250, 255],
  };

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function mix(c1, c2, t) {
    const k = clamp(t);
    return [
      Math.round(lerp(c1[0], c2[0], k)),
      Math.round(lerp(c1[1], c2[1], k)),
      Math.round(lerp(c1[2], c2[2], k)),
    ];
  }

  function spectrum(t) {
    const u = ((t % 1) + 1) % 1;
    if (u < 0.36) return mix(PALETTE.sky, PALETTE.indigo, u / 0.36);
    if (u < 0.72) return mix(PALETTE.indigo, PALETTE.teal, (u - 0.36) / 0.36);
    return mix(PALETTE.teal, PALETTE.sky, (u - 0.72) / 0.28);
  }

  function rgba(c, a) {
    return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
  }

  function createLoop(canvas, onDraw) {
    const ctx = canvas.getContext('2d', { alpha: true });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let visible = true;
    let destroyed = false;
    let last = performance.now();

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMotion) onDraw(ctx, width, height, 0.016, 2.0);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && !reduceMotion && !rafId && !destroyed) {
          last = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    function tick(now) {
      rafId = null;
      if (destroyed || !visible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (width > 0 && height > 0) onDraw(ctx, width, height, dt, now / 1000);
      if (!reduceMotion) rafId = requestAnimationFrame(tick);
    }

    if (reduceMotion) {
      requestAnimationFrame(() => {
        if (width > 0 && height > 0) onDraw(ctx, width, height, 0.016, 2.0);
      });
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return {
      renderOnce() {
        if (width > 0 && height > 0) onDraw(ctx, width, height, 0.016, performance.now() / 1000);
      },
      destroy() {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        ro.disconnect();
        io.disconnect();
      },
    };
  }

  /* ========================================================================
     1. Hero 4D Spatiotemporal Wave-Mesh & Depth Particles
     Tasteful, Stripe/Linear-grade architectural light ribbons in 3D + time
     ======================================================================== */
  function createSpatialAuroraField(canvas) {
    let pointerX = 0.5;
    let pointerY = 0.45;
    let smoothX = 0.5;
    let smoothY = 0.45;

    window.addEventListener('pointermove', (e) => {
      pointerX = clamp(e.clientX / window.innerWidth);
      pointerY = clamp(e.clientY / window.innerHeight);
    }, { passive: true });

    const particles = Array.from({ length: 44 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.3 + Math.random() * 0.7,
      r: 0.7 + Math.random() * 1.35,
      phase: Math.random() * TAU,
      hue: i / 44,
    }));

    return createLoop(canvas, (ctx, w, h, dt, t) => {
      smoothX = lerp(smoothX, pointerX, 0.04);
      smoothY = lerp(smoothY, pointerY, 0.04);
      ctx.clearRect(0, 0, w, h);

      // Subtle 3D/4D perspective undulating wave mesh along lower-right depth
      ctx.save();
      const lines = 7;
      const segs = 46;
      for (let l = 0; l < lines; l++) {
        const depth = l / (lines - 1);
        const col = spectrum(depth * 0.85 + t * 0.03);
        const baseY = h * (0.58 + depth * 0.34);
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const x = u * w;
          const distMouse = Math.hypot(u - smoothX, baseY / h - smoothY);
          const mouseLift = Math.exp(-distMouse * 4.2) * 34;
          const wave =
            Math.sin(u * 5.2 + t * 0.65 + depth * 2.2) * (18 + depth * 20) +
            Math.cos(u * 9.5 - t * 0.45 + depth * 3.1) * 9 -
            mouseLift;
          const y = baseY + wave;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(col, 0.045 + (1 - depth) * 0.065);
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // Soft depth dust particles
      for (const p of particles) {
        p.y -= dt * 0.007 * p.z;
        if (p.y < -0.04) p.y = 1.04;
        const x = p.x * w + (smoothX - 0.5) * 24 * p.z;
        const y = p.y * h + (smoothY - 0.5) * 18 * p.z;
        const alpha = (0.16 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.3 + p.phase))) * p.z;
        ctx.fillStyle = rgba(mix(PALETTE.white, spectrum(p.hue), 0.45), alpha);
        ctx.beginPath();
        ctx.arc(x, y, p.r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  /* ========================================================================
     2. Hero Product Showcase Spatial Depth Aura
     Delicate 3D orbital light rings + subtle streaming photons around devices
     ======================================================================== */
  function createHeroSpatialAura(canvas) {
    let mx = 0, my = 0, tx = 0, ty = 0;

    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    canvas.addEventListener('pointerleave', () => { tx = 0; ty = 0; });

    const orbits = [
      { rx: 0.43, ry: 0.24, tilt: -0.28, speed: 0.36, hue: 0.05 },
      { rx: 0.46, ry: 0.21, tilt: 0.32, speed: -0.28, hue: 0.52 },
      { rx: 0.38, ry: 0.28, tilt: 0.08, speed: 0.22, hue: 0.78 },
    ];

    return createLoop(canvas, (ctx, w, h, _dt, t) => {
      mx = lerp(mx, tx, 0.07);
      my = lerp(my, ty, 0.07);
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + mx * 10;
      const cy = h * 0.5 + my * 10;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const orb of orbits) {
        const col = spectrum(orb.hue + t * 0.03);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(orb.tilt + mx * 0.08);

        // Subtle luminous orbital arc
        ctx.beginPath();
        ctx.ellipse(0, 0, w * orb.rx, h * orb.ry, 0, 0, TAU);
        ctx.strokeStyle = rgba(col, 0.14);
        ctx.lineWidth = 1;
        ctx.stroke();

        // Traveling luminous data beacon along orbit
        const a = t * orb.speed + orb.hue * TAU;
        const bx = Math.cos(a) * w * orb.rx;
        const by = Math.sin(a) * h * orb.ry;

        // Short trailing comet arc
        ctx.beginPath();
        ctx.ellipse(0, 0, w * orb.rx, h * orb.ry, 0, a - 0.45 * Math.sign(orb.speed), a, orb.speed < 0);
        ctx.strokeStyle = rgba(col, 0.55);
        ctx.lineWidth = 2;
        ctx.stroke();

        // Beacon flare
        const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 14);
        glow.addColorStop(0, 'rgba(255,255,255,0.95)');
        glow.addColorStop(0.35, rgba(col, 0.65));
        glow.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, TAU);
        ctx.fill();

        ctx.restore();
      }
      ctx.restore();
    });
  }

  /* ========================================================================
     3. Interactive Full-Stack Architecture Data-Flow Overlay
     Vertical fiber-optic energy streams highlighting the active stack tier
     ======================================================================== */
  function createArchitectureFlowEngine(canvas) {
    let activeTier = 0; // 0: Frontend/Mobile, 1: API/Laravel, 2: DB/Cloud

    const streams = Array.from({ length: 14 }, (_, i) => ({
      xNorm: 0.24 + (i / 13) * 0.52,
      speed: 0.28 + (i % 5) * 0.09,
      offset: (i * 0.37) % 1,
      dir: i % 2 === 0 ? -1 : 1,
      hue: i / 14,
    }));

    const loop = createLoop(canvas, (ctx, w, h, _dt, t) => {
      ctx.clearRect(0, 0, w, h);

      // Soft horizontal highlight band matching selected tier (top / middle / bottom)
      const tierY = [h * 0.25, h * 0.51, h * 0.77][activeTier];
      const tierColor = [PALETTE.sky, PALETTE.indigo, PALETTE.teal][activeTier];

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const band = ctx.createRadialGradient(w * 0.5, tierY, 10, w * 0.5, tierY, w * 0.46);
      band.addColorStop(0, rgba(tierColor, 0.2));
      band.addColorStop(0.55, rgba(tierColor, 0.06));
      band.addColorStop(1, rgba(tierColor, 0));
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, w, h);

      // Subtle vertical data packets flowing between stack layers
      for (const s of streams) {
        const x = s.xNorm * w;
        const p = (((t * s.speed * s.dir + s.offset) % 1) + 1) % 1;
        const y = lerp(h * 0.14, h * 0.86, p);
        const col = mix(spectrum(s.hue), tierColor, 0.45);

        const grad = ctx.createLinearGradient(x, y - 22 * s.dir, x, y + 6 * s.dir);
        grad.addColorStop(0, rgba(col, 0));
        grad.addColorStop(1, rgba(col, 0.85));

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y - 22 * s.dir);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    });

    return {
      setTier(idx) {
        activeTier = clamp(idx, 0, 2);
        loop.renderOnce();
      },
      destroy: loop.destroy,
    };
  }

  window.MorouhiEngines = {
    createSpatialAuroraField,
    createHeroSpatialAura,
    createArchitectureFlowEngine,
  };
})();
