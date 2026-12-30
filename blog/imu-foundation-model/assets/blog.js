/* The moving parts of the blog post. No libraries; space.js draws the figures in space.
   A figure plays by itself, in a loop, while it is in full view or nearest to the middle of the screen. The first touch of
   one of its controls ends that: the figure then stays as the reader leaves it, until the play button is pressed. With
   "reduce motion" on, nothing moves by itself, and every drawing shows its final state. */
(function () {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PLATFORM = ["car", "handheld", "quadruped", "aerial"], GRAY = "#7C828D";
  const page = document.querySelector(".bp"), $ = id => document.getElementById(id);
  const color = name => getComputedStyle(page).getPropertyValue("--" + name).trim();
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const ints = s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  const mix = (a, b, k) => a + (b - a) * k;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ramp = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };   // 0 before a, 1 after b, smooth in between
  const only = (list, i, name) => list.forEach((e, k) => e.classList.toggle(name || "on", k === i));       // the class goes to number i alone
  const press = (buttons, b) => buttons.forEach(x => x.setAttribute("aria-pressed", x === b));
  const onScreen = (node, fn, part) => new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting), { threshold: part || 0.25 }).observe(node);
  const once = (node, fn, part) => { let done = false; onScreen(node, seen => { if (seen && !done) { done = true; fn(); } }, part); };

  // ---------- figures that play by themselves ----------
  const shows = [];
  let last = 0, awake = false;
  const frame = now => {
    awake = shows.some(s => s.seen && s.on);
    if (awake) requestAnimationFrame(frame);
    const dt = clamp(now - last, 0, 60) / 1000; last = now;          // the first frame may carry a time before the call of wake()
    let best = null, near = 1e9;
    for (const s of shows) if (s.seen) { const r = s.root.getBoundingClientRect(), d = Math.abs(r.top + r.bottom - innerHeight); if (d < near) { near = d; best = s; } }
    for (const s of shows) if (s.on && s.seen && (s.full || s === best)) s.step(dt); else s.rest();
  };
  const wake = () => { if (!awake) { awake = true; last = performance.now(); for (const s of shows) s.run = 0; requestAnimationFrame(frame); } };

  /* draw(t, dt) paints the figure at t, 0 to length, in seconds. still: the moment shown when nothing may move; end: where the
     story ends and only a pause follows; keeps: a touch does not stop the figure, draw() itself follows the reader (s.mine);
     reel: the film whose clock the figure follows */
  function show(root, length, draw, { still = length, end = length, keeps = false, reel = null } = {}) {
    const button = root.querySelector(".play"), sliders = [...root.querySelectorAll("input[type=range]")], paint = draw;
    const fill = () => { for (const i of sliders) i.style.setProperty("--p", ((i.value - i.min) / (i.max - i.min)).toFixed(4)); };       // the colored part of a slider (blog.css)
    draw = (t, dt) => { paint(t, dt); fill(); }; root.addEventListener("input", fill);
    const s = { root, seen: false, full: false, on: !calm, mine: false, t: calm ? still : 0, run: 0,                                  // run: frames in a row
      step(dt) { s.run++; if (reel) { reel.play(); s.t = reel.time(s.t); } else { s.t += dt; if (s.t >= length) s.t = 0; } draw(s.t, dt); },
      rest() { s.run = 0; if (reel) reel.stop(); },
      turn(on) { s.on = on; if (reel && !on) reel.stop(); if (button) { button.classList.toggle("on", on); button.setAttribute("aria-label", on ? button.dataset.pause : button.dataset.play); } if (on && s.seen) wake(); } };
    let before = null;
    const take = e => {
      const control = e.target.closest("button, input");
      if (!control || control.matches(".play")) return;
      if (e.type === "keydown" && !(control.matches("input") && /^(Arrow|Page|Home|End)/.test(e.key))) return;
      if (e.type === "pointerdown") { before = { on: s.on, mine: s.mine, t: s.t, control, value: control.value }; if (e.pointerType === "touch") return; }   // a tap also sends a click
      s.mine = true; if (!keeps) s.turn(false);
    };
    root.addEventListener("pointercancel", () => {                   // the finger was only scrolling: everything stays as it was
      if (!before) return;
      const { on, mine, t, control, value } = before; before = null;
      if (control.value !== value) { control.value = value; control.dispatchEvent(new Event("input", { bubbles: true })); if (reel) reel.seek(t); }
      s.mine = mine; s.t = t; s.turn(on);
    });
    for (const kind of ["pointerdown", "keydown", "click", "input"]) root.addEventListener(kind, take, true);
    if (button) button.addEventListener("click", () => { if (!s.on && (s.mine || s.t >= end)) { s.t = 0; s.held = s.mine = false; if (reel) reel.seek(0); } s.turn(!s.on); if (reel && s.on) reel.play(); });
    new IntersectionObserver(es => { const e = es[es.length - 1]; s.full = e.intersectionRatio >= 0.9; s.seen = e.intersectionRatio >= 0.4 || e.intersectionRect.height >= innerHeight * 0.45; if (s.seen && s.on) wake(); },
      { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1] }).observe(root);
    shows.push(s); s.turn(s.on); draw(s.t, 0); if (reel && calm) reel.seek(still);
    return s;
  }
  /* most large films exist twice: as HEVC, about half as big, for every browser that can play it, and as H.264 for all others */
  const slim = document.createElement("video").canPlayType('video/mp4; codecs="hvc1.2.4.L153.B0"') === "probably";
  const load = (video, name, twice, then) => {
    if (twice && slim) { video.addEventListener("error", () => { video.src = name + ".mp4"; if (then) then(); }, { once: true }); video.src = name + "_hevc.mp4"; } else video.src = name + ".mp4";
  };
  function film(video) {                                             // a film that a figure can play, stop and move to a moment
    const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); const large = innerWidth > 760; load(video, video.dataset.src + (large ? "" : "_small"), large && "hevc" in video.dataset); } }, { rootMargin: "1200px" });
    let want = null, asked = 0; near.observe(video);
    const reel = {
      play() { if (video.src && video.paused && performance.now() > asked) { asked = performance.now() + 500; video.play().catch(() => {}); } },
      stop() { if (!video.paused) video.pause(); },
      time: t => want === null && video.readyState > 1 ? video.currentTime : t,
      seek(t) { want = t; if (video.readyState > 0 && !video.seeking) video.currentTime = t; }
    };
    video.addEventListener("loadedmetadata", () => { if (want !== null) reel.seek(want); });
    video.addEventListener("seeked", () => { if (want !== null && Math.abs(video.currentTime - want) > 0.02) reel.seek(want); else want = null; });
    return reel;
  }
  /* a drag turns a scene; on a touch screen only a drag to the side, so that the page still scrolls. more: words that lie on the picture, a drag can begin there too */
  function orbit(canvas, s, look, draw, more = []) {
    let from = null;
    for (const place of [canvas, ...more]) {
      place.addEventListener("pointerdown", e => { from = { x: e.clientX, y: e.clientY, az: look.az, el: look.el, on: false }; });
      place.addEventListener("pointermove", e => {
        if (e.pointerType === "mouse" && !e.buttons) from = null;        // let go somewhere else
        if (!from) return;
        const dx = e.clientX - from.x, dy = e.clientY - from.y;
        if (!from.on) { if (Math.hypot(dx, dy) < 5 || (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx))) return; from.on = true; place.setPointerCapture(e.pointerId); s.held = s.mine = true; s.turn(false); }
        look.az = from.az - dx * 0.006; look.el = clamp(from.el + dy * 0.004, -0.9, 0.9); draw();
      });
      for (const kind of ["pointerup", "pointercancel"]) place.addEventListener(kind, () => { from = null; });
    }
  }
  const settle = look => { look.az *= 0.92; look.el *= 0.92; };       // the view goes back to normal while the figure plays
  function space(root, paint) {                                      // a drawing in space, or its picture where WebGL 2 is missing
    const canvas = root.querySelector("canvas.space"), s = window.SPACE && SPACE(canvas, paint);
    if (!s) root.querySelector(".stage").classList.add("still");
    return s || { canvas, draw() {} };
  }
  function glide(from, to, seconds, draw) {                          // a change after a click; from is an object of numbers and lists
    const a = JSON.parse(JSON.stringify(from)), t0 = performance.now(), mine = from.ticket = (from.ticket || 0) + 1;
    const step = now => {
      if (from.ticket !== mine) return;
      const k = calm ? 1 : ramp(now - t0, 0, seconds * 1000);
      for (const name in to) from[name] = Array.isArray(to[name]) ? to[name].map((v, i) => mix(a[name][i], v, k)) : mix(a[name], to[name], k);
      draw(); if (k < 1) requestAnimationFrame(step);
    };
    step(t0);
  }
  function clock(root, T, rate, draw) {                              // a show with a slider for its time, 0 to T
    const slider = root.querySelector(".clock input"), end = T / rate;
    const s = show(root, end + 3, t => { const v = Math.min(T, t * rate); slider.value = v; draw(v); }, { still: end, end });
    slider.addEventListener("input", () => { s.t = slider.value / rate; s.mine = false; draw(+slider.value); });
    return s;
  }

  // ---------- videos ----------
  const cover = $("cover-video"), pause = $("cover-pause");
  if (cover) {                                                       // the size that fits the screen; plays while it can be seen
    const px = innerWidth * (devicePixelRatio || 1), save = navigator.connection && navigator.connection.saveData;
    const size = innerWidth <= 760 || save ? 720 : px >= 2800 ? 2160 : 1440;
    let stopped = calm, seen = true;
    const sync = () => { if (!stopped && seen) cover.play().catch(() => {}); else cover.pause(); pause.classList.toggle("on", !stopped); pause.setAttribute("aria-label", stopped ? "Play the video" : "Pause the video"); };
    pause.addEventListener("click", () => { stopped = !stopped; sync(); });
    load(cover, cover.dataset.src + size, size > 720, () => sync());
    onScreen(cover, s => { seen = s; sync(); }, 0.05);
    sync();
  }
  for (const v of document.querySelectorAll(".bp .clip video")) {
    v.addEventListener("click", () => { if (!v.controls) { if (v.paused) v.play(); else v.pause(); } });   // a tap stops or starts a clip
    if (calm) v.controls = v.clientWidth > 300;
    else onScreen(v, seen => { if (seen) v.play().catch(() => {}); else v.pause(); });
  }

  // ---------- drawing ----------
  function fit(canvas, draw) {                                       // a canvas that stays sharp when the page is resized
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0;
    const paint = () => { if (!w) return; const d = canvas.width / w; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h); draw(ctx, w, h); };   // nothing is drawn before the size is known
    new ResizeObserver(() => {
      const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); paint();
    }).observe(canvas);
    return paint;
  }
  const at = (P, hz, t) => {                                         // a point of the path x0, y0, x1, y1, ... at time t
    const f = Math.max(0, Math.min(P.length / 2 - 1, t * hz)), i = Math.min(P.length / 2 - 2, Math.floor(f)), a = f - i;
    return [P[2 * i] + (P[2 * i + 2] - P[2 * i]) * a, P[2 * i + 1] + (P[2 * i + 3] - P[2 * i + 1]) * a];
  };
  const value = (V, hz, t) => { const f = clamp(t * hz, 0, V.length - 1), i = Math.min(V.length - 2, Math.floor(f)); return V[i] + (V[i + 1] - V[i]) * (f - i); };
  const box = P => { let b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 2) b = [Math.min(b[0], P[i]), Math.min(b[1], P[i + 1]), Math.max(b[2], P[i]), Math.max(b[3], P[i + 1])]; return b; };
  const join = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  const view = (b, w, h, m) => {                                     // meters to pixels, so that the box b fills the picture
    const k = Math.max(0.01, Math.min((w - 2 * m) / Math.max(1, b[2] - b[0]), (h - 2 * m) / Math.max(1, b[3] - b[1])));
    const f = p => [w / 2 + (p[0] - (b[0] + b[2]) / 2) * k, h / 2 - (p[1] - (b[1] + b[3]) / 2) * k];
    f.k = k; return f;
  };
  const stroke = (c, points, style, width) => { c.strokeStyle = style; c.lineWidth = width; c.lineCap = c.lineJoin = "round"; c.beginPath(); points.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.stroke(); };
  function trail(c, P, hz, t0, t1, X, style, width) {
    const q = [X(at(P, hz, t0))];
    for (let i = Math.floor(t0 * hz) + 1; i < t1 * hz && 2 * i < P.length; i++) q.push(X([P[2 * i], P[2 * i + 1]]));
    stroke(c, [...q, X(at(P, hz, t1))], style, width);
  }
  const dot = (c, q, style, r) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(q[0], q[1], r + 2, 0, 6.2832); c.fill(); c.fillStyle = style; c.beginPath(); c.arc(q[0], q[1], r, 0, 6.2832); c.fill(); };
  const type = (c, text, x, y, align) => { c.fillStyle = "#5C626D"; c.font = "500 14px " + getComputedStyle(page).fontFamily; c.textAlign = align || "left"; c.fillText(text, x, y); };
  function ruler(c, k, h) {                                          // a bar of a round length
    const m = [1, 2, 5, 10, 20, 50, 100].find(v => v * k > 44) || 100;
    c.strokeStyle = "#5C626D"; c.lineWidth = 2; c.lineCap = "butt"; c.beginPath(); c.moveTo(18, h - 24); c.lineTo(18, h - 18); c.lineTo(18 + m * k, h - 18); c.lineTo(18 + m * k, h - 24); c.stroke();
    type(c, m + " m", 18, h - 31);
  }

  // ---------- the map: seconds fly in, find their place, take their colors and rise to their speed ----------
  const map = $("map");
  if (map) {
    const M = BLOG.map, n = M.n, [X, Y, who, file, speed] = ["x", "y", "p", "f", "v"].map(k => ints(M[k])), UP = 0.1, WIDE = 3.3, DEEP = 1.93;
    const names = [...map.querySelectorAll(".name")], ways = [...map.querySelectorAll("[aria-pressed]")], says = [...map.querySelector(".says").children], tally = map.querySelector(".tally b"), marks = [...map.querySelectorAll(".ring")];
    const own = PLATFORM.map(p => rgb(color(p))), gray = [0.62, 0.63, 0.67];
    let seed = 7; const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const px = Float32Array.from(X, v => (v / 20000 - 0.5) * WIDE), py = Float32Array.from(Y, v => (v / 20000 - 0.5) * DEEP), pz = Float32Array.from(speed, v => v / 1000 * UP), stray = Float32Array.from({ length: 3 * n }, () => rand() - 0.5), swarm = Array.from({ length: Math.max(...file) + 1 }, () => [rand() - 0.5, rand() - 0.5, rand() - 0.5]);
    const runs = []; file.forEach((f, i) => (runs[f] = runs[f] || []).push(i)); for (let i = runs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [runs[i], runs[j]] = [runs[j], runs[i]]; }
    const turn = new Float32Array(n); runs.flat().forEach((i, k) => { turn[i] = k / n; });                         // one recording after the other, in random order
    let wide = 0, sizes = [];
    const S = { come: 1, tint: 1, rise: 0, tilt: 0, spin: 0, veil: 1, glow: [1, 1, 1, 1] }, look = { az: 0, el: 0 };
    const scene = space(map, (s, w, h) => {
      const tall = w < h * 1.05, az = (tall ? 0 : -Math.PI / 2) + S.spin + look.az, el = clamp(mix(1.42, 0.62, S.tilt) + look.el, 0.12, 1.5), T = Math.tan(0.24);
      const need = Math.max((tall ? WIDE * (1.07 - 0.22 * S.tilt) : DEEP) * 0.56, (tall ? DEEP : WIDE) * 0.53 * h / w), dist = need / T * (1 + 0.1 * S.tilt);
      s.camera({ at: [tall ? -0.1 * (1 - S.tilt) : 0, 0, 0.35 * S.tilt], dist, az, el, fov: 0.48 });      // on a phone the count stands above the map
      const side = [-Math.sin(az), Math.cos(az)], back = [-Math.cos(az), -Math.sin(az)], far = tall ? -1.1 : -2.3, A = [side[0] * far + back[0] * 1.5, side[1] * far + back[1] * 1.5, 1.7], B = [side[0] * far * 0.2 + back[0] * 0.5, side[1] * far * 0.2 + back[1] * 0.5, 1.5];
      let landed = 0;
      s.begin();
      s.load(n, (i, v) => {
        const u = clamp((S.come - turn[i] * 0.72) / 0.28, 0, 1); if (u <= 0) return;
        const e = u * u * (3 - 2 * u), a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e, q = who[i], g = S.glow[q], z = a + b, o = swarm[file[i]], near = 0.42, k = clamp(S.tint * 1.6 - (px[i] / WIDE + 0.5) * 0.6, 0, 1) * (0.08 + 0.92 * g);
        v[0] = a * A[0] + b * B[0] + c * px[i] + z * (o[0] * 1.5 + near * stray[3 * i]); v[1] = a * A[1] + b * B[1] + c * py[i] + z * (o[1] * 1.5 + near * stray[3 * i + 1]); v[2] = a * A[2] + b * B[2] + z * (o[2] * 0.7 + near * stray[3 * i + 2]) + S.rise * pz[i] + 0.012;
        v[3] = 0.0133; for (let j = 0; j < 3; j++) v[4 + j] = gray[j] + (own[q][j] - gray[j]) * k; v[7] = S.veil * (0.22 + 0.78 * g) * Math.min(1, u * 6); if (u === 1) landed++;
      });
      s.shade(0.34);
      const flip = tall ? -1 : 1, pole = tall ? [-0.5, 0.9] : [0.86, 0.88], veil = S.rise * S.veil, ink = [0.36, 0.38, 0.43, veil];                    // a scale for the speed: 5 and 10 m/s
      if (veil > 0.01) s.lines([{ p: [...pole, 0, ...pole, 10.6 * UP], w: 1.6, c: ink }, ...[5, 10].map(v => ({ p: [...pole, v * UP, pole[0] + 0.05 * flip * side[0], pole[1] + 0.05 * flip * side[1], v * UP], w: 1.6, c: ink }))]);
      marks.forEach((e, i) => { const p = s.at([pole[0] + 0.07 * flip * side[0], pole[1] + 0.07 * flip * side[1], (5 + 5 * i) * UP]); e.style.left = p[0] + "px"; e.style.translate = tall ? "calc(-100% - 10px) 0" : ""; e.style.top = p[1] + "px"; e.style.opacity = veil; });
      if (S.rise > 0.01) s.stems(1, 0.34 * S.rise * S.veil); s.beads();
      tally.textContent = landed.toLocaleString("en-US");
      if (w !== wide) { wide = w; sizes = names.map(b => [b.offsetWidth / 2 + 2, b.offsetHeight / 2 + 1]); }
      const Q = M.at.map(([x, y, up]) => { const p = s.at([(x - 0.5) * WIDE, (y - 0.5) * DEEP, S.rise * (up * UP + 0.1)]); return [clamp(p[0], w * 0.17, w * 0.83), clamp(p[1], 20, h - 20)]; });
      Q.forEach((a, i) => Q.slice(i + 1).forEach((b, j) => {          // two names that would overlap move apart, one up and one down
        const [A, B] = [sizes[i], sizes[i + 1 + j]], dy = a[1] - b[1], over = Math.min(A[0] + B[0] - Math.abs(a[0] - b[0]), A[1] + B[1] - Math.abs(dy)); if (over > 0) { a[1] += over / 2 * (dy < 0 ? -1 : 1); b[1] -= over / 2 * (dy < 0 ? -1 : 1); }
      }));
      names.forEach((b, q) => { b.style.left = Q[q][0] + "px"; b.style.top = Q[q][1] + "px"; });
    });
    let lit = -1, way = 1;
    const mark = () => { map.classList.toggle("on", S.tint > 0.75 && S.veil > 0.5); map.classList.toggle("one", lit >= 0); only(names, lit, "lit"); press(ways, ways[way]); only(says, way); scene.draw(); };
    const s = show(map, 25.5, t => {
      settle(look); S.ticket = (S.ticket || 0) + 1; lit = -1; way = t < 8.4 ? 0 : t < 12.6 ? 1 : 2;
      Object.assign(S, { come: clamp(t / 6.6, 0, 1), tint: ramp(t, 8, 10), rise: ramp(t, 12.4, 15), tilt: 1 - ramp(t, 3.4, 7.2) + ramp(t, 12, 14.8), spin: -0.3 * (1 - ramp(t, 3, 7.2)) + 0.62 * (ramp(t, 12, 25.5) - 0.5) * ramp(t, 12, 14), veil: 1 - ramp(t, 24.7, 25.4), glow: [1, 1, 1, 1] });
      mark();
    }, { still: 11.5 });
    orbit(scene.canvas, s, look, () => scene.draw());
    ways.forEach((b, k) => b.addEventListener("click", () => { way = k; lit = -1; glide(S, { come: 1, tint: k ? 1 : 0, rise: k === 2 ? 1 : 0, tilt: k === 2 ? 1 : 0, spin: 0, veil: 1, glow: [1, 1, 1, 1] }, 1.2, mark); }));
    names.forEach((b, q) => b.addEventListener("click", () => { lit = lit === q ? -1 : q; glide(S, { glow: PLATFORM.map((_, i) => lit < 0 || i === lit ? 1 : 0) }, 0.5, mark); }));
  }

  // ---------- one minute on wheels: adding up the readings (a film) ----------
  const drift = $("drift");
  if (drift) {
    const reel = film(drift.querySelector("video")), D = BLOG.drive, E = BLOG.minute.car, out = drift.querySelector("output"), slider = drift.querySelector(".clock input");
    const tell = t => { const d = value(E.sum_m, E.hz, t); out.textContent = d < 9.95 ? d.toFixed(1) : Math.round(d); };   // t: second of the recording
    const s = show(drift, 15, t => { const now = value(D.t, D.hz, t); slider.value = now; tell(now); }, { still: D.run, reel });
    slider.addEventListener("input", () => {
      let t = 0; while (t < D.run && value(D.t, D.hz, t) < slider.value) t += 1 / 60;
      s.t = t; s.mine = false; reel.seek(t); tell(+slider.value);
    });
  }

  // ---------- what goes in and what comes out ----------
  const quad = (x, y, sx, sy, step, a, off = [0, 0]) => {            // a floor of squares around x, y that fades away; step: the side of a square
    const L = [], tint = (px, py) => [0.62, 0.59, 0.54, a * (1 - ramp(Math.hypot((px - x) / sx, (py - y) / sy), 0.42, 1))], N = 16;
    for (const way of [0, 1]) { const [reach, along] = way ? [sy, sx] : [sx, sy]; for (let g = off[way] - Math.floor((reach + off[way]) / step) * step; g <= reach; g += step) { const at = Array.from({ length: N + 1 }, (_, j) => { const v = (j / N * 2 - 1) * along; return way ? [x + v, y + g] : [x + g, y + v]; }); L.push({ p: at.flatMap(q => [...q, 0]), w: 1.1, c: j => tint(...at[j]) }); } }
    return L;
  };
  const under = (P, w, a) => ({ p: P.flatMap(q => [q[0] + q[2] * 0.22, q[1] - q[2] * 0.16, 0.001]), w, c: [0.26, 0.2, 0.15, a] });            // the soft shadow of a line on the floor

  // ---------- a rule for every robot: four filters and one network, each of them on all four platforms ----------
  const rules = $("rules");
  if (rules) {
    const E = BLOG.rules, STAY = 3.8, UP = 1.3, TOP = 6, RED = rgb("#9E1B32"), own = PLATFORM.map(p => rgb(color(p))), looks = own.map(ROBOTS.colors), buttons = [...rules.querySelectorAll("[aria-pressed]")], says = [...rules.querySelector(".says").children], tags = [...rules.querySelectorAll(".tower")], line = rules.querySelector(".ring"), look = { az: 0, el: 0 };
    const pale = c => c.map(v => mix(0.93, v, 0.35)), home = i => PLATFORM.map((_, q) => +(i > 3 || i === q)), S = { e: E[0], home: home(0) }; let robots = null, walk = 0, now = -1;
    const scene = space(rules, (v, w, h) => {
      const wide = w > 1.3 * h, GAP = wide ? 2.3 : 1.36, side = wide ? 0.9 : 0.82, T = Math.tan(0.1), X = i => (i - 1.5) * GAP, edge = 1.5 * GAP + (wide ? 1.5 : 0.76);
      v.camera({ at: [0, 0, wide ? 1.12 : 1.3], dist: Math.max((edge + (wide ? 0.5 : 0.24)) / T * h / w, 1.95 / T), az: -Math.PI / 2 + 0.16 + look.az, el: clamp(0.3 + look.el, 0.04, 1.4), fov: 0.2 });
      v.begin(); robots = robots || ROBOTS(v); const H = S.e.map(e => Math.min(e / 100, TOP) * UP);
      const bodies = PLATFORM.map((name, i) => { const yaw = [-0.62, -0.95, -0.72, -0.8][i], up = name === "aerial" ? 0.3 + 0.03 * Math.sin(walk * 2.1) : 0; return robots[name]({ at: [X(i), 0, H[i] + up], q: [0, 0, Math.sin(yaw / 2), Math.cos(yaw / 2)], yaw, way: walk * 0.32, t: walk }); });
      const blocks = PLATFORM.flatMap((_, i) => [[X(i), 0, 0, side * 1.62 * S.home[i], S.home[i] > 0.02 ? 0.035 : 0, ...pale(own[i])], [X(i), 0, 0, side, Math.min(H[i], UP), ...own[i]], [X(i), 0, UP, side, Math.max(0, H[i] - UP), ...RED]]);
      v.lines(quad(0, 0, edge * 1.35, 2.3, 0.5, 0.5)); v.solids(bodies.flat(), { shadow: 0.2, soft: 5 }); v.blocks(blocks.length, (i, o) => { o.set(blocks[i]); if (i % 3 === 2) o[4] = Math.min(o[4], 1.1 * UP); }, { shadow: 0.34, soft: 12 }); v.blocks(blocks.length, (i, o) => o.set(blocks[i])); bodies.forEach((b, i) => v.solids(b, { c: looks[i] }));
      const mesh = a => [0.36, 0.33, 0.3, a], net = [], D = 0.95, step = edge / Math.round(edge / 0.24); for (let x = -edge; x < edge + 0.01; x += step) net.push({ p: [x, -D, UP, x, D, UP], w: 1, c: mesh(0.36) }); for (let y = -D; y < D + 0.01; y += D / 4) net.push({ p: [-edge, y, UP, edge, y, UP], w: 1, c: mesh(0.36) });
      const rim = [[-edge, -D], [edge, -D], [edge, D], [-edge, D]]; net.push({ p: [...rim, rim[0]].flatMap(q => [...q, UP]), w: 2.2, c: mesh(0.9) }, ...rim.map(q => ({ p: [...q, 0, ...q, UP], w: 2, c: mesh(0.8) })));
      v.deep(true); v.lines(net); v.deep(false);
      tags.forEach((e, i) => { const p = v.at([X(i), -side * 0.86 - 0.2, 0]); e.style.left = p[0] + "px"; e.style.top = p[1] + "px"; }); const p = v.at([-edge, D, UP]), q = v.at([-edge, -D, UP]); line.style.left = (wide ? q[0] : Math.max(10, q[0])) + "px"; line.style.top = p[1] + "px";
    });
    const tell = i => {
      S.e.forEach((e, q) => { tags[q].firstChild.textContent = Math.round(e).toLocaleString("en-US") + "%"; tags[q].classList.toggle("over", e > 100); });
      if (i !== now) { now = i; press(buttons, buttons[i]); only(says, i); } scene.draw();
    };
    let s = null; s = show(rules, 5 * STAY + 1.2, (t, dt) => {               // the robots keep moving when the reader chooses; the tour stops
      walk += dt; if (!s || !s.held) settle(look); if (s && s.mine) { scene.draw(); return; }
      const i = Math.min(4, Math.floor(t / STAY)), k = ramp(t - i * STAY, 0, 1), from = E[(i + 4) % 5], a = home((i + 4) % 5), b = home(i); S.ticket = (S.ticket || 0) + 1; S.e = E[i].map((e, q) => mix(from[q], e, k)); S.home = b.map((v, q) => mix(a[q], v, k)); tell(i);
    }, { still: STAY - 0.1, keeps: true });
    orbit(scene.canvas, { set mine(v) { s.held = s.mine = v; }, turn() {} }, look, () => scene.draw());
    buttons.forEach((b, i) => b.addEventListener("click", () => glide(S, { e: E[i], home: home(i) }, 1, () => tell(i))));
  }

  // ---------- four numbers ----------
  for (const b of document.querySelectorAll(".bp .tiles b")) if (!calm) {
    const [, digits, rest] = b.textContent.match(/^([\d.,]+)(.*)$/), goal = +digits.replace(",", ""), places = (digits.split(".")[1] || "").length;
    const write = v => { b.textContent = v.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places }) + rest; };
    write(0);
    once(b, () => { const t0 = performance.now(), step = now => { const x = clamp((now - t0) / 1500, 0, 1); write(goal * (1 - Math.pow(1 - x, 3))); if (x < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }, 0.6);
  }

  // ---------- one minute on each platform: the model ----------
  const paths = $("paths");
  if (paths) {
    let t = 0, robots = null; const look = { az: 0, el: 0 }, SX = 2.0, SY = 0.98, FLOOR = [0.98, 0.973, 0.96], marks = [...paths.querySelectorAll(".ring")], tags = [...paths.querySelectorAll(".world")].map(e => ({ e, model: e.querySelector("p output"), sum: e.querySelector("small output") }));
    const ROOM = { car: 0, handheld: 0, quadruped: 0.32, aerial: 0 };                                         // for a long platform at the end of its path
    const worlds = PLATFORM.map((name, i) => {
      const M = BLOG.minute[name], b = join(box(M.true), box(M.model)), k = Math.min(2 * (SX - ROOM[name]) / (b[2] - b[0]), 2 * SY / (b[3] - b[1])), low = Math.min(...M.true_z, ...M.model_z), own = rgb(color(name));
      const line = (P, Z) => Z.map((z, j) => [(P[2 * j] - (b[0] + b[2]) / 2) * k, (P[2 * j + 1] - (b[1] + b[3]) / 2) * k, (z - low) * k + 0.035]);
      const o = { M, k, name, own, look: ROBOTS.colors(own), tag: tags[i], mark: marks[i], true: line(M.true, M.true_z), model: line(M.model, M.model_z), pose: ints(M.pose) }, step = 5 * k, busy = [...o.true, ...o.model].filter((_, i) => i % 3 === 0).flatMap(p => [p, [p[0], p[1] + p[2] * 0.9]]);
      let best = -9;                                                 // the square that shows the scale lies away from both paths, if possible near the upper left corner
      for (let x = -SX * 1.12; x + step <= SX * 1.12; x += 0.15) for (let y = -SY * 1.1; y + step <= SY * 1.35; y += 0.15) {
        const c = [x + step / 2, y + step / 2], far = Math.min(...busy.map(p => Math.hypot(p[0] - c[0], 0.75 * (p[1] - c[1])))), g = Math.min(far, 0.3 + step * 0.3) - 0.03 * Math.hypot(c[0] + SX, c[1] - SY); if (g > best) { best = g; o.square = [x, y]; }
      }
      const way = L => L.reduce((w, p, i) => { w.push(i ? w[i - 1] + Math.hypot(...p.map((v, c) => v - L[i - 1][c])) : 0); return w; }, []); o.way = way(o.true);
      let yaw = 0; const n = o.true.length, ahead = o.true.map((_, i) => {   // where a person walks: the direction of the path around this moment
        const a = o.true[Math.max(0, i - 4)], b = o.true[Math.min(n - 1, i + 4)], d = [b[0] - a[0], b[1] - a[1]]; if (Math.hypot(...d) > 0.02) { const w = Math.atan2(d[1], d[0]) - yaw; yaw += Math.atan2(Math.sin(w), Math.cos(w)); } return yaw; });
      o.yaw = ahead.map((_, i) => { const c = ahead.slice(Math.max(0, i - 3), i + 4); return c.reduce((a, b) => a + b) / c.length; });
      return o;
    });
    const stands = (Q, s) => { const f = clamp(s * 5, 0, Q.length / 4 - 1), i = Math.min(Q.length / 4 - 2, Math.floor(f)), q = [0, 1, 2, 3].map(c => mix(Q[4 * i + c], Q[4 * i + 4 + c], f - i)), l = Math.hypot(...q); return q.map(c => c / l); };
    const sparse = L => { let q = L[0]; return L.filter((p, i) => { const keep = !i || i === L.length - 1 || Math.hypot(...p.map((v, c) => v - q[c])) > 0.05; if (keep) q = p; return keep; }); };   // a platform that stands still: one point, not a tangle of them
    const point = (L, s) => { const f = clamp(s * 5, 0, L.length - 1), i = Math.min(L.length - 2, Math.floor(f)); return L[i].map((v, c) => mix(v, L[i + 1][c], f - i)); }, lift = (o, L) => L.map(p => [p[0] + o.at[0], p[1] + o.at[1], p[2]]);
    const scene = space(paths, (v, w, h) => {
      const two = w > 1.1 * h, T = Math.tan(0.1), f = two ? 1 : w / 520; worlds.forEach((o, i) => { o.at = two ? [(i % 2 - 0.5) * 5.1 + 0.6 * ROOM[o.name], i < 2 ? 2.12 : -1.72 - 0.42 * (1 - ramp(w, 760, 1100))] : [0, [5.75, 2.03, -2.2, -5.95][i]]; });
      v.camera({ at: [0, two ? -0.1 - 0.35 * (1 - ramp(w, 760, 1100)) : -0.97, 0], dist: two ? Math.max(5.05 / T * h / w, 2.95 / T) : Math.max(2.35 / T * h / w, 5.87 / T), az: -Math.PI / 2 + look.az, el: clamp(0.84 + look.el, 0.1, 1.5), fov: 0.2 });
      v.begin(); robots = robots || ROBOTS(v); const floors = [], grays = [], colors = [], soft = [], ghosts = [];
      for (const o of worlds) {
        const step = 5 * o.k, P = lift(o, sparse(o.true)), done = lift(o, sparse([...o.model.slice(0, Math.floor(t * 5) + 1), point(o.model, t)])), [a, b] = lift(o, [point(o.true, t), point(o.model, t)]);
        floors.push(...quad(...o.at, SX * 1.42, SY * 1.75, step, 0.62, o.square)); soft.push(under(P, 7 * f, 0.09), under(done, 5 * f, 0.12)); grays.push({ p: P.flat(), w: 7.5 * f, c: [0.77, 0.78, 0.81, 1] }); colors.push({ p: done.flat(), w: 4.6 * f, c: o.name === "aerial" ? j => { const a = 0.72 * ramp(done.length - j, 14, 60); return [...o.own.map((v, c) => mix(v, FLOOR[c], a)), 1]; } : [...o.own, 1] });      // the drone flies in circles: older ones are paler
        const how = { q: stands(o.pose, t), yaw: value(o.yaw, 5, t), way: value(o.way, 5, t), t }; o.body = robots[o.name]({ ...how, at: b }); ghosts.push(...robots[o.name]({ ...how, at: a }));
        const g = [o.at[0] + o.square[0], o.at[1] + o.square[1]]; floors.push({ p: [...g, 0, g[0] + step, g[1], 0, g[0] + step, g[1] + step, 0, g[0], g[1] + step, 0, ...g, 0], w: 1.8, c: [0.36, 0.38, 0.43, 0.9] });
        const m = v.at([g[0] + step / 2, g[1] + step / 2, 0]); o.mark.style.left = m[0] + "px"; o.mark.style.top = m[1] + "px";
        const q = v.at([o.at[0] + 1.62 * SY * Math.sin(look.az), o.at[1] - 1.62 * SY * Math.cos(look.az), 0]); o.tag.e.style.left = q[0] + "px"; o.tag.e.style.top = q[1] + "px";
        o.tag.model.textContent = value(o.M.model_m, o.M.hz, t).toFixed(1); o.tag.sum.textContent = Math.round(value(o.M.sum_m, o.M.hz, t));
      }
      v.lines(floors); v.lines(soft); v.solids(worlds.flatMap(o => o.body), { shadow: 0.3, soft: two ? 9 : 5 }); for (const o of worlds) v.solids(o.body, { c: o.look });
      v.deep(true); v.lines(grays, true); v.lines(colors, true); v.deep(false); v.solids(ghosts, { ghost: [0.6, 0.62, 0.66, 0.62] });
    });
    let s = null; s = clock(paths, 60, 5, x => { t = x; if (!s || !s.held) settle(look); scene.draw(); });
    orbit(scene.canvas, s, look, () => scene.draw());
  }

  // ---------- the figures of arena.js and waves.js: words that stay with the things they name ----------
  function light(root, make, data, words) {                          // the figure, or a note where WebGL 2 is missing
    const X = window.ARENA && ARENA[make](root.querySelector("canvas"), data, words);
    if (!X) root.querySelector(".stage").classList.add("still");
    return X || { length: 20, plan: () => 100, count: () => [0, 0], draw() {} };
  }
  const weak = (s, t) => { s.turn(false); s.t = t; s.step(0); };       // this computer cannot draw the figure in motion: a still picture, which the button sets in motion all the same
  const pin = (e, g, p, a, up, wall) => {                            // e: the label; p: the place it belongs to; a: how clearly it is seen; up: it stands above the place; wall: [x, from, to], it stays to the left of this
    if (a < 0.02) { if (e.style.opacity !== "0") e.style.opacity = "0"; return; }
    const [x, y, far] = g.at(p), [w, h] = g.size, [W, H] = e.size = e.size || [e.offsetWidth, e.offsetHeight], t = up ? Math.max(6, y - H) : y; let l = clamp(x - W / 2, 10, w - W - 10);
    if (l < g.words[0] && t < g.words[1] && g.words[0] <= x) l = Math.min(g.words[0], w - W - 10);                                             // it makes room for the words at the top, as long as it still stands over its place
    if (wall && l + W > wall[0] && t < wall[2] && t + H > wall[1]) l = Math.max(10, wall[0] - W - 6);
    if (far < 0.5 || x < -70 || x > w + 70 || y < (up ? -60 : 0) || t + H > h - 58 || (l < g.words[0] && t < g.words[1])) { e.style.opacity = "0"; return; }       // out of the picture, or on the words at the top
    e.style.opacity = a.toFixed(3); e.style.transform = `translate(${l.toFixed(1)}px, ${t.toFixed(1)}px)`;
  };
  const taken = (root, list) => {                                    // how far the words at the top reach, to the right and down
    const o = root.querySelector(".stage").getBoundingClientRect(), r = document.createRange(), q = [...list].map(e => { r.selectNodeContents(e); return r.getBoundingClientRect(); }); return [Math.max(...q.map(b => b.right)) - o.left + 12, Math.max(...q.map(b => b.bottom)) - o.top + 4];
  };
  addEventListener("resize", () => { for (const e of document.querySelectorAll(".arena .spot")) e.size = 0; for (const c of document.querySelectorAll(".arena canvas")) c.stale = true; });

  // ---------- the test, from the recordings to the answers ----------
  const exam = $("exam");
  if (exam) {
    const START = [0, 6, 10.4, 17.8], SHOW = [5.4, 9.9, 14.3, 25], tags = [...exam.querySelectorAll(".spot")], ways = [...exam.querySelectorAll("[aria-pressed]")], says = [...exam.querySelector(".said").children], [many, hours] = exam.querySelectorAll(".said output"), look = { az: 0, el: 0 }, st = { t: 0 };
    let told = -1;
    const words = (g, t, X) => {
      const L = X.lay, i = START.filter(a => t >= a).length - 1; ways.forEach((b, k) => b.style.setProperty("--p", clamp((t - START[k]) / ((START[k + 1] || X.length) - START[k]), 0, 1).toFixed(4)));
      const [n, sec] = X.count(t); if (many.textContent !== String(n)) { many.textContent = n; hours.textContent = (sec / 3600).toFixed(1); }
      if (i !== told || g.canvas.stale) { told = i; g.canvas.stale = false; only(says, i); ways.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); g.words = taken(exam, [says[i]]); }
      const pass = x => 6 + 2.3 * (x - L.scan[0]) / (L.scan[1] - L.scan[0]), out = ramp(t, X.length - 0.9, X.length - 0.4);
      L.home.forEach(([x, y], p) => pin(tags[p], g, [x, y - (L.tall ? 1.15 : 1.55), 0], ramp(t, 3.3 + 0.12 * p, 4 + 0.12 * p) * (1 - ramp(t, pass(x) - 0.25, pass(x) + 0.05))));
      pin(tags[4], g, [X.gate[0], 0, X.gate[1] + 0.08], ramp(t, 3.6, 4.4) * (1 - ramp(t, 5.7, 6.1)), true);
      L.goal.forEach((G, p) => pin(tags[5 + p], g, [G[0], G[1] - (L.tall ? 1.18 : 1.72), 0], ramp(t, 21.8 + 0.2 * p, 22.6 + 0.2 * p) * (1 - out)));
    };
    const X = light(exam, "exam", { ...BLOG, clouds: window.CLOUDS }, words), draw = () => X.draw(st.t, look);
    const s = show(exam, X.length, (t, dt) => { st.ticket = (st.ticket || 0) + 1; st.t = t; settle(look); draw(); if (dt && X.g && X.g.pace(performance.now(), s.run < 3)) weak(s, 25); }, { still: 25 });
    orbit(exam.querySelector("canvas"), s, look, draw);
    ways.forEach((b, i) => b.addEventListener("click", () => { s.t = SHOW[i]; glide(st, { t: SHOW[i] }, 1.6, draw); }));
  }

  // ---------- all teams on their way from 100% towards 0% ----------
  const field = $("field");
  if (field) {
    const input = field.querySelector("input"), out = field.querySelector(".count output"), [going, place] = field.querySelectorAll(".going output"), [run, mine, top] = field.querySelector(".going").children, says = [...field.querySelectorAll("[data-from]")], tags = [...field.querySelectorAll(".spot")], said = field.querySelector(".said"), look = { az: 0, el: 0 }, st = { t: 0, view: 0, front: null, was: null };
    let own = false, moving = false, shown = null, X = null;
    const tell = v => {
      const best = BLOG.teams[0][0], end = !own && v <= best; if (end) v = best; const n = v >= 100 ? BLOG.teams.length : BLOG.teams.filter(t => t[0] < v).length, key = own + v.toFixed(1); if (key === shown) return; shown = key; if (X && X.g) X.g.canvas.stale = true;
      out.textContent = Math.round(v); going.textContent = n; run.lastChild.data = run.lastChild.data.replace(/teams?/, n === 1 ? "team" : "teams"); place.textContent = Math.min(n + 1, BLOG.teams.length + 1); run.classList.toggle("on", !own && !end); mine.classList.toggle("on", own); top.classList.toggle("on", end); input.setAttribute("aria-valuetext", Math.round(v) + "%");
      const list = says.filter(e => "own" in e.dataset === own); let i = 0; while (i + 1 < list.length && v <= +list[i + 1].dataset.from) i++; for (const e of says) e.classList.toggle("on", e === list[i]);
    };
    const words = (g, F, X, view, mine) => {
      if (g.canvas.stale || !g.words) { g.canvas.stale = false; g.words = taken(field, field.querySelectorAll(".count, .said .on")); }
      said.classList.toggle("veil", F > 50);                         // while the gate stands behind the words
      const y = X.away(F), end = mine ? 1 : 1 - ramp(st.t, X.length - 0.9, X.length - 0.4), all = view * end, E = X.edge, near = q => mine ? 1 : clamp(1 - Math.abs(y - q) / 9, 0, 1) * (y < q + 1 ? 1 : 0);
      const [edge, mid, low] = X.ring.map(g.at), ring = [edge[0], 2 * mid[1] - low[1], low[1]];
      pin(tags[0], g, [-E * view, 0, 0.6], all, true); pin(tags[1], g, [-E * view, X.away(BLOG.before), X.top + 0.12], Math.max(all, near(X.away(BLOG.before)) * (st.t > 0.8 ? 1 : 0)), true); pin(tags[2], g, [0, X.away(BLOG.teams[0][0]) - 0.6, 1.35], all, true, ring); pin(tags[3], g, X.goal, end * Math.max(all, ramp(st.t, 0.4, 1.4) * (g.size[0] > g.size[1] ? 1 : ramp(y, X.away(BLOG.before), X.away(BLOG.before) + 1))), true);
      [75, 50, 25].forEach((v, i) => pin(tags[4 + i], g, [E + 0.55, X.away(v), 0], Math.max(all, near(X.away(v))) * 0.9)); pin(tags[7], g, [-E, y, g.size[0] > g.size[1] ? 1.62 : 3], mine ? view : 0, true);
    };
    X = light(field, "field", { teams: BLOG.teams, before: BLOG.before }, words); const draw = () => X.draw(st, look);
    const s = show(field, X.length, (t, dt) => { own = false; Object.assign(st, { t, view: 0, front: null, was: null }); const v = Math.max(X.plan(t), BLOG.teams[0][0]); input.value = 100 - v; tell(v); settle(look); draw(); if (dt && X.g && X.g.pace(performance.now(), s.run < 3)) weak(s, 17); }, { still: 17 });
    const follow = () => {                                           // the reader's model: the front runs after the slider, seen from the side
      const goal = 100 - input.value, k = calm ? 1 : 0.16; st.view += (1 - st.view) * (calm ? 1 : 0.07); st.front += (goal - st.front) * k; st.was += (st.front - st.was) * (calm ? 1 : 0.2); settle(look); st.t += calm ? 0 : 1 / 60; draw();
      moving = !calm && !s.on && (Math.abs(goal - st.front) + Math.abs(st.front - st.was) > 0.02 || st.view < 0.995); if (moving) requestAnimationFrame(follow);
    };
    input.addEventListener("input", () => { if (!own) { own = true; const v = Math.max(X.plan(st.t), BLOG.teams[0][0]); st.view = ramp(st.t, 11.4, 14.6); st.front = st.was = v; } tell(100 - input.value); if (!moving) { moving = true; requestAnimationFrame(follow); } });
    orbit(field.querySelector("canvas"), s, look, draw);
  }

  // ---------- the signal through a prism, and a model that hears more and more of it ----------
  const prism = $("prism");
  if (prism) {
    const D = BLOG.pitch, STAY = 7.4, STEP = 0.56, LAST = D.limits.length - 1, input = prism.querySelector("input"), upto = prism.querySelector(".upto output"), out = prism.querySelector(".count output"), going = prism.querySelector(".going"), says = [...prism.querySelectorAll(".told span")], ways = [...prism.querySelectorAll("[aria-pressed]")], tags = [...prism.querySelectorAll(".spot")], names = ways.map(b => b.textContent.replace(/^./, c => c.toLowerCase()));
    const look = { az: 0, el: 0 }, st = { flow: 0, from: 0, to: 0, turn: 1, level: 0 }, name = h => String(h).replace(/^0(?=\.)/, "0"); let told = "", s = null;
    const change = PLATFORM.map(p => D[p].error.map((e, k) => Math.round(e) - Math.round(k ? D[p].error[k - 1] : 100)));
    const words = (g, X) => {
      const e = D[PLATFORM[st.to]].error, k = clamp(Math.round(st.level), 0, LAST), key = st.to + "/" + k; out.textContent = Math.round(mix(value(D[PLATFORM[st.from]].error, 1, st.level), value(e, 1, st.level), st.turn));
      if (key !== told || g.canvas.stale) {
        told = key; g.canvas.stale = false; const [a, b, c] = going.dataset.text.split("{}"); going.innerHTML = a + names[st.to] + b + "<output>" + name(D.limits[k]) + "</output>" + c; upto.textContent = name(D.limits[k]) + " Hz"; input.setAttribute("aria-valuetext", name(D.limits[k]) + " hertz");
        only(says, st.to); press(ways, ways[st.to]); change[st.to].forEach((v, i) => { tags[i].lastChild.textContent = v > 0 ? "+" + v : v < 0 ? "−" + -v : "0"; }); g.words = taken(prism, prism.querySelectorAll(".count, .going, .told .on"));
      }
      const [w, h] = g.size; tags.forEach((e, i) => {
        const on = clamp(st.level - i + 1, 0, 1), [x, y, far] = g.at(X.ends[i]), [W, H] = e.size = e.size || [e.offsetWidth, e.offsetHeight], l = X.tall ? clamp(x - W / 2, 4, w - W - 4) : x + 10, t = X.tall ? y + 6 : y - H / 2;
        e.lastChild.style.opacity = on; e.style.opacity = far < 0.5 || l + W > w + 2 || l < 0 || t + H > h - 50 || (l < g.words[0] && t < g.words[1]) ? 0 : (0.6 + 0.4 * on).toFixed(2); e.style.transform = `translate(${l.toFixed(1)}px, ${t.toFixed(1)}px)`;
      });
    };
    const X = light(prism, "prism", D, words), draw = () => X.draw(st, look); if (X.colors) tags.forEach((e, i) => e.style.setProperty("--c", X.colors[i]));
    s = show(prism, 4 * STAY, (t, dt) => {
      st.flow += dt; if (!s || !s.held) settle(look);
      if (!s || !s.mine) {
        const i = Math.min(3, Math.floor(t / STAY)), u = t - i * STAY; st.ticket = (st.ticket || 0) + 1; Object.assign(st, { from: (i + 3) % 4, to: i, turn: i || st.flow > STAY ? ramp(u, 0, 0.9) : 1 }); st.level = st.turn < 1 ? LAST * (1 - st.turn) : D.limits.reduce((a, _, k) => k ? a + ramp(u, 0.6 + k * STEP, 1.05 + k * STEP) : a, 0);
        input.value = st.level; ways.forEach((b, k) => b.style.setProperty("--p", k < i ? 1 : k > i ? 0 : (u / STAY).toFixed(4)));
      }
      draw(); if (dt && X.g && X.g.pace(performance.now(), s.run < 3)) { s.turn(false); draw(); }
    }, { still: 3 * STAY - 0.5, keeps: true });
    orbit(prism.querySelector("canvas"), { set mine(v) { s.held = v; }, turn() {} }, look, draw);              // the waves run on, and the tour goes on as well
    input.addEventListener("input", () => { ways.forEach((b, k) => b.style.setProperty("--p", +(k === st.to))); Object.assign(st, { turn: 1 }); glide(st, { level: +input.value }, 0.35, () => { if (!s.on) draw(); }); });
    ways.forEach((b, i) => b.addEventListener("click", () => { ways.forEach((o, k) => o.style.setProperty("--p", +(k === i))); if (i !== st.to) { st.from = st.to; st.to = i; st.turn = 0; } if (+input.value < 1) input.value = LAST; const goal = +input.value; st.level = goal; glide(st, { turn: 1, level: goal }, 0.9, () => { if (!s.on) draw(); }); }));
  }

  // ---------- one clock for every sensor ----------
  const rates = $("clock");
  if (rates) {
    const R = BLOG.rate, STAY = 4.2, look = { az: 0, el: 0 }, st = { flow: 0, from: 0, to: 0, turn: 1 }, ways = [...rates.querySelectorAll("[aria-pressed]")], says = [...rates.querySelector(".said").children], lanes = [...rates.querySelectorAll(".lane")], scores = [...rates.querySelectorAll(".score")]; let told = -1, s = null;
    const words = (g, X) => {
      if (st.to !== told || g.canvas.stale) { told = st.to; g.canvas.stale = false; only(says, told); press(ways, ways[told]); g.words = taken(rates, [says[told]]); }
      const [w] = g.size, put = (e, x, y) => { e.style.opacity = 1; e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }, box = e => e.size = e.size || [e.offsetWidth, e.offsetHeight];
      [R.wrong, R.right, R.practiced].forEach((v, i) => { scores[i].firstChild.textContent = Math.round(mix(v[st.from], v[st.to], st.turn)) + "%"; });
      lanes.forEach((e, i) => { const [x, y] = g.at(X.left[i]); put(e, Math.max(16, x), y - box(e)[1] - (X.tall && i !== 1 ? 24 : 0)); });
      if (X.tall) scores.forEach((e, i) => { const y = i < 2 ? g.at(X.left[2 * i])[1] - 22 : g.at(X.below)[1] - 2; put(e, 16, y); });                                    // on a phone the errors stand under the names
      else scores.forEach((e, i) => { const [x, y] = g.at(X.right[i ? 2 : 0]), [W, H] = box(e); put(e, Math.min(x, w - W - 16), i ? y + (i === 1 ? -H - 8 : 2) : y - H / 2); });
    };
    const X = light(rates, "clock", { hz: R.hz, raw: BLOG.pitch.quadruped.raw }, words), draw = () => X.draw(st, look);
    s = show(rates, 4 * STAY, (t, dt) => {
      st.flow += dt; if (!s || !s.held) settle(look);
      if (!s || !s.mine) { const i = Math.min(3, Math.floor(t / STAY)), u = t - i * STAY; st.ticket = (st.ticket || 0) + 1; Object.assign(st, { from: (i + 3) % 4, to: i, turn: i || st.flow > STAY ? ramp(u, 0, 1.2) : 1 }); ways.forEach((b, k) => b.style.setProperty("--p", k < i ? 1 : k > i ? 0 : (u / STAY).toFixed(4))); }
      draw(); if (dt && X.g && X.g.pace(performance.now(), s.run < 3)) { s.turn(false); draw(); }
    }, { still: 2 * STAY - 0.2, keeps: true });
    orbit(rates.querySelector("canvas"), { set mine(v) { s.held = v; }, turn() {} }, look, draw);
    ways.forEach((b, i) => b.addEventListener("click", () => { ways.forEach((o, k) => o.style.setProperty("--p", +(k === i))); if (i === st.to) return; Object.assign(st, { from: st.to, to: i, turn: 0 }); glide(st, { turn: 1 }, 1.2, () => { if (!s.on) draw(); }); }));
  }

  // ---------- the signal in pieces: guess the next one, fill a gap, tell the speed ----------
  const next = $("next");
  if (next) {
    const D = BLOG.next, BEAT = 1.4, MANY = [3, 2, 2], WHERE = ["on wheels", "in the hand", "on legs", "in the air"], KIND = ["next", "gap"], look = { az: 0, el: 0 }, st = { time: 0, way: 0, who: 0, token: 12, p: 0, veil: 1 }, plan = []; let end = 0, told = "", s = null, own = null;
    MANY.forEach((n, way) => PLATFORM.forEach((_, who) => { plan.push({ way, who, from: end, long: n * BEAT }); end += n * BEAT; }));
    const ways = [...next.querySelectorAll(".reel [aria-pressed]")], riders = [...next.querySelectorAll(".riders [aria-pressed]")], out = next.querySelector(".count output"), unit = next.querySelector(".unit"), going = next.querySelector(".going"), says = [...next.querySelectorAll(".told span")], tags = [...next.querySelectorAll(".spot")], heads = going.dataset.text.split("|"), desk = next.querySelector(".desk");
    const words = (g, X) => {
      const { way, who } = st, F = D[PLATFORM[who]], key = way + "/" + who; out.textContent = way < 2 ? Math.round(100 * F.share[KIND[way]]) : F.said[Math.max(0, st.token - (st.p < 0.4))].toFixed(1);
      if (key !== told || g.canvas.stale) { told = key; g.canvas.stale = false; unit.textContent = way < 2 ? "%" : " m/s"; going.textContent = heads[way].replace("{}", WHERE[who]); only(says, way); press(ways, ways[way]); press(riders, riders[who]); g.words = taken(next, next.querySelectorAll(".count, .going, .told .on")); }
      const [w] = g.size, V = st.veil, put = (e, p, a, side, line = 0) => { const [x, y0] = g.at(p), [W, H] = e.size = e.size || [e.offsetWidth, e.offsetHeight], y = y0 + line * H * 0.9, l = side === 1 ? x + 12 : side === -1 ? x - W - 12 : side === 2 ? x + 4 : side === -2 ? x - W - 4 : x - W / 2; e.style.opacity = l < 2 || l + W > w - 2 || y + H / 2 > desk.offsetTop - 2 ? 0 : (a * V).toFixed(3); e.style.transform = `translate(${l.toFixed(1)}px, ${(y - H / 2).toFixed(1)}px)`; };
      if (way < 2) { put(tags[0], X.side[0], X.guess, 2); put(tags[1], X.side[1], X.truth, -2, +(g.at(X.side[1])[0] - g.at(X.side[0])[0] < tags[0].size[0] + (tags[1].size || [90])[0] + 20)); } else if (X.beams) { const a = ramp(st.p, 0.5, 0.62) * (1 - ramp(st.p, 0.84, 0.95)); put(tags[0], X.beams[0], a, -1); put(tags[1], X.beams[1], a, 1); }
      put(tags[2], X.middle, X.open, 0);
    };
    const X = light(next, "next", D, words), draw = () => X.draw(st, look);
    const at = (i, u) => { const q = plan[i], n = Math.min(MANY[q.way] - 1, Math.floor(u / BEAT)); Object.assign(st, { way: q.way, who: q.who, token: D[PLATFORM[q.who]].at[q.way] + n, p: clamp(u / BEAT - n, 0, 1), veil: ramp(u, 0, 0.3) * (1 - ramp(u, q.long - 0.2, q.long)) }); };
    s = show(next, end, (t, dt) => {
      st.time += dt; if (!s || !s.held) settle(look); let i = plan.findLastIndex(q => t >= q.from), u = t - plan[i].from; if (s && s.mine && own) { i = own.i; own.u = (own.u + dt) % plan[i].long; u = own.u; }
      at(i, u); const q = plan[i], first = plan.findIndex(o => o.way === q.way), all = 4 * plan[first].long; ways.forEach((b, k) => b.style.setProperty("--p", own && s.mine ? +(k === q.way) : k < q.way ? 1 : k > q.way ? 0 : ((t - plan[first].from) / all).toFixed(4)));
      draw(); if (dt && X.g && X.g.pace(performance.now(), s.run < 3)) { s.turn(false); draw(); }
    }, { still: 3 * MANY[0] * BEAT + 0.8 * BEAT, keeps: true });
    orbit(next.querySelector("canvas"), { set mine(v) { s.held = v; }, turn() {} }, look, draw);
    const pick = (way, who) => { own = { i: 4 * way + who, u: s.on ? 0 : 0.8 * BEAT }; at(own.i, own.u); ways.forEach((b, k) => b.style.setProperty("--p", +(k === way))); draw(); };          // the reader's choice plays again and again
    ways.forEach((b, k) => b.addEventListener("click", () => pick(k, st.who))); riders.forEach((b, k) => b.addEventListener("click", () => pick(st.way, k)));
  }

  // ---------- ten machines out of one box of bricks ----------
  const plant = $("build");
  if (plant) {
    const D = BLOG.build, ROW = D.teams.length, HOLD = 6, OPEN = 2.6, EACH = 3.9, ORDER = [1, 2, 3, 4, 0, 5], PULL = 18, look = { az: 0, el: 0 };         // seconds: how long a finished machine stays, the whole row, each kind of brick; the kinds in the order of the tour; how strongly the camera is drawn to its place
    const reel = [...plant.querySelectorAll(".reel button")], chips = [...plant.querySelectorAll(".riders button")], [count, going, told] = plant.querySelector(".said").children, [large, lines, texts] = [count, going, told].map(e => e.dataset.text.split("|")), canvas = plant.querySelector("canvas"), stage = plant.querySelector(".stage"), desk = plant.querySelector(".desk"), ties = plant.querySelector(".ties");
    const [parts, gates, stands] = [":not(.gate):not(.stand)", ".gate", ".stand"].map(k => [...plant.querySelectorAll(".part" + k)]), wires = parts.map(() => ties.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"))), dots = parts.map(() => ties.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "circle")));
    const st = { time: 0, clock: D.teams.map(() => 0), who: 0, eyes: [...reel].map((_, i) => +(i === 0)), lit: [-1, 0], own: [-1, 0] }, speed = st.eyes.map(() => 0); let goal = { who: 0, kind: -1 }, own = null, point = -1, asked = -1, rest = 0, now = 0, shown = "", s = null;
    const box = e => e.size = e.size || [e.offsetWidth, e.offsetHeight], put = (e, x, y, a) => { const o = a < 0.02 ? "0" : a.toFixed(3); if (e.style.opacity !== o) e.style.opacity = o; if (a >= 0.02) e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
    const fill = (e, name, words) => { e.children[0].textContent = name; e.children[1].textContent = words; e.size = 0; };
    const measure = () => { const w = stage.clientWidth, h = stage.clientHeight, side = Math.max(24, w / 2 - 620); return w < 1.05 * h ? { side: 16, column: 0, words: 182, desk: 66, row: 150 } : { side, column: clamp(w * 0.24, 212, 330), words: 0, desk: 0, row: 0 }; };
    const tell = () => {                                             // the words at the top, the names of the bricks, the buttons
      const all = goal.who === ROW, k = goal.kind + 1, t = D.teams[Math.min(goal.who, ROW - 1)], one = !all && asked >= 0 ? asked >= 100 ? t.practice[asked - 100].slice(1) : t.groups[asked] : null, key = [goal.who, goal.kind, asked].join("/"); if (key === shown) return; const fresh = shown.split("/")[0] !== String(goal.who); shown = key;
      count.textContent = all ? large[k] : t.name; going.textContent = all ? lines[k + 1] : lines[0].replace(". ", ".\n").replace("{}", t.million.toFixed(1)).replace("{}", t.hears); told.innerHTML = one ? "<b></b><span></span>" : ""; if (one) { told.firstChild.textContent = one[0] + ":"; told.lastChild.textContent = " " + one[1] + "."; } else told.textContent = all ? texts[k] : t.line;
      if (fresh && !all) { t.groups.forEach((q, i) => { fill(parts[i], q[0], q[1]); parts[i].style.setProperty("--c", X.colors ? X.colors[q[2]] : "#fff"); }); t.practice.forEach((q, i) => { fill(gates[i], q[1], q[2]); gates[i].style.setProperty("--c", X.colors ? X.colors[0] : "#fff"); }); }
      press(reel, reel[goal.who]); chips.forEach((c, i) => c.setAttribute("aria-pressed", all && i === goal.kind)); plant.classList.toggle("all", all);
    };
    const words = (g, X) => {
      const [w, h] = g.size, tall = X.tall, low = desk.offsetTop; if (canvas.stale) { canvas.stale = false; parts.room = gates.room = 0; for (const e of [...parts, ...gates, ...stands]) e.size = 0; }
      const spots = X.tags.map(q => g.at(q.p)), right = Math.max(...spots.map(q => q[0]), 0), side = Math.max(...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [0, 1].map(c => g.at([a * X.body[0], b * X.body[1], c * X.body[2]])[0])))), free = Math.max(right + 34, side + 14), room = tall ? 8 * Math.round(clamp(w - free - 10, 96, 215) / 8) : X.view.column, span = X.pitch[st.who];          // the names get the room beside the machine, or beside each other
      if (room !== parts.room) { parts.room = room; for (const e of parts) { e.size = 0; e.style.maxWidth = room + "px"; } } if (span !== gates.room) { gates.room = span; for (const e of gates) { e.size = 0; e.style.maxWidth = tall ? "" : Math.min(148, span - 10) + "px"; e.classList.toggle("brief", !tall && span < 118); } }
      // the names of the bricks stand in a column on the right, as close to their bricks as they can without touching each other
      const P = X.tags.map((q, i) => { const [x, y] = spots[i], H = box(parts[i])[1]; return { i, x, at: y, H, y: y - H / 2, on: q.on, z: q.p[2] }; }).sort((a, b) => b.z - a.z || b.i - a.i), gap = tall ? 5 : 9, top = tall ? X.view.words + 6 : 16;
      for (let n = 0; n < 60; n++) { for (let k = 0; k + 1 < P.length; k++) { const over = P[k].y + P[k].H + gap - P[k + 1].y; if (over > 0) { P[k].y -= over / 2; P[k + 1].y += over / 2; } } if (P.length) { P[0].y = Math.max(P[0].y, top); P[P.length - 1].y = Math.min(P[P.length - 1].y, low - 14 - P[P.length - 1].H); } }
      const left = tall ? Math.min(free, w - 10 - Math.max(...P.map(q => box(parts[q.i])[0]), 0)) : w - X.view.side - X.view.column; parts.forEach((e, i) => { if (i >= X.tags.length) { put(e, 0, 0, 0); wires[i].style.opacity = dots[i].style.opacity = 0; } });
      for (const q of P) { const e = parts[q.i], mid = q.y + (tall ? q.H / 2 : 11), dim = st.own[0] >= 0 && st.own[0] !== q.i ? 1 - 0.65 * st.own[1] : 1; put(e, left, q.y, q.on * dim); const x = left - 9, turn = Math.max(q.x + 4, x - (tall ? 9 : 24)); wires[q.i].setAttribute("d", `M${q.x.toFixed(1)} ${q.at.toFixed(1)}L${turn.toFixed(1)} ${mid.toFixed(1)}H${x.toFixed(1)}`); dots[q.i].setAttribute("cx", q.x.toFixed(1)); dots[q.i].setAttribute("cy", q.at.toFixed(1)); wires[q.i].style.opacity = dots[q.i].style.opacity = (q.on * dim).toFixed(3); }
      const front = 1 - ramp(Math.hypot(look.az, look.el), 0.4, 0.7);                                                                                // seen from the side these names would lie on each other
      const lap = (a, b) => Math.min(a.y + a.H, b.y + b.H) - Math.max(a.y, b.y) < 3 ? 0 : Math.min(a.l + a.W, b.l + b.W) - Math.max(a.l, b.l);
      const G = gates.map((e, i) => { const q = X.gates[i]; if (!q || q.on * front < 0.02) return null; const [x, y] = g.at(q.p), [W, H] = box(e), l = clamp(x - W / 2, 6, w - W - 6); return { l, W, H, y: Math.min(y + 4, low - H - 4), off: Math.abs(l - x + W / 2), on: q.on }; });
      gates.forEach((e, i) => { const q = G[i]; if (!q) return put(e, 0, 0, 0); const dim = st.own[0] >= 0 && st.own[0] !== 100 + i ? 1 - 0.65 * st.own[1] : 1, over = Math.max(0, ...G.map((o, k) => !o || k === i || q.off < o.off || q.off === o.off && k > i ? 0 : lap(q, o)), ...P.map(o => o.on < 0.3 ? 0 : lap(q, { l: left, y: o.y, W: box(parts[o.i])[0], H: o.H }))); put(e, q.l, q.y, q.on * dim * front * (1 - ramp(over, 3, 10))); });       // in a turned picture these names give way to the others, first those at the edge
      stands.forEach((e, i) => { const q = X.names[i], [x, y] = g.at(q.p), [W, H] = box(e); put(e, clamp(x - W / 2, 2, w - W - 2), y, q.on * front * (1 - ramp(y + H, low - 4, low + 6))); });
    };
    const X = light(plant, "build", { teams: D.teams.map(t => ({ ...t, practice: t.practice.map(q => q[0]) })), signal: ints(BLOG.next.quadruped.true) }, words), DONE = X.built || D.teams.map(() => 6), draw = () => { tell(); X.draw(st, look); };
    let end = 0; const plan = [...DONE.map((b, i) => ({ who: i, from: end, long: b + HOLD, end: end += b + HOLD })), { who: ROW, from: end, long: OPEN + ORDER.length * EACH, end: end += OPEN + ORDER.length * EACH }];
    const jump = clock => { st.clock = st.clock.map((_, i) => i === goal.who ? clock : 0); if (goal.who < ROW) st.who = goal.who; st.eyes = st.eyes.map((_, i) => +(i === goal.who)); speed.fill(0); st.lit = [goal.kind, +(goal.kind >= 0)]; };          // everything is at once where it belongs
    const step = dt => {                                             // or it goes there: bricks fly, the camera swings over
      if (goal.who < ROW) st.who = goal.who; st.clock = st.clock.map((c, i) => i === goal.who ? c + dt : Math.max(0, Math.min(c, DONE[i] + 0.4) - 3.4 * dt)); st.eyes = st.eyes.map((v, i) => { speed[i] += (PULL * (+(i === goal.who) - v) - 2 * Math.sqrt(PULL) * speed[i]) * dt; return v + speed[i] * dt; });
      const near = (q, on, i) => { const k = q[1] + (on - q[1]) * (1 - Math.exp(-dt / 0.11)); return on || k > 0.02 ? [on ? i : q[0], k] : [-1, 0]; }; st.lit = near(st.lit, +(goal.kind >= 0), goal.kind); st.own = near(st.own, +(point >= 0), point);
    };
    if (X.g) Object.defineProperty(X, "view", { get: () => X.room = X.room || measure() }); addEventListener("resize", () => { X.room = null; });
    s = show(plant, end, (t, dt) => {
      const i = plan.findLastIndex(q => t >= q.from), q = plan[i], u = t - q.from; if (!s || !s.mine || !own) { own = null; goal = { who: q.who, kind: q.who === ROW && u >= OPEN ? ORDER[Math.min(ORDER.length - 1, Math.floor((u - OPEN) / EACH))] : -1 }; if (!dt) jump(u); } else if (!dt) jump(99);
      if (goal.who !== now) { now = goal.who; point = asked = -1; if (s) s.held = false; }
      if (point >= 0 && asked < 0 && performance.now() > rest) aim(-1); if (s && dt && point >= 0 && st.clock[goal.who] > DONE[goal.who]) s.t -= dt;                            // the tour waits while the reader points at a brick, or has asked for one
      reel.forEach((b, k) => b.style.setProperty("--p", own ? +(k === goal.who) : k < i ? 1 : k > i ? 0 : (u / q.long).toFixed(4))); st.time += dt; if (!s || !s.held) settle(look); if (dt) step(dt);
      draw(); if (dt && X.g && X.g.pace(performance.now(), s.run < 3)) weak(s, q.end - 0.4);
    }, { still: plan[0].end - 0.4, keeps: true });
    const pick = (who, kind) => { if (!s.on && who !== goal.who) look.az = look.el = 0; own = goal = { who, kind }; point = asked = -1; if (s.on) return; jump(99); st.own = [-1, 0]; reel.forEach((b, k) => b.style.setProperty("--p", +(k === who))); draw(); };          // the reader's choice stays
    reel.forEach((b, i) => b.addEventListener("click", () => pick(i, -1))); chips.forEach((b, i) => b.addEventListener("click", () => pick(ROW, goal.who === ROW && goal.kind === i && own ? -1 : i)));
    // pointing at a brick, or at its name
    const aim = i => { if (i === point) return; point = i; canvas.style.cursor = i >= 0 ? "pointer" : ""; if (!s.on) { st.own = [i, +(i >= 0)]; draw(); } }, ask = i => { asked = i === asked ? -1 : i; aim(asked); if (!s.on) draw(); }, under = e => { const r = canvas.getBoundingClientRect(); return X.hit ? X.hit(e.clientX - r.left, e.clientY - r.top) : -1; }, moved = e => { if (e.pointerType !== "mouse" || e.buttons || !e.movementX && !e.movementY) return false; rest = performance.now() + 7000; return true; }; let down = null;          // scrolling also sends movements, but of nothing; and a mouse that lies still for seven seconds does not point any more
    canvas.addEventListener("pointermove", e => { if (moved(e)) aim(under(e)); }); canvas.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") aim(-1); });
    for (const e of [canvas, ...parts, ...gates]) e.addEventListener("pointerdown", q => { down = [q.clientX, q.clientY]; }); const click = e => !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6;             // not the end of a drag
    canvas.addEventListener("click", e => { if (click(e)) ask(under(e)); }); for (const [list, code] of [[parts, 0], [gates, 100]]) list.forEach((e, i) => { e.addEventListener("pointermove", q => { if (moved(q)) aim(code + i); }); e.addEventListener("pointerleave", q => { if (q.pointerType === "mouse") aim(-1); }); e.addEventListener("click", q => { if (click(q)) ask(code + i); }); });
    orbit(canvas, { set mine(v) { s.held = v; }, turn() {} }, look, draw, [...parts, ...gates]);
  }

  // ---------- how much the model hears ----------
  const listen = $("listen");
  if (listen) {
    const buttons = [...listen.querySelectorAll("[aria-pressed]")], heard = listen.querySelector(".heard"), rows = [...listen.querySelectorAll("[data-e]")];
    let now = -1;
    const pick = i => {
      if (i === now) return;
      now = i; const s = +buttons[i].dataset.s, from = s === 1 ? 40 : Math.min(64 - s, 40 - s / 2);
      press(buttons, buttons[i]); heard.style.left = from / 64 * 100 + "%"; heard.style.width = s / 64 * 100 + "%";
      rows.forEach(r => { const e = r.dataset.e.split(",")[i]; r.querySelector("i").style.width = e + "%"; r.querySelector("b").textContent = e + "%"; });
    };
    buttons.forEach((b, i) => b.addEventListener("click", () => pick(i)));
    show(listen, 5.6, t => pick(Math.min(3, Math.floor(t / 1.1))));
  }

  // ---------- twenty networks learn at the same time (a film) ----------
  const race = $("race");
  if (race) {
    const reel = film(race.querySelector("video")), D = BLOG.race, C = D.compare, LAST = 19, slider = race.querySelector(".clock input"), buttons = [...race.querySelectorAll("[aria-pressed]")], outs = [...race.querySelectorAll(".versions output")];
    const runs = ["first", "large", "half", "more"].map(k => BLOG.runs[k]), mean = runs.map(five => five[0].map((_, i) => five.reduce((a, e) => a + e[i], 0) / five.length));
    const tell = (q, lit) => {                                       // q: the test, 0 to 19, one every 1,000 steps; lit: the version that is compared with the first
      outs.forEach((o, g) => { o.textContent = (100 * value(mean[g], 1, q)).toFixed(1); });
      buttons.forEach((b, g) => { b.setAttribute("aria-pressed", g === lit); b.classList.toggle("off", lit > 0 && g !== lit && g !== 0); });
      slider.value = Math.pow(q / LAST, D.power); slider.setAttribute("aria-valuetext", Math.round(q + 1) + ",000 training steps");
    };
    const rest = C[0] - 0.4, s = show(race, 21.4, t => tell(value(D.q, D.hz, t), t < C[0] || t >= C[3] ? -1 : C.filter(x => t >= x).length), { still: rest, reel });
    const jump = (t, q, lit) => { s.t = t; s.mine = false; reel.seek(t); tell(q, lit); };
    slider.addEventListener("input", () => { const q = LAST * Math.pow(slider.value, 1 / D.power); let t = 0; while (t < D.goal + 0.3 && value(D.q, D.hz, t) < q - 1e-3) t += 1 / 60; jump(t, q, -1); });
    buttons.forEach((b, g) => b.addEventListener("click", () => jump(g ? (C[g - 1] + C[g]) / 2 : rest, LAST, g)));
  }

  // ---------- a flight at another speed ----------
  const flight = $("flight");
  if (flight) {
    const F = BLOG.flight, n = F.xyz.length / 3, T = n / F.hz, UNIT = 0.2, G = 9.81, input = flight.querySelector("input"), out = flight.querySelector("output"), red = rgb(color("aerial")), gray = rgb("#7A808C"), ink = [0.11, 0.12, 0.14];
    const wrap = i => ((i % n) + n) % n, soft = (f, s) => Array.from({ length: n }, (_, i) => { let a = 0, b = 0; for (let j = -3 * s; j <= 3 * s; j++) { const g = Math.exp(-j * j / (2 * s * s)); a += g * f(wrap(i + j)); b += g; } return a / b; });
    const raw = [0, 1, 2].map(k => soft(i => F.xyz[3 * i + k], 1)), mid = [0, 1].map(k => (Math.min(...raw[k]) + Math.max(...raw[k])) / 2), P = raw.map((v, k) => v.map(x => (x - (mid[k] || 0)) * UNIT)), slow = [0, 1, 2].map(k => soft(i => F.xyz[3 * i + k], 2));
    const A = slow.map(v => v.map((_, i) => (v[wrap(i + 2)] - 2 * v[i] + v[wrap(i - 2)]) * F.hz * F.hz / 4));                       // acceleration of the recorded flight
    const on = (L, s) => { const f = wrap(s * n), i = Math.floor(f), a = f - i; return L.map(v => mix(v[i], v[wrap(i + 1)], a)); }, unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const lap = Array.from({ length: n + 1 }, (_, i) => P.map(v => v[i % n])), look = { az: 0, el: 0 };
    let rate = 1.5, plain = 0.1, quick = 0.1, spin = 0, whirl = 0, s = null;
    const drone = (at, r, c, k) => {                                 // the rotors push along the wanted acceleration minus gravity; k: size of the lines
      const p = on(P, at), a = on(A, at), q = on(P, at + 0.004), push = [a[0] * r * r, a[1] * r * r, a[2] * r * r + G], up = unit(push), side = unit(cross(up, q.map((x, i) => x - p[i]))), front = cross(side, up), L = [];
      const go = (x, y, z) => p.map((o, i) => o + front[i] * x + side[i] * y + up[i] * z), dark = c.map(v => v * 0.45), D = 0.13;
      const add = (w, c, alpha, ...points) => L.push({ p: points.flat(), w: w * k, c: [...c, alpha] });
      for (const [x, y, way] of [[D, D, 1], [D, -D, -1], [-D, -D, 1], [-D, D, -1]]) {
        add(8, c, 1, go(0, 0, 0), go(x, y, 0)); add(11, dark, 1, go(x, y, -0.006), go(x, y, 0.028));
        add(2.2, c, 0.9, ...Array.from({ length: 25 }, (_, i) => go(x + 0.1 * Math.cos(i * Math.PI / 12), y + 0.1 * Math.sin(i * Math.PI / 12), 0.034)));
        for (const o of [0, 1, 2]) { const g = way * whirl + o * Math.PI / 3 + x; add(3, c, 0.34, go(x - 0.095 * Math.cos(g), y - 0.095 * Math.sin(g), 0.034), go(x + 0.095 * Math.cos(g), y + 0.095 * Math.sin(g), 0.034)); }
      }
      add(19, dark, 1, go(-0.075, 0, 0.018), go(0.07, 0, 0.018)); add(11, ink, 1, go(0.09, 0, 0.026), go(0.112, 0, 0.032));
      const long = 0.12 + 0.24 * Math.hypot(...push) / G; add(5, ink, 1, go(0, 0, 0.05), go(0, 0, long - 0.09)); L.push({ p: [...go(0, 0, long - 0.09), ...go(0, 0, long)], w: i => i ? 0.6 : 15 * k, c: [...ink, 1] });
      return { p, L };
    };
    const tail = (at, r, c, w) => { const N = 32; return { p: Array.from({ length: N + 1 }, (_, i) => on(P, at - 0.9 * r / T * (1 - i / N))).flat(), w, c: i => [...c, 0.8 * i / N] }; };
    const STEP = 5 * UNIT, rim = (x, y) => 0.55 * (1 - ramp(Math.hypot(x / 2.6, y / 1.75), 0.45, 1));
    const floor = []; for (let i = -3; i <= 3; i++) floor.push([i * STEP, 0]); for (let i = -2; i <= 2; i++) floor.push([i * STEP, 1]);
    const grid = floor.map(([o, way]) => { const N = 24, at = Array.from({ length: N + 1 }, (_, i) => way ? [(i / N - 0.5) * 5.6, o] : [o, (i / N - 0.5) * 4]); return { p: at.flatMap(q => [...q, 0]), w: 1.1, c: i => [0.66, 0.63, 0.58, rim(...at[i])] }; });
    const posts = []; for (let i = 0; i < n; i += 5) posts.push({ p: [P[0][i], P[1][i], 0, P[0][i], P[1][i], P[2][i]], w: 1, c: [0.6, 0.57, 0.52, 0.5] });
    const scene = space(flight, (v, w, h) => {
      const free = w > 1.5 * h ? 0.31 : 0, t = Math.tan(0.25), dist = Math.max(1.12 / t, (free ? 2.0 : 2.12) / t * h / (w * (1 - free))), k = h / (2 * dist * t) / 215;
      v.camera({ at: [0, 0, 0.05], dist, az: -1.2 + spin + look.az, el: clamp(0.6 + look.el, 0.06, 1.5), fov: 0.5, free });
      const a = drone(plain, 1, gray, k), b = drone(quick, rate, red, k), far = p => v.at(p)[2];
      v.begin(); v.lines(grid);
      v.load(2, (i, o) => { o.set([a, b][i].p); o[3] = 0.17; o[7] = 1; }); v.shade(0.8);
      v.lines([{ p: lap.flatMap(p => [p[0] + p[2] * 0.22, p[1] - p[2] * 0.16, 0]), w: 5 * k, c: [0.26, 0.2, 0.15, 0.1] }]); v.lines(posts);
      v.lines([{ p: lap.flat(), w: 2, c: [0.6, 0.57, 0.52, 1] }]); v.lines([tail(plain, 1, gray, 6 * k), tail(quick, rate, red, 8 * k)]);
      for (const d of [a, b].sort((x, y) => far(y.p) - far(x.p))) v.lines(d.L.map(l => ({ ...l, z: far([0, 1, 2].map(i => (l.p[i] + l.p[l.p.length - 3 + i]) / 2)) })).sort((x, y) => y.z - x.z), true);
    });
    const read = v => {
      rate = v; out.textContent = rate.toFixed(2).replace(/0$/, "") + "×";
      for (const row of flight.querySelectorAll("[data-power]")) {
        const x = Math.pow(rate, +row.dataset.power);
        row.querySelector("i").style.width = x / 4 * 100 + "%"; row.querySelector("dd:last-child").textContent = "×" + x.toFixed(2).replace(/\.?0+$/, "");
      }
    };
    s = show(flight, 16, (t, dt) => {                                // the speed goes 1.5, 2, 0.5 and back; the flight never stops
      if (!s || !s.mine) { const v = 1.5 + 0.5 * ramp(t, 2.5, 3.5) - 1.5 * ramp(t, 7.5, 9) + ramp(t, 14, 15.2); input.value = v; read(Math.round(v * 20) / 20); }
      if (!s || !s.held) settle(look);
      plain = (plain + dt / T) % 1; quick = (quick + dt * rate / T) % 1; if (!s || !s.held) spin += dt * 0.05; whirl += dt * 23; scene.draw();
    }, { still: 6, keeps: true });
    input.addEventListener("input", () => { read(+input.value); scene.draw(); });
    orbit(scene.canvas, { set mine(v) { s.held = s.mine = v; }, turn() {} }, look, () => scene.draw());                 // the drones fly on while the reader turns the view, at the speed they have
  }

  // ---------- a speed it has never felt: a line is as high as the speed; the net hangs where the real speeds of the black one ended ----------
  const fast = $("fast");
  if (fast) {
    const keys = fast.querySelector(".keys"), outs = [...keys.querySelectorAll("output")], V = outs.map(o => o.dataset.v.split(",").map(Number)), N = V[0].length - 1, CAP = +keys.dataset.cap, marks = [...fast.querySelectorAll(".ring")], tint = [[0.62, 0.64, 0.69], rgb(color("aerial")), [0.13, 0.14, 0.16]], look = { az: 0, el: 0 };
    let t = 0;
    const scene = space(fast, (v, w, h) => {
      const wide = w > 1.3 * h, LONG = wide ? 8.8 : 4.4, UP = wide ? 0.27 : 0.32, GAP = 0.5, DEEP = 1, T = Math.tan(0.12), net = CAP * UP, f = wide ? 1 : 0.8, X = i => (i / N - 0.5) * LONG, now = Math.floor(t);
      v.camera({ at: [wide ? -0.3 : -0.42, 0, wide ? 0.98 : 1.05], dist: Math.max((LONG / 2 + (wide ? 1 : 0.85)) / T * h / w, (wide ? 1.75 : 2.2) / T) + DEEP, az: -Math.PI / 2 + 0.24 * Math.sin((t / N - 0.5) * 1.7) + look.az, el: clamp(0.34 + look.el, 0.05, 1.4), fov: 0.24 });
      const low = [], high = [], soft = [], posts = [], heads = [];
      V.forEach((s, k) => {
        const y = (1 - k) * GAP, P = s.slice(0, now + 1).map((x, i) => [X(i), y, x * UP]), W = (k ? 5.5 : 8.5) * f; if (t > now) P.push([X(t), y, value(s, 1, t) * UP]);
        P.forEach((q, i) => (wide || i % 2 === 0 || i > now) && posts.push({ p: [q[0], y, 0, ...q], w: 1, c: [0.6, 0.57, 0.52, 0.4] })); soft.push(under(P, W, 0.11)); heads.push([P[P.length - 1], tint[k]]);
        let part = [P[0]], up = P[0][2] > net; const end = () => { if (part.length > 1) (up ? high : low).push({ p: part.flat(), w: W, c: [...tint[k], 1] }); };           // what is above the net is drawn after it
        for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (b[2] > net !== up) { const c = a.map((x, j) => mix(x, b[j], (net - a[2]) / (b[2] - a[2]))); part.push(c); end(); part = [c]; up = !up; } part.push(b); }
        end();
      });
      const mesh = a => [0.45, 0.4, 0.35, a], web = [], x0 = X(0), x1 = X(N);
      for (let i = 0; i <= N; i++) web.push({ p: [X(i), -DEEP, net, X(i), DEEP, net], w: 1, c: mesh(0.4) }); for (let y = -DEEP; y <= DEEP + 0.01; y += 0.25) web.push({ p: [x0, y, net, x1, y, net], w: 1, c: mesh(0.4) });
      web.push({ p: [x0, -DEEP, net, x1, -DEEP, net, x1, DEEP, net, x0, DEEP, net, x0, -DEEP, net], w: 2, c: mesh(0.85) });
      const hang = [[x0, -DEEP], [x1, -DEEP], [x1, DEEP], [x0, DEEP]].map(q => ({ p: [...q, 0, ...q, net], w: 2, c: mesh(0.85) }));                                   // the four poles that hold it
      const balls = L => { v.load(L.length, (i, o) => { const [p, c] = L[i]; o.set(p); o[3] = 0.095; o.set(c, 4); o[7] = 1; }); };
      v.begin(); v.lines(quad(0, 0, LONG * 0.64, 1.9, LONG / N * 2, 0.5)); v.lines([{ p: [x0, -DEEP, 0, x1, -DEEP, 0], w: 1.6, c: mesh(0.6) }]); v.lines(soft); balls(heads); v.shade(0.4); v.lines(hang.slice(2)); v.lines(posts); v.lines(low, true); balls(heads.filter(o => o[0][2] <= net)); v.beads();
      v.lines(web); v.lines(hang.slice(0, 2)); v.lines(high, true); balls(heads.filter(o => o[0][2] > net)); v.beads();
      [[x0, -DEEP, net], [x0, -DEEP, 2 * net], [x0, -DEEP, 0], [x1, -DEEP, 0]].forEach((q, i) => { const c = v.at(q); marks[i].style.left = c[0] + "px"; marks[i].style.top = c[1] + "px"; });
      v.lines([{ p: [x0, -DEEP, net, x0, -DEEP, 2.1 * net], w: 1.6, c: mesh(0.6) }, { p: [x0, -DEEP, 2 * net, x0 + 0.08, -DEEP, 2 * net], w: 1.6, c: mesh(0.6) }]);
    });
    let s = null; s = clock(fast, N, 2.2, x => { t = x; if (!s || !s.held) settle(look); V.forEach((v, i) => { outs[i].textContent = value(v, 1, t).toFixed(1); }); scene.draw(); });
    orbit(scene.canvas, s, look, () => scene.draw());
  }

  // ---------- a platform it has never met, and five minutes of practice ----------
  const unseen = $("unseen");
  if (unseen) {
    const button = unseen.querySelector(".act .stack"), words = [...unseen.querySelectorAll(".stack")];
    const help = on => {
      if (button.children[1].classList.contains("on") === on) return;
      unseen.classList.toggle("helped", on); words.forEach(w => only([...w.children], on ? 1 : 0));
      unseen.querySelectorAll("[data-helped]").forEach(e => { e.textContent = e.dataset[on ? "helped" : "never"]; });
    };
    button.addEventListener("click", () => { unseen.classList.remove("zero"); help(!unseen.classList.contains("helped")); });
    if (!calm) unseen.classList.add("zero");                         // the bars grow when they are first seen
    show(unseen, 9, t => { if (t > 0) unseen.classList.remove("zero"); help(t > 4.5); }, { still: 0 });
  }

  // ---------- six levels ----------
  const levels = $("levels");
  if (levels) {
    const steps = [...levels.querySelectorAll("li")], tests = [...levels.querySelectorAll(".tests .stack > div")];
    const pick = i => { levels.classList.remove("zero"); only(steps, i, "now"); only(tests, i); };
    levels.querySelectorAll(".pick").forEach((b, i) => b.addEventListener("click", () => pick(i)));
    if (!calm) levels.classList.add("zero");
    show(levels, 36, t => { if (t > 0 || calm) pick(calm && t === 36 ? 2 : Math.min(5, Math.floor(t / 6))); });
  }

  // ---------- a sensor at another angle (a film, and a real recording turned by the same angle) ----------
  const turned = $("turn");
  if (turned) {
    const reel = film(turned.querySelector("video")), D = BLOG.mount, input = turned.querySelector("input"), out = turned.querySelector(".dials output"), angles = input.dataset.angles.split(",").map(Number), bars = [...turned.querySelectorAll("[data-v]")];
    const V = BLOG.legs.acc, HZ = BLOG.legs.hz, SEAM = 40, n = V.length / 3 - SEAM, SPAN = 3, C = ["#C8312B", "#2E8B4F", "#2C62B5"], AXIS = [-0.90722, 0.03626, 0.41909];   // the axis of the test (experiments/imuwp/train.py, fixed_rot)
    const loop = Array.from({ length: 3 * n }, (_, i) => { const k = Math.floor(i / 3); return k < SEAM ? mix(V[3 * n + i], V[i], k / SEAM) : V[i]; }), mean = [0, 1, 2].map(k => loop.reduce((a, v, i) => i % 3 === k ? a + v : a, 0) / n);
    const rotate = (v, deg) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), [a, b, d] = AXIS, dot = (a * v[0] + b * v[1] + d * v[2]) * (1 - c); return [v[0] * c + (b * v[2] - d * v[1]) * s + a * dot, v[1] * c + (d * v[0] - a * v[2]) * s + b * dot, v[2] * c + (a * v[1] - b * v[0]) * s + d * dot]; };
    let now = 1, deg = 0, stop = -1;
    const paint = fit(turned.querySelector(".over canvas"), (c, w, h) => {
      const row = h / 3, k = row / 25, x0 = 26, g = rotate(mean, deg), N = 180, L = [[], [], []];
      for (let i = 0; i <= N; i++) { const f = ((now - SPAN * (1 - i / N)) * HZ % n + n) % n, j = Math.floor(f), e = (j + 1) % n, a = f - j, v = rotate([0, 1, 2].map(q => mix(loop[3 * j + q], loop[3 * e + q], a)), deg); v.forEach((y, q) => L[q].push([x0 + (w - x0 - 8) * i / N, y])); }
      L.forEach((q, i) => {
        const zero = row * i + row * 0.66, Y = y => zero - y * k;
        c.fillStyle = C[i] + "2E"; c.fillRect(x0, Math.min(zero, Y(g[i])), w - x0 - 8, Math.abs(g[i] * k)); stroke(c, [[x0, zero], [w - 8, zero]], "#CFC9BE", 1);
        c.save(); c.beginPath(); c.rect(x0, row * i, w - x0, row); c.clip(); stroke(c, q.map(p => [p[0], Y(p[1])]), C[i], 1.7); c.restore();
        const e = q[q.length - 1]; dot(c, [e[0], clamp(Y(e[1]), row * i + 5, row * (i + 1) - 5)], C[i], 4);
        c.fillStyle = C[i]; c.font = "700 17px " + getComputedStyle(page).fontFamily; c.textAlign = "left"; c.fillText("xyz"[i], 6, zero + 5);
      });
    });
    const place = d => { let i = angles.length - 2; while (i && d < angles[i]) i--; return i + (d - angles[i]) / (angles[i + 1] - angles[i]); };      // where an angle lies on the slider
    const score = i => { if (i === stop) return; stop = i; bars.forEach(r => { const v = r.dataset.v.split(",")[i]; r.querySelector("i").style.width = v / 110 * 100 + "%"; r.querySelector("b").textContent = v + "%"; }); };
    const read = d => { deg = d; out.textContent = Math.round(d) + "°"; input.setAttribute("aria-valuetext", Math.round(d) + "°"); paint(); };
    const s = show(turned, 15.6, (t, dt) => {
      const done = D.reached.filter(k => t >= k[0]), i = done.length ? angles.indexOf(done[done.length - 1][1]) : 0;        // the scores change when the sensor has arrived
      const d = value(D.angle, D.hz, t); now += dt; score(i); input.step = "any"; input.value = place(d); read(d);
    }, { still: D.stops[3], reel });
    for (const kind of ["pointerdown", "keydown"]) input.addEventListener(kind, () => { input.step = 1; });   // it glides with the film; the reader gets the five angles that were tested
    input.addEventListener("input", () => { const i = Math.round(input.value); s.t = D.stops[i]; s.mine = false; reel.seek(s.t); score(i); read(angles[i]); });
  }

  // ---------- day and night ----------
  /* The benchmark is shown at night, and so is the chapter on how a model reads motion. Night falls while the reader leaves the cover, the day comes
     back behind the second figure; it is dark once more for that chapter, and the end of the page lies in the evening. The whole window has one sky, so there is never an edge between bright and dark, and one number, 0 day to 1 night,
     follows the scrolling a little later, so nothing jumps. The words change their color in a moment, when dark and bright ones are equally easy to read. */
  const nights = [...page.querySelectorAll(":scope > :is(.bp-night, .cover)")];
  if (cover && CSS.supports("color", "color-mix(in srgb, red, blue 50%)")) {
    const SKY = [[0, "#FFFFFF", "#FFFFFF"], [0.14, "#F1F3F7", "#FFF5E8"], [0.3, "#C3CFE6", "#FBDCBC"], [0.46, "#8799C8", "#DDAA98"], [0.6, "#5264A2", "#92708F"], [0.68, "#38488A", "#6C5680"], [0.82, "#18224A", "#2B2B52"], [1, "#0B0D12", "#0B0D12"]].map(([k, ...c]) => [k, ...c.map(v => rgb(v).map(q => 255 * q))]), FLIP = 0.587;
    const sky = document.body.appendChild(Object.assign(document.createElement("div"), { className: "bp-sky" })), front = cover.parentNode, title = front.querySelector(".headline"), bar = document.querySelector("meta[name=theme-color]") || document.head.appendChild(Object.assign(document.createElement("meta"), { name: "theme-color" })), [field, build] = ["field", "build"].map(n => $(n).querySelector(".stage"));
    const dice = (seed => () => (seed = seed * 48271 % 2147483647) / 2147483647)(7), stars = sky.appendChild(document.createElement("div"));
    for (let k = 0; k < 3; k++) stars.appendChild(document.createElement("i")).style.boxShadow = Array.from({ length: 70 }, () => {          // faint behind words, where they would look like full stops
      const m = dice() ** 3.5, x = 100 * dice(), y = 100 * dice(), a = (0.24 + 0.66 * m) * (Math.abs(x - 50) * innerWidth < 53000 ? 0.25 : 1);
      return `${x.toFixed(2)}vw ${y.toFixed(2)}vh 0 ${(0.7 * m).toFixed(2)}px rgba(${dice() < 0.2 ? "255, 226, 190" : "206, 222, 255"}, ${a.toFixed(2)})`;
    }).join();
    const box = e => e.getBoundingClientRect(), part = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
    let s = null, x = 0, was = 0, on = false;
    const falls = (day, words, H) => Math.min(part(box(words).top, H, 0.5 * H), part(box(day).bottom, 0.02 * H, -0.24 * H));                  // while the first words of the night come up, and the last figure of the day is gone
    const ends = (figure, H) => { const f = box(figure), from = Math.min(0.72 * H, 0.8 * f.height); return part(f.bottom, from - 0.5 * H, from); };      // while its last figure goes
    const aim = () => {
      const H = innerHeight, c = box(front).bottom, c0 = Math.min(0.97 * H, c + scrollY - 8);
      return Math.max(Math.min(part(c, c0, c0 - 0.58 * H), ends(field, H)), Math.min(falls($("rules"), $("reading"), H), ends(build, H)), falls($("levels"), $("yours"), H));
    };
    const paint = () => {
      let i = 1; while (s > SKY[i][0]) i++; const [a, b] = [SKY[i - 1], SKY[i]], k = (s - a[0]) / (b[0] - a[0]), [top, low] = [1, 2].map(n => a[n].map((v, q) => mix(v, b[n][q], k))), text = c => c.map(v => v.toFixed(1)).join(", "), between = ramp(s, 0.12, 0.4) * (1 - ramp(s, 0.74, 0.94));
      const r = box(title), y = clamp((r.top + r.bottom) / 2 / innerHeight, 0, 1), day = [251, 250, 247];                          // the picture of the cover lies in the light of this sky, and so does the pale spot behind its title
      sky.style.background = `linear-gradient(180deg, rgb(${text(top)}), rgb(${text(low)}))`; stars.style.opacity = ramp(s, 0.7, 1).toFixed(3); bar.content = s ? `rgb(${text(top)})` : "";
      for (const n of nights) for (const [name, v] of [["n", ramp(s, 0.88, 1).toFixed(3)], ["x", (100 * ramp(x, 0, 1)).toFixed(1) + "%"], ["m", (88 * between).toFixed(1) + "%"], ["k", (86 * between).toFixed(1) + "%"]]) n.style.setProperty("--" + name, v);
      for (const [name, v] of [["blend", s ? "multiply" : "normal"], ["air", text(day.map((v, q) => v * mix(top[q], low[q], y) / 255))], ["sheet", (1 - ramp(s, 0, 0.12)).toFixed(3)]]) front.style.setProperty("--" + name, v);
    };
    const step = now => {
      const goal = aim(), dark = +((s ?? goal) > FLIP), dt = clamp(now - was, 0, 60), before = [s, x]; was = now;
      if (s === null) { s = goal; x = +(goal > FLIP); } else { s += (goal - s) * (1 - Math.exp(-dt / 130)); if (Math.abs(goal - s) < 0.002) s = goal; x += clamp(dark - x, -dt / 300, dt / 300); }
      if (s !== before[0] || x !== before[1]) paint(); on = s !== goal || x !== +(s > FLIP); if (on) requestAnimationFrame(step);
    };
    const look = () => { if (!on) { on = true; was = performance.now(); requestAnimationFrame(step); } };
    addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); addEventListener("load", look); step(0);
  }

  // ---------- phones: they keep only a few drawings of the graphics card at a time, eight on Android, and take away the one that has rested longest ----------
  const close = new Set(), again = c => { if (close.has(c) && c.getContext("webgl2").isContextLost()) c.lent.restoreContext(); };             // it gets its place back before it is seen again
  const lent = new IntersectionObserver(es => { for (const e of es) { close[e.isIntersecting ? "add" : "delete"](e.target); again(e.target); } }, { rootMargin: "800px" });
  for (const c of document.querySelectorAll("canvas")) if (c.lent) { lent.observe(c); c.addEventListener("webglcontextlost", () => setTimeout(again, 400, c)); }

  // ---------- small drawings ----------
  if (!calm) for (const p of document.querySelectorAll(".bp .pict")) onScreen(p, seen => p.parentNode.classList.toggle("on", seen), 0.7);
})();
