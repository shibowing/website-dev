// Demos and tables driven by recorded runs and the paper's reported numbers.
import { $, $$, C, S, chart, tip, untip, seg, redrawOnResize } from './core.js?v=9aa0d3f3';

/* ---------- SubT 10 timeline: frames, supply, weights (the run behind the 3D map) ---------- */
export async function initTimeline() {
  const root = $('#demo-time'), D = await fetch('data/subt10_timeline.json').then(r => r.json()), hero = await fetch('data/hero_cloud.json').then(r => r.json());
  const tmax = D.tmax, scrub = $('#t-scrub'), S0 = D.series;
  const at = (s, t) => { let lo = 0, hi = s.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m][0] < t) lo = m + 1; else hi = m; } return s[lo]; };
  // Share of visual information = a² · N · w̄ per camera, smoothed over ±2.5 s.
  const smooth = (s, t) => { let e = 0, n = 0; for (const r of s) if (Math.abs(r[0] - t) <= 2.5) { e += r[1] * r[2] * r[3]; n++; } return n ? e / n : 0; };
  const t1 = Math.ceil(S0.rgb[0][0]); // the run stands still until the estimator initializes
  const grid = []; for (let t = t1; t <= tmax; t += 1) { const r = smooth(S0.rgb, t), h = smooth(S0.thermal, t); grid.push({ t, r, h, s: r + h > 0 ? r / (r + h) : .5 }); }
  const gridAt = t => grid[Math.max(0, Math.min(grid.length - 1, Math.round(t - t1)))];
  const w = hero.floor, res = w.res, v = hero.vox;
  const fx = x => (x - hero.lo[0]) / res, fy = y => w.h - (y - hero.lo[1]) / res;
  const fsvg = S('svg', { viewBox: `0 0 ${w.w} ${w.h}`, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': 'Top-down floor plan with the path' }, $('#t-floor'));
  S('image', { href: 'img/subt10_floor.png', width: w.w, height: w.h, opacity: .62 }, fsvg);
  S('path', { d: D.path.map((p, i) => (i ? 'L' : 'M') + fx(p[1]).toFixed(1) + ',' + fy(p[2]).toFixed(1)).join(''), fill: 'none', stroke: '#ffd23f', 'stroke-width': 1.6, opacity: .45 }, fsvg);
  const walked = S('path', { fill: 'none', stroke: '#ffd23f', 'stroke-width': 2.6 }, fsvg), me = S('circle', { r: 6, fill: '#ffd23f', stroke: '#000', 'stroke-width': 1.5 }, fsvg);
  const frameStyle = (el, t) => { const i = Math.max(0, Math.min(D.frames - 1, Math.round(t / tmax * (D.frames - 1)))); el.style.backgroundPosition = `${(i % 10) / 9 * 100}% ${Math.floor(i / 10) / 9 * 100}%`; };
  const camLabel = r => r[2] > 0 ? `${r[2].toFixed(0)} obs · a² ${r[1].toFixed(2)}` : 'no measurements';
  let t = 0, playing = false, last = 0, cursors = [];
  // The trust plot's axis fits the weights the run actually solved.
  const wtLow = Math.min(...['rgb', 'thermal', 'imu'].flatMap(k => S0[k].filter(r => r[2] > 0).map(r => r[1]))), WT_FLOOR = Math.max(0, Math.floor((wtLow - .005) / .05) * .05), wtStep = 1 - WT_FLOOR > .5 ? .2 : 1 - WT_FLOOR > .25 ? .1 : .05, wtTicks = []; for (let v = 1; v >= WT_FLOOR - 1e-6; v -= wtStep) wtTicks.push(+v.toFixed(2));
  function drawCharts() {
    const seek = x => { setT(Math.max(t1, Math.min(tmax, x))); };
    let c = chart($('#t-share'), { h: 190, x: [t1, tmax], y: [0, 1], xt: [40, 80, 120, 160, 200], yt: [0, .5, 1], yf: v => (v * 100) + '%', xl: 'time in run (s)', yl: 'visual weight', label: 'Share of visual weight per camera', m: { t: 8 } });
    const top = grid.map(g => `${c.X(g.t).toFixed(1)},${c.Y(g.s).toFixed(1)}`).join(' L');
    S('path', { d: `M${c.X(t1)},${c.Y(0)} L${top} L${c.X(tmax)},${c.Y(0)} Z`, fill: C.rgb, opacity: .85 }, c.svg);
    S('path', { d: `M${c.X(t1)},${c.Y(1)} L${top} L${c.X(tmax)},${c.Y(1)} Z`, fill: C.thermal, opacity: .85 }, c.svg);
    c.hover(x => { const g = gridAt(x); return `<b>t = ${x.toFixed(0)} s</b><br>RGB ${(g.s * 100).toFixed(0)}%<br>Thermal ${((1 - g.s) * 100).toFixed(0)}%`; }, seek);
    const cur1 = S('line', { y1: c.m.t, y2: c.m.t + c.ph, stroke: 'var(--ink)', 'stroke-width': 1.5, 'pointer-events': 'none' }, c.svg);
    const c2 = chart($('#t-wt'), { h: 190, x: [t1, tmax], y: [WT_FLOOR, 1.005], xt: [40, 80, 120, 160, 200], yt: wtTicks, yf: v => v.toFixed(2), xl: 'time in run (s)', yl: 'camera weight a²', label: 'Camera weight per camera', m: { t: 8, l: 54 } });
    const ser = k => S0[k].map(r => r[2] > 0 ? [r[0], r[1]] : null);
    c2.path(ser('imu'), { stroke: C.imu, 'stroke-width': 1.5 }); c2.path(ser('rgb'), { stroke: C.rgb, 'stroke-width': 1.6 }); c2.path(ser('thermal'), { stroke: C.thermal, 'stroke-width': 1.6 });
    c2.hover(x => { const a = at(S0.rgb, x), b = at(S0.thermal, x), i = at(S0.imu, x); const cam = r => r[2] > 0 ? `a² ${r[1].toFixed(3)} · ${r[2].toFixed(0)} obs` : 'no measurements'; return `<b>t = ${x.toFixed(1)} s</b><br>RGB ${cam(a)}<br>Thermal ${cam(b)}<br>IMU a² ${i[1].toFixed(4)}`; }, seek);
    const cur2 = S('line', { y1: c2.m.t, y2: c2.m.t + c2.ph, stroke: 'var(--ink)', 'stroke-width': 1.5, 'pointer-events': 'none' }, c2.svg);
    cursors = [[cur1, c], [cur2, c2]];
    setT(t);
  }
  function setT(nt) {
    t = Math.max(t1, nt); scrub.value = t; $('#t-clock').textContent = `${t.toFixed(0)} s`;
    frameStyle($('#t-rgb'), t); frameStyle($('#t-th'), t);
    cursors.forEach(([l, c]) => { l.setAttribute('x1', c.X(t)); l.setAttribute('x2', c.X(t)); });
    const a = at(S0.rgb, t), b = at(S0.thermal, t), g = gridAt(t);
    $('#t-rgbw').textContent = camLabel(a); $('#t-thw').textContent = camLabel(b);
    const walkedPts = D.path.filter(p => p[0] <= t); if (walkedPts.length) { walked.setAttribute('d', walkedPts.map((p, i) => (i ? 'L' : 'M') + fx(p[1]).toFixed(1) + ',' + fy(p[2]).toFixed(1)).join('')); const l = walkedPts[walkedPts.length - 1]; me.setAttribute('cx', fx(l[1])); me.setAttribute('cy', fy(l[2])); }
    const dom = g.s > .72 ? 'RGB carries most of the visual weight here.' : g.s < .28 ? 'Thermal now carries most of the visual weight: RGB has lost most of its features.' : 'Both cameras contribute.';
    $('#t-read').innerHTML = `At <b>t = ${t.toFixed(0)} s</b>, RGB holds <b>${(g.s * 100).toFixed(0)}%</b> of the visual weight and thermal <b>${((1 - g.s) * 100).toFixed(0)}%</b>. ${dom}`;
  }
  scrub.min = t1; scrub.max = tmax; scrub.addEventListener('input', () => { playing = false; $('#t-play').textContent = 'Play'; setT(+scrub.value); });
  $('#t-play').addEventListener('click', () => { playing = !playing; $('#t-play').textContent = playing ? 'Pause' : 'Play'; if (playing && t >= tmax - .5) t = t1; last = performance.now(); if (playing) requestAnimationFrame(loop); });
  function loop(now) { if (!playing) return; t += (now - last) / 1000 * 6; last = now; if (t >= tmax) { t = tmax; playing = false; $('#t-play').textContent = 'Play'; } setT(t); if (playing) requestAnimationFrame(loop); }
  $$('[data-t]', root).forEach(b => b.addEventListener('click', () => { playing = false; $('#t-play').textContent = 'Play'; setT(+b.dataset.t); }));
  t = 108; drawCharts(); redrawOnResize(root, drawCharts);
}

/* ---------- Paper results ---------- */
// Paper Table I (RSS 2027). SubT 12 has no thermal-only score: that run aborted.
export const SUBT = { seq: ['SubT 10', 'SubT 11', 'SubT 12', 'SubT 13', 'SubT 14', 'SubT 15'],
  rgb: [.198, .165, .466, .178, .148, .308], th: [.374, .344, null, 10.15, .429, .336],
  passive: [.174, .237, .508, .130, .143, .199], joint: [.152, .190, .539, .161, .146, .207], active: [.141, .185, .492, .151, .137, .225] };
export const CART = { seq: ['C1', 'C2', 'C3', 'C4', 'D1', 'D2'],
  rgb: [1.903, .619, 1.411, 1.088, .798, .594], th: [16.62, 2.673, 23.04, 561.7, 833.0, 3.934],
  passive: [1.748, .514, .973, .751, .491, 5.958], joint: [1.395, 1.243, .969, .921, .551, .683], active: [1.190, .517, .962, 1.057, .466, .710] };
export const ALL = { seq: [...CART.seq, ...SUBT.seq] }; for (const k of ['rgb', 'th', 'passive', 'joint', 'active']) ALL[k] = [...CART[k], ...SUBT[k]];
// Means and mean excess from the unrounded scores behind Table I, so they match the paper's text.
export const AGG = { all: { passive: [.985, .457], joint: [.596, .068], active: [.519, .014] }, cart: { passive: [1.739, .894], joint: [.960, .119], active: [.817, .019] }, subt: { passive: [.232, .019], joint: [.233, .016], active: [.222, .008] } };
export const bestOf = D => D.rgb.map((r, i) => D.th[i] == null ? r : Math.min(r, D.th[i]));
// Paper Table II
const CART_FULL = [['VINS-Fusion (VIO)', 'RGB', [1.555, null, 3.277, 1.377, 1.031, .725]], ['VINS-Fusion (VIO)', 'Thermal', [7.284, 10.6, 5.321, 2.034, .879, null]],
  ['OpenVINS', 'RGB', [null, 3.573, null, null, .475, .7]], ['OpenVINS', 'Thermal', [null, 5.311, null, null, 1.073, null]], ['ROVTIO', 'RGB', [23.3, .621, 23.92, 2.646, .465, .87]], ['ROVTIO', 'Thermal', [20.37, 1.747, 8.812, 3.335, .484, 5.787]], ['ROVTIO', 'RGB + Thermal', [38.9, 1.922, 3.29, 2.249, .519, 1.31]],
  ['Ours, Passive BA', 'RGB + Thermal', CART.passive], ['Ours, Active BA', 'RGB + Thermal', CART.active]];
export const EUROC = { cols: ['OKVIS', 'VINS-Mono', 'ROVIO', 'MSCKF', 'Passive BA, mono', 'Active BA, mono', 'Kimera', 'VINS-Fusion', 'Passive BA, 2 mono', 'Active BA, 2 mono'],
  rows: { MH01: [.33, .15, .21, .42, .082, .121, .11, .21, .056, .036], MH02: [.37, .15, .25, .45, .098, .079, .1, .25, .075, .088], MH03: [.25, .22, .25, .23, .123, .085, .16, .25, .104, .107], MH04: [.27, .32, .49, .37, .197, .108, .24, .49, .198, .208], MH05: [.39, .3, .52, .48, .129, .082, .35, .52, .126, .12], V101: [.09, .08, .1, .34, .055, .053, .05, .1, .069, .064], V102: [.14, .11, .1, .2, .048, .048, .08, .11, .044, .042], V103: [.21, .18, .14, .67, .069, .071, .07, .18, .068, .076], V201: [.09, .08, .12, .1, .034, .029, .08, .08, .04, .028], V202: [.17, .16, .14, .16, .081, .073, .1, .16, .072, .08], V203: [.23, .27, .14, 1.13, .268, .435, .21, .27, .102, .138] } };

const EST = { passive: ['Passive BA', C.passive, 'circle'], joint: ['Joint Huber', 'var(--c-cov)', 'tri'], active: ['Active BA', C.active, 'diamond'] };
const fmt = v => v == null ? '—' : v.toFixed(3).replace(/0$/, m => m);

function marker(svg, x, y, shape, col, r = 5.5) { const a = { fill: col, stroke: C.surface, 'stroke-width': 1.5 };
  if (shape === 'diamond') return S('path', Object.assign({ d: `M${x},${y - r - 1}l${r + 1},${r + 1}l${-r - 1},${r + 1}l${-r - 1},${-r - 1}Z` }, a), svg);
  if (shape === 'square') return S('rect', Object.assign({ x: x - r + 1, y: y - r + 1, width: 2 * r - 2, height: 2 * r - 2 }, a), svg);
  if (shape === 'tri') return S('path', Object.assign({ d: `M${x},${y - r}l${r},${2 * r - 1}l${-2 * r},0Z` }, a), svg);
  return S('circle', Object.assign({ cx: x, cy: y, r }, a), svg); }

export function initResults() {
  const root = $('#demo-res'); let ds = 'all', view = 'ratio'; const on = { passive: true, joint: false, active: true };
  const sets = { all: ALL, subt: SUBT, cart: CART };
  function draw() {
    const D = sets[ds], ests = Object.keys(EST).filter(k => on[k] && D[k]), n = D.seq.length, rowH = ds === 'all' ? 34 : 44, best = bestOf(D);
    // Log scale, as in the paper's Fig. 4(a): CART D2 is ten times worse while most rows sit near 1.
    const maxv = view === 'ratio' ? (ds === 'subt' ? 2 : 13) : (ds === 'subt' ? .8 : 8);
    const h = n * rowH + 66; const host = $('#r-chart'); host.textContent = '';
    const Wd = Math.max(300, host.clientWidth), ml = 72, mr = 18, mt = 26, mb = 40, svg = S('svg', { viewBox: `0 0 ${Wd} ${h}`, role: 'img', 'aria-label': 'Fused error per sequence' }, host);
    const minv = view === 'ratio' ? .5 : .1, X = v => ml + Math.log(v / minv) / Math.log(maxv / minv) * (Wd - ml - mr), Y = i => mt + i * rowH + rowH / 2;
    const ticks = (view === 'ratio' ? (ds === 'subt' ? [.5, .75, 1, 1.5, 2] : [.5, 1, 2, 5, 10]) : [.1, .2, .5, 1, 2, 5]).filter(v => v <= maxv);
    ticks.forEach(v => { S('line', { x1: X(v), x2: X(v), y1: mt - 4, y2: h - mb, stroke: C.grid }, svg); S('text', { x: X(v), y: h - mb + 16, 'text-anchor': 'middle' }, svg, view === 'ratio' ? v + '×' : v); });
    S('text', { x: ml + (Wd - ml - mr) / 2, y: h - 6, 'text-anchor': 'middle', class: 'lab' }, svg, view === 'ratio' ? 'fused error ÷ better single camera (log scale)' : 'ATE RMSE (m, log scale)');
    if (view === 'ratio') { S('rect', { x: X(1), y: mt - 4, width: X(maxv) - X(1), height: h - mb - mt + 4, fill: C.thermal, opacity: .08 }, svg); S('line', { x1: X(1), x2: X(1), y1: mt - 14, y2: h - mb, stroke: C.ink, 'stroke-width': 1.5 }, svg);
      S('text', { x: X(1) + 7, y: mt - 8, class: 'lab', style: 'fill:var(--t-th)' }, svg, 'fusion hurts →'); S('text', { x: X(1) - 7, y: mt - 8, class: 'lab', 'text-anchor': 'end', style: 'fill:var(--t-rgb)' }, svg, '← fusion helps'); }
    D.seq.forEach((s, i) => { const y = Y(i); S('text', { x: ml - 10, y: y + 4, 'text-anchor': 'end', class: 'lab' }, svg, s); S('line', { x1: ml, x2: Wd - mr, y1: y, y2: y, stroke: C.grid }, svg);
      if (view !== 'ratio') { S('rect', { x: X(best[i]) - 1.2, y: y - 13, width: 2.4, height: 26, fill: C.ink }, svg); }
      if (on.passive && on.active) { const g = v => view === 'ratio' ? v / best[i] : v; S('line', { x1: X(g(D.passive[i])), x2: X(g(D.active[i])), y1: y, y2: y, stroke: C.ink, opacity: .4, 'stroke-width': 2 }, svg); }
      ests.forEach(k => { const v = view === 'ratio' ? D[k][i] / best[i] : D[k][i], [nm, col, shp] = EST[k]; const m = marker(svg, X(v), y, shp, col);
        const showTip = ev => tip(ev, `<b>${s} · ${nm}</b><br>ATE ${D[k][i].toFixed(3)} m<br>better single camera ${best[i].toFixed(3)} m (${D.th[i] == null || D.rgb[i] <= D.th[i] ? 'RGB' : 'thermal'})<br>${D[k][i] > best[i] ? 'Negative transfer: +' + (D[k][i] - best[i]).toFixed(3) + ' m' : 'Fusion helps: −' + (best[i] - D[k][i]).toFixed(3) + ' m'}`);
        m.addEventListener('pointermove', showTip); m.addEventListener('pointerleave', untip); m.style.cursor = 'help'; }); });
    // KPIs
    const stat = k => ({ nt: D[k].filter((v, i) => v > best[i]).length, mean: AGG[ds][k][0], max: Math.max(...D[k]), ex: AGG[ds][k][1] });
    const p = stat('passive'), a = stat('active');
    $('#r-kpi').innerHTML = `<div class="kpi"><b><span class="c-pa">${p.nt}</span> → <span class="c-ac">${a.nt}</span></b><span>sequences where fusion loses to the better single camera (of ${n})</span></div><div class="kpi"><b><span class="c-pa">${p.mean.toFixed(3)}</span> → <span class="c-ac">${a.mean.toFixed(3)}</span></b><span>mean ATE (m), ${((1 - a.mean / p.mean) * 100).toFixed(0)}% lower</span></div><div class="kpi"><b><span class="c-pa">${p.max.toFixed(3)}</span> → <span class="c-ac">${a.max.toFixed(3)}</span></b><span>worst sequence (m)</span></div><div class="kpi"><b><span class="c-pa">${p.ex.toFixed(3)}</span> → <span class="c-ac">${a.ex.toFixed(3)}</span></b><span>mean excess error (m) over the better single camera</span></div>`;
    $('#r-leg').innerHTML = ests.map(k => `<span><svg width="14" height="14" style="display:inline-block;vertical-align:-2px;margin-right:6px" viewBox="-7 -7 14 14">${k === 'active' ? `<path d="M0,-6.5L6.5,0L0,6.5L-6.5,0Z" fill="${EST[k][1]}"/>` : k === 'joint' ? `<path d="M0,-6L6,5L-6,5Z" fill="${EST[k][1]}"/>` : `<circle r="5.5" fill="${EST[k][1]}"/>`}</svg>${EST[k][0]}</span>`).join('') + (view === 'ratio' ? '' : '<span><i style="border-top:0;border-left:2.4px solid var(--ink);height:13px;width:0;margin-right:6px"></i>better single camera</span>');
    $$('#r-ests [data-e]').forEach(b => { b.style.display = D[b.dataset.e] ? '' : 'none'; });
    // Data table
    const cols = ['rgb', 'th', 'passive', 'joint', 'active'], nm = { rgb: 'RGB', th: 'Thermal', passive: 'Passive BA', joint: 'Joint Huber', active: 'Active BA' };
    const fused = cols.filter(k => !['rgb', 'th'].includes(k));
    $('#r-table').innerHTML = `<table><thead><tr><th>Sequence</th>${cols.map(k => `<th class="${k === 'active' ? 'hl' : ''}">${nm[k]}</th>`).join('')}</tr></thead><tbody>` +
      D.seq.map((s, i) => { const lo = Math.min(...fused.map(k => D[k][i])); return `<tr><td>${s}</td>${cols.map(k => `<td class="${k === 'active' ? 'hl ' : ''}${fused.includes(k) && D[k][i] > best[i] ? 'nt ' : ''}${fused.includes(k) && D[k][i] === lo ? 'best' : ''}">${D[k][i] == null ? 'failed' : D[k][i] >= 10 ? +D[k][i].toPrecision(4) : D[k][i].toFixed(3)}</td>`).join('')}</tr>`; }).join('') +
      `<tr class="agg"><td>Mean</td><td colspan="2"></td>${fused.map(k => `<td class="${k === 'active' ? 'hl' : ''}">${stat(k).mean.toFixed(3)}</td>`).join('')}</tr><tr class="agg"><td>Mean excess</td><td colspan="2"></td>${fused.map(k => `<td class="${k === 'active' ? 'hl' : ''}">${stat(k).ex.toFixed(3)}</td>`).join('')}</tr></tbody></table>`;
  }
  seg($('#r-ds'), v => { ds = v; draw(); }); seg($('#r-view'), v => { view = v; draw(); });
  $$('#r-ests [data-e]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.e; on[k] = !on[k]; b.setAttribute('aria-pressed', on[k]); draw(); }));
  draw(); redrawOnResize(root, draw);
  // static comparison tables
  const cartBest = CART.seq.map((_, i) => { const by = m => Math.min(...CART_FULL.filter(r => m(r[1])).map(r => r[2][i] ?? 1e9)); return { rgb: by(x => x === 'RGB'), th: by(x => x === 'Thermal'), f: by(x => x.includes('+')) }; });
  $('#tbl-cart').innerHTML = `<table><thead><tr><th>Method</th><th style="text-align:left">Modality</th>${CART.seq.map(s => `<th>${s}</th>`).join('')}</tr></thead><tbody>` + CART_FULL.map(r => { const k = r[1] === 'RGB' ? 'rgb' : r[1] === 'Thermal' ? 'th' : 'f'; return `<tr><td>${r[0]}</td><td style="text-align:left;color:var(--muted)">${r[1]}</td>${r[2].map((v, i) => `<td class="${v == null ? 'dim' : v === cartBest[i][k] ? 'best' : ''}${r[0].includes('Active') ? ' hl' : ''}">${fmt(v)}</td>`).join('')}</tr>`; }).join('') + '</tbody></table>';
  const ours = c => c.includes(' BA');
  $('#tbl-euroc').innerHTML = `<table><thead><tr><th>Sequence</th>${EUROC.cols.map(c => `<th class="${ours(c) ? 'hl' : ''}">${c}</th>`).join('')}</tr></thead><tbody>` + Object.entries(EUROC.rows).map(([s, r]) => { const lo = Math.min(...r.filter(v => v != null)); return `<tr><td>${s}</td>${r.map((v, i) => `<td class="${v === lo ? 'best ' : ''}${ours(EUROC.cols[i]) ? 'hl' : ''}">${v == null ? '—' : ours(EUROC.cols[i]) ? v.toFixed(3) : v.toFixed(2)}</td>`).join('')}</tr>`; }).join('') + '</tbody></table>';
}

/* ---------- 3D maps ---------- */
const V = new URL(import.meta.url).search; // the version stamp, so a viewer is never older than the page
const MAPS = {
  subt: { src: 'viewers/subt10/index.html', vid: 'subt10_map', mb: '82 MB', title: 'SubT 10: smoke, RGB and thermal', pts: '12.2 M points',
    dl: [['Sequence', 'SubT-MRS run 10, smoke'], ['RGB map', '2.54 M points'], ['Thermal map', '2.92 M points'], ['Fusion', 'TSDF 1.5 cm, 3+ views']],
    body: `<p><strong>One smoke-filled building, mapped by each camera on its own.</strong> Switch between the RGB, thermal and LiDAR layers, or colour the map by thermal intensity or height.</p><p class="note">Depth and colour come from the cameras. This map shows what each camera can reconstruct, not odometry accuracy.</p>`,
    deep: [] },
  smoke: { src: 'viewers/smokeroom/index.html', vid: 'smokeroom_map', mb: '96 MB', title: 'SmokeRoom: a long smoky corridor', pts: '13.2 M points',
    dl: [['Sequence', 'SubT-MRS SmokeRoom'], ['RGB map', '3.30 M points'], ['Thermal map', '1.50 M points'], ['Fusion', 'TSDF 1.5 cm, 3+ views']],
    body: `<p><strong>A harder place to map: a dark corridor that opens into a smoke-filled room.</strong></p><p class="note">Depth and colour come from the cameras, as for SubT 10.</p>`,
    deep: [] },
  fs_frick_1: { src: 'viewers/firestereo/index.html', hash: '#scene=frick_1', vid: 'fs_frick_1_map', mb: 'about 10 MB', title: 'FIReStereo Frick 1: a rainy night, thermal only', pts: '443 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Frick 01"], ["Place", "Frick Park"], ["Light", "A rainy night"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "443"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "0.87 m against Faster-LIO"], ["Depth", "Released with the dataset (LiDAR)"]],
    body: `<p><strong>Frick 1: Frick Park, a rainy night, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 0.87 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  fs_frick_2: { src: 'viewers/firestereo/index.html', hash: '#scene=frick_2', vid: 'fs_frick_2_map', mb: 'about 10 MB', title: 'FIReStereo Frick 2: a rainy night, thermal only', pts: '1410 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Frick 02"], ["Place", "Frick Park"], ["Light", "A rainy night"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "1,410"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "1.36 m against Faster-LIO"], ["Depth", "Released with the dataset (LiDAR)"]],
    body: `<p><strong>Frick 2: Frick Park, a rainy night, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 1.36 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  fs_frick_3: { src: 'viewers/firestereo/index.html', hash: '#scene=frick_3', vid: 'fs_frick_3_map', mb: 'about 10 MB', title: 'FIReStereo Frick 3: a rainy night, thermal only', pts: '559 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Frick 03"], ["Place", "Frick Park"], ["Light", "A rainy night"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "559"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "1.02 m against Faster-LIO"], ["Depth", "Thermal stereo"]],
    body: `<p><strong>Frick 3: Frick Park, a rainy night, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build. Its depth comes from the thermal stereo pair.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 1.02 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  fs_hawkins_1_1: { src: 'viewers/firestereo/index.html', hash: '#scene=hawkins_1_1', vid: 'fs_hawkins_1_1_map', mb: 'about 10 MB', title: 'FIReStereo Hawkins 1.1: overcast daylight, thermal only', pts: '392 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Hawkins 1.1"], ["Place", "Hawkins"], ["Light", "Overcast daylight"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "392"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "1.12 m against Faster-LIO"], ["Depth", "Released with the dataset (LiDAR)"]],
    body: `<p><strong>Hawkins 1.1: Hawkins, overcast daylight, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 1.12 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  fs_hawkins_1_2: { src: 'viewers/firestereo/index.html', hash: '#scene=hawkins_1_2', vid: 'fs_hawkins_1_2_map', mb: 'about 10 MB', title: 'FIReStereo Hawkins 1.2: overcast daylight, thermal only', pts: '420 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Hawkins 1.2"], ["Place", "Hawkins"], ["Light", "Overcast daylight"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "420"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "0.69 m against Faster-LIO"], ["Depth", "Released with the dataset (LiDAR)"]],
    body: `<p><strong>Hawkins 1.2: Hawkins, overcast daylight, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 0.69 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  fs_hawkins_2a: { src: 'viewers/firestereo/index.html', hash: '#scene=hawkins_2a', vid: 'fs_hawkins_2a_map', mb: 'about 10 MB', title: 'FIReStereo Hawkins 2 · A: overcast daylight, thermal only', pts: '338 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Hawkins 2 · A"], ["Place", "Hawkins"], ["Light", "Overcast daylight"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "338"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "0.88 m against Faster-LIO"], ["Depth", "Released with the dataset (LiDAR)"]],
    body: `<p><strong>Hawkins 2 · A: Hawkins, overcast daylight, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build. Hawkins 2 was recorded in two parts, 65 s apart; each part has its own map.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 0.88 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  fs_hawkins_2b: { src: 'viewers/firestereo/index.html', hash: '#scene=hawkins_2b', vid: 'fs_hawkins_2b_map', mb: 'about 10 MB', title: 'FIReStereo Hawkins 2 · B: overcast daylight, thermal only', pts: '242 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Hawkins 2 · B"], ["Place", "Hawkins"], ["Light", "Overcast daylight"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "242"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "0.69 m against Faster-LIO"], ["Depth", "Released with the dataset (LiDAR)"]],
    body: `<p><strong>Hawkins 2 · B: Hawkins, overcast daylight, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build. Hawkins 2 was recorded in two parts, 65 s apart; each part has its own map.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 0.69 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  fs_hawkins_3: { src: 'viewers/firestereo/index.html', hash: '#scene=hawkins_3', vid: 'fs_hawkins_3_map', mb: 'about 10 MB', title: 'FIReStereo Hawkins 3: overcast daylight, thermal only', pts: '457 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Hawkins 03"], ["Place", "Hawkins"], ["Light", "Overcast daylight"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "457"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "1.70 m against Faster-LIO"], ["Depth", "Released with the dataset (LiDAR)"]],
    body: `<p><strong>Hawkins 3: Hawkins, overcast daylight, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 1.70 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  fs_hawkins_4: { src: 'viewers/firestereo/index.html', hash: '#scene=hawkins_4', vid: 'fs_hawkins_4_map', mb: 'about 10 MB', title: 'FIReStereo Hawkins 4: overcast daylight, thermal only', pts: '276 keyframes',
    dl: [["Dataset", "FIReStereo"], ["Recording", "Hawkins 04"], ["Place", "Hawkins"], ["Light", "Overcast daylight"], ["Sensors", "Stereo thermal + IMU"], ["Keyframes", "276"], ["Poses", "Stereo visual-inertial odometry"], ["Position RMSE", "0.35 m against Faster-LIO"], ["Depth", "Released with the dataset (LiDAR)"]],
    body: `<p><strong>Hawkins 4: Hawkins, overcast daylight, seen only in thermal.</strong> Press Play in the viewer to replay the flight and watch the map build.</p><p class="note">Built from the public <a href="https://firestereo.github.io/" rel="noopener">FIReStereo dataset</a>. The path is stereo visual-inertial odometry, 0.35 m RMSE against Faster-LIO.</p>`,
    deep: [] },
  euroc: { src: 'viewers/euroc-mh01/index.html', vid: 'euroc_map', mb: '28 MB', title: 'EuRoC MH_01: a machine hall in clear air', pts: '3.1 M points',
    dl: [['Sequence', 'EuRoC MH_01, from take-off'], ['Poses', 'Stereo visual-inertial, DCS'], ['ATE, SE(3)', '0.048 m'], ['Depth', 'SGM plane sweep, TSDF 1.5 cm'], ['Fusion', '5+ depth maps per voxel'], ['Dropped', 'keyframes before take-off (t < 46 s)']],
    body: `<p><strong>The clear-air case.</strong> The same depth and fusion pipeline on a well-lit hall with two grey cameras and no smoke.</p><p class="note">Keyframes from before take-off are left out: the drone sits still on the pad, so their depth has no parallax and smears along camera rays.</p>`,
    deep: [['Top view', '#top'], ['Follow the camera', '#follow'], ['Open at 150 s', '#t150']] },
};
const VS = {
  run10: { src: 'viewers/compare/index.html', hash: '#run10', vid: 'compare_run10', mb: '25 MB', title: 'SubT 10: LingBot-Map 2.0 against MSO', pts: '4.8 M points, two maps',
    dl: [['Path length', '113.6 m'], ['LingBot ATE', '2.12 m'], ['MSO ATE', '0.148 m'], ['LingBot input', 'RGB'], ['MSO input', 'RGB, thermal, IMU']],
    body: `<p><strong>Same smoke, same building.</strong> The yellow line is the ground truth. A red bar joins each path to the ground truth every second, so longer bars mean more error. LingBot's bars stretch for metres. MSO's are so short that they sit almost inside the line. LingBot's map is built along its own path, so rooms land in the wrong places.</p>`, deep: [] },
  smokeroom: { src: 'viewers/compare/index.html', hash: '#smokeroom', vid: 'compare_smokeroom', mb: '11 MB', title: 'SmokeRoom: LingBot-Map 2.0 against MSO', pts: '1.9 M points, two maps',
    dl: [['Path length', '91.6 m'], ['LingBot ATE', '7.31 m'], ['MSO ATE', '0.437 m'], ['LingBot input', 'RGB'], ['MSO input', 'RGB, thermal, IMU'], ['MSO start-up', 'Lower motion threshold']],
    body: `<p><strong>The corridor comes out too short.</strong> Follow the yellow ground-truth line: LingBot's pink path turns back well before the corridor ends. MSO follows the corridor to its far end.</p>`, deep: [] },
};
// One live viewer per section. It loads when its section comes near, turns by itself and stops turning when someone drags it.
// The still picture stays on top until the first points are drawn.
function player(p, SET, first) {
  const stage = $(`#${p}-stage`); let cur = first, near = false, timer = 0;
  // Point the old frame at a blank page first: removing it alone can leave its WebGL memory held until GC.
  const release = () => { clearInterval(timer); const f = $('iframe', stage); if (f) { f.src = 'about:blank'; f.remove(); } };
  function info() { const m = SET[cur], el = $(`#${p}-info`); el.innerHTML = `<div>${m.body}<div class="deeplinks">${m.deep.map(d => `<button class="btn" data-h="${d[1]}">${d[0]}</button>`).join('')}<a class="btn" style="text-decoration:none" href="${m.src}${m.hash || ''}" target="_blank" rel="noopener">Open full screen ↗</a></div></div><details><summary>Run details</summary><dl>${m.dl.map(d => `<dt>${d[0]}</dt><dd>${d[1]}</dd>`).join('')}</dl></details>`;
    $$('[data-h]', el).forEach(b => b.addEventListener('click', () => { load(b.dataset.h); stage.scrollIntoView({ block: 'center' }); })); }
  function load(extra) { release(); const m = SET[cur]; stage.innerHTML = `<iframe title="${m.title}. Live 3D map, drag to rotate." allow="fullscreen" src="${m.src}${V}${extra || m.hash || ''}"></iframe><img class="poster" src="img/maps/${m.vid}.jpg${V}" alt=""><p class="loading">Loading the live map</p>`;
    const f = $('iframe', stage); timer = setInterval(() => { let ok = false; try { ok = f.contentWindow.mapReady; } catch (e) {} if (ok) { clearInterval(timer); stage.classList.add('live'); setTimeout(() => $$('.poster,.loading', stage).forEach(e => e.remove()), 500); } }, 150); stage.classList.remove('live'); }
  seg($(`#${p}-tabs`), v => { cur = v; info(); load(); });
  info(); stage.innerHTML = `<img class="poster" src="img/maps/${SET[cur].vid}.jpg${V}" alt="">`;
  // Start the live map only once the box has stayed in view for a moment: building its 3D renderer takes a few hundred
  // milliseconds, and doing that while the page scrolls past (say, after a menu click lower down) makes the scroll stall.
  let dwell = 0;
  new IntersectionObserver((es, io) => { if (es[es.length - 1].isIntersecting) { clearTimeout(dwell); dwell = setTimeout(() => { io.disconnect(); if (!near) { near = true; if (!$('iframe', stage)) load(); } }, 500); } else clearTimeout(dwell); }, { rootMargin: '100px 0px' }).observe(stage);
}
export function initMaps() { player('vs', VS, 'run10'); } // the 3D maps themselves are the embedded viewer (js/maps3d.js)

/* ---------- Figure lightbox ---------- */
export function initLightbox() { $$('figure .paper').forEach(b => b.addEventListener('click', () => { const l = document.createElement('button'); l.className = 'lightbox'; l.setAttribute('aria-label', 'Close figure'); l.innerHTML = `<img src="${$('img', b).src}" alt="${$('img', b).alt}">`;
  const close = () => { l.remove(); document.removeEventListener('keydown', esc); b.focus(); }, esc = e => { if (e.key === 'Escape') close(); }; l.addEventListener('click', close); document.addEventListener('keydown', esc); document.body.appendChild(l); l.focus(); })); }
