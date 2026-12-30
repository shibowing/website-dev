/* Solid bricks for the pictures of light (glow.js): rounded and glossy, with round studs, soft shadows and a floor that mirrors them. WebGL 2, no libraries.

     const g = GLOW(canvas, paint, { solid: BRICKS })
     g.begin(t); g.bodies(scene); ...; g.end()         scene: { bricks, studs, arrows, glass: lists; sun: { at, reach }: the ball that has shadows;
                                            wave: [height, strength] of a front of light that climbs through the bricks; pool: [x, y, reach, strength] of the
                                            light on the floor; mirror: how strongly the floor reflects }
     const L = BRICKS.list(most)            a list for one of these, filled anew for each picture: L.n = 0, then
     L.add(place, turn, size, round, color, { motif, shine, ink, lit, wave })
                                            place: the middle of it (of a stud and an arrow: the foot); turn: a quaternion; round: radius of the edges;
                                            color: linear light; motif: the drawing on its sides (BRICKS.MOTIF); shine: light from inside; ink: how much
                                            the drawing glows; lit: 1 in full light, 0 as dark as the night; wave: how much the front of light lights it up
     BRICKS.spin(axis, angle)               a quaternion

   Bricks, studs and arrows are solid. Glass only adds light, so that one can see what runs through it. */
window.BRICKS = (() => {
  "use strict";
  const HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;\n", PI = Math.PI, SHADOW = 2048, WORDS = 20;
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const SUN = unit([-0.42, -0.72, 0.95]);

  // ---------- the drawings on the bricks, white on nothing, 8 x 8 fields of 128 pixels; the wide ones take two ----------
  const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.stroke(); }, disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); }, ring = (c, x, y, r, a = 0, b = 2 * PI) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const plot = (c, f, a = 12, b = 116) => line(c, ...Array.from({ length: 53 }, (_, i) => { const x = a + (b - a) * i / 52; return [x, f(x)]; })), head = (c, x, y, a, s = 20) => line(c, [x - s * Math.cos(a - 0.62), y - s * Math.sin(a - 0.62)], [x, y], [x - s * Math.cos(a + 0.62), y - s * Math.sin(a + 0.62)]);
  const arrow = (c, a, b, s) => { line(c, a, b); head(c, ...b, Math.atan2(b[1] - a[1], b[0] - a[0]), s); }, word = (c, t, x, size, font = "italic 700") => { c.font = `${font} ${size}px "Times New Roman", Times, serif`; c.fillText(t, x, 66); };
  const bow = (c, a, b, y, h) => { c.beginPath(); c.moveTo(a, y); c.quadraticCurveTo((a + b) / 2, y - 2 * h, b, y); c.stroke(); };
  const SMALL = {
    filter: c => plot(c, x => 64 - 46 * Math.sin((x - 64) / 8) * Math.exp(-(((x - 64) / 22) ** 2))),
    wide: c => { for (const x of [18, 64, 110]) { line(c, [64, 26], [x, 100]); disc(c, x, 102, 11); } disc(c, 64, 26, 12); },
    vector: c => { arrow(c, [34, 94], [88, 40], 26); ring(c, 58, 70, 52, -1.25, 0.32); ring(c, 58, 70, 52, 1.9, 3.46); },
    ring: c => plot(c, x => 64 - 50 * Math.cos((x - 12) / 6.4) * Math.exp(-(x - 12) / 40)),
    bars: c => { c.lineWidth = 15; [0.5, 0.95, 0.68, 0.34, 0.55].forEach((h, i) => line(c, [20 + 22 * i, 106], [20 + 22 * i, 106 - 84 * h])); },
    bell: c => { plot(c, x => 100 - 76 * Math.exp(-(((x - 64) / 21) ** 2))); line(c, [64, 40], [64, 100]); },
    memory: c => { arrow(c, [16, 44], [110, 44], 24); arrow(c, [112, 88], [18, 88], 24); },
    attention: c => { const X = [16, 48, 80, 112]; c.lineWidth = 7; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) bow(c, X[i], X[j], 98, 12 + 18 * (j - i)); X.forEach(x => disc(c, x, 100, 10)); },
    former: c => { const X = [18, 64, 110]; c.lineWidth = 7; bow(c, X[0], X[1], 66, 24); bow(c, X[1], X[2], 66, 24); bow(c, X[0], X[2], 66, 48); X.forEach(x => disc(c, x, 68, 9)); plot(c, x => 104 - 16 * Math.sin((x - 64) / 7) * Math.exp(-(((x - 64) / 30) ** 2))); },
    ask: c => word(c, "?", 64, 118, "700"),
    knob: c => { ring(c, 64, 68, 38); line(c, [64, 68], [88, 42]); c.lineWidth = 7; for (let i = 0; i < 7; i++) { const a = PI * (0.8 + 0.2333 * i); line(c, [64 + 50 * Math.cos(a), 68 + 50 * Math.sin(a)], [64 + 57 * Math.cos(a), 68 + 57 * Math.sin(a)]); } },
    fader: c => { [[26, 78], [64, 40], [102, 62]].forEach(([x, y]) => { c.lineWidth = 7; line(c, [x, 18], [x, 110]); c.lineWidth = 17; line(c, [x - 9, y], [x + 9, y]); }); },
    frame: c => { arrow(c, [40, 92], [40, 22], 20); arrow(c, [40, 92], [112, 92], 20); arrow(c, [40, 92], [84, 48], 20); },
    down: c => { arrow(c, [64, 14], [64, 88], 28); line(c, [22, 108], [106, 108]); },
    sum: c => word(c, "Σ", 64, 112, "700"),
    aim: c => { ring(c, 64, 64, 30); for (const [a, b] of [[8, 46], [82, 120]]) { line(c, [a, 64], [b, 64]); line(c, [64, a], [64, b]); } },
    horizon: c => { ring(c, 64, 64, 46); line(c, [24, 78], [104, 50]); disc(c, 64, 64, 9); },
    scales: c => { line(c, [18, 38], [110, 38]); line(c, [64, 20], [64, 108]); line(c, [40, 108], [88, 108]); ring(c, 22, 62, 17, 0, PI); ring(c, 106, 62, 17, 0, PI); },
    out: c => { c.lineWidth = 15; arrow(c, [14, 64], [108, 64], 38); },
    size: c => { arrow(c, [64, 64], [108, 20], 28); arrow(c, [64, 64], [20, 108], 28); c.lineWidth = 8; line(c, [20, 58], [20, 20], [58, 20]); line(c, [108, 70], [108, 108], [70, 108]); },
    slow: c => plot(c, x => 64 - 34 * Math.sin((x - 12) / 104 * 2 * PI)),
    bend: c => { c.beginPath(); c.arc(20, 108, 84, -PI / 2, -0.1); c.stroke(); head(c, 104, 104, 1.45, 24); arrow(c, [84, 44], [48, 80], 22); },
    lap: c => { for (const x of [36, 64, 92]) plot(c, u => 96 - 58 * Math.max(0, Math.cos((u - x) / 24 * PI / 2)), x - 24, x + 24); },
    fast: c => { c.lineWidth = 14; line(c, [24, 28], [60, 64], [24, 100]); line(c, [68, 28], [104, 64], [68, 100]); },
    turn: c => { ring(c, 64, 64, 42, -0.6, 4.2); head(c, 64 + 42 * Math.cos(-0.6), 64 + 42 * Math.sin(-0.6), -2.3, 28); },
    rough: c => line(c, ...[64, 40, 82, 30, 70, 22, 96, 52, 104, 36, 78, 58, 66].map((y, i) => [12 + 8.7 * i, y])),
    shift: c => { line(c, [22, 20], [22, 108]); arrow(c, [40, 64], [98, 64], 26); line(c, [108, 20], [108, 108]); },
    gap: c => { plot(c, x => 64 - 26 * Math.sin((x - 10) / 8), 8, 36); plot(c, x => 64 - 26 * Math.sin((x - 10) / 8), 92, 120); c.lineWidth = 7; line(c, [44, 28], [84, 28], [84, 100], [44, 100], [44, 28]); },
    twins: c => { plot(c, x => 44 - 24 * Math.sin((x - 10) / 12)); plot(c, x => 88 - 15 * Math.sin((x - 4) / 12)); },
    back: c => { c.beginPath(); c.moveTo(22, 96); c.lineTo(74, 96); c.arc(74, 66, 30, PI / 2, -PI / 2, true); c.lineTo(30, 36); c.stroke(); head(c, 24, 36, PI, 26); },
    many: c => { ring(c, 44, 48, 28); ring(c, 84, 48, 28); ring(c, 64, 82, 28); }
  }, WIDE = { force: c => word(c, "F = m a", 128, 78), curve: c => word(c, "v = a / ω", 128, 62) }, MOTIF = {};
  Object.keys(SMALL).forEach((n, i) => { MOTIF[n] = i + 1; }); Object.keys(WIDE).forEach((n, i) => { MOTIF[n] = 40 + i; });
  let sheet = null; const drawings = () => {
    if (sheet) return sheet; sheet = Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 }); const c = sheet.getContext("2d"); Object.assign(c, { strokeStyle: "#fff", fillStyle: "#fff", lineCap: "round", lineJoin: "round", textAlign: "center", textBaseline: "middle" }); c.fillStyle = "#000"; c.fillRect(0, 0, 1024, 1024); c.fillStyle = "#fff";
    for (const [n, f] of Object.entries({ ...SMALL, ...WIDE })) { const i = MOTIF[n], wide = i >= 40; c.save(); c.translate(128 * (wide ? 2 * (i % 4) : i % 8), 128 * (wide ? 5 + ((i - 40) >> 2) : i >> 3)); c.lineWidth = 11; f(c); c.restore(); } return sheet;
  };

  // ---------- shapes ----------
  const box = k => {                                                 // each point belongs to a corner (-1 or 1, three times) and has the direction of the round surface there
    const o = [], L = [-1, 1].flatMap(s => Array.from({ length: k + 1 }, (_, i) => [s, s * Math.tan((s < 0 ? k - i : i) / k * PI / 4)]));
    for (let f = 0; f < 3; f++) for (const w of [-1, 1]) {
      const at = L.map(u => L.map(v => { const c = [0, 0, 0], d = [0, 0, 0], a = (f + 1) % 3, b = (f + 2) % 3; c[f] = d[f] = w; c[a] = u[0]; d[a] = u[1]; c[b] = v[0]; d[b] = v[1]; return [...c, ...unit(d)]; }));
      for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < L.length - 1; j++) { const q = [at[i][j], at[i + 1][j], at[i + 1][j + 1], at[i][j + 1]]; if (w < 0) q.reverse(); o.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
    } return new Float32Array(o);
  };
  const lathe = (rings, n) => {                                      // rings: [radius, height, direction outwards, direction upwards], from the foot to the top
    const o = [], at = (r, i) => { const a = 2 * PI * i / n, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(r[2], r[3]); return [r[0] * c, r[0] * s, r[1], r[2] / l * c, r[2] / l * s, r[3] / l]; };
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [at(rings[k], i), at(rings[k], i + 1), at(rings[k + 1], i + 1), at(rings[k + 1], i)]; if (rings[k][0] > 0) o.push(...a, ...b, ...c); if (rings[k + 1][0] > 0) o.push(...a, ...c, ...d); } return new Float32Array(o);
  };
  const SHAPES = { bricks: box(3), glass: box(3), studs: lathe([[0.5, 0, 1, 0], [0.5, 0.78, 1, 0], [0.46, 0.96, 0.7, 0.7], [0.4, 1, 0, 1], [0, 1, 0, 1]], 16), arrows: lathe([[0, 0, 0, -1], [0.16, 0, 0, -1], [0.16, 0, 1, 0], [0.16, 0.58, 1, 0], [0.16, 0.58, 0, -1], [0.5, 0.58, 0, -1], [0.5, 0.58, 1, 0.9], [0, 1, 1, 0.9]], 24) };

  // ---------- shaders ----------
  const SHAPE = `layout(location = 0) in vec3 a; layout(location = 1) in vec3 b; layout(location = 2) in vec4 A; layout(location = 3) in vec4 Q; layout(location = 4) in vec4 S; layout(location = 5) in vec4 C; layout(location = 6) in vec4 E;
    uniform float box; vec3 turn(vec3 v) { return v + 2. * cross(Q.xyz, cross(Q.xyz, v) + Q.w * v); } vec3 own() { return box > .5 ? a * (S.xyz * .5 - A.w) + b * A.w : a * S.xyz; }`;
  const DARK_V = HEAD + SHAPE + `uniform mat4 LP; void main() { gl_Position = LP * vec4(A.xyz + turn(own()), 1.); }`, DARK_F = HEAD + "void main() {}";
  const BODY_V = HEAD + SHAPE + `uniform mat4 VP, LP; uniform float mirror; out vec3 P, N, L, M; out vec4 D; flat out vec4 k, c, e;
    void main() { L = own(); M = box > .5 ? b : normalize(b / S.xyz); P = A.xyz + turn(L); N = turn(M); D = LP * vec4(P + N * .02, 1.); k = S; c = C; e = E; gl_Position = VP * vec4(P.xy, mirror > 0. ? -P.z : P.z, 1.); }`;
  const SHADE = `uniform sampler2DShadow dark;
    float sunny(vec4 D, int n) {                                       // how much of the sun arrives: several looks into the map of the shadows, turned from pixel to pixel
      vec3 q = D.xyz / D.w * .5 + .5; if (any(lessThan(q, vec3(.002))) || any(greaterThan(q, vec3(.998)))) return 1.; float s = 0., a = 6.283 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      for (int i = 0; i < n; i++) { float r = sqrt((float(i) + .5) / float(n)) * 3.2 / ${SHADOW}., b = a + 2.39996 * float(i); s += texture(dark, vec3(q.xy + r * vec2(cos(b), sin(b)), q.z)); } return s / float(n);
    }`;
  const BODY_F = HEAD + SHADE + `in vec3 P, N, L, M; in vec4 D; flat in vec4 k, c, e; uniform vec3 eye, sun; uniform vec2 wave; uniform float box, mirror, glass; uniform sampler2D motifs; out vec4 o;
    float lamp(vec2 p, vec2 m, vec2 h, float s) { vec2 d = abs(p - m) - h; return (1. - smoothstep(-s, s, d.x)) * (1. - smoothstep(-s, s, d.y)); }
    vec3 studio(vec3 r) {                                              // what a glossy surface sees: a wide lamp above, a tall one on each side, and the night
      vec3 s = mix(vec3(.012, .016, .028), vec3(.06, .085, .15), smoothstep(-.4, .9, r.z)); if (r.z > .02) s += vec3(1., .96, .9) * 3. * lamp(r.xy / r.z, vec2(-.5, -.6), vec2(1.1, .34), .22);
      if (r.x < -.02) s += vec3(.8, .9, 1.) * 1.7 * lamp(r.yz / -r.x, vec2(-.9, .35), vec2(.2, .9), .14); if (r.x > .02) s += vec3(.55, .72, 1.) * 1.5 * lamp(r.yz / r.x, vec2(-.4, .3), vec2(.16, .9), .14); return s;
    }
    float motif() {                                                    // the drawing, once above every stud; a wide one only once
      if (k.w < .5 || abs(M.z) > .6 || box < .5) return 0.; bool front = abs(M.y) > abs(M.x), large = k.w > 39.5; float w = front ? k.x : k.y, h = front ? -L.x * sign(M.y) : L.y * sign(M.x), i = floor(k.w + .5);
      if (large && !front) return 0.; float n = max(1., floor(w / .5 + .5)), m = max(1., floor(k.z / .44 + .4)), one = min(w, k.z) * .84; bool alone = large || glass > .5; vec2 u = glass > .5 ? vec2(h, L.z) / one + .5 : large ? vec2(h / 1.05 + .5, L.z / .5 + .5) : vec2(h * n / w + .5 * n, (L.z / k.z + .5) * m);
      if (alone && (any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.))))) return 0.; vec2 q = fract(u), s = large ? vec2(.25, .125) : vec2(.125), z = large ? vec2(2. * mod(i, 4.), 5. + floor((i - 40.) / 4.)) * .125 : vec2(mod(i, 8.), floor(i / 8.)) * .125;
      return textureGrad(motifs, z + vec2(q.x, 1. - q.y) * s, dFdx(u) * s * vec2(1., -1.), dFdy(u) * s * vec2(1., -1.)).r;
    }
    void main() {
      vec3 n = normalize(N), E = eye; if (mirror > 0.) E.z = -E.z; vec3 v = normalize(E - P), r = reflect(-v, n), x; float f = clamp(dot(n, v), 0., 1.), F = .045 + .955 * pow(1. - f, 5.), m = motif(), up = e.z * wave.y * exp(-pow((P.z - wave.x) / .4, 2.));
      float edge = box > .5 ? smoothstep(.01, .2, 1. - max(abs(M.x), max(abs(M.y), abs(M.z)))) : .35, gone = mirror > 0. ? mirror * exp(-.42 * P.z) : 1.;
      if (glass > .5) { x = c.rgb * (.028 + .55 * edge + .4 * pow(1. - f, 3.)) + studio(r) * (.1 + F) * .3 + mix(c.rgb, vec3(1.), .4) * m * e.x + c.rgb * c.w * (.3 + edge); o = vec4(x * e.y * gone * (mirror > 0. ? .3 : 1.), 0.); return; }
      float s = mirror > 0. ? sunny(D, 1) : sunny(D, 12), key = max(dot(n, sun), 0.) * s, joint = box > .5 && abs(M.z) < .7 ? smoothstep(-.01, .085, k.z * .5 - abs(L.z)) : 1.;
      vec3 air = mix(vec3(.1, .12, .17), vec3(.34, .42, .6), n.z * .5 + .5) * mix(.35, 1., joint);
      x = c.rgb * (vec3(1.32, 1.24, 1.12) * key + air + .22 * pow(1. - f, 2.)); float pale = smoothstep(.45, .7, min(c.r, min(c.g, c.b))); x = mix(x, mix(vec3(.93, .95, 1.), vec3(.06, .09, .17), pale) * (.16 + .75 * key + .8 * air), m * .82);       // printed on, under the gloss; dark on a white brick
      x += studio(r) * F * mix(.4, 1., s) + vec3(1., .95, .88) * .5 * pow(max(dot(n, normalize(sun + v)), 0.), 90.) * s;
      x += c.rgb * (c.w + 1.5 * up * (1. - .72 * pale)) + m * (1. - pale) * (c.rgb * .6 + .4) * (e.x + 2.4 * up); o = vec4(x * e.y * gone, mirror > 0. ? 0. : 1.);
    }`;
  const POOL_V = HEAD + `layout(location = 0) in vec3 a; uniform mat4 VP, LP; uniform vec4 pool; out vec2 u; out vec4 D; void main() { u = a.xy; vec4 p = vec4(pool.xy + a.xy * pool.z, 0., 1.); D = LP * p; gl_Position = VP * p; }`;
  const POOL_F = HEAD + SHADE + `in vec2 u; in vec4 D; uniform vec4 pool; out vec4 o; void main() { float r = length(u); o = vec4(vec3(.36, .5, .86) * pool.w * pow(max(0., 1. - r), 2.2) * (.25 + .75 * sunny(D, 12)), 0.); }`;

  // ---------- drawing ----------
  const make = (gl, program) => {
    const body = program(BODY_V, BODY_F), night = program(DARK_V, DARK_F), pool = program(POOL_V, POOL_F), shape = {}, own = new Map();
    for (const n in SHAPES) { shape[n] = { b: gl.createBuffer(), n: SHAPES[n].length / 6 }; gl.bindBuffer(gl.ARRAY_BUFFER, shape[n].b); gl.bufferData(gl.ARRAY_BUFFER, SHAPES[n], gl.STATIC_DRAW); }
    const flat = gl.createVertexArray(), square = gl.createBuffer(); gl.bindVertexArray(flat); gl.bindBuffer(gl.ARRAY_BUFFER, square); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    const pick = (unit, kind, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); gl.activeTexture(gl.TEXTURE0); }, motifs = gl.createTexture(), map = gl.createTexture(), far = gl.createFramebuffer();
    pick(0, gl.TEXTURE_2D, motifs); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, drawings()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    pick(0, gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, far); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let W = 1, H = 1, fine = null, color = null, depth = null;
    const lay = (name, L) => {                                       // the list goes to the graphics card
      let q = own.get(L); if (!q) {
        q = { b: gl.createBuffer(), way: gl.createVertexArray() }; own.set(L, q); gl.bindVertexArray(q.way); gl.bindBuffer(gl.ARRAY_BUFFER, shape[name].b); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, 12 * i); }
        gl.bindBuffer(gl.ARRAY_BUFFER, q.b); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 4 * WORDS, 16 * i); gl.vertexAttribDivisor(2 + i, 1); } gl.bindVertexArray(null);
      } gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.bufferData(gl.ARRAY_BUFFER, L.v.subarray(0, WORDS * L.n), gl.DYNAMIC_DRAW);
    };
    const all = (p, scene, names) => { for (const n of names) { const L = scene[n]; if (!L || !L.n) continue; gl.uniform1f(p.box, n === "bricks" || n === "glass" ? 1 : 0); gl.bindVertexArray(own.get(L).way); gl.drawArraysInstanced(gl.TRIANGLES, 0, shape[n].n, L.n); } gl.bindVertexArray(null); };
    return {
      size(w, h, d, half) {
        W = w; H = h; if (fine) { gl.deleteFramebuffer(fine); gl.deleteRenderbuffer(color); gl.deleteRenderbuffer(depth); } const kind = half ? gl.RGBA16F : gl.RGBA8, most = gl.getInternalformatParameter(gl.RENDERBUFFER, kind, gl.SAMPLES), many = Math.min(4, most && most.length ? most[0] : 0);
        fine = gl.createFramebuffer(); color = gl.createRenderbuffer(); depth = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fine);
        for (const [b, f, a] of [[color, kind, gl.COLOR_ATTACHMENT0], [depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, b); }
      },
      draw(scene, { VP, eye, to }) {
        const R = scene.sun.reach, x = unit(cross([0, 0, 1], SUN)), y = cross(SUN, x), q = scene.sun.at, s = 1 / R, z = 1 / (2.2 * R), LP = new Float32Array([x[0] * s, y[0] * s, -SUN[0] * z, 0, x[1] * s, y[1] * s, -SUN[1] * z, 0, x[2] * s, y[2] * s, -SUN[2] * z, 0, -dot(x, q) * s, -dot(y, q) * s, dot(SUN, q) * z, 1]);
        for (const n in shape) if (scene[n] && scene[n].n) lay(n, scene[n]);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); pick(8, gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, far); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); night.use(); gl.uniformMatrix4fv(night.LP, false, LP); all(night, scene, ["bricks", "studs", "arrows"]); gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fine); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pick(8, gl.TEXTURE_2D, map); pick(9, gl.TEXTURE_2D, motifs);
        const light = () => { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false); }, solid = () => { gl.disable(gl.BLEND); gl.depthMask(true); };
        body.use(); gl.uniformMatrix4fv(body.VP, false, VP); gl.uniformMatrix4fv(body.LP, false, LP); gl.uniform3fv(body.eye, eye); gl.uniform3fv(body.sun, SUN); gl.uniform2fv(body.wave, scene.wave || [0, 0]); gl.uniform1i(body.dark, 8); gl.uniform1i(body.motifs, 9);
        if (scene.mirror) { gl.uniform1f(body.mirror, scene.mirror); gl.frontFace(gl.CW); gl.uniform1f(body.glass, 0); all(body, scene, ["bricks", "studs", "arrows"]); light(); gl.uniform1f(body.glass, 1); all(body, scene, ["glass"]); solid(); gl.frontFace(gl.CCW); gl.clear(gl.DEPTH_BUFFER_BIT); }
        if (scene.pool) { light(); pool.use(); gl.uniformMatrix4fv(pool.VP, false, VP); gl.uniformMatrix4fv(pool.LP, false, LP); gl.uniform4fv(pool.pool, scene.pool); gl.uniform1i(pool.dark, 8); gl.disable(gl.CULL_FACE); gl.bindVertexArray(flat); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE); solid(); body.use(); }
        gl.uniform1f(body.mirror, 0); gl.uniform1f(body.glass, 0); all(body, scene, ["bricks", "studs", "arrows"]); light(); gl.uniform1f(body.glass, 1); all(body, scene, ["glass"]); solid(); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); pick(8, gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fine); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    };
  };
  return Object.assign(make, {
    MOTIF, spin: (a, w) => { const s = Math.sin(w / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(w / 2)]; },
    list: most => ({ n: 0, v: new Float32Array(WORDS * most), add(p, q, s, r, c, { motif = 0, shine = 0, ink = 0, lit = 1, wave = 0 } = {}) {
      if (WORDS * (this.n + 1) > this.v.length) { const v = new Float32Array(2 * this.v.length); v.set(this.v); this.v = v; }
      this.v.set([p[0], p[1], p[2], r, q[0], q[1], q[2], q[3], s[0], s[1], s[2], motif, c[0], c[1], c[2], shine, ink, lit, wave, 0], WORDS * this.n++);
    } })
  });
})();
