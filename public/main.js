/* ==========================================================================
   Morouhi Portfolio — Executive Interactive Controller
   Solutions filter · Blueprint modals · Architecture switcher · Brief builder
   ========================================================================== */

(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

  /* ========================================================================
     1. Live Morocco (Casablanca) Local Time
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
      // Safe fallback
    }
  }
  updateMoroccoTime();
  setInterval(updateMoroccoTime, 30000);

  /* ========================================================================
     2. Mobile Navigation Drawer
     ======================================================================== */
  const navToggle = document.querySelector('.nav-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const toastEl = document.getElementById('toast');
  let toastTimer;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.setAttribute('aria-hidden', 'false');
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
      toastEl.setAttribute('aria-hidden', 'true');
    }, 3000);
  }

  function setDrawerOpen(open) {
    if (!drawer || !navToggle) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    navToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('no-scroll', open);
  }

  navToggle?.addEventListener('click', () => {
    setDrawerOpen(navToggle.getAttribute('aria-expanded') !== 'true');
  });
  document.querySelectorAll('[data-close-drawer]').forEach((el) => {
    el.addEventListener('click', () => setDrawerOpen(false));
  });

  /* ========================================================================
     3. Scroll Reveals, Header Glass, Scroll Progress & Mission Word Lighting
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

  // Active section Scroll-Spy for Desktop Navbar
  const navLinks = [...document.querySelectorAll('.desktop-nav a[data-nav]')];
  if (navLinks.length) {
    const spySections = navLinks
      .map((a) => document.getElementById(a.dataset.nav))
      .filter(Boolean);
    const spyObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === id));
          }
        }
      },
      { rootMargin: '-32% 0px -58% 0px', threshold: 0.01 }
    );
    spySections.forEach((sec) => spyObserver.observe(sec));
  }

  // Crisp single-open FAQ accordion polish
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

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
        const p = clamp((window.innerHeight * 0.72 - sectionRect.top) / (sectionRect.height * 0.66));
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
     4. Initialize Spatial Visual Engines
     ======================================================================== */
  const engines = window.MorouhiEngines;

  const ambientCanvas = document.getElementById('ambient-canvas');
  if (ambientCanvas && engines?.createSpatialAuroraField) {
    engines.createSpatialAuroraField(ambientCanvas);
  }

  const heroAuraCanvas = document.getElementById('hero-aura-canvas');
  if (heroAuraCanvas && engines?.createHeroSpatialAura) {
    engines.createHeroSpatialAura(heroAuraCanvas);
  }

  const archCanvas = document.getElementById('arch-flow-canvas');
  let archFlow = null;
  if (archCanvas && engines?.createArchitectureFlowEngine) {
    archFlow = engines.createArchitectureFlowEngine(archCanvas);
  }

  /* ========================================================================
     5. Interactive Solutions Filter
     ======================================================================== */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const solutionCards = document.querySelectorAll('.solution-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      solutionCards.forEach((card) => {
        const match = cat === 'all' || card.dataset.category === cat;
        card.classList.toggle('is-hidden', !match);
        if (match) card.classList.add('is-in');
      });
    });
  });

  /* ========================================================================
     6. Interactive Full-Stack Architecture Layer Switcher
     ======================================================================== */
  const TIER_LABELS = [
    'TIER 01 · WEB & MOBILE INTERFACES',
    'TIER 02 · LARAVEL & REST API CORE',
    'TIER 03 · DATABASE, DOCKER & CLOUD',
  ];
  const archTiers = document.querySelectorAll('.arch-tier');
  const archBadge = document.getElementById('arch-active-badge');

  archTiers.forEach((tierBtn) => {
    tierBtn.addEventListener('click', () => {
      const idx = Number(tierBtn.dataset.tier);
      archTiers.forEach((b) => {
        const active = b === tierBtn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (archBadge) archBadge.textContent = TIER_LABELS[idx] || TIER_LABELS[0];
      archFlow?.setTier(idx);
    });
  });

  /* ========================================================================
     7. Client Solution Blueprint Modal
     ======================================================================== */
  const BLUEPRINTS = {
    saas: {
      tag: 'SAAS & WEB PLATFORMS',
      serviceName: 'SaaS Platform',
      img: '/assets/showcase-saas.jpg',
      title: 'Multi-Tenant SaaS & Web Dashboards',
      summary:
        'Built for founders and companies turning an idea or internal process into a scalable recurring-revenue software platform.',
      deliverables: [
        'Multi-tenant user authentication, roles & team permissions',
        'Real-time executive analytics & responsive Vue / Nuxt dashboards',
        'Subscription billing, invoicing, and automated onboarding flows',
        'Clean Laravel REST API + PostgreSQL / MySQL schema tuned for growth',
        'Dockerized CI/CD cloud deployment with documentation & handoff',
      ],
      stack: ['PHP / Laravel', 'Vue.js', 'Nuxt.js', 'PostgreSQL', 'Docker', 'REST APIs'],
      delivery: '4–10 Weeks · Weekly Live Demos',
    },
    mobile: {
      tag: 'IOS & ANDROID MOBILE APPS',
      serviceName: 'Mobile App',
      img: '/assets/showcase-mobile.jpg',
      title: 'Cross-Platform Mobile Ecosystems',
      summary:
        'Give your customers a fast, modern mobile app on both iOS and Android powered by a single unified cloud backend.',
      deliverables: [
        'Smooth iOS & Android mobile interfaces designed for daily retention',
        'Shared, secure REST API powering mobile and web admin panels together',
        'Push notifications, real-time sync, and resilient offline handling',
        'Admin dashboard to manage users, content, and metrics effortlessly',
        'App Store & Google Play release preparation and post-launch support',
      ],
      stack: ['iOS & Android', 'JavaScript', 'Laravel API', 'MySQL / PostgreSQL', 'Cloud'],
      delivery: '4–8 Weeks · Real-Device Previews',
    },
    ecommerce: {
      tag: 'E-COMMERCE & CONVERSION',
      serviceName: 'E-Commerce',
      img: '/assets/showcase-ecommerce.jpg',
      title: 'High-Converting E-Commerce Stores',
      summary:
        'Speed and trust directly drive online sales. I build custom storefronts and tailored checkouts engineered to convert visitors into repeat buyers.',
      deliverables: [
        'Ultra-fast, mobile-first storefront with crisp visual product presentation',
        'Frictionless custom checkout & local/international payment gateways',
        'Inventory, shipping, invoicing, and order-tracking management panel',
        'SEO-ready architecture and Core Web Vitals performance tuning',
        'WordPress / WooCommerce customization or bespoke Laravel commerce build',
      ],
      stack: ['Laravel', 'WordPress', 'Vue.js', 'Payment Gateways', 'MySQL'],
      delivery: '3–6 Weeks · Launch Ready',
    },
    automation: {
      tag: 'BUSINESS AUTOMATION & APIS',
      serviceName: 'API / Automation',
      img: '/assets/showcase-automation.jpg',
      title: 'Business Automation & API Engines',
      summary:
        'Replace brittle spreadsheets and repetitive manual work with reliable custom software and automated API pipelines.',
      deliverables: [
        'Custom internal portals, ERP/CRM connectors, and operational dashboards',
        'Automated webhooks, background queues, and scheduled sync engines',
        'Third-party API integrations (payments, shipping, CRM, email, AI)',
        'Role-controlled audit logs, reporting exports, and alert notifications',
        'Zero-downtime Docker deployment with clean architecture documentation',
      ],
      stack: ['PHP / Laravel', 'REST APIs', 'Webhooks', 'MySQL / PostgreSQL', 'Docker'],
      delivery: '2–6 Weeks · Immediate ROI',
    },
  };

  const modal = document.getElementById('blueprint-modal');
  const modalTag = document.getElementById('modal-tag');
  const modalImg = document.getElementById('modal-img');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalDeliverables = document.getElementById('modal-deliverables');
  const modalStack = document.getElementById('modal-stack');
  const modalDelivery = document.getElementById('modal-delivery');
  const modalRequestBtn = document.getElementById('modal-request-btn');
  let activeBlueprintKey = 'saas';

  function openBlueprint(key) {
    const bp = BLUEPRINTS[key];
    if (!bp || !modal) return;
    activeBlueprintKey = key;
    if (modalTag) modalTag.textContent = bp.tag;
    if (modalImg) {
      modalImg.src = bp.img;
      modalImg.alt = bp.title;
    }
    if (modalTitle) modalTitle.textContent = bp.title;
    if (modalSummary) modalSummary.textContent = bp.summary;
    if (modalDelivery) modalDelivery.textContent = bp.delivery;
    if (modalDeliverables) {
      modalDeliverables.innerHTML = '';
      bp.deliverables.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        modalDeliverables.append(li);
      });
    }
    if (modalStack) {
      modalStack.innerHTML = '';
      bp.stack.forEach((tech) => {
        const li = document.createElement('li');
        li.textContent = tech;
        modalStack.append(li);
      });
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeBlueprint() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  document.querySelectorAll('[data-open-blueprint]').forEach((el) => {
    el.addEventListener('click', () => openBlueprint(el.dataset.openBlueprint));
  });
  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeBlueprint);
  });

  /* ========================================================================
     8. Interactive 10-Second Client Project Brief Builder
     ======================================================================== */
  const serviceChips = document.querySelectorAll('#brief-services .chip');
  const timelineChips = document.querySelectorAll('#brief-timeline .chip');
  const briefNote = document.getElementById('brief-note');
  const briefPreview = document.getElementById('brief-preview');
  const briefSendLinkedIn = document.getElementById('brief-send-linkedin');
  const briefCopyOnly = document.getElementById('brief-copy-only');
  const briefCopyLabel = document.getElementById('brief-copy-label');

  const selectedServices = new Set(['Web Application']);
  let selectedTimeline = 'Fast MVP (2–4 weeks)';

  function buildBriefText() {
    const services = [...selectedServices];
    const scope = services.length ? services.join(', ') : 'Custom Software';
    const note = briefNote?.value.trim();
    let msg = `Hi Mohamed! I'd like to discuss a project:\n• Scope: ${scope}\n• Timeline: ${selectedTimeline}`;
    if (note) msg += `\n• Details: ${note}`;
    return msg;
  }

  function renderBrief() {
    if (briefPreview) briefPreview.textContent = buildBriefText();
  }

  function selectSingleServiceInBrief(serviceName) {
    selectedServices.clear();
    selectedServices.add(serviceName);
    serviceChips.forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.service === serviceName);
    });
    renderBrief();
  }

  serviceChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const name = chip.dataset.service;
      if (selectedServices.has(name) && selectedServices.size > 1) {
        selectedServices.delete(name);
        chip.classList.remove('is-active');
      } else {
        selectedServices.add(name);
        chip.classList.add('is-active');
      }
      renderBrief();
    });
  });

  timelineChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedTimeline = chip.dataset.timeline;
      timelineChips.forEach((c) => c.classList.toggle('is-active', c === chip));
      renderBrief();
    });
  });

  briefNote?.addEventListener('input', renderBrief);
  renderBrief();

  async function copyBriefToClipboard() {
    const text = buildBriefText();
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  let copyResetTimer;
  briefCopyOnly?.addEventListener('click', async () => {
    await copyBriefToClipboard();
    briefCopyOnly.classList.add('copied');
    if (briefCopyLabel) briefCopyLabel.textContent = 'Brief copied ✓';
    showToast('✓ Project brief copied to clipboard.');
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      briefCopyOnly.classList.remove('copied');
      if (briefCopyLabel) briefCopyLabel.textContent = 'Copy Brief';
    }, 2400);
  });

  briefSendLinkedIn?.addEventListener('click', async () => {
    await copyBriefToClipboard();
    if (briefCopyLabel) briefCopyLabel.textContent = 'Copied! Paste on LinkedIn ✓';
    briefCopyOnly?.classList.add('copied');
    showToast('✓ Brief copied! Opening LinkedIn so you can paste & send.');
    window.open('https://linkedin.com/in/morouhi', '_blank', 'noopener,noreferrer');
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      briefCopyOnly?.classList.remove('copied');
      if (briefCopyLabel) briefCopyLabel.textContent = 'Copy Brief';
    }, 3200);
  });

  // Quick prefill from Solution cards, Engagement models & Blueprint modal
  function jumpToBriefWithService(serviceName) {
    selectSingleServiceInBrief(serviceName);
    const target = document.getElementById('brief-builder');
    target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    showToast(`✓ Selected "${serviceName}" in your project brief.`);
  }

  function jumpToBriefWithTimeline(timelineValue) {
    selectedTimeline = timelineValue;
    timelineChips.forEach((c) => c.classList.toggle('is-active', c.dataset.timeline === timelineValue));
    renderBrief();
    const target = document.getElementById('brief-builder');
    target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    showToast(`✓ Selected "${timelineValue}" in your project brief.`);
  }

  document.querySelectorAll('[data-prefill-service]').forEach((btn) => {
    btn.addEventListener('click', () => jumpToBriefWithService(btn.dataset.prefillService));
  });

  document.querySelectorAll('[data-prefill-timeline]').forEach((btn) => {
    btn.addEventListener('click', () => jumpToBriefWithTimeline(btn.dataset.prefillTimeline));
  });

  modalRequestBtn?.addEventListener('click', () => {
    const bp = BLUEPRINTS[activeBlueprintKey];
    closeBlueprint();
    if (bp) jumpToBriefWithService(bp.serviceName);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modal?.classList.contains('is-open')) closeBlueprint();
      if (drawer?.classList.contains('is-open')) setDrawerOpen(false);
    }
  });

  /* ========================================================================
     9. Desktop Pointer Craft: Spotlight, 3D Tilt, Magnetic Pull & Cursor Halo
     ======================================================================== */
  if (!reduceMotion && finePointer) {
    const hero = document.querySelector('.hero');
    hero?.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
      hero.style.setProperty('--my', `${e.clientY - r.top}px`);
    });

    const heroPortal = document.getElementById('hero-portal');
    if (heroPortal) {
      heroPortal.addEventListener('pointermove', (e) => {
        const r = heroPortal.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        heroPortal.style.setProperty('--ry', `${(x - 0.5) * 8}deg`);
        heroPortal.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
        heroPortal.style.setProperty('--px', `${(0.5 - x) * 14}px`);
        heroPortal.style.setProperty('--py', `${(0.5 - y) * 14}px`);
      });
      heroPortal.addEventListener('pointerleave', () => {
        heroPortal.style.setProperty('--rx', '0deg');
        heroPortal.style.setProperty('--ry', '0deg');
        heroPortal.style.setProperty('--px', '0px');
        heroPortal.style.setProperty('--py', '0px');
      });
    }

    document.querySelectorAll('.card, .solution-card, .engage-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--cx', `${x * 100}%`);
        card.style.setProperty('--cy', `${y * 100}%`);
        card.style.setProperty('--ry', `${(x - 0.5) * 7}deg`);
        card.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    document.querySelectorAll('.magnetic').forEach((el) => {
      const inner = el.querySelector('span');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * 0.2}px, ${dy * 0.28}px)`;
        if (inner) inner.style.transform = `translate(${dx * 0.08}px, ${dy * 0.12}px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
        if (inner) inner.style.transform = '';
      });
    });

    const ring = document.querySelector('.cursor-ring');
    const dot = document.querySelector('.cursor-dot');
    if (ring && dot) {
      let mx = -100, my = -100, rx = -100, ry = -100;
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

      document.addEventListener('pointerleave', () => document.body.classList.remove('has-cursor'));
      document.addEventListener('pointerenter', () => {
        if (active) document.body.classList.add('has-cursor');
      });

      const interactiveSel = 'a, button, textarea, input, .solution-media';
      document.addEventListener('pointerover', (e) => {
        if (e.target.closest(interactiveSel)) document.body.classList.add('cursor-hover');
      });
      document.addEventListener('pointerout', (e) => {
        if (e.target.closest(interactiveSel)) document.body.classList.remove('cursor-hover');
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
