// The 3D maps: the 50-recording viewer (viewers/mso3d) embedded in its own page section.
// It loads when the section comes near and grows to its content's height. It is always dark, like the Scenes band it sits in.
import { $ } from './core.js?v=9aa0d3f3';

export function initMaps3d() {
  const f = $('#m3d-frame'); if (!f) return;
  const q = new URL(import.meta.url).search;
  // Height from the bottom of the 3D section, not the page's scroll height: that never drops below the frame's own
  // height, so the frame could grow when a panel opens but never shrink back when it closes.
  function fit() { try { const d = f.contentDocument, r = d && d.getElementById('replays'); if (r) f.style.height = Math.ceil(r.getBoundingClientRect().bottom + d.defaultView.scrollY) + 'px'; } catch (e) {} }
  function start() {
    f.src = `viewers/mso3d/index.html${q}#embed&theme=dark`;
    f.addEventListener('load', () => {
      const d = f.contentDocument; fit();
      new ResizeObserver(fit).observe(d.getElementById('replays') || d.body);
      for (const t of [300, 1000, 2500]) setTimeout(fit, t);
    });
  }
  // Start only once the frame has stayed near the screen for a moment: opening the first map takes a few hundred
  // milliseconds of work, and doing that while the page scrolls past (after a menu click lower down) stalls the scroll.
  let dwell = 0;
  new IntersectionObserver((es, io) => { if (es[es.length - 1].isIntersecting) { clearTimeout(dwell); dwell = setTimeout(() => { io.disconnect(); start(); }, 300); } else clearTimeout(dwell); }, { rootMargin: '200px 0px' }).observe(f);
}
