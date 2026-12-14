'use strict';
// ───────────── matematik ─────────────
const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = sat(t); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - (1 - sat(t)) ** 3;
const easeIn = t => sat(t) ** 3;
const hyp = Math.hypot;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const turnTo = (a, b, max) => a + clamp(angDiff(a, b), -max, max);
function RNG(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// 3 boyutlu vektörler [x,y,z]
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vmul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = a => Math.hypot(a[0], a[1], a[2]);
const vnorm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// yaw/pitch → yön (0 = ileri +z, + = karakterin solu)
const dirYP = (y, p) => [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];

// 3x4 afin matris (satır öncelikli, 12 sayı)
const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
  mul(a, b) {
    const r = new Array(12);
    for (let i = 0; i < 3; i++) {
      const A = a[i * 4], B = a[i * 4 + 1], C = a[i * 4 + 2];
      r[i * 4] = A * b[0] + B * b[4] + C * b[8];
      r[i * 4 + 1] = A * b[1] + B * b[5] + C * b[9];
      r[i * 4 + 2] = A * b[2] + B * b[6] + C * b[10];
      r[i * 4 + 3] = A * b[3] + B * b[7] + C * b[11] + a[i * 4 + 3];
    }
    return r;
  },
  pt(m, p) { return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]]; },
  dir(m, p) { return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]]; },
  // konum + yaw + pitch + roll + ölçek
  trs(x, y, z, yaw, pitch, roll, sx, sy, sz) {
    const cy = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    // R = Ry * Rx * Rz
    const r00 = cy * cr + syw * sp * sr, r01 = -cy * sr + syw * sp * cr, r02 = syw * cp;
    const r10 = cp * sr, r11 = cp * cr, r12 = -sp;
    const r20 = -syw * cr + cy * sp * sr, r21 = syw * sr + cy * sp * cr, r22 = cy * cp;
    return [r00 * sx, r01 * sy, r02 * sz, x, r10 * sx, r11 * sy, r12 * sz, y, r20 * sx, r21 * sy, r22 * sz, z];
  },
  box: (x, y, z, sx, sy, sz, yaw = 0) => M.trs(x, y, z, yaw, 0, 0, sx, sy, sz),
  // a→b boyunca uzanan kutu. axis 'z' (kutu) veya 'y' (silindir/koni)
  limb(a, b, w, d, axis) {
    let f = vsub(b, a); const L = vlen(f) || 1e-4; f = vmul(f, 1 / L);
    let up = Math.abs(f[1]) > .95 ? [0, 0, 1] : [0, 1, 0];
    const r = vnorm(vcross(up, f)), u = vcross(f, r);
    const c = vmul(vadd(a, b), .5);
    if (axis === 'y') return [r[0] * w, f[0] * L, u[0] * -d, c[0], r[1] * w, f[1] * L, u[1] * -d, c[1], r[2] * w, f[2] * L, u[2] * -d, c[2]];
    return [r[0] * w, u[0] * d, f[0] * L, c[0], r[1] * w, u[1] * d, f[1] * L, c[1], r[2] * w, u[2] * d, f[2] * L, c[2]];
  }
};
// kuaterniyon → 3x3 (satır öncelikli 9)
function quatMat(q) {
  const [x, y, z, w] = q;
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}
const rot = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];

// ───────────── birim şekiller (hepsi dışbükey; kesilebilir) ─────────────
const BOX = 0, CYL = 1, CONE = 2, SPH = 3, FRUS = 4, ROOF = 5;
const MESH = (() => {
  const orient = f => {
    const a = f[0], n = vcross(vsub(f[1], a), vsub(f[2], a));
    const c = f.reduce((s, v) => vadd(s, v), [0, 0, 0]);
    return vdot(n, c) < 0 ? f.slice().reverse() : f;
  };
  const ring = (n, r, y) => Array.from({ length: n }, (_, i) => [Math.cos((i + .5) / n * TAU) * r, y, Math.sin((i + .5) / n * TAU) * r]);
  const lathe = (n, r0, r1) => {
    const a = ring(n, r0, -.5), b = ring(n, r1 || .0001, .5), f = [a, b];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(r1 ? [a[i], a[j], b[j], b[i]] : [a[i], a[j], [0, .5, 0]]); }
    if (!r1) f.splice(1, 1);
    return f.map(orient);
  };
  const q = .5, P = [[-q, -q, -q], [q, -q, -q], [q, q, -q], [-q, q, -q], [-q, -q, q], [q, -q, q], [q, q, q], [-q, q, q]];
  const box = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]].map(f => orient(f.map(i => P[i])));
  const sph = [];
  const R = [-.5, -.32, 0, .32, .5].map(y => ({ y, r: Math.sqrt(Math.max(0, .25 - y * y)) }));
  for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU, b = (i + 1) / 8 * TAU, p = (t, o) => [Math.cos(t) * o.r, o.y, Math.sin(t) * o.r];
    let f = [p(a, R[k]), p(b, R[k]), p(b, R[k + 1]), p(a, R[k + 1])];
    if (R[k].r < .01) f = [f[0], f[2], f[3]]; else if (R[k + 1].r < .01) f = [f[0], f[1], f[2]];
    sph.push(orient(f));
  }
  const tp = .3, fr = [[-q, -q, -q], [q, -q, -q], [tp, q, -tp], [-tp, q, -tp], [-q, -q, q], [q, -q, q], [tp, q, tp], [-tp, q, tp]];
  const frus = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]].map(f => orient(f.map(i => fr[i])));
  const ro = [[-q, -q, -q], [q, -q, -q], [q, -q, q], [-q, -q, q], [-q, q, 0], [q, q, 0]];
  const roof = [[0, 1, 2, 3], [0, 1, 5, 4], [3, 2, 5, 4], [0, 3, 4], [1, 2, 5]].map(f => orient(f.map(i => ro[i])));
  return [box, lathe(8, .5, .5), lathe(6, .5, 0), sph, frus, roof];
})();

// ───────────── kesme: dışbükey parçayı düzlemle ikiye böl ─────────────
const Slice = {
  // parça: {f:[{v:[..],red}], p:[lum,mat,red,emis]}
  fromPart(mesh, m, p) {
    const det = vdot(vcross([m[0], m[4], m[8]], [m[1], m[5], m[9]]), [m[2], m[6], m[10]]);
    return { f: MESH[mesh].map(f => { const v = f.map(q => M.pt(m, q)); if (det < 0) v.reverse(); return { v, red: 0 }; }), p };
  },
  // n·x <= d tarafı [0], diğer taraf [1]
  cut(part, n, d, capRed) {
    let lo = 1e9, hi = -1e9;
    for (const f of part.f) for (const v of f.v) { const s = vdot(n, v) - d; if (s < lo) lo = s; if (s > hi) hi = s; }
    if (lo >= -.004) return [null, part];
    if (hi <= .004) return [part, null];
    const A = [], B = [], cap = [];
    for (const f of part.f) {
      const a = [], b = [], k = f.v.length;
      for (let i = 0; i < k; i++) {
        const p = f.v[i], q = f.v[(i + 1) % k], sp = vdot(n, p) - d, sq = vdot(n, q) - d;
        if (sp <= 0) a.push(p); else b.push(p);
        if ((sp <= 0) !== (sq <= 0)) { const c = vlerp(p, q, sp / (sp - sq)); a.push(c); b.push(c); cap.push(c); }
      }
      if (a.length > 2) A.push({ v: a, red: f.red });
      if (b.length > 2) B.push({ v: b, red: f.red });
    }
    if (cap.length > 2) {
      const c = vmul(cap.reduce(vadd, [0, 0, 0]), 1 / cap.length);
      const u = vnorm(Math.abs(n[1]) > .9 ? vcross(n, [1, 0, 0]) : vcross(n, [0, 1, 0])), w = vcross(n, u);
      const s = cap.map(p => ({ p, a: Math.atan2(vdot(vsub(p, c), w), vdot(vsub(p, c), u)) })).sort((x, y) => x.a - y.a).map(o => o.p);
      const uq = s.filter((p, i) => vlen(vsub(p, s[(i + 1) % s.length])) > .002);
      if (uq.length > 2) { A.push({ v: uq, red: capRed }); B.push({ v: uq.slice().reverse(), red: capRed }); }
    }
    return [A.length > 3 ? { f: A, p: part.p } : null, B.length > 3 ? { f: B, p: part.p } : null];
  },
  cutAll(parts, n, d, capRed) {
    const A = [], B = [];
    for (const p of parts) { const [a, b] = Slice.cut(p, n, d, capRed); if (a) A.push(a); if (b) B.push(b); }
    return [A, B];
  }
};

// ───────────── kesilmiş parçaların fiziği ─────────────
const Debris = {
  list: [], dirty: true, ground: () => 0, max: 150,
  reset() { Debris.list.length = 0; Debris.dirty = true; },
  add(parts, vel, ang, opt = {}) {
    if (!parts.length) return null;
    let c = [0, 0, 0], k = 0;
    for (const p of parts) for (const f of p.f) for (const v of f.v) { c = vadd(c, v); k++; }
    c = vmul(c, 1 / k);
    let rad = 0; const ext = [];
    const local = parts.map(p => ({ p: p.p, f: p.f.map(f => ({ red: f.red, v: f.v.map(v => { const l = vsub(v, c); rad = Math.max(rad, vlen(l)); return l; }) })) }));
    // temas noktaları: 14 yöndeki uç noktalar
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, -1]]) {
      let b = -1e9, bv = null;
      for (const p of local) for (const f of p.f) for (const v of f.v) { const s = vdot(d, v); if (s > b) { b = s; bv = v; } }
      if (bv && !ext.includes(bv)) ext.push(bv);
    }
    const tri = []; // x y z nx ny nz red lum mat red emis
    for (const p of local) for (const f of p.f) {
      const n = vnorm(vcross(vsub(f.v[1], f.v[0]), vsub(f.v[2], f.v[0])));
      for (let i = 1; i < f.v.length - 1; i++) for (const v of [f.v[0], f.v[i], f.v[i + 1]]) tri.push(v[0], v[1], v[2], n[0], n[1], n[2], f.red, p.p[0], p.p[1], p.p[2], p.p[3], p.p[4] || 0xb8c4d8);
    }
    const b = { parts: local, pos: c, vel: vel.slice(), q: [0, 0, 0, 1], w: ang.slice(), rad, ext, tri: new Float32Array(tri), still: 0, sleep: !!opt.rooted, rooted: !!opt.rooted, flesh: !!opt.flesh, age: 0, baked: null, id: opt.id || 0, hitT: 0, bleed: opt.flesh ? .8 : 0 };
    Debris.list.push(b); Debris.dirty = true;
    while (Debris.list.length > Debris.max) { const i = Debris.list.findIndex(o => o.sleep && !o.rooted); Debris.list.splice(i < 0 ? 0 : i, 1); }
    return b;
  },
  worldParts(b) {
    const m = quatMat(b.q);
    return b.parts.map(p => ({ p: p.p, f: p.f.map(f => ({ red: f.red, v: f.v.map(v => vadd(rot(m, v), b.pos)) })) }));
  },
  bake(b) {
    const m = quatMat(b.q), s = b.tri, n = s.length / 12, o = new Float32Array(n * 13);
    for (let i = 0; i < n; i++) {
      const a = i * 12, k = i * 13, x = s[a], y = s[a + 1], z = s[a + 2], X = s[a + 3], Y = s[a + 4], Zz = s[a + 5];
      o[k] = m[0] * x + m[1] * y + m[2] * z + b.pos[0]; o[k + 1] = m[3] * x + m[4] * y + m[5] * z + b.pos[1]; o[k + 2] = m[6] * x + m[7] * y + m[8] * z + b.pos[2];
      o[k + 3] = m[0] * X + m[1] * Y + m[2] * Zz; o[k + 4] = m[3] * X + m[4] * Y + m[5] * Zz; o[k + 5] = m[6] * X + m[7] * Y + m[8] * Zz;
      o[k + 6] = s[a + 6]; o[k + 7] = s[a + 7]; o[k + 8] = s[a + 8]; o[k + 9] = s[a + 9]; o[k + 10] = s[a + 10]; o[k + 11] = b.id; o[k + 12] = s[a + 11];
    }
    return o;
  },
  update(dt) {
    for (let i = Debris.list.length - 1; i >= 0; i--) {
      const b = Debris.list[i]; b.age += dt; if (b.hitT > 0) b.hitT -= dt;
      if (b.sleep) continue;
      const sub = 2, h = dt / sub;
      for (let s = 0; s < sub; s++) {
        b.vel[1] -= 17 * h;
        b.pos = vadd(b.pos, vmul(b.vel, h));
        const [x, y, z, w] = b.q, [a, c, d] = b.w, k = h * .5;
        b.q = [x + k * (a * w + c * z - d * y), y + k * (c * w + d * x - a * z), z + k * (d * w + a * y - c * x), w + k * (-a * x - c * y - d * z)];
        const L = Math.hypot(...b.q); b.q = b.q.map(v => v / L);
        const m = quatMat(b.q), g = Debris.ground(b.pos[0], b.pos[2], b.pos[1]), I = Math.max(.02, .4 * b.rad * b.rad);
        let deep = 0;
        for (const e of b.ext) {
          const r = rot(m, e), py = b.pos[1] + r[1] - g;
          if (py < 0) {
            deep = Math.max(deep, -py);
            const v = vadd(b.vel, vcross(b.w, r));
            if (v[1] < 0) {
              const rn = vcross(r, [0, 1, 0]), j = -(1 + (v[1] < -2 ? .22 : 0)) * v[1] / (1 + vdot(rn, rn) / I);
              const vt = [v[0], 0, v[2]], tl = vlen(vt);
              let P = [0, j, 0];
              if (tl > .001) { const td = vmul(vt, -1 / tl), rt = vcross(r, td), jt = Math.min(tl / (1 + vdot(rt, rt) / I), .6 * j); P = vadd(P, vmul(td, jt)); }
              b.vel = vadd(b.vel, P); b.w = vadd(b.w, vmul(vcross(r, P), 1 / I));
            }
          }
        }
        if (deep > 0) { b.pos[1] += deep * .5; b.w = vmul(b.w, 1 - 2.2 * h); b.vel[0] *= 1 - 1.5 * h; b.vel[2] *= 1 - 1.5 * h; }
      }
      if (b.pos[1] < -70) { Debris.list.splice(i, 1); continue; }
      if (vlen(b.vel) < .35 && vlen(b.w) < .6 || b.age > 7 && vlen(b.vel) < 2) { b.still += dt; if (b.still > .35) { b.sleep = true; b.baked = null; Debris.dirty = true; } } else b.still = 0;
    }
  }
};
