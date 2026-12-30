/* Three figures on how a model reads motion, drawn as light in the dark (glow.js). They join the figures of arena.js. No libraries.

     const X = ARENA.prism(canvas, data, after)      data: BLOG.pitch (see build.py)
     X.draw({ flow, from, to, turn, level }, look)   flow: seconds since the waves began to run; from, to, turn: the platform changes from one to
                                                     the other, 0 to 1; level: how many ribbons the model hears, 0 is the first alone, 7 all
     const X = ARENA.clock(canvas, data, after)      data: { hz: [200, ...], raw: a signal }
     X.draw({ flow, from, to, turn }, look)          from, to, turn: the sensor changes from one number of readings to another
     const X = ARENA.next(canvas, data, after)       data: BLOG.next
     X.draw({ time, way, who, token, p }, look)      way: 0 guess the next piece, 1 fill a gap, 2 tell the speed; who: the platform; token: the
                                                     piece in question; p: 0 to 1, from the question to the answer and on to the next piece
     ARENA.lowpass(x, hz)                            a signal of 200 readings a second without everything faster than hz

   The prism. Every spark is one moment of a recording and rides on the wave: white in front of the prism, and behind it once in every ribbon, as
   high as the part of the signal between two pitches. The filters are those of data/make_motion.py.
   The clock. In the middle the readings of a sensor, each at the time when it was taken. Above, the same readings packed together as if there were
   200 a second. Below, at the right time, the gaps filled with straight lines.
   The next piece. A row of glass tiles, each with a fifth of a second of all six channels. Arcs of light run from the pieces that the model may
   see to the one it is asked about; its guess gathers out of a cloud, and the truth is written over it. */
(() => {
  "use strict";
  if (!window.ARENA) return;
  const { PLATFORM, ICE, HOT, WHITE, times, linear, ramp, mix, clamp, orbit, random } = ARENA, PI = Math.PI, f = v => Number.isInteger(v) ? v + "." : String(v);
  const ints = s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), fit = (k, w, h) => ({ ...k, fov: 2 * Math.atan(Math.max(k.room[1], k.room[0] * h / w) / Math.hypot(...k.eye.map((v, i) => v - k.at[i]))) });

  // ---------- a filter ----------
  function fourier(re, im) {                                         // in place; the length is a power of two
    const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let m = 2; m <= n; m <<= 1) { const a = -2 * PI / m, h = m >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += m) { const j = i + h, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } }
  }
  function lowpass(x, hz) {                                          // no shift in time; its edge is a cosine over a quarter of an octave
    if (hz >= 100) return Float64Array.from(x);
    const n = x.length, pad = Math.min(400, n - 1); let m = 1; while (m < n + 2 * pad) m *= 2; const re = new Float64Array(m), im = new Float64Array(m);
    for (let i = 0; i < pad; i++) { re[i] = 2 * x[0] - x[pad - i]; re[pad + n + i] = 2 * x[n - 1] - x[n - 2 - i]; } for (let i = 0; i < n; i++) re[pad + i] = x[i];
    fourier(re, im); const lo = Math.log(hz) - Math.LN2 / 8, hi = Math.log(hz) + Math.LN2 / 8;
    for (let i = 0; i < m; i++) { const q = Math.min(i, m - i) * 200 / m, k = 0.5 + 0.5 * Math.cos(PI * clamp((Math.log(Math.max(q, 1e-6)) - lo) / (hi - lo), 0, 1)); re[i] *= k; im[i] *= -k; }
    fourier(re, im); return Float64Array.from({ length: n }, (_, i) => re[pad + i] / m);          // the way back: the same transform of the mirrored numbers
  }

  // ---------- the prism ----------
  const NAMES = ["#FF3B30", "#FF7A1F", "#FFC02E", "#A6E22E", "#2EE6A0", "#22C8F5", "#4A7DFF", "#A35BFF"], COLORS = NAMES.map(linear);        // slow is red and fast is violet, as with light
  const BEAM = 8.4, LONG = 9.2, PACE = 3.1, SLOW = 0.27, BASE = 0.98, SEAM = 200, FROM = [-3.5, -1.15], TO = [-1.05, -1.15], TIP = [-2.3, 1.05], IN = [-2.905, -0.1];     // the ways of the light, in units; PACE: units for a second of signal; SLOW: seconds of signal in a second of the figure
  const FAN = COLORS.map((_, k) => { const y = -0.2 - 0.028 * k, a = 0.06 - 0.092 * k; return { at: [TO[0] + (TIP[0] - TO[0]) * (y - TO[1]) / (TIP[1] - TO[1]), y], way: [Math.cos(a), Math.sin(a)] }; });
  const RIDE = `
    float wave(float p, float k, float s) { return texture(waves, vec2((mod(s, ${f(3200 - SEAM)}) + .5) / ${f(3201 - SEAM)}, (p * 9. + k + .5) / 36.)).r; }
    Spark place(float t, int row) {
      Spark S; float k = way.x, white = step(7.5, k), L = mix(${f(LONG)}, ${f(BEAM)}, white), run = row == 0 ? flow.x : flow.y, a = fract(way.y + run * ${f(PACE * SLOW)} / L), d = a * L;
      float s = 200. * (run * ${f(SLOW)} - (white > .5 ? d : ${f(BEAM + 1.4)} + d) / ${f(PACE)} + 20.), h = mix(wave(who.x, k, s), wave(who.y, k, s), who.z);
      float on = white > .5 ? 1. : clamp(level - k + 1., 0., 1.), front = on * L * 1.02, open = white > .5 ? 1. : smoothstep(0., 1.3, d); int i = int(min(k, 7.) + .5);
      vec2 g = white > .5 ? vec2(${f(IN[0] - BEAM)} + d, ${f(IN[1])}) : fan[i].xy + fan[i].zw * d; float crest = step(way.z, .5), u = crest > .5 ? 1. : rnd.x;
      S.p = vec3(g, ${f(BASE)} + h * open * u) + vec3(0., (rnd.y - .5) * mix(.16, .05, crest) * open, (rnd.z - .5) * .012); S.r = mix(.013, .0155, crest);
      float ends = (1. - smoothstep(.86, 1., a)) * (white > .5 ? smoothstep(0., .2, a) : 1.), lit = white > .5 ? 1. : step(d, front), shot = white > .5 || on >= 1. ? 0. : exp(-2.2 * max(front - d, 0.)) * step(d, front);
      vec3 c = white > .5 ? ice * .8 : color[i]; float b = white > .5 ? 1. : mix(.34, 1.75, use[i]);
      S.p.y *= flip; S.c = c * (mix(.1 + .34 * u * u, .95, crest) * b * lit + .035 * (1. - lit) * crest + 2.6 * shot * crest) * ends * (.65 + .7 * rnd.w); return S;
    }`;

  const DUST = `Spark place(float t, int row) { Spark S; vec3 B = vec3(26., 18., 7.); S.p = (fract(grain.xyz + vec3(.006 * t, .003 * sin(t * .2 + 6. * grain.w), .004 * t)) - vec3(.5, .55, 0.)) * B; S.r = .011; S.c = ice * (.08 + .2 * grain.w * grain.w); return S; }`;

  function prism(canvas, D, after) {
    const rand = random(23), N = 3200 - SEAM, LAST = D.limits.length - 1, tape = new Float32Array((N + 1) * 36), use = PLATFORM.map(p => D[p].error.map((e, k) => clamp(((k ? D[p].error[k - 1] : 78) - e) / 18, 0, 1)));
    PLATFORM.forEach((name, p) => {                                   // the eight parts of the signal and all of them together, as loops
      const x = Array.from(ints(D[name].raw), v => v / 100), low = D.limits.map(h => lowpass(x, h)), mean = low[0].reduce((a, b) => a + b) / x.length, part = low.map((v, k) => v.map((a, i) => a - (k ? low[k - 1][i] : mean))); part.push(low[LAST].map(a => a - mean));
      const size = Array.from(part[8], Math.abs).sort((a, b) => a - b)[Math.floor(0.985 * x.length)], soft = v => { const q = v / size; return 0.78 * (Math.abs(q) < 0.8 ? q : Math.sign(q) * (0.8 + 0.35 * Math.tanh((Math.abs(q) - 0.8) / 0.35))); };           // rare knocks are cut, or all else would look flat
      part.forEach((v, k) => { for (let i = 0; i <= N; i++) { const j = i % N, a = j < SEAM ? mix(v[N + j], v[j], j / SEAM) : v[j]; tape[(N + 1) * (9 * p + k) + i] = soft(a); } });
    });
    const A = []; for (let k = 0; k < 9; k++) for (let i = 0, n = k === 8 ? 11000 : 8600; i < n; i++) A.push(k, rand(), i % 9 < 5 ? 0 : 1, 0, rand(), rand(), rand(), rand());
    const X = { colors: NAMES, ends: FAN.map(q => [...q.at, BASE]) }; let S = { flow: 0, from: 0, to: 0, turn: 1, level: LAST }, look = { az: 0, el: 0 }, sparks = null, dust = null;
    const g = GLOW(canvas, (g, w, h) => {
      const tall = w < 1.05 * h, t = S.flow, SH = 1 / 60, sway = 0.05 * Math.sin(t * 0.21);
      const k = fit(orbit(tall ? { eye: [15.5, 7.8, 13], at: [1.6, 1.7, 0.4], room: [5.8, 10.2] } : { eye: [-0.6, -17.5, 7.4], at: [0.75, -1.5, 0.55], room: [8.3, 3.6] }, { az: look.az + sway, el: look.el + (tall ? 0 : 0.34 * clamp((1.72 - w / h) / 0.6, 0, 1)) }), w, h);          // a narrow picture is seen from higher up: more room between the ends
      if (!sparks) {
        g.table("waves", N + 1, 36, tape);
        sparks = g.sparks({ attributes: { way: 4, rnd: 4 }, data: Float32Array.from(A), place: RIDE, uniforms: { flow: "vec2", who: "vec3", level: "float", flip: "float", fan: "vec4*8", color: "vec3*8", use: "float*8", ice: "vec3" } });
        dust = g.sparks({ attributes: { grain: 4 }, data: Float32Array.from({ length: 4 * 500 }, rand), uniforms: { ice: "vec3" }, place: DUST });
      }
      g.camera({ ...k, lens: 0.008, shift: tall ? [0.05, -0.05] : [-0.1, -0.19 - 0.1 * clamp((1.8 - w / h) / 0.7, 0, 1)] }); g.begin(t); const lines = [], m = tall ? -1 : 1, corners = [FROM, TO, TIP].map(([x, y]) => [x, m * y]), TALL = 2.15;
      g.floor([1.5, -1.5], 13, times(ICE, 0.045), 1);
      // the glass: a prism that stands on the floor, and the light inside
      const glass = 0.62 + 0.06 * Math.sin(t * 0.9); corners.forEach((a, i) => {
        const b = corners[(i + 1) % 3]; g.sheet([[...a, 0], [...b, 0], [...b, TALL], [...a, TALL]], times(ICE, 0.05), 1);
        lines.push({ a: [...a, TALL], b: [...b, TALL], w: 2.2, c: times(ICE, 1.35 * glass) }, { a: [...a, 0], b: [...b, 0], w: 1.6, c: times(ICE, 0.55 * glass) }, { a: [...a, 0], b: [...a, TALL], w: 1.9, c: times(ICE, 0.45 * glass), d: times(ICE, 1.2 * glass) });
      });
      const at = (p, z = 0) => [p[0], m * p[1], BASE + z], far = (q, k) => [q.at[0] + q.way[0] * LONG * k, q.at[1] + q.way[1] * LONG * k]; FAN.forEach((q, i) => {
        const on = clamp(S.level - i + 1, 0, 1), b = mix(0.3, 1.2, mix(use[S.from][i], use[S.to][i], S.turn)); for (const z of [-0.09, 0, 0.09]) lines.push({ a: at(IN, z * 0.4), b: at(q.at, z), w: z ? 1.2 : 2, c: times(ICE, 0.35), d: times(COLORS[i], (0.1 + on) * b * (z ? 0.5 : 1)) });
        lines.push({ a: at(q.at), b: at(far(q, 0.93)), w: 1.1, c: times(COLORS[i], 0.16 + 0.3 * on), d: times(COLORS[i], 0.05 + 0.12 * on) });
      });
      lines.push({ a: at([IN[0] - BEAM, IN[1]]), b: at(IN), w: 1.1, c: [0, 0, 0], d: times(ICE, 0.5) }); g.lines(lines);
      const v = { flow: [t, t - SH], who: [S.from, S.to, S.turn], level: S.level, flip: m, fan: FAN.flatMap(q => [...q.at, ...q.way]), color: COLORS.flat(), use: use[S.to].map((u, i) => mix(use[S.from][i], u, S.turn)), ice: ICE }, every = w < 760 ? 2 : 1;
      dust.draw({ ice: ICE }, { shutter: 0 }); sparks.draw(v, { shutter: SH, every: every * 2, mirror: 0.3 }); sparks.draw(v, { shutter: SH, every }); g.end({ glow: 1.15 });
      X.ends = FAN.map(q => at(far(q, 0.95))); X.tall = tall; if (after) after(g, X);
    }, { air: times(linear("#1B2740"), 0.32) });
    if (!g) return null; return Object.assign(X, { g, draw(state, l) { S = { ...S, ...state }; if (l) look = l; g.draw(); } });
  }

  /* a signal as heights between -1 and 1: rare knocks are cut, or all else would look flat */
  const heights = (x, most = 0.985) => { const size = Array.from(x, Math.abs).sort((a, b) => a - b)[Math.floor(most * x.length)]; return v => { const q = v / size; return Math.abs(q) < 0.8 ? q : Math.sign(q) * (0.8 + 0.35 * Math.tanh((Math.abs(q) - 0.8) / 0.35)); }; };
  const loop = v => Array.from({ length: 3201 - SEAM }, (_, i) => { const N = 3200 - SEAM, j = i % N; return j < SEAM ? mix(v[N + j], v[j], j / SEAM) : v[j]; });            // the end runs into the beginning
  const MINT = linear("#58F0CE");

  // ---------- the clock ----------
  const LANES = [4.35, 2.55, 0.75], AMP = 0.56, UPS = 5;               // the heights of the three lanes; how high the waves are; units for a second
  const BEAT = `
    float read(float row, float n) { return texture(tape, vec2((mod(n, 3000.) + .5) / 3001., (row + .5) / 4.)).r; }
    float joined(float row, float r, float t) { float n = t * r, i = floor(n), k = 200. / r; return mix(read(row, i * k), read(row, (i + 1.) * k), n - i); }
    Spark place(float t, int row) {
      Spark S; float F = row == 0 ? flow.x : flow.y, kind = way.x, H = geo.x, sq = geo.y, m = geo.z, z, x, v, b = 1.; vec3 c; S.r = 0.; S.c = vec3(0.); S.p = vec3(0.);
      if (kind < 2.5) {                                                // three curves: the motion itself, and what the two clocks make of the readings
        bool top = kind > .5 && kind < 1.5; x = way.y * H; float at = F + x / (${f(UPS)} * (top ? sq : 1.)), crest = way.w, u = crest > .5 ? 1. : sqrt(rnd.x);
        v = kind < .5 ? joined(0., 200., at) : mix(joined(rows.x, rates.x, at), joined(rows.y, rates.y, at), m); z = lanes[kind < .5 ? 1 : top ? 0 : 2]; c = kind < .5 ? ice : top ? hot : mint;
        if (top) b = mix(.2, 1., 1. - smoothstep(H * sq, H * sq + .12, abs(x))); b *= kind < .5 ? .5 : 1.;
        S.p = vec3(x, (rnd.y - .5) * mix(.2, .04, crest), z + ${f(AMP)} * v * u + (rnd.z - .5) * .012); S.r = mix(.013, .0165, crest); S.c = c * mix(.05 + .2 * u * u, 1.15, crest) * b;
      } else if (kind < 5.5) {                                          // the readings
        float two = way.z, r = two < .5 ? rates.x : rates.y, w = two < .5 ? 1. - m : m, n = floor(F * r) + way.y, at = n / r; bool top = kind > 3.5 && kind < 4.5; if (w <= 0.) return S;
        x = (at - F) * ${f(UPS)} * (top ? sq : 1.); if (abs(x) > H) return S; v = read(two < .5 ? rows.x : rows.y, n * 200. / r); z = lanes[top ? 0 : kind < 3.5 ? 1 : 2]; c = kind < 3.5 ? ice : top ? hot : mint;
        if (top) b = mix(.2, 1., 1. - smoothstep(H * sq, H * sq + .12, abs(x))); S.p = vec3(x, -.04, z + ${f(AMP)} * v); S.r = top ? .021 : .021 * pow(200. / r, .42); S.c = c * (top ? 1.5 : 2.6) * b * w;
      } else {                                                         // threads of light from the readings to where each clock puts them, one for every 25th part of a second
        bool up = kind < 6.5; float at = (floor(F * 25.) + way.y) / 25., go = fract(rnd.x + t * (.1 + .07 * rnd.y)); x = (at - F) * ${f(UPS)}; if (abs(x) > H) return S;
        v = mix(joined(rows.x, rates.x, at), joined(rows.y, rates.y, at), m); float to = lanes[up ? 0 : 2] + ${f(AMP)} * v, from = lanes[1] + ${f(AMP)} * v, e = smoothstep(0., 1., go);
        S.p = vec3(mix(x, x * (up ? sq : 1.), e), 0., mix(from, to, go)); S.r = .011; S.c = mix(ice, up ? hot : mint, go) * (.32 + .5 * step(.86, rnd.z)) * smoothstep(0., .1, go) * (1. - smoothstep(.9, 1., go));
      }
      S.c *= 1. - smoothstep(H - .5, H, abs(S.p.x)) * .85; return S;
    }`;
  function clock(canvas, D, after) {
    const rand = random(31), x = Array.from(ints(D.raw), v => v / 100), tape = [], h = heights(x); for (const hz of D.hz) tape.push(...loop(lowpass(x, hz / 2)).map(h));
    const A = [], add = (n, kind, a, b, c) => { for (let i = 0; i < n; i++) A.push(kind, a(i), b(i), c(i), rand(), rand(), rand(), rand()); }, even = n => i => -1 + 2 * (i + 0.5) / n, none = () => 0;
    for (const k of [0, 1, 2]) { add(3400, k, even(3400), none, () => 1); add(3000, k, () => 2 * rand() - 1, none, none); } for (const k of [3, 4, 5]) for (const two of [0, 1]) add(402, k, i => i - 201, () => two, none); for (const k of [6, 7]) add(53 * 64, k, i => i % 53 - 26, none, none);
    const X = { left: [], right: [] }; let S = { flow: 0, from: 0, to: 0, turn: 1 }, look = { az: 0, el: 0 }, sparks = null, dust = null;
    const g = GLOW(canvas, (g, w, h) => {
      const tall = w < 1.05 * h, t = S.flow, SH = 1 / 60, H = tall ? 2.5 : 5, sq = Math.exp(mix(Math.log(D.hz[S.from] / 200), Math.log(D.hz[S.to] / 200), S.turn)), sway = 0.035 * Math.sin(t * 0.23);
      const k = fit(orbit(tall ? { eye: [-0.5, -15, 2.9], at: [0, 0, 2.55], room: [2.75, 4.7] } : { eye: [0.1, -16, 3.3], at: [0.95, 0, 2.55], room: [6.4, 3.62] }, { az: look.az + sway, el: look.el }), w, h);
      if (!sparks) {
        g.table("tape", 3001, 4, Float32Array.from(tape));
        sparks = g.sparks({ attributes: { way: 4, rnd: 4 }, data: Float32Array.from(A), place: BEAT, uniforms: { flow: "vec2", geo: "vec3", rates: "vec2", rows: "vec2", lanes: "float*3", ice: "vec3", hot: "vec3", mint: "vec3" } });
        dust = g.sparks({ attributes: { grain: 4 }, data: Float32Array.from({ length: 4 * 420 }, rand), uniforms: { ice: "vec3" }, place: DUST });
      }
      g.camera({ ...k, lens: 0.006, shift: tall ? [0, -0.12] : [0, -0.08] }); g.begin(t);
      g.lines(LANES.flatMap((z, i) => { const c = [HOT, ICE, MINT][i]; return [{ a: [-H, 0, z], b: [0, 0, z], w: 1, c: [0, 0, 0], d: times(c, 0.22) }, { a: [0, 0, z], b: [H, 0, z], w: 1, c: times(c, 0.22), d: [0, 0, 0] }]; }));
      const F = v => (v * 0.16) % 15; dust.draw({ ice: ICE }, { shutter: 0 });
      sparks.draw({ flow: [F(t), F(t)], geo: [H, sq, S.turn], rates: [D.hz[S.from], D.hz[S.to]], rows: [S.from, S.to], lanes: LANES, ice: ICE, hot: HOT, mint: MINT }, { shutter: 0 }); g.end({ glow: 1.1 });
      Object.assign(X, { tall, left: LANES.map(z => [-H, 0, z + (tall ? 0.7 : 0.62)]), below: [-H, 0, LANES[2] - 0.7], right: LANES.map(z => [H + 0.25, 0, z]) }); if (after) after(g, X);
    }, { air: times(linear("#1B2740"), 0.32) });
    if (!g) return null; return Object.assign(X, { g, draw(state, l) { S = { ...S, ...state }; if (l) look = l; g.draw(); } });
  }

  // ---------- the next piece ----------
  const SIDE = 13, WIDE = 0.86, TALL = 2.15, FOOT = 0.14, ANGLE = 0.97 / SIDE, POP = 0.36, BROAD = 1.05, AHEAD = 1.2;          // the tiles stand on a circle; the one in question is larger and comes forward
  const tile = (S, a, h) => { const q = (S + 0.62 * Math.tanh(2.6 * S)) * ANGLE, near = Math.exp(-5 * S * S), k = 1 + POP * near, wide = WIDE * (1 + BROAD * near), x = Math.sin(q), y = -Math.cos(q); return [SIDE * x + x * near * AHEAD - y * a * wide, SIDE * (1 + y) + y * near * AHEAD + x * a * wide, FOOT + h * TALL * k]; };
  const TILE = `
    vec3 tile(float S, float a, float h) { float q = (S + .62 * tanh(2.6 * S)) * ${ANGLE.toFixed(5)}, near = exp(-5. * S * S), k = 1. + ${f(POP)} * near; vec2 n = vec2(sin(q), -cos(q)); return vec3(vec2(0., ${f(SIDE)}) + n * (${f(SIDE)} + near * ${f(AHEAD)}) + vec2(-n.y, n.x) * a * ${f(WIDE)} * (1. + ${f(BROAD)} * near), ${f(FOOT)} + h * ${f(TALL)} * k); }
    float value(float kind, float j, float ch, float u) { return texture(tape, vec2((j * 10. + clamp(u * 10., .5, 9.5)) / 600., (who * 18. + kind * 6. + ch + .5) / 72.)).r; }
    vec3 line(float S, float ch, float u, float v) { return tile(S, (u - .5) * .9, 1. - (ch + .5) / 6. + v * .08); }
    float step2(float a, float b, float x) { return smoothstep(a, b, x); }
    Spark place(float t, int row) {
      Spark S; S.r = 0.; S.c = vec3(0.); S.p = vec3(0.); float kind = tag.x, slot = tag.y, ch = tag.z, u = tag.w, s = slot - slide, mid = step(abs(slot), .5), far = exp(-.16 * abs(s));
      if (kind < .5) {                                                 // the signal in the glass
        float see = way < .5 ? step(slot, -.5) : 1.; if (mid > .5) see = way > 1.5 ? 1. : max(step(u, truth * 1.02), way > .5 ? hide : 0.); if (see <= 0.) return S;
        vec3 c = mix(ice, blue, step(2.5, ch) * .55); S.p = line(s, ch, u, value(0., token + slot, ch, u)) + vec3(0., (rnd.y - .5) * .03, (rnd.z - .5) * .012); S.r = .0125; float front = way < 1.5 ? mid * exp(-30. * abs(u - truth * 1.02)) * step(truth, .99) : 0.;
        S.c = mix(c, vec3(1.), mid * .7) * (mix(.07 + .85 * far, 1.35, exp(-5. * s * s)) + 4. * front);
      } else if (kind < 1.5) {                                          // the guess: a cloud that gathers into six lines
        if (way > 1.5 || cloud <= 0.) return S; float k = ease((guess * 1.35 - .35 * rnd.x)); vec3 a = tile(s, (fract(rnd.y + .05 * sin(t * 1.3 + 9. * rnd.z)) - .5) * .92, fract(rnd.w + .03 * sin(t * 1.7 + 7. * rnd.x))), b = line(s, ch, u, value(way < .5 ? 1. : 2., token, ch, u));
        S.p = mix(a, b, k) + vec3(0., -.03, 0.); S.r = mix(.011, .015, k); S.c = mix(ice * .28, hot * 1.9, k) * cloud * (1. - slide);
      } else {                                                         // arcs from the pieces that it may see
        if (way < .5 && slot > 0.) return S; float v = u, front = arcs * 1.08; vec3 a = tile(s, 0., 1.02), b = tile(-slide, 0., 1.02); if (v > front) return S;
        S.p = mix(a, b, v) + vec3(0., 0., 4. * v * (1. - v) * (.3 + .115 * abs(slot))); float run = fract(v - t * .85 - hash(slot, 3.)); S.r = .011 + .006 * exp(-9. * run);
        S.c = mix(ice, hot, .25 * way) * (.2 + 2.6 * exp(-9. * run)) * fade * smoothstep(0., .06, v) * (.45 + .55 * far);
      }
      S.c *= veil; return S;
    }`;
  function next(canvas, D, after) {
    const rand = random(47), tape = new Float32Array(600 * 72); PLATFORM.forEach((name, p) => {
      const all = ["true", "next", "gap"].map(k => ints(D[name][k]));
      for (let c = 0; c < 6; c++) { const x = Array.from({ length: 600 }, (_, i) => all[0][6 * i + c]), m = x.reduce((a, b) => a + b) / 600, h = heights(x.map(v => v - m), 0.94); all.forEach((v, k) => { for (let i = 0; i < 600; i++) tape[600 * (18 * p + 6 * k + c) + i] = h(v[6 * i + c] - m); }); }
    });
    const A = [], put = (kind, slot, c, u) => A.push(kind, slot, c, u, rand(), rand(), rand(), rand());
    for (let s = -11; s <= 11; s++) for (let c = 0; c < 6; c++) for (let i = 0, n = Math.abs(s) < 2 ? 220 : 90; i < n; i++) put(0, s, c, (i + rand()) / n);
    for (let c = 0; c < 6; c++) for (let i = 0; i < 300; i++) put(1, 0, c, (i + rand()) / 300); for (let s = 1; s <= 10; s++) for (const q of [-s, s]) for (let i = 0; i < 260; i++) put(2, q, 0, (i + rand()) / 260);
    const X = { hold: 0 }; let S = { time: 0, way: 0, who: 0, token: 12, p: 0, veil: 1 }, look = { az: 0, el: 0 }, sparks = null, dust = null; const TOP = PLATFORM.map(n => Math.max(...D[n].speed, ...D[n].said));
    const g = GLOW(canvas, (g, w, h) => {
      const tall = w < 1.05 * h, t = S.time, p = S.p, way = S.way, slide = ramp(p, 0.84, 1), hide = 1 - ramp(p, 0, 0.12), arcs = ramp(p, 0.02, 0.34), fade = 1 - ramp(p, 0.42, 0.62), guess = ramp(p, 0.28, 0.5), truth = way > 1.5 ? 1 : ramp(p, 0.52, 0.72), cloud = way < 0.5 ? 1 : ramp(p, 0.02, 0.12), sway = 0.03 * Math.sin(t * 0.27);
      const k = fit(orbit(tall ? { eye: [0.6, -14, 4.6], at: [0, 0, 1.4], room: [2.1, 3.9] } : { eye: [1.2, -14, 4.2], at: [0.1, 0, 1.4], room: [5.6, 3] }, { az: look.az + sway, el: look.el }), w, h);
      if (!sparks) {
        g.table("tape", 600, 72, tape);
        sparks = g.sparks({ attributes: { tag: 4, rnd: 4 }, data: Float32Array.from(A), place: TILE, uniforms: { who: "float", token: "float", way: "float", slide: "float", hide: "float", truth: "float", guess: "float", cloud: "float", arcs: "float", fade: "float", veil: "float", ice: "vec3", hot: "vec3", blue: "vec3" } });
        dust = g.sparks({ attributes: { grain: 4 }, data: Float32Array.from({ length: 4 * 420 }, rand), uniforms: { ice: "vec3" }, place: DUST });
      }
      g.camera({ ...k, lens: 0.012, shift: tall ? [0, -0.11] : [0.27, -0.05] }); g.begin(t); g.floor([0, 1], 13, times(ICE, 0.04), 1); const L = [], V = S.veil;
      for (let s = -11; s <= 11; s++) {
        const q = s - slide, near = Math.exp(-5 * q * q), dim = Math.exp(-0.17 * Math.abs(q)) * V * (way < 0.5 && s > 0 ? 0.35 : 1), c = times(ICE, 0.12 * dim + 0.6 * near * V), [a, b, d, e] = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].map(([x, y]) => tile(q, x, y));
        L.push({ a, b, w: 1.2 + near, c }, { a: b, b: d, w: 1.2 + near, c, d: times(c, 1.7) }, { a: d, b: e, w: 1.2 + near, c: times(c, 1.7) }, { a: e, b: a, w: 1.2 + near, c: times(c, 1.7), d: c }); g.sheet([a, b, d, e], times(ICE, 0.011 * V * (dim + 0.6 * near)), 1);
        const j = S.token + s, F = D[PLATFORM[S.who]]; if (way > 1.5 && s <= 0 && j >= 0) {                       // the answers, as beams on the floor: orange the model, white the truth
          const grow = (s ? 1 : ramp(p, 0.34, 0.6)) * V * Math.exp(-0.1 * Math.abs(q)), foot = tile(q, 0, 0), ang = (q + 0.62 * Math.tanh(2.6 * q)) * ANGLE, n = [Math.sin(ang), -Math.cos(ang)], beam = (v, x, wide, c) => { const o = [foot[0] - n[1] * x, foot[1] + n[0] * x, 0.02], len = 1.45 * v / TOP[S.who] * (s ? 1 : ramp(p, 0.34, 0.6)); L.push({ a: o, b: [o[0] + n[0] * len, o[1] + n[1] * len, 0.02], w: wide, c: times(c, 0.25 * grow), d: times(c, 2 * grow) }); };
          beam(F.said[j], -0.12, 5, HOT); beam(F.speed[j], 0.12, 3, WHITE); if (!s) X.beams = [[F.said[j], -0.12], [F.speed[j], 0.12]].map(([v, x]) => [foot[0] - n[1] * x + n[0] * 1.45 * v / TOP[S.who], foot[1] + n[0] * x + n[1] * 1.45 * v / TOP[S.who], 0.02]);
        }
      }
      g.lines(L); dust.draw({ ice: ICE }, { shutter: 0 });
      const v = { who: S.who, token: S.token, way, slide, hide, truth, guess, cloud, arcs, fade, veil: V, ice: ICE, hot: HOT, blue: linear("#7FB0FF") }; sparks.draw(v, { shutter: 0, every: 2, mirror: 0.22 }); sparks.draw(v, { shutter: 0 }); g.end({ glow: 1.05 });
      Object.assign(X, { tall, middle: tile(-slide, 0, 0.5), foot: tile(-slide, 0, 0), side: [tile(-slide, -0.5, -0.075), tile(-slide, 0.5, -0.075)], open: (1 - guess) * cloud * (1 - slide) * +(way < 1.5), guess: guess * (1 - slide), truth: truth * (1 - slide) }); if (after) after(g, X);
    }, { air: times(linear("#1B2740"), 0.32) });
    if (!g) return null; return Object.assign(X, { g, draw(state, l) { S = { ...S, ...state }; if (l) look = l; g.draw(); } });
  }

  Object.assign(ARENA, { lowpass, prism, clock, next });
})();
