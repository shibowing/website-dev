/* The four platforms as small solid models, the ones of the cover video: a wheeled robot, a person who carries a sensor, a legged
   robot and a drone. Drawn by space.js. No libraries.

     const R = ROBOTS(s)                    registers the bodies with a scene of space.js
     R[name]({ at, q, yaw, way, t })        the parts of one model for s.solids(): at: the point of the path below it (the drone: at its
                                            middle); q: how the platform stands, a quaternion x, y, z, w; yaw: where the person walks;
                                            way: how far it has come, so that wheels roll and legs step; t: time, for the rotors
     ROBOTS.colors(c)                       the colors of the parts; c: the color of the platform

   Model frame: x forward, y left, z up. The numbers of a model are meters, as on the cover; SIZE turns them into units of the scene. */
window.ROBOTS = (() => {
  "use strict";
  const SIZE = { car: 1.3, handheld: 0.6, quadruped: 0.84, aerial: 1.8 }, OWN = 0, DARK = 1, GRAY = 2, LIGHT = 3, LAMP = 4, SKIN = 5, DISC = 6;
  const cos = Math.cos, sin = Math.sin, PI = Math.PI;

  // ---------- matrices, column by column ----------
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[4 * c + r] = a[r] * b[4 * c] + a[4 + r] * b[4 * c + 1] + a[8 + r] * b[4 * c + 2] + a[12 + r] * b[4 * c + 3]; return o; };
  const all = (...m) => m.reduce(mul), move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), size = k => new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]);
  const pitch = a => new Float32Array([cos(a), 0, -sin(a), 0, 0, 1, 0, 0, sin(a), 0, cos(a), 0, 0, 0, 0, 1]), turn = a => new Float32Array([cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const stand = ([x, y, z, w]) => new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, 0, 0, 0, 1]);

  // ---------- simple bodies ----------
  function kit(build) {
    const v = [], quad = (a, b, c, d, i) => { for (const p of [a, b, c, a, c, d]) v.push(...p, i); };                 // a corner: place and direction
    const put = (m, p, n) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]];
    const k = {
      box(i, l, w, h, x = 0, y = 0, z = 0, a = 0, r = Math.min(l, w, h) * 0.22) {                                       // a box with round edges; r = 0: sharp ones
        const m = mul(move(x, y, z), turn(a)), S = [l / 2, w / 2, h / 2], cuts = S.map(s => r ? [-s, -s + r, s - r, s] : [-s, s]), n = cuts[0].length - 1;
        for (let f = 0; f < 3; f++) for (const s of [-1, 1]) {
          const g = (f + 1) % 3, e = (f + 2) % 3, at = (j, k2) => { const p = []; p[f] = s * S[f]; p[g] = cuts[g][j]; p[e] = cuts[e][k2]; const c = p.map((q, o) => Math.max(-S[o] + r, Math.min(S[o] - r, q))), d = r ? p.map((q, o) => q - c[o]) : [0, 1, 2].map(o => o === f ? s : 0), len = Math.hypot(...d); return put(m, c.map((q, o) => q + d[o] / len * r), d.map(q => q / len)); };
          for (let j = 0; j < n; j++) for (let k2 = 0; k2 < n; k2++) quad(at(j, k2), at(j + 1, k2), at(j + 1, k2 + 1), at(j, k2 + 1), i);
        }
      },
      spin(i, profile, axis, x = 0, y = 0, z = 0, n = 26) {                                                               // a body of revolution; profile: [radius, height, how the surface looks out, up]
        const m = mul(move(x, y, z), axis === "y" ? new Float32Array([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]) : axis === "x" ? pitch(PI / 2) : move(0, 0, 0));
        for (let j = 0; j + 1 < profile.length; j += 2) for (let q = 0; q < n; q++) { const p = (e, a) => put(m, [e[0] * cos(a), e[0] * sin(a), e[1]], [e[2] * cos(a), e[2] * sin(a), e[3]]), a = 2 * PI * q / n, b = 2 * PI * (q + 1) / n, A = profile[j], B = profile[j + 1]; quad(p(A, a), p(A, b), p(B, b), p(B, a), i); }
      },
      rod(i, r, l, axis, x, y, z, n) { const b = Math.min(r, l) * 0.16, h = l / 2, s = Math.SQRT1_2; k.spin(i, [[0, h, 0, 1], [r - b, h, 0, 1], [r - b, h, s, s], [r, h - b, s, s], [r, h - b, 1, 0], [r, b - h, 1, 0], [r, b - h, s, -s], [r - b, -h, s, -s], [r - b, -h, 0, -1], [0, -h, 0, -1]], axis, x, y, z, n); },
      pill(i, r, l, axis, x, y, z, n = 20) { const p = []; for (let j = 0; j < 12; j++) for (const e of [j, j + 1]) { const a = PI / 2 - PI * e / 12; p.push([r * cos(a), r * sin(a) + (j < 6 ? l / 2 : -l / 2), cos(a), sin(a)]); } p.splice(12, 0, [r, l / 2, 1, 0], [r, -l / 2, 1, 0]); k.spin(i, p, axis, x, y, z, n); }
    };
    build(k); return new Float32Array(v);
  }
  const BODIES = {
    car(k) {
      k.box(OWN, 0.46, 0.25, 0.075); k.box(DARK, 0.3, 0.19, 0.05, -0.02, 0, 0.06); k.rod(GRAY, 0.052, 0.07, "z", 0.03, 0, 0.12); k.rod(DARK, 0.055, 0.016, "z", 0.03, 0, 0.162);
      k.box(LAMP, 0.02, 0.19, 0.026, 0.228, 0, 0.005); k.box(DARK, 0.03, 0.27, 0.03, 0.235, 0, -0.03); for (const x of [0.16, -0.16]) k.rod(GRAY, 0.012, 0.3, "y", x, 0, -0.035, 10);
    },
    wheel(k) { k.rod(DARK, 0.077, 0.064, "y", 0, 0, 0, 30); k.rod(GRAY, 0.046, 0.068, "y", 0, 0, 0, 24); k.box(DARK, 0.084, 0.07, 0.015); k.box(DARK, 0.015, 0.07, 0.084); for (let i = 0; i < 16; i++) { const a = (i + 0.5) * PI / 8; k.box(DARK, 0.012, 0.06, 0.012, 0.0765 * cos(a), 0, 0.0765 * sin(a), 0, 0); } },
    dog(k) {
      k.box(OWN, 0.8, 0.24, 0.16); k.box(DARK, 0.17, 0.22, 0.13, 0.45, 0, -0.005); k.box(DARK, 0.34, 0.18, 0.08, -0.04, 0, 0.115); k.rod(GRAY, 0.055, 0.075, "z", -0.02, 0, 0.19); k.rod(DARK, 0.058, 0.016, "z", -0.02, 0, 0.234);
      k.box(LAMP, 0.02, 0.15, 0.03, 0.53, 0, 0.005); for (const x of [0.33, -0.33]) for (const y of [0.13, -0.13]) k.rod(DARK, 0.062, 0.07, "y", x, y, -0.05);
    },
    thigh(k) { k.box(DARK, 0.085, 0.065, 0.34, 0, 0, -0.15); k.rod(GRAY, 0.045, 0.075, "y", 0, 0, -0.32, 18); },
    shank(k) { k.box(LIGHT, 0.05, 0.045, 0.32, 0, 0, -0.165); k.pill(DARK, 0.036, 0, "z", 0, 0, -0.33, 14); },
    drone(k) {
      for (const a of [PI / 4, -PI / 4]) k.box(DARK, 0.37, 0.026, 0.014, 0, 0, 0, a); k.box(OWN, 0.15, 0.085, 0.05, 0, 0, 0.022); k.box(OWN, 0.09, 0.06, 0.03, -0.01, 0, 0.055); k.box(DARK, 0.03, 0.04, 0.032, 0.08, 0, 0.03); k.box(LAMP, 0.008, 0.022, 0.014, 0.096, 0, 0.03);
      for (const x of [1, -1]) for (const y of [1, -1]) { k.rod(DARK, 0.019, 0.034, "z", 0.127 * x, 0.127 * y, 0.016, 16); k.box(DARK, 0.012, 0.012, 0.05, 0.1 * x, 0.1 * y, -0.028); }
    },
    blade(k) { k.box(GRAY, 0.136, 0.013, 0.004, 0, 0, 0, 0, 0); },
    disc(k) { k.spin(DISC, [[0, 0, 0, 1], [0.07, 0, 0, 1]], "z", 0, 0, 0, 30); k.spin(OWN, [[0.0665, 0, 0, 1], [0.0715, 0, 0, 1]], "z", 0, 0, 0.0005, 30); },
    person(k) { k.pill(SKIN, 0.135, 0.36, "z", -0.3, 0, -0.33); k.pill(SKIN, 0.105, 0.02, "z", -0.29, 0, 0.17); },
    leg(k) { k.pill(SKIN, 0.072, 0.56, "z", 0, 0, -0.32, 16); },
    arm(k) { k.pill(SKIN, 0.043, 0.24, "x", 0, 0, 0, 12); },
    sensor(k) { k.rod(DARK, 0.026, 0.2, "z", 0, 0, -0.14, 14); k.box(OWN, 0.19, 0.165, 0.105); k.rod(GRAY, 0.066, 0.08, "z", 0, 0, 0.09); k.rod(DARK, 0.069, 0.018, "z", 0, 0, 0.138); k.box(LAMP, 0.02, 0.1, 0.045, 0.092, 0, 0); }
  };

  const make = s => {
    for (const b in BODIES) s.mesh(b, kit(BODIES[b]));
    const on = (at, m, k, up) => all(move(...at), m, size(k), move(0, 0, up));                                              // stands on the path, tilted about the point where it touches the ground
    return {
      car({ at, q, way }) { const k = SIZE.car, g = on(at, stand(q), k, 0.112), a = way / (0.077 * k); return [{ mesh: "car", m: g }, ...[[0.16, 0.165], [0.16, -0.165], [-0.16, 0.165], [-0.16, -0.165]].map(([x, y]) => ({ mesh: "wheel", m: all(g, move(x, y, -0.035), pitch(a)) }))]; },
      quadruped({ at, q, way }) {
        const k = SIZE.quadruped, g = on(at, stand(q), k, 0.64), a = way / (0.45 * k) * 2 * PI, L = [{ mesh: "dog", m: g }];
        for (const [x, y, p] of [[0.33, 0.145, 0], [0.33, -0.145, PI], [-0.33, 0.145, PI], [-0.33, -0.145, 0]]) { const u = a + p, hip = all(g, move(x, y, -0.06), pitch(0.55 + 0.26 * cos(u))); L.push({ mesh: "thigh", m: hip }, { mesh: "shank", m: all(hip, move(0, 0, -0.32), pitch(-1.1 - 0.5 * Math.max(0, sin(u)))) }); }
        return L;
      },
      aerial({ at, q, t }) { const k = SIZE.aerial, g = on(at, stand(q), k, 0), L = [{ mesh: "drone", m: g }]; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, y], i) => { const r = all(g, move(0.127 * x, 0.127 * y, 0.036)); L.push({ mesh: "blade", m: mul(r, turn(t * 23 * (i % 3 ? -1 : 1) + i)) }, { mesh: "disc", m: r, alpha: 0.34 }); }); return L; },
      handheld({ at, q, yaw, way }) {
        const k = SIZE.handheld, g = all(move(...at), turn(yaw), size(k), move(0.3, 0, 1.19)), a = way / (1.35 * k) * 2 * PI, L = [{ mesh: "person", m: g }];
        for (const s of [1, -1]) L.push({ mesh: "leg", m: all(g, move(-0.3, 0.075 * s, -0.52), pitch(0.42 * s * sin(a))) }, { mesh: "arm", m: all(g, move(-0.13, 0.1 * s, -0.19), turn(-0.55 * s), pitch(0.12)) });
        L.push({ mesh: "sensor", m: all(move(...at), turn(yaw), size(k), move(0.3, 0, 1.19), move(0, 0, 0), turn(-yaw), stand(q)) }); return L;
      }
    };
  };
  const mixed = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  make.colors = c => new Float32Array([c, [0.165, 0.178, 0.2], [0.55, 0.585, 0.63], [0.3, 0.32, 0.36], [1.25, 1.25, 1.2], mixed([0.84, 0.86, 0.89], c, 0.3), mixed(c, [1, 1, 1], 0.35), [0, 0, 0]].flat());
  return make;
})();
