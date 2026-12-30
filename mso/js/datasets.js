// The datasets on one log axis, from clean air to wildfire. Every dot is a score from the results tables.
import { $, C, S, tip, untip, redrawOnResize } from './core.js?v=9aa0d3f3';
import { SUBT, CART, EUROC } from './data_demos.js?v=9aa0d3f3';

const X0 = .025, X1 = 7, TICKS = [.05, .1, .2, .5, 1, 2, 5];
const ACT = { c: C.active, shape: 'diamond', nm: 'Active BA' }, PAS = { c: C.passive, shape: 'circle', nm: 'Passive BA' };
const euKeys = Object.keys(EUROC.rows);
// EuRoC ATE (m), one run each. Mono is cam0 only; 2 mono uses both cameras as independent inputs. V203 mono Passive BA stopped within the last poses, so it keeps its score.
export const EU = { mono: { passive: [.082, .098, .123, .197, .129, .055, .048, .069, .034, .081, .268], active: [.121, .079, .085, .108, .082, .053, .048, .071, .029, .073, .435] }, two: { passive: [.056, .075, .104, .198, .126, .069, .044, .068, .04, .072, .102], active: [.036, .088, .107, .208, .12, .064, .042, .076, .028, .08, .138] } };
const live = (c, k) => ({ l: euKeys.filter((_, i) => EU[c][k][i] != null), v: EU[c][k].filter(v => v != null) });
const ROWS = {
  euroc: [{ k: { ...PAS, nm: 'Passive BA, mono' }, tag: 'Mono', ...live('mono', 'passive'), d: 3 }, { k: { ...ACT, nm: 'Active BA, mono' }, ...live('mono', 'active'), d: 3 }, { k: { ...PAS, nm: 'Passive BA, 2 mono' }, tag: '2 mono', ...live('two', 'passive'), d: 3 }, { k: { ...ACT, nm: 'Active BA, 2 mono' }, ...live('two', 'active'), d: 3 }],
  cart: [{ k: PAS, l: CART.seq, v: CART.passive, d: 3 }, { k: ACT, l: CART.seq, v: CART.active, d: 3 }],
  fire: [{ k: { c: C.imu, shape: 'circle', nm: 'Stereo thermal-inertial' }, l: ['Frick 1', 'Frick 2', 'Frick 3', 'Hawkins 1.1', 'Hawkins 1.2', 'Hawkins 2 A', 'Hawkins 2 B', 'Hawkins 3', 'Hawkins 4'], v: [.87, 1.36, 1.02, 1.12, .69, .88, .69, 1.70, .35], d: 2 }],
  subt: [{ k: PAS, l: SUBT.seq, v: SUBT.passive, d: 3 }, { k: ACT, l: SUBT.seq, v: SUBT.active, d: 3 }],
};
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

function mark(svg, k, x, y, r = 5.5) { const a = { fill: k.c, stroke: C.surface, 'stroke-width': 2 };
  if (k.shape === 'diamond') return S('path', { d: `M${x},${y - r - 1}l${r + 1},${r + 1}l${-r - 1},${r + 1}l${-r - 1},${-r - 1}Z`, ...a }, svg);
  return S('circle', { cx: x, cy: y, r, ...a }, svg); }

export function initDatasets() {
  const scale = W => { const m = 12, f = v => m + (Math.log10(v) - Math.log10(X0)) / (Math.log10(X1) - Math.log10(X0)) * (W - 2 * m); return f; };
  function draw() {
    Object.entries(ROWS).forEach(([id, series]) => { const host = $(`#ds-${id}`); host.textContent = ''; const W = Math.max(240, host.clientWidth), four = series.length === 4, two = series.length === 2, H = (four ? 94 : 60) + 20, X = scale(W), svg = S('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': series.map(s => `${s.k.nm}: ${s.l.map((n, i) => `${n} ${s.v[i].toFixed(s.d)} metres`).join(', ')}`).join('. ') }, host);
      const bottom = H - 20;
      TICKS.forEach(t => { S('line', { x1: X(t), x2: X(t), y1: 0, y2: bottom, stroke: C.grid }, svg); S('text', { x: X(t), y: H - 4, 'text-anchor': 'middle', style: 'font-size:10.5px' }, svg, t); });
      series.forEach((s, si) => { const yBase = four ? [14, 34, 60, 80][si] : two ? (si ? 42 : 18) : bottom / 2; if (s.tag) S('text', { x: W - 2, y: yBase + 14, 'text-anchor': 'end', class: 'lab', style: 'font-size:11.5px' }, svg, s.tag);
        // Stagger close neighbours so each mark stays visible and hoverable.
        const order = s.v.map((v, i) => [X(v), i]).sort((a, b) => a[0] - b[0]); let lastX = -99, up = false;
        order.forEach(([x, i]) => { if (x - lastX < 9) up = !up; else up = false; lastX = x; const y = yBase + (up ? -6 : 0) * (two || four ? .9 : 1), m = mark(svg, s.k, x, y);
          const hit = S('circle', { cx: x, cy: y, r: 11, fill: 'transparent', style: 'cursor:help' }, svg); const show = ev => tip(ev, `<b>${s.l[i]}</b><br>${s.k.nm}<br>RMSE ${s.v[i].toFixed(s.d)} m`); hit.addEventListener('pointermove', show); hit.addEventListener('pointerleave', untip); m.style.pointerEvents = 'none'; }); }); });
  }
  // Medians are computed, not typed, so they cannot drift from the tables.
  Object.entries(ROWS).forEach(([id, series]) => { const main = series[series.length - 1]; $(`#dsm-${id}`).textContent = main.v.length > 1 ? `${med(main.v).toFixed(2)} m median` : `${main.v[0].toFixed(3)} m`; });
  draw(); redrawOnResize($('#datasets'), draw);
}
