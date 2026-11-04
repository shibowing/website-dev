// The introduction: eleven chapters drawn live from the site's real data, all driven by one clock.
// Every scene is a pure function of its progress, so play, the slider, chapters and dragging all share one state.
import { $, $$, tip, untip } from './core.js?v=9aa0d3f3';
import { SUBT, CART, bestOf } from './data_demos.js?v=9aa0d3f3';

const ez = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * cl(f)));
const CH = [
  { k: 'title', nav: 'Start', d: 5, tag: 'The 110-second tour', h: 'One bad camera can drag down a good one', p: 'How MSO decides how far to trust each camera, drawn live from the real data.', big: true },
  { k: 'wheel', nav: 'Challenges', d: 7, tag: 'Visual challenges', h: 'No camera stays reliable everywhere', p: 'Smoke, darkness, low light, overexposure and low texture each defeat a different camera.' },
  { k: 'fire', nav: 'Wildfire', d: 8, wide: true, tag: 'Wildfire flight · paper Fig. 1', h: 'Shifting between sensors in dense smoke', p: 'Over 173 m, MSO moves between RGB, thermal and both as conditions change.' },
  { k: 'blind', nav: 'Blind camera', d: 13, tag: 'The problem', h: 'One camera goes blind', p: 'When smoke arrives, RGB runs short of features and thermal takes over much of the visual weight.' },
  { k: 'bias', nav: 'More data', d: 12, tag: 'Why fusion hurts', h: 'More data can make it worse', p: 'A degraded camera produces many measurements that each look plausible, yet all lean the same way. On <b>three of twelve</b> sequences, fusing both cameras was less accurate than the better camera alone. On CART D2 it was <b>ten times worse</b>.' },
  { k: 'method', nav: 'Reliability', d: 11, tag: 'The method', h: 'Solve for each sensor’s reliability', p: 'Active BA gives each sensor one amplitude and solves it together with the motion. A camera that stops agreeing with the fitted motion is turned down.' },
  { k: 'results', nav: 'Results', d: 16, tag: 'Results', h: '97% less excess error', p: 'Mean error above the better single camera falls from <b>0.457 m</b> to <b>0.014 m</b>. The same three sequences still lose to the better camera, by much less.' },
  { k: 'gallery', nav: 'All six', d: 11, tag: 'Trajectory gallery', h: 'All six SubT sequences', p: 'Each trajectory is shown against the reference, brighter where its error is larger. Click one to open it in the gallery.' },
  { k: 'versus', nav: 'vs LingBot', d: 10, tag: 'Against a learned method', h: 'Staying on the path through smoke', p: 'LingBot-Map 2.0 rebuilds the same runs from RGB video alone. Its trajectory error is <b>2.12 m</b> and <b>7.31 m</b>. MSO’s is <b>0.148 m</b> and <b>0.437 m</b>.' },
  { k: 'map', nav: 'Maps', d: 12, tag: '3D reconstruction', h: 'Dense maps through smoke', p: 'SubT 10 rebuilt by each camera on its own as the run plays. Thermal fills in rooms where smoke hides them from RGB.', hint: 'Drag to rotate' },
  { k: 'end', nav: 'Explore', d: 5, tag: 'Your turn', h: 'Explore it yourself', p: 'Every demo below runs in your browser, on real runs and the paper’s equations. See Limits for what this work does not show.', links: [['#problem', 'Start the guide'], ['#results', 'Results'], ['#compare', 'Vs LingBot'], ['#maps', '3D maps']], hint: 'Drag to rotate' },
];
let acc = 0; CH.forEach(c => { c.t0 = acc; acc += c.d; }); const TOTAL = acc;
const ERR = [[78, 62, 168], [238, 232, 255]], rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;

export async function initIntro() {
  const cv = $('#is-canvas'), wrap = $('#is-visual'), scrub = $('#is-scrub'), sw = $('#is-switch'), root = $('#intro'), style = getComputedStyle(root), tok = k => style.getPropertyValue(k).trim();
  const C = { rgb: tok('--rgb'), th: tok('--thermal'), pa: tok('--passive'), ac: tok('--active'), ink: tok('--ink'), ink2: tok('--ink-2'), mut: tok('--muted'), grid: tok('--grid'), axis: tok('--axis'), ref: tok('--c-ref') };
  // Show the words at once: the data behind the pictures takes a moment on a slow connection.
  $('#is-text').innerHTML = `<p class="is-tag">${CH[0].tag}</p><h3>${CH[0].h}</h3><p class="is-p">${CH[0].p}</p>`; $('#is-text').classList.add('in', 'big');
  const [G, TL, VS, meta, buf] = await Promise.all([fetch('data/gallery.json').then(r => r.json()), fetch('data/subt10_timeline.json').then(r => r.json()), fetch('data/compare_paths.json').then(r => r.json()), fetch('data/hero_cloud.json').then(r => r.json()), fetch('data/hero_cloud.bin').then(r => r.arrayBuffer())]);
  const load = s => { const i = new Image(); i.src = s; return i; }, WHEEL = load('img/fig/fig2_wheel.jpg'), FIRE = load('img/fig/wildfire.jpg'), ATL = { rgb: load('img/subt10_rgb_atlas.jpg?v=9aa0d3f3'), th: load('img/subt10_thermal_atlas.jpg?v=9aa0d3f3') };

  /* ---- data ---- */
  const smooth = (s, t) => { let e = 0, n = 0; for (const r of s) if (Math.abs(r[0] - t) <= 2.5) { e += r[1] * r[2] * r[3]; n++; } return n ? e / n : 0; };
  const T1 = Math.ceil(TL.series.rgb[0][0]), SHARE = []; for (let t = T1; t <= TL.tmax; t += 1) { const a = smooth(TL.series.rgb, t), b = smooth(TL.series.thermal, t); SHARE.push(a + b > 0 ? a / (a + b) : .5); }
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
  const GOOD = Array.from({ length: 60 }, () => [gauss(), rnd()]), BAD = Array.from({ length: 240 }, () => [gauss(), rnd()]);
  // The map is drawn on the graphics card, as in the hero, because the chapter needs far more points than script can place.
  const GL = (() => { const T = window.THREE, cnv = $('#is-gl'); if (!T) return null; let r; try { r = new T.WebGLRenderer({ canvas: cnv, antialias: false }); } catch (e) { return null; }
    let off = 0; const m0 = [0, 0, 0], views = meta.layers.map((L, li) => { const n = L.n, q = new Uint16Array(buf, off, n * 3), g = new Uint8Array(buf, off + n * 6, n * 3), P = new Float32Array(n * 3), K = new Float32Array(n * 3); off += n * 9;
      for (let i = 0; i < n; i++) { const j = i * 3; for (let k = 0; k < 3; k++) { P[j + k] = meta.lo[k] + q[j + k] * meta.vox; K[j + k] = Math.min(1, .06 + g[j + k] / 255 * 1.1); if (!li) m0[k] += P[j + k] / n; } }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('color', new T.BufferAttribute(K, 3));
      const sc = new T.Scene(); sc.background = new T.Color(0x0b0d11); sc.add(new T.Points(geo, new T.PointsMaterial({ size: .05, vertexColors: true, sizeAttenuation: true })));
      const tag = document.createElement('span'); tag.className = 'is-cam'; tag.textContent = li ? 'Thermal map' : 'RGB map'; tag.hidden = true; wrap.append(tag); return { geo, sc, tag, counts: L.counts }; });
    const cam = new T.PerspectiveCamera(42, 1, .1, 300); cam.up.set(0, 0, 1); const c = new T.Vector3(...m0); r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.setScissorTest(true);
    // Both cameras' maps at once: side by side where there is room, stacked on a phone. One clock, one viewpoint.
    return { cnv, show(v) { cnv.hidden = !v; views.forEach(o => { o.tag.hidden = !v; }); },
      draw(w, h, f, az) { r.setSize(w, h, false); const side = w > h * 1.15, gap = 8, vw = side ? (w - gap) / 2 : w, vh = side ? h : (h - gap) / 2, el = .95; cam.aspect = vw / vh; cam.updateProjectionMatrix(); const d = 17 * Math.max(1, 1.45 / cam.aspect); cam.position.set(c.x + d * Math.cos(az) * Math.cos(el), c.y + d * Math.sin(az) * Math.cos(el), c.z + d * Math.sin(el)); cam.lookAt(c);
        views.forEach((o, i) => { const ox = side ? i * (vw + gap) : 0, top = side ? 0 : i * (vh + gap); o.tag.style.left = ox + 10 + 'px'; o.tag.style.top = top + 10 + 'px'; o.geo.setDrawRange(0, o.counts[Math.round(f * (o.counts.length - 1))]); r.setViewport(ox, h - top - vh, vw, vh); r.setScissor(ox, h - top - vh, vw, vh); r.render(o.sc, cam); }); } }; })();

  /* ---- drawing ---- */
  let x, W, H, D, hits = [], userAz = 0, GC = null;
  const font = (s, w = 400, f = '"Instrument Sans",system-ui,sans-serif') => { x.font = `${w} ${s}px ${f}`; };
  const txt = (t, a, b, col = C.ink2, al = 'left') => { x.fillStyle = col; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(t, a, b); };
  const seg = (P, sx, sy, end = 1e9) => { let pen = false; x.beginPath(); for (const p of P) { if (p[0] > end) break; const a = sx(p[1]), b = sy(p[2]); if (pen) x.lineTo(a, b); else { x.moveTo(a, b); pen = true; } } x.stroke(); };
  const fitPaths = (s, bx, by, bw, bh, pad) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; [s.gt, s.runs.active.path].forEach(P => P.forEach(p => { a = Math.min(a, p[1]); b = Math.max(b, p[1]); c = Math.min(c, p[2]); d = Math.max(d, p[2]); })); const k = Math.min((bw - 2 * pad) / (b - a), (bh - 2 * pad) / (d - c)), mx = (a + b) / 2, my = (c + d) / 2; return [v => bx + bw / 2 + (v - mx) * k, v => by + bh / 2 - (v - my) * k]; };
  // Neighbouring poses with the same shade share one stroke: a stroke per pose is what made this chapter crawl.
  const errPath = (P, sx, sy, end, w) => { x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; let band = -1; for (let i = 0; i < P.length; i++) { const p = P[i]; if (p[0] > end) break; const b = Math.min(7, Math.floor(p[3] / .8 * 8)); if (b !== band) { if (band >= 0) { x.lineTo(sx(p[1]), sy(p[2])); x.stroke(); } band = b; x.strokeStyle = rgb(lerp(...ERR, (b + .5) / 8)); x.beginPath(); x.moveTo(sx(p[1]), sy(p[2])); } else x.lineTo(sx(p[1]), sy(p[2])); } if (band >= 0) x.stroke(); };
  const diamond = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(a, b - r); x.lineTo(a + r, b); x.lineTo(a, b + r); x.lineTo(a - r, b); x.closePath(); x.fill(); x.lineWidth = 2; x.strokeStyle = '#0b0d11'; x.stroke(); };
  const dot = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };

  const SC = {
    title(p) { const s = G.seqs['12'], [sx, sy] = fitPaths(s, 0, 0, W, H, 34); x.lineJoin = 'round'; x.lineWidth = 1.4; x.globalAlpha = .6; x.strokeStyle = C.ref; seg(s.gt, sx, sy); x.globalAlpha = 1; x.lineWidth = 2.4; x.strokeStyle = C.ac; seg(s.runs.active.path, sx, sy, s.dur * ez(p));
      // Legend: names both lines and the run, in a corner the path stays clear of.
      const key = (y, col, w, al, t) => { x.lineCap = 'round'; x.globalAlpha = al; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(2, y); x.lineTo(28, y); x.stroke(); x.globalAlpha = 1; font(13.5, 500); txt(t, 36, y + 5, C.ink); }; font(12.5); txt('SubT 12, seen from above', 2, 16, C.mut); key(36, C.ac, 2.4, 1, 'Active BA'); key(58, C.ref, 1.4, .6, 'Reference'); },
    // The figure sweeps in clockwise like its own wheel, then eases closer.
    wheel(p) { if (!(WHEEL.complete && WHEEL.naturalWidth)) return; const f = ez(cl(p / .62)), R = Math.min(W, H) / 2 * (.95 + .05 * ez(p)), cx = W / 2, cy = H / 2, a0 = -Math.PI / 2; x.save(); x.beginPath(); if (f < 1) { x.moveTo(cx, cy); x.arc(cx, cy, R, a0, a0 + f * 2 * Math.PI); x.closePath(); } else x.arc(cx, cy, R, 0, 7); x.clip(); x.drawImage(WHEEL, cx - R, cy - R, 2 * R, 2 * R); x.restore(); },
    // Paper Fig. 1 as large as the stage allows, wiped in from the left.
    fire(p) { if (!(FIRE.complete && FIRE.naturalWidth)) return; const pad = 0, k = Math.min(W / 1738, H / 883), fw = 1738 * k, fh = 883 * k, fx = (W - fw) / 2, fy = (H - fh) / 2, f = ez(cl(p / .32)); x.save(); x.beginPath(); x.rect(0, 0, fx - pad + (fw + 2 * pad) * f, H); x.clip(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(fx - pad, fy - pad, fw + 2 * pad, fh + 2 * pad, 6); x.fill(); x.drawImage(FIRE, fx, fy, fw, fh); x.restore(); },
    blind(p) { const t = T1 + (TL.tmax - T1) * cl(p / .96), i = Math.round(t / TL.tmax * (TL.frames - 1)), col = i % 10, row = Math.floor(i / 10), gap = 12, fw = (W - gap) / 2, fh = Math.min(fw * .75, H * .56);
      [[ATL.rgb, 240, 180, 0, 'RGB', C.rgb], [ATL.th, 240, 192, fw + gap, 'Thermal', C.th]].forEach(([im, cw, chh, ox, nm]) => { if (im.complete && im.naturalWidth) x.drawImage(im, col * cw, row * chh, cw, chh, ox, 0, fw, fh); font(12.5, 500); x.fillStyle = 'rgba(0,0,0,.65)'; const w = x.measureText(nm).width + 12; x.fillRect(ox + 8, 8, w, 21); txt(nm, ox + 14, 23, '#fff'); });
      const y0 = fh + 44, ch = H - y0 - 26, X = v => (v - T1) / (TL.tmax - T1) * W, s = SHARE[Math.min(SHARE.length - 1, Math.round(t - T1))];
      font(14, 500); txt(`t = ${t.toFixed(0)} s`, 0, y0 - 14, C.ink); txt(`RGB ${(s * 100).toFixed(0)}%  ·  Thermal ${((1 - s) * 100).toFixed(0)}%`, W, y0 - 14, C.ink, 'right');
      x.fillStyle = C.th; x.fillRect(0, y0, W, ch); x.fillStyle = C.rgb; x.beginPath(); x.moveTo(0, y0 + ch); SHARE.forEach((v, n) => x.lineTo(X(T1 + n), y0 + ch - v * ch)); x.lineTo(X(T1 + SHARE.length - 1), y0 + ch); x.closePath(); x.fill();
      x.fillStyle = 'rgba(11,13,17,.72)'; x.fillRect(X(t), y0, W - X(t), ch); x.strokeStyle = C.ink; x.lineWidth = 2; x.beginPath(); x.moveTo(X(t), y0 - 3); x.lineTo(X(t), y0 + ch + 3); x.stroke();
      font(12); txt('Share of visual weight over the run', 0, H - 6, C.mut); },
    bias(p) { const Gd = 60, b = .25, Bv = 5 + 235 * ez(cl(p / .9)), top = H * .42, X = v => 10 + (v + 3) / 7 * (W - 20), yb = top - 22; x.strokeStyle = C.axis; x.lineWidth = 1; x.beginPath(); x.moveTo(0, yb); x.lineTo(W, yb); x.stroke();
      GOOD.forEach(d => dot(X(d[0]), 14 + d[1] * (yb * .42), 2.6, C.rgb)); BAD.slice(0, Math.round(Bv)).forEach(d => dot(X(b + d[0]), yb * .55 + d[1] * (yb * .38), 2.6, C.th));
      x.strokeStyle = C.ink; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X(0), 4); x.lineTo(X(0), yb); x.stroke(); font(12); txt('truth', X(0) - 6, 13, C.ink2, 'right'); x.setLineDash([2, 4]); x.beginPath(); x.moveTo(X(b), 4); x.lineTo(X(b), yb); x.stroke(); x.setLineDash([]); txt('shared error', X(b) + 6, 13, C.ink2);
      diamond(X(Bv * b / (Gd + Bv)), yb - 8, 7, C.ink); font(12, 500); txt('fused', X(Bv * b / (Gd + Bv)) + 11, yb - 4, C.ink);
      const px = 44, py = top + 14, pw = W - px - 10, ph = H - py - 40, E = B => 1 / (Gd + B) + (B * b / (Gd + B)) ** 2, BX = B => px + (B - 1) / 299 * pw, EY = v => py + ph - v / .051 * ph;
      x.fillStyle = 'rgba(217,89,38,.13)'; x.fillRect(BX(22), py, px + pw - BX(22), ph); x.strokeStyle = C.axis; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py + ph); x.lineTo(px + pw, py + ph); x.stroke();
      x.setLineDash([6, 4]); x.strokeStyle = C.rgb; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, EY(1 / Gd)); x.lineTo(px + pw, EY(1 / Gd)); x.stroke(); x.setLineDash([]); font(12); txt('reliable camera alone', px + pw, EY(1 / Gd) + 16, C.ink2, 'right');
      x.strokeStyle = C.ink; x.lineWidth = 2.2; x.beginPath(); for (let B = 1; B <= Bv; B += 2) { const a = BX(B), y = EY(E(B)); if (B === 1) x.moveTo(a, y); else x.lineTo(a, y); } x.stroke(); dot(BX(Bv), EY(E(Bv)), 5.5, C.ink);
      txt('fused error', 0, py + 10, C.mut); txt('measurements from the degraded camera', px + pw / 2, H - 10, C.mut, 'center'); font(14, 500); txt(`${Math.round(Bv)} measurements: fusion ${Bv > 22 ? 'hurts' : 'helps'}`, px + pw, py + 16, C.ink, 'right'); },
    method(p) { const f = ez(cl(p / .8)), eT = .5 * f, eR = .125 * f, aT = (.5 / (.5 + eT)) ** 2, aR = (.5 / (.5 + eR)) ** 2, gy = H * .34, n = 6, X = i => 40 + i / (n - 1) * (W - 80);
      const edge = (i, dy, col, w) => { x.strokeStyle = col; x.lineWidth = .8 + 7 * w; x.globalAlpha = .28 + .72 * w; x.lineCap = 'round'; const mx = (X(i) + X(i + 1)) / 2; x.beginPath(); x.moveTo(X(i), gy); x.lineTo(mx, gy + dy); x.lineTo(X(i + 1), gy); x.stroke(); x.globalAlpha = 1; };
      for (let i = 0; i < n - 1; i++) { edge(i, -gy * .72, C.rgb, aR); edge(i, gy * .72, C.th, aT); } x.strokeStyle = C.ink; x.lineWidth = 2; x.beginPath(); x.moveTo(X(0), gy); x.lineTo(X(n - 1), gy); x.stroke(); for (let i = 0; i < n; i++) { dot(X(i), gy, 8, '#0b0d11'); x.strokeStyle = C.ink; x.lineWidth = 2; x.beginPath(); x.arc(X(i), gy, 8, 0, 7); x.stroke(); }
      font(12.5, 500); txt('RGB factors', 0, 16, C.ink2); txt('Thermal factors', 0, gy * 1.78, C.ink2);
      const bx = 0, by = H - 86, bw = W - 70; [['RGB', aR, C.rgb], ['Thermal', aT, C.th]].forEach(([nm, v, c], k) => { const y = by + k * 42; font(13, 500); txt(`${nm} weight a²`, bx, y, C.ink); x.fillStyle = C.grid; x.fillRect(bx, y + 7, bw, 12); x.fillStyle = c; x.fillRect(bx, y + 7, bw * v, 12); font(15, 600); txt(v.toFixed(3), W, y + 18, C.ink, 'right'); });
      font(12); txt('Example from paper Fig. 3: amplitudes 0.8 and 0.5, weights are their squares', W, H - 2, C.mut, 'right'); },
    results(p) { hits = []; const wide = W >= 520, gap = 26, top = 28, pw = wide ? (W - gap) / 2 : W, rowEach = (H - top - 14 - 128) / 12, ph1 = wide ? H - top : rowEach * 6 + 64, ph2 = ph1;
      dot(6, 11, 5.5, C.pa); font(12.5); txt('Passive BA', 17, 15, C.ink2); diamond(100, 11, 6, C.ac); txt('Active BA', 112, 15, C.ink2); x.fillStyle = C.ink; x.fillRect(190, 4, 2.5, 14); txt('Better camera', 198, 15, C.ink2);
      // Error divided by the better single camera, on a log axis: right of the line, fusing hurt.
      const panel = (px, py, ph, title, S) => { const lw = 52, tt = 24, bb = 40, n = S.seq.length, best = bestOf(S), rh = (ph - tt - bb) / n, X = v => px + lw + Math.log(v / .5) / Math.log(13 / .5) * (pw - lw - 12), yb = py + tt + rh * n; font(13, 600); txt(title, px, py + 14, C.ink);
        x.fillStyle = 'rgba(217,89,38,.12)'; x.fillRect(X(1), py + tt, X(13) - X(1), rh * n); font(11.5); [.5, 1, 2, 5, 10].forEach(v => { x.strokeStyle = v === 1 ? C.ink : C.grid; x.lineWidth = v === 1 ? 2 : 1; x.beginPath(); x.moveTo(X(v), py + tt); x.lineTo(X(v), yb); x.stroke(); txt(v + '×', X(v), yb + 15, C.mut, 'center'); }); txt('error ÷ better camera', px + lw + (pw - lw) / 2, py + ph - 8, C.mut, 'center');
        S.seq.forEach((s, i) => { const y = py + tt + i * rh + rh / 2, f = ez(cl((p - .12 - i / n * .3) / .35)), a = S.passive[i] / best[i], b = S.active[i] / best[i], cur = a + (b - a) * f; font(12, 500); txt(s.replace('SubT ', ''), px + lw - 8, y + 4, C.ink2, 'right'); x.strokeStyle = C.mut; x.lineWidth = 2; x.beginPath(); x.moveTo(X(a), y); x.lineTo(X(cur), y); x.stroke(); dot(X(a), y, 5.5, C.pa); diamond(X(cur), y, 6.5, C.ac);
          hits.push({ x: px, y: y - rh / 2, w: pw, h: rh, tip: `<b>${s}</b><br>Passive BA ${S.passive[i].toFixed(3)} m<br>Active BA ${S.active[i].toFixed(3)} m<br>Better camera ${best[i].toFixed(3)} m` }); }); };
      panel(0, top, ph1, 'CART, aerial', CART); panel(wide ? pw + gap : 0, wide ? top : top + ph1 + 14, ph2, 'SubT-MRS, smoke', SUBT); },
    versus(p) { const wide = W >= 520, gap = 14, bw = wide ? (W - gap) / 2 : W, bh = wide ? H - 26 : (H - 26 - gap) / 2, f = ez(cl(p / .88)); font(12.5); x.lineCap = 'round'; x.lineJoin = 'round';
      [[C.ref, 'LiDAR reference', 0], ['#e56aa6', 'LingBot-Map 2.0', 138], [C.ac, 'MSO', 284]].forEach(([c, t, ox]) => { x.strokeStyle = c; x.lineWidth = 2.6; x.beginPath(); x.moveTo(ox + 2, 10); x.lineTo(ox + 20, 10); x.stroke(); txt(t, ox + 27, 14, C.ink2); });
      [['SubT 10', VS.run10, '2.12 m', '0.148 m'], ['SmokeRoom', VS.smokeroom, '7.31 m', '0.437 m']].forEach(([nm, q, el, em], n) => { const bx = wide ? n * (bw + gap) : 0, by = 26 + (wide ? 0 : n * (bh + gap)); x.fillStyle = '#14161b'; x.fillRect(bx, by, bw, bh);
        const A = [...q.ref, ...q.lingbot, ...q.mso], a = Math.min(...A.map(v => v[1])), b = Math.max(...A.map(v => v[1])), c = Math.min(...A.map(v => v[2])), d = Math.max(...A.map(v => v[2])), k = Math.min((bw - 36) / (b - a), (bh - 74) / (d - c)), sx = v => bx + bw / 2 + (v - (a + b) / 2) * k, sy = v => by + (bh - 40) / 2 + 6 - (v - (c + d) / 2) * k, end = q.end * f;
        x.strokeStyle = C.ref; x.lineWidth = 1.2; x.globalAlpha = .7; seg(q.ref, sx, sy); x.globalAlpha = 1;
        [['lingbot', '#e56aa6', 2], ['mso', C.ac, 2.4]].forEach(([key, col, w]) => { x.strokeStyle = col; x.lineWidth = w; seg(q[key], sx, sy, end); let l = null; for (const v of q[key]) { if (v[0] > end) break; l = v; } if (l) { if (key === 'mso') diamond(sx(l[1]), sy(l[2]), 6, col); else dot(sx(l[1]), sy(l[2]), 5, col); } });
        font(13, 600); txt(nm, bx + 12, by + bh - 12, C.ink); font(12.5); txt(`LingBot ${el}  ·  MSO ${em}`, bx + bw - 12, by + bh - 12, C.ink2, 'right'); }); },
    gallery(p) { const ids = ['10', '11', '12', '13', '14', '15'], cols = W < 520 ? 2 : 3, rows = Math.ceil(ids.length / cols), gap = 10, tw = (W - gap * (cols - 1)) / cols, th = (H - gap * (rows - 1)) / rows, f = ez(cl(p / .9)), key = `${W}x${H}x${D}`, main = x; hits = [];
      // The picture only ever grows, so keep it and add each frame's new stretch instead of redrawing thousands of thin lines.
      if (!GC || GC.key !== key || f < GC.f) { const cnv = document.createElement('canvas'); cnv.width = Math.round(W * D); cnv.height = Math.round(H * D); x = cnv.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0); const tf = {};
        ids.forEach((id, i) => { const c = i % cols, r = Math.floor(i / cols), bx = c * (tw + gap), by = r * (th + gap), q = G.seqs[id]; tf[id] = fitPaths(q, bx, by, tw, th - 24, 12); x.fillStyle = '#14161b'; x.fillRect(bx, by, tw, th); x.lineJoin = 'round'; x.lineWidth = 1; x.globalAlpha = .45; x.strokeStyle = C.ref; seg(q.gt, ...tf[id]); x.globalAlpha = 1; font(12.5, 500); txt(`SubT ${id}`, bx + 9, by + th - 9, C.ink); font(12); txt(`${SUBT.active[i].toFixed(3)} m`, bx + tw - 9, by + th - 9, C.ink2, 'right'); });
        GC = { key, cnv, ctx: x, tf, f: 0 }; }
      x = GC.ctx; ids.forEach(id => { const q = G.seqs[id], P = q.runs.active.path, from = q.dur * GC.f, to = q.dur * f; let i = 0; while (i < P.length && P[i][0] < from) i++; errPath(P.slice(Math.max(0, i - 1)), ...GC.tf[id], to, 1.6); }); GC.f = f; x = main; x.drawImage(GC.cnv, 0, 0, W, H);
      ids.forEach((id, i) => { const c = i % cols, r = Math.floor(i / cols); hits.push({ x: c * (tw + gap), y: r * (th + gap), w: tw, h: th, tip: `<b>SubT ${id}</b><br>Active BA ${SUBT.active[i].toFixed(3)} m<br>Click to open in the gallery`, seq: id }); }); },
    map(p, spin = 0) { x.fillStyle = '#0b0d11'; x.fillRect(0, 0, W, H); if (GL) GL.draw(W, H, ez(cl(p / .85)), -2.2 + p * 1.1 + spin + userAz); else { font(14); txt('This map needs WebGL. See the 3D maps section.', W / 2, H / 2, C.ink2, 'center'); } },
    end(p) { SC.map(1, p * .35); },
  };

  /* ---- clock and chrome ---- */
  const chNav = $('#is-ch'); chNav.innerHTML = CH.map((c, i) => `<button type="button" data-i="${i}" aria-label="Chapter ${i + 1}: ${c.nav}"><span>${c.nav}</span><i></i></button>`).join('');
  const navBtns = $$('button', chNav), text = $('#is-text'); let T = 0, on = true, seen = false, holding = false, holdTimer = 0, last = 0, running = false, shown = -1;
  const chAt = t => { for (let i = CH.length - 1; i >= 0; i--) if (t >= CH[i].t0) return i; return 0; };
  function setText(i) { const c = CH[i]; text.classList.remove('in'); text.classList.toggle('big', !!c.big); $('.is-stage').classList.toggle('is-wide', !!c.wide); text.innerHTML = `<p class="is-tag">${c.tag}</p><h3>${c.h}</h3><p class="is-p">${c.p}</p>${c.small ? `<p class="is-small">${c.small}</p>` : ''}${c.links ? `<div class="pills">${c.links.map(([h, l], n) => `<a class="pill${n ? '' : ' primary'}" href="${h}">${l}</a>`).join('')}</div>` : ''}${c.hint ? `<p class="is-small">${c.hint}</p>` : ''}`; void text.offsetWidth; text.classList.add('in'); cv.style.cursor = c.k === 'map' || c.k === 'end' ? 'grab' : 'ew-resize'; }
  function render() { const r = cv.getBoundingClientRect(); D = Math.min(devicePixelRatio || 1, 2); W = Math.max(60, r.width); H = Math.max(60, r.height); const pw = Math.round(W * D), ph = Math.round(H * D); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } x = cv.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
    const i = chAt(T), c = CH[i], p = (T - c.t0) / c.d; hits = []; if (i !== shown) { shown = i; setText(i); setSw(); return render(); } if (GL) GL.show(c.k === 'map' || c.k === 'end'); SC[c.k](cl(p)); x.setLineDash([]); x.globalAlpha = 1;
    const fade = Math.min(1, Math.min(p, 1 - p) / .05); if (fade < 1 && i > 0 && i < CH.length) { x.setTransform(D, 0, 0, D, 0, 0); x.fillStyle = `rgba(11,13,17,${(1 - fade) * .9})`; x.fillRect(0, 0, W, H); }
    scrub.value = T; $('#is-t').textContent = `${Math.floor(T / 60)}:${String(Math.floor(T % 60)).padStart(2, '0')} / ${Math.floor(TOTAL / 60)}:${String(TOTAL % 60).padStart(2, '0')}`;
    navBtns.forEach((b, n) => { b.setAttribute('aria-current', n === i ? 'step' : 'false'); $('i', b).style.width = (n < i ? 100 : n > i ? 0 : p * 100) + '%'; }); }
  function setSw() { sw.setAttribute('aria-checked', on); const live = on && seen && !holding, el = $('#is-state'); el.dataset.state = live ? 'live' : 'wait'; $('span', el).textContent = live ? `Playing · ${CH[chAt(T)].nav}` : !on ? 'Stopped' : holding ? 'Paused · resumes shortly' : 'Plays when centred'; $('.is-stage').classList.toggle('anim-live', live); }
  function frame(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; if (!on || holding || !seen || document.hidden) { running = false; return; } T += dt; if (T >= TOTAL) T = 0; render(); requestAnimationFrame(frame); }
  const kick = () => { if (running || !on || holding || !seen) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
  // Touching the slider or the picture only pauses the tour; it carries on by itself shortly after. Only the switch stops it for good.
  const hold = () => { clearTimeout(holdTimer); if (!holding) { holding = true; setSw(); } };
  const release = (ms = 1800) => { clearTimeout(holdTimer); holdTimer = setTimeout(() => { holding = false; setSw(); kick(); }, ms); };
  sw.addEventListener('click', () => { on = !on; clearTimeout(holdTimer); holding = false; setSw(); kick(); });
  navBtns.forEach(b => b.addEventListener('click', () => { T = CH[+b.dataset.i].t0 + .001; on = true; clearTimeout(holdTimer); holding = false; setSw(); render(); kick(); }));
  scrub.max = TOTAL; scrub.addEventListener('input', () => { hold(); T = Math.min(TOTAL - .01, +scrub.value); render(); release(); });

  // Dragging the picture controls it: rotation on the map, the chapter's own progress everywhere else.
  let drag = null; cv.addEventListener('pointerdown', ev => { drag = { x: ev.clientX, T, az: userAz, moved: false }; cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener('pointermove', ev => { const r = cv.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, c = CH[chAt(T)];
    if (drag) { const dx = ev.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; if (drag.moved) { hold(); untip(); if (c.k === 'map' || c.k === 'end') userAz = drag.az + dx * .008; else T = cl(drag.T + dx / r.width * c.d, c.t0, c.t0 + c.d - .01); render(); } return; }
    const h = hits.find(a => mx >= a.x && mx < a.x + a.w && my >= a.y && my < a.y + a.h); if (h) tip(ev, h.tip); else untip(); });
  cv.addEventListener('pointerup', ev => { const r = cv.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, wasClick = drag && !drag.moved, wasDrag = drag && drag.moved; drag = null; if (wasDrag) release(); if (!wasClick) return; const h = hits.find(a => a.seq && mx >= a.x && mx < a.x + a.w && my >= a.y && my < a.y + a.h); if (h) { document.getElementById('demo-gallery').scrollIntoView(); const go = () => { const b = document.querySelector(`.gal-card[data-s="${h.seq}"]`); if (b) { b.click(); } else setTimeout(go, 200); }; go(); } });
  cv.addEventListener('pointerleave', untip); cv.addEventListener('pointercancel', () => { if (drag && drag.moved) release(); drag = null; });
  new IntersectionObserver(es => { seen = es[0].isIntersecting; setSw(); kick(); }, { rootMargin: '-30% 0px -30% 0px' }).observe(wrap);
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(() => { if (!running) render(); }).observe(wrap);
  ATL.rgb.addEventListener('load', () => { if (!running) render(); }); setSw(); render(); kick();
}
