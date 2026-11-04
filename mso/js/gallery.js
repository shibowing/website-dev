// Trajectory gallery: SubT, CART D2 and EuRoC, drawn live from the recorded runs.
import { $, $$, C, S, chart, tip, untip, seg, redrawOnResize, reduced } from './core.js?v=9aa0d3f3';
import { SUBT, CART, EUROC } from './data_demos.js?v=9aa0d3f3';
import { EU } from './datasets.js?v=9aa0d3f3';

const SUBT_IDS = ['10', '11', '12', '13', '14', '15'], CART_IDS = ['D2'], EU_IDS = Object.keys(EUROC.rows);
// On EuRoC the two thermal/RGB slots hold cameras 0 and 1; mono runs use camera 0 only.
const DS = { subt: { ids: SUBT_IDS, cams: ['RGB', 'Thermal'], label: s => `SubT ${s}`, errMax: .8, trust: 1, keys: ['gt', 'passive', 'active'] },
  cart: { ids: CART_IDS, cams: ['RGB', 'Thermal'], label: s => `CART ${s}`, errMax: 3, trust: 1, keys: ['gt', 'passive', 'active'] },
  euroc: { ids: EU_IDS, cams: ['Camera 0', 'Camera 1'], label: s => s, errMax: .4, trust: .5, keys: ['gt', 'passive', 'active'] } };
const TBL = { rgb: 'rgb', thermal: 'th', passive: 'passive', active: 'active' };
const RUNS = { gt: { nm: 'Reference', tok: '--c-ref', w: 1.5, dash: [] }, rgb: { nm: 'RGB only', tok: '--rgb', w: 1.8, dash: [7, 4], shape: 'circle' }, thermal: { nm: 'Thermal only', tok: '--thermal', w: 1.8, dash: [2, 4], shape: 'tri' }, passive: { nm: 'Passive BA', tok: '--passive', w: 2, dash: [], shape: 'circle' }, active: { nm: 'Active BA', tok: '--active', w: 2.6, dash: [], shape: 'diamond' } };
const ORDER = ['gt', 'rgb', 'thermal', 'passive', 'active'];
const css = (el, tok) => getComputedStyle(el).getPropertyValue(tok).trim();
const at = (P, q) => { let lo = 0, hi = P.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (P[m][0] < q) lo = m + 1; else hi = m; } return P[lo]; };
const lerp = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, f))));
// Sequential ramps on the dark map: one hue each, brighter means more of the thing being shown.
const ERR_RAMP = [[78, 62, 168], [238, 232, 255]], TRUST_RAMP = [[122, 54, 22], [255, 196, 164]];
const rgbStr = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const nice = v => { const b = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map(k => k * b).find(k => v / k <= 4) || 10 * b; };
const pct = (a, p) => { const d = (a / p - 1) * 100; return (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(0) + '%'; };

function bounds(s, keys) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; keys.forEach(k => (k === 'gt' ? s.gt : s.runs[k].path).forEach(p => { if (p[1] < a) a = p[1]; if (p[1] > b) b = p[1]; if (p[2] < c) c = p[2]; if (p[2] > d) d = p[2]; })); return { x0: a, x1: b, y0: c, y1: d }; }
function fit(b, W, H, pad) { const k = Math.min((W - 2 * pad) / Math.max(b.x1 - b.x0, .1), (H - 2 * pad) / Math.max(b.y1 - b.y0, .1)); return { k, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 }; }
function sizeCanvas(cv) { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), W = Math.max(40, r.width), H = Math.max(40, r.height); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return { x, W, H }; }
function line(x, P, sx, sy, end = 1e9) { let pen = false; x.beginPath(); for (const p of P) { if (p[0] > end) break; const a = sx(p[1]), b = sy(p[2]); if (pen) x.lineTo(a, b); else { x.moveTo(a, b); pen = true; } } x.stroke(); }
function shape(x, kind, a, b, r, fill, ring) { x.beginPath(); if (kind === 'diamond') { x.moveTo(a, b - r - 1); x.lineTo(a + r + 1, b); x.lineTo(a, b + r + 1); x.lineTo(a - r - 1, b); x.closePath(); } else if (kind === 'tri') { x.moveTo(a, b - r); x.lineTo(a + r, b + r - 1); x.lineTo(a - r, b + r - 1); x.closePath(); } else x.arc(a, b, r, 0, 7); x.fillStyle = fill; x.fill(); x.lineWidth = 2; x.strokeStyle = ring; x.stroke(); }

export async function initGallery() {
  const root = $('#demo-gallery'), D = await fetch('data/gallery.json').then(r => r.json()), N = D.frames;
  const cv = $('#g-map'), wrap = $('#g-mapwrap'), scrub = $('#g-scrub'), playBtn = $('#g-play');
  const on = { gt: true, rgb: false, thermal: false, passive: true, active: true };
  let id = '10', ds = 'subt', cfg = 'two', IDS = SUBT_IDS, t = 0, playing = false, last = 0, speed = 10, colour = 'solid', follow = false, view = null, cursors = [], tab = 'seq', hoverPt = null;
  const dk = s => ds === 'euroc' && cfg === 'mono' ? s + '_m' : s, mono = () => ds === 'euroc' && cfg === 'mono', seq = () => D.seqs[dk(id)], ix = () => IDS.indexOf(id);
  const scoreOf = (k, sid = id) => SUBT_IDS.includes(sid) ? SUBT[TBL[k]][SUBT_IDS.indexOf(sid)] : CART_IDS.includes(sid) ? CART[TBL[k]][CART.seq.indexOf(sid)] : EU[cfg][k][EU_IDS.indexOf(sid)], lab = () => DS[ds].label(id), errMax = () => DS[ds].errMax, cams = () => DS[ds].cams;

  /* ---- preload frames so changing sequence does not flash ---- */
  const held = []; const preload = sid => ['rgb', 'thermal'].forEach(c => { const i = new Image(); i.src = `img/gallery/${sid}_${c}.jpg?v=9aa0d3f3`; held.push(i); });

  /* ---- rail ---- */
  const rail = $('#g-rail');
  function buildRail() { rail.innerHTML = IDS.map(s => { const a = scoreOf('active', s), p = scoreOf('passive', s); return `<button class="gal-card" data-s="${s}" aria-pressed="false"><canvas aria-hidden="true"></canvas><span class="gal-card-t"><b>${DS[ds].label(s)}</b><span class="num">${a.toFixed(3)} m</span><small class="num">${p == null ? 'Passive BA failed' : pct(a, p) + ' vs passive'}</small></span></button>`; }).join('');
    $$('.gal-card', rail).forEach((b, i, all) => { b.addEventListener('click', () => pick(b.dataset.s));
      b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = all[(i + d + all.length) % all.length]; n.focus(); pick(n.dataset.s); }); }); thumbs(); }
  function drawThumb(c, s, withTime) { const { x, W, H } = sizeCanvas(c), S0 = D.seqs[dk(s)], f = fit(bounds(S0, ['gt', 'active']), W, H, 7), sx = v => W / 2 + (v - f.cx) * f.k, sy = v => H / 2 - (v - f.cy) * f.k, host = c.parentElement;
    x.clearRect(0, 0, W, H); x.lineJoin = 'round'; x.setLineDash([]); x.lineWidth = 1; x.globalAlpha = .55; x.strokeStyle = css(host, '--c-ref'); line(x, S0.gt, sx, sy); x.globalAlpha = 1; x.lineWidth = 1.5; x.strokeStyle = css(host, '--active'); line(x, S0.runs.active.path, sx, sy); }
  const thumbs = () => $$('.gal-card', rail).forEach(b => drawThumb($('canvas', b), b.dataset.s));

  /* ---- series toggles ---- */
  const swatch = k => { const r = RUNS[k], sd = r.dash.length ? `stroke-dasharray="${r.dash.join(' ')}"` : ''; return `<svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true"><line x1="0" x2="26" y1="5" y2="5" stroke="var(${r.tok})" stroke-width="2.4" ${sd}/></svg>`; };
  $('#g-show').innerHTML = ORDER.filter(k => k !== 'rgb' && k !== 'thermal').map(k => `<button data-k="${k}" aria-pressed="${on[k]}" title="Show or hide this path">${swatch(k)}${RUNS[k].nm}</button>`).join('');
  $$('#g-show [data-k]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k; on[k] = !on[k]; b.setAttribute('aria-pressed', on[k]); drawPlots(); draw(); }));

  /* ---- map ---- */
  function viewNow(W, H) { const S0 = seq(); if (!view || view.id !== id) { const b = bounds(S0, ['gt', 'passive', 'active']); view = Object.assign(fit(b, W, H, 26), { id, base: 0, zoom: 1, px: 0, py: 0 }); view.base = view.k; }
    const k = view.base * view.zoom; if (follow) { const p = at(S0.runs.active.path, t); view.px = view.cx - p[1]; view.py = view.cy - p[2]; } return { k, sx: v => W / 2 + (v - view.cx + view.px) * k, sy: v => H / 2 - (v - view.cy + view.py) * k }; }
  function draw() { if (tab !== 'seq') return; const { x, W, H } = sizeCanvas(cv), S0 = seq(), { k, sx, sy } = viewNow(W, H), ink = css(wrap, '--ink'), grid = css(wrap, '--grid'), muted = css(wrap, '--muted'), bg = '#0b0d11';
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.setLineDash([]);
    // grid every `step` metres, in the map's own frame
    const step = nice(90 / k); x.strokeStyle = grid; x.lineWidth = 1; x.beginPath();
    const x0 = view.cx - view.px - W / 2 / k, y0 = view.cy - view.py - H / 2 / k;
    for (let v = Math.ceil(x0 / step) * step; sx(v) < W; v += step) { x.moveTo(sx(v), 0); x.lineTo(sx(v), H); }
    for (let v = Math.ceil(y0 / step) * step; sy(v) > 0; v += step) { x.moveTo(0, sy(v)); x.lineTo(W, sy(v)); } x.stroke();
    x.lineJoin = 'round'; x.lineCap = 'round';
    const heads = []; const ref = at(S0.gt, t);
    for (const key of ORDER) { if (!on[key] || (key !== 'gt' && !S0.runs[key])) continue; const r = RUNS[key], P = key === 'gt' ? S0.gt : S0.runs[key].path, col = css(wrap, r.tok);
      x.setLineDash(r.dash); x.strokeStyle = col; x.lineWidth = 1; x.globalAlpha = key === 'gt' ? .45 : .2; line(x, P, sx, sy); x.globalAlpha = 1;
      if (key === 'gt') { x.lineWidth = r.w; x.globalAlpha = .9; line(x, P, sx, sy, t); x.globalAlpha = 1; x.setLineDash([]); continue; }
      x.lineWidth = r.w;
      if (key === 'active' && colour !== 'solid') { x.setLineDash([]); const W2 = mono() ? S0.weights.rgb : S0.weights.thermal; let prev = null; for (const p of P) { if (p[0] > t) break; if (prev) { const f = colour === 'err' ? p[3] / errMax() : (() => { const w = at(W2, p[0]); return w[1] == null ? -1 : (1 - w[1]) / DS[ds].trust; })(); x.strokeStyle = f < 0 ? '#555a66' : rgbStr(lerp(...(colour === 'err' ? ERR_RAMP : TRUST_RAMP), f)); x.beginPath(); x.moveTo(sx(prev[1]), sy(prev[2])); x.lineTo(sx(p[1]), sy(p[2])); x.stroke(); } prev = p; } }
      else line(x, P, sx, sy, t);
      x.setLineDash([]); if (P[0][0] <= t) { const p = at(P, t), a = sx(p[1]), b = sy(p[2]); x.strokeStyle = col; x.lineWidth = 1; x.setLineDash([2, 3]); x.globalAlpha = .8; x.beginPath(); x.moveTo(a, b); x.lineTo(sx(ref[1]), sy(ref[2])); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; heads.push([key, a, b, col, p]); } }
    if (on.gt) shape(x, 'circle', sx(ref[1]), sy(ref[2]), 3.5, ink, bg);
    heads.forEach(([key, a, b, col]) => shape(x, RUNS[key].shape, a, b, 6, col, bg));
    // direct labels at each moving head, nudged apart so they never stack
    x.font = '500 12px "Instrument Sans",system-ui,sans-serif'; x.textBaseline = 'middle'; const placed = [];
    heads.slice().sort((p, q) => p[2] - q[2]).forEach(([key, a, b, , p]) => { const txt = `${RUNS[key].nm} ${p[3].toFixed(2)} m`, w = x.measureText(txt).width; let ly = b, left = a + 12 + w > W - 6; while (placed.some(q => Math.abs(q - ly) < 16)) ly += 16; placed.push(ly); const lx = left ? a - 12 - w : a + 12; x.fillStyle = 'rgba(11,13,17,.72)'; x.fillRect(lx - 3, ly - 8, w + 6, 16); x.fillStyle = ink; x.fillText(txt, lx, ly); });
    if (hoverPt) { x.strokeStyle = ink; x.lineWidth = 1.5; x.beginPath(); x.arc(sx(hoverPt[1]), sy(hoverPt[2]), 7, 0, 7); x.stroke(); }
    // scale bar
    const bar = step * k, by = H - 16; x.strokeStyle = ink; x.lineWidth = 2; x.beginPath(); x.moveTo(14, by); x.lineTo(14 + bar, by); x.stroke(); x.fillStyle = muted; x.textBaseline = 'alphabetic'; x.fillText(`${step} m`, 14, by - 7); }

  // Hover: nearest Active BA pose. Click seeks there, drag pans.
  let drag = null; const nearest = (ev) => { const r = cv.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, { sx, sy } = viewNow(r.width, r.height); let best = null, bd = 576; for (const p of seq().runs.active.path) { const d = (sx(p[1]) - mx) ** 2 + (sy(p[2]) - my) ** 2; if (d < bd) { bd = d; best = p; } } return best; };
  cv.addEventListener('pointerdown', ev => { drag = { x: ev.clientX, y: ev.clientY, moved: false }; cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener('pointermove', ev => { if (drag && ev.buttons) { const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; if (drag.moved && !follow) { const k = view.base * view.zoom; view.px += dx / k; view.py -= dy / k; drag.x = ev.clientX; drag.y = ev.clientY; untip(); draw(); } return; }
    const p = nearest(ev); hoverPt = p; if (p) { const w = at(mono() ? seq().weights.rgb : seq().weights.thermal, p[0]); tip(ev, `<b>t = ${p[0].toFixed(0)} s</b><br>Active BA error ${p[3].toFixed(2)} m<br>${mono() ? cams()[0] : cams()[1]} ${w[1] == null ? 'no measurements' : 'a² ' + w[1].toFixed(2)}<br>Click to jump here`); cv.style.cursor = 'pointer'; } else { untip(); cv.style.cursor = 'grab'; } if (!playing) draw(); });
  cv.addEventListener('pointerup', ev => { if (drag && !drag.moved) { const p = nearest(ev); if (p) setT(p[0]); } drag = null; });
  cv.addEventListener('pointerleave', () => { hoverPt = null; untip(); if (!playing) draw(); });
  const zoom = f => { view.zoom = Math.min(16, Math.max(1, view.zoom * f)); if (view.zoom === 1 && !follow) view.px = view.py = 0; draw(); };
  $('#g-zin').addEventListener('click', () => zoom(1.5)); $('#g-zout').addEventListener('click', () => zoom(1 / 1.5));
  seg($('#g-view'), v => { follow = v === 'follow'; if (follow) view.zoom = Math.max(view.zoom, 4); else { view.zoom = 1; view.px = view.py = 0; } draw(); });
  seg($('#g-colour'), v => { colour = v; legendRamp(); draw(); });
  function legendRamp() { const el = $('#g-ramp'); if (colour === 'solid') { el.hidden = true; return; } el.hidden = false; const [a, b] = colour === 'err' ? ERR_RAMP : TRUST_RAMP; el.innerHTML = `<span>${colour === 'err' ? '0 m' : 'a² 1.0'}</span><i style="background:linear-gradient(90deg,${rgbStr(a)},${rgbStr(b)})"></i><span>${colour === 'err' ? errMax() + ' m or more' : (DS[ds].trust === 1 ? 'a² 0' : 'a² 0.5 or less')}</span>`; }
  const fsBtn = $('#g-full'); if (!wrap.requestFullscreen) fsBtn.hidden = true; fsBtn.addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : wrap.requestFullscreen(); });
  document.addEventListener('fullscreenchange', () => { fsBtn.textContent = document.fullscreenElement ? 'Exit' : 'Enlarge'; view = null; draw(); });

  /* ---- synced plots ---- */
  function drawPlots() { const S0 = seq(), tmax = S0.dur, xt = []; for (let v = 0, d = tmax < 60 ? 10 : 50; v <= tmax; v += d) xt.push(v);
    const shown = ['rgb', 'thermal', 'passive', 'active'].filter(k => on[k] && S0.runs[k]), peak = Math.max(.2, ...shown.map(k => Math.max(...S0.runs[k].path.map(p => p[3])))), step = nice(peak), top = Math.ceil(peak / step) * step, yt = []; for (let v = 0; v <= top + 1e-6; v += step) yt.push(+v.toFixed(3));
    const c1 = chart($('#g-err'), { h: 170, x: [0, tmax], y: [0, top], xt, yt, yf: v => v.toFixed(step < 1 ? (step < .1 ? 2 : 1) : 0), xl: 'time in run (s)', yl: 'error (m)', label: `Position error over time on ${lab()}`, m: { t: 8 } });
    // colour key for exactly the lines drawn (same colours and dashes as the chart)
    $('#g-errleg').innerHTML = shown.map(k => `<span><i style="color:var(${RUNS[k].tok});border-top-style:${k === 'rgb' ? 'dashed' : k === 'thermal' ? 'dotted' : 'solid'}"></i>${RUNS[k].nm}</span>`).join('');
    shown.forEach(k => c1.path(S0.runs[k].path.map(p => [p[0], p[3]]), { stroke: `var(${RUNS[k].tok})`, 'stroke-width': k === 'active' ? 2 : 1.5, 'stroke-dasharray': RUNS[k].dash.join(' ') }));
    c1.hover(q => `<b>t = ${q.toFixed(0)} s</b>` + shown.map(k => { const p = at(S0.runs[k].path, q); return `<br>${RUNS[k].nm} ${p[3].toFixed(2)} m`; }).join(''), setT);
    // Zoomed to this sequence's own range, so every solve stays on the plot.
    const trustKeys = mono() ? ['rgb'] : ['rgb', 'thermal'], allW = trustKeys.flatMap(k => S0.weights[k].map(r => r[1]).filter(v => v != null)).sort((a, b) => a - b), low = allW.length ? allW[0] : 0, floorY = Math.min(.9, Math.max(0, Math.floor((low - .005) / .05) * .05)), tickStep = 1 - floorY > .5 ? .2 : 1 - floorY > .25 ? .1 : .05, yTicks = []; for (let v = 1; v >= floorY - 1e-6; v -= tickStep) yTicks.push(+v.toFixed(2));
    const c2 = chart($('#g-trust'), { h: 170, x: [0, tmax], y: [floorY, 1.005], xt, yt: yTicks, yf: v => v.toFixed(2), xl: 'time in run (s)', yl: 'camera weight a²', label: `Solved camera weights on ${lab()}`, m: { t: 8, l: 54 } });
    const ws = k => { const o = []; let prev = null; S0.weights[k].forEach(r => { if (prev != null && r[0] - prev > 1) o.push(null); o.push(r[1] == null ? null : [r[0], r[1]]); prev = r[0]; }); return o; };
    c2.path(ws('rgb'), { stroke: 'var(--rgb)', 'stroke-width': 1.6 }); c2.path(ws('thermal'), { stroke: 'var(--thermal)', 'stroke-width': 1.6 });
    const wl = r => r[1] == null ? 'no measurements' : 'a² ' + r[1].toFixed(2);
    c2.hover(q => `<b>t = ${q.toFixed(0)} s</b><br>${cams()[0]} ${wl(at(S0.weights.rgb, q))}${mono() ? '' : `<br>${cams()[1]} ${wl(at(S0.weights.thermal, q))}`}`, setT);
    cursors = [c1, c2].map(c => [S('line', { y1: c.m.t, y2: c.m.t + c.ph, stroke: 'var(--ink)', 'stroke-width': 1.5, 'pointer-events': 'none' }, c.svg), c]); moveCursors(); }
  const moveCursors = () => cursors.forEach(([l, c]) => { l.setAttribute('x1', c.X(t)); l.setAttribute('x2', c.X(t)); });

  /* ---- time ---- */
  function setT(nt) { const S0 = seq(); t = Math.max(0, Math.min(S0.dur, nt)); scrub.value = t; $('#g-t').textContent = `${t.toFixed(0)} s`; moveCursors();
    const i = Math.round(t / S0.dur * (N - 1)), pos = `${(i % 10) / 9 * 100}% ${Math.floor(i / 10) / 9 * 100}%`; $('#g-rgb').style.backgroundPosition = pos; $('#g-th').style.backgroundPosition = pos;
    const lab = r => r[1] == null ? 'no measurements' : `${r[2]} obs · a² ${r[1].toFixed(2)}`, wr = at(S0.weights.rgb, t), wt = at(mono() ? S0.weights.rgb : S0.weights.thermal, t); $('#g-rgbw').textContent = t < S0.weights.rgb[0][0] ? 'initializing' : lab(wr); $('#g-thw').textContent = t < S0.weights.thermal[0][0] ? 'initializing' : lab(wt);
    const A = S0.runs.active.path, P = S0.runs.passive.path; $('#g-read').innerHTML = A[0][0] > t ? `At <b>t = ${t.toFixed(0)} s</b>, Active BA is still initializing.` : `At <b>t = ${t.toFixed(0)} s</b>, Active BA is <b>${at(A, t)[3].toFixed(2)} m</b> from the reference${P[P.length - 1][0] < t - 1 ? ', and Passive BA has stopped' : ` and Passive BA is <b>${at(P, t)[3].toFixed(2)} m</b>`}.`;
    draw(); }
  function loop(now) { if (!playing) return; const dt = (now - last) / 1000; last = now; const end = seq().dur; if (t + dt * speed >= end) { setT(end); stop(); return; } setT(t + dt * speed); requestAnimationFrame(loop); }
  function stop() { playing = false; playBtn.textContent = 'Play'; }
  playBtn.addEventListener('click', () => { if (playing) return stop(); playing = true; playBtn.textContent = 'Pause'; if (t >= seq().dur - .5) t = 0; last = performance.now(); requestAnimationFrame(loop); });
  scrub.addEventListener('input', () => { stop(); setT(+scrub.value); });
  seg($('#g-speed'), v => { speed = +v; });

  /* ---- sequence ---- */
  function score() { if (ds === 'euroc') { const a = scoreOf('active'), p = scoreOf('passive'), kp = (l, v, sub, cl) => `<div class="kpi"><b class="num ${cl}">${v == null ? 'Failed' : v.toFixed(3) + ' m'}</b><span>${l}${sub ? `<br>${sub}` : ''}</span></div>`; $('#g-score').innerHTML = kp('Passive BA', p, '', 'c-pa') + kp('Active BA', a, p == null ? '' : `${pct(a, p)} against Passive BA`, 'c-ac'); return; }
    const sr = scoreOf('rgb'), sh = scoreOf('thermal') ?? 1e9, best = Math.min(sr, sh), bn = sr <= sh ? 'RGB' : 'Thermal', a = scoreOf('active'), p = scoreOf('passive'), row = (lbl, v, sub, cl = '') => `<div class="kpi"><b class="num ${cl}">${v.toFixed(3)} m</b><span>${lbl}${sub ? `<br>${sub}` : ''}</span></div>`;
    const beat = a > best ? `${(a - best).toFixed(3)} m worse than the better camera` : a === best ? 'ties the better camera' : `${(best - a).toFixed(3)} m better than the better camera`, pbeat = p > best ? `${(p - best).toFixed(3)} m worse than the better camera` : p === best ? 'ties the better camera' : `${(best - p).toFixed(3)} m better than the better camera`;
    $('#g-score').innerHTML = row(`Better single camera`, best, bn) + row('Passive BA', p, pbeat, 'c-pa') + row('Active BA', a, `${beat}; ${pct(a, p)} against Passive BA`, 'c-ac'); }
  function pick(sid) { id = sid; view = null; hoverPt = null; const S0 = seq(); $$('.gal-card', rail).forEach(b => b.setAttribute('aria-pressed', b.dataset.s === id));
    $('#g-name').textContent = lab(); $('#g-chips').innerHTML = `<span>${S0.dur.toFixed(0)} s</span><span>${S0.len.toFixed(0)} m path</span>`;
    $('#g-prev').disabled = ix() === 0; $('#g-next').disabled = ix() === IDS.length - 1;
    const AR = ds === 'euroc' ? ['25/16', '25/16'] : ds === 'cart' ? ['8/5', '5/4'] : ['4/3', '5/4']; $('#g-rgb').style.aspectRatio = AR[0]; $('#g-th').style.aspectRatio = AR[1]; $('.gal-cams .frame .lbl').textContent = cams()[0]; $$('.gal-cams .frame .lbl')[1].textContent = cams()[1]; $$('.gal-cams .frame')[1].hidden = mono(); $('#g-leg1').parentElement.hidden = mono(); if (mono() && colour === 'trust') $('#g-colour [data-v=solid]').click(); $('#g-colour [data-v=trust]').style.display = mono() ? 'none' : ''; $('#g-leg0').textContent = cams()[0]; $('#g-leg1').textContent = cams()[1]; $('#g-rgb').style.backgroundImage = `url(img/gallery/${id}_rgb.jpg?v=9aa0d3f3)`; $('#g-th').style.backgroundImage = `url(img/gallery/${id}_thermal.jpg?v=9aa0d3f3)`;
    scrub.max = S0.dur; const start = S0.runs.active.path[0][0]; t = playing ? start : Math.min(S0.dur, start + (S0.dur - start) * .55); score(); drawPlots(); setT(t); if (tab === 'all') setTab('seq'); }
  $('#g-prev').addEventListener('click', () => pick(IDS[ix() - 1])); $('#g-next').addEventListener('click', () => pick(IDS[ix() + 1]));

  /* ---- overview ---- */
  function buildAll() { $('#g-all').innerHTML = IDS.map(s => { const a = scoreOf('active', s), p = scoreOf('passive', s), nm = DS[ds].label(s), ptx = p == null ? 'failed' : p.toFixed(3) + ' m'; return `<button class="gal-tile" data-s="${s}" aria-label="Open ${nm}"><canvas aria-hidden="true"></canvas><span class="gal-tile-t"><b>${nm}</b><span class="num">Active BA ${a.toFixed(3)} m · Passive BA ${ptx}</span></span></button>`; }).join('');
    $('#g-all').dataset.n = IDS.length; $('.gal-many-key span i').parentElement.lastChild.textContent = `Active BA, brighter means more error (0 to ${errMax()} m)`;
    $$('.gal-tile').forEach(b => b.addEventListener('click', () => { pick(b.dataset.s); setTab('seq'); $('#g-tab [data-v=seq]').click(); })); }
  // Switching dataset rebuilds the list and shows what that dataset can compare; a run EuRoC does not have cannot be switched on.
  function setDataset(v, first) { ds = v; IDS = DS[v].ids; $('#g-cfg').hidden = v !== 'euroc'; $$('#g-show [data-k]').forEach(b => { b.style.display = DS[v].keys.includes(b.dataset.k) ? '' : 'none'; }); $('#g-colour [data-v=trust]').textContent = `${cams()[1]} trust`; buildRail(); buildAll(); legendRamp(); if (!first) { pick(v === 'subt' ? '12' : v === 'cart' ? 'D2' : 'MH01'); if (tab === 'all') drawAll(); } }
  seg($('#g-cfg'), v => { stop(); cfg = v; buildRail(); buildAll(); pick(id); if (tab === 'all') drawAll(); });
  seg($('#g-ds'), v => { stop(); if (v === 'euroc') EU_IDS.forEach(preload); if (v === 'cart') CART_IDS.forEach(preload); setDataset(v); });
  function drawAll() { $$('.gal-tile').forEach(b => { const c = $('canvas', b), { x, W, H } = sizeCanvas(c), S0 = D.seqs[dk(b.dataset.s)], f = fit(bounds(S0, ['gt', 'passive', 'active']), W, H, 16), sx = v => W / 2 + (v - f.cx) * f.k, sy = v => H / 2 - (v - f.cy) * f.k, host = b;
    x.fillStyle = '#0b0d11'; x.fillRect(0, 0, W, H); x.lineJoin = 'round'; x.lineCap = 'round'; x.setLineDash([]); x.lineWidth = 1; x.globalAlpha = .6; x.strokeStyle = css(host, '--c-ref'); line(x, S0.gt, sx, sy); x.globalAlpha = 1;
    x.lineWidth = 1.4; x.strokeStyle = css(host, '--passive'); line(x, S0.runs.passive.path, sx, sy);
    x.lineWidth = 2; let prev = null; for (const p of S0.runs.active.path) { if (prev) { x.strokeStyle = rgbStr(lerp(...ERR_RAMP, p[3] / errMax())); x.beginPath(); x.moveTo(sx(prev[1]), sy(prev[2])); x.lineTo(sx(p[1]), sy(p[2])); x.stroke(); } prev = p; }
    const st = nice(70 / f.k), by = H - 11; x.strokeStyle = css(host, '--ink'); x.lineWidth = 2; x.beginPath(); x.moveTo(10, by); x.lineTo(10 + st * f.k, by); x.stroke(); x.fillStyle = css(host, '--muted'); x.font = '500 11px "Instrument Sans",system-ui,sans-serif'; x.fillText(`${st} m`, 10, by - 6); }); }
  function setTab(v) { tab = v; $('#g-one').hidden = v !== 'seq'; $('#g-many').hidden = v === 'seq'; rail.classList.toggle('dim', v !== 'seq'); if (v === 'seq') { stop(); view = null; drawPlots(); setT(t); } else { stop(); drawAll(); } }
  seg($('#g-tab'), setTab);

  setDataset('subt', true); pick(id); SUBT_IDS.forEach(preload);
  redrawOnResize(root, () => { thumbs(); view = null; if (tab === 'seq') { drawPlots(); setT(t); } else drawAll(); });
  if (reduced()) speed = 5;
  new IntersectionObserver(es => { if (!es[0].isIntersecting && !document.fullscreenElement) stop(); }).observe(root);
}
