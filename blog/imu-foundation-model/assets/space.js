/* Beads, lines and soft shadows on a floor, drawn with WebGL 2. No libraries.

     const s = SPACE(canvas, paint)         s is null where WebGL 2 is missing; paint(s, w, h) is called when the canvas changes size
     s.camera({ at, dist, az, el, fov })    z is up; az and el in radians; free: the part of the width, on the right, that stays
                                            free for text: the scene moves to the left, and everything fades out before that part
     s.begin(); s.load(n, get)              the beads of this picture, then in this order what is wanted of them:
     s.shade(dark); s.stems(width, alpha); s.beads()       shadows on the floor z = 0, a stem from the floor to each bead, the beads
     s.lines(L, round)                      lines, at any place in that order; round: shaded like tubes
     s.mesh(name, v)                        a solid body: triangles, 7 numbers for each corner: place, direction of the surface,
                                            number of the color
     s.solids(L, how)                       bodies, [{ mesh: name, m: 4 x 4 matrix, column by column, alpha }]; how: { c: colors,
                                            one after the other, shadow: how dark, soft: drawn in how many layers, ghost: the color of a
                                            pale double that is only seen where no other body is }; needs a canvas with data-smooth
     s.blocks(n, get, { shadow, soft })     upright blocks, all in one go; get(i, v) fills v = [x, y, height of the foot, side, height, red,
                                            green, blue]; shadow and soft as for s.solids(); needs a canvas with data-smooth
     s.deep(on)                             lines that follow disappear behind the bodies and blocks
     s.at([x, y, z])                        where a point is on the canvas, in CSS pixels

   get(i, v) fills v = [x, y, z, radius, red, green, blue, alpha] of bead i, colors 0..1. Beads are sorted, so the edges stay smooth.
   A line is { p: [x, y, z, ...], w: width in CSS pixels, c: [r, g, b, a] }; w and c may be functions of the number of the point
   (a line that gets thinner towards its end, drawn round, is a cone). */
window.SPACE = (() => {
  "use strict";
  const HEAD = "#version 300 es\nprecision highp float;\n";
  const BEAD_V = HEAD + `layout(location = 0) in vec2 q; layout(location = 1) in vec4 b; layout(location = 2) in vec4 c;
    uniform mat4 view, proj; uniform vec2 px, fade; uniform float shade; out vec2 u; out vec4 k; flat out float r;
    void main() {
      vec4 e = view * vec4(shade > 0. ? vec3(b.xy + b.z * vec2(.22, -.16), 0.) : b.xyz, 1.); k = c;
      if (shade > 0.) { float s = b.w * 1.25 + b.z * .3; r = 1e3; u = q; vec4 f = view * vec4(b.xy + b.z * vec2(.22, -.16) + q * s, 0., 1.); gl_Position = proj * f; k.a *= b.w * b.w / (s * s) * (1. - smoothstep(fade.x, fade.y, gl_Position.x / gl_Position.w)); return; }
      float s = b.w * proj[1][1] / -e.z * px.y * .5; r = max(s, .8); k.a *= min(1., s / .8); float m = r + 1.;                      // m: radius in pixels, with a rim for the smooth edge
      gl_Position = proj * e; k.a *= 1. - smoothstep(fade.x, fade.y, gl_Position.x / gl_Position.w); gl_Position.xy += q * m / (px * .5) * gl_Position.w; u = q * m / r;
    }`;
  const BEAD_F = HEAD + `in vec2 u; in vec4 k; flat in float r; uniform float shade; out vec4 o;
    void main() {
      float d = length(u);
      if (shade > 0.) { float a = 1. - smoothstep(0., 1., d); o = vec4(vec3(.26, .2, .15), 1.) * k.a * a * a * shade; return; }
      float a = clamp((1. - d) * r + .5, 0., 1.); if (a <= 0.) discard;
      vec3 n = vec3(u, sqrt(max(0., 1. - d * d)));
      float light = dot(n, normalize(vec3(-.42, .62, .66))), sky = .5 + .5 * n.y, spec = pow(max(dot(n, normalize(vec3(-.3, .5, .85))), 0.), 38.);
      vec3 c = k.rgb * (.56 + .3 * sky + .34 * max(light, 0.)) + vec3(.5) * spec * smoothstep(2., 6., r); c = mix(c, k.rgb, .3 * smoothstep(3., 1., r));
      o = vec4(min(c, 1.), 1.) * a * k.a;
    }`;
  const STEM_V = HEAD + `layout(location = 0) in vec2 q; layout(location = 1) in vec4 b; layout(location = 2) in vec4 c;
    uniform mat4 view, proj; uniform vec2 px, fade; uniform float width, alpha; out vec4 k; out float v, h;
    void main() {
      vec4 A = proj * view * vec4(b.xy, 0., 1.), B = proj * view * vec4(b.xyz, 1.); vec2 e = (B.xy / B.w - A.xy / A.w) * px, d = length(e) > 1e-3 ? normalize(e) : vec2(0., 1.);
      h = width * .5; v = q.x * (h + 1.); vec4 C = q.y < 0. ? A : B; C.xy += vec2(-d.y, d.x) * v / (px * .5) * C.w; gl_Position = C; k = vec4(c.rgb, b.z > .004 ? c.a * alpha * (q.y < 0. ? .35 : 1.) * (1. - smoothstep(fade.x, fade.y, C.x / C.w)) : 0.);
    }`;
  const LINE_V = HEAD + `layout(location = 0) in vec2 q; layout(location = 1) in vec4 p0; layout(location = 2) in vec4 p1; layout(location = 3) in vec4 p2; layout(location = 4) in vec4 p3; layout(location = 5) in vec4 c1; layout(location = 6) in vec4 c2;
    uniform mat4 view, proj; uniform vec2 px, fade; uniform float near; out vec4 k; out float v, h;
    vec4 clip(vec3 p) { vec4 e = view * vec4(p, 1.); e.z = min(e.z, -near); return proj * e; }
    vec2 flat2(vec4 c) { return c.xy / c.w * px * .5; }
    void main() {
      if (p1.w <= 0. || p2.w <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }                                                    // width 0 separates two lines
      vec4 A = clip(p1.xyz), B = clip(p2.xyz); vec2 a = flat2(A), b = flat2(B), d = b - a; d = length(d) > 1e-4 ? normalize(d) : vec2(1., 0.);
      vec2 e = d; bool first = q.x < .5;
      if (first && p0.w > 0.) { vec2 z = a - flat2(clip(p0.xyz)); if (length(z) > 1e-3) e = normalize(z); }
      if (!first && p3.w > 0.) { vec2 z = flat2(clip(p3.xyz)) - b; if (length(z) > 1e-3) e = normalize(z); }
      vec2 m = normalize(d + e + 1e-5), n = vec2(-m.y, m.x); float w = (first ? p1.w : p2.w) * .5, s = min(1. / max(dot(n, vec2(-d.y, d.x)), .5), 1.6);
      h = w; v = q.y * (w + 1.); vec4 C = first ? A : B; C.xy += n * v * s / (px * .5) * C.w; gl_Position = C; k = first ? c1 : c2; k.a *= 1. - smoothstep(fade.x, fade.y, C.x / C.w);
    }`;
  const LINE_F = HEAD + `in vec4 k; in float v, h; uniform float tube; out vec4 o;
    void main() {
      float a = clamp(h + .5 - abs(v), 0., 1.) * min(1., h * 2.) * k.a, t = clamp(v / max(h, .5), -1., 1.), n = sqrt(1. - t * t);
      o = vec4(min(k.rgb * mix(1., .58 + .5 * n, tube) + tube * .3 * pow(max(n * .9 + t * .35, 0.), 24.) * smoothstep(1., 3., h), 1.), 1.) * a;
    }`;

  const BODY_V = HEAD + `layout(location = 0) in vec3 p; layout(location = 1) in vec3 q; layout(location = 2) in float i;
    uniform mat4 view, proj, m; uniform vec2 slant; uniform float flat_; out vec3 n, e; flat out int k;
    void main() { vec4 w = m * vec4(p, 1.); if (flat_ > 0.) { w.xy += max(w.z, 0.) * slant; w.z = 0.; } vec4 c = view * w; n = mat3(view) * mat3(m) * q; e = -c.xyz; k = int(i + .5); gl_Position = proj * c; }`;
  const BODY_F = HEAD + `in vec3 n, e; flat in int k; uniform vec3 colors[8]; uniform vec4 plain; uniform float alpha; out vec4 o;
    void main() {
      if (plain.a > 0.) { o = vec4(plain.rgb, 1.) * plain.a; return; }
      vec3 N = normalize(n), E = normalize(e), H = normalize(normalize(vec3(-.42, .62, .66)) + E);
      float light = max(dot(N, normalize(vec3(-.42, .62, .66))), 0.), spec = pow(max(dot(N, H), 0.), 60.), rim = pow(1. - max(dot(N, E), 0.), 3.);
      vec3 c = colors[k] * (.5 + .2 * N.y + .52 * light) + spec * .28 + rim * .05; o = vec4(min(c, 1.), 1.) * alpha;
    }`;

  const BLOCK_V = HEAD + `layout(location = 0) in vec3 p; layout(location = 1) in vec3 q; layout(location = 2) in vec4 b; layout(location = 3) in vec4 c;
    uniform mat4 view, proj; uniform vec2 slant; uniform float flat_; out vec3 n, e, k; out float up;
    void main() {
      vec4 w = vec4(b.xy + p.xy * b.w, b.z + (p.z + .5) * c.x, 1.); up = (p.z + .5) * c.x / b.w; if (flat_ > 0.) { w.xy += max(w.z, 0.) * slant; w.z = 0.; }
      vec4 x = view * w; n = mat3(view) * q; e = -x.xyz; k = c.yzw; gl_Position = c.x > 0. ? proj * x : vec4(2., 2., 2., 1.);
    }`;
  const BLOCK_F = HEAD + `in vec3 n, e, k; in float up; uniform vec4 plain; out vec4 o;
    void main() {
      if (plain.a > 0.) { o = vec4(plain.rgb, 1.) * plain.a; return; }
      vec3 N = normalize(n), H = normalize(normalize(vec3(-.42, .62, .66)) + normalize(e)); float light = max(dot(N, normalize(vec3(-.42, .62, .66))), 0.), spec = pow(max(dot(N, H), 0.), 40.);
      o = vec4(min(k * (.52 + .2 * N.y + .5 * light) * mix(.8, 1., smoothstep(0., 1.6, up)) + spec * .12, 1.), 1.);
    }`;

  return function (canvas, paint) {
    const smooth = canvas.hasAttribute("data-smooth"), gl = canvas.getContext("webgl2", { alpha: true, antialias: smooth, stencil: smooth, premultipliedAlpha: true }); if (gl) canvas.lent = gl.getExtension("WEBGL_lose_context");          // see "phones" in blog.js
    if (!gl) return null;
    const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); return new Proxy({}, { get: (o, n) => n === "use" ? () => gl.useProgram(p) : o[n] || (o[n] = gl.getUniformLocation(p, n)) }); };
    const bodies = {};
    let bead, line, stem, body, block, cube, quad, store, pearls, count = 0, w = 0, h = 0, d = 1, V, P, near = .1, edge = [2, 3], bin = new Float32Array(0), sorted = new Float32Array(0), lost = false;
    const setup = () => {
      bead = program(BEAD_V, BEAD_F); line = program(LINE_V, LINE_F); stem = program(STEM_V, LINE_F); quad = gl.createBuffer(); store = gl.createBuffer(); pearls = gl.createBuffer(); gl.bindVertexArray(gl.createVertexArray());
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1, 0, -1, 0, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      body = block = null; for (const b in bodies) bodies[b].buffer = null;
      gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
    };
    setup();
    const attribute = (i, size, stride, offset) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4); gl.vertexAttribDivisor(i, 1); };
    const shared = p => { p.use(); gl.uniformMatrix4fv(p.view, false, V); gl.uniformMatrix4fv(p.proj, false, P); gl.uniform2f(p.px, canvas.width, canvas.height); gl.uniform2f(p.fade, ...edge); };
    const room = n => { if (bin.length < n) { bin = new Float32Array(Math.ceil(n * 1.3)); } return bin; };
    let key = new Float32Array(0), order = [];
    const each = p => {                                               // one copy of the square for every bead
      shared(p); gl.bindBuffer(gl.ARRAY_BUFFER, pearls); attribute(1, 4, 8, 0); attribute(2, 4, 8, 4); for (let i = 3; i < 7; i++) gl.disableVertexAttribArray(i);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    };
    const squares = () => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    const s = {
      canvas, get size() { return [w, h]; },
      camera({ at = [0, 0, 0], dist = 10, az = -1.57, el = 1, fov = .5, free = 0 }) {
        const ce = Math.cos(el), se = Math.sin(el), ca = Math.cos(az), sa = Math.sin(az), z = [ce * ca, ce * sa, se], x = [-sa, ca, 0], y = [-se * ca, -se * sa, ce], e = z.map((v, i) => at[i] + v * dist), dot = a => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
        near = dist * .02; const far = dist * 12, f = 1 / Math.tan(fov / 2);
        V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1];
        edge = free ? [1 - 2 * free - .16, 1 - 2 * free + .06] : [2, 3];
        P = [f * h / Math.max(1, w), 0, 0, 0, 0, f, 0, 0, free, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]; s.eye = e;
      },
      begin() { if (lost) return; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); },
      mesh(name, v) { bodies[name] = { v, n: v.length / 7 }; },
      deep(on) { if (lost) return; if (on) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST); gl.depthMask(!on); },
      solids(L, { c, shadow = 0, soft = 9, ghost = null }) {
        if (lost) return; if (!body) body = program(BODY_V, BODY_F); shared(body); for (let i = 3; i < 7; i++) gl.disableVertexAttribArray(i);
        const all = () => { for (const l of L) {
          const b = bodies[l.mesh], see = l.alpha === undefined; if ((shadow || ghost) && !see) continue;
          if (!b.buffer) { b.buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer); gl.bufferData(gl.ARRAY_BUFFER, b.v, gl.STATIC_DRAW); } else gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer);
          for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); gl.vertexAttribDivisor(i, 0); }
          gl.uniformMatrix4fv(body.m, false, l.m); if (!shadow && !ghost) { gl.uniform1f(body.alpha, see ? 1 : l.alpha); gl.depthMask(see); } gl.drawArrays(gl.TRIANGLES, 0, b.n);
        } };
        gl.enable(gl.STENCIL_TEST); gl.uniform1f(body.flat_, shadow ? 1 : 0);
        if (shadow) {                                                 // on the floor; several times from slightly different sides, for a soft edge that starts sharp at the feet
          gl.uniform4f(body.plain, .26, .2, .15, 1.2 * shadow / soft); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.stencilFunc(gl.EQUAL, 0, 255);
          for (let i = 0; i < soft; i++) { const r = .085 * Math.sqrt(i / (soft - 1)), a = 2.4 * i; gl.clear(gl.STENCIL_BUFFER_BIT); gl.uniform2f(body.slant, .3 + r * Math.cos(a), -.22 + r * Math.sin(a)); all(); } gl.clear(gl.STENCIL_BUFFER_BIT);
        } else {
          gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.stencilOp(gl.KEEP, gl.KEEP, ghost ? gl.KEEP : gl.REPLACE); gl.stencilFunc(ghost ? gl.EQUAL : gl.ALWAYS, ghost ? 0 : 1, 255);
          if (ghost) { gl.uniform4f(body.plain, 0, 0, 0, 1); gl.colorMask(false, false, false, false); all(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); }     // first where it is, then its color, so that no part shows through another
          gl.uniform4f(body.plain, 0, 0, 0, 0); gl.uniform3fv(body["colors[0]"], ghost ? new Float32Array(24).map((_, i) => ghost[i % 3]) : c); if (ghost) gl.uniform1f(body.alpha, ghost[3]);
          all(); gl.depthFunc(gl.LEQUAL); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
        }
        gl.disable(gl.STENCIL_TEST);
      },
      blocks(n, get, { shadow = 0, soft = 7 } = {}) {
        if (lost) return; const v = new Float32Array(8), B = room(8 * n); for (let i = 0; i < n; i++) { get(i, v); B.set(v, 8 * i); }
        if (!block) {
          const o = []; for (let f = 0; f < 3; f++) for (const s of [-.5, .5]) for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]]) { const p = [0, 0, 0], q = [0, 0, 0]; p[f] = s; p[(f + 1) % 3] = a; p[(f + 2) % 3] = b; q[f] = 2 * s; o.push(...p, ...q); }
          block = program(BLOCK_V, BLOCK_F); cube = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cube); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o), gl.STATIC_DRAW);
        }
        shared(block); for (let i = 4; i < 7; i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, cube); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, 12 * i); gl.vertexAttribDivisor(i, 0); }
        gl.bindBuffer(gl.ARRAY_BUFFER, store); gl.bufferData(gl.ARRAY_BUFFER, B.subarray(0, 8 * n), gl.DYNAMIC_DRAW); attribute(2, 4, 8, 0); attribute(3, 4, 8, 4);
        const all = () => gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
        if (shadow) {                                                 // as in solids(): several flat pictures from slightly different sides
          gl.enable(gl.STENCIL_TEST); gl.uniform1f(block.flat_, 1); gl.uniform4f(block.plain, .26, .2, .15, 1.2 * shadow / soft); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.stencilFunc(gl.EQUAL, 0, 255);
          for (let i = 0; i < soft; i++) { const r = .085 * Math.sqrt(i / Math.max(1, soft - 1)), a = 2.4 * i; gl.clear(gl.STENCIL_BUFFER_BIT); gl.uniform2f(block.slant, .3 + r * Math.cos(a), -.22 + r * Math.sin(a)); all(); } gl.clear(gl.STENCIL_BUFFER_BIT); gl.disable(gl.STENCIL_TEST);
        }
        gl.uniform1f(block.flat_, 0); gl.uniform4f(block.plain, 0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); all(); gl.disable(gl.DEPTH_TEST);
      },
      load(n, get) {                                                  // the farthest bead first
        if (lost) return; const v = new Float32Array(8), B = room(8 * n);
        if (order.length !== n) { order = Array.from({ length: n }, (_, i) => i); key = new Float32Array(n); sorted = new Float32Array(8 * n); }
        for (let i = 0; i < n; i++) { v.fill(0); get(i, v); B.set(v, 8 * i); key[i] = v[7] > 0 ? V[2] * v[0] + V[6] * v[1] + V[10] * v[2] : 1e9; }
        order.sort((a, b) => key[a] - key[b]); count = 0;
        for (const i of order) { if (key[i] === 1e9) break; for (let k = 0; k < 8; k++) sorted[8 * count + k] = B[8 * i + k]; count++; }
        gl.bindBuffer(gl.ARRAY_BUFFER, pearls); gl.bufferData(gl.ARRAY_BUFFER, sorted.subarray(0, 8 * count), gl.DYNAMIC_DRAW);
      },
      shade(dark = .3) { if (lost || !count) return; each(bead); gl.uniform1f(bead.shade, dark); squares(); },
      beads() { if (lost || !count) return; each(bead); gl.uniform1f(bead.shade, 0); squares(); },
      stems(width, alpha) { if (lost || !count) return; each(stem); gl.uniform1f(stem.tube, 0); gl.uniform1f(stem.width, width * d); gl.uniform1f(stem.alpha, alpha); squares(); },
      lines(L, round) {
        if (lost) return; let n = 1; for (const l of L) n += l.p.length / 3 + 1; if (n < 3) return;
        const B = room(8 * (n + 2)); B.fill(0, 0, 8 * (n + 2)); let o = 8;
        for (const l of L) { const m = l.p.length / 3, dyn = typeof l.c === "function"; for (let i = 0; i < m; i++) { const c = dyn ? l.c(i) : l.c; B[o] = l.p[3 * i]; B[o + 1] = l.p[3 * i + 1]; B[o + 2] = l.p[3 * i + 2]; B[o + 3] = (typeof l.w === "function" ? l.w(i) : l.w) * d; B[o + 4] = c[0]; B[o + 5] = c[1]; B[o + 6] = c[2]; B[o + 7] = c[3] === undefined ? 1 : c[3]; o += 8; } o += 8; }
        gl.bindBuffer(gl.ARRAY_BUFFER, store); gl.bufferData(gl.ARRAY_BUFFER, B.subarray(0, 8 * (n + 2)), gl.DYNAMIC_DRAW); shared(line); gl.uniform1f(line.near, near); gl.uniform1f(line.tube, round ? 1 : 0);
        for (let i = 0; i < 4; i++) attribute(1 + i, 4, 8, 8 * i); attribute(5, 4, 8, 12); attribute(6, 4, 8, 20);
        gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 32); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n - 1);
      },
      at(p) { const e = [0, 1, 2].map(i => V[i] * p[0] + V[4 + i] * p[1] + V[8 + i] * p[2] + V[12 + i]), z = -e[2]; return [(1 + (P[0] * e[0] + P[8] * e[2]) / z) * w / 2, (1 - (P[5] * e[1] + P[9] * e[2]) / z) * h / 2, z]; },
      draw() { if (w && !lost) paint(s, w, h); }
    };
    new ResizeObserver(() => { const r = canvas.getBoundingClientRect(); d = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(h * d)); s.draw(); }).observe(canvas);
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; });
    canvas.addEventListener("webglcontextrestored", () => { lost = false; setup(); s.draw(); });
    return s;
  };
})();
