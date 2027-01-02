(function () {
  var $ = function (q) { return [].slice.call(document.querySelectorAll(q)); }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // outline: built from the h2 headings of the post
  var box = document.getElementById('toc-links');
  if (box) { $('.post h2[id]').forEach(function (h) { var a = document.createElement('a'), p = document.createElement('a'); a.href = p.href = '#' + h.id; a.textContent = h.textContent; box.appendChild(a); p.className = 'pl'; p.textContent = '#'; p.setAttribute('aria-label', 'Link to this section'); h.insertBefore(p, h.firstChild); }); if (!box.children.length) $('.toc')[0].remove(); }
  // index: filter by topic
  $('.flt button').forEach(function (b, i, bs) {
    b.addEventListener('click', function () {
      bs.forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      $('.year article').forEach(function (a) { a.hidden = b.dataset.f !== 'all' && a.dataset.t.split(' ').indexOf(b.dataset.f) < 0; });
      $('.year').forEach(function (y) { y.hidden = !y.querySelector('article:not([hidden])'); });
    });
  });
  // post: mark the section being read
  // small screens: the outline is a bar that stays at the top, names the current section and opens on a tap
  var toc = $('.toc')[0], now = $('.toc i')[0];
  if (toc) {
    var tb = $('.toc button')[0], open = function (o) { toc.classList.toggle('open', o); tb.setAttribute('aria-expanded', o); };
    tb.hidden = false; toc.classList.add('bar'); tb.addEventListener('click', function () { open(!toc.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.toc') || e.target.closest('.toc a')) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });
  }
  var L = $('.toc a'), S = L.map(function (a) { return document.getElementById(decodeURIComponent(a.hash.slice(1))); }), up = $('.top')[0], rb = $('.rb')[0], tick = 0;
  function mark() {
    tick = 0; var n = -1; S.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < innerHeight * .3) n = i; });
    if (L.length && innerHeight + scrollY > document.documentElement.scrollHeight - 4) n = L.length - 1;
    L.forEach(function (a, i) { a.classList.toggle('on', i === n); if (i === n) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (now) now.textContent = n < 0 ? '' : L[n].textContent;
    if (up) up.hidden = scrollY < 900;
    if (rb) rb.style.transform = 'scaleX(' + Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) + ')';
  }
  if (L.length) { addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(mark); }, { passive: true }); mark(); }
  $('.cp').forEach(function (b) { if (!navigator.clipboard) { b.hidden = true; return; } b.addEventListener('click', function () { navigator.clipboard.writeText(b.dataset.u).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 1800); }); }); });
  // clips: play on screen, one plain button instead of the browser controls
  $('figure video').forEach(function (v) {
    var b = document.createElement('button'), held = calm; b.type = 'button'; b.className = 'pp'; v.controls = false; v.after(b);
    var set = function () { b.textContent = held ? 'Play' : 'Pause'; }, play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    b.addEventListener('click', function () { held = !held; set(); if (held) v.pause(); else play(); }); set();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { if (!held) play(); } else v.pause(); }, { threshold: .25 }).observe(v); else if (!held) play();
  });
  // no margin on narrow screens: put each numbered note right after the paragraph that refers to it
  if (!matchMedia('(min-width:1240px)').matches) $('.post figure.sn').reverse().forEach(function (f) { var r = document.querySelector('.post a.rf[href="#' + f.id + '"]'), b = r; while (b && b.parentNode && !b.parentNode.classList.contains('post')) b = b.parentNode; if (b && b.parentNode) b.after(f); });
  // charts: the exact value of a mark on hover or tap
  var tip;
  $('.ch [data-tip]').forEach(function (g) {
    var show = function (e) { if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); } tip.textContent = g.dataset.tip; tip.hidden = false; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14)) + 'px'; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + 'px'; };
    g.addEventListener('pointermove', show); g.addEventListener('pointerdown', show); g.addEventListener('pointerleave', function () { if (tip) tip.hidden = true; });
  });
})();
