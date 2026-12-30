/* The two figures about the benchmark, drawn as light in the dark (glow.js). No libraries.

     const X = ARENA.exam(canvas, data, after)       data: clouds, lengths of the recordings, signals and paths (see build.py)
     X.draw(t, look)                                 the picture at t, 0 to X.length, in seconds; look: { az, el } the reader's turn
     after(g, t)                                     called after each picture, to put words on it

   The exam. Every spark is one moment of a recording. It arrives in a thread of light, as long as its recording; finds its place on the
   surface of a platform; is scanned; becomes a point of the signal; runs through the model; and ends on the path that the model
   answers. The robots are clouds of points on real surfaces (data/make_clouds.mjs), the signals and paths are real as well. */
window.ARENA = (() => {
  "use strict";
  const PLATFORM = ["car", "handheld", "quadruped", "aerial"], PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, ramp = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
  const linear = hex => [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), times = (c, k) => c.map(v => v * k);
  const OWN = ["#4C8DFF", "#22D3C5", "#FFB52E", "#FF5A36"].map(linear), ICE = linear("#CFE2FF"), WHITE = [1, 1, 1], HOT = linear("#FF7A3D"), COLD = linear("#3F8CFF"), GOLD = linear("#FFD9A0");
  const random = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  /* a camera that glides through its keys [time, eye, at, [half the width, half the height that must fit in at the distance of "at"]] */
  const glide = keys => t => {
    const n = keys.length; let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h, 0, 1), flat = k => [...k[1], ...k[2], ...k[3]], A = flat(a), B = flat(b), P = i ? keys[i - 1] : null, Q = i + 2 < n ? keys[i + 2] : null;
    const v = A.map((x, c) => { const m = P ? (B[c] - flat(P)[c]) / (b[0] - P[0]) : 0, k = Q ? (flat(Q)[c] - x) / (Q[0] - a[0]) : 0, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * m + (3 * u2 - 2 * u3) * B[c] + (u3 - u2) * h * k; });
    return { eye: v.slice(0, 3), at: v.slice(3, 6), room: v.slice(6) };
  };
  const fit = (k, w, h) => ({ ...k, fov: 2 * Math.atan(Math.max(k.room[1], k.room[0] * h / w) / Math.hypot(...k.eye.map((v, i) => v - k.at[i]))) });
  const orbit = (k, look) => { const d = k.eye.map((v, i) => v - k.at[i]), r = Math.hypot(...d), az = Math.atan2(d[1], d[0]) + look.az, el = clamp(Math.asin(d[2] / r) + look.el, 0.03, 1.45); return { ...k, eye: [k.at[0] + r * Math.cos(el) * Math.cos(az), k.at[1] + r * Math.cos(el) * Math.sin(az), k.at[2] + r * Math.sin(el)] }; };

  // ---------- the exam ----------
  const f = v => Number.isInteger(v) ? v + "." : String(v);           // a number for a shader
  const IN = 15, OUT = 19.6, HALF = 7.5, SPEED = 4.6, GO = 9.5, UP = 2.4, FAR = 6.5, LAYERS = 6, MID = 1.75, SIZE = [3, 2.8, 2.4, 1.8, 1, 0], SIDE = [9, 9, 8, 6, 4, 1];       // the model stands between x = IN and x = OUT; its layers: how wide, how many nodes in a row
  const drift = t => { const x = clamp((t - GO) / UP, 0, 1); return SPEED * (UP * (x ** 6 - 3 * x ** 5 + 2.5 * x ** 4) + Math.max(0, t - GO - UP)); };      // how far the signal has moved
  const SCAN = [6, 8.3];                                // the scanning plane: from, to; its place at both times
  const PLACE = `
    vec3 part(int i, vec3 p, int row, float w) { mat3x4 m = mat3x4(texelFetch(bones, ivec2(3 * i, row), 0), texelFetch(bones, ivec2(3 * i + 1, row), 0), texelFetch(bones, ivec2(3 * i + 2, row), 0)); return vec4(p, w) * m; }
    const float wide[6] = float[6](${SIZE.map(f)}), side[6] = float[6](${SIDE.map(f)});
    vec2 node(float l) { int i = int(l + .5); if (i > 4) return vec2(0.); return (floor(vec2(hash(rnd.z, l + 1.), hash(rnd.w, l + 9.)) * side[i]) / (side[i] - 1.) - .5) * wide[i]; }
    Spark place(float t, int row) {
      Spark S; int p = int(body.w + .5); float dir = 1.;
      vec3 q = part(int(bone.x), body.xyz, row, 1.), n = part(int(bone.x), skin.xyz, row, 0.); if (bone.z > 0.) q = mix(q, part(int(bone.y), body.xyz, row, 1.), bone.z);
      float c = cos(yaw[p]), s = sin(yaw[p]); mat2 R = mat2(c, s, -s, c); vec4 H = home[p]; q.xy = R * q.xy; n.xy = R * n.xy; q = q * H.w + H.xyz;
      vec3 rest = body.xyz; rest.xy = R * rest.xy; float when = scan.x + (scan.y - scan.x) * clamp((rest.x * H.w + H.x - scan.z) / (scan.w - scan.z), 0., 1.);
      if (ride > 0.) {                                                 // at the end the robots come back, small, on the paths where they really went
        vec4 K = post[p]; float a = head[p], C = cos(a), D = sin(a); q = part(int(bone.x), body.xyz, row, 1.); n = part(int(bone.x), skin.xyz, row, 0.); if (bone.z > 0.) q = mix(q, part(int(bone.y), body.xyz, row, 1.), bone.z); q.xy = mat2(C, D, -D, C) * q.xy; n.xy = mat2(C, D, -D, C) * n.xy; S.p = q * K.w + K.xyz;
        float ff = dot(n, normalize(eye - S.p)), sol = smoothstep(-.05, .35, ff); S.r = .0072; S.c = ride * sol * mix(ice, own[p], .25) * (skin.w * (.16 + .7 * max(dot(n, normalize(vec3(-.5, -.55, .8))), 0.) + .8 * pow(1. - clamp(ff, 0., 1.), 2.2)) + .7 * bone.w) * 1.7; return S;
      }
      // it arrives in a thread of light
      float u = clamp((t - thread.x) / thread.y, 0., 1.), v = 1. - u; if (u <= 0.) { S.p = q; S.r = 0.; S.c = vec3(0.); return S; }
      float far = v * v * (4. + 13. * thread.w), turn = thread.z + 2.8 * v; vec3 P = q + vec3(cos(turn) * far, sin(turn) * far * 1.5, (thread.w - .25) * far * .55), look = normalize(eye - q);
      float front = dot(n, look), solid = smoothstep(-.05, .35, front), rim = pow(1. - clamp(front, 0., 1.), 2.2), key = max(dot(n, normalize(vec3(-.5, -.55, .8))), 0.);
      float I = solid * skin.w * (.1 + .62 * key + .75 * rim) + solid * bone.w * .55; S.r = .0135; S.c = own[p] * I * 1.5 + ice * (solid * pow(key, 6.) * .35 + solid * bone.w * .14);
      float fly = smoothstep(0., .22, v); S.c = mix(S.c, own[p] * 2.2 + .12, fly) + own[p] * 3. * exp(-pow((t - thread.x - thread.y) / .16, 2.)); S.r *= 1. + .5 * fly; S.c *= smoothstep(0., .12, u);
      // the scan: from here on it has no name, only a signal
      float since = t - when, e = ease((since - .2 * rnd.z) / 1.35), x = ${f(HALF)} - ${f(2 * HALF)} * rnd.x + (row == 0 ? moved.x : moved.y), wave = texture(tape, vec2(rnd.x, (float(p) + .5) / 4.)).r, lane = lanes[p], string = floor(rnd.y * 7.) - 3.;
      vec3 G = vec3(x, string * .12, lane + wave * .46 * (1. - .05 * abs(string)));
      if (since > -.3) {
        float bend = 4. * e * (1. - e); P = mix(P, G, e) + bend * vec3(.3 * sin(9. * rnd.z + 3. * t), .9 * (rnd.w - .5), .5 * sin(7. * rnd.w + 2. * t) + .25);
        vec3 plain = ice * (.62 + 1.9 * abs(wave)) * exp(-.42 * string * string) * 1.6; S.c = mix(S.c, plain, smoothstep(0., .45, since)) + ice * 5. * exp(-pow(since / .09, 2.)); S.r = mix(S.r, .0125, e);
      }
      // through the model, from layer to layer
      float lead = pow(smoothstep(${f(IN - 2.6)}, ${f(IN)}, x), 1.4); if (lead > 0.) {
        float w = clamp((x - ${f(IN)}) / ${f(OUT - IN)} * ${f(LAYERS - 1)}, 0., ${f(LAYERS - 1)} - .001), l = floor(w), f = smoothstep(.12, .88, w - l); vec2 N = mix(node(l), node(l + 1.), f) + vec2(0., ${f(MID)});
        P.yz = mix(P.yz, N, lead); float inside = step(${f(IN)}, x); float star = step(.8, rnd.y); S.c = mix(S.c, (rnd.w > .72 ? hot * 1.7 : ice) * mix(.16, 2.4, star) * (.6 + 1.8 * exp(-10. * min(w - l, 1. - w + l))), inside); S.r = mix(S.r, .0135, inside);
        // and out, to the path that the model answers
        float o = (x - ${f(OUT)}) / ${FAR}; if (o > 0.) {
          float k = ease(o), a = 6.2832 * rnd.w; vec4 g = goal[p]; vec2 m = texture(track, vec2(rnd.x * 255. / 256. + .5 / 256., (float(p) + .5) / 4.)).xy; vec3 E = vec3(g.xy + m * g.z, .07 + .02 * sin(a) * rnd.z); E.xy += .024 * cos(a) * rnd.z * vec2(.7, .7);
          float open = .1 * k * (1. - k); P = mix(vec3(${f(OUT)}, 0., ${f(MID)}), E, k) + vec3(rnd.y - .5, sin(a), cos(a)) * open * 2.; P.z += (2.6 + .5 * float(p)) * k * (1. - k); S.c = mix(ice * .5 + own[p] * .8, own[p] * (.55 + .5 * rnd.y), smoothstep(.2, .95, o)) + own[p] * 4. * exp(-pow((o - 1.) / .13, 2.)); S.r = mix(.012, .0135, k);
        }
      }
      S.p = P; return S;
    }`;
  /* the recordings of the test arrive without a color and weave the gate; then the gate moves over the robots */
  const GATE = `
    Spark place(float t, int row) {
      Spark S; float x = row == 0 ? gate.x : gate.y, D = gate.z, H = gate.w, q = seat.x * (4. * D + 2. * H); vec3 P = q < 2. * D ? vec3(x, q - D, H) : q < 2. * D + H ? vec3(x, D, H - (q - 2. * D)) : q < 4. * D + H ? vec3(x, D - (q - 2. * D - H), .02) : vec3(x, -D, q - 4. * D - H);
      float u = clamp((t - thread.x) / thread.y, 0., 1.), v = 1. - u, far = v * v * (4. + 13. * thread.w), turn = thread.z + 2.8 * v; if (u <= 0.) { S.p = P; S.r = 0.; S.c = vec3(0.); return S; }
      S.p = P + vec3(cos(turn) * far, sin(turn) * far * 1.5, (thread.w - .25) * far * .55) + .03 * (1. - .4 * v) * vec3(sin(40. * seat.y), sin(57. * seat.y), sin(71. * seat.y));
      S.r = .0125; S.c = gone * ice * (mix(.55 + .5 * seat.y, 1.9, smoothstep(0., .22, v)) + 4. * exp(-pow((t - thread.x - thread.y) / .16, 2.))) * smoothstep(0., .12, u); return S;
    }`;
  const DUST = `Spark place(float t, int row) { Spark S; vec3 q = grain.xyz + vec3(.12 * t, .05 * sin(t * .3 + 6. * grain.w), .06 * sin(t * .23 + 9. * grain.w)); S.p = center + (fract((q * vec3(18., 16., 7.) - center) / vec3(18., 16., 7.) + .5) - .5) * vec3(18., 16., 7.); S.p.z = abs(S.p.z); S.r = .011; S.c = ice * (.1 + .22 * grain.w * grain.w); return S; }`;

  function exam(canvas, D, after) {
    const rand = random(17), N = PLATFORM.map(p => D.clouds[p].n), total = N.reduce((a, b) => a + b), A = new Float32Array(20 * total), arrived = [], first = []; let o = 0, b0 = 0;
    PLATFORM.forEach((name, p) => {
      const C = D.clouds[name], raw = bytes(C.data), I = new Uint32Array(raw.buffer), J = new Int8Array(raw.buffer), L = D.exam[name].map(v => ({ v })), parent = POSES.parent[name]; first.push(b0);
      for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
      // threads: a run of neighbors on the surface for every recording; the longer the recording, the longer the thread
      const most = Math.max(...PLATFORM.flatMap(q => D.exam[q])), least = 5, share = L.map(l => Math.sqrt(l.v)), sum = share.reduce((a, b) => a + b); let done = 0, acc = 0; L.forEach((l, i) => { acc += share[i] / sum * (C.n - least * L.length) + least; l.from = done; l.to = i === L.length - 1 ? C.n : Math.round(acc); done = l.to; l.long = 1.5 * l.v / most; l.fly = 1.5 + 0.35 * rand(); l.start = rand() ** 0.8 * (3.75 - l.fly - l.long); l.turn = 2 * PI * rand(); l.far = rand(); arrived.push([l.start + l.long + l.fly, l.v]); });
      const lo = C.lo, k = C.size / 1023; let l = 0;
      for (let i = 0; i < C.n; i++) {
        while (i >= L[l].to) l++; const w = I[2 * i], x = lo[0] + (w & 1023) * k, y = lo[1] + ((w >>> 10) & 1023) * k, z = lo[2] + ((w >>> 20) & 1023) * k, follow = (w >>> 30) / 3; let u = J[8 * i + 4] / 127, v = J[8 * i + 5] / 127; const s = 1 - Math.abs(u) - Math.abs(v); if (s < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]; const m = Math.hypot(u, v, s) || 1, b = raw[8 * i + 7] & 31, along = (i - L[l].from) / Math.max(1, L[l].to - L[l].from);
        A.set([x, y, z, p, u / m, v / m, s / m, raw[8 * i + 6] / 255, b0 + b, b0 + parent[b], follow, (raw[8 * i + 7] >> 5) / 7, L[l].start + L[l].long * along, L[l].fly, L[l].turn, L[l].far, 0, rand(), rand(), rand()], o); o += 20;
      }
      // the front of the body becomes the front of the signal
      const F = D.flow[name].size, top = Math.max(...F.map(Math.abs)), arc = [0]; for (let i = 1; i < F.length; i++) arc.push(arc[i - 1] + Math.hypot(2 * HALF / F.length, 0.46 * (F[i] - F[i - 1]) / top)); let m = 0; const even = r => { const v = r * arc.at(-1); while (m < arc.length - 2 && arc[m + 1] < v) m++; return (m + (v - arc[m]) / Math.max(1e-9, arc[m + 1] - arc[m])) / (arc.length - 1); };
      const order = Array.from({ length: C.n }, (_, i) => i), at = i => A[o - 20 * C.n + 20 * i], c = order.map(i => at(i) + 0.35 * C.size * (rand() - 0.5)); order.sort((i, j) => c[j] - c[i]); order.forEach((i, r) => { A[o - 20 * C.n + 20 * i + 16] = even((r + 0.5) / C.n); }); b0 += parent.length;
    });
    const still = PLATFORM.map(n => POSES[n](null).map(POSES.back)), bones = new Float32Array(12 * b0 * 2), tape = new Float32Array(1200 * 4), track = new Float32Array(256 * 4 * 4), center = [], reach = [];
    const curve = (P, s) => { const n = P.length / 2, f = clamp(s, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), t = f - i, q = j => { const k = clamp(i + j, 0, n - 1); return [P[2 * k], P[2 * k + 1]]; }, [a, b, c, d] = [-1, 0, 1, 2].map(q); return [0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
    PLATFORM.forEach((name, p) => {
      const F = D.flow[name], top = Math.max(...F.size.map(Math.abs)); for (let i = 0; i < 1200; i++) tape[1200 * p + i] = F.size[i] / top; const X = [...F.true, ...F.model], [x, y] = [0, 1].map(k => X.filter((_, i) => i % 2 === k)), m = [x, y].map(v => (Math.min(...v) + Math.max(...v)) / 2); center.push(m); reach.push(Math.max(...[x, y].map(v => Math.max(...v) - Math.min(...v))));
      for (let i = 0; i < 256; i++) { const a = curve(F.model, i / 255), b = curve(F.true, i / 255); track.set([a[0] - m[0], a[1] - m[1], b[0] - m[0], b[1] - m[1]], 4 * (256 * p + i)); }
    });
    const X = { length: 27.6 }; let T = 0, look = { az: 0, el: 0 };
    const lay = (w, h) => {
      const tall = w < 1.1 * h, F = tall ? 1 : 0; return { tall, home: (tall ? [[-1.4, 2.7, 0, 3.9], [1.55, 2.9, 0, 1.5], [-1.45, -2.3, 0, 3.3], [1.5, -2.2, 1, 6.8]] : [[-4.55, 0, 0, 4.3], [-1.5, 0.1, 0, 1.55], [1.65, 0, 0, 3.75], [4.9, 0, 1.3, 8.4]]), scan: tall ? [-3.2, 3.5] : [-6.6, 7.2], gate: tall ? [4.4, 3.3] : [1.9, 3.3], yaw: tall ? [-0.8, -0.9, -0.7, -0.8] : [-0.5, -0.75, -0.55, -0.75], lanes: [3.05, 2.25, 1.45, 0.65], goal: PLATFORM.map((_, i) => tall ? [30 + (i % 2 ? 1.6 : -1.6), i < 2 ? 1.75 : -1.75, 2.6 / reach[i], 0] : [30 + 3.7 * (i - 1.5), 0, 3 / reach[i], 0]),
        path: glide(tall ? [[0, [-1.6, -15.5, 6.4], [-0.1, 0, 1.2], [3.5, 4.6]], [3.4, [-0.9, -14.6, 8], [-0.1, 0, 0.9], [3.4, 4.6]], [6.2, [0.4, -14.2, 8.2], [-0.05, 0, 0.9], [3.4, 4.6]], [10, [1.2, -12.5, 4.2], [0.4, 0, 1.8], [3, 3]], [13, [12.6, -10.5, 4], [17.2, 0, 1.7], [2.9, 3]], [15.8, [15, -11, 4.2], [18, 0, 1.6], [2.9, 3]], [18.6, [29.4, -9.6, 11.2], [30, -0.1, 0.1], [3.85, 4]], [24, [29.9, -9.4, 11.1], [30, -0.1, 0.1], [3.75, 4]], [27.6, [30.4, -9.3, 11], [30, -0.1, 0.1], [3.7, 4]]]
          : [[0, [-3.4, -14.8, 2.2], [-0.1, 0, 1.5], [7.2, 3]], [3.4, [-1.9, -13.6, 3], [-0.15, 0, 1.3], [7.1, 2.6]], [6.2, [0, -13.3, 3.2], [-0.1, 0, 1.3], [7.1, 2.6]], [8.2, [0.7, -12.8, 3.2], [0.1, 0, 1.45], [6.7, 2.6]], [10.4, [2, -11.6, 3], [0.8, 0, 1.8], [6, 2.4]], [13, [12.4, -9.2, 3.6], [17.2, 0, 1.75], [4.6, 2.4]], [15.8, [15.2, -9.8, 3.8], [18.6, 0, 1.6], [4.8, 2.5]], [18.6, [29.2, -9.4, 7.4], [30, 0, 0.3], [8, 2.7]], [24, [29.9, -9.2, 7.5], [30, 0, 0.3], [7.9, 2.7]], [27.6, [30.4, -9.1, 7.5], [30, 0, 0.3], [7.8, 2.7]]]) };
    };
    const layers = SIDE.map((n, l) => Array.from({ length: n * n }, (_, j) => [IN + (OUT - IN) * l / (LAYERS - 1), n > 1 ? (Math.floor(j / n) / (n - 1) - 0.5) * SIZE[l] : 0, (n > 1 ? (j % n / (n - 1) - 0.5) * SIZE[l] : 0) + MID])), nodes = layers.flat(), any = L => L[Math.floor(rand() * L.length)];
    const links = []; for (let l = 0; l < LAYERS - 1; l++) for (let i = 0; i < [170, 160, 130, 80, 16][l]; i++) links.push([l === 4 ? layers[l][i] : any(layers[l]), any(layers[l + 1]), rand()]);
    const threads = [], most = Math.max(...PLATFORM.flatMap(q => D.exam[q])); for (let i = 0; i < D.exam.test; i++) { const long = 1.5 * D.exam.mean / most, fly = 1.5 + 0.35 * rand(), start = rand() ** 0.8 * (3.75 - fly - long), turn = 2 * PI * rand(), far = rand(), k = 34; arrived.push([start + long + fly, D.exam.mean]); for (let j = 0; j < k; j++) threads.push((i + j / k) / D.exam.test, rand(), start + long * j / k, fly, turn, far); }
    X.count = t => arrived.reduce((a, [end, v]) => end <= t ? [a[0] + 1, a[1] + v] : a, [0, 0]);                        // recordings and seconds that have found their place
    let sparks = null, dust = null, lamps = null, frame = null;
    const g = GLOW(canvas, (g, w, h) => {
      const L = lay(w, h), t = T, SH = 1 / 50, small = w < 760, k = fit(orbit(L.path(t), look), w, h), rotors = []; X.lay = L;
      if (!sparks) {
        g.table("bones", 3 * b0, 2, bones, 4, true); g.table("tape", 1200, 4, tape); g.table("track", 256, 4, track, 4);
        sparks = g.sparks({ attributes: { body: 4, skin: 4, bone: 4, thread: 4, rnd: 4 }, data: A, place: PLACE, uniforms: { home: "vec4*4", yaw: "float*4", own: "vec3*4", lanes: "float*4", goal: "vec4*4", ice: "vec3", hot: "vec3", eye: "vec3", scan: "vec4", moved: "vec2", ride: "float", post: "vec4*4", head: "float*4" } });
        dust = g.sparks({ attributes: { grain: 4 }, data: Float32Array.from({ length: 4 * 700 }, rand), place: DUST, uniforms: { ice: "vec3", center: "vec3" } });
        frame = g.sparks({ attributes: { seat: 2, thread: 4 }, data: Float32Array.from(threads), place: GATE, uniforms: { ice: "vec3", gate: "vec4", gone: "float" } });
        lamps = g.sparks({ attributes: { spot: 4 }, data: Float32Array.from(nodes.flatMap(n => [...n, rand()])), uniforms: { ice: "vec3", hot: "vec3", on: "float", busy: "float" }, place: `Spark place(float t, int row) { Spark S; S.p = spot.xyz; float l = (spot.x - ${f(IN)}) / ${f(OUT - IN)}, f = pow(.5 + .5 * sin(t * (5. + 4. * spot.w) + 40. * spot.w - 9. * l), 8.); float end = step(.999, l); S.r = .026 + .016 * f * busy + end * .07; S.c = on * (ice * .75 + (spot.w > .75 ? hot : ice) * f * busy * 4. + end * ice * (1. + 5. * busy)); return S; }` });
      }
      [t, t - SH].forEach((s, row) => { let o = 12 * b0 * row; PLATFORM.forEach((n, p) => { const lean = p === 3 ? POSES.all(POSES.rz(-L.yaw[3]), POSES.rx(0.42), POSES.rz(L.yaw[3])) : null; POSES[n](s).forEach((m, i) => { if (lean) { m = POSES.mul(lean, m); if (!row && i) rotors.push(m); } bones.set(POSES.mul(m, still[p][i]), o); o += 12; }); }); }); g.table("bones", 3 * b0, 2, bones, 4, true);
      g.camera({ ...k, lens: 0.012, shift: [0, -0.1 - (L.tall ? 0 : 0.14 * clamp((1.8 - w / h) / 0.7, 0, 1))] }); g.begin(t); const lines = [];
      const gateX = t => mix(L.scan[0], L.scan[1], clamp((t - SCAN[0]) / (SCAN[1] - SCAN[0]), 0, 1)), near = 1 - ramp(t, 9.5, 11.5), late = ramp(t, 15.2, 17.8);
      g.floor([k.at[0], 0], 13, times(ICE, 0.05), 1);
      // rings of light under the platforms, until the scan has passed them
      const ring = (x, y, r, c, from, to, w) => { const n = 72; for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; lines.push({ a: [x + r * Math.cos(a), y + r * Math.sin(a), 0.004], b: [x + r * Math.cos(b), y + r * Math.sin(b), 0.004], w, c }); } };
      if (near > 0) L.home.forEach(([x, y], p) => { const when = mix(SCAN[0], SCAN[1], (x - L.scan[0]) / (L.scan[1] - L.scan[0])), on = ramp(t, 1.2 + 0.2 * p, 3) * (1 - ramp(t, when, when + 0.5)); if (on <= 0) return; const r = L.tall ? 1.22 : 1.38, c = times(OWN[p], 0.8 * on); ring(x, y, r, c, 0, 2 * PI * on, 2); ring(x, y, r * 0.9, times(c, 0.35), 0, 2 * PI, 1); for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI + t * 0.16, q = i % 4 ? 1.05 : 1.1; lines.push({ a: [x + r * 1.03 * Math.cos(a), y + r * 1.03 * Math.sin(a), 0.004], b: [x + r * q * Math.cos(a), y + r * q * Math.sin(a), 0.004], w: 1.2, c: times(c, i % 4 ? 0.4 : 0.9) }); } g.sheet([[x - 1.7, y - 1.7, 0.002], [x + 1.7, y - 1.7, 0.002], [x + 1.7, y + 1.7, 0.002], [x - 1.7, y + 1.7, 0.002]], times(OWN[p], 0.16 * on), 1); });
      const spin = ramp(t, 2.6, 3.6) * (1 - ramp(t, SCAN[1] - 0.7, SCAN[1] - 0.2)); if (spin > 0) { const H = L.home[3], c = Math.cos(L.yaw[3]), s = Math.sin(L.yaw[3]), place = q => [(c * q[0] - s * q[1]) * H[3] + H[0], (s * q[0] + c * q[1]) * H[3] + H[1], q[2] * H[3] + H[2]]; for (const m of rotors) for (const [r, b] of [[0.0665, 1], [0.045, 0.22], [0.025, 0.12]]) for (let i = 0; i < 40; i++) { const [p, q] = [i, i + 1].map(j => place(POSES.put(m, [r * Math.cos(j * PI / 20), r * Math.sin(j * PI / 20), 0]))); lines.push({ a: p, b: q, w: r > 0.06 ? 1.7 : 1.2, c: times(OWN[3], 1.1 * b * spin) }); } }
      // the scanning plane
      const gone = 1 - ramp(t, SCAN[1] - 0.1, SCAN[1] + 0.5), woven = ramp(t, 3, 4.4) * gone, busy0 = ramp(t, SCAN[0] - 0.5, SCAN[0] + 0.1), [deep, high] = L.gate, x = gateX(t); X.gate = [x, high, woven];
      if (woven > 0) { g.sheet([[x, -deep, 0], [x, deep, 0], [x, deep, high], [x, -deep, high]], times(ICE, woven * (0.14 + 0.95 * busy0))); for (const [a, b] of [[[x, -deep, 0], [x, -deep, high]], [[x, -deep, high], [x, deep, high]], [[x, -deep, 0], [x, deep, 0]], [[x, deep, 0], [x, deep, high]]]) lines.push({ a, b, w: 2, c: times(ICE, woven * (0.35 + 1.1 * busy0)) }); }
      // the model: layers of nodes
      const net = ramp(t, 10.4, 12.2) * (1 - ramp(t, 17.6, 18.8)), busy = ramp(t, 12.1, 12.8) * (1 - ramp(t, 16.3, 17));
      if (net > 0) {
        for (const [a, b, q] of links) { const f = Math.pow(0.5 + 0.5 * Math.sin(t * 5 + 40 * q - 2.2 * (a[0] - IN)), 10); lines.push({ a, b, w: 1, c: times(ICE, net * (0.035 + 0.24 * f * busy)) }); }
        for (let l = 0; l < LAYERS; l++) { const x = IN + (OUT - IN) * l / (LAYERS - 1), e = SIZE[l] / 2 + 0.15, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => [x, y * e, z * e + MID]); C.forEach((a, i) => lines.push({ a, b: C[(i + 1) % 4], w: l ? 1 : 1.8, c: times(ICE, net * (l ? 0.2 : 0.5)) })); g.sheet(C, times(ICE, 0.012 * net), 1); }
      }
      // the answers, and the truth
      const run = clamp((t - 18.9) / 3.6, 0, 1), shown = run, ride = ramp(t, 18.3, 19.1), K = [], P0 = []; X.shown = shown; X.gap = ramp(t, 21.8, 23.2);
      if (late > 0) L.goal.forEach((G, p) => {
        const e = 1.62, c = times(ICE, 0.12 * late); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { const x = G[0] + a * e, y = G[1] + b * e; lines.push({ a: [x, y, 0], b: [x - a * 0.28, y, 0], w: 1.6, c: times(c, 3) }, { a: [x, y, 0], b: [x, y - b * 0.28, 0], w: 1.6, c: times(c, 3) }); });
        const at = (i, o, z) => { const q = clamp(i, 0, 254.999), j = Math.floor(q), v = k => track[4 * (256 * p + j) + o + k] + (track[4 * (256 * p + j) + 4 + o + k] - track[4 * (256 * p + j) + o + k]) * (q - j); return [G[0] + v(0) * G[2], G[1] + v(1) * G[2], z]; }, end = shown * 255, up = p === 3 ? 0.42 : 0;
        for (let i = 0; i < end; i += 2) { const j = Math.min(end, i + 2), h = Math.exp(-(end - i) / 16) * (1 - ramp(t, 22.4, 23)); lines.push({ a: at(i, 2, 0.1), b: at(j, 2, 0.1), w: 2.2, c: times(WHITE, 0.8 + 3 * h) }); }
        const here = at(end, 2, 0), a = at(end - 6, 2, 0), b = at(end + 6, 2, 0); K.push([here[0], here[1], 0.03 + up, [1.7, 0.56, 1.4, 3.4][p]]); P0.push(Math.atan2(b[1] - a[1], b[0] - a[0])); if (up) lines.push({ a: [here[0], here[1], 0.1], b: [here[0], here[1], up], w: 1, c: times(ICE, 0.5 * ride) });
        if (X.gap > 0) for (let i = 1; i <= 12; i++) { const q = i / 12 * 255, a = at(q, 0, 0.09), b = at(q, 2, 0.1), f = ramp(X.gap, (i - 1) / 16, (i + 3) / 16); lines.push({ a, b: b.map((v, c) => mix(a[c], v, f)), w: 3, c: times(HOT, 1.7 * f) }); }
      });
      g.lines(lines); const every = small ? 2 : 1, values = { home: L.home.flat(), yaw: L.yaw, own: OWN.flat(), lanes: L.lanes, goal: L.goal.flat(), ice: ICE, hot: HOT, eye: k.eye, scan: [...SCAN, ...L.scan], moved: [drift(t), drift(t - SH)], ride: 0, post: new Float32Array(16), head: [0, 0, 0, 0] };
      if (net > 0) lamps.draw({ ice: ICE, hot: HOT, on: net, busy }, { shutter: 0 });
      if (gone > 0) frame.draw({ ice: ICE, gate: [gateX(t), gateX(t - SH), ...L.gate], gone }, { shutter: SH });
      dust.draw({ ice: ICE, center: [k.at[0], -2, 3] }, { shutter: SH }); sparks.draw(values, { shutter: SH, every, mirror: 0.16 }); sparks.draw(values, { shutter: SH, every });
      if (ride > 0 && K.length) { const back = { ...values, ride, post: K.flat(), head: P0 }; sparks.draw(back, { shutter: 0, every: every * 2, mirror: 0.2 }); sparks.draw(back, { shutter: 0, every }); }
      g.end({ glow: 1.15, gain: ramp(t, 0, 0.4) * (1 - ramp(t, X.length - 0.8, X.length - 0.05)) }); if (after) after(g, t, X);
    }, { air: times(linear("#1B2740"), 0.32) });
    if (!g) return null; Object.assign(X, { g, draw(t, l) { T = t; if (l) look = l; g.draw(); } }); return X;
  }
  // ---------- the field: every team is a comet that flies from 100% towards 0% and stays where its score is ----------
  const LONG = 27, HALFWIDE = 6.4, away = score => LONG * (1 - score / 100);
  const COMET = `
    Spark place(float t, int row) {
      Spark S; float f = row == 0 ? front.x : front.y, l = rnd.x, past = f - seat.y, going = smoothstep(.02, -.02, past), open = clamp(3. * lit - 2. * abs(seat.x) / ${f(HALFWIDE)}, 0., 1.), flash = step(0., past) * exp(-past * 1.3), a = 6.2832 * rnd.y;
      float now = min(f, seat.y), was = min(front.z + (front.y - front.x) * float(row), seat.y), gap = min(max(now - was, 0.), 4.); vec3 c = seat.w > .5 ? hot : mix(cold, ice, .25 + .5 * going); S.p = vec3(seat.x, now, seat.z); S.p.z -= (1. - open) * .5;
      if (l < 0.) {                                                    // light that keeps running along the way of a team that has arrived
        float q = fract(-l + t * (.16 + .1 * rnd.y)), y = q * now; S.p.y = y; S.p.xz += (rnd.yz - .5) * .02; S.r = .013; S.c = open * c * (.25 + .9 * seat.w + .8 * rnd.w) * smoothstep(0., .2, q) * (1. - .8 * going) * smoothstep(0., .5, now); return S;
      }
      if (l == 0.) { S.p += vec3(cos(a), 0., sin(a)) * rnd.z * .012; S.r = (.036 + .014 * seat.w) * big; S.c = open * (c * (mix(.7 + .5 * rnd.w, 2.2, going) + 5. * flash) + going * .5); return S; }
      S.p += vec3(cos(a), 0., sin(a)) * rnd.z * (.02 + .11 * l * gap); S.p.y = now - l * gap * 1.15; S.r = .015; S.c = open * c * (going + flash) * pow(1. - l, 1.6) * 2.4 * smoothstep(0., .15, gap); return S;
    }`;
  const WIND = `Spark place(float t, int row) { Spark S; vec3 B = vec3(30., 34., 9.), q = grain.xyz * B; q.y -= row == 0 ? wind.x : wind.y; S.p = center + (fract((q - center) / B + .5) - .5) * B; S.p.z = abs(S.p.z) + .05; S.r = .012; S.c = mix(cold, ice, grain.w) * (.12 + .5 * grain.w * grain.w) * (1. + 2.5 * wind.z) * smoothstep(1.5, 6., distance(S.p, eye)); return S; }`;

  function field(canvas, D, after) {
    const rand = random(5), teams = D.teams, n = teams.length, TAIL = 46, FLOW = 16, A = [], seats = teams.map(([score, tries, won], i) => ({ x: i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * HALFWIDE / Math.ceil((n - 1) / 2) : 0, y: away(score), z: 0.3 + 0.42 * rand(), won, bright: Math.log(1 + tries) / Math.log(159) }));
    for (const q of seats) for (let j = -FLOW; j < TAIL; j++) A.push(q.x, q.y, q.z, q.won, j < 0 ? -rand() - 0.001 : j < 5 ? 0 : ((j - 4) / (TAIL - 4)) ** 1.3, rand(), Math.sqrt(rand()), q.bright);
    // where the front is, in percent, while the figure plays by itself: 60 values a second, smooth
    const KEYS = [[0, 100], [1.5, 100], [2.5, 86], [4.4, 55], [5.4, 46], [8.2, 26], [9.6, 19.5], [10.6, 16], [11.4, 12], [12.5, 0], [30, 0]], raw = Array.from({ length: 1260 }, (_, i) => { const t = i / 60; let k = 0; while (KEYS[k + 1][0] < t) k++; const [a, b] = [KEYS[k], KEYS[k + 1]]; return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])); });
    const bell = Array.from({ length: 49 }, (_, i) => Math.exp(-(((i - 24) / 11) ** 2))), all = bell.reduce((a, b) => a + b), soft = raw.map((_, i) => bell.reduce((a, b, j) => a + b * raw[clamp(i + j - 24, 0, raw.length - 1)], 0) / all), plan = t => { const q = clamp(t * 60, 0, soft.length - 1.001), i = Math.floor(q); return mix(soft[i], soft[i + 1], q - i); };
    const X = { length: 19.5, plan, seats, away }; let S = { t: 0, view: 0, front: null, was: null }, look = { az: 0, el: 0 }, comets = null, wind = null;
    const g = GLOW(canvas, (g, w, h) => {
      const tall = w < 1.05 * h, low = clamp((1.8 - w / h) / 0.7, 0, 1), own = S.front !== null, t = S.t, F = own ? S.front : plan(t), before = own ? S.was : plan(t - 0.3), SH = 1 / 45, last = own ? mix(F, before, SH / 0.3) : plan(t - SH), y = away(F), speed = (away(F) - away(last)) / SH, pass = away(D.before);
      const view = Math.max(S.view, own ? 0 : ramp(t, 11.4, 14.6)), sway = own ? 0 : Math.sin(t * 0.55) * 1.7 * (1 - 0.8 * ramp(t, 7, 9.5)), lit = own ? 1 : ramp(t, 0.1, 1.4), go = ramp(t, 0, 2.2), near = ramp(100 - F, 48, 82), Y = Math.min(y, away(19)), chase = { eye: [mix(4.5, 0, go) + sway, Y - mix(5.4, mix(8.4, 6.6, near), go), mix(1, mix(2.9, 2, near), go)], at: [sway * 0.25, Y + mix(2, 4.4, go), mix(0.7, mix(1, 1.75, near), go)], room: tall ? [mix(4.6, 3, near), 5] : [mix(mix(6.8, 9.4, go), 5.6, near), 3] };
      const over = tall ? { eye: [0.8, -9, 19], at: [0, 13.4, 0], room: [8.2, 16.4] } : { eye: [17.5, 10.2, 13], at: [0.2, LONG * 0.505, 0], room: [16.6, 5.8] }, blend = (a, b) => a.map((v, i) => mix(v, b[i], view)), arc = Math.sin(PI * view) * 3, k = fit(orbit({ eye: blend(chase.eye, over.eye).map((v, i) => v + (i === 2 ? arc : 0)), at: blend(chase.at, over.at), room: blend(chase.room, over.room) }, look), w, h);
      if (!comets) {
        comets = g.sparks({ attributes: { seat: 4, rnd: 4 }, data: Float32Array.from(A), place: COMET, uniforms: { front: "vec3", lit: "float", big: "float", ice: "vec3", cold: "vec3", hot: "vec3" } });
        wind = g.sparks({ attributes: { grain: 4 }, data: Float32Array.from({ length: 4 * 1100 }, rand), place: WIND, uniforms: { ice: "vec3", cold: "vec3", center: "vec3", eye: "vec3", wind: "vec3" } });
      }
      g.camera({ ...k, focus: mix(Math.hypot(...k.eye.map((v, i) => v - [0, y, 0.5][i])), Math.hypot(...k.eye.map((v, i) => v - k.at[i])), view), lens: mix(0.006, 0.003, view), shift: tall ? [0, mix(mix(-0.12, 0.02, near), -0.22, view)] : [mix(0.16, 0.02, view), mix(mix(-0.03, 0.13, near) - 0.12 * low, -0.16 - 0.2 * low, view)] }); g.begin(t); const lines = [], edge = HALFWIDE + 0.7;
      g.floor([0, LONG / 2], 24, times(ICE, 0.05), 1);
      // the marks on the ground, and the way of every team
      for (const v of [100, 75, 50, 25]) { const q = away(v), hit = Math.exp(-(((y - q) / 0.9) ** 2)); lines.push({ a: [-edge, q, 0.004], b: [edge, q, 0.004], w: 1.6, c: times(ICE, (v === 100 ? 0.5 : 0.2) + 1.2 * hit) }); }
      for (const x of [-edge, edge]) lines.push({ a: [x, 0, 0.004], b: [x, LONG, 0.004], w: 1.4, c: times(ICE, 0.22) });
      for (const q of seats) { const e = Math.min(y, q.y); if (e > 0.02) lines.push({ a: [q.x, 0, q.z], b: [q.x, e, q.z], w: q.won ? 1.8 : 1.2, c: times(q.won ? HOT : COLD, 0.02), d: times(q.won ? HOT : COLD, (q.won ? 0.95 : 0.34 + 0.3 * q.bright) * lit) }); }
      // the front: a line of light that every team still in the race keeps up with
      const alive = own ? 1 : ramp(t, 1, 1.8) * (1 - ramp(t, 12.6, 13.4)); if (alive > 0) { lines.push({ a: [-edge, y, 0.01], b: [edge, y, 0.01], w: 2.6, c: times(ICE, 1.5 * alive) }); if (own) g.sheet([[-edge, y, 0], [edge, y, 0], [edge, y, 1.5], [-edge, y, 1.5]], times(ICE, 0.35)); }
      // the gate: our earlier model
      const hit = Math.exp(-(((y - pass) / 1.2) ** 2)), top = tall ? 3.4 : 4.4, G = [[-edge, 0], [-edge, top], [edge, top], [edge, 0]]; for (const [o, c] of [[0, 0.9], [0.22, 0.25], [0.44, 0.12]]) G.slice(1).forEach((b, i) => lines.push({ a: [G[i][0], pass + o, G[i][1]], b: [b[0], pass + o, b[1]], w: o ? 1.4 : 2.6, c: times(WHITE, c + 3.5 * hit * c) }));
      for (let i = 0; i <= 28; i++) { const x = mix(-edge, edge, i / 28); lines.push({ a: [x, pass, top], b: [x, pass, top - (i % 7 ? 0.14 : 0.3)], w: 1.3, c: times(WHITE, 0.45 + 2 * hit) }); } lines.push({ a: [-edge, pass, 0.01], b: [edge, pass, 0.01], w: 2, c: times(WHITE, 0.6 + 3 * hit) });
      // the goal, which nobody has reached, and the way that is left
      const best = away(teams[0][0]), done = own ? ramp(100 - F, 84, 100) : ramp(t, 10.8, 12.4), R = 1.85, beat = 0.75 + 0.25 * Math.sin(t * 2.2), round = (r, a) => [r * Math.cos(a), LONG, R + 0.25 + r * Math.sin(a)];
      for (const [r, c, w] of [[R, 2, 3], [R * 0.93, 0.5, 1.2], [R * 0.7, 0.16, 1.2]]) for (let i = 0; i < 80; i++) lines.push({ a: round(r, i * PI / 40), b: round(r, (i + 1) * PI / 40), w, c: times(GOLD, c * beat * (1 + 1.5 * done)) });
      for (let i = 0; i < 72; i++) { const a = i * PI / 36 + t * 0.12, q = i % 6 ? 1.09 : 1.17; lines.push({ a: round(R * 1.05, a), b: round(R * q, a), w: 1.3, c: times(GOLD, i % 6 ? 0.45 : 1) }); } for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) { const a = i * 2 * PI / 3 - t * 0.5 + j * 0.045; lines.push({ a: round(R * 0.82, a), b: round(R * 0.82, a + 0.045), w: 2.4, c: times(GOLD, 0.8 * j / 14) }); }
      for (let i = 0; i < 14; i++) { const a = mix(best + 0.5, LONG, i / 14), f = clamp(done * 14 - i, 0, 1), run = 0.5 + 0.5 * Math.sin(t * 3 - i * 0.8); if (f > 0) lines.push({ a: [0, a, seats[0].z], b: [0, a + 0.13, seats[0].z], w: 2.4, c: times(HOT, f * (0.6 + 1.1 * run)) }); }
      g.lines(lines); const blow = away(own ? F : plan(t)) * 0.9 + t * 0.25;
      wind.draw({ ice: ICE, eye: k.eye, center: [k.at[0], k.at[1], 2.4], cold: COLD, wind: [blow, blow - (own ? 0.01 : Math.abs(speed) * 0.3 * (1 - view)), own ? 0 : Math.min(1.5, Math.abs(speed) * 0.2) * (1 - view)] }, { shutter: SH });
      const values = { front: [y, away(last), away(before)], lit, big: 1 + 0.9 * view, ice: ICE, cold: COLD, hot: HOT }; comets.draw(values, { shutter: SH, mirror: 0.22 }); comets.draw(values, { shutter: SH });
      g.end({ glow: 1.1, gain: own ? 1 : ramp(t, 0, 0.5) * (1 - ramp(t, X.length - 0.8, X.length - 0.05)) }); X.now = F; X.view = view; X.edge = edge; X.top = top; X.goal = [0, LONG, 2 * R + 0.65]; X.ring = [[-1.12 * R, LONG, R + 0.25], [0, LONG, R + 0.25], [0, LONG, 0.2 * R + 0.25]]; if (after) after(g, F, X, view, own);
    }, { air: times(linear("#1B2740"), 0.32) });
    if (!g) return null; Object.assign(X, { g, draw(state, l) { S = { front: null, was: null, view: 0, ...S, ...state }; if (l) look = l; g.draw(); } }); return X;
  }
  return { exam, field, PLATFORM, OWN, times, linear, ramp, mix, clamp, glide, orbit, random, ICE, HOT, WHITE };
})();
