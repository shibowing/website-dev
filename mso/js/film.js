// The overview film: a poster with a play button, like a video page. The film loads only when someone presses play.
// Cloudflare Pages sends a video whole, never in parts, so a browser cannot skip inside one it is streaming: a jump
// would restart the film. So the film is downloaded once in full (the button shows how far), then played from
// that copy, where any time can be reached. If the download fails, it streams as before.
import { $, $$ } from './core.js?v=9aa0d3f3';

export function initFilm() {
  const box = $('#film-box'), v = $('#film-v'), btn = $('#film-play'), lab = $('.fp-lab', btn), q = new URL(import.meta.url).search;
  const url = (innerWidth > 1100 && devicePixelRatio * innerWidth > 1600 ? 'video/overview_hd.mp4' : 'video/overview.mp4') + q;
  const idle = lab.innerHTML;
  let state = 'none', want = null; // none, loading, ready
  function ready(src) {
    state = 'ready'; lab.innerHTML = idle; box.classList.remove('loading');
    v.addEventListener('loadedmetadata', () => { if (want != null) v.currentTime = want; want = null; v.play().catch(() => {}); }, { once: true });
    v.src = src; box.classList.add('playing'); v.controls = true;
  }
  async function load() {
    state = 'loading'; box.classList.add('loading'); lab.textContent = 'Loading';
    try {
      const r = await fetch(url); if (!r.ok) throw r.status;
      const n = +r.headers.get('content-length') || 0, rd = r.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (n) lab.textContent = `Loading ${Math.min(99, Math.round(got / n * 100))}%`; }
      ready(URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })));
    } catch (e) { ready(url); }
  }
  function start(at) {
    if (at != null) { if (state === 'ready') v.currentTime = at; else want = at; }
    if (state === 'none') load(); else if (state === 'ready') v.play().catch(() => {});
  }
  btn.addEventListener('click', () => start());
  $$('#film-ch [data-t]').forEach(b => b.addEventListener('click', () => { start(+b.dataset.t); box.scrollIntoView({ block: 'center', behavior: 'smooth' }); }));
  v.addEventListener('timeupdate', () => { const t = v.currentTime; let cur = null; $$('#film-ch [data-t]').forEach(b => { if (t >= +b.dataset.t - .05) cur = b; }); $$('#film-ch [data-t]').forEach(b => b.classList.toggle('on', b === cur)); });
  // Stop when it scrolls out of sight.
  new IntersectionObserver(es => { if (!es[0].isIntersecting && !v.paused) v.pause(); }).observe(box);
}
