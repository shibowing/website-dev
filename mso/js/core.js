// Shared constants, the paper's weighting formulas, and a small SVG chart helper.
// CSS variables, so charts follow the theme without being redrawn.
export const C = { rgb:'var(--rgb)', thermal:'var(--thermal)', imu:'var(--imu)', passive:'var(--passive)', active:'var(--active)',
  ink:'var(--ink)', muted:'var(--muted)', grid:'var(--grid)', axis:'var(--axis)', surface:'var(--surface)', bg:'var(--bg)' };

// The paper's settings after start-up (Algorithm 1): 1 px cutoff, eta = 0.5
export const PHI = 1, ETA = .5, SIGMA = 1;
export const qOf = px => (px / SIGMA) ** 2;
export const huberW = q => q <= 1 ? 1 : 1 / Math.sqrt(q);
export const dcsW = q => Math.min(1, 2 * PHI / (PHI + q)) ** 2;            // Eq. (3)
export const dcsRho = q => q <= PHI ? q : 3 * PHI - 4 * PHI * PHI / (PHI + q); // integral of w(q), Sec. IV-C
export const ampStar = (Ebar, eta = ETA) => eta / (eta + Ebar);            // Eq. (6)
export const FLOOR_A = ETA / (ETA + 3 * PHI);                              // Eq. (7)

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
export function S(tag, attrs = {}, parent, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

// Seeded generator, so a demo's scatter does not jump when a slider moves.
export function rng(seed = 7) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { u, n: () => Math.sqrt(-2 * Math.log(u() || 1e-9)) * Math.cos(6.2831853 * u()) };
}

// Tooltip
const tt = () => $('#tt');
export function tip(ev, html) { const t = tt(); t.innerHTML = html; t.style.opacity = 1;
  const pad = 14, w = t.offsetWidth, h = t.offsetHeight;
  let x = ev.clientX + pad, y = ev.clientY - h - pad;
  if (x + w > innerWidth - 6) x = ev.clientX - w - pad;
  if (y < 56) y = ev.clientY + pad;
  t.style.left = Math.max(4, x) + 'px'; t.style.top = y + 'px'; }
export const untip = () => { tt().style.opacity = 0; };

// One Cartesian chart inside `host`. Returns scales and drawing helpers.
export function chart(host, o) {
  host.textContent = '';
  const W = Math.max(260, host.clientWidth || 400), H = o.h || 280;
  const m = Object.assign({ l: 46, r: 14, t: 12, b: 42 }, o.m);
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.label || '' }, host);
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const logX = o.logX, sx = v => logX ? Math.log10(v) : v;
  const X = v => m.l + (sx(v) - sx(o.x[0])) / (sx(o.x[1]) - sx(o.x[0])) * pw;
  const invX = px => { const f = (px - m.l) / pw * (sx(o.x[1]) - sx(o.x[0])) + sx(o.x[0]); return logX ? 10 ** f : f; };
  const Y = v => m.t + (o.y[1] - v) / (o.y[1] - o.y[0]) * ph;
  (o.yt || []).forEach(v => { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: C.grid }, svg);
    S('text', { x: m.l - 7, y: Y(v) + 4, 'text-anchor': 'end' }, svg, o.yf ? o.yf(v) : v); });
  S('line', { x1: m.l, x2: W - m.r, y1: m.t + ph, y2: m.t + ph, stroke: C.axis }, svg);
  (o.xt || []).forEach(v => { S('line', { x1: X(v), x2: X(v), y1: m.t + ph, y2: m.t + ph + 4, stroke: C.axis }, svg);
    S('text', { x: X(v), y: m.t + ph + 18, 'text-anchor': 'middle' }, svg, o.xf ? o.xf(v) : v); });
  if (o.xl) S('text', { x: m.l + pw / 2, y: H - 6, 'text-anchor': 'middle', class: 'lab' }, svg, o.xl);
  if (o.yl) S('text', { x: 13, y: m.t + ph / 2, 'text-anchor': 'middle', class: 'lab', transform: `rotate(-90 13 ${m.t + ph / 2})` }, svg, o.yl);
  const clipY = v => Math.max(m.t - 2, Math.min(m.t + ph, Y(v)));
  const api = { svg, W, H, m, pw, ph, X, Y, invX,
    path(pts, attrs = {}) { let d = '', pen = false;
      for (const p of pts) { if (p == null || !isFinite(p[1])) { pen = false; continue; }
        d += (pen ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + clipY(p[1]).toFixed(1); pen = true; }
      return S('path', Object.assign({ d, fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, attrs), svg); },
    fn(f, attrs, n = 240) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, x = logX ? 10 ** (sx(o.x[0]) + t * (sx(o.x[1]) - sx(o.x[0]))) : o.x[0] + t * (o.x[1] - o.x[0]); pts.push([x, f(x)]); } return api.path(pts, attrs); },
    vline(x, attrs = {}, label) { S('line', Object.assign({ x1: X(x), x2: X(x), y1: m.t, y2: m.t + ph, stroke: C.axis, 'stroke-dasharray': '2 4' }, attrs), svg);
      if (label) S('text', { x: X(x), y: m.t - 2, 'text-anchor': 'middle', class: 'lab', style: 'font-size:11px' }, svg, label); },
    hline(y, attrs = {}) { return S('line', Object.assign({ x1: m.l, x2: W - m.r, y1: Y(y), y2: Y(y), stroke: C.axis, 'stroke-dasharray': '6 4' }, attrs), svg); },
    dot(x, y, col, r = 5, shape) { const a = { fill: col, stroke: C.surface, 'stroke-width': 2 };
      return shape === 'diamond' ? S('path', Object.assign({ d: `M${X(x)},${Y(y) - r - 1}l${r + 1},${r + 1}l${-r - 1},${r + 1}l${-r - 1},${-r - 1}Z` }, a), svg) : S('circle', Object.assign({ cx: X(x), cy: Y(y), r }, a), svg); },
    label(x, y, t, col, anchor = 'end', dy = 0) { return S('text', { x: X(x), y: Y(y) + dy, fill: col || C.ink, 'text-anchor': anchor, class: 'lab', style: col ? `fill:${col}` : '' }, svg, t); },
    // crosshair + tooltip on a chart whose x is continuous
    hover(fnHtml, onX) { const r = S('rect', { x: m.l, y: m.t, width: pw, height: ph, fill: 'transparent', style: 'cursor:crosshair' }, svg);
      const ln = S('line', { y1: m.t, y2: m.t + ph, stroke: C.ink, opacity: 0, 'pointer-events': 'none' }, svg);
      const mv = ev => { const b = svg.getBoundingClientRect(), px = (ev.clientX - b.left) / b.width * W, x = invX(px); ln.setAttribute('x1', px); ln.setAttribute('x2', px); ln.setAttribute('opacity', .35); tip(ev, fnHtml(x)); if (onX && ev.buttons) onX(x); };
      r.addEventListener('pointermove', mv); r.addEventListener('pointerdown', ev => { if (onX) { const b = svg.getBoundingClientRect(); onX(invX((ev.clientX - b.left) / b.width * W)); } });
      r.addEventListener('pointerleave', () => { ln.setAttribute('opacity', 0); untip(); }); },
  };
  return api;
}

export function redrawOnResize(el, draw) {
  let w = el.clientWidth, sch = false;
  new ResizeObserver(() => { if (el.clientWidth === w || sch) return; w = el.clientWidth; sch = true; requestAnimationFrame(() => { sch = false; draw(); }); }).observe(el);
}

// Binds <input type=range id=...> elements to an update function, with <output> formatting.
export function bindRanges(root, spec, update) {
  const st = {};
  for (const id in spec) { const inp = $('#' + id, root), out = $(`output[for=${id}]`, root);
    const sync = () => { st[id] = +inp.value; if (out) out.textContent = spec[id](st[id]); };
    inp.addEventListener('input', () => { sync(); update(); }); sync(); }
  st.set = vals => { for (const k in vals) { $('#' + k, root).value = vals[k]; st[k] = +$('#' + k, root).value; const out = $(`output[for=${k}]`, root); if (out) out.textContent = spec[k](st[k]); } update(); };
  return st;
}

export function seg(root, onChange) { const bs = $$('button', root);
  bs.forEach(b => b.addEventListener('click', () => { bs.forEach(x => x.setAttribute('aria-pressed', x === b)); onChange(b.dataset.v, b); })); }
