// Real-world gallery: short clips from every dataset. Where a dataset has both cameras, a tile shows RGB and
// thermal from the same seconds with a slider between them. A click opens the clip large, with a divider you can drag.
import { $, $$ } from './core.js?v=9aa0d3f3';

const Q = new URL(import.meta.url).search;
const SETS = ['SubT-MRS', 'CART', 'Wildfire flight', 'FIReStereo', 'AnyThermal'];
const src = (c, k) => `video/real/${c.id}_${k}.mp4${Q}`;

export async function initRealGallery() {
  const root = $('#scenes'), grid = $('#rg-grid'), chips = $('#rg-sets');
  const clips = await (await fetch('data/real_gallery.json' + Q)).json();
  let shown = clips;

  // ---- filter chips, with a count per dataset ----
  const sets = SETS.filter(s => clips.some(c => c.dataset === s));
  chips.innerHTML = [['all', `All <i>${clips.length}</i>`], ...sets.map(s => [s, `${s} <i>${clips.filter(c => c.dataset === s).length}</i>`])]
    .map(([v, h], i) => `<button type="button" data-v="${v}" aria-pressed="${i === 0}">${h}</button>`).join('');

  // ---- tiles ----
  // every visible tile plays; where a dataset has both cameras, RGB and thermal play together on one clock
  const playing = new Set(), pairs = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => {
    for (const v of e.target.querySelectorAll('video')) {
      if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); playing.add(v); }
      else { v.pause(); playing.delete(v); }
    }
  }), { rootMargin: '120px 0px' });
  setInterval(() => pairs.forEach(([v, t]) => { if (!v.paused && t.readyState > 2 && v.readyState > 2 && Math.abs(t.currentTime - v.currentTime) > .15) t.currentTime = v.currentTime; }), 500);

  function tile(c, i) {
    const li = document.createElement('li');
    const base = c.rgb ? 'rgb' : 'th';
    li.innerHTML = `<button type="button" class="rg-tile" aria-label="Open ${c.title}, ${c.dataset}${c.rgb ? '. Arrow keys move the RGB and thermal slider' : ''}">
        <span class="rg-media${c.rgb ? ' dual' : ''}">
          <video class="rg-rgb" data-src="${src(c, base)}" poster="img/real/${c.id}.jpg${Q}" muted loop playsinline preload="none"></video>
          ${c.rgb ? `<video class="rg-th" data-src="${src(c, 'th')}" poster="img/real/${c.id}_th.jpg${Q}" muted loop playsinline preload="none"></video>
          <span class="rg-edge" aria-hidden="true"><i></i></span><span class="rg-lab l">Thermal</span><span class="rg-lab r">RGB</span>` : '<span class="rg-badge">Thermal only</span>'}
        </span>
        <span class="rg-cap"><b>${c.title}</b><span>${c.dataset} · ${c.line}</span></span>
      </button>`;
    const b = li.firstElementChild, m = b.querySelector('.rg-media'), rgb = b.querySelector('.rg-rgb'), th = b.querySelector('.rg-th');
    let dragged = false;
    if (th) {
      pairs.add([rgb, th]);
      // the slider: drag sideways anywhere on the picture (mouse or finger); a plain click still opens the clip
      let split = .5, down = null;
      const set = x => { split = Math.min(1, Math.max(0, x)); m.style.setProperty('--wipe', (split * 100).toFixed(1) + '%'); };
      const at = e => { const r = m.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
      m.addEventListener('pointerdown', e => { if (e.button) return; down = { x: e.clientX, id: e.pointerId }; dragged = false; });
      m.addEventListener('pointermove', e => {
        if (!down || e.pointerId !== down.id) return;
        if (!dragged && Math.abs(e.clientX - down.x) > 4) { dragged = true; m.setPointerCapture(e.pointerId); m.classList.add('dragging'); }
        if (dragged) { set(at(e)); e.preventDefault(); }
      });
      const up = () => { down = null; m.classList.remove('dragging'); };
      m.addEventListener('pointerup', up); m.addEventListener('pointercancel', () => { up(); dragged = false; });
      b.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { set(split + (e.key === 'ArrowLeft' ? -.1 : .1)); e.preventDefault(); } });
    }
    b.addEventListener('click', e => { if (dragged) { dragged = false; e.preventDefault(); return; } open(shown.indexOf(c)); });
    io.observe(li); return li;
  }
  function render(filter) {
    io.disconnect(); playing.forEach(v => v.pause()); playing.clear(); pairs.clear();
    shown = filter === 'all' ? clips : clips.filter(c => c.dataset === filter);
    grid.replaceChildren(...shown.map(tile)); grid.scrollLeft = 0; count();
  }
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    $$('button', chips).forEach(x => x.setAttribute('aria-pressed', x === b)); render(b.dataset.v); });
  // ---- the strip: one row that scrolls sideways, with arrows and a count of what is in view ----
  const per = () => { const li = grid.firstElementChild; return li ? Math.max(1, Math.round(grid.clientWidth / (li.getBoundingClientRect().width + parseFloat(getComputedStyle(grid).columnGap || 0)))) : 1; };
  function count() {
    const li = grid.firstElementChild; if (!li) return;
    const step = li.getBoundingClientRect().width + parseFloat(getComputedStyle(grid).columnGap || 0), first = Math.round(grid.scrollLeft / step);
    const last = Math.min(shown.length, first + per());
    $('#ss-count').textContent = `${first + 1}–${last} of ${shown.length}`;
    $('#ss-prev').disabled = grid.scrollLeft < 8; $('#ss-next').disabled = grid.scrollLeft + grid.clientWidth > grid.scrollWidth - 8;
    grid.classList.toggle('at-start', grid.scrollLeft < 8); grid.classList.toggle('at-end', grid.scrollLeft + grid.clientWidth > grid.scrollWidth - 8);
  }
  const page = d => { const li = grid.firstElementChild; if (!li) return; const step = li.getBoundingClientRect().width + parseFloat(getComputedStyle(grid).columnGap || 0); grid.scrollBy({ left: d * step * per(), behavior: 'smooth' }); };
  $('#ss-prev').addEventListener('click', () => page(-1)); $('#ss-next').addEventListener('click', () => page(1));
  let raf = 0; grid.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(count); }, { passive: true });
  addEventListener('resize', count);
  render('all');

  // ---- the viewer ----
  const dlg = $('#rg-view'), stage = $('#rg-stage'), vr = $('#rg-vr'), vt = $('#rg-vt'), edge = $('#rg-div');
  let at = 0, mode = 'wipe', split = .5, last = null;
  const setSplit = x => { split = Math.min(1, Math.max(0, x)); stage.style.setProperty('--split', (split * 100).toFixed(2) + '%'); edge.setAttribute('aria-valuenow', Math.round(split * 100)); };
  function setMode(m) { mode = m; stage.dataset.mode = m; $$('#rg-modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === m)); }
  function show(i) {
    at = (i + shown.length) % shown.length; const c = shown[at];
    vr.poster = `img/real/${c.id}.jpg${Q}`; vr.src = src(c, c.rgb ? 'rgb' : 'th');
    if (c.rgb) { vt.hidden = false; vt.poster = `img/real/${c.id}_th.jpg${Q}`; vt.src = src(c, 'th'); } else { vt.hidden = true; vt.removeAttribute('src'); vt.load(); }
    stage.classList.toggle('single', !c.rgb); $('#rg-modes').hidden = !c.rgb;
    $('#rg-title').textContent = c.title; $('#rg-line').textContent = `${c.dataset} · ${c.line}${c.rgb ? '' : ' · this dataset has no RGB camera'}`;
    $('#rg-count').textContent = `${at + 1} / ${shown.length}`;
    for (const v of [vr, vt]) if (!v.hidden) v.play().catch(() => {});
  }
  function open(i) { last = document.activeElement; playing.forEach(v => v.pause()); setMode('wipe'); setSplit(.5); show(i); dlg.showModal(); }
  function close() { for (const v of [vr, vt]) { v.pause(); v.removeAttribute('src'); v.load(); } dlg.close(); }
  dlg.addEventListener('close', () => { playing.forEach(v => v.play().catch(() => {})); if (last) last.focus(); });
  $('#rg-close').onclick = close; $('#rg-prev').onclick = () => show(at - 1); $('#rg-next').onclick = () => show(at + 1);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  $('#rg-modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.v); });
  dlg.addEventListener('keydown', e => {
    if (e.target === edge && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { setSplit(split + (e.key === 'ArrowLeft' ? -.05 : .05)); e.preventDefault(); return; }
    if (e.key === 'ArrowLeft') show(at - 1); else if (e.key === 'ArrowRight') show(at + 1);
  });
  // drag anywhere on the picture to move the divider
  let drag = false;
  const toX = e => { const r = stage.getBoundingClientRect(); setSplit((e.clientX - r.left) / r.width); };
  stage.addEventListener('pointerdown', e => { if (mode !== 'wipe' || stage.classList.contains('single')) return; drag = true; stage.setPointerCapture(e.pointerId); toX(e); });
  stage.addEventListener('pointermove', e => { if (drag) toX(e); });
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { drag = false; });
  // both cameras on one clock
  setInterval(() => { if (dlg.open && !vt.hidden && vt.readyState > 2 && Math.abs(vt.currentTime - vr.currentTime) > .12) vt.currentTime = vr.currentTime; }, 500);
  root.dataset.ready = '1';
}
