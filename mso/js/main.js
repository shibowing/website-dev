import { $, $$, seg } from './core.js?v=9aa0d3f3';
import { initHero } from './hero.js?v=9aa0d3f3';
import { initBias, initWeights, initAmp, initGraph, initSolve } from './concepts.js?v=9aa0d3f3';
import { initTimeline, initResults, initMaps, initLightbox } from './data_demos.js?v=9aa0d3f3';
import { initGallery } from './gallery.js?v=9aa0d3f3';
import { initFindings, initCite } from './findings.js?v=9aa0d3f3';
import { initDatasets } from './datasets.js?v=9aa0d3f3';
import { initAnimation } from './animate.js?v=9aa0d3f3';
import { initRealGallery } from './realgal.js?v=9aa0d3f3';
import { initMaps3d } from './maps3d.js?v=9aa0d3f3';
import { initShorts } from './shorts.js?v=9aa0d3f3';
import { initFilm } from './film.js?v=9aa0d3f3';

// One failing demo must not take the rest of the page with it.
const guard = (name, fn) => { try { const r = fn(); if (r && r.catch) r.catch(e => console.error(name, e)); } catch (e) { console.error(name, e); } };

// Reloading starts at the top instead of where the last visit stopped. A shared link that ends in #section still opens there.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) scrollTo(0, 0);

// Bright by default; the choice is remembered. The script in <head> applies it before first paint.
const theme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
const themeBtns = $$('#theme button');
const markTheme = () => themeBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === theme()));
markTheme();
seg($('#theme'), v => { if (v === 'dark') document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('mso-theme', v); } catch (e) {} dispatchEvent(new Event('themechange')); });

guard('hero', initHero);
guard('lightbox', initLightbox);
guard('maps', initMaps);
guard('maps3d', initMaps3d);
guard('cite', initCite);
guard('demo-res', initResults); // builds the static tables below it, so it must not resize the page during a nav jump

// Demos build when they get close to the viewport, so opening the page stays quick.
const lazy = { scenes: initRealGallery, 'demo-time': initTimeline, 'demo-bias': initBias, 'demo-weights': initWeights, 'demo-amp': initAmp, 'demo-graph': initGraph, 'demo-solve': initSolve, 'demo-gallery': initGallery, findings: initFindings, datasets: initDatasets, intro: initFilm, shorts: initShorts };
const built = {}, whenReady = id => built[id] || (built[id] = (() => { let done; const p = new Promise(r => { done = r; }); p.done = done; return p; })());
const build = id => { let r; try { r = lazy[id](); } catch (err) { console.error(id, err); } Promise.resolve(r).catch(err => console.error(id, err)).then(() => whenReady(id).done()); };
// While a menu jump is scrolling, sections it passes are not built: building them mid-scroll makes the scroll stop and
// start. When the jump ends they are watched again, so they build once the visitor comes back near them.
let jumping = false; const waiting = [];
const buildWaiting = () => { jumping = false; waiting.splice(0).forEach(id => io.observe(document.getElementById(id))); };
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); if (jumping) waiting.push(e.target.id); else build(e.target.id); } }), { rootMargin: '600px 0px' });
Object.keys(lazy).forEach(id => io.observe(document.getElementById(id)));
whenReady('demo-res').done(); // built eagerly above
guard('animation', () => initAnimation(whenReady));

// Scroll progress and the current section in the nav
const nav = $('#nav'), hero = $('#top'), bar = $('#progress'), links = $$('.nav li a'), secs = links.map(a => $(a.getAttribute('href')));
const onScroll = () => { const y = scrollY, h = document.documentElement.scrollHeight - innerHeight; bar.style.width = (h > 0 ? y / h * 100 : 0) + '%'; nav.classList.toggle('scrolled', y > 20); nav.classList.toggle('top', hero.classList.contains('hero') && hero.getBoundingClientRect().bottom > 60);
  let cur = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < 160) cur = i; });
  links.forEach((a, i) => { const on = i === cur; if (on && !a.classList.contains('on')) a.scrollIntoView({ block: 'nearest', inline: 'center' }); a.classList.toggle('on', on); }); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// Sections build as they are passed, which moves the ones below. After a jump, land on the target again until it stays put.
// A section link scrolls there but keeps #section out of the address, so a reload starts at the top.
// Ctrl/Cmd/Shift-clicks keep the browser's own behaviour (new tab, new window).
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'), el = a && a.hash && $(a.hash); if (!el) return;
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  // Re-aim every frame while the scroll runs: if a section above grows or shrinks on the way, the scroll follows the
  // target and lands on it, instead of stopping short and jumping afterwards.
  const de = document.documentElement, how = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  const aim = () => Math.max(0, Math.min(el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(de).scrollPaddingTop) || 0), de.scrollHeight - innerHeight));
  let goal = aim(), live = true, still = 0, y = -1, arrived = false; const t0 = performance.now();
  jumping = true; scrollTo({ top: goal, behavior: how });
  const step = () => { if (!live) return buildWaiting(); const g = aim();
    if (!arrived && Math.abs(scrollY - goal) <= 2) { arrived = true; buildWaiting(); }   // arrived; keep holding the target while nearby sections build
    // On the way, follow smoothly. Once there, correct at once: this runs before the frame is drawn, so the target stays put.
    if (Math.abs(g - goal) > 2) { goal = g; scrollTo({ top: goal, behavior: !arrived && Math.abs(goal - scrollY) > 60 ? how : 'instant' }); }
    still = Math.abs(scrollY - y) < 1 ? still + 1 : 0; y = scrollY;
    if ((still > 40 && Math.abs(scrollY - goal) <= 2) || performance.now() - t0 > 5000) { live = false; buildWaiting(); return; }   // settled for ~2/3 s, or give up
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
  const stop = () => { live = false; buildWaiting(); }; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, stop, { once: true, passive: true })); });

// Math: $$...$$ in .eq blocks, plus inline symbols
const renderMath = () => { if (!window.renderMathInElement) return false;
  $$('.eq').forEach(e => window.renderMathInElement(e, { delimiters: [{ left: '$$', right: '$$', display: true }], throwOnError: false }));
  $$('.m').forEach(e => window.katex.render(e.textContent, e, { throwOnError: false })); return true; };
if (!renderMath()) addEventListener('load', renderMath);
