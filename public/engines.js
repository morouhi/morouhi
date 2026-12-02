/* ==========================================================================
   Morouhi Visual Engines — Real-Time 2D, 3D & 4D Interactive Canvas Renderers
   Zero dependencies · DPR-aware · IntersectionObserver auto-pause · Touch-safe
   ========================================================================== */

(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const COLORS = {
    amber: [255, 122, 24],
    rose: [255, 46, 126],
    violet: [124, 92, 255],
    cyan: [34, 211, 238],
    white: [248, 248, 255],
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, lo = 0, hi = 1) {
    return Math.min(hi, Math.max(lo, v));
  }

  function mixColor(c1, c2, t) {
    const k = clamp(t, 0, 1);
    return [
      Math.round(lerp(c1[0], c2[0], k)),
      Math.round(lerp(c1[1], c2[1], k)),
      Math.round(lerp(c1[2], c2[2], k)),
    ];
  }

  function spectrumColor(t) {
    const u = ((t % 1) + 1) % 1;
    if (u < 0.33) return mixColor(COLORS.amber, COLORS.rose, u / 0.33);
    if (u < 0.66) return mixColor(COLORS.rose, COLORS.violet, (u - 0.33) / 0.33);
    return mixColor(COLORS.violet, COLORS.cyan, (u - 0.66) / 0.34);
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`;
  }

  /* ========================================================================
     4D Geometry Builders
     ======================================================================== */

  // 8-Cell Tesseract: 16 vertices, 32 edges
  function buildTesseract() {
    const verts = [];
    for (let i = 0; i < 16; i++) {
      verts.push([
        i & 1 ? 1 : -1,
        i & 2 ? 1 : -1,
        i & 4 ? 1 : -1,
        i & 8 ? 1 : -1,
      ]);
    }
    const edges = [];
    for (let i = 0; i < 16; i++) {
      for (let b = 0; b < 4; b++) {
        const j = i ^ (1 << b);
        if (j > i) edges.push([i, j, b]);
      }
    }
    return { verts, edges };
  }

  // 24-Cell Hyper-Octahedron / Icositetrachoron: 24 vertices, 96 edges
  function build24Cell() {
    const verts = [];
    const s = 1.22;
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        for (const a of [-1, 1]) {
          for (const b of [-1, 1]) {
            const v = [0, 0, 0, 0];
            v[i] = a * s;
            v[j] = b * s;
            verts.push(v);
          }
        }
      }
    }
    const edges = [];
    const targetDistSq = 2 * s * s;
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        let d2 = 0;
        for (let k = 0; k < 4; k++) {
          const diff = verts[i][k] - verts[j][k];
          d2 += diff * diff;
        }
        if (Math.abs(d2 - targetDistSq) < 0.08) {
          edges.push([i, j, (i + j) % 4]);
        }
      }
    }
    return { verts, edges };
  }

  // Clifford Torus in R4 (flat torus embedded on S3)
  function buildCliffordTorus(uSteps = 14, vSteps = 12) {
    const verts = [];
    const edges = [];
    const r = 1.15;
    for (let iu = 0; iu < uSteps; iu++) {
      const u = (iu / uSteps) * TAU;
      for (let iv = 0; iv < vSteps; iv++) {
        const v = (iv / vSteps) * TAU;
        verts.push([
          r * Math.cos(u),
          r * Math.sin(u),
          r * Math.cos(v),
          r * Math.sin(v),
        ]);
      }
    }
    for (let iu = 0; iu < uSteps; iu++) {
      for (let iv = 0; iv < vSteps; iv++) {
        const idx = iu * vSteps + iv;
        const nextU = ((iu + 1) % uSteps) * vSteps + iv;
        const nextV = iu * vSteps + ((iv + 1) % vSteps);
        edges.push([idx, nextU, 0]);
        edges.push([idx, nextV, 2]);
      }
    }
    return { verts, edges };
  }

  function rotate4D(v, a) {
    let [x, y, z, w] = v;
    let c, s, nx, ny, nz, nw;

    // XY
    if (a.xy) {
      c = Math.cos(a.xy); s = Math.sin(a.xy);
      nx = x * c - y * s; ny = x * s + y * c;
      x = nx; y = ny;
    }
    // XZ
    if (a.xz) {
      c = Math.cos(a.xz); s = Math.sin(a.xz);
      nx = x * c - z * s; nz = x * s + z * c;
      x = nx; z = nz;
    }
    // YZ
    if (a.yz) {
      c = Math.cos(a.yz); s = Math.sin(a.yz);
      ny = y * c - z * s; nz = y * s + z * c;
      y = ny; z = nz;
    }
    // XW (4th dimension fold)
    if (a.xw) {
      c = Math.cos(a.xw); s = Math.sin(a.xw);
      nx = x * c - w * s; nw = x * s + w * c;
      x = nx; w = nw;
    }
    // YW (4th dimension fold)
    if (a.yw) {
      c = Math.cos(a.yw); s = Math.sin(a.yw);
      ny = y * c - w * s; nw = y * s + w * c;
      y = ny; w = nw;
    }
    // ZW (4th dimension fold)
    if (a.zw) {
      c = Math.cos(a.zw); s = Math.sin(a.zw);
      nz = z * c - w * s; nw = z * s + w * c;
      z = nz; w = nw;
    }
    return [x, y, z, w];
  }

  function project4Dto2D(v4, cx, cy, scale, d4 = 3.2, d3 = 4.2) {
    const [x, y, z, w] = v4;
    const p4 = d4 / (d4 - w);
    const x3 = x * p4;
    const y3 = y * p4;
    const z3 = z * p4;
    const p3 = d3 / (d3 - z3);
    return {
      x: cx + x3 * p3 * scale,
      y: cy + y3 * p3 * scale,
      z: z3,
      w,
      depth: p4 * p3,
    };
  }

  /* ========================================================================
     3D Geometry Builders
     ======================================================================== */

  function buildIcosahedron() {
    const t = (1 + Math.sqrt(5)) / 2;
    const raw = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
    ];
    const verts = raw.map(([x, y, z]) => {
      const len = Math.hypot(x, y, z);
      return [x / len * 1.45, y / len * 1.45, z / len * 1.45];
    });
    const faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];
    return { verts, faces };
  }

  function buildCrystallinePrism() {
    const verts = [];
    const faces = [];
    const sides = 8;
    const rOuter = 1.25;
    const rInner = 0.72;
    const h = 0.85;
    // Top apex (0) & bottom apex (1)
    verts.push([0, -1.65, 0], [0, 1.65, 0]);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU;
      verts.push([Math.cos(a) * rInner, -h, Math.sin(a) * rInner]);
      verts.push([Math.cos(a + Math.PI / sides) * rOuter, 0, Math.sin(a + Math.PI / sides) * rOuter]);
      verts.push([Math.cos(a) * rInner, h, Math.sin(a) * rInner]);
    }
    for (let i = 0; i < sides; i++) {
      const n = (i + 1) % sides;
      const t0 = 2 + i * 3, m0 = 3 + i * 3, b0 = 4 + i * 3;
      const t1 = 2 + n * 3, m1 = 3 + n * 3, b1 = 4 + n * 3;
      faces.push([0, t0, t1]);
      faces.push([t0, m0, t1]);
      faces.push([t1, m0, m1]);
      faces.push([m0, b0, b1]);
      faces.push([m0, b1, m1]);
      faces.push([1, b1, b0]);
    }
    return { verts, faces };
  }

  function buildTorusKnot(p = 3, q = 2, segs = 120) {
    const points = [];
    for (let i = 0; i < segs; i++) {
      const t = (i / segs) * TAU;
      const r = Math.cos(q * t) + 2.0;
      const x = r * Math.cos(p * t) * 0.56;
      const y = r * Math.sin(p * t) * 0.56;
      const z = -Math.sin(q * t) * 0.78;
      points.push([x, y, z]);
    }
    return { points };
  }

  function rotate3D(v, rx, ry, rz) {
    let [x, y, z] = v;
    let c = Math.cos(rx), s = Math.sin(rx);
    let ny = y * c - z * s, nz = y * s + z * c;
    y = ny; z = nz;

    c = Math.cos(ry); s = Math.sin(ry);
    let nx = x * c + z * s; nz = -x * s + z * c;
    x = nx; z = nz;

    c = Math.cos(rz); s = Math.sin(rz);
    nx = x * c - y * s; ny = x * s + y * c;
    return [nx, ny, z];
  }

  /* ========================================================================
     Canvas Helper (ResizeObserver + Visibility Auto-Pause)
     ======================================================================== */

  function createLoop(canvas, onDraw) {
    const ctx = canvas.getContext('2d', { alpha: true });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let visible = true;
    let destroyed = false;
    let lastTime = performance.now();

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMotion) {
        onDraw(ctx, width, height, 0.016, 1.2);
      }
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && !reduceMotion && !rafId && !destroyed) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    function tick(now) {
      rafId = null;
      if (destroyed || !visible) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (width > 0 && height > 0) {
        onDraw(ctx, width, height, dt, now / 1000);
      }
      if (!reduceMotion) {
        rafId = requestAnimationFrame(tick);
      }
    }

    if (reduceMotion) {
      requestAnimationFrame(() => {
        if (width > 0 && height > 0) onDraw(ctx, width, height, 0.016, 1.2);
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
     1. Hero 4D Hyper-Portal Engine (Tesseract + Spatiotemporal Echoes)
     ======================================================================== */

  function createHeroHyperEngine(canvas, options = {}) {
    const tesseract = buildTesseract();
    const trails = [];
    const maxTrails = 5;
    let time = 0;
    let scrollFactor = 0;

    // Interactive pointer state
    const pointer = {
      targetX: 0, targetY: 0,
      curX: 0, curY: 0,
      dragging: false,
      lastX: 0, lastY: 0,
      dragRotY: 0, dragRotX: 0,
      velY: 0, velX: 0,
    };

    // Orbiting particles in 4D space
    const sparks = Array.from({ length: 42 }, (_, i) => ({
      angle: (i / 42) * TAU,
      radius: 1.5 + (i % 7) * 0.22,
      speed: (0.25 + (i % 5) * 0.12) * (i % 2 ? 1 : -1),
      tilt: ((i * 1.37) % Math.PI) - Math.PI / 2,
      size: 1.1 + (i % 3) * 0.7,
      hue: i / 42,
    }));

    function onScroll() {
      scrollFactor = clamp(window.scrollY / Math.max(window.innerHeight, 600), 0, 1.5);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const host = options.interactiveHost || canvas;
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      pointer.targetX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.targetY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (pointer.dragging) {
        const dx = e.clientX - pointer.lastX;
        const dy = e.clientY - pointer.lastY;
        pointer.velY = dx * 0.012;
        pointer.velX = dy * 0.012;
        pointer.dragRotY += pointer.velY;
        pointer.dragRotX += pointer.velX;
        pointer.lastX = e.clientX;
        pointer.lastY = e.clientY;
      }
    });
    host.addEventListener('pointerdown', (e) => {
      pointer.dragging = true;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => {
      pointer.dragging = false;
    });
    host.addEventListener('pointerleave', () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
    });

    let telemetryTick = 0;

    return createLoop(canvas, (ctx, w, h, dt) => {
      time += dt;
      pointer.curX = lerp(pointer.curX, pointer.targetX, 0.07);
      pointer.curY = lerp(pointer.curY, pointer.targetY, 0.07);
      if (!pointer.dragging) {
        pointer.dragRotY += pointer.velY;
        pointer.dragRotX += pointer.velX;
        pointer.velY *= 0.94;
        pointer.velX *= 0.94;
      }

      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseScale = Math.min(w, h) * 0.235;

      // Subtle concentric orbital radar rings
      ctx.save();
      ctx.translate(cx, cy);
      for (let r = 1; r <= 3; r++) {
        ctx.beginPath();
        ctx.arc(0, 0, baseScale * (0.95 + r * 0.34), 0, TAU);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.06 - r * 0.012})`;
        ctx.lineWidth = 1;
        ctx.setLineDash(r === 2 ? [4, 10] : []);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      const angles = {
        xy: time * 0.22 + pointer.curX * 0.25,
        xz: time * 0.31 + pointer.dragRotY + pointer.curX * 0.45,
        yz: time * 0.19 + pointer.dragRotX + pointer.curY * 0.45,
        xw: time * 0.56 + scrollFactor * 1.45,
        yw: time * 0.37 - scrollFactor * 0.65,
        zw: time * 0.44 + pointer.curY * 0.35,
      };

      const projected = tesseract.verts.map((v) =>
        project4Dto2D(rotate4D(v, angles), cx, cy, baseScale, 3.15, 4.1)
      );

      // Push echo frame for 4D spatiotemporal wake
      if (Math.floor(time * 24) !== Math.floor((time - dt) * 24)) {
        trails.unshift(projected.map((p) => ({ x: p.x, y: p.y })));
        if (trails.length > maxTrails) trails.pop();
      }

      // Draw 4D spatiotemporal echo ghosts
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let tIdx = trails.length - 1; tIdx >= 1; tIdx--) {
        const ghost = trails[tIdx];
        const fade = (1 - tIdx / trails.length) * 0.14;
        const col = spectrumColor(0.65 + tIdx * 0.08 + time * 0.04);
        ctx.strokeStyle = rgba(col, fade);
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const [a, b] of tesseract.edges) {
          ctx.moveTo(ghost[a].x, ghost[a].y);
          ctx.lineTo(ghost[b].x, ghost[b].y);
        }
        ctx.stroke();
      }

      // Orbiting prismatic particles
      for (const sp of sparks) {
        const a = sp.angle + time * sp.speed;
        const px = Math.cos(a) * sp.radius;
        const py = Math.sin(a) * Math.sin(sp.tilt) * sp.radius;
        const pz = Math.sin(a) * Math.cos(sp.tilt) * sp.radius;
        const p3 = 4.2 / (4.2 - pz);
        const sx = cx + px * p3 * baseScale;
        const sy = cy + py * p3 * baseScale;
        const col = spectrumColor(sp.hue + time * 0.06);
        const alpha = clamp((p3 - 0.5) * 0.8, 0.12, 0.78);
        ctx.fillStyle = rgba(col, alpha);
        ctx.beginPath();
        ctx.arc(sx, sy, sp.size * p3 * 0.75, 0, TAU);
        ctx.fill();
      }

      // Depth-sorted edges of the active 4D Tesseract
      const sortedEdges = tesseract.edges
        .map(([i, j, axis]) => {
          const p1 = projected[i];
          const p2 = projected[j];
          return {
            p1, p2, axis,
            avgDepth: (p1.depth + p2.depth) * 0.5,
            avgW: (p1.w + p2.w) * 0.5,
          };
        })
        .sort((a, b) => a.avgDepth - b.avgDepth);

      for (const edge of sortedEdges) {
        const { p1, p2, axis, avgDepth, avgW } = edge;
        const c1 = spectrumColor(axis * 0.24 + (p1.w + 1.5) * 0.18 + time * 0.05);
        const c2 = spectrumColor(axis * 0.24 + (p2.w + 1.5) * 0.18 + time * 0.05);
        const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
        const strength = clamp((avgDepth - 0.45) * 1.15, 0.22, 1);
        const isWAxis = axis === 3;

        grad.addColorStop(0, rgba(c1, strength * (isWAxis ? 0.92 : 0.78)));
        grad.addColorStop(1, rgba(c2, strength * (isWAxis ? 0.92 : 0.78)));

        // Soft volumetric bloom stroke
        ctx.strokeStyle = rgba(c1, strength * 0.2);
        ctx.lineWidth = (isWAxis ? 6.5 : 4.2) * avgDepth;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // Crisp luminous core edge
        ctx.strokeStyle = grad;
        ctx.lineWidth = (isWAxis ? 2.1 : 1.45) * clamp(avgDepth, 0.7, 1.7);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // Traveling data photon on W-axis edges
        if (isWAxis && avgW > -0.3) {
          const pulse = (time * 0.8 + axis * 0.3 + p1.w) % 1;
          const tx = lerp(p1.x, p2.x, pulse);
          const ty = lerp(p1.y, p2.y, pulse);
          ctx.fillStyle = rgba(COLORS.white, strength * 0.85);
          ctx.beginPath();
          ctx.arc(tx, ty, 2 * avgDepth, 0, TAU);
          ctx.fill();
        }
      }

      // Glowing 4D Vertices with star flare on closest nodes
      for (const p of projected) {
        const col = spectrumColor((p.w + 1.4) * 0.32 + time * 0.05);
        const r = clamp(2.3 * p.depth, 1.6, 5.2);

        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4.2);
        glow.addColorStop(0, rgba(COLORS.white, 0.95));
        glow.addColorStop(0.28, rgba(col, 0.7));
        glow.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 4.2, 0, TAU);
        ctx.fill();

        if (p.depth > 1.05) {
          const flare = r * 2.6;
          ctx.strokeStyle = rgba(COLORS.white, 0.55);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x - flare, p.y);
          ctx.lineTo(p.x + flare, p.y);
          ctx.moveTo(p.x, p.y - flare);
          ctx.lineTo(p.x, p.y + flare);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Update telemetry readout cleanly at ~12fps
      telemetryTick += dt;
      if (options.onTelemetry && telemetryTick > 0.08) {
        telemetryTick = 0;
        options.onTelemetry({
          xw: ((angles.xw % TAU) + TAU) % TAU,
          zw: ((angles.zw % TAU) + TAU) % TAU,
          wFold: Math.sin(angles.xw),
        });
      }
    });
  }

  /* ========================================================================
     2. Interactive 2D · 3D · 4D Dimensions Studio Engine
     ======================================================================== */

  function createDimensionsLabEngine(canvas, options = {}) {
    const state = {
      dimension: options.initialDimension || '4d', // '2d' | '3d' | '4d'
      preset: 0,
      phase: 0.55,  // 0..1 controlled by W-axis / morph slider
      speed: 1.0,   // 0..2
      time: 0,
      dragging: false,
      lastX: 0, lastY: 0,
      rotX: 0.4, rotY: 0.6,
      velX: 0, velY: 0,
      pointerX: 0.5, pointerY: 0.5,
      pointerActive: false,
    };

    const geo4d = [buildTesseract(), build24Cell(), buildCliffordTorus(14, 10)];
    const geo3dIco = buildIcosahedron();
    const geo3dPrism = buildCrystallinePrism();
    const geo3dKnot = buildTorusKnot(3, 2, 140);
    const trails4d = [];

    // 3D particle halo
    const particles3d = Array.from({ length: 60 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 60);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 1.9 + (i % 4) * 0.25;
      return [
        Math.sin(phi) * Math.cos(theta) * rad,
        Math.cos(phi) * rad,
        Math.sin(phi) * Math.sin(theta) * rad,
      ];
    });

    canvas.addEventListener('pointerdown', (e) => {
      state.dragging = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      if (e.pointerType === 'mouse') {
        canvas.setPointerCapture?.(e.pointerId);
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      state.pointerX = clamp((e.clientX - r.left) / r.width);
      state.pointerY = clamp((e.clientY - r.top) / r.height);
      state.pointerActive = true;
      if (state.dragging) {
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        state.velY = dx * 0.01;
        state.velX = dy * 0.01;
        state.rotY += state.velY;
        state.rotX += state.velX;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
      }
    });
    canvas.addEventListener('pointerup', () => { state.dragging = false; });
    canvas.addEventListener('pointercancel', () => { state.dragging = false; });
    canvas.addEventListener('pointerleave', () => { state.pointerActive = false; });

    function drawBackgroundGrid(ctx, w, h) {
      const step = Math.max(28, Math.round(Math.min(w, h) / 14));
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = (w % step) / 2; x < w; x += step) {
        ctx.moveTo(x, 0); ctx.lineTo(x, h);
      }
      for (let y = (h % step) / 2; y < h; y += step) {
        ctx.moveTo(0, y); ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Radial studio glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, Math.min(w, h) * 0.55);
      const primary =
        state.dimension === '2d' ? COLORS.amber :
        state.dimension === '3d' ? COLORS.rose : COLORS.violet;
      glow.addColorStop(0, rgba(primary, 0.16));
      glow.addColorStop(0.55, rgba(COLORS.cyan, 0.05));
      glow.addColorStop(1, 'rgba(5, 5, 10, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    function draw2D(ctx, w, h) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const R = Math.min(w, h) * 0.36;
      const t = state.time;
      const phase = state.phase;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      if (state.preset === 0) {
        // Neo-Moroccan 12-Fold Geometric Star Tessellation + Swiss Editorial Rings
        const folds = Math.round(lerp(6, 16, phase));
        for (let ring = 0; ring < 4; ring++) {
          const rad = R * (0.35 + ring * 0.22);
          const rot = t * (0.18 + ring * 0.08) * (ring % 2 === 0 ? 1 : -1) + state.rotY;
          const col = spectrumColor(ring * 0.26 + t * 0.05);

          ctx.strokeStyle = rgba(col, 0.72 - ring * 0.1);
          ctx.lineWidth = ring === 1 ? 2 : 1.3;

          // Star polygon connecting every k-th vertex
          const skip = Math.max(2, Math.floor(folds / 3));
          ctx.beginPath();
          for (let i = 0; i <= folds; i++) {
            const a1 = rot + (i / folds) * TAU;
            const a2 = rot + ((i + skip) / folds) * TAU;
            ctx.moveTo(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad);
            ctx.lineTo(cx + Math.cos(a2) * rad, cy + Math.sin(a2) * rad);
          }
          ctx.stroke();

          // Concentric architectural orbit circles + anchor ticks
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, TAU);
          ctx.strokeStyle = rgba(col, 0.24);
          ctx.lineWidth = 1;
          ctx.stroke();

          for (let i = 0; i < folds; i++) {
            const a = rot + (i / folds) * TAU;
            const vx = cx + Math.cos(a) * rad;
            const vy = cy + Math.sin(a) * rad;
            ctx.fillStyle = rgba(COLORS.white, 0.85);
            ctx.beginPath();
            ctx.arc(vx, vy, ring === 2 ? 2.6 : 1.8, 0, TAU);
            ctx.fill();
          }
        }
      } else if (state.preset === 1) {
        // Harmonic Lissajous Kinetic Ribbons
        const layers = 6;
        const aFreq = 3 + Math.round(phase * 4);
        const bFreq = 2 + Math.round((1 - phase) * 3);
        for (let l = 0; l < layers; l++) {
          const col = spectrumColor(l / layers + t * 0.06);
          ctx.strokeStyle = rgba(col, 0.65);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          const steps = 220;
          for (let i = 0; i <= steps; i++) {
            const u = (i / steps) * TAU;
            const d = l * 0.14 + t * 0.7 + state.rotY;
            const x = cx + Math.sin(aFreq * u + d) * R * (0.95 - l * 0.06);
            const y = cy + Math.sin(bFreq * u + state.rotX) * R * (0.85 - l * 0.05);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else {
        // Interactive 2D Pointer Vector Flow Field
        const cols = 16;
        const rows = 10;
        const px = state.pointerActive ? state.pointerX * w : cx + Math.cos(t) * R * 0.4;
        const py = state.pointerActive ? state.pointerY * h : cy + Math.sin(t * 1.3) * R * 0.35;
        const cellW = (w * 0.82) / cols;
        const cellH = (h * 0.78) / rows;
        const ox = w * 0.09 + cellW * 0.5;
        const oy = h * 0.11 + cellH * 0.5;
        for (let ix = 0; ix < cols; ix++) {
          for (let iy = 0; iy < rows; iy++) {
            const x = ox + ix * cellW;
            const y = oy + iy * cellH;
            const dx = px - x;
            const dy = py - y;
            const dist = Math.hypot(dx, dy) + 1;
            const wave = Math.sin(ix * 0.45 + iy * 0.35 + t * 2) * (0.5 + phase * 1.5);
            const angle = Math.atan2(dy, dx) + wave * 0.65;
            const len = clamp(cellW * 0.68 * (1 + 110 / (dist + 60)), 10, cellW * 0.92);
            const col = spectrumColor((angle / TAU + 1) % 1);
            const alpha = clamp(0.28 + 140 / (dist + 90), 0.25, 0.95);
            ctx.strokeStyle = rgba(col, alpha);
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x - Math.cos(angle) * len * 0.45, y - Math.sin(angle) * len * 0.45);
            ctx.lineTo(x + Math.cos(angle) * len * 0.55, y + Math.sin(angle) * len * 0.55);
            ctx.stroke();
          }
        }
      }

      // Precision 2D Swiss crosshair around cursor
      if (state.pointerActive) {
        const mx = state.pointerX * w;
        const my = state.pointerY * h;
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx - 14, my); ctx.lineTo(mx + 14, my);
        ctx.moveTo(mx, my - 14); ctx.lineTo(mx, my + 14);
        ctx.stroke();
      }
      ctx.restore();
    }

    function draw3D(ctx, w, h) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = Math.min(w, h) * 0.24;
      const t = state.time;
      const rx = state.rotX + t * 0.35;
      const ry = state.rotY + t * 0.52;
      const rz = t * 0.18 + (state.phase - 0.5) * 1.6;
      const d3 = 4.6;

      ctx.save();
      // Orbiting depth-sorted 3D particles
      for (let i = 0; i < particles3d.length; i++) {
        const [x, y, z] = rotate3D(particles3d[i], rx * 0.4, ry * 0.5, rz * 0.3);
        const p = d3 / (d3 - z);
        const col = spectrumColor(i / particles3d.length + t * 0.05);
        ctx.fillStyle = rgba(col, clamp((p - 0.55) * 0.9, 0.1, 0.72));
        ctx.beginPath();
        ctx.arc(cx + x * p * scale, cy + y * p * scale, clamp(p * 1.8, 0.8, 3.2), 0, TAU);
        ctx.fill();
      }

      if (state.preset === 2) {
        // Glowing 3D Torus Knot Tube
        ctx.globalCompositeOperation = 'lighter';
        const pts = geo3dKnot.points.map((v, idx) => {
          const breath = 1 + Math.sin(idx * 0.12 + t * 2.4) * 0.14 * state.phase;
          const rv = rotate3D([v[0] * breath, v[1] * breath, v[2] * breath], rx, ry, rz);
          const p = d3 / (d3 - rv[2]);
          return { x: cx + rv[0] * p * scale, y: cy + rv[1] * p * scale, z: rv[2], p, idx };
        });

        const segs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          segs.push({ a, b, z: (a.z + b.z) * 0.5, i });
        }
        segs.sort((u, v) => u.z - v.z);

        for (const s of segs) {
          const col = spectrumColor(s.i / pts.length + t * 0.07);
          const depth = clamp((s.a.p - 0.55) * 1.15, 0.2, 1);
          ctx.lineCap = 'round';
          // Outer volumetric glass glow
          ctx.strokeStyle = rgba(col, depth * 0.25);
          ctx.lineWidth = 14 * s.a.p;
          ctx.beginPath();
          ctx.moveTo(s.a.x, s.a.y);
          ctx.lineTo(s.b.x, s.b.y);
          ctx.stroke();
          // Sharp luminous filament
          ctx.strokeStyle = rgba(col, depth * 0.95);
          ctx.lineWidth = 3.2 * s.a.p;
          ctx.beginPath();
          ctx.moveTo(s.a.x, s.a.y);
          ctx.lineTo(s.b.x, s.b.y);
          ctx.stroke();
        }
      } else {
        // Faceted Sculptural 3D Glass Mesh (Icosahedron or Crystalline Prism)
        const mesh = state.preset === 0 ? geo3dIco : geo3dPrism;
        const morph = 1 + Math.sin(t * 1.8) * 0.08 * state.phase;
        const transformed = mesh.verts.map((v, i) => {
          const spike = 1 + (i % 2 ? 0.18 : -0.06) * (state.phase - 0.3);
          const rv = rotate3D([v[0] * morph * spike, v[1] * morph * spike, v[2] * morph * spike], rx, ry, rz);
          const p = d3 / (d3 - rv[2]);
          return { x: cx + rv[0] * p * scale, y: cy + rv[1] * p * scale, rx: rv[0], ry: rv[1], rz: rv[2], p };
        });

        const light = [0.45, -0.55, 0.7];
        const sortedFaces = mesh.faces
          .map((f, idx) => {
            const a = transformed[f[0]], b = transformed[f[1]], c = transformed[f[2]];
            const ux = b.rx - a.rx, uy = b.ry - a.ry, uz = b.rz - a.rz;
            const vx = c.rx - a.rx, vy = c.ry - a.ry, vz = c.rz - a.rz;
            let nx = uy * vz - uz * vy;
            let ny = uz * vx - ux * vz;
            let nz = ux * vy - uy * vx;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            nx /= nLen; ny /= nLen; nz /= nLen;
            const ndotl = Math.abs(nx * light[0] + ny * light[1] + nz * light[2]);
            return { a, b, c, z: (a.rz + b.rz + c.rz) / 3, ndotl, idx };
          })
          .sort((u, v) => u.z - v.z);

        for (const face of sortedFaces) {
          const col = spectrumColor(face.idx / mesh.faces.length + t * 0.04);
          const fillAlpha = 0.08 + face.ndotl * 0.26;
          ctx.beginPath();
          ctx.moveTo(face.a.x, face.a.y);
          ctx.lineTo(face.b.x, face.b.y);
          ctx.lineTo(face.c.x, face.c.y);
          ctx.closePath();

          ctx.fillStyle = rgba(col, fillAlpha);
          ctx.fill();

          ctx.strokeStyle = rgba(mixColor(col, COLORS.white, face.ndotl * 0.45), 0.25 + face.ndotl * 0.65);
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }

        // Specular vertices
        ctx.globalCompositeOperation = 'lighter';
        for (const v of transformed) {
          const glow = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, 8 * v.p);
          glow.addColorStop(0, 'rgba(255,255,255,0.9)');
          glow.addColorStop(0.4, rgba(COLORS.rose, 0.45));
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(v.x, v.y, 8 * v.p, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function draw4D(ctx, w, h, dt) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = Math.min(w, h) * 0.23;
      const t = state.time;
      const poly = geo4d[state.preset] || geo4d[0];
      const wFold = state.phase * TAU;

      const angles = {
        xy: t * 0.2,
        xz: state.rotY + t * 0.28,
        yz: state.rotX + t * 0.19,
        xw: wFold + t * 0.48,
        yw: t * 0.34,
        zw: wFold * 0.6 + t * 0.42,
      };

      const projected = poly.verts.map((v) =>
        project4Dto2D(rotate4D(v, angles), cx, cy, scale, 3.25, 4.25)
      );

      if (Math.floor(t * 20) !== Math.floor((t - dt) * 20)) {
        trails4d.unshift({ preset: state.preset, pts: projected.map((p) => ({ x: p.x, y: p.y })) });
        if (trails4d.length > 5) trails4d.pop();
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Spatiotemporal 4D ghost trails
      for (let ti = trails4d.length - 1; ti >= 1; ti--) {
        const tr = trails4d[ti];
        if (tr.preset !== state.preset) continue;
        const alpha = (1 - ti / trails4d.length) * 0.14;
        ctx.strokeStyle = rgba(spectrumColor(0.55 + ti * 0.08 + t * 0.05), alpha);
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const [a, b] of poly.edges) {
          ctx.moveTo(tr.pts[a].x, tr.pts[a].y);
          ctx.lineTo(tr.pts[b].x, tr.pts[b].y);
        }
        ctx.stroke();
      }

      // Main depth-sorted 4D edges
      const isDense = poly.edges.length > 80;
      const sortedEdges = poly.edges
        .map(([i, j, axis]) => {
          const p1 = projected[i];
          const p2 = projected[j];
          return { p1, p2, axis, depth: (p1.depth + p2.depth) * 0.5 };
        })
        .sort((a, b) => a.depth - b.depth);

      for (const e of sortedEdges) {
        const c1 = spectrumColor(e.axis * 0.25 + (e.p1.w + 1.5) * 0.22 + t * 0.05);
        const c2 = spectrumColor(e.axis * 0.25 + (e.p2.w + 1.5) * 0.22 + t * 0.05);
        const strength = clamp((e.depth - 0.45) * 1.1, 0.18, 1);

        if (!isDense) {
          ctx.strokeStyle = rgba(c1, strength * 0.18);
          ctx.lineWidth = 5.5 * e.depth;
          ctx.beginPath();
          ctx.moveTo(e.p1.x, e.p1.y);
          ctx.lineTo(e.p2.x, e.p2.y);
          ctx.stroke();
        }

        const grad = ctx.createLinearGradient(e.p1.x, e.p1.y, e.p2.x, e.p2.y);
        grad.addColorStop(0, rgba(c1, strength * (isDense ? 0.62 : 0.9)));
        grad.addColorStop(1, rgba(c2, strength * (isDense ? 0.62 : 0.9)));
        ctx.strokeStyle = grad;
        ctx.lineWidth = (isDense ? 1.15 : 1.85) * clamp(e.depth, 0.7, 1.55);
        ctx.beginPath();
        ctx.moveTo(e.p1.x, e.p1.y);
        ctx.lineTo(e.p2.x, e.p2.y);
        ctx.stroke();
      }

      // Luminous vertices
      const vertStep = projected.length > 40 ? 2 : 1;
      for (let i = 0; i < projected.length; i += vertStep) {
        const p = projected[i];
        const col = spectrumColor((p.w + 1.5) * 0.3 + t * 0.05);
        const r = clamp((isDense ? 1.7 : 2.6) * p.depth, 1.2, 4.8);
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.8);
        glow.addColorStop(0, 'rgba(255,255,255,0.95)');
        glow.addColorStop(0.35, rgba(col, 0.65));
        glow.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 3.8, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    const loop = createLoop(canvas, (ctx, w, h, dt) => {
      state.time += dt * state.speed;
      if (!state.dragging) {
        state.rotY += state.velY;
        state.rotX += state.velX;
        state.velY *= 0.94;
        state.velX *= 0.94;
      }

      ctx.clearRect(0, 0, w, h);
      drawBackgroundGrid(ctx, w, h);

      if (state.dimension === '2d') draw2D(ctx, w, h);
      else if (state.dimension === '3d') draw3D(ctx, w, h);
      else draw4D(ctx, w, h, dt);
    });

    return {
      setDimension(dim) {
        state.dimension = dim;
        state.preset = 0;
        trails4d.length = 0;
        loop.renderOnce();
      },
      setPreset(idx) {
        state.preset = idx;
        trails4d.length = 0;
        loop.renderOnce();
      },
      setPhase(v) {
        state.phase = clamp(v, 0, 1);
        loop.renderOnce();
      },
      setSpeed(v) {
        state.speed = clamp(v, 0, 2.5);
      },
      getState: () => ({ ...state }),
      destroy: loop.destroy,
    };
  }

  /* ========================================================================
     3. Subtle Ambient Starfield / Cosmic Dust Canvas
     ======================================================================== */

  function createAmbientField(canvas) {
    const count = 58;
    const stars = Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.25 + Math.random() * 0.75,
      r: 0.7 + Math.random() * 1.5,
      twinkle: Math.random() * TAU,
      hue: i / count,
    }));
    let px = 0, py = 0, tx = 0, ty = 0;

    window.addEventListener('pointermove', (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 28;
      ty = (e.clientY / window.innerHeight - 0.5) * 20;
    }, { passive: true });

    return createLoop(canvas, (ctx, w, h, dt, now) => {
      px = lerp(px, tx, 0.05);
      py = lerp(py, ty, 0.05);
      ctx.clearRect(0, 0, w, h);

      for (const s of stars) {
        s.y -= dt * 0.008 * s.z;
        if (s.y < -0.05) s.y = 1.05;
        const x = s.x * w + px * s.z;
        const y = s.y * h + py * s.z;
        const alpha = (0.2 + 0.5 * (0.5 + 0.5 * Math.sin(now * 1.4 + s.twinkle))) * s.z;
        const col = spectrumColor(s.hue);
        ctx.fillStyle = rgba(mixColor(COLORS.white, col, 0.45), alpha);
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, TAU);
        ctx.fill();
      }
    });
  }

  window.MorouhiEngines = {
    createHeroHyperEngine,
    createDimensionsLabEngine,
    createAmbientField,
  };
})();
