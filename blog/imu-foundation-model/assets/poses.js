/* How the four platforms move: the matrices of their parts at a time t. Used by arena.js, and by data/make_clouds.mjs for the standing pose.
     POSES[name](t)    12 numbers for every part, three rows of a 3 x 4 matrix; t = null: the pose of the point cloud
     POSES.parent      the part that each part hangs on (a point near a joint follows both)
   Meters, x forward, y left, z up, origin on the ground (the drone: at its middle). The legged robot is a Unitree Go1. */
(typeof window === "undefined" ? globalThis : window).POSES = (() => {
  "use strict";
  const cos = Math.cos, sin = Math.sin, PI = Math.PI, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, ease = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
  const mul = (a, b) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[4 * r + c] = a[4 * r] * b[c] + a[4 * r + 1] * b[4 + c] + a[4 * r + 2] * b[8 + c] + (c === 3 ? a[4 * r + 3] : 0); return o; };
  const all = (...m) => m.reduce(mul), move = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
  const rx = a => [1, 0, 0, 0, 0, cos(a), -sin(a), 0, 0, sin(a), cos(a), 0], ry = a => [cos(a), 0, sin(a), 0, 0, 1, 0, 0, -sin(a), 0, cos(a), 0], rz = a => [cos(a), -sin(a), 0, 0, sin(a), cos(a), 0, 0, 0, 0, 1, 0];
  const put = (m, p) => [0, 1, 2].map(r => m[4 * r] * p[0] + m[4 * r + 1] * p[1] + m[4 * r + 2] * p[2] + m[4 * r + 3]);
  const back = m => { const t = [m[3], m[7], m[11]], o = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0]; for (let r = 0; r < 3; r++) o[4 * r + 3] = -(o[4 * r] * t[0] + o[4 * r + 1] * t[1] + o[4 * r + 2] * t[2]); return o; };   // the inverse of a rigid motion

  // ---------- a small wheeled robot ----------
  const R = 0.079, WB = 0.36, TRACK = 0.255, WHEELS = [[1, 1], [1, -1], [-1, 1], [-1, -1]], V = 0.55;
  const car = t => { const s = t === null ? 0 : t, k = t === null ? 0 : 1; return [all(move(0, 0, k * (0.0016 * sin(9.1 * s) + 0.0011 * sin(15.7 * s + 1))), rx(k * 0.006 * sin(7.3 * s)), ry(k * 0.006 * sin(5.9 * s + 2))), ...WHEELS.map(([x, y]) => all(move(x * WB / 2, y * TRACK / 2, R), ry(V * s / R)))]; };

  // ---------- a person who carries a sensor ----------
  const HIP = 0.92, KNEE = 0.5, ANKLE = 0.085, SIDE = 0.095, CYCLE = 1.12, bump = (u, at, w) => { let d = Math.abs(u - at); d = Math.min(d, 1 - d); return Math.exp(-d * d / (2 * w * w)); };
  const handheld = t => {
    if (t === null) return [move(0, 0, 0), ...[1, -1].flatMap(y => [move(0, y * SIDE, HIP), move(0.01, y * SIDE, KNEE), move(-0.005, y * SIDE, ANKLE)])];
    const leg = (u, y) => { const h = 0.14 + 0.36 * cos(2 * PI * u), k = 0.12 + 0.2 * bump(u, 0.14, 0.07) + 0.95 * bump(u, 0.73, 0.1), a = 0.1 * bump(u, 0.02, 0.05) - 0.14 * bump(u, 0.42, 0.13) + 0.36 * bump(u, 0.63, 0.06); const H = all(move(0, y * SIDE, HIP), ry(-h)), K = all(H, move(0.01, 0, KNEE - HIP), ry(k)); return [H, K, all(K, move(-0.015, 0, ANKLE - KNEE), ry(h - k + a))]; };
    const u = ((t / CYCLE) % 1 + 1) % 1, L = [...leg(u, 1), ...leg((u + 0.5) % 1, -1)], low = Math.min(...[2, 5].flatMap(i => [[-0.055, 0, -0.08], [0.14, 0, -0.075]].map(p => put(L[i], p)[2]))), root = move(0, 0, -low);       // the lower foot stands on the ground
    return [all(root, move(0, 0, HIP), rz(0.05 * cos(2 * PI * u)), rx(0.02 * sin(2 * PI * u)), ry(0.035), move(0, 0, -HIP)), ...L.map(m => mul(root, m))];
  };

  // ---------- a Go1 ----------
  const LEGS = [[1, -1, 0], [1, 1, 0.5], [-1, -1, 0.5], [-1, 1, 0]], LINK = 0.213, T = 0.6, DUTY = 0.56, STRIDE = 0.17, HIGH = 0.312;
  const reach = (sx, sy, p) => {                                     // joint angles that put a foot at p, a point in the frame of the trunk
    const px = p[0] - 0.1881 * sx, py = p[1] - 0.04675 * sy, l1 = 0.08 * sy, r = Math.sqrt(Math.max(1e-6, py * py + p[2] * p[2] - l1 * l1)), a = Math.atan2(p[2], py) - Math.atan2(-r, l1), d = Math.min(2 * LINK - 1e-4, Math.hypot(px, r)), k = -Math.acos((d * d - 2 * LINK * LINK) / (2 * LINK * LINK));
    return [a, Math.atan2(-px, r) - Math.atan2(LINK * sin(k), LINK + LINK * cos(k)), k];
  };
  const quadruped = t => {
    const s = t === null ? 0 : 2 * PI * t / T, m = t === null ? 0 : 1, trunk = all(move(m * 0.004 * sin(2 * s + 0.6), m * 0.003 * sin(s), HIGH + m * 0.0045 * cos(2 * s)), rx(m * 0.014 * sin(s + 0.4)), ry(m * 0.011 * sin(2 * s + 1.1)), rz(m * 0.008 * sin(s))), inv = back(trunk), parts = [trunk];
    for (const [sx, sy, off] of LEGS) {
      const u = t === null ? DUTY / 2 : ((t / T + off) % 1 + 1) % 1, down = u < DUTY, f = down ? u / DUTY : (u - DUTY) / (1 - DUTY), x = STRIDE * (down ? 0.5 - f : -0.5 + ease(f)), z = 0.0222 + (down ? 0 : 0.052 * Math.pow(sin(PI * Math.pow(f, 0.85)), 1.4));
      const [a, b, k] = reach(sx, sy, put(inv, [0.1881 * sx - 0.012 + x, 0.128 * sy, z])), hip = all(trunk, move(0.1881 * sx, 0.04675 * sy, 0), rx(a)), thigh = all(hip, move(0, 0.08 * sy, 0), ry(b)); parts.push(hip, thigh, all(thigh, move(0, 0, -LINK), ry(k)));
    }
    return parts;
  };

  // ---------- a racing drone ----------
  const ROTORS = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ARM = 0.075;
  const aerial = t => {
    const s = t === null ? 0 : t, k = t === null ? 0 : 1, body = all(move(k * 0.012 * sin(1.9 * s), k * 0.016 * sin(1.3 * s + 1), k * 0.014 * sin(2.3 * s)), rz(k * 0.12 * sin(0.9 * s)), rx(k * (0.1 * sin(1.3 * s + 0.4) + 0.012 * sin(17 * s))), ry(k * (0.16 + 0.07 * sin(1.7 * s) + 0.01 * sin(21 * s))));
    return [body, ...ROTORS.map(([x, y], i) => all(body, move(x * ARM, y * ARM, 0.03), rz((x * y > 0 ? 1 : -1) * (34 * s + i))))];
  };

  const parent = { car: [0, 0, 0, 0, 0], handheld: [0, 0, 1, 2, 0, 4, 5], quadruped: [0, 0, 1, 2, 0, 4, 5, 0, 7, 8, 0, 10, 11], aerial: [0, 0, 0, 0, 0] };
  return { car, handheld, quadruped, aerial, parent, mul, back, put, all, move, rx, ry, rz, SIZES: { R, WB, TRACK, HIP, KNEE, ANKLE, SIDE, ARM } };
})();
