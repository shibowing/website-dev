/* Review mode, only with ?review in the address: a "Suggest a change" button on every part of the page.
   Notes stay in this browser until the reviewer copies or emails them. Nothing is sent from here. */
(function () {
  if (window.sxReview) return; window.sxReview = true;
  var D = document, KEY = 'superx-review-notes', TO = 'shibowing@gmail.com', main = D.getElementById('sxp'), notes = [];
  try { notes = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  function el(t, c, x) { var n = D.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function btn(x, f, c) { var b = el('button', c || '', x); b.type = 'button'; b.addEventListener('click', f); return b; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {} count.textContent = notes.length + (notes.length === 1 ? ' note' : ' notes'); copy.disabled = mail.disabled = list.disabled = !notes.length; }
  var st = el('style'); st.textContent = '.rv-bar,.rv-box{--b:#fff;--i:#16181d;--l:#d9d5cd;--a:#b23c0c;font:400 15px/1.45 system-ui,sans-serif;color:var(--i)}[data-theme=dark] .rv-bar,[data-theme=dark] .rv-box,.rv-bar.dk,.rv-box.dk{--b:#1b1d22;--i:#ececec;--l:#3b3e46;--a:#ff9a6b}'
    + '.rv-bar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9998;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 10px;width:max-content;max-width:min(94vw,820px);box-sizing:border-box;padding:8px 14px;background:var(--b);border:1px solid var(--l);border-radius:14px;box-shadow:0 6px 28px rgba(0,0,0,.18)}'
    + '.rv-bar button,.rv-box button{font:600 14px/1.2 system-ui,sans-serif;min-height:36px;padding:6px 12px;border:1px solid var(--l);border-radius:999px;background:transparent;color:var(--i);cursor:pointer}.rv-bar button:hover,.rv-box button:hover{border-color:var(--i)}.rv-bar button:disabled{opacity:.45;cursor:default}.rv-box button.p{background:var(--i);color:var(--b);border-color:var(--i)}'
    + '.rv-at{position:relative}.rv-t{position:absolute;top:10px;right:10px;z-index:30;font:600 13px/1.2 system-ui,sans-serif;min-height:32px;padding:5px 11px;border:1px solid #d9b9a8;border-radius:999px;background:#fff7f2;color:#a3370b;cursor:pointer}.rv-t:hover{background:#a3370b;color:#fff}.rv-at:has(>.rv-t:hover){outline:2px dashed #b23c0c;outline-offset:3px;border-radius:8px}'
    + '.rv-box{position:fixed;right:16px;bottom:74px;z-index:9999;width:min(410px,calc(100vw - 32px));max-height:72vh;overflow:auto;padding:16px;background:var(--b);border:1px solid var(--l);border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.25)}.rv-box h4{margin:0 0 10px;font-size:16px;color:var(--i)}.rv-box label{display:block;margin:0 0 4px;font-weight:600}.rv-box textarea,.rv-box input{width:100%;box-sizing:border-box;margin:0 0 12px;padding:8px 10px;font:inherit;color:var(--i);background:transparent;border:1px solid var(--l);border-radius:9px}.rv-box textarea{min-height:92px;resize:vertical}.rv-box blockquote{margin:0 0 12px;padding:0 0 0 10px;border-left:3px solid var(--a);font-size:14px;opacity:.85}.rv-row{display:flex;gap:8px;flex-wrap:wrap}.rv-n{padding:10px 0;border-top:1px solid var(--l);white-space:pre-wrap;overflow-wrap:anywhere}.rv-n b{display:block}'
    + '@media print{.rv-bar,.rv-box,.rv-t{display:none}}';
  D.head.appendChild(st);
  var bar = el('div', 'rv-bar'), count = el('b'), msg = el('span', '', 'Review mode'), box = null;
  bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Review notes');
  msg.setAttribute('role', 'status');
  function text() { return 'SuperX website notes\n\n' + notes.map(function (n, i) { return (i + 1) + '. ' + n.where + '\n' + n.url + (n.quote ? '\nNow: "' + n.quote + '"' : '') + '\nChange: ' + n.change + (n.why ? '\nSource: ' + n.why : ''); }).join('\n\n'); }
  function close() { if (box) box.remove(); box = null; }
  function panel(t) { close(); box = el('div', 'rv-box' + (dark() ? ' dk' : '')); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', t); box.appendChild(el('h4', '', t)); D.body.appendChild(box); return box; }
  function dark() { return ((main && main.dataset.theme) || D.documentElement.dataset.theme) === 'dark'; }
  var copy = btn('Copy all', function () { var t = text(), no = function () { var p = panel('Copy this text'), a = el('textarea'); a.readOnly = true; a.value = t; a.rows = 12; p.appendChild(a); p.appendChild(btn('Close', close)); a.focus(); a.select(); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { msg.textContent = 'Copied. Paste it into our chat.'; }, no); else no(); });
  var mail = btn('Email', function () { location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent('SuperX website notes') + '&body=' + encodeURIComponent(text().replace(/\n/g, '\r\n')); });
  var list = btn('See notes', function () { var p = panel('Your notes'); notes.forEach(function (n) { var d = el('div', 'rv-n'); d.appendChild(el('b', '', n.where)); d.appendChild(el('span', '', n.change + ' ')); d.appendChild(btn('Delete', function () { notes.splice(notes.indexOf(n), 1); save(); d.remove(); if (!notes.length) close(); })); p.appendChild(d); }); p.appendChild(btn('Close', close)); });
  bar.append(msg, count, list, copy, mail); if (dark()) bar.classList.add('dk'); D.body.appendChild(bar); save();
  function ask(part, name, id) {
    var q = String(getSelection ? getSelection() : '').trim().replace(/\s+/g, ' ').slice(0, 300), p = panel('Suggest a change: ' + name), a = el('textarea'), w = el('input'), l1 = el('label', '', 'What should change?'), l2 = el('label', '', 'Where can we check it? (link, optional)');
    if (q) p.appendChild(el('blockquote', '', q)); a.id = 'rv-a'; w.id = 'rv-w'; l1.htmlFor = a.id; l2.htmlFor = w.id; a.maxLength = 1500; w.maxLength = 400; p.append(l1, a, l2, w);
    var r = el('div', 'rv-row'); r.appendChild(btn('Save note', function () { if (!a.value.trim()) { a.focus(); return; }
      notes.push({ where: name, url: location.origin + location.pathname + '?review' + (id ? '#' + id : ''), quote: q, change: a.value.trim(), why: w.value.trim() }); save(); close(); msg.textContent = 'Saved in this browser.'; }, 'p')); r.appendChild(btn('Cancel', close)); p.appendChild(r); a.focus();
  }
  var title = main ? '' : (D.querySelector('h1') || {}).textContent || '';
  var parts = main ? main.querySelectorAll('header[id],section[id],article[id],.sxp-part[id]') : D.querySelectorAll('main h1,main h2,article h1,article h2');
  [].forEach.call(parts, function (s) {
    var h = main ? s.querySelector('h1,h2,h3') : s, name = s.id === 'top' ? 'First screen' : (h ? h.textContent.trim().replace(/\s+/g, ' ') : s.id); if (!main && s.tagName === 'H2') name = title.trim() + ', ' + name;
    s.classList.add('rv-at'); var b = btn('Suggest a change', function (e) { e.preventDefault(); e.stopPropagation(); ask(s, name, s.id); }, 'rv-t'); b.setAttribute('aria-label', 'Suggest a change: ' + name); b.addEventListener('mousedown', function (e) { e.preventDefault(); }); s.appendChild(b);
  });
  /* keep review mode when moving between SuperX pages */
  D.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (!a || !a.pathname || a.origin !== location.origin || a.target === '_blank') return; if (/(^|\/)superx(\.html)?$|\/superx-docs\/|\/index\.html$/.test(a.pathname) && a.pathname !== location.pathname && !/[?&]review/.test(a.search)) a.search = a.search ? a.search + '&review' : '?review'; }, true);
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  if (location.hash) { var g = D.getElementById(decodeURIComponent(location.hash.slice(1))); if (g) setTimeout(function () { g.scrollIntoView({ block: 'start' }); }, 300); }
})();
