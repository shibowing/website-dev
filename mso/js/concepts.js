// Concept demos. All curves come from the paper's equations; numbers that are illustrative say so on the page.
import { $, $$, C, S, PHI, ETA, SIGMA, FLOOR_A, qOf, huberW, dcsW, dcsRho, ampStar, chart, rng, tip, untip, bindRanges, seg, redrawOnResize, reduced } from './core.js?v=9aa0d3f3';

/* ---------- Shared bias: Eqs. (1) and (2) ---------- */
export function initBias() {
  const root = $('#demo-bias'); const R = rng(11);
  const gn = Array.from({ length: 400 }, () => R.n()), bn = Array.from({ length: 400 }, () => R.n());
  const st = bindRanges(root, { 'b-b': v => v.toFixed(2), 'b-u': v => v.toFixed(2), 'b-G': v => v.toFixed(0), 'b-B': v => v.toFixed(0) }, draw);
  const mseU = (G, B, b, u) => (G + u * u * B) / (G + u * B) ** 2 + (u * B / (G + u * B)) ** 2 * b * b;
  function draw() {
    const b = st['b-b'], u = st['b-u'], G = st['b-G'], B = st['b-B'], mse = (g, n, e) => mseU(g, n, e, u), alone = 1 / G, fused = mse(G, B, b), k = 2 / u - 1, harm = b * b > 1 / G + k / Math.max(B, 1e-9) && B > 0;
    const gm = gn.slice(0, G).reduce((a, x) => a + x, 0) / G, bm = B ? bn.slice(0, B).reduce((a, x) => a + x + b, 0) / B : 0;
    const est = (G * gm + u * B * bm) / (G + u * B);

    // Number line of measurements
    let c = chart($('#b-strip'), { h: 142, x: [-3.5, 4.5], y: [0, 3], xt: [-3, -2, -1, 0, 1, 2, 3, 4], xl: 'measurement error (truth is at 0)', m: { l: 12, r: 12, t: 16, b: 42 }, label: 'Measurements from both cameras' });
    const dotRow = (arr, n, y, col, off) => { for (let i = 0; i < Math.min(n, 120); i++) S('circle', { cx: c.X(Math.max(-3.5, Math.min(4.5, arr[i] + off))), cy: c.Y(y + ((i * 7) % 11 - 5) * .055), r: 2.3, fill: col, opacity: .62 }, c.svg); };
    dotRow(gn, G, 2.35, C.rgb, 0); dotRow(bn, B, 1.05, C.thermal, b);
    c.vline(0, { stroke: C.ink, 'stroke-dasharray': '' });
    if (B) c.vline(b, { stroke: C.thermal }, 'shared error');
    c.dot(est, 1.7, C.ink, 6, 'diamond');
    S('text', { x: c.X(est), y: c.Y(1.7) - 11, 'text-anchor': 'middle', class: 'lab', style: 'fill:var(--ink)' }, c.svg, 'fused');

    // Running mean: noise averages out, the shared part does not
    const nmax = 300; c = chart($('#b-run'), { h: 230, x: [1, nmax], y: [-1, Math.max(2, b + .6)], xt: [1, 100, 200, 300], yt: [-1, 0, 1, 2].filter(v => v <= Math.max(2, b + .6)), xl: 'measurements averaged', yl: 'running mean error', label: 'Running mean error' });
    const run = (arr, off) => { let s = 0; return arr.slice(0, nmax).map((x, i) => { s += x + off; return [i + 1, s / (i + 1)]; }); };
    c.hline(0, { stroke: C.ink, 'stroke-dasharray': '', opacity: .5 }); c.path(run(gn, 0), { stroke: C.rgb }); c.path(run(bn, b), { stroke: C.thermal });
    c.label(nmax, Math.max(b, .1) + .28, 'degraded camera', 'var(--t-th)'); c.label(nmax, -.3, 'reliable camera', 'var(--t-rgb)');

    // Eq. (1) against B
    const bmax = 300, ymax = Math.max(alone * 1.6, mse(G, 1, b), mse(G, bmax, b), mseU(G, bmax, b, 1)) * 1.1;
    c = chart($('#b-mse'), { h: 230, x: [1, bmax], y: [0, ymax], xt: [1, 100, 200, 300], yt: [0, ymax / 2, ymax], yf: v => v < .1 ? v.toFixed(3) : v.toFixed(2), xl: 'information from the degraded camera, B', yl: 'expected squared error', m: { l: 58 }, label: 'Expected squared error against information from the degraded camera' });
    const crossing = b * b > 1 / G ? k / (b * b - 1 / G) : Infinity;
    if (crossing < bmax) S('rect', { x: c.X(Math.max(1, crossing)), y: c.m.t, width: c.X(bmax) - c.X(Math.max(1, crossing)), height: c.ph, fill: C.thermal, opacity: .1 }, c.svg);
    c.hline(alone, { stroke: C.rgb }); if (u < .995) c.fn(x => mseU(G, x, b, 1), { stroke: C.passive, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }); c.fn(x => mse(G, x, b), { stroke: C.ink, 'stroke-width': 2.4 });
    c.label(bmax, alone, 'reliable camera alone', 'var(--t-rgb)', 'end', -6);
    if (B) c.dot(B, Math.min(fused, ymax), C.ink, 5.5);
    c.hover(x => `<b>B = ${x.toFixed(0)}</b><br>fused ${mse(G, x, b).toFixed(4)}<br>reliable alone ${alone.toFixed(4)}`);

    const verdict = !B ? 'NO SECOND CAMERA' : harm ? 'FUSION HURTS' : 'FUSION HELPS';
    $('#b-read').innerHTML = `<span class="verdict">${verdict}</span> Expected squared error is <b>${fused.toFixed(4)}</b> fused against <b>${alone.toFixed(4)}</b> for the reliable camera alone. ` +
      (crossing === Infinity ? `With this little shared error, no amount of extra data from the second camera can hurt.` : `The test is b² &gt; 1/G + (2/u − 1)/B: here <b>${(b * b).toFixed(3)}</b> against <b>${B ? (1 / G + k / B).toFixed(3) : '∞'}</b>. Fusion starts to hurt once B passes <b>${crossing.toFixed(0)}</b>.`);
  }
  $$('[data-bias]', root).forEach(b => b.addEventListener('click', () => { const [x, g, n, u] = b.dataset.bias.split(',').map(Number); st.set({ 'b-b': x, 'b-G': g, 'b-B': n, 'b-u': u || 1 }); }));
  draw(); redrawOnResize(root, draw);
}

/* ---------- Robust weights: Huber, DCS, and the camera multiplier ---------- */
export function initWeights() {
  const root = $('#demo-weights'); const H = x => huberW(qOf(x)), D = x => dcsW(qOf(x)), thr = SIGMA * Math.sqrt(PHI);
  const st = bindRanges(root, { 'w-p': v => v.toFixed(2) + ' px', 'w-r': v => v.toFixed(3), 'w-t': v => v.toFixed(3) }, draw);
  const sym = [.4, .8, 1.3, 2, 2.8, 3.6, 4.5];
  const base = (id, sub) => chart($(id), { h: 300, x: [0, 5], y: [0, 1.07], xt: [0, 1, 2, 3, 4, 5], yt: [0, .2, .4, .6, .8, 1], yf: v => v.toFixed(1), xl: 'reprojection error (px)', yl: 'weight', label: sub, m: { t: 22 } });
  function draw() {
    const p = st['w-p'], r = st['w-r'], t = st['w-t'];
    let c = base('#w-a', 'Huber and DCS weights');
    c.hline(1, {}); c.fn(H, { stroke: C.passive }); c.fn(D, { stroke: C.active }); c.vline(thr, { stroke: C.muted }, '1 px');
    c.label(4.9, H(4.9) + .06, 'Huber', 'var(--t-pa)'); c.label(1.5, .16, 'DCS', 'var(--t-ac)', 'end'); c.vline(p, { stroke: C.ink, opacity: .4 }); c.dot(p, H(p), C.passive); c.dot(p, D(p), C.active);
    c = base('#w-b', 'Passive BA weights');
    c.fn(H, { stroke: C.passive }); c.vline(SIGMA, { stroke: C.passive }, '1 px');
    sym.forEach(x => { S('circle', { cx: c.X(x), cy: c.Y(H(x)), r: 6, fill: 'none', stroke: C.rgb, 'stroke-width': 2 }, c.svg); c.dot(x, H(x), C.thermal, 2.6, 'diamond'); });
    c.label(4.9, .86, 'Same error, same weight', C.ink); c.vline(p, { stroke: C.ink, opacity: .4 }); c.dot(p, H(p), C.passive);
    c = base('#w-c', 'Active BA weights');
    S('rect', { x: c.X(0), y: c.m.t, width: c.X(thr) - c.X(0), height: c.ph, fill: C.active, opacity: .07 }, c.svg);
    c.fn(D, { stroke: C.active, 'stroke-dasharray': '5 4', 'stroke-width': 1.6 }); c.fn(x => r * D(x), { stroke: C.rgb }); c.fn(x => t * D(x), { stroke: C.thermal }); c.vline(thr, { stroke: C.active }, '1 px');
    c.label(4.9, .9, `RGB × ${r.toFixed(3)}`, 'var(--t-rgb)'); c.label(4.9, .79, `Thermal × ${t.toFixed(3)}`, 'var(--t-th)'); c.label(4.9, .68, 'dashed: DCS alone', 'var(--t-ac)');
    c.vline(p, { stroke: C.ink, opacity: .4 }); c.dot(p, r * D(p), C.rgb); c.dot(p, t * D(p), C.thermal, 5, 'diamond');
    const h = H(p), d = D(p);
    $('#w-read').innerHTML = `At <b>${p.toFixed(2)} px</b> error, Huber keeps <b>${(h * 100).toFixed(0)}%</b> of the measurement, whichever camera it came from. DCS alone keeps <b>${(d * 100).toFixed(0)}%</b>. Active BA keeps <b>${(r * d * 100).toFixed(0)}%</b> for RGB and <b>${(t * d * 100).toFixed(0)}%</b> for thermal.`;
    $('#w-note').textContent = (Math.abs(r - .64) < .003 && Math.abs(t - .25) < .003) ? 'Camera weights shown are the example in paper Fig. 3(b): amplitude 0.8 for RGB and 0.5 for thermal, squared.' : 'Camera weights shown are your own settings. The slider floor is the bound in Eq. (7), (1/7)² ≈ 0.02.';
  }
  $('#w-reset').addEventListener('click', () => st.set({ 'w-p': .8, 'w-r': .64, 'w-t': .25 }));
  $('#w-health').addEventListener('click', () => st.set({ 'w-r': 1, 'w-t': 1 }));
  draw(); redrawOnResize(root, draw);
}

/* ---------- One amplitude per sensor: Eq. (6) ---------- */
export function initAmp() {
  const root = $('#demo-amp');
  const st = bindRanges(root, { 'a-px': v => v.toFixed(2) + ' px', 'a-f': v => (v).toFixed(0) + '%', 'a-n': v => v.toFixed(0) + ' obs', 'a-eta': v => v.toFixed(2) }, draw);
  const goodQ = qOf(.35);
  function draw() {
    const px = st['a-px'], f = st['a-f'] / 100, n = st['a-n'], eta = st['a-eta'], qb = qOf(px);
    const E = f * dcsRho(qb) + (1 - f) * dcsRho(goodQ), a = ampStar(E, eta), wbar = f * dcsW(qb) + (1 - f) * dcsW(goodQ);
    const floorA = eta / (eta + 3 * PHI);
    let c = chart($('#a-obj'), { h: 280, x: [0, 1], y: [0, Math.max(E, eta) * .56], xt: [0, .2, .4, .6, .8, 1], yt: [], xl: 'camera amplitude a', yl: 'cost per observation', label: 'Cost against camera amplitude', m: { l: 30 } });
    const J = x => .5 * (x * x * E + eta * (1 - x) ** 2);
    c.fn(x => .5 * x * x * E, { stroke: C.thermal, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }); c.fn(x => .5 * eta * (1 - x) ** 2, { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }); c.fn(J, { stroke: C.ink, 'stroke-width': 2.5 });
    c.vline(a, { stroke: C.active }); c.dot(a, J(a), C.active, 6.5);
    c.label(.02, .5 * eta * .42, 'prior: stay at 1', C.muted, 'start'); c.label(.98, .5 * E * .42, 'residual cost', 'var(--t-th)', 'end');

    const emax = 3.2; c = chart($('#a-curve'), { h: 280, x: [0, emax], y: [0, 1.05], xt: [0, .5, 1, 1.5, 2, 2.5, 3], yt: [0, .25, .5, .75, 1], yf: v => v.toFixed(2), xl: 'mean energy per observation, Ē', yl: 'best amplitude a*', label: 'Best amplitude against mean energy' });
    c.fn(x => ampStar(x, eta), { stroke: C.active }); c.hline(floorA, { stroke: C.muted }); c.label(.05, floorA, `floor ${floorA.toFixed(3)}`, C.muted, 'start', 15);
    c.vline(3 * PHI, { stroke: C.muted }, 'max 3Φ');
    if (Math.abs(eta - ETA) < .01) { c.dot(.125, .8, C.rgb); c.dot(.5, .5, C.thermal, 5, 'diamond'); c.label(.2, .84, 'example RGB, a = 0.8', 'var(--t-rgb)', 'start'); c.label(.58, .54, 'example thermal, a = 0.5', 'var(--t-th)', 'start'); }
    c.dot(E, a, C.ink, 6);
    c.hover(x => `<b>Ē = ${x.toFixed(2)}</b><br>a* = ${ampStar(x, eta).toFixed(4)}<br>a*² = ${(ampStar(x, eta) ** 2).toFixed(4)}`);

    $('#a-read').innerHTML = `Mean energy <b>Ē = ${E.toFixed(2)}</b> gives amplitude <b>a* = ${a.toFixed(4)}</b>, so this camera keeps <b>${(a * a * 100).toFixed(1)}%</b> of its information. Total influence, N·a²·w̄ = <b>${(n * a * a * wbar).toFixed(1)}</b>. Change only the observation count and a* does not move, but total influence does: more data still means more pull.`;
  }
  $$('[data-amp]', root).forEach(b => b.addEventListener('click', () => { const [px, f] = b.dataset.amp.split(',').map(Number); st.set({ 'a-px': px, 'a-f': f, 'a-eta': ETA }); }));
  $('#a-dup').addEventListener('click', () => st.set({ 'a-n': Math.min(400, st['a-n'] * 2) }));
  draw(); redrawOnResize(root, draw);
}

/* ---------- Factor graph ---------- */
const SCEN = {
  nominal: { rgb: [.2, .4, .3, .5, .3, .4, .2, .4], th: [.4, .3, .5, .3, .4, .5, .3, .4], note: 'Both cameras agree with the motion. Ordinary noise already costs a little, so both amplitudes settle near 0.8 and the balance between the cameras barely moves.' },
  outlier: { rgb: [.2, 8, .3, .5, .3, .4, .2, .4], th: [.4, .3, .5, .3, .4, .5, .3, .4], note: 'One bad track. The observation weight removes it, which is what robust losses are good at. The camera weight dips only because one measurement in eight is a large share here; with hundreds of observations it would barely move.' },
  quiet: { rgb: [.2, .4, .3, .5, .3, .4, .2, .4], th: [.85, .95, .8, .9, .88, .92, .82, .96], note: 'Every thermal error is moderate and shares a direction. All sit inside the 1 px cutoff, so each one passes the observation test. Only the camera amplitude can react.' },
  thermal: { rgb: [.2, .4, .3, .5, .3, .4, .2, .4], th: [2.4, 3.1, 1.9, 4.2, 2.6, 3.4, 2.1, 3.8], note: 'The whole thermal camera is wrong. Huber still lets each factor keep some weight, and those small weights add up. Active BA turns the group down.' },
  smoke: { rgb: [3.2, 2.2, 4.4, 2.8, 2.5, 3.9, 2.3, 3], th: [.4, .3, .5, .3, .4, .5, .3, .4], note: 'Now RGB is the degraded camera, as in dense smoke. The rule is the same, and nothing in it is specific to one modality.' },
};
export function initGraph() {
  const root = $('#demo-graph'), host = $('#fg-svg');
  let mode = 'active', scen = 'thermal', solved = true, timer;
  const W = 900, Ht = 420, poses = [150, 330, 510, 690, 830].map(x => ({ x, y: 210 }));
  const lm = n => Array.from({ length: 4 }, (_, i) => ({ x: 215 + i * 170 + (n ? 40 : 0), y: n ? 365 : 55 }));
  const LR = lm(0), LT = lm(1);
  // [landmark, pose] pairs, one per residual in the scenario tables
  const links = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 4]];
  const svg = S('svg', { viewBox: `0 0 ${W} ${Ht}`, role: 'img', 'aria-label': 'Sliding-window factor graph with RGB and thermal factor groups' }, host);
  const bands = S('g', {}, svg);
  S('rect', { x: 120, y: 18, width: 740, height: 148, rx: 12, fill: C.rgb, opacity: .07 }, bands); S('rect', { x: 120, y: 254, width: 740, height: 148, rx: 12, fill: C.thermal, opacity: .07 }, bands);
  S('text', { x: 132, y: 39, style: 'font-weight:600;fill:var(--t-rgb)' }, svg, 'RGB factors'); S('text', { x: 132, y: 396, style: 'font-weight:600;fill:var(--t-th)' }, svg, 'Thermal factors'); S('text', { x: 18, y: 215, style: 'font-weight:600;fill:var(--t-imu)' }, svg, 'IMU');
  const edges = { rgb: [], th: [] };
  const mk = (arr, pts, col, key) => links.forEach(([l, p], i) => { const P = pts[l], Q = poses[p];
    const e = S('line', { x1: P.x, y1: P.y, x2: Q.x, y2: Q.y, stroke: col, class: 'edge', 'stroke-linecap': 'round' }, svg);
    const hit = S('line', { x1: P.x, y1: P.y, x2: Q.x, y2: Q.y, class: 'hit' }, svg); arr.push(e);
    hit.addEventListener('pointermove', ev => tip(ev, describe(key, i))); hit.addEventListener('pointerleave', untip); });
  mk(edges.rgb, LR, C.rgb, 'rgb'); mk(edges.th, LT, C.thermal, 'th');
  const imuE = []; for (let i = 0; i < 4; i++) imuE.push(S('line', { x1: poses[i].x, y1: 210, x2: poses[i + 1].x, y2: 210, stroke: C.imu, class: 'edge', 'stroke-width': 5 }, svg));
  S('rect', { x: 92, y: 197, width: 26, height: 26, fill: C.muted, rx: 3 }, svg); S('line', { x1: 118, y1: 210, x2: 150, y2: 210, stroke: C.muted, 'stroke-width': 2 }, svg); S('text', { x: 18, y: 245 }, svg, 'prior');
  poses.forEach((p, i) => { S('circle', { cx: p.x, cy: p.y, r: 17, fill: C.surface, stroke: C.ink, 'stroke-width': 2 }, svg); S('text', { x: p.x, y: p.y + 4.5, 'text-anchor': 'middle', style: 'fill:var(--ink)' }, svg, 'x' + i); });
  [LR, LT].forEach((L, k) => L.forEach(p => S('circle', { cx: p.x, cy: p.y, r: 9, fill: C.surface, stroke: k ? C.thermal : C.rgb, 'stroke-width': 2 }, svg)));

  function weights() {
    const sc = SCEN[scen], out = {};
    for (const k of ['rgb', 'th']) { const q = sc[k].map(qOf);
      const E = q.reduce((a, x) => a + dcsRho(x), 0) / q.length;
      const a = mode === 'active' ? (solved ? ampStar(E) : 1) : 1;
      out[k] = { a, E, px: sc[k], q, obs: q.map(x => mode === 'active' ? dcsW(x) : huberW(x)) }; }
    return out;
  }
  function describe(k, i) { const w = weights()[k], cam = k === 'rgb' ? 'RGB' : 'Thermal', o = w.obs[i], t = w.a * w.a * o;
    return `<b>${cam} observation</b><br>error ${w.px[i].toFixed(1)} px<br>${mode === 'active' ? 'DCS' : 'Huber'} weight ${o.toFixed(3)}<br>camera weight a² ${(w.a * w.a).toFixed(3)}<br><b>combined ${t.toFixed(3)}</b>`; }
  function render() {
    const w = weights();
    for (const k of ['rgb', 'th']) edges[k].forEach((e, i) => { const t = w[k].a ** 2 * w[k].obs[i]; e.style.strokeWidth = (.9 + 7 * t).toFixed(2); e.style.opacity = (.42 + .58 * Math.min(1, t * 1.4)).toFixed(2); });
    const aI = mode === 'active' && solved ? .99 : 1;
    const set = (id, v, col) => { $(`#g-${id}-v`).textContent = v.toFixed(3); const b = $(`#g-${id}-b`); b.style.width = (v * 100) + '%'; b.style.background = col; };
    set('r', w.rgb.a ** 2, C.rgb); set('t', w.th.a ** 2, C.thermal); set('i', aI * aI, C.imu);
    const sr = w.rgb.obs.reduce((s, o) => s + w.rgb.a ** 2 * o, 0), st = w.th.obs.reduce((s, o) => s + w.th.a ** 2 * o, 0), tot = sr + st;
    $('#g-share-r').style.flexBasis = (sr / tot * 100) + '%'; $('#g-share-t').style.flexBasis = `calc(${st / tot * 100}% - 2px)`;
    $('#g-share-r').style.background = C.rgb; $('#g-share-t').style.background = C.thermal;
    $('#g-share-txt').innerHTML = `RGB <b>${(sr / tot * 100).toFixed(0)}%</b> · Thermal <b>${(st / tot * 100).toFixed(0)}%</b> of visual weight`;
    $('#g-note').textContent = SCEN[scen].note;
  }
  const stepEls = $$('#g-steps li');
  const highlight = i => stepEls.forEach((l, k) => l.classList.toggle('on', k === i));
  function play() { clearTimeout(timer); if (mode !== 'active') { solved = true; highlight(-1); render(); return; }
    solved = false; highlight(0); render(); const seq = [[900, () => { solved = true; highlight(1); render(); }], [1500, () => highlight(2)], [1100, () => highlight(3)], [1100, () => highlight(4)], [1100, () => highlight(-1)]];
    let i = 0; const nx = () => { if (i >= seq.length) return; const [d, f] = seq[i++]; timer = setTimeout(() => { f(); nx(); }, d); }; nx(); }
  seg($('#g-mode'), v => { mode = v; solved = true; highlight(-1); render(); });
  seg($('#g-scen'), v => { scen = v; play(); });
  $('#g-run').addEventListener('click', play);
  render();
}

/* ---------- A toy joint solve ---------- */
export function initSolve() {
  const root = $('#demo-solve'); const R = rng(23), nr = Array.from({ length: 400 }, () => R.n()), nt = Array.from({ length: 400 }, () => R.n());
  const st = bindRanges(root, { 's-b': v => v.toFixed(1) + ' px', 's-nt': v => v.toFixed(0), 's-nr': v => v.toFixed(0) }, draw);
  let start = 'truth';
  const ITERS = 12, noise = .3;
  function solve(b, Nt, Nr, x0) {
    const mr = nr.slice(0, Nr).map(n => n * noise), mt = nt.slice(0, Nt).map(n => b + n * noise), s2 = SIGMA * SIGMA;
    const irls = (x, wr, wt) => { let num = 0, den = 0; mr.forEach(m => { const w = wr(((x - m) ** 2) / s2); num += w * m; den += w; }); mt.forEach(m => { const w = wt(((x - m) ** 2) / s2); num += w * m; den += w; }); return num / den; };
    let xp = x0, xa = x0, ar = 1, at = 1; const hist = [{ xp, xa, wr: 1, wt: 1 }];
    for (let k = 0; k < ITERS; k++) {
      xp = irls(xp, huberW, huberW);
      const Er = mr.reduce((s, m) => s + dcsRho(((xa - m) ** 2) / s2), 0) / Nr, Et = mt.reduce((s, m) => s + dcsRho(((xa - m) ** 2) / s2), 0) / Nt;
      const nx = irls(xa, q => ar * ar * dcsW(q), q => at * at * dcsW(q));
      ar = ampStar(Er); at = ampStar(Et); xa = nx;           // simultaneous update of state and amplitudes
      hist.push({ xp, xa, wr: ar * ar, wt: at * at });
    }
    return hist;
  }
  function draw() {
    const b = st['s-b'], Nt = st['s-nt'], Nr = st['s-nr'], x0 = start === 'truth' ? 0 : b * .9, h = solve(b, Nt, Nr, x0);
    const ymax = Math.max(1, b * 1.08);
    let c = chart($('#s-state'), { h: 270, x: [0, ITERS], y: [-.2, ymax], xt: [0, 3, 6, 9, 12], yt: [0, ymax / 2, ymax], yf: v => v.toFixed(1), xl: 'solver iteration', yl: 'estimate error (px)', label: 'Estimate error by iteration' });
    c.hline(0, { stroke: C.ink, 'stroke-dasharray': '', opacity: .4 }); c.hline(b, { stroke: C.thermal });
    c.label(.15, b, 'thermal says here', 'var(--t-th)', 'start', -6);
    c.path(h.map((p, i) => [i, p.xp]), { stroke: C.passive }); c.path(h.map((p, i) => [i, p.xa]), { stroke: C.active });
    const e = h[h.length - 1];
    const close = Math.abs(e.xp - e.xa) < ymax * .09; c.label(ITERS - .1, e.xp, 'Passive BA', 'var(--t-pa)', 'end', e.xp >= e.xa || !close ? 17 : -7); c.label(ITERS - .1, e.xa, 'Active BA', 'var(--t-ac)', 'end', close && e.xa > e.xp ? 17 : -7);
    c.hover(x => { const p = h[Math.round(Math.max(0, Math.min(ITERS, x)))]; return `<b>iteration ${Math.round(x)}</b><br>Passive BA error ${p.xp.toFixed(2)} px<br>Active BA error ${p.xa.toFixed(2)} px`; });
    c = chart($('#s-wts'), { h: 270, x: [0, ITERS], y: [0, 1.05], xt: [0, 3, 6, 9, 12], yt: [0, .25, .5, .75, 1], yf: v => v.toFixed(2), xl: 'solver iteration', yl: 'camera weight a²', label: 'Camera weights by iteration' });
    c.hline(FLOOR_A ** 2, { stroke: C.muted }); c.label(.2, FLOOR_A ** 2, 'floor', C.muted, 'start', 14);
    c.path(h.map((p, i) => [i, p.wr]), { stroke: C.rgb }); c.path(h.map((p, i) => [i, p.wt]), { stroke: C.thermal });
    c.label(ITERS - .1, e.wr, 'RGB', 'var(--t-rgb)', 'end', e.wr > .9 ? 16 : -7); c.label(ITERS - .1, e.wt, 'Thermal', 'var(--t-th)', 'end', e.wt > e.wr ? -7 : -7);
    c.hover(x => { const p = h[Math.round(Math.max(0, Math.min(ITERS, x)))]; return `<b>iteration ${Math.round(x)}</b><br>RGB a² ${p.wr.toFixed(3)}<br>Thermal a² ${p.wt.toFixed(3)}`; });
    const better = Math.abs(e.xa) < Math.abs(e.xp) - .02;
    $('#s-read').innerHTML = `After ${ITERS} iterations, Passive BA is <b>${Math.abs(e.xp).toFixed(2)} px</b> from the truth and Active BA is <b>${Math.abs(e.xa).toFixed(2)} px</b> from it. Camera weights: RGB <b>${e.wr.toFixed(3)}</b>, thermal <b>${e.wt.toFixed(3)}</b>. ` +
      (e.wr < e.wt && Math.abs(e.xa) > b * .5 ? `<span class="verdict">LIMIT</span>The estimate settled on the thermal side, so thermal fits well and RGB looks like the bad camera. This is the failure the paper warns about: amplitudes measure consistency, not truth.` : better ? `Active BA turned the inconsistent camera down and stayed closer to the truth.` : `Here the two estimators land in nearly the same place.`);
  }
  $$('[data-solve]', root).forEach(x => x.addEventListener('click', () => { const [p, q, r] = x.dataset.solve.split(',').map(Number); st.set({ 's-b': p, 's-nt': q, 's-nr': r }); }));
  seg($('#s-start'), v => { start = v; draw(); });
  draw(); redrawOnResize(root, draw);
}
