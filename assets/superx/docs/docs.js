/* SuperX docs: theme, menu, copy buttons, heading links, "on this page", search (index in /superx-docs/search-index.js). */
(function () {
  var D = document, H = D.documentElement, $ = function (i) { return D.getElementById(i); }, all = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  $('thm').addEventListener('click', function () { var t = H.dataset.theme === 'dark' ? 'light' : 'dark'; H.dataset.theme = t; try { localStorage.setItem('sx-theme', t); } catch (e) {} });
  var side = $('side'), menu = $('menu'), scrim = $('scrim');
  function open(o) { side.classList.toggle('open', o); scrim.hidden = !o; menu.setAttribute('aria-expanded', String(o)); }
  menu.addEventListener('click', function () { open(!side.classList.contains('open')); }); scrim.addEventListener('click', function () { open(false); });
  all('article pre').forEach(function (p) {
    var w = D.createElement('div'); w.className = 'cb'; p.parentNode.insertBefore(w, p); w.appendChild(p);
    var b = D.createElement('button'); b.type = 'button'; b.className = 'cp'; b.textContent = 'Copy';
    b.addEventListener('click', function () { var t = p.innerText.replace(/\n$/, ''), ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); }, no = function () { var r = D.createRange(); r.selectNodeContents(p); var s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Press Ctrl+C'; };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, no); else no(); });
    w.appendChild(b);
  });
  all('article table').forEach(function (t) { var w = D.createElement('div'); w.className = 'tw'; w.tabIndex = 0; t.parentNode.insertBefore(w, t); w.appendChild(t); });
  var otp = $('otp'), hs = all('article h2[id],article h3[id]');
  hs.forEach(function (h) { var a = D.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent; if (h.tagName === 'H3') a.className = 's'; otp.appendChild(a);
    var k = D.createElement('a'); k.className = 'ha'; k.href = '#' + h.id; k.textContent = '#'; k.setAttribute('aria-label', 'Link to this section'); h.appendChild(k); });
  if (!hs.length) otp.parentNode.style.visibility = 'hidden';
  function spy() { var c = hs[0]; hs.forEach(function (h) { if (h.getBoundingClientRect().top < 130) c = h; }); all('a', otp).forEach(function (a) { a.classList.toggle('on', !!c && a.getAttribute('href') === '#' + c.id); }); }
  addEventListener('scroll', spy, { passive: true }); spy();
  var q = $('q'), box = $('hits'), sel = -1;
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function find() {
    var s = q.value.trim().toLowerCase(), ix = window.SXD_INDEX || []; sel = -1; if (s.length < 2) { box.hidden = true; return; }
    var ws = s.split(/\s+/), r = [];
    ix.forEach(function (d) { var t = d.t.toLowerCase(), b = d.b.toLowerCase(), sc = 0; for (var i = 0; i < ws.length; i++) { var a = t.indexOf(ws[i]) >= 0, c = b.split(ws[i]).length - 1; if (!a && !c) return; sc += (a ? 50 : 0) + Math.min(c, 20); } r.push([sc, d, b.indexOf(ws[0])]); });
    r.sort(function (a, b) { return b[0] - a[0]; });
    box.innerHTML = r.length ? r.slice(0, 8).map(function (x) { var i = Math.max(0, x[2] - 40), sn = x[2] < 0 ? x[1].b.slice(0, 110) : (i ? '…' : '') + x[1].b.slice(i, i + 120), h = esc(sn);
      ws.forEach(function (w) { h = h.replace(new RegExp('(' + esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); }); return '<a role="option" href="' + x[1].u + '"><b>' + esc(x[1].t) + '</b><small>' + h + '…</small></a>'; }).join('') : '<p>No results for “' + esc(q.value) + '”.</p>';
    box.hidden = false;
  }
  q.addEventListener('input', find); q.addEventListener('focus', find);
  q.addEventListener('keydown', function (e) { var L = all('a', box); if (e.key === 'Escape') { box.hidden = true; q.blur(); return; } if (!L.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length; L.forEach(function (a, i) { a.classList.toggle('on', i === sel); }); L[sel].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); location.href = (L[sel] || L[0]).href; } });
  D.addEventListener('click', function (e) { if (!e.target.closest('.find')) box.hidden = true; });
  D.addEventListener('keydown', function (e) { if (e.key === '/' && !/INPUT|TEXTAREA/.test(D.activeElement.tagName)) { e.preventDefault(); q.focus(); } if (e.key === 'Escape') open(false); });
})();
/* review mode for the team: ?review */
if(/[?&]review(&|=|$)/.test(location.search)){var rvs=document.createElement('script');rvs.src='/assets/superx/page/review.js';document.body.appendChild(rvs);}
