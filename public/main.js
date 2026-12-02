/* ==========================================================================
   Morouhi Portfolio — Interactive Motion & 2D / 3D / 4D Studio Controller
   Progressive enhancement · Reduced-motion & touch aware · Zero dependencies
   ========================================================================== */

(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

  /* ========================================================================
     1. Live Morocco (Casablanca) Clock
     ======================================================================== */
  const clockNodes = document.querySelectorAll('[data-morocco-time]');
  function updateMoroccoTime() {
    if (!clockNodes.length) return;
    try {
      const formatted = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Casablanca',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date());
      clockNodes.forEach((el) => { el.textContent = `${formatted} MA`; });
    } catch {
      // Fallback safely if ICU timezone unavailable
    }
  }
  updateMoroccoTime();
  setInterval(updateMoroccoTime, 30000);

  /* ========================================================================
     2. Mobile Navigation Drawer
     ======================================================================== */
  const navToggle = document.querySelector('.nav-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const drawerCloseBtns = document.querySelectorAll('[data-close-drawer]');

  function setDrawerOpen(open) {
    if (!drawer || !navToggle) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    navToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('no-scroll', open);
  }

  navToggle?.addEventListener('click', () => {
    const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
    setDrawerOpen(!isOpen);
  });
  drawerCloseBtns.forEach((btn) => btn.addEventListener('click', () => setDrawerOpen(false)));

  /* ========================================================================
     3. Scroll Reveal Observer
     ======================================================================== */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  /* ========================================================================
     4. Header Scroll Glass, Progress Bar, Process Spine & Mission Split
     ======================================================================== */
  const header = document.querySelector('.site-header');
  const progressBar = document.querySelector('.progress');
  const stepsEl = document.querySelector('.steps');
  const supportsScrollTimeline = CSS.supports('animation-timeline: scroll()');
  const supportsViewTimeline = CSS.supports('animation-timeline: view()');
  let lastY = window.scrollY;

  const mission = document.querySelector('[data-split]');
  let missionWords = [];
  if (mission) {
    const text = mission.textContent.trim().replace(/\s+/g, ' ');
    const words = text.split(' ');
    mission.setAttribute('aria-label', text);
    mission.textContent = '';
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = word;
      mission.append(span);
      if (i < words.length - 1) mission.append(' ');
    });
    missionWords = [...mission.querySelectorAll('.w')];
  }

  function onScroll() {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle('scrolled', y > 36);
      header.classList.toggle('hidden', y > lastY && y > 440 && !drawer?.classList.contains('is-open'));
    }
    lastY = y;

    if (!supportsScrollTimeline && progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.setProperty('--progress', max > 0 ? y / max : 0);
    }

    if (!supportsViewTimeline && stepsEl && !reduceMotion) {
      const r = stepsEl.getBoundingClientRect();
      stepsEl.style.setProperty('--fill', clamp((window.innerHeight * 0.65 - r.top) / Math.max(r.height, 1)));
    }

    if (missionWords.length && !reduceMotion) {
      const sectionRect = mission.closest('.mission')?.getBoundingClientRect();
      if (sectionRect) {
        const p = clamp((window.innerHeight * 0.72 - sectionRect.top) / (sectionRect.height * 0.68));
        const lit = Math.round(p * missionWords.length);
        missionWords.forEach((w, i) => w.classList.toggle('lit', i < lit));
      }
    }
  }

  let scrollTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        onScroll();
        scrollTicking = false;
      });
    },
    { passive: true }
  );
  onScroll();

  /* ========================================================================
     5. Initialize Live 2D / 3D / 4D Visual Engines
     ======================================================================== */
  const engines = window.MorouhiEngines;

  // Ambient hero cosmic starfield
  const ambientCanvas = document.getElementById('ambient-canvas');
  if (ambientCanvas && engines?.createAmbientField) {
    engines.createAmbientField(ambientCanvas);
  }

  // Hero 4D Tesseract Hyper-Portal
  const hero4dCanvas = document.getElementById('hero-4d-canvas');
  const heroPortal = document.getElementById('hero-portal');
  const heroCoords = document.getElementById('hero-4d-coords');
  if (hero4dCanvas && engines?.createHeroHyperEngine) {
    const coordNums = heroCoords ? heroCoords.querySelectorAll('strong') : [];
    engines.createHeroHyperEngine(hero4dCanvas, {
      interactiveHost: hero4dCanvas,
      onTelemetry({ xw, zw }) {
        if (coordNums[0]) coordNums[0].textContent = xw.toFixed(2);
        if (coordNums[1]) coordNums[1].textContent = zw.toFixed(2);
      },
    });
  }

  /* ========================================================================
     6. Interactive 2D · 3D · 4D Dimensions Studio Workbench
     ======================================================================== */
  const DIM_META = {
    '2d': {
      tag: '2ND DIMENSION · VECTOR & MOTION',
      heading: '2D Geometric Precision & Kinetic Vector Art',
      desc: 'Crisp mathematical star tessellations, harmonic Lissajous ribbons, and pointer-reactive vector flow fields inspired by Swiss grids and Moroccan geometric craft.',
      phaseLabel: 'Symmetry / Harmonic Fold',
      proj: 'R² Vector Plane',
      lightboxIndex: 0,
      presets: ['Star Tessellation', 'Lissajous Ribbons', 'Vector Flow'],
    },
    '3d': {
      tag: '3RD DIMENSION · SPATIAL & DEPTH',
      heading: '3D Spatial Sculptures & Optical Depth',
      desc: 'Real-time depth-sorted 3D faceted crystal meshes, dynamic Fresnel-inspired rim lighting, volumetric torus knots, and orbital particle halos.',
      phaseLabel: 'Spatial Morph / Amplitude',
      proj: 'R³ → R² Perspective',
      lightboxIndex: 1,
      presets: ['Geodesic Mesh', 'Crystal Prism', 'Torus Knot'],
    },
    '4d': {
      tag: '4TH DIMENSION · SPACETIME POLYTOPES',
      heading: '4D Hyperdimensional Polytopes',
      desc: 'True 4D coordinates (x, y, z, w) rotated across XW, YW, and ZW hyper-planes, projected stereographically into 3D space with luminous temporal echo trails.',
      phaseLabel: 'W-Axis Fold / Rotation',
      proj: 'R⁴ → R³ → R²',
      lightboxIndex: 2,
      presets: ['Tesseract (8-Cell)', '24-Cell Diamond', 'Clifford 4D Torus'],
    },
  };

  const workbench = document.querySelector('.studio-workbench');
  const labCanvas = document.getElementById('lab-canvas');
  let labEngine = null;

  if (workbench && labCanvas && engines?.createDimensionsLabEngine) {
    labEngine = engines.createDimensionsLabEngine(labCanvas, { initialDimension: '4d' });

    const dimTabs = workbench.querySelectorAll('.dim-tab');
    const viewBtns = workbench.querySelectorAll('.view-btn');
    const studioArts = workbench.querySelectorAll('.studio-art');
    const presetContainer = document.getElementById('preset-pills');
    const statusPill = document.getElementById('studio-status');
    const dimTag = document.getElementById('dim-tag');
    const dimHeading = document.getElementById('dim-heading');
    const dimDesc = document.getElementById('dim-desc');
    const phaseLabel = document.getElementById('phase-label');
    const specProj = document.getElementById('spec-proj');
    const sliderPhase = document.getElementById('slider-phase');
    const sliderSpeed = document.getElementById('slider-speed');
    const phaseVal = document.getElementById('phase-val');
    const speedVal = document.getElementById('speed-val');
    const studioExpandBtn = document.getElementById('studio-expand');

    let currentDim = '4d';
    let currentPreset = 0;

    function updateStatusPill() {
      const meta = DIM_META[currentDim];
      const pName = meta.presets[currentPreset] || '';
      if (statusPill) statusPill.textContent = `${currentDim.toUpperCase()} · ${pName}`;
    }

    function renderPresetButtons(dim) {
      if (!presetContainer) return;
      const meta = DIM_META[dim];
      presetContainer.innerHTML = '';
      meta.presets.forEach((label, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `preset-pill${idx === currentPreset ? ' is-active' : ''}`;
        btn.dataset.preset = String(idx);
        btn.textContent = label;
        btn.addEventListener('click', () => {
          currentPreset = idx;
          presetContainer.querySelectorAll('.preset-pill').forEach((b, bi) => {
            b.classList.toggle('is-active', bi === idx);
          });
          labEngine.setPreset(idx);
          updateStatusPill();
        });
        presetContainer.append(btn);
      });
    }

    function activateDimension(dim) {
      if (!DIM_META[dim]) return;
      currentDim = dim;
      currentPreset = 0;
      workbench.dataset.dimension = dim;

      dimTabs.forEach((tab) => {
        const active = tab.dataset.dim === dim;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });

      studioArts.forEach((img) => {
        img.classList.toggle('is-visible', img.dataset.art === dim);
      });

      const meta = DIM_META[dim];
      if (dimTag) dimTag.textContent = meta.tag;
      if (dimHeading) dimHeading.textContent = meta.heading;
      if (dimDesc) dimDesc.textContent = meta.desc;
      if (phaseLabel) phaseLabel.textContent = meta.phaseLabel;
      if (specProj) specProj.textContent = meta.proj;

      renderPresetButtons(dim);
      labEngine.setDimension(dim);
      updateStatusPill();
    }

    dimTabs.forEach((tab) => {
      tab.addEventListener('click', () => activateDimension(tab.dataset.dim));
    });

    viewBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.view;
        workbench.dataset.viewMode = mode;
        viewBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    sliderPhase?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (phaseVal) phaseVal.textContent = `${val}%`;
      labEngine.setPhase(val / 100);
    });

    sliderSpeed?.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      if (speedVal) speedVal.textContent = `${val.toFixed(1)}×`;
      labEngine.setSpeed(val);
    });

    studioExpandBtn?.addEventListener('click', () => {
      openLightbox(DIM_META[currentDim].lightboxIndex);
    });

    // Triptych "Load X in Studio" deep-link buttons
    document.querySelectorAll('[data-activate-dim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetDim = btn.dataset.activateDim;
        activateDimension(targetDim);
        workbench.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
    });

    // Initialize clean preset labels
    renderPresetButtons('4d');
    updateStatusPill();

    // Subtle pointer sheen & artwork parallax inside studio viewport
    const viewport = document.getElementById('studio-viewport');
    if (viewport && finePointer && !reduceMotion) {
      viewport.addEventListener('pointermove', (e) => {
        const r = viewport.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        viewport.style.setProperty('--vx', `${x * 100}%`);
        viewport.style.setProperty('--vy', `${y * 100}%`);
        viewport.style.setProperty('--sx', `${(0.5 - x) * 18}px`);
        viewport.style.setProperty('--sy', `${(0.5 - y) * 14}px`);
      });
      viewport.addEventListener('pointerleave', () => {
        viewport.style.setProperty('--sx', '0px');
        viewport.style.setProperty('--sy', '0px');
      });
    }
  }

  /* ========================================================================
     7. Fullscreen Bespoke Artwork Lightbox Modal
     ======================================================================== */
  const ARTWORK_GALLERY = [
    {
      src: '/assets/art-2d.jpg',
      badge: '2D VECTOR ARTWORK',
      title: '2D Geometric Precision',
      desc: 'Flat Swiss-modernist architecture fused with Moroccan eight-fold star geometry, concentric arcs, and luminous hairline symmetry.',
    },
    {
      src: '/assets/art-3d.jpg',
      badge: '3D SCULPTURAL RENDER',
      title: '3D Optical Titanium & Crystal Sculpture',
      desc: 'Cinema-grade brushed dark titanium, beveled crystal glass monoliths with raytraced dispersion, and orbital fiber-optic light arcs.',
    },
    {
      src: '/assets/art-4d.jpg',
      badge: '4D HYPERSPACE ARTWORK',
      title: '4D Tesseract Spatiotemporal Manifold',
      desc: 'Nested crystalline 4D hypercube unfolding through time-echo refractive glass planes and chromatic light ribbons.',
    },
    {
      src: '/assets/showcase-saas.jpg',
      badge: '3D SAAS ARCHITECTURE',
      title: 'Multi-Tenant SaaS Platforms',
      desc: 'Isometric dark-frosted glass analytics layers representing high-throughput Laravel, Vue.js, Nuxt.js, and PostgreSQL SaaS platforms.',
    },
    {
      src: '/assets/showcase-mobile.jpg',
      badge: '3D MOBILE ECOSYSTEMS',
      title: 'Cross-Platform iOS & Android Applications',
      desc: 'Exploded spatial UI architecture suspended over matte titanium mobile hardware, powered by unified cloud REST APIs.',
    },
    {
      src: '/assets/showcase-automation.jpg',
      badge: '4D AUTOMATION ENGINE',
      title: 'Business Automation & API Pipelines',
      desc: 'Orbital smoked-glass rings and glowing fiber-optic data streams symbolizing resilient automated workflows and custom software.',
    },
  ];

  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbBadge = document.getElementById('lightbox-badge');
  const lbTitle = document.getElementById('lightbox-title');
  const lbDesc = document.getElementById('lightbox-desc');
  let lbIndex = 0;

  function renderLightbox(index) {
    lbIndex = ((index % ARTWORK_GALLERY.length) + ARTWORK_GALLERY.length) % ARTWORK_GALLERY.length;
    const item = ARTWORK_GALLERY[lbIndex];
    if (lbImg) {
      lbImg.src = item.src;
      lbImg.alt = item.title;
    }
    if (lbBadge) lbBadge.textContent = item.badge;
    if (lbTitle) lbTitle.textContent = item.title;
    if (lbDesc) lbDesc.textContent = item.desc;
  }

  function openLightbox(index) {
    if (!lightbox) return;
    renderLightbox(index);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  document.querySelectorAll('[data-open-lightbox]').forEach((btn) => {
    const idx = Number(btn.dataset.openLightbox);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openLightbox(idx);
    });
    const mediaImg = btn.closest('.art-card-media, .showcase-media')?.querySelector('img');
    mediaImg?.addEventListener('click', () => openLightbox(idx));
  });

  document.querySelectorAll('[data-close-lightbox]').forEach((el) => {
    el.addEventListener('click', closeLightbox);
  });

  document.getElementById('lb-prev')?.addEventListener('click', () => renderLightbox(lbIndex - 1));
  document.getElementById('lb-next')?.addEventListener('click', () => renderLightbox(lbIndex + 1));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lightbox?.classList.contains('is-open')) closeLightbox();
      if (drawer?.classList.contains('is-open')) setDrawerOpen(false);
    } else if (lightbox?.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') renderLightbox(lbIndex - 1);
      if (e.key === 'ArrowRight') renderLightbox(lbIndex + 1);
    }
  });

  /* ========================================================================
     8. Share / Copy Portfolio Link Pill
     ======================================================================== */
  const copyBtn = document.getElementById('copy-link-btn');
  const copyText = document.getElementById('copy-link-text');
  if (copyBtn && copyText) {
    let copyTimer;
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        copyBtn.classList.add('copied');
        copyText.textContent = 'Link copied ✓';
      } catch {
        copyText.textContent = 'morouhi.dev ✓';
      }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyBtn.classList.remove('copied');
        copyText.textContent = 'Share portfolio ⧉';
      }, 2400);
    });
  }

  /* ========================================================================
     9. Desktop Pointer Craft: Spotlight, Custom Halo, 3D Tilt & Magnetic Pull
     ======================================================================== */
  if (!reduceMotion && finePointer) {
    // Hero spotlight
    const hero = document.querySelector('.hero');
    hero?.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
      hero.style.setProperty('--my', `${e.clientY - r.top}px`);
    });

    // Hero 4D Portal subtle 3D parallax tilt
    if (heroPortal) {
      heroPortal.addEventListener('pointermove', (e) => {
        const r = heroPortal.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        heroPortal.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
        heroPortal.style.setProperty('--rx', `${(0.5 - y) * 9}deg`);
        heroPortal.style.setProperty('--px', `${(0.5 - x) * 16}px`);
        heroPortal.style.setProperty('--py', `${(0.5 - y) * 16}px`);
      });
      heroPortal.addEventListener('pointerleave', () => {
        heroPortal.style.setProperty('--rx', '0deg');
        heroPortal.style.setProperty('--ry', '0deg');
        heroPortal.style.setProperty('--px', '0px');
        heroPortal.style.setProperty('--py', '0px');
      });
    }

    // 3D Tilt + pointer-tracking glow on Service & Triptych Art Cards
    document.querySelectorAll('.card, .art-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--cx', `${x * 100}%`);
        card.style.setProperty('--cy', `${y * 100}%`);
        card.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
        card.style.setProperty('--rx', `${(0.5 - y) * 9}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    // Magnetic buttons & pills
    document.querySelectorAll('.magnetic').forEach((el) => {
      const inner = el.querySelector('span');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * 0.22}px, ${dy * 0.3}px)`;
        if (inner) inner.style.transform = `translate(${dx * 0.08}px, ${dy * 0.12}px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
        if (inner) inner.style.transform = '';
      });
    });

    // Custom smooth trailing cursor halo
    const ring = document.querySelector('.cursor-ring');
    const dot = document.querySelector('.cursor-dot');
    if (ring && dot) {
      let mx = -100, my = -100;
      let rx = -100, ry = -100;
      let active = false;

      window.addEventListener('pointermove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
        if (!active) {
          active = true;
          rx = mx; ry = my;
          document.body.classList.add('has-cursor');
          requestAnimationFrame(animateRing);
        }
      }, { passive: true });

      document.addEventListener('pointerleave', () => {
        document.body.classList.remove('has-cursor');
      });
      document.addEventListener('pointerenter', () => {
        if (active) document.body.classList.add('has-cursor');
      });

      const interactiveSelector = 'a, button, input, .portal-canvas, .studio-canvas';
      document.addEventListener('pointerover', (e) => {
        if (e.target.closest(interactiveSelector)) {
          document.body.classList.add('cursor-hover');
        }
      });
      document.addEventListener('pointerout', (e) => {
        if (e.target.closest(interactiveSelector)) {
          document.body.classList.remove('cursor-hover');
        }
      });

      function animateRing() {
        rx += (mx - rx) * 0.16;
        ry += (my - ry) * 0.16;
        ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
        requestAnimationFrame(animateRing);
      }
    }
  }
})();
