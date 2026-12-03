import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { World } from './scene/World.js';

gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- 3D world ---------- */
let world = null;
try {
  world = new World($('#world'), { reduced });
} catch (err) {
  console.warn('WebGL unavailable, continuing without the 3D scene', err);
}

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ duration: 1.2, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  const target = id === '#top' ? 0 : $(id);
  if (target === null) return;
  e.preventDefault();
  setMenu(false);
  if (lenis) lenis.scrollTo(target, { duration: 1.6 });
  else if (target === 0) window.scrollTo({ top: 0 });
  else target.scrollIntoView();
}));

/* ---------- Scroll → particle stage ---------- */
// Each section holds its shape, then morphs into the next one over its last stretch.
const chapters = $$('[data-stage]');
let tops = [];
const measure = () => { tops = chapters.map((c) => c.getBoundingClientRect().top + window.scrollY); };
function stageAt(y) {
  const vh = window.innerHeight;
  const c = y + vh * 0.35;
  const last = chapters.length - 1;
  if (c >= tops[last]) return last;
  let i = 0;
  while (i < last && c >= tops[i + 1]) i++;
  const len = tops[i + 1] - tops[i];
  const morph = Math.min(len * 0.55, vh * 0.9);
  const hold = len - morph;
  const pos = c - tops[i];
  const f = pos < hold ? 0.45 * (pos / hold) : 0.45 + 0.55 * ((pos - hold) / morph);
  return i + Math.max(0, Math.min(0.999, f));
}

const railNum = $('#railNum');
const nav = $('#nav');
let lastY = 0;
function onScroll() {
  const y = window.scrollY;
  const s = stageAt(y);
  world?.setStage(s);
  railNum.textContent = String(Math.round(s)).padStart(2, '0');
  const max = document.documentElement.scrollHeight - window.innerHeight;
  gsap.set('#railFill', { scaleY: max > 0 ? y / max : 0 });
  if (!menu.classList.contains('is-open')) nav.classList.toggle('is-hidden', y > lastY && y > 300);
  lastY = y;
}
ScrollTrigger.addEventListener('refresh', () => { measure(); onScroll(); });
window.addEventListener('scroll', onScroll, { passive: true });

$$('.nav__links a').forEach((a) => {
  const sec = $(a.getAttribute('href'));
  ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (st) => a.classList.toggle('is-active', st.isActive) });
});

/* ---------- Text scramble ---------- */
const GLYPHS = '!<>-_\\/[]{}=+*^?#01';
function scramble(el, to, duration = 0.9) {
  const from = el.textContent;
  const len = Math.max(from.length, to.length);
  const state = { p: 0 };
  return gsap.to(state, {
    p: 1, duration, ease: 'none',
    onUpdate: () => {
      let out = '';
      for (let i = 0; i < len; i++) {
        const settle = i / len;
        if (state.p > settle + 0.25) out += to[i] ?? '';
        else if (state.p > settle) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        else out += from[i] ?? '';
      }
      el.textContent = out;
    },
    onComplete: () => { el.textContent = to; },
  });
}

/* ---------- Hero intro (after loader) ---------- */
const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
  .from('.hero__line', { yPercent: 115, skewY: 6, duration: 1.6, stagger: 0.12 })
  .from('.hero__eyebrow', { autoAlpha: 0, y: 16, duration: 1 }, 0.2)
  .from(['.hero__lead', '.hero__cta'], { autoAlpha: 0, y: 24, duration: 1.2, stagger: 0.1 }, 0.45)
  .from('.hero__facts li', { autoAlpha: 0, y: 20, duration: 1, stagger: 0.08 }, 0.7)
  .from(['.nav', '.rail', '.hero__scroll'], { autoAlpha: 0, duration: 1.2 }, 0.6)
  .from('#world', { autoAlpha: 0, scale: 1.08, duration: 2.4, ease: 'power2.out' }, 0);

const loader = $('#loader');
if (reduced) {
  loader.remove();
  intro.progress(1);
} else {
  const pct = $('#loaderPct');
  const o = { v: 0 };
  gsap.timeline({ onComplete: () => loader.remove() })
    .to(o, { v: 100, duration: 1.5, ease: 'power2.inOut', onUpdate: () => { pct.textContent = Math.round(o.v); } })
    .to('.loader__ring circle', { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut' }, 0)
    .to(loader, { autoAlpha: 0, duration: 0.7, ease: 'power2.out' }, '+=0.1')
    .add(() => intro.play(), '-=0.5');
}

// Cycling roles in the hero
const roles = ['full-stack platforms', 'AI agents', 'AR & 3D worlds', 'robots that see', 'MCP servers', 'secure systems'];
const roleEl = $('#scramble');
if (!reduced) {
  let r = 0;
  setInterval(() => { r = (r + 1) % roles.length; scramble(roleEl, roles[r], 0.8); }, 2600);
}

/* ---------- Reveals ---------- */
if (reduced) {
  gsap.set('.reveal', { autoAlpha: 1, y: 0 });
} else {
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, overwrite: true }),
  });

  $$('[data-scramble]').forEach((el) => {
    const text = el.textContent;
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => scramble(el, text, 1.1) });
  });

  $$('.reveal-lines').forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="ln"><span>${w}</span></span>`).join(' ');
    gsap.from(el.querySelectorAll('.ln > span'), {
      yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.035,
      scrollTrigger: { trigger: el, start: 'top 82%' },
    });
  });

  gsap.from('.contact__line', {
    yPercent: 115, skewY: 5, duration: 1.4, ease: 'expo.out', stagger: 0.12,
    scrollTrigger: { trigger: '.contact__title', start: 'top 80%' },
  });
}

/* ---------- Counters ---------- */
$$('[data-count]').forEach((el) => {
  const end = Number(el.dataset.count);
  if (reduced) { el.textContent = end; return; }
  const o = { v: 0 };
  gsap.to(o, {
    v: end, duration: 2, ease: 'power3.out',
    onUpdate: () => { el.textContent = Math.round(o.v); },
    scrollTrigger: { trigger: el, start: 'top 90%' },
  });
});

/* ---------- Experience: accent bar fills as you read ---------- */
$$('.role').forEach((role) => {
  gsap.to(role, {
    '--fill': 1, ease: 'none',
    scrollTrigger: { trigger: role, start: 'top 75%', end: 'bottom 55%', scrub: true },
  });
});

/* ---------- Projects: sticky cards shrink back as the next one lands ---------- */
const cards = $$('.pcard');
cards.forEach((card, i) => {
  card.style.setProperty('--i', i);
  const next = cards[i + 1];
  if (!next || reduced) return;
  gsap.to(card, {
    scale: 0.9, filter: 'brightness(0.55)', ease: 'none',
    scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true },
  });
});
if (!reduced) {
  cards.forEach((card) => {
    gsap.from(card.querySelectorAll('h3, .pcard__main p'), {
      y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: card, start: 'top 80%' },
    });
  });
}

/* ---------- Skills: belts slide with scroll ---------- */
$$('.belt').forEach((belt) => {
  const row = belt.firstElementChild;
  row.innerHTML += row.innerHTML;
  if (reduced) return;
  const dir = Number(belt.dataset.dir);
  gsap.fromTo(row, { xPercent: dir < 0 ? 0 : -30 }, {
    xPercent: dir < 0 ? -30 : 0, ease: 'none',
    scrollTrigger: { trigger: '.skills', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
  });
});

/* ---------- Pointer: world parallax, cursor, magnetic buttons ---------- */
window.addEventListener('pointermove', (e) => world?.setMouse(e.clientX / window.innerWidth, e.clientY / window.innerHeight));

if (finePointer && !reduced) {
  document.documentElement.classList.add('has-cursor');
  const cursor = $('.cursor');
  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); });
  document.addEventListener('pointerover', (e) => cursor.classList.toggle('is-big', !!e.target.closest('a, button')));

  $$('.magnetic').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.7, ease: 'elastic.out(1, 0.35)' });
    const my = gsap.quickTo(el, 'y', { duration: 0.7, ease: 'elastic.out(1, 0.35)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.35);
      my((e.clientY - r.top - r.height / 2) * 0.45);
    });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
}

/* ---------- Menu, email copy, clock ---------- */
const toggle = $('#navToggle');
const menu = $('#menu');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.classList.toggle('is-open', open);
  menu.setAttribute('aria-hidden', String(!open));
  if (lenis) open ? lenis.stop() : lenis.start();
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));

const mail = $('#mail');
mail.addEventListener('click', async () => {
  const hint = $('#mailHint');
  try {
    await navigator.clipboard.writeText(mail.dataset.email);
    hint.textContent = 'Copied ✓';
  } catch {
    window.location.href = `mailto:${mail.dataset.email}`;
  }
  setTimeout(() => { hint.textContent = 'Click to copy'; }, 2000);
});

const clock = $('#clock');
const tick = () => {
  clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kuala_Lumpur' }).format(new Date());
};
tick();
setInterval(tick, 30000);

/* ---------- Layout changes (fonts, resize) need fresh measurements ---------- */
measure();
onScroll();
document.fonts?.ready.then(() => ScrollTrigger.refresh());
window.addEventListener('load', () => ScrollTrigger.refresh());
