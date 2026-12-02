// Motion layer for the portfolio. Everything here is progressive enhancement:
// without JS the page is fully readable, and reduced-motion users get no movement.

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ---------- Scroll reveal ----------
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
);
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// ---------- Header: glass after scrolling, hide on scroll down ----------
const header = document.querySelector('.site-header');
const progressBar = document.querySelector('.progress');
const supportsScrollTimeline = CSS.supports('animation-timeline: scroll()');
const supportsViewTimeline = CSS.supports('animation-timeline: view()');
const steps = document.querySelector('.steps');
let lastY = scrollY;

// ---------- Mission: split into words that light up while scrolling ----------
const mission = document.querySelector('[data-split]');
let missionWords = [];
if (mission) {
  const text = mission.textContent.trim().replace(/\s+/g, ' ');
  mission.setAttribute('aria-label', text);
  mission.textContent = '';
  for (const [i, word] of text.split(' ').entries()) {
    const span = document.createElement('span');
    span.className = 'w';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = word;
    mission.append(span);
    if (i < text.split(' ').length - 1) mission.append(' ');
  }
  missionWords = [...mission.querySelectorAll('.w')];
}

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

function onScroll() {
  const y = scrollY;
  header.classList.toggle('scrolled', y > 40);
  header.classList.toggle('hidden', y > lastY && y > 400);
  lastY = y;

  if (!supportsScrollTimeline) {
    const max = document.documentElement.scrollHeight - innerHeight;
    progressBar.style.setProperty('--progress', max > 0 ? y / max : 0);
  }

  if (!supportsViewTimeline && steps && !reduceMotion) {
    const r = steps.getBoundingClientRect();
    steps.style.setProperty('--fill', clamp((innerHeight * 0.6 - r.top) / r.height));
  }

  if (missionWords.length && !reduceMotion) {
    const section = mission.parentElement.getBoundingClientRect();
    const p = clamp((innerHeight * 0.7 - section.top) / (section.height * 0.75));
    const lit = Math.round(p * missionWords.length);
    missionWords.forEach((w, i) => w.classList.toggle('lit', i < lit));
  }
}

let ticking = false;
addEventListener(
  'scroll',
  () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      onScroll();
      ticking = false;
    });
  },
  { passive: true }
);
onScroll();

if (!reduceMotion && finePointer) {
  // ---------- Hero spotlight follows the pointer ----------
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
    hero.style.setProperty('--my', `${e.clientY - r.top}px`);
  });

  // ---------- Cards: 3D tilt + glow that tracks the pointer ----------
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--cx', `${x * 100}%`);
      card.style.setProperty('--cy', `${y * 100}%`);
      card.style.setProperty('--ry', `${(x - 0.5) * 10}deg`);
      card.style.setProperty('--rx', `${(0.5 - y) * 10}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });

  // ---------- Magnetic buttons ----------
  document.querySelectorAll('.magnetic').forEach((el) => {
    const inner = el.querySelector('span');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
      if (inner) inner.style.transform = `translate(${dx * 0.1}px, ${dy * 0.15}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
      if (inner) inner.style.transform = '';
    });
  });
}
