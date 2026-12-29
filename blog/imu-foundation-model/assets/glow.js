/* Light in the dark, drawn with WebGL 2: sparks with depth of field and motion blur, a mirroring floor, a glow around everything bright.
   No libraries.

     const g = GLOW(canvas, paint)          g is null where WebGL 2 is missing; paint(g, w, h) is called when the canvas changes size
     g.camera({ eye, at, fov, focus, lens, shift })   z is up; fov: of the height, radians; focus: distance that is sharp; lens: how much the
                                            rest is blurred; shift: [x, y], moves the picture, in halves of its width and height
     const k = g.sparks({ attributes: { name: size, ... }, data, uniforms: { name: type, ... }, place })
                                            a kind of sparks. data: a Float32Array, the attributes of one spark after the other; place: GLSL,
                                            "Spark place(float t, int row)" gives { p: place, r: radius, c: light } at the time t; row 1 is
                                            asked for the moment when the shutter opened, row 0 for the moment when it closed
     g.begin(); k.draw(count, { T, shutter, uniforms..., mirror, every }); g.lines(L); g.sheet(...); g.end({ glow })
                                            mirror: how strongly the floor reflects them; every: only each second, third, ... of them
     g.lines([{ a, b, w, c, d }])           straight lines: ends, width in CSS pixels, light at a and at b (d; if missing, the one of a)
     g.sheet([corner, corner, corner, corner], c, how)     a sheet of light; how: 0 a scanning plane, 1 a soft patch
     g.floor([x, y], reach, c, step)        a net of fine lines on the floor z = 0 that fades away around a point
     g.table(name, w, h, values, parts)     a table of numbers that the sparks can read (a texture); parts: numbers per entry
     g.at([x, y, z])                        where a point is on the canvas, in CSS pixels, and its distance
     GLOW(canvas, paint, { solid: BRICKS })  solid things as well (bricks.js): g.bodies(scene), right after begin(), draws them, and from then on
                                            sparks, lines and sheets disappear behind them
   Light is linear and has no upper end; the picture is developed at the end. g.fine: how many pixels are drawn, 1: all of them; it falls
   by itself on a slow computer. */
window.GLOW = (() => {
  "use strict";
  const HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n";
  const SPARK = `uniform mat4 VP; uniform vec2 px; uniform vec4 optics; uniform float T, shutter, mirror; out vec2 at; flat out vec4 k; flat out vec3 light;
    struct Spark { vec3 p; float r; vec3 c; };
    float ease(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (6. * x - 15.) + 10.); }
    float hash(float a, float b) { return fract(sin(a * 127.1 + b * 311.7) * 43758.5453); }`;
  const SPARK_MAIN = `
    void main() {
      Spark A = place(T, 0), B = place(T - shutter, 1); gl_Position = vec4(2., 2., 2., 1.); at = vec2(0.); k = vec4(0.); light = vec3(0.); if (A.r <= 0.) return; float up = 0.;
      if (mirror > 0.) { up = max(A.p.z, 0.); A.p.z = -A.p.z; B.p.z = -B.p.z; A.c *= mirror * exp(-.55 * up); }
      vec4 a = VP * vec4(A.p, 1.), b = VP * vec4(B.p, 1.); if (a.w < optics.w || b.w < optics.w) return;
      vec2 s = a.xy / a.w * px * .5, o = b.xy / b.w * px * .5, d = s - o; float L = length(d), most = px.y * .16; if (L > most) { d *= most / L; L = most; }
      float size = A.r * optics.x / a.w, blur = min(abs(1. / a.w - 1. / optics.y) * optics.z + mirror * up * 7. * px.y / 900., px.y * .05), R = max(sqrt(size * size + blur * blur), .8);
      vec2 u = L > .05 ? d / L : vec2(1., 0.), v = vec2(-u.y, u.x); float E = R * 1.02 + 1.; at = vec2(q.x < 0. ? -E : L + E, q.y * E); k = vec4(L, R, clamp(blur / R, 0., 1.), 0.);
      light = A.c * size * size / (R * R) * (1.6 * R / (1.6 * R + L)); if (max(light.r, max(light.g, light.b)) < .0008) return;
      gl_Position = vec4(((s - d) + u * at.x + v * at.y) / (px * .5), clamp(a.z / a.w, -.9999, .9999), 1.);
    }`;
  const SPARK_F = HEAD + `in vec2 at; flat in vec4 k; flat in vec3 light; out vec4 o;
    void main() { float d = length(vec2(at.x - clamp(at.x, 0., k.x), at.y)) / k.y; if (d >= 1.) discard; float c = 1. - d * d, sharp = c * c, disc = smoothstep(1., .82, d) * (.42 + .3 * d * d); o = vec4(light * mix(sharp, disc, k.z * k.z), 1.); }`;
  const LINE_V = HEAD + `layout(location = 0) in vec2 q; layout(location = 1) in vec4 a; layout(location = 2) in vec4 b; layout(location = 3) in vec3 ca; layout(location = 4) in vec3 cb;
    uniform mat4 VP; uniform vec2 px; uniform vec4 optics; out vec2 at; flat out vec2 k; out vec3 light;
    void main() {
      vec4 A = VP * vec4(a.xyz, 1.), B = VP * vec4(b.xyz, 1.); float n = optics.w; gl_Position = vec4(2., 2., 2., 1.); at = k = vec2(0.); light = vec3(0.); if (A.w < n && B.w < n) return;
      if (A.w < n) A = mix(A, B, (n - A.w) / (B.w - A.w)); else if (B.w < n) B = mix(B, A, (n - B.w) / (A.w - B.w));
      vec2 s = A.xy / A.w * px * .5, e = B.xy / B.w * px * .5, d = e - s; float L = length(d); vec2 u = L > .01 ? d / L : vec2(1., 0.), v = vec2(-u.y, u.x); float w = q.x < 0. ? A.w : B.w, blur = min(abs(1. / w - 1. / optics.y) * optics.z, px.y * .03), h = a.w * .5, R = sqrt(h * h + blur * blur), E = R + 1.;
      at = vec2(q.x < 0. ? 0. : L, q.y * E); k = vec2(L, 0.); light = (q.x < 0. ? ca : cb) * h / R; gl_Position = vec4((s + u * at.x + v * at.y) / (px * .5), q.x < 0. ? A.z / A.w : B.z / B.w, 1.); at.y /= R;
    }`;
  const LINE_F = HEAD + `in vec2 at; flat in vec2 k; in vec3 light; out vec4 o; void main() { float d = abs(at.y); if (d >= 1.) discard; float c = 1. - d * d; o = vec4(light * c * c, 1.); }`;
  const SHEET_V = HEAD + `layout(location = 0) in vec2 q; uniform mat4 VP; uniform vec3 corner[4]; out vec2 u; void main() { u = q * .5 + .5; gl_Position = VP * vec4(mix(mix(corner[0], corner[1], u.x), mix(corner[3], corner[2], u.x), u.y), 1.); }`;
  const SHEET_F = HEAD + `in vec2 u; uniform vec3 c; uniform float how, T; out vec4 o;
    void main() {
      if (how > .5) { vec2 d = u * 2. - 1.; float r = length(d); o = vec4(c * exp(-3.2 * r * r) * smoothstep(1., .7, r), 1.); return; }
      vec2 e = min(u, 1. - u); float rim = exp(-90. * min(e.x, e.y)), rows = .5 + .5 * sin(u.y * 190. - T * 14.); o = vec4(c * (.1 + .16 * rows * rows + 1.3 * rim) * smoothstep(0., .1, u.y + .02), 1.);
    }`;
  const FLOOR_V = HEAD + `layout(location = 0) in vec2 q; uniform mat4 VP; uniform vec4 place; out vec2 u; void main() { u = place.xy + q * place.z; gl_Position = VP * vec4(u, 0., 1.); }`;
  const FLOOR_F = HEAD + `in vec2 u; uniform vec4 place; uniform vec3 c; out vec4 o;
    float net(vec2 p) { vec2 e = fwidth(p), f = abs(fract(p - .5) - .5); vec2 a = clamp(1.2 - f / max(e, 1e-5), 0., 1.) * clamp(1.5 - 4. * e, 0., 1.); return max(a.x, a.y); }
    void main() { float r = length(u - place.xy) / place.z; o = vec4(c * (net(u / place.w) * .55 + net(u / (5. * place.w))) * pow(max(0., 1. - r), 1.6), 1.); }`;
  const FULL_V = HEAD + "layout(location = 0) in vec2 q; out vec2 u; void main() { u = q * .5 + .5; gl_Position = vec4(q, 0., 1.); }";
  const DOWN_F = HEAD + `in vec2 u; uniform sampler2D t; uniform vec2 d; out vec4 o; vec3 s(float x, float y) { return texture(t, u + d * vec2(x, y)).rgb; }
    void main() { vec3 c = s(0., 0.) * .25 + (s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.)) * .125 + (s(-2., 0.) + s(2., 0.) + s(0., -2.) + s(0., 2.)) * .0625; o = vec4(min(c, vec3(60.)), 1.); }`;
  const UP_F = HEAD + `in vec2 u; uniform sampler2D t; uniform vec2 d; uniform float k; out vec4 o; vec3 s(float x, float y) { return texture(t, u + d * vec2(x, y)).rgb; }
    void main() { o = vec4((s(0., 0.) * 4. + (s(-1., 0.) + s(1., 0.) + s(0., -1.) + s(0., 1.)) * 2. + s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.)) / 16. * k, 1.); }`;
  const LAST_F = HEAD + `in vec2 u; uniform sampler2D t, b; uniform vec3 page, air; uniform vec2 px, soft; uniform float glow, gain, T, solid; out vec4 o;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + T) * 43758.5453); }
    vec3 shown(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    void main() {
      vec4 q = texture(t, u); vec3 c = q.rgb + texture(b, u).rgb * glow; vec2 e = smoothstep(vec2(0.), soft, min(u, 1. - u)); vec2 m = (u - .5) * vec2(1.25, 1.5); c = (c + air * exp(-3.4 * dot(m, m))) * e.x * e.y * gain;
      float top = max(c.r, max(c.g, c.b)); c = mix(c, vec3(top), smoothstep(1.2, 9., top) * .75);                                       // very bright light turns white
      vec3 dark = shown(page), s = shown(1. - (1. - page) * exp(-c)) - dark; float a = max(s.r, max(s.g, s.b)); o = vec4(s + a * dark + (h(gl_FragCoord.xy) + h(gl_FragCoord.yx + 7.) - 1.) / 255. * step(.002, a), a);      // over a page of this color: exactly the picture; over a brighter one: the same light, paler
      if (solid > 0.) o = mix(o, vec4(s + dark, 1.), clamp(q.a, 0., 1.) * e.x * e.y);
    }`;
  const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const TYPES = { float: "1f", vec2: "2fv", vec3: "3fv", vec4: "4fv", int: "1i" };

  return function (canvas, paint, { page = "#0B0D12", air = [0, 0, 0], soft = [0.05, 0.08], solid = null } = {}) {
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) return null; canvas.lent = gl.getExtension("WEBGL_lose_context");          // see "phones" in blog.js
    const base = [1, 3, 5].map(i => linear(parseInt(page.slice(i, i + 2), 16) / 255)), LEVELS = 6, kinds = [], tables = {};
    let w = 0, h = 0, W = 0, H = 0, d = 1, VP = new Float32Array(16), optics = [1, 10, 0, 0.1], sight = null, quad, line, sheet, ground, down, up, last, store, vao, hdr, steps = [], half = true, lost = false, body = null, T = 0, room = new Float32Array(0), taken = [], before = 0, sum = 0, was = null, settled = false;
    const program = (v, f, names) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } if (names) names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); return new Proxy({ use() { gl.useProgram(p); } }, { get: (o, n) => n in o ? o[n] : (o[n] = gl.getUniformLocation(p, n)) }); };
    const picture = (w, h, deep) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let z = null; if (deep) { z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); } return { t, f, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); if (z) gl.deleteRenderbuffer(z); } }; };
    const fill = x => { gl.activeTexture(gl.TEXTURE0 + x.unit); if (!x.t) { x.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x.t); const f = x.sharp ? gl.NEAREST : gl.LINEAR; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } gl.bindTexture(gl.TEXTURE_2D, x.t); const [inner, format] = x.parts === 4 ? [x.sharp ? gl.RGBA32F : gl.RGBA16F, gl.RGBA] : [x.sharp ? gl.R32F : gl.R16F, gl.RED]; gl.texImage2D(gl.TEXTURE_2D, 0, inner, x.w, x.h, 0, format, gl.FLOAT, x.v); gl.activeTexture(gl.TEXTURE0); };
    const setup = () => {
      half = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
      quad = gl.createBuffer(); store = gl.createBuffer(); vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      line = program(LINE_V, LINE_F); sheet = program(SHEET_V, SHEET_F); ground = program(FLOOR_V, FLOOR_F); down = program(FULL_V, DOWN_F); up = program(FULL_V, UP_F); last = program(FULL_V, LAST_F); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (const n in tables) { tables[n].t = null; fill(tables[n]); } for (const k of kinds) k.make(); hdr = null; steps = []; if (solid) body = solid(gl, program);
    };
    const targets = () => {
      if (hdr) { hdr.free(); steps.forEach(s => s.free()); } hdr = picture(W, H, !!solid); steps = []; let a = W, b = H;
      if (half && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { half = false; return targets(); }
      for (let i = 0; i < LEVELS && Math.min(a, b) > 12; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); steps.push(picture(a, b)); } if (body) body.size(W, H, d, half);
    };
    const size = () => { const f = g.fine; W = Math.max(1, Math.round(w * d * f)); H = Math.max(1, Math.round(h * d * f)); canvas.width = W; canvas.height = H; if (!lost) targets(); };
    const plain = () => { gl.bindVertexArray(vao); }, into = p => { gl.bindFramebuffer(gl.FRAMEBUFFER, p ? p.f : null); gl.viewport(0, 0, p ? p.w : W, p ? p.h : H); }, use = (t, unit = 0) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.activeTexture(gl.TEXTURE0); };
    const g = {
      canvas, fine: 1, get size() { return [w, h]; },
      camera({ eye, at, fov = 0.6, focus = 0, lens = 0, shift = [0, 0] }) {
        const z = unit(sub(eye, at)), x = unit(cross([0, 0, 1], z)), y = cross(z, x), f = 1 / Math.tan(fov / 2), a = f * h / Math.max(1, w), D = focus || Math.hypot(...sub(eye, at)), n = D * 0.02, m = D * 40, c = (m + n) / (n - m), e = 2 * m * n / (n - m), V = [...[0, 1, 2].flatMap(i => [x[i], y[i], z[i], 0]), -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
        const P = [a, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], c, -1, 0, 0, e, 0]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += P[4 * k + j] * V[4 * i + k]; VP[4 * i + j] = s; }
        optics = [f * H / 2, D, lens * f * H / 2 * D, n]; sight = [x, y, z, a, f, shift]; g.eye = eye; g.right = x; g.up = y;
      },
      table(name, tw, th, values, parts = 1, sharp = false) { const x = tables[name] = tables[name] || { unit: 2 + Object.keys(tables).length }; Object.assign(x, { w: tw, h: th, v: values, parts, sharp }); if (!lost) fill(x); },
      sparks({ attributes, data, uniforms = {}, place }) {
        const names = Object.keys(attributes), stride = names.reduce((a, n) => a + attributes[n], 0), total = data.length / stride, type = n => attributes[n] > 1 ? "vec" + attributes[n] : "float";
        const k = { total, make() {
          const list = Object.entries(uniforms).map(([n, t]) => { const [b, m] = t.split("*"); return `uniform ${b} ${n}${m ? `[${m}]` : ""};`; }).join(" "), source = HEAD + "in vec2 q;\n" + names.map(n => `in ${type(n)} ${n};`).join(" ") + "\n" + Object.keys(tables).map(n => `uniform sampler2D ${n};`).join(" ") + SPARK + list + place + SPARK_MAIN;
          k.p = program(source, SPARK_F, ["q", ...names]); k.buffer = gl.createBuffer(); k.ways = {}; gl.bindBuffer(gl.ARRAY_BUFFER, k.buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        }, way(every) {                                               // the same sparks, all of them or only some
          const v = k.ways[every] = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, k.buffer); let o = 0;
          names.forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, attributes[n], gl.FLOAT, false, 4 * stride * every, 4 * o); gl.vertexAttribDivisor(i + 1, 1); o += attributes[n]; }); return v;
        }, draw(values = {}, { mirror = 0, every = 1, shutter = 1 / 60, count = total } = {}) {
          if (lost) return; const p = k.p; p.use(); gl.bindVertexArray(k.ways[every] || k.way(every)); gl.uniformMatrix4fv(p.VP, false, VP); gl.uniform2f(p.px, W, H); gl.uniform4fv(p.optics, optics); gl.uniform1f(p.T, T); gl.uniform1f(p.shutter, shutter); gl.uniform1f(p.mirror, mirror);
          for (const n in tables) if (p[n]) gl.uniform1i(p[n], tables[n].unit); for (const n in values) { const t = uniforms[n], [b, m] = t.split("*"), u = p[m ? n + "[0]" : n]; if (u) gl["uniform" + (m && b === "float" ? "1fv" : TYPES[b])](u, values[n]); }
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.floor(count / every)); plain();
        } };
        kinds.push(k); if (!lost) { k.make(); plain(); } return k;
      },
      begin(t = 0) { if (lost) return; T = t; plain(); into(hdr); gl.clearColor(0, 0, 0, solid ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | (solid ? gl.DEPTH_BUFFER_BIT : 0)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); },
      bodies(scene) {                                                 // solid things; all light that follows is hidden by them, and leaves the alpha, which says where they are
        if (lost || !body) return; gl.disable(gl.BLEND); body.draw(scene, { VP, eye: g.eye, T, to: hdr.f }); plain(); into(hdr); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false);
      },
      lines(L) {
        if (lost || !L.length) return; const n = L.length; if (room.length < 14 * n) room = new Float32Array(14 * Math.ceil(n * 1.3)); let o = 0; const s = d * g.fine; for (const l of L) { const e = l.d || l.c; room[o++] = l.a[0]; room[o++] = l.a[1]; room[o++] = l.a[2]; room[o++] = l.w * s * 1.5; room[o++] = l.b[0]; room[o++] = l.b[1]; room[o++] = l.b[2]; room[o++] = 0; room[o++] = l.c[0]; room[o++] = l.c[1]; room[o++] = l.c[2]; room[o++] = e[0]; room[o++] = e[1]; room[o++] = e[2]; }
        plain(); line.use(); gl.bindBuffer(gl.ARRAY_BUFFER, store); gl.bufferData(gl.ARRAY_BUFFER, room.subarray(0, 14 * n), gl.DYNAMIC_DRAW); [[1, 4, 0], [2, 4, 4], [3, 3, 8], [4, 3, 11]].forEach(([i, c, q]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, 56, 4 * q); gl.vertexAttribDivisor(i, 1); });
        gl.uniformMatrix4fv(line.VP, false, VP); gl.uniform2f(line.px, W, H); gl.uniform4fv(line.optics, optics); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
      },
      sheet(corners, c, how = 0) { if (lost) return; plain(); sheet.use(); gl.uniformMatrix4fv(sheet.VP, false, VP); gl.uniform3fv(sheet["corner[0]"], corners.flat()); gl.uniform3fv(sheet.c, c); gl.uniform1f(sheet.how, how); gl.uniform1f(sheet.T, T); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
      floor(at, reach, c, step = 1) { if (lost) return; plain(); ground.use(); gl.uniformMatrix4fv(ground.VP, false, VP); gl.uniform4f(ground.place, at[0], at[1], reach, step); gl.uniform3fv(ground.c, c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
      end({ glow = 0.9, gain = 1 } = {}) {
        if (lost) return; plain(); if (solid) { gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.blendFunc(gl.ONE, gl.ONE); } gl.disable(gl.BLEND); down.use(); gl.uniform1i(down.t, 0); let from = hdr; for (const s of steps) { into(s); use(from.t); gl.uniform2f(down.d, 0.5 / from.w * 1.5, 0.5 / from.h * 1.5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); from = s; }
        gl.enable(gl.BLEND); up.use(); gl.uniform1i(up.t, 0); for (let i = steps.length - 1; i > 0; i--) { into(steps[i - 1]); use(steps[i].t); gl.uniform2f(up.d, 1 / steps[i].w, 1 / steps[i].h); gl.uniform1f(up.k, 0.82); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        gl.disable(gl.BLEND); into(null); last.use(); use(hdr.t, 0); use(steps[0].t, 1); gl.uniform1i(last.t, 0); gl.uniform1i(last.b, 1); gl.uniform3fv(last.page, base); gl.uniform3fv(last.air, air); gl.uniform2fv(last.soft, soft); gl.uniform1f(last.glow, glow / steps.length); gl.uniform1f(last.gain, gain); gl.uniform1f(last.T, T % 7); gl.uniform1f(last.solid, solid ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
      },
      ray(px, py) { const [x, y, z, a, f, s] = sight, u = (2 * px / w - 1 - s[0]) / a, v = (1 - 2 * py / h - s[1]) / f; return x.map((q, i) => q * u + y[i] * v - z[i]); },
      at(p) { const c = [0, 1, 2, 3].map(i => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i]); return [(1 + c[0] / c[3]) * w / 2, (1 - c[1] / c[3]) * h / 2, c[3]]; },
      /* called once a frame while the figure plays. Too slow for a second? Then only as many pixels as the computer can draw. If that
         does not help, it is not the drawing (a browser that saves power draws 30 frames a second), and the pixels come back.
         true, once: too slow even with the fewest pixels, so the figure should stop (and may be sharp again) */
      pace(now, first) {                                              // first: the figure has only just begun to move, or moves again
        if (first) { taken = []; sum = -400; } const e = now - before; before = now; if (settled || first || e < 4) return false; sum += e; if (sum < 0) return false; taken.push(e);
        if (sum < 1000 || (taken.length < 20 && sum < 3000)) return false; taken.sort((a, b) => a - b); const m = taken[taken.length >> 1]; taken = []; sum = -200;
        if (was && was.m < 45 && m > 0.85 * was.m) { g.fine = was.fine; settled = true; size(); return false; }
        if (m <= 22) return false; if (g.fine <= 0.4) { settled = true; if (m < 120) return false; g.fine = 1; size(); return true; }
        was = { m, fine: g.fine }; g.fine = Math.max(0.4, g.fine * Math.min(0.85, Math.sqrt(15 / m))); size(); return false;
      },
      draw() { if (w && !lost) paint(g, w, h); }
    };
    setup();
    new ResizeObserver(() => { const r = canvas.getBoundingClientRect(); if (!r.width) return; d = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; size(); g.draw(); }).observe(canvas);
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; });
    canvas.addEventListener("webglcontextrestored", () => { lost = false; setup(); size(); g.draw(); });
    return g;
  };
})();
