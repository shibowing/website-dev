// Short films on cards. A click swaps the picture for the film and plays it with sound.
// The film is downloaded whole first (the button shows how far), then played from that copy, so seeking works
// on hosts that send videos without byte ranges.
import { $$ } from './core.js?v=9aa0d3f3';

export function initShorts() {
  const q = new URL(import.meta.url).search;
  for (const b of $$('#shorts .sh-play')) {
    b.addEventListener('click', async () => {
      if (b.dataset.state) return; b.dataset.state = 'loading';
      const media = b.querySelector('.sh-media'), lab = document.createElement('span'); lab.className = 'sh-load'; lab.textContent = 'Loading'; media.append(lab);
      const v = document.createElement('video'); v.playsInline = true; v.controls = true; v.preload = 'auto';
      v.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^Play /, ''));
      let src = b.dataset.src + q;
      try {
        const r = await fetch(src); if (!r.ok) throw r.status;
        const n = +r.headers.get('content-length') || 0, rd = r.body.getReader(), parts = []; let got = 0;
        for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (n) lab.textContent = `Loading ${Math.min(99, Math.round(got / n * 100))}%`; }
        src = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
      } catch (e) { /* play the file directly */ }
      v.src = src; media.replaceChildren(v); b.replaceWith(media); media.classList.add('playing');
      v.play().catch(() => {});   // if the browser wants another click for sound, the controls are there
      v.addEventListener('play', () => { for (const o of $$('#shorts video')) if (o !== v) o.pause(); });   // one episode at a time
      new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) v.pause(); }), { threshold: .2 }).observe(v);
    });
  }
}
