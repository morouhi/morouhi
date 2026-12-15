/* ==========================================================================
   Mohamed Rouhi — Interactive Portfolio Controller
   Paper/Ink theme · Live Canvas Chart · Interactive UI Demos · API Simulator
   ========================================================================== */

(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  function withAlpha(color, alpha) {
    const c = color.trim();
    if (c.startsWith('#') && c.length === 7) {
      const r = parseInt(c.slice(1, 3), 16);
      const g = parseInt(c.slice(3, 5), 16);
      const b = parseInt(c.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return c;
  }

  /* ========================================================================
     1. Paper / Ink Theme Switcher (Zero Flash, Persisted)
     ======================================================================== */
  const rootEl = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function syncThemeUI() {
    const cur = rootEl.getAttribute('data-theme') || 'paper';
    if (themeLabel) themeLabel.textContent = cur === 'paper' ? 'Ink' : 'Paper';
    if (themeColorMeta) themeColorMeta.setAttribute('content', cur === 'paper' ? '#f5f2eb' : '#11100f');
  }

  themeBtn?.addEventListener('click', () => {
    const next = rootEl.getAttribute('data-theme') === 'ink' ? 'paper' : 'ink';
    rootEl.setAttribute('data-theme', next);
    try { localStorage.setItem('morouhi-theme', next); } catch {}
    syncThemeUI();
    drawHeroChart?.();
    drawApiPipeline?.();
  });
  syncThemeUI();

  /* ========================================================================
     2. Live Morocco Time (Casablanca GMT)
     ======================================================================== */
  const clocks = document.querySelectorAll('[data-morocco-time]');
  function updateClock() {
    try {
      const t = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Casablanca',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date());
      clocks.forEach((el) => { el.textContent = `${t} GMT`; });
    } catch {}
  }
  updateClock();
  setInterval(updateClock, 30000);

  /* ========================================================================
     3. Toast Notification Helper
     ======================================================================== */
  const toastEl = document.getElementById('toast');
  let toastTimer;
  function showToast(msg, ms = 2800) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.setAttribute('aria-hidden', 'false');
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
      toastEl.setAttribute('aria-hidden', 'true');
    }, ms);
  }

  /* ========================================================================
     4. Mobile Fullscreen Menu
     ======================================================================== */
  const menuBtn = document.querySelector('.menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');

  function setMenuOpen(open) {
    if (!menuBtn || !mobileMenu) return;
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('no-scroll', open);
  }

  menuBtn?.addEventListener('click', () => {
    setMenuOpen(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  document.querySelectorAll('[data-close-menu]').forEach((el) => {
    el.addEventListener('click', () => setMenuOpen(false));
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu?.classList.contains('is-open')) setMenuOpen(false);
  });

  /* ========================================================================
     5. Header Scroll Glass, Reading Bar, Scroll Reveals & Active Nav Spy
     ======================================================================== */
  const header = document.querySelector('.site-header');
  const readBar = document.querySelector('.read-bar');
  const browserFrame = document.querySelector('.browser-frame');
  const phoneFrame = document.querySelector('.phone-frame');
  const processGrid = document.getElementById('process-grid');
  const processSteps = processGrid ? [...processGrid.querySelectorAll('.proc-step')] : [];
  let lastY = window.scrollY;

  // Split manifesto headline into words for smooth scroll illumination
  const manifesto = document.querySelector('[data-split-words]');
  let manifestoWords = [];
  if (manifesto) {
    const plain = manifesto.textContent.trim().replace(/\s+/g, ' ');
    manifesto.setAttribute('aria-label', plain);
    const walkAndWrap = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        const parts = node.textContent.split(/(\s+)/);
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(part);
          } else {
            const sp = document.createElement('span');
            sp.className = 'mw';
            sp.setAttribute('aria-hidden', 'true');
            sp.textContent = part;
            frag.append(sp);
          }
        }
        node.replaceWith(frag);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        [...node.childNodes].forEach(walkAndWrap);
      }
    };
    [...manifesto.childNodes].forEach(walkAndWrap);
    manifestoWords = [...manifesto.querySelectorAll('.mw')];
  }

  function onScroll() {
    const y = window.scrollY;
    header?.classList.toggle('scrolled', y > 24);
    header?.classList.toggle('hidden', y > lastY && y > 420 && !mobileMenu?.classList.contains('is-open'));
    lastY = y;
    if (readBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      readBar.style.setProperty('--progress', max > 0 ? y / max : 0);
    }

    if (!reduceMotion) {
      // Subtle physical Z-layer parallax between Hero browser and mobile phone
      if (browserFrame && phoneFrame && window.innerWidth > 680) {
        const p = Math.min(1, Math.max(0, y / Math.max(window.innerHeight, 650)));
        browserFrame.style.setProperty('--scroll-browser', `${p * 18}px`);
        phoneFrame.style.setProperty('--scroll-phone', `${p * -26}px`);
      }

      // Process horizontal progress rail + sequential step illumination
      if (processGrid) {
        const r = processGrid.getBoundingClientRect();
        const fill = Math.min(1, Math.max(0, (window.innerHeight * 0.78 - r.top) / Math.max(r.height + 160, 1)));
        processGrid.style.setProperty('--proc-fill', fill.toFixed(3));
        processSteps.forEach((step, idx) => {
          step.classList.toggle('is-lit', fill >= idx * 0.24 + 0.06);
        });
      }

      // Manifesto scroll-scrubbed word illumination
      if (manifestoWords.length && manifesto) {
        const r = manifesto.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (window.innerHeight * 0.85 - r.top) / (window.innerHeight * 0.55)));
        const count = Math.round(p * manifestoWords.length);
        manifestoWords.forEach((w, i) => w.classList.toggle('is-lit', i < count));
      }
    }
  }

  let scrollTick = false;
  window.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => { onScroll(); scrollTick = false; });
  }, { passive: true });
  onScroll();

  const revealObs = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          revealObs.unobserve(e.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  document.querySelectorAll('.reveal, .reveal-rule').forEach((el) => revealObs.observe(el));

  const navLinks = [...document.querySelectorAll('.site-nav a[data-nav]')];
  const spyObs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === entry.target.id));
        }
      }
    },
    { rootMargin: '-30% 0px -60% 0px', threshold: 0.01 }
  );
  navLinks.forEach((a) => {
    const sec = document.getElementById(a.dataset.nav);
    if (sec) spyObs.observe(sec);
  });

  /* ========================================================================
     6. Hero Interactive Canvas Chart (7D / 30D / 12M Smooth Morph + Hover)
     ======================================================================== */
  const heroChartCanvas = document.getElementById('hero-chart-canvas');
  const heroRev = document.getElementById('hero-kpi-rev');
  const heroDelta = document.getElementById('hero-kpi-delta');
  const heroLat = document.getElementById('hero-kpi-lat');
  const phoneOrders = document.getElementById('phone-orders');

  const CHART_DATA = {
    '7d':  { rev: 12480,  revFmt: (v) => `$${Math.round(v).toLocaleString()}`, delta: '+11.2%', lat: '34 ms', orders: '142',  bars: [36, 52, 48, 72, 64, 88], pts: [0.38, 0.46, 0.42, 0.62, 0.58, 0.78, 0.86, 0.82, 0.88, 0.90] },
    '30d': { rev: 48920,  revFmt: (v) => `$${Math.round(v).toLocaleString()}`, delta: '+18.4%', lat: '38 ms', orders: '584',  bars: [42, 68, 55, 88, 76, 95], pts: [0.22, 0.34, 0.31, 0.48, 0.54, 0.51, 0.68, 0.72, 0.84, 0.91] },
    '12m': { rev: 542600, revFmt: (v) => `$${Math.round(v).toLocaleString()}`, delta: '+64.0%', lat: '36 ms', orders: '6.4k', bars: [28, 44, 58, 70, 84, 98], pts: [0.16, 0.25, 0.32, 0.40, 0.49, 0.57, 0.65, 0.74, 0.84, 0.95] },
  };

  const phoneBarEls = [...document.querySelectorAll('.phone-bars span')];
  let activeRange = '30d';
  let displayedPts = [...CHART_DATA['30d'].pts];
  let displayedRev = CHART_DATA['30d'].rev;
  let revealProgress = reduceMotion ? 1 : 0;
  let chartHoverIdx = -1;
  let chartMorphRaf = null;
  let drawHeroChart = null;

  if (heroChartCanvas) {
    const ctx = heroChartCanvas.getContext('2d');
    let cw = 0, ch = 0;

    function cssVar(name) {
      return getComputedStyle(rootEl).getPropertyValue(name).trim();
    }

    drawHeroChart = function renderChart() {
      const rect = heroChartCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = rect.width;
      ch = rect.height;
      heroChartCanvas.width = Math.round(cw * dpr);
      heroChartCanvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const accent = cssVar('--accent') || '#c84b24';
      const ink = cssVar('--ink') || '#121110';
      const bg = cssVar('--bg') || '#f5f2eb';
      const line = cssVar('--line') || 'rgba(18,17,16,0.12)';
      const pts = displayedPts;

      ctx.clearRect(0, 0, cw, ch);

      const padX = 16;
      const padTop = 18;
      const padBot = 16;
      const plotW = cw - padX * 2;
      const plotH = ch - padTop - padBot;

      // Subtle architectural horizontal guides
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const gy = Math.round(padTop + (plotH * i) / 3) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padX, gy);
        ctx.lineTo(cw - padX, gy);
        ctx.stroke();
      }

      const coords = pts.map((v, i) => ({
        x: padX + (plotW * i) / (pts.length - 1),
        y: padTop + plotH * (1 - v),
      }));

      // Clip progressively during intro draw-in
      ctx.save();
      if (revealProgress < 1) {
        ctx.beginPath();
        ctx.rect(0, 0, padX + plotW * revealProgress + 8, ch);
        ctx.clip();
      }

      // Smooth quadratic curve
      ctx.beginPath();
      ctx.moveTo(coords[0].x, coords[0].y);
      for (let i = 0; i < coords.length - 1; i++) {
        const xc = (coords[i].x + coords[i + 1].x) * 0.5;
        const yc = (coords[i].y + coords[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(coords[i].x, coords[i].y, xc, yc);
      }
      const last = coords[coords.length - 1];
      ctx.lineTo(last.x, last.y);

      const fillPath = new Path2D();
      fillPath.moveTo(coords[0].x, ch - padBot);
      fillPath.lineTo(coords[0].x, coords[0].y);
      for (let i = 0; i < coords.length - 1; i++) {
        const xc = (coords[i].x + coords[i + 1].x) * 0.5;
        const yc = (coords[i].y + coords[i + 1].y) * 0.5;
        fillPath.quadraticCurveTo(coords[i].x, coords[i].y, xc, yc);
      }
      fillPath.lineTo(last.x, last.y);
      fillPath.lineTo(last.x, ch - padBot);
      fillPath.closePath();

      const grad = ctx.createLinearGradient(0, padTop, 0, ch - padBot);
      grad.addColorStop(0, withAlpha(accent, 0.22));
      grad.addColorStop(1, withAlpha(accent, 0));
      ctx.fillStyle = grad;
      ctx.fill(fillPath);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      if (revealProgress >= 0.96) {
        const focusIdx = chartHoverIdx >= 0 && chartHoverIdx < coords.length ? chartHoverIdx : coords.length - 1;
        const fp = coords[focusIdx];
        ctx.strokeStyle = line;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(fp.x, padTop);
        ctx.lineTo(fp.x, ch - padBot);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = bg;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Crisp floating hover value tag when scrubbing
        if (chartHoverIdx >= 0) {
          const val = Math.round(CHART_DATA[activeRange].rev * (0.45 + pts[focusIdx] * 0.65));
          const label = `$${val.toLocaleString()}`;
          ctx.font = '500 10px "IBM Plex Mono", monospace';
          const tw = ctx.measureText(label).width + 14;
          const bx = Math.min(cw - tw - 8, Math.max(8, fp.x - tw / 2));
          const by = Math.max(6, fp.y - 28);
          ctx.fillStyle = ink;
          ctx.beginPath();
          ctx.roundRect?.(bx, by, tw, 20, 6);
          if (!ctx.roundRect) ctx.rect(bx, by, tw, 20);
          ctx.fill();
          ctx.fillStyle = bg;
          ctx.textAlign = 'center';
          ctx.fillText(label, bx + tw / 2, by + 13.5);
        }
      }
    };

    function morphToRange(nextRange) {
      const fromPts = [...displayedPts];
      const toPts = CHART_DATA[nextRange].pts;
      const fromRev = displayedRev;
      const toRev = CHART_DATA[nextRange].rev;
      if (reduceMotion) {
        displayedPts = [...toPts];
        displayedRev = toRev;
        if (heroRev) heroRev.textContent = CHART_DATA[nextRange].revFmt(toRev);
        drawHeroChart();
        return;
      }
      if (chartMorphRaf) cancelAnimationFrame(chartMorphRaf);
      const start = performance.now();
      const dur = 620;
      function step(now) {
        const t = Math.min(1, (now - start) / dur);
        const ease = 1 - Math.pow(1 - t, 3);
        displayedPts = toPts.map((target, i) => fromPts[i] + (target - fromPts[i]) * ease);
        displayedRev = fromRev + (toRev - fromRev) * ease;
        if (heroRev) heroRev.textContent = CHART_DATA[nextRange].revFmt(displayedRev);
        drawHeroChart();
        if (t < 1) chartMorphRaf = requestAnimationFrame(step);
      }
      chartMorphRaf = requestAnimationFrame(step);
    }

    // Smooth left-to-right entrance draw on first load
    if (!reduceMotion) {
      const t0 = performance.now() + 260;
      function introDraw(now) {
        if (now < t0) { requestAnimationFrame(introDraw); return; }
        const t = Math.min(1, (now - t0) / 950);
        revealProgress = 1 - Math.pow(1 - t, 3);
        drawHeroChart();
        if (t < 1) requestAnimationFrame(introDraw);
      }
      requestAnimationFrame(introDraw);
    }

    new ResizeObserver(drawHeroChart).observe(heroChartCanvas);
    drawHeroChart();

    heroChartCanvas.addEventListener('pointermove', (e) => {
      const r = heroChartCanvas.getBoundingClientRect();
      const pts = displayedPts;
      const idx = Math.round(((e.clientX - r.left) / r.width) * (pts.length - 1));
      chartHoverIdx = Math.max(0, Math.min(pts.length - 1, idx));
      drawHeroChart();
    });
    heroChartCanvas.addEventListener('pointerleave', () => {
      chartHoverIdx = -1;
      drawHeroChart();
    });

    document.querySelectorAll('[data-chart-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRange = btn.dataset.chartRange;
        chartHoverIdx = -1;
        document.querySelectorAll('[data-chart-range]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        const d = CHART_DATA[activeRange];
        if (heroDelta) heroDelta.textContent = d.delta;
        if (heroLat) heroLat.textContent = d.lat;
        if (phoneOrders) phoneOrders.textContent = d.orders;
        phoneBarEls.forEach((bar, idx) => {
          if (d.bars[idx] != null) bar.style.setProperty('--h', `${d.bars[idx]}%`);
        });
        morphToRange(activeRange);
      });
    });
  }

  // Subtle physical tilt + magnetic pull on desktop fine pointers
  const tiltStage = document.getElementById('hero-tilt-stage');
  if (finePointer && !reduceMotion) {
    if (tiltStage) {
      tiltStage.addEventListener('pointermove', (e) => {
        const r = tiltStage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        tiltStage.style.setProperty('--ry', `${(x - 0.5) * 6.5}deg`);
        tiltStage.style.setProperty('--rx', `${(0.5 - y) * 5.5}deg`);
      });
      tiltStage.addEventListener('pointerleave', () => {
        tiltStage.style.setProperty('--rx', '0deg');
        tiltStage.style.setProperty('--ry', '0deg');
      });
    }

    document.querySelectorAll('.magnetic').forEach((el) => {
      const inner = el.querySelector('span');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * 0.16}px, ${dy * 0.24}px)`;
        if (inner) inner.style.transform = `translate(${dx * 0.06}px, ${dy * 0.1}px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
        if (inner) inner.style.transform = '';
      });
    });
  }

  /* ========================================================================
     7. Section 01 — Interactive Product Craft Switcher & 4 Live Demos
     ======================================================================== */
  const craftTabs = document.querySelectorAll('.craft-tab');
  const demoPanels = document.querySelectorAll('.demo-panel');

  craftTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.demo;
      craftTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      demoPanels.forEach((p) => {
        p.classList.toggle('is-active', p.dataset.demoPanel === target);
      });
      if (target === 'automation') {
        requestAnimationFrame(() => {
          drawApiPipeline?.();
          triggerApiPulse?.();
        });
      }
    });
  });

  // Demo 1: SaaS Sub-Views
  const saasBtns = document.querySelectorAll('[data-saas-view]');
  const saasPanels = document.querySelectorAll('[data-saas-panel]');
  saasBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.saasView;
      saasBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      saasPanels.forEach((p) => p.classList.toggle('is-active', p.dataset.saasPanel === v));
    });
  });

  // Demo 2: Mobile Screen Tabs
  const mTabs = document.querySelectorAll('[data-m-tab]');
  const mScreens = document.querySelectorAll('[data-m-screen]');
  mTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.mTab;
      mTabs.forEach((b) => b.classList.toggle('is-active', b === btn));
      mScreens.forEach((s) => s.classList.toggle('is-active', s.dataset.mScreen === v));
    });
  });

  // Demo 3: E-Commerce Interactive Variant & Live Subtotal
  const ecomBox = document.getElementById('ecom-preview-box');
  const ecomFinishName = document.getElementById('ecom-finish-name');
  const ecomQtyEl = document.getElementById('ecom-qty');
  const ecomTotalEl = document.getElementById('ecom-total');
  const ecomBtnPrice = document.getElementById('ecom-btn-price');
  const ecomCheckoutBtn = document.getElementById('ecom-checkout-btn');
  let ecomPrice = 180;
  let ecomQty = 1;

  function updateEcomTotal() {
    const sum = `$${ecomPrice * ecomQty}`;
    if (ecomQtyEl) ecomQtyEl.textContent = String(ecomQty);
    if (ecomTotalEl) ecomTotalEl.textContent = sum;
    if (ecomBtnPrice) ecomBtnPrice.textContent = sum;
  }

  document.querySelectorAll('.swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('is-active', s === sw));
      if (ecomBox) ecomBox.setAttribute('data-finish', sw.dataset.finish);
      if (ecomFinishName) ecomFinishName.textContent = sw.dataset.label;
      ecomPrice = Number(sw.dataset.price || 180);
      updateEcomTotal();
    });
  });

  document.getElementById('ecom-dec')?.addEventListener('click', () => {
    ecomQty = Math.max(1, ecomQty - 1);
    updateEcomTotal();
  });
  document.getElementById('ecom-inc')?.addEventListener('click', () => {
    ecomQty = Math.min(9, ecomQty + 1);
    updateEcomTotal();
  });
  ecomCheckoutBtn?.addEventListener('click', () => {
    showToast(`Checkout demo: ${ecomQty} × ${ecomFinishName?.textContent || 'Item'} ($${ecomPrice * ecomQty})`);
  });

  // Demo 4: Live Interactive API & Automation Pipeline Canvas
  const apiCanvas = document.getElementById('api-flow-canvas');
  const apiConsole = document.getElementById('api-console');
  const apiTriggerBtn = document.getElementById('api-trigger-btn');
  let drawApiPipeline = null;
  let triggerApiPulse = null;

  if (apiCanvas) {
    const ctx = apiCanvas.getContext('2d');
    const nodes = ['Client', 'Laravel API', 'Queue', 'PostgreSQL'];
    const sampleEvents = [
      { code: '201 Created', msg: 'POST /api/v1/orders — validated, queued & persisted in 36ms' },
      { code: '200 OK', msg: 'POST /api/v1/webhooks/stripe — subscription synced in 28ms' },
      { code: '202 Accepted', msg: 'POST /api/v1/reports/export — background worker dispatched in 22ms' },
      { code: '200 OK', msg: 'GET /api/v1/mobile/sync — delta payload delivered in 31ms' },
    ];
    let eventIdx = 0;
    let pulseProgress = -1; // 0..1 across pipeline
    let raf = null;

    function getVar(v) {
      return getComputedStyle(rootEl).getPropertyValue(v).trim();
    }

    drawApiPipeline = function renderPipe() {
      const r = apiCanvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = r.width;
      const h = r.height;
      apiCanvas.width = Math.round(w * dpr);
      apiCanvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const ink = getVar('--ink') || '#121110';
      const bg = getVar('--bg') || '#f5f2eb';
      const muted = getVar('--muted') || '#78716c';
      const line = getVar('--line-strong') || 'rgba(18,17,16,0.22)';
      const accent = getVar('--accent') || '#c84b24';
      const signal = getVar('--signal') || '#1b7a48';

      ctx.clearRect(0, 0, w, h);

      const pad = Math.min(54, w * 0.11);
      const cy = h * 0.46;
      const xs = nodes.map((_, i) => pad + ((w - pad * 2) * i) / (nodes.length - 1));

      // Connector lines
      ctx.strokeStyle = line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xs[0], cy);
      ctx.lineTo(xs[xs.length - 1], cy);
      ctx.stroke();

      // Active pulse beam
      if (pulseProgress >= 0 && pulseProgress <= 1) {
        const px = xs[0] + (xs[xs.length - 1] - xs[0]) * pulseProgress;
        const grad = ctx.createLinearGradient(Math.max(xs[0], px - 60), cy, px, cy);
        grad.addColorStop(0, withAlpha(accent, 0));
        grad.addColorStop(1, accent);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.max(xs[0], px - 60), cy);
        ctx.lineTo(px, cy);
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(px, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nodes
      xs.forEach((x, idx) => {
        const nodeT = idx / (nodes.length - 1);
        const lit = pulseProgress >= nodeT - 0.04 && pulseProgress <= nodeT + 0.18;
        const done = pulseProgress >= 0.99 && idx === nodes.length - 1;

        ctx.fillStyle = bg;
        ctx.strokeStyle = done ? signal : lit ? accent : line;
        ctx.lineWidth = lit || done ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.arc(x, cy, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = done ? signal : lit ? accent : ink;
        ctx.beginPath();
        ctx.arc(x, cy, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = lit || done ? ink : muted;
        ctx.font = `500 ${w < 380 ? 10 : 11}px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(nodes[idx], x, cy + 32);
      });
    };

    triggerApiPulse = function startPulse() {
      const ev = sampleEvents[eventIdx % sampleEvents.length];
      eventIdx++;
      if (reduceMotion) {
        pulseProgress = 1;
        drawApiPipeline();
        if (apiConsole) {
          apiConsole.innerHTML = `<span class="console-code">${ev.code}</span><span class="console-msg">${ev.msg}</span>`;
        }
        return;
      }
      if (raf) cancelAnimationFrame(raf);
      const start = performance.now();
      const duration = 950;
      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        pulseProgress = t;
        drawApiPipeline();
        if (t < 1) {
          raf = requestAnimationFrame(step);
        } else {
          if (apiConsole) {
            apiConsole.innerHTML = `<span class="console-code">${ev.code}</span><span class="console-msg">${ev.msg}</span>`;
          }
        }
      }
      raf = requestAnimationFrame(step);
    };

    new ResizeObserver(drawApiPipeline).observe(apiCanvas);
    apiTriggerBtn?.addEventListener('click', triggerApiPulse);
  }

  /* ========================================================================
     8. FAQ Single-Open Accordions
     ======================================================================== */
  const faqRows = document.querySelectorAll('.faq-row');
  faqRows.forEach((row) => {
    row.addEventListener('toggle', () => {
      if (!row.open) return;
      faqRows.forEach((other) => { if (other !== row && other.open) other.open = false; });
    });
  });

  /* ========================================================================
     9. Stationery Project Note Builder + Prefill Triggers
     ======================================================================== */

  /* ========================================================================
     NFC Digital Business Card · Save Contact · Share · Mobile Dock
     ======================================================================== */
  const cardDialog = document.getElementById('vcard');
  const dock = document.querySelector('.mobile-dock');
  const cardUrl = `${location.origin}/card`;

  function openCard() {
    if (!cardDialog || cardDialog.open) return;
    cardDialog.showModal();
  }

  function closeCard() {
    cardDialog?.close();
  }

  document.querySelectorAll('[data-open-card]').forEach((btn) => btn.addEventListener('click', openCard));
  document.querySelectorAll('[data-close-card]').forEach((btn) => btn.addEventListener('click', closeCard));

  // Light-dismiss fallback where <dialog closedby="any"> is not supported (Safari).
  if (cardDialog && !('closedBy' in HTMLDialogElement.prototype)) {
    cardDialog.addEventListener('click', (event) => {
      if (event.target !== cardDialog) return;
      const r = cardDialog.getBoundingClientRect();
      const inside = r.top <= event.clientY && event.clientY <= r.bottom
        && r.left <= event.clientX && event.clientX <= r.right;
      if (!inside) closeCard();
    });
  }

  // Opened from the NFC card (/card redirects to /?card) or a #card link.
  const params = new URLSearchParams(location.search);
  const seenKey = 'morouhi-card-seen';
  const alreadySeen = () => { try { return sessionStorage.getItem(seenKey) === '1'; } catch { return false; } };
  const markSeen = () => { try { sessionStorage.setItem(seenKey, '1'); } catch {} };
  cardDialog?.addEventListener('close', markSeen);

  if (params.has('card') || params.has('nfc') || location.hash === '#card') {
    // Drop the flag so a refresh or shared link lands on the plain portfolio.
    history.replaceState(null, '', location.pathname);
    requestAnimationFrame(openCard);
  } else if (
    // NFC taps (and QR scans) open the page with no referrer on a phone. Visitors arriving
    // from LinkedIn, Google, etc. carry a referrer and see the normal portfolio instead.
    matchMedia('(pointer: coarse)').matches
    && !document.referrer
    && !location.hash
    && !alreadySeen()
  ) {
    setTimeout(openCard, 350);
  }

  document.querySelectorAll('[data-save-contact]').forEach((link) => {
    link.addEventListener('click', () => {
      // Android browsers always download .vcf files; tell people the one extra tap.
      if (/Android/i.test(navigator.userAgent)) {
        showToast('Contact downloaded — tap “Open” below, then choose Contacts to save.', 7000);
      } else {
        showToast('Opening contact card — tap “Add to Contacts” / “Save”.');
      }
    });
  });

  document.querySelector('[data-share-card]')?.addEventListener('click', async () => {
    const data = {
      title: 'Mohamed Rouhi — Software Engineer',
      text: 'Mohamed Rouhi · Full-stack web & mobile software engineer',
      url: cardUrl,
    };
    if (navigator.share) {
      try { await navigator.share(data); } catch {}
      return;
    }
    try {
      await navigator.clipboard.writeText(cardUrl);
      showToast('Card link copied to clipboard.');
    } catch {
      showToast(cardUrl);
    }
  });

  // Dock: hide while the contact section/footer (which repeat these actions) are on screen.
  if (dock && 'IntersectionObserver' in window) {
    const watched = [document.getElementById('contact'), document.querySelector('.site-footer')].filter(Boolean);
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      dock.classList.toggle('is-hidden', visible.size > 0);
    }, { threshold: 0.15 });
    watched.forEach((el) => io.observe(el));
  }

  const scopeTags = document.querySelectorAll('#note-scopes .pick-tag');
  const timeTags = document.querySelectorAll('#note-times .pick-tag');
  const noteInput = document.getElementById('note-details');
  const notePreview = document.getElementById('note-preview');
  const noteCopyBtn = document.getElementById('note-copy-btn');
  const noteCopyLabel = document.getElementById('note-copy-label');
  const noteLinkedinBtn = document.getElementById('note-linkedin-btn');
  const noteWhatsappBtn = document.getElementById('note-whatsapp-btn');
  const copyPhoneBtn = document.getElementById('copy-phone-btn');

  copyPhoneBtn?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('+212621070690'); } catch {}
    showToast('Phone number +212 621 070 690 copied.');
  });

  const chosenScopes = new Set(['Web Application']);
  let chosenTime = 'Fast MVP (2–4 weeks)';

  function buildNote() {
    const scope = [...chosenScopes].join(', ') || 'Custom Software';
    const extra = noteInput?.value.trim();
    let txt = `Hi Mohamed — I'd like to discuss a project.\nScope: ${scope}\nTimeline: ${chosenTime}`;
    if (extra) txt += `\nNote: ${extra}`;
    return txt;
  }

  function renderNote() {
    if (notePreview) notePreview.textContent = buildNote();
  }

  scopeTags.forEach((tag) => {
    tag.addEventListener('click', () => {
      const s = tag.dataset.scope;
      if (chosenScopes.has(s) && chosenScopes.size > 1) {
        chosenScopes.delete(s);
        tag.classList.remove('is-active');
      } else {
        chosenScopes.add(s);
        tag.classList.add('is-active');
      }
      renderNote();
    });
  });

  timeTags.forEach((tag) => {
    tag.addEventListener('click', () => {
      chosenTime = tag.dataset.time;
      timeTags.forEach((t) => t.classList.toggle('is-active', t === tag));
      renderNote();
    });
  });

  noteInput?.addEventListener('input', renderNote);
  renderNote();

  async function copyNote() {
    try { await navigator.clipboard.writeText(buildNote()); } catch {}
  }

  let resetTimer;
  noteCopyBtn?.addEventListener('click', async () => {
    await copyNote();
    if (noteCopyLabel) noteCopyLabel.textContent = 'Copied ✓';
    showToast('Project note copied to clipboard.');
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      if (noteCopyLabel) noteCopyLabel.textContent = 'Copy note';
    }, 2400);
  });

  noteWhatsappBtn?.addEventListener('click', () => {
    const encoded = encodeURIComponent(buildNote());
    showToast('Opening WhatsApp with your project note.');
    window.open(`https://wa.me/212621070690?text=${encoded}`, '_blank', 'noopener,noreferrer');
  });

  noteLinkedinBtn?.addEventListener('click', async () => {
    await copyNote();
    showToast('Note copied — opening LinkedIn.');
    window.open('https://linkedin.com/in/morouhi', '_blank', 'noopener,noreferrer');
  });

  // Prefill from Interactive Demos & Engagement Strip
  const noteCard = document.getElementById('project-note');
  document.querySelectorAll('[data-prefill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const scope = btn.dataset.prefill;
      chosenScopes.clear();
      chosenScopes.add(scope);
      scopeTags.forEach((t) => t.classList.toggle('is-active', t.dataset.scope === scope));
      renderNote();
      noteCard?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      showToast(`Selected "${scope}" in your project note.`);
    });
  });

  document.querySelectorAll('[data-prefill-time]').forEach((btn) => {
    btn.addEventListener('click', () => {
      chosenTime = btn.dataset.prefillTime;
      timeTags.forEach((t) => t.classList.toggle('is-active', t.dataset.time === chosenTime));
      renderNote();
      noteCard?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      showToast(`Selected "${chosenTime}" in your project note.`);
    });
  });
})();
