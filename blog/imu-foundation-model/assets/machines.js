/* Ten machines out of one box of bricks: the models of the ten awarded teams, built one after the other (glow.js, bricks.js). No libraries.

     const X = ARENA.build(canvas, data, after)      data: BLOG.build (see build.py and data/machines.json)
     X.draw({ time, clock, who, eyes, lit, own }, look)
                                                     time: seconds, for all that keeps moving; clock: for each machine how long it has been under
                                                     construction, 0: it stands in the row at the back; X.built[i]: it is complete; who: the machine on
                                                     the stage; eyes: how much the camera looks at each machine and, the last one, at the whole row;
                                                     lit: [family, how much] (practice: only the bricks that change the motion), own: [group, or 100 + practice brick, how much]: these shine, the others
                                                     step back
     X.tags, X.gates, X.names                        after each picture: where the labels belong, { p: place, on: 0 to 1 }
     X.body                                          half the width, half the depth and the height of the machine on the stage; it stands around [0, 0]
     X.hit(x, y)                                     which group of the machine on the stage is at this point of the picture (100 + i: a practice brick)
     X.view = { side, column, words, desk, row }     before the first picture: the room that the page needs, in CSS pixels: the margin and the labels on the
                                                     right; on a phone the words at the top and the controls at the bottom, for one machine and for the row

   A brick waits in its machine at the back, flies over in a bow, stays above its place for a moment, falls, and snaps on. Run backwards, the same clock
   takes the machine apart. The practice bricks are glass, and the signal runs through them into the foot of the machine: six lines of a real recording,
   which each of these bricks changes in its own way. Every point of light on the floor stands for POINT learned numbers. */
(() => {
  "use strict";
  if (!window.ARENA || !window.BRICKS) return;
  const { ICE, WHITE, times, linear, ramp, mix, clamp, orbit, random } = ARENA, { MOTIF, spin } = BRICKS, PI = Math.PI, f = v => Number.isInteger(v) ? v + "." : String(v);
  const FAMILY = ["practice", "filter", "memory", "adapt", "physics", "answer"], COLOR = ["#3CCBA4", "#2F6FE8", "#D96FD0", "#E2571E", "#F2C644", "#E6ECF7"], LIGHT = COLOR.map(linear), MINT = linear("#58F0CE");
  const KIND = ["speed", "size", "turn", "noise", "shift", "hidden", "twins", "teacher", "soup"], SIGN = ["fast", "size", "turn", "rough", "shift", "gap", "twins", "back", "many"];
  const STUD = 0.5, HIGH = 0.44, FLY = 1.25, FIRST = 0.55, DROP = 0.72, HOVER = 1.3, BACK = 15, POINT = 10000, SPREAD = 0.024;      // sizes in units; times in seconds; BACK: how far behind the row stands; SPREAD: floor for each point of light
  const PACE = 1.5, FLOW = 0.5, MID = 0.68, GLASS = [1, 1.25, 1.36], N = 128;                                                        // units for a second of signal; seconds of signal in a second of the figure; the height of the signal; a practice brick
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const turned = (q, v) => { const [x, y, z, w] = q, a = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]]; return [v[0] + 2 * (y * a[2] - z * a[1]), v[1] + 2 * (z * a[0] - x * a[2]), v[2] + 2 * (x * a[1] - y * a[0])]; };
  const NONE = [0, 0, 0, 1], add = (a, b) => a.map((v, i) => v + b[i]), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), wobble = (t, i) => 0.5 + 0.5 * Math.sin(1.05 * t + 1.7 * i);      // practice is never twice the same

  // ---------- the signal on its way through the practice bricks ----------
  const SIGNAL = `
    float read(float ch, float q) { return texture(tape, vec2((mod(q * 50., 560.) + .5) / 561., (ch + .5) / 6.)).r; }
    vec4 path(float s) { float q = clamp(s / len, 0., 1.) * ${f(N - 1)}; int i = int(min(q, ${f(N - 2)})); return mix(texelFetch(way, ivec2(i, int(who)), 0), texelFetch(way, ivec2(i + 1, int(who)), 0), q - float(i)); }
    Spark place(float t, int row) {
      Spark S; S.r = 0.; S.c = vec3(0.); S.p = vec3(0.); if (tag.w > .5) {                                  // the way back: the answers of the machine become practice
        float v = tag.x; if (back <= 0. || v > back) return S; vec3 b = path(home).xyz + vec3(0., 0., .75); float run = fract(v * 2. - t * .7 - tag.y * .37);
        S.p = mix(top, b, v) + vec3((rnd.x - .5) * .05, (rnd.y - .5) * .05, ${f(4 * 0.6)} * v * (1. - v) + (rnd.z - .5) * .05); S.r = .012 + .008 * exp(-7. * run); S.c = mint * (.12 + 2.4 * exp(-7. * run)) * veil; return S;
      }
      float s = tag.x * len, ch = tag.y, crest = tag.z, q = flow - s / ${f(PACE)}, amp = 1., ang = 0., rough = 0., lit = 1., two = 0., fresh = 0.; if (s > front) return S;
      for (int i = 0; i < 4; i++) {
        float kind = gate[i].y, a = gate[i].z, d = s - gate[i].x, k = smoothstep(-.42, .42, d) * gate[i].w; if (gate[i].w <= 0.) continue; fresh += .5 * exp(-7. * d * d) * gate[i].w;
        if (kind < .5) q -= max(d, 0.) * (a - 1.) / ${f(PACE)} * gate[i].w; else if (kind < 1.5) amp *= mix(1., a, k); else if (kind < 2.5) ang += a * k; else if (kind < 3.5) rough += k * a;
        else if (kind > 4.5 && kind < 5.5) lit *= mix(1., step(.42, hash(floor(q * 2.4), 7.)), k); else if (kind > 5.5 && kind < 6.5) two = k * (1. - smoothstep(1., 1.5, d)); else if (kind > 6.5 && kind < 7.5) fresh += .16 * k;
      }
      float w = q * 15., jag = mix(hash(floor(w), ch), hash(floor(w) + 1., ch), fract(w)) - .5, v = read(ch, q) * amp, twin = step(.5, rnd.z), up = (2.5 - ch) * .19 + .105 * v + rough * .2 * jag; vec4 c = path(s); vec2 n = vec2(-c.w, c.z); vec4 e = path(len);
      up *= mix(1., .74, two) * mix(1., .55, smoothstep(len - 1.2, len - .1, s)); if (crest < .5) up += (rnd.x - .5) * .06; float side = -sin(ang) * up + (twin - .5) * .74 * two, high = cos(ang) * up + (twin - .5) * .5 * two + two * (twin - .5) * .08 * sin(9. * q);
      S.p = vec3(c.xy + n * side, ${f(MID)} - .2 * smoothstep(len - 1.4, len - .1, s) + high); S.r = crest > .5 ? .0125 : .01;
      float head = exp(-3.5 * (front - s)) * step(front, len * .999); S.c = mix(ch < 2.5 ? ice : blue, mint, min(1., fresh)) * (crest > .5 ? .72 + .5 * rnd.w : .16) * lit * veil * smoothstep(0., 1.6, s) * (1. + 3. * head); return S;
    }`;
  const FIELD = `Spark place(float t, int row) { Spark S; S.r = 0.; S.c = vec3(0.); S.p = vec3(0.); if (number > many) return S; float r = sqrt(${f(1.35 * 1.35)} + number * ${f(SPREAD)} / 3.14159), a = 2.39996 * number; S.p = vec3(mid + r * vec2(cos(a) * stretch, sin(a)), .012); S.r = .021; S.c = ice * (.34 + .3 * exp(-3. * pow(fract(t * .11 - r * .09) * 4., 2.))) * veil * smoothstep(0., 60., many - number + 4.); return S; }`;
  const DUST = `Spark place(float t, int row) { Spark S; S.p = (fract(grain.xyz + vec3(.005 * t, .003 * sin(t * .2 + 6. * grain.w), .004 * t)) - vec3(.5, .4, 0.)) * vec3(34., 26., 10.); S.r = .012; S.c = ice * (.06 + .16 * grain.w * grain.w); return S; }`;

  function build(canvas, D, after) {
    const rand = random(61), T = D.teams.map((t, m) => {
      const W = Math.max(...t.bricks.map(b => b[0] + b[3])), top = Math.max(...t.bricks.map(b => b[2] + b[5])), n = t.bricks.length, gap = Math.min(0.34, 4.7 / (n - 1)), cell = new Map();
      const B = t.bricks.map(([x, y, z, w, d, h, motif, family, group], k) => ({ x, y, z, w, d, h, motif: MOTIF[motif], family, group, from: FIRST + k * gap, mid: [(x + w / 2 - W / 2) * STUD, (y + d / 2 - 1.5) * STUD, (z + h / 2) * HIGH], size: [w * STUD - 0.012, d * STUD - 0.012, h * HIGH - 0.008], bend: [rand() - 0.5, rand() - 0.5], studs: [] }));
      B.forEach((b, k) => { for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) cell.set([b.x + i, b.y + j, b.z].join(), k); });
      for (const b of B) for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) b.studs.push([(i + 0.5 - b.w / 2) * STUD, (j + 0.5 - b.d / 2) * STUD, cell.get([b.x + i, b.y + j, b.z + b.h].join()) ?? -1]);       // the last one: which brick lies on this stud
      const groups = Array.from({ length: Math.max(...B.map(b => b.group)) + 1 }, (_, g) => {          // the end of the line from its name: on the front, at the right end of its bricks, at half height
        const Q = B.filter(b => b.group === g), right = Math.max(...Q.map(b => b.x + b.w)), R = Q.filter(b => b.x + b.w === right), half = (Math.min(...Q.map(b => b.z)) + Math.max(...Q.map(b => b.z + b.h))) / 2, off = b => Math.max(b.z - half, half - b.z - b.h, 0), b = R.reduce((a, b) => off(b) < off(a) ? b : a);
        return { ready: Math.max(...Q.map(b => b.from)) + FLY, z: (off(b) ? b.z + b.h / 2 : half) * HIGH, x: b.mid[0] + b.w * STUD / 2 - (right < W ? 0.11 : 0), y: b.mid[1] - b.d * STUD / 2 };
      });
      return { m, B, W, tall: top * HIGH, wide: W * STUD / 2, groups, built: FIRST + (n - 1) * gap + FLY, points: Math.round(t.million * 1e6 / POINT), practice: t.practice.map((k, i) => ({ kind: KIND.indexOf(k), from: 0.3 + 0.16 * i, bend: [rand() - 0.5, rand() - 0.5] })), copies: t.copies || 0, row: [0, 0, 0], gate: [], len: 1, frame: null };
    });
    const X = { built: T.map(m => m.built), ready: T.map(m => m.groups.map(g => g.ready)), colors: COLOR, tags: [], gates: [], names: [], pitch: [], tall: false }, bricks = BRICKS.list(300), studs = BRICKS.list(1200), glass = BRICKS.list(60), arrows = BRICKS.list(4);
    let S = { time: 0, clock: T.map(() => 0), who: 0, eyes: [1, ...T.map(() => 0)], lit: [-1, 0], own: [-1, 0] }, look = { az: 0, el: 0 }, signal = null, field = null, dust = null, made = "";
    const tape = new Float32Array(561 * 6); { const raw = D.signal; for (let c = 0; c < 6; c++) { const y = Array.from({ length: 600 }, (_, i) => raw[6 * i + c]), bell = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(k => Math.exp(-k * k / 12.5)), x = y.map((_, i) => bell.reduce((a, b, k) => a + b * y[clamp(i + k - 6, 0, 599)], 0) / bell.reduce((a, b) => a + b)), m = x.reduce((a, b) => a + b) / 600, size = x.map(v => Math.abs(v - m)).sort((a, b) => a - b)[564], h = v => { const q = (v - m) / size; return Math.abs(q) < 0.8 ? q : Math.sign(q) * (0.8 + 0.35 * Math.tanh((Math.abs(q) - 0.8) / 0.35)); }; for (let i = 0; i <= 560; i++) { const j = i % 560; tape[561 * c + i] = h(j < 40 ? mix(x[560 + j], x[j], j / 40) : x[j]); } } }

    // ---------- where everything stands; it depends on the shape of the picture ----------
    const arrange = (w, h, { side, column, words, desk }) => {
      const tall = X.tall = w < 1.05 * h, way = new Float32Array(4 * N * T.length); let x = 0; const row = T.map((m, i) => { const at = x; x += STEP(m, T[i + 1]); return at; }), whole = row[T.length - 1];
      const far = 2.35 * (tall ? 22 : whole + 6.6) * h / w / Math.cos(tall ? 0.66 : 0.27); X.ahead = (m, d) => { const x = tall ? 0 : 0.4; return [x + (m.row[0] - x) * (far - d) / (far - 1), m.row[1] - d, 0]; };          // a place d in front of a machine in the row, seen straight below it
      T.forEach((m, i) => {
        m.row = tall ? [(i % 5 - 2) * 4.3, BACK + 18.5 * Math.floor(i / 5), 0] : [row[i] - whole / 2, BACK, 0];
        const n = m.practice.length; if (tall) {                       // the signal comes from the left in front of the machine, turns, and enters it from the front
          const free = h - words - desk, unit = Math.min(free / (0.9 * m.tall + 4.2), 47, 0.42 * w / m.wide / 2), V = h / unit, reach = w / unit; m.frame = { V, unit, mid: Math.max(20 + m.wide * unit, 0.27 * w), foot: h - desk - 2.95 * unit }; const y = -4.2, pitch = Math.min(1.5, (reach - 0.7) / 4.15), first = -m.frame.mid / unit + pitch * 0.62 + (4 - n) * pitch / 2; m.gate = m.practice.map((_, k) => first + k * pitch); m.line = y; m.pitch = pitch;
        } else {
          const right = w - side - column - 40, V = Math.max(7.6, (m.tall + 1.35) / 0.72, h * (1.62 * Math.max(3, n) + 0.9 + 2 * m.wide) / (right - side * 0.7)), unit = h / V, mid = right - m.wide * unit, room = (mid - side * 0.7) / unit - m.wide; m.frame = { V, unit, mid }; const pitch = clamp((room - 0.4) / 4.1, 1.28, 2.5); m.pitch = pitch; m.line = -0.1; m.gate = m.practice.map((_, k) => -m.wide - 0.4 - pitch * (n - k - 0.42));
        }
        X.pitch[i] = n > 1 ? m.pitch * m.frame.unit : 999;
        // the way of the signal as a chain of points, the same distance apart
        const P = []; if (tall) { const y = m.line, r = (-0.75 - y) / 2, end = m.gate[n - 1] + 0.8, start = -m.frame.mid / m.frame.unit - 1.5; for (let q = start; q < end; q += 0.05) P.push([q, y]); for (let a = 0; a <= 40; a++) P.push([end + r * Math.sin(PI * a / 40), y + r - r * Math.cos(PI * a / 40)]); const last = P[P.length - 1][0]; for (let q = last; q > m.wide - 0.2; q -= 0.05) P.push([q, y + 2 * r]); } else { const start = -m.frame.mid / m.frame.unit - 1.6; for (let q = start; q <= -m.wide + 0.25; q += 0.05) P.push([q, m.line]); }
        const S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); m.len = S[S.length - 1]; m.start = P[0][0];
        let k = 0; for (let q = 0; q < N; q++) { const s = m.len * q / (N - 1); while (k < S.length - 2 && S[k + 1] < s) k++; const u = clamp((s - S[k]) / (S[k + 1] - S[k] || 1), 0, 1), a = P[k], b = P[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; way.set([mix(a[0], b[0], u), mix(a[1], b[1], u), (b[0] - a[0]) / l, (b[1] - a[1]) / l], 4 * (N * i + q)); }
      });
      X.whole = whole; return way;
    };
    const STEP = (a, b) => b ? Math.max(3.1, a.wide + b.wide + 1.35) : 0;

    const g = GLOW(canvas, (g, w, h) => {
      const t = S.time, view = X.view || { side: 24, column: 300, words: 170, desk: 70, row: 150 }, key = [w, h, ...Object.values(view)].join();
      if (key !== made || !signal) {
        made = key; const way = arrange(w, h, view); g.table("tape", 561, 6, tape); g.table("way", N, T.length, way, 4, true);
        if (!signal) {
          const A = []; for (let c = 0; c < 6; c++) { for (let i = 0; i < 2200; i++) A.push((i + rand()) / 2200, c, 1, 0, rand(), rand(), rand(), rand()); for (let i = 0; i < 260; i++) A.push(rand(), c, 0, 0, rand(), rand(), rand(), rand()); } for (let i = 0; i < 700; i++) A.push((i + rand()) / 700, i % 3, 1, 1, rand(), rand(), rand(), rand());
          signal = g.sparks({ attributes: { tag: 4, rnd: 4 }, data: Float32Array.from(A), place: SIGNAL, uniforms: { gate: "vec4*4", who: "float", len: "float", flow: "float", front: "float", back: "float", home: "float", veil: "float", top: "vec3", ice: "vec3", blue: "vec3", mint: "vec3" } });
          field = g.sparks({ attributes: { number: 1 }, data: Float32Array.from({ length: 4400 }, (_, i) => i), place: FIELD, uniforms: { many: "float", stretch: "float", mid: "vec2", ice: "vec3", veil: "float" } });
          dust = g.sparks({ attributes: { grain: 4 }, data: Float32Array.from({ length: 4 * 460 }, rand), uniforms: { ice: "vec3" }, place: DUST });
        }
      }
      // the camera: a frame for each machine, one for the whole row, and glides in between
      const tall = X.tall, e = clamp(S.eyes[T.length], 0, 1), sway = 0.035 * Math.sin(t * 0.23), frames = [...T.map(m => tall ? { at: [0, 0, 0], az: -0.04, el: 0.44, V: m.frame.V, x: m.frame.mid, y: m.frame.foot } : { at: [0, 0, m.tall / 2], az: -0.13, el: 0.2, V: m.frame.V, x: m.frame.mid, y: h * 0.715 - m.tall / 2 * m.frame.unit * 0.98 }),
        tall ? { at: [0, BACK, 0], az: 0, el: 0.66, V: 22 * h / w, x: 0.5 * w, y: h - view.row - 70 } : { at: [0.4, BACK, 0], az: 0, el: 0.27, V: (X.whole + 6.6) * h / w, x: 0.5 * w, y: 0.66 * h }];
      const c = { at: [0, 0, 0], az: 0, el: 0, V: 0, x: 0, y: 0 }; frames.forEach((q, i) => { const k = S.eyes[i]; if (!k) return; q.at.forEach((v, j) => { c.at[j] += k * v; }); for (const n of ["az", "el", "V", "x", "y"]) c[n] += k * q[n]; });
      const R = 2.35 * c.V, az = -PI / 2 + c.az, eye = orbit({ at: c.at, eye: [c.at[0] + R * Math.cos(c.el) * Math.cos(az), c.at[1] + R * Math.cos(c.el) * Math.sin(az), c.at[2] + R * Math.sin(c.el)] }, { az: look.az + sway * (1 - 0.6 * e), el: look.el });
      g.camera({ ...eye, fov: 2 * Math.atan(c.V / 2 / R), lens: 0.004, shift: [2 * c.x / w - 1, 1 - 2 * c.y / h] });

      // the bricks
      bricks.n = studs.n = glass.n = arrows.n = 0; X.tags = []; X.gates = []; X.names = T.map(m => ({ p: X.ahead(m, tall ? 2.7 : 4.3), on: ramp(e, 0.8, 1) })); X.body = [T[S.who].wide, 1.5 * STUD, T[S.who].tall]; const dim = mix(0.02, 1, e), shines = (family, group, here) => { const q = [[S.lit, family], [S.own, here ? group : -2]].map(([l, v]) => l[1] > 0 ? [v === l[0], l[1]] : [true, 0]), off = Math.max(...q.map(v => v[0] ? 0 : v[1])), on = Math.max(...q.map(v => v[0] ? v[1] : 0)); return [mix(1, 0.13, off), on * (off ? 0 : 1)]; };
      const E = eye.eye, reach = (x, y) => Math.hypot(E[0] - x, E[1] - y), stand = m => mix(ramp(reach(m.row[0], m.row[1]) - reach(0, 0), 0, 6), 1, ramp(e, 0, 0.5));          // a machine of the row that would get between the eye and the stage, because the reader turns the picture, sinks to the floor: 1 to 0
      for (const m of T) {
        const C = S.clock[m.m], here = m.m === S.who, low = stand(m), open = ramp(C, 0, 0.55), state = m.B.map(b => clamp((C - b.from) / FLY, 0, 1));
        m.B.forEach((b, i) => {
          const u = state[i], A = [m.row[0] + b.mid[0], m.row[1] + b.mid[1], (b.mid[2] * (1 + 0.5 * open) + 0.2 * open) * low]; let p = A, q = NONE, light = mix(dim, 0.3, open * (1 - e)), flash = 0, high = low;
          if (u >= 1) { p = b.mid; light = high = 1; flash = 0.75 * Math.exp(-Math.max(0, C - b.from - FLY) / 0.13); }
          else if (u > 0) { const v = ramp(u, 0, DROP), n = Math.sin(PI * v), fall = u > DROP ? ((u - DROP) / (1 - DROP)) ** 2 : 0; p = blend(A, add(b.mid, [0, 0, HOVER * (1 - fall)]), v); p[2] += 2.6 * n; q = mul(spin([0, 0, 1], 2.6 * n * b.bend[0]), spin([1, 0, 0], 1.5 * n * b.bend[1])); light = mix(light, 1, ramp(v, 0, 0.6)); high = mix(low, 1, v); }
          if (high < 0.03) return;
          const [step, on] = shines(b.family, b.group, here && C > 0), c = LIGHT[b.family]; light *= step; bricks.add(p, q, [b.size[0], b.size[1], b.size[2] * high], 0.035 * high, c, { motif: b.motif, shine: flash + 0.3 * on, ink: 0.5 * on, lit: light, wave: u >= 1 ? 1 : 0 });
          for (const [x, y, over] of b.studs) { if (over >= 0 && state[over] === u && (u === 0 && !open || u === 1)) continue; studs.add(add(p, turned(q, [x, y, b.size[2] / 2 * high - 0.01])), q, [0.3, 0.3, 0.1 * high], 0, c, { shine: flash + 0.3 * on, lit: light }); }
        });
        m.practice.forEach((b, i) => {                                 // glass: at the back in a row in front of the machine, on the stage in the way of the signal
          const n = m.practice.length, u = clamp((C - b.from) / FLY, 0, 1), A = add(X.ahead(m, tall ? 2 : 3.3), [(i - (n - 1) / 2) * 0.8, 0, 0.42]), v = ramp(u, 0, DROP), up = Math.sin(PI * v), fall = u > DROP ? ((u - DROP) / (1 - DROP)) ** 2 : 0, p = u >= 1 ? [m.gate[i], m.line, GLASS[2] / 2] : blend(A, [m.gate[i], m.line, GLASS[2] / 2 + HOVER * (1 - fall)], v), s = mix(0.58 * low, 1, v); p[2] += u < 1 ? 2.2 * up : 0; if (s < 0.03) return;
          const [step, on] = shines(b.kind > 1 ? -2 : 0, 100 + i, here && C > 0), live = u >= 1 ? 0.55 + 0.35 * Math.sin(2.1 * t + 1.9 * i) : 0.2; glass.add(p, mul(spin([0, 0, 1], 2 * up * b.bend[0]), spin([1, 0, 0], up * b.bend[1])), GLASS.map(v => v * s), 0.05, LIGHT[0], { motif: MOTIF[SIGN[b.kind]], ink: 0.55 + live + 0.6 * on, shine: 0.25 * on, lit: mix(mix(0.05, 0.8, e), 1, v) * step });
          if (here) X.gates.push({ p: [m.gate[i], m.line - 0.62, 0], on: ramp(u, 0.9, 1) * (1 - e), kind: b.kind });
        });
        if (here) X.tags = m.groups.map(q => ({ p: [q.x, q.y, q.z], on: ramp(C, q.ready - 0.25, q.ready + 0.2) * (1 - ramp(e, 0, 0.3)) }));
      }
      const m = T[S.who], C = S.clock[S.who], done = C - m.built, beat = done > 0 ? done % 3.4 : 9, show = ramp(done, 0, 0.5) * (1 - e), rise = 1 + 0.02 * Math.sin(2.2 * t);
      if (show > 0) { const dir = [Math.cos(-0.32), Math.sin(-0.32), 0], len = 1.5 * show * rise; arrows.add([-dir[0] * len / 2, -dir[1] * len / 2, m.tall + 0.36], mul(spin([0, 0, 1], -0.32), spin([0, 1, 0], PI / 2)), [0.56, 0.56, len], 0, LIGHT[5], { shine: 0.25 + 1.1 * Math.exp(-(((beat - 1.55) / 0.3) ** 2)), lit: shines(5, -1, true)[0] }); }

      g.begin(t);
      g.bodies({ bricks, studs, arrows, glass, sun: { at: blend([-0.6, 0, m.tall / 2], [0, tall ? BACK + 5 : BACK, 2], e), reach: mix(Math.max(4.2, m.tall * 0.72 + 1.6), tall ? 17 : X.whole / 2 + 3, e) }, wave: [-0.3 + 1.05 * beat * (m.tall + 1) / 1.6, show], mirror: 0.2, pool: [mix(-1.5, 0, e), mix(0, BACK, e), mix(9, 26, e), mix(0.085, 0.08, e)] });
      g.floor([mix(-1, 0, e), mix(1, BACK, e)], mix(15, 30, e), times(ICE, 0.035), 1); dust.draw({ ice: ICE }, { shutter: 0 });

      // the signal, for the machine on the stage and for the one that is being taken away
      const lines = []; for (const q of T) {
        const C = S.clock[q.m]; if (C <= 0.3 || e >= 1) continue; const n = q.practice.length, front = q.len * ramp(C, 0.55, 2.1), veil = ramp(C, 0.3, 0.9) * (1 - ramp(e, 0, 0.4)) * mix(1, 0.25, Math.max(S.lit[0] > 0 ? S.lit[1] : 0, S.own[0] >= 0 ? S.own[1] : 0)), along = i => tall ? q.gate[i] - q.start : q.gate[i] - q.start, ready = i => clamp((C - q.practice[i].from - FLY) / 0.4, 0, 1);
        const gate = []; for (let i = 0; i < 4; i++) { const b = q.practice[i], w = wobble(t, i); gate.push(...(b ? [along(i), b.kind, [mix(1.05, 2, w), mix(0.62, 1.5, w), mix(-0.75, 0.75, w), 1, 1, 1, 1, 1, 1][b.kind], ready(i)] : [0, -1, 0, 0])); }
        const teach = q.practice.findIndex(b => b.kind === 7), flow = FLOW * t + 40; if (front > 0) signal.draw({ gate, who: q.m, len: q.len, flow, front, veil, back: teach < 0 ? 0 : ramp(C, q.built + 0.6, q.built + 2), home: teach < 0 ? 0 : along(teach), top: [0, 0, q.tall + 0.5], ice: ICE, blue: linear("#7FB0FF"), mint: MINT }, { shutter: 0 });
        const N0 = q.points * ramp(C, 0.4, 2.6); field.draw({ many: N0, stretch: 1, mid: [0, 0], ice: ICE, veil: 0.9 * veil }, { shutter: 0, count: Math.min(4400, Math.ceil(N0) + 1) });
        // one-second windows, as frames around the signal; behind the brick that shifts them they stand elsewhere
        const cut = q.practice.findIndex(b => b.kind === 4), squeeze = q.practice.findIndex(b => b.kind === 0); if (cut >= 0) {
          const at = along(cut), offset = 0.12 + 0.76 * wobble(0.8 * t, 5), when = s => { let v = flow - s / PACE; if (squeeze >= 0) v -= Math.max(0, s - along(squeeze)) * (gate[4 * squeeze + 2] - 1) / PACE * ready(squeeze); return v; }; let s = 0.6, v = when(s);
          for (let x = s + 0.02; x < front - 0.5; x += 0.02) { const u = when(x), moved = x > at, o = moved ? offset * ready(cut) : 0; if (Math.floor(u - o) < Math.floor(v - o) && Math.abs(x - at) > 0.56) { const c = times(moved ? MINT : ICE, (moved ? 0.75 : 0.32) * veil * ramp(x, 0.6, 2)), px = q.start + x; if (!tall || px < q.gate[n - 1] + 0.8) { const y = [q.line - 0.34, q.line + 0.34], z = [MID - 0.66, MID + 0.66], P = [[px, y[0], z[0]], [px, y[1], z[0]], [px, y[1], z[1]], [px, y[0], z[1]]]; P.forEach((a, k) => lines.push({ a, b: P[(k + 1) % 4], w: moved ? 1.8 : 1.3, c })); } } v = u; }
        }
        const soup = q.practice.findIndex(b => b.kind === 8); if (soup >= 0 && q.copies) { const go = clamp((C - q.built - 0.2) / 2.2, 0, 1), apart = 1 - ramp(go, 0.25, 1), on = ramp(go, 0, 0.12) * (1 - ramp(go, 0.86, 1)) * veil; if (on > 0) for (let j = 0; j < q.copies; j++) { const x = (j - (q.copies - 1) / 2) / Math.max(1, (q.copies - 1) / 2) * 2.1 * apart, W = q.wide, c = times(MINT, 0.4 * on), P = [[x - W, -0.75], [x + W, -0.75], [x + W, 0.75], [x - W, 0.75]]; P.forEach(([a, b], k) => { const [d, e] = P[(k + 1) % 4]; lines.push({ a: [a, b, 0.02], b: [d, e, 0.02], w: 1.2, c }, { a: [a, b, q.tall], b: [d, e, q.tall], w: 1.2, c }, { a: [a, b, 0], b: [a, b, q.tall], w: 1.2, c }); }); } }
      }
      g.lines(lines); g.end({ glow: 0.85 }); if (after) after(g, X);
    }, { air: times(linear("#1B2740"), 0.32), solid: BRICKS });
    if (!g) return null;
    // what the ray from the eye through this point of the picture meets first
    X.hit = (x, y) => {
      const m = T[S.who], C = S.clock[S.who]; if (S.eyes[S.who] < 0.9) return -1; const from = g.eye, way = g.ray(x, y).map(v => v || 1e-9); let best = 1e9, hit = -1;
      const meet = (p, size, code) => { let near = 0, far = 1e9; for (let i = 0; i < 3; i++) { const u = (p[i] - size[i] / 2 - from[i]) / way[i], v = (p[i] + size[i] / 2 - from[i]) / way[i]; near = Math.max(near, Math.min(u, v)); far = Math.min(far, Math.max(u, v)); } if (near <= far && near < best) { best = near; hit = code; } };
      for (const b of m.B) if (C >= b.from + FLY) meet(b.mid, b.size, b.group); m.practice.forEach((b, i) => { if (C >= b.from + FLY) meet([m.gate[i], m.line, GLASS[2] / 2], GLASS, 100 + i); }); return hit;
    };
    return Object.assign(X, { g, draw(state, l) { S = { ...S, ...state }; if (l) look = l; g.draw(); } });
  }
  Object.assign(ARENA, { build });
})();
