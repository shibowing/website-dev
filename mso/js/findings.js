// Key findings: small charts computed from the paper's tables.
import { $, C, S, tip, untip, redrawOnResize } from './core.js?v=9aa0d3f3';
import { ALL, AGG, bestOf } from './data_demos.js?v=9aa0d3f3';

const LAB = ALL.seq, PA = ALL.passive, AC = ALL.active, BEST = bestOf(ALL);

// Horizontal bars with a shared zero line. Rows: { l, v, tipHtml, fill, txt }.
function bars(host, rows, { x0, x1, ticks, fmt, label, xl, ml = 70 }) {
  host.textContent = ''; const W = Math.max(280, host.clientWidth), rowH = 25, mr = 58, mt = 6, mb = 42, H = mt + rows.length * rowH + mb, X = v => ml + (v - x0) / (x1 - x0) * (W - ml - mr);
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label }, host);
  ticks.forEach(v => { S('line', { x1: X(v), x2: X(v), y1: mt, y2: mt + rows.length * rowH, stroke: v === 0 ? C.axis : C.grid }, svg); S('text', { x: X(v), y: mt + rows.length * rowH + 16, 'text-anchor': 'middle' }, svg, fmt(v)); });
  S('text', { x: ml + (W - ml - mr) / 2, y: H - 5, 'text-anchor': 'middle', class: 'lab' }, svg, xl);
  rows.forEach((r, i) => { const y = mt + i * rowH + rowH / 2, a = X(Math.min(0, r.v)), b = X(Math.max(0, r.v));
    S('text', { x: ml - 8, y: y + 4, 'text-anchor': 'end', class: 'lab' }, svg, r.l);
    S('rect', { x: a, y: y - 7, width: Math.max(2, b - a), height: 14, rx: 3, fill: r.fill }, svg);
    S('text', { x: r.v < 0 ? b + 6 : b + 6, y: y + 4, class: 'lab', 'text-anchor': 'start' }, svg, r.txt);
    const hit = S('rect', { x: ml, y: y - rowH / 2, width: W - ml - mr, height: rowH, fill: 'transparent', style: 'cursor:help' }, svg); hit.addEventListener('pointermove', ev => tip(ev, r.tipHtml)); hit.addEventListener('pointerleave', untip); }); }

export function initFindings() {
  const ex = k => AGG.all[k][1];
  function draw() {
    const worse = LAB.map((l, i) => ({ l, v: PA[i] - BEST[i], b: BEST[i], p: PA[i] })).filter(r => r.v > 0).sort((a, b) => b.v - a.v);
    bars($('#f1-chart'), worse.map(r => ({ l: r.l, v: r.v, fill: C.passive, txt: `+${r.v.toFixed(r.v > 1 ? 2 : 3)} m`, tipHtml: `<b>${r.l}</b><br>Passive BA ${r.p.toFixed(3)} m<br>Better camera ${r.b.toFixed(3)} m<br>Fusion is ${(r.p / r.b).toFixed(1)}× the better camera` })), { x0: 0, x1: 6, ticks: [0, 2, 4, 6], fmt: v => v, label: 'Extra error of passive fusion over the better single camera on the three sequences where fusion lost', xl: 'extra error over the better camera (m)' });
    bars($('#f2-chart'), LAB.map((l, i) => { const d = (AC[i] / PA[i] - 1) * 100; return { l, v: d, fill: d <= 0 ? C.active : C.passive, txt: `${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(0)}%`, tipHtml: `<b>${l}</b><br>Active BA ${AC[i].toFixed(3)} m<br>Passive BA ${PA[i].toFixed(3)} m` }; }), { x0: -100, x1: 50, ticks: [-100, -50, 0, 50], fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', label: 'Change in error of Active BA against Passive BA on each of twelve sequences', xl: 'Active BA error against Passive BA' });
    const W = [['RGB, local', .99, C.rgb], ['RGB, combined', .62, C.rgb], ['Thermal, local', .86, C.thermal], ['Thermal, combined', .18, C.thermal]];
    bars($('#f3-chart'), W.map(([l, v, fill]) => ({ l, v, fill, txt: v.toFixed(2), tipHtml: `<b>${l}</b><br>median weight ${v.toFixed(2)}` })), { x0: 0, x1: 1, ticks: [0, .25, .5, .75, 1], fmt: v => v, ml: 122, label: 'Median local and combined observation weights on SubT 12', xl: 'median observation weight' });
    const K = [['Passive BA', 'passive', C.passive], ['Joint Huber', 'joint', 'var(--c-cov)'], ['Active BA', 'active', C.active]];
    bars($('#f4-chart'), K.map(([l, k, fill]) => ({ l, v: ex(k), fill, txt: ex(k).toFixed(3) + ' m', tipHtml: `<b>${l}</b><br>mean excess error ${ex(k).toFixed(3)} m<br>worse than the better camera on ${ALL[k].filter((v, i) => v > BEST[i]).length} of 12` })), { x0: 0, x1: .5, ticks: [0, .1, .2, .3, .4, .5], fmt: v => v, ml: 92, label: 'Mean excess error over the better camera for three estimators', xl: 'mean excess error over the better camera (m)' });
  }
  draw(); redrawOnResize($('#findings'), draw);
}

export function initCite() {
  const btn = $('#cite-copy'), src = $('#cite-text'), st = $('#cite-status');
  btn.addEventListener('click', async () => { const done = () => { btn.textContent = 'Copied'; st.textContent = 'Citation copied to clipboard.'; setTimeout(() => { btn.textContent = 'Copy citation'; st.textContent = ''; }, 2000); };
    try { await navigator.clipboard.writeText(src.textContent); done(); }
    catch (e) { // older browsers, or a page without clipboard permission
      const r = document.createRange(); r.selectNodeContents(src); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* falls through to the message */ }
      if (ok) { sel.removeAllRanges(); done(); } else st.textContent = 'Could not copy automatically. The citation is selected: press Ctrl+C or ⌘C.'; } });
}
