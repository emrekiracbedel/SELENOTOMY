'use strict';
// ───────────── sahneyi kurup çizen katman: kamera, efektler, ölüm ve son sahneleri ─────────────
const View = (() => {
  const v = { cam: { tgt: [120.5, 1, 200], yaw: Math.PI / 4, pitch: .74, viewH: 12 }, zoom: 1, yakin: 1, drop: 0, shakeK: 1, mono: false, bright: 1, t: 0, cls: 0 };
  const C = { amber: 0xffb04a, red: 0xe0243a, ice: 0xdfe8ff, lilac: 0xc4b2ff, soul: 0x9fe8d0, fog: 0x9fb4ff };
  const sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const I = (mesh, x, y, z, sx, sy, sz, o = {}) => R.inst(mesh, M.trs(x, y, z, o.a || 0, o.b || 0, o.c || 0, sx, sy, sz), o.l ?? .8, o.m ?? 9, o.r || 0, o.e || 0, o.id || 0, o.t);
  const near = (x, z, r) => Math.abs(x - v.cam.tgt[0]) < r && Math.abs(z - v.cam.tgt[2]) < r;

  // Kor: ortadan yarılmış bir taş, yarığın içinde sönmeyen ateş
  function kor(k, t) {
    const y = k.y, on = k.lit, a = .7, cx = Math.cos(a), sx = Math.sin(a); for (const s of [-1, 1]) I(FRUS, k.x + cx * s * .42, y + .42, k.z - sx * s * .42, .62, .95, .86, { a, c: -s * .24, t: 0x8b96b4, l: .85 });
    I(BOX, k.x, y + .2, k.z, .2, .5, .7, { a, m: 10, e: on ? 1 : .5, t: C.amber, l: on ? 1 : .6 }); if (!on) return;
    for (let i = 0; i < 6; i++) { const f = .55 + .45 * Math.sin(t * (6 + i * 1.3) + i * 2.1), q = (i - 2.5) * .11; I(CONE, k.x + sx * q + Math.sin(t * 5 + i) * .04, y + .62 + f * .32, k.z + cx * q, .2, .6 + f * .75, .2, { m: 10, e: 1, t: i % 3 ? C.amber : 0xff7a3c, l: 1, c: Math.sin(t * 3 + i) * .12 }); }
    R.lights.push([k.x + Math.sin(t * 7) * .05, y + 1.5, k.z + Math.cos(t * 6) * .05, 12, 3.1 + .3 * Math.sin(t * 9) + .14 * Math.sin(t * 23), 0xff9a3c]);
    for (let i = 0; i < 64; i++) { const q = (t * (.7 + (i % 7) * .09) + i * .618) % 1, an = i * 2.4 + t * .6, r = (.34 + .12 * (i % 3)) * (1 - q * .8), sw = Math.sin(t * 5 + i + q * 6) * .12 * q, h = y + .45 + q * 1.9, X = k.x + Math.sin(an) * r + sw, Z = k.z + Math.cos(an) * r, L = .34 * (1 - q) + .08; R.line(X, h, Z, X + sw * .6 - Math.sin(an) * r * .25, h + L, Z - Math.cos(an) * r * .25, 1.7 - q * .7, q < .25 ? 0xffe9a8 : q < .55 ? 0xffb04a : q < .8 ? 0xff7a3c : 0xd8402c, 1 - q * q * .7); }
    if (Math.random() < .12) G.bits.push({ x: k.x + rnd(-.2, .2), y: y + 1.1, z: k.z + rnd(-.2, .2), vx: rnd(-.3, .3), vy: rnd(.6, 1.4), vz: rnd(-.3, .3), l: rnd(.6, 1.4), s: .05, red: 0, em: 1, g: -.4, tint: C.amber });
  }
  // mühürlü taş: çözülünce yere iner
  function seal(g, t) {
    const k = g.open ? g.openT === undefined ? 1 : sm(0, 1.5, G.t - g.openT) : 0; if (k >= 1) return; const az = g.face[0] !== 0, y = g.y - k * g.hh, n = g.n, lit = g.id === 'm_can' ? Giz.seq.length : g.open ? n : 0, fx = g.face[0] * .3, fz = g.face[1] * .3;
    for (const [x, z] of g.cells) { I(BOX, x + .5, y + g.hh / 2, z + .5, az ? .5 : 1.01, g.hh, az ? 1.01 : .5, { m: 1, t: 0x9aa6d0, l: .85 }); for (const h of [.14, .5, .86]) I(BOX, x + .5, y + g.hh * h, z + .5, az ? .6 : 1.02, .1, az ? 1.02 : .6, { m: 7, t: 0x6f7ba6, l: .8 }); }
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * .42, X = g.x + (az ? fx : u), Z = g.z + (az ? u : fz), on = i < lit || g.open, o = { m: on ? 10 : 0, e: on ? 1 : .35 + .12 * Math.sin(t * 1.7 + i), t: on ? C.amber : 0x8fb4ff, l: 1 }; if (g.id === 'm_can') { I(CONE, X, y + g.hh * .7, Z, .2, .24, .2, o); I(BOX, X, y + g.hh * .7 - .13, Z, az ? .1 : .24, .05, az ? .24 : .1, o); } else { I(BOX, X, y + g.hh * .66, Z, az ? .08 : .15, .34, az ? .15 : .08, o); I(SPH, X, y + g.hh * .66 + .25, Z, .13, .14, .13, o); } } if (near(g.x, g.z, 18)) R.lights.push([g.x + g.face[0], g.y + 1.6, g.z + g.face[1], 3.2, .5, 0x8fb4ff]);
  }
  // sırlar: sandıklar, duvar çatlaklarından sızan toz, kandil
  function secrets(t) {
    for (const c of World.chests) if (!c.fresh && Giz.seen(c) && near(c.x, c.z, 20)) body(Giz.body(c), .66);
    for (const q of World.wisps) if (!q.s.open && near(q.x, q.z, 15)) for (let j = 0; j < 9; j++) { const r = hash2(j * 7 + 1, q.x | 0), p = (t * (.16 + .1 * r) + r * 9) % 1, u = (hash2(j, 5 + (q.z | 0)) - .5) * q.w, h = q.y + .15 + hash2(j + 3, 2) * (q.hh - .5) - p * .25, d = .46 + p * 1.1, sx = q.f[1] ? u : 0, sz = q.f[0] ? u : 0, x = q.x + sx + q.f[0] * d, z = q.z + sz + q.f[1] * d; R.line(x, h, z, x + q.f[0] * .22, h - .05, z + q.f[1] * .22, 1.5, 0xdfe7fb, .8 * Math.sin(p * Math.PI)); }
    const h = World.puz.heykel; if (h && Giz.mum && near(h.mum.x, h.mum.z, 18)) { const m = h.mum; for (let i = 0; i < 3; i++) I(CONE, m.x + (i - 1) * .16, (m.cutY ?? m.y + 1.26) + .1 + (i % 2) * .12, m.z, .09, .24 + .05 * Math.sin(t * 9 + i * 2), .09, { m: 10, e: 1, t: C.amber, l: 1 }); R.lights.push([m.x, m.y + 1.7, m.z, 6, 1.3 + .1 * Math.sin(t * 8), 0xff9a3c]); }
  }
  function gate(g, t) {
    if (g.kind === 'seal') return seal(g, t); if (g.open) return; const xs = new Set(g.cells.map(c => c[0])).size, zs = new Set(g.cells.map(c => c[1])).size, alongZ = zs >= xs; const souls = g.kind === 'great' && G.S ? GREAT.filter(k => G.has(k)).length : 0;
    g.cells.forEach(([x, z], i) => {
      const y = World.hAt(x, z); if (y <= VOID) return; const X = x + .5, Z = z + .5;
      if (g.kind === 'fog') I(BOX, X, y + 1.55, Z, 1.06, 3.1, 1.06, { m: 12, l: .62, e: .22, t: C.fog });
      if (g.kind === 'fog' && near(X, Z, 20)) for (let j = 0; j < 9; j++) { const r = hash2(i * 9 + j, 3), q = (t * (.1 + .07 * r) + r * 7) % 1, a = r * TAU + j, d = .5 * hash2(j, i + 5), h0 = y + .05 + q * 2.6, w = k => [X + Math.sin(a) * d + Math.sin(t * .9 + j + k * 1.7) * .16, h0 + k * .24, Z + Math.cos(a) * d + Math.cos(t * .8 + j + k * 1.3) * .16], al = .62 * Math.sin(q * Math.PI); for (let k = 0; k < 3; k++) R.line(...w(k), ...w(k + .8), 1.3, 0xb9c8f2, al); }
      else if (g.kind === 'great') { I(BOX, X, y + 2.6, Z, alongZ ? .8 : 1.02, 5.2, alongZ ? 1.02 : .8, { m: 1, t: 0x8f97c8, l: .8 }); if (i % 2) { const lit = (i >> 1) < souls; I(BOX, X, y + 2.4, Z, alongZ ? .9 : .14, 3.2, alongZ ? .14 : .9, { m: 10, e: lit ? 1 : .25 + .1 * Math.sin(t * 2 + i), r: lit ? .2 : 1, t: lit ? C.amber : C.red, l: .9 }); } }
      else { I(BOX, X, y + 1.5, Z, alongZ ? .3 : 1, 3, alongZ ? 1 : .3, { m: 4, t: 0x9a7350, l: .85 }); for (const h of [.6, 2.3]) I(BOX, X, y + h, Z, alongZ ? .38 : 1.02, .2, alongZ ? 1.02 : .38, { m: 7, t: g.kind === 'lock' ? 0xb0703a : 0x8f9db8, l: .9 }); }
    });
  }
  const ringQ = (x, y, z, r0, r1, l, red, em, tint, n = 40) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (q, r) => { const X = x + Math.sin(q) * r, Z = z + Math.cos(q) * r; return [X, y, Z]; }; R.quad(p(a, r0), p(b, r0), p(b, r1), p(a, r1), l, red, em, 0, tint); } };
  const strip = (a, b, y, w, l, red, em, tint) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = hyp(dx, dz) || 1, nx = -dz / L * w, nz = dx / L * w; R.quad([a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz], l, red, em, 0, tint); };

  function effects(t) {
    for (const f of G.fx) {
      const y = (f.y ?? 0) + .06, k = sat(f.t / (f.T || 1));
      if (f.k === 'ring') { if (f.wait > 0) continue; const s = 1 - f.r / f.r1 * .5; ringQ(f.x, y + .04, f.z, f.r - .28, f.r + .22, s, f.own ? 0 : 1, 1, f.own ? C.ice : C.red); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + f.r; I(CONE, f.x + Math.sin(a) * f.r, y + .2, f.z + Math.cos(a) * f.r, .2, .5 * s, .2, { m: 10, e: 1, r: f.own ? 0 : 1, t: f.own ? C.ice : C.red }); } }
      else if (f.k === 'zone' || f.k === 'mark') { if (f.t < 0) continue; ringQ(f.x, y, f.z, f.r - .09, f.r, .9, 1, .9, C.red, 30); ringQ(f.x, y - .01, f.z, 0, f.r * k, .5, 1, .4, C.red, 24); }
      else if (f.k === 'line') { const hot = f.t > f.T; strip(f.a, f.b, y + (hot ? .9 : 0), hot ? .16 * (1 - (f.t - f.T) / .25) + .02 : .025 + .02 * k, 1, hot ? .1 : 1, 1, hot ? C.ice : C.red); if (!hot) strip(f.a, f.b, y - .01, f.w * k, .4, 1, .3, C.red); }
      else if (f.k === 'acut') { const L = 17, c = [f.x + f.n[0] * f.d, f.z + f.n[1] * f.d], a = [c[0] - f.n[1] * L, c[1] + f.n[0] * L], b = [c[0] + f.n[1] * L, c[1] - f.n[0] * L]; strip(a, b, y, .06 + .2 * k + (f.done ? .5 : 0), 1, f.done ? 0 : 1, 1, f.done ? C.ice : C.red); for (let i = 1; i < 7; i++) strip([a[0] + f.n[0] * i * 2, a[1] + f.n[1] * i * 2], [b[0] + f.n[0] * i * 2, b[1] + f.n[1] * i * 2], y, .03, .5 + .4 * Math.sin(t * 9 - i), 1, .8, C.red); }
      else if (f.k === 'blast') ringQ(f.x, y + .1, f.z, f.r * k * .7, f.r * (.4 + .6 * k), 1 - k, .25, 1, C.amber, 30);
    }
    for (const q of G.proj) {
      if (q.wait > 0) { I(SPH, q.x, q.y, q.z, .3, .3, .3, { m: 10, e: .6, r: 1, t: C.red }); continue; } const a = Math.atan2(q.vx, q.vz), red = q.own ? 0 : 1, tn = q.own ? C.lilac : C.red;
      if (q.k === 'arrow' || q.k === 'needle' || q.k === 'knife') { const L = q.k === 'arrow' ? .9 : q.k === 'needle' ? .7 : .4; I(BOX, q.x, q.y, q.z, .07, .07, L, { a, m: 7, e: .5, t: q.k === 'arrow' ? 0xe8d8b0 : C.ice, l: 1, id: .6 }); const s = [Math.sin(a), Math.cos(a)]; strip([q.x - s[0] * .3, q.z - s[1] * .3], [q.x - s[0] * 1.7, q.z - s[1] * 1.7], q.y, .025, .6, red, .7, tn); }
      else if (q.k === 'bomb') { I(SPH, q.x, q.y, q.z, .3, .34, .3, { m: 4, t: 0xc9824a, l: 1, id: .6, a: t * 9, b: t * 12 }); I(CONE, q.x, q.y + .28, q.z, .12, .24, .12, { m: 10, e: 1, t: C.amber }); R.lights.push([q.x, q.y, q.z, 4, .9, C.amber]); }
      else if (q.k === 'orb') { I(SPH, q.x, q.y, q.z, q.r * 1.7, q.r * 1.7, q.r * 1.7, { m: 10, e: 1, r: red * .7, t: tn, l: 1 }); R.lights.push([q.x, q.y, q.z, 4, .8, tn]); }
      else if (q.k === 'wave') { const n = 12, d = [Math.sin(a), Math.cos(a)], P = (i, w) => { const s = (i / n - .5) * 2, bow = (1 - s * s) * .9 - w * (1 - s * s * .7); return [q.x + d[1] * s * q.r * 1.15 + d[0] * bow, q.y + s * (q.tilt || 0) * q.r, q.z - d[0] * s * q.r * 1.15 + d[1] * bow]; }; for (let i = 0; i < n; i++) R.quad(P(i, 0), P(i + 1, 0), P(i + 1, .55), P(i, .55), 1, red, 1, 0, q.own ? C.ice : C.red); R.lights.push([q.x, q.y, q.z, 5, .9, tn]); }
    }
    for (const b of G.bits) if (near(b.x, b.z, 17)) { const s = b.s * (b.l < .3 ? b.l / .3 : 1); I(BOX, b.x, b.y, b.z, s, s, s, { m: b.em > .6 ? 10 : 0, e: b.em, r: b.red, t: b.tint || (b.red ? C.red : b.home ? C.soul : C.ice), l: .9, a: b.x * 9, id: b.red ? .5 : 0 }); }
    for (const [x, y, z, s, a] of G.decals) if (near(x, z, 15)) I(CYL, x, y + .012, z, s * 2, .02, s * 1.5, { m: 14, r: 1, t: 0xb01424, l: .8, a });
  }
  function trail(e, red, tint) { const T = e.trail; if (!T) return; for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], k = 1 - (G.t - b.t) / .15; if (k <= 0) continue; R.quad(a.a, b.a, b.b, a.b, .25 + .75 * k, red, .9 * k, 0, tint); } }
  const body = (e, id, P) => Rig.parts(e, (m, mt, l, mat, r, em, g, tint, fl) => R.inst(m, mt, l, mat, r, em, id, tint, fl), P);

  function debris() {
    if (Debris.dirty) { const L = Debris.list.filter(b => b.sleep).map(b => b.baked || (b.baked = Debris.bake(b))), n = L.reduce((s, a) => s + a.length, 0), f = new Float32Array(Math.max(n, 13)); let o = 0; for (const a of L) { f.set(a, o); o += a.length; } R.setSleep(n ? f : new Float32Array(0)); Debris.dirty = false; }
    for (const b of Debris.list) if (!b.sleep && near(b.pos[0], b.pos[2], 22)) R.raw(Debris.bake(b));
  }

  // Terzi'nin ağları: noktalı ince iplikler
  let web = null; const webs = () => {
    const a = World.arenas.find(q => q.id === 'terzi'), L = [], rn = RNG(41), dot = (p, q) => { const d = vsub(q, p), l = vlen(d), n = Math.max(1, Math.round(l / .2)); for (let i = 0; i < n; i++) L.push([...vadd(p, vmul(d, (i + .1) / n)), ...vadd(p, vmul(d, (i + .55) / n))]); };
    for (let k = 0; k < 7; k++) { const an = k / 7 * TAU + .3, R = a.r - .6, c = [a.cx + Math.sin(an) * R, a.y + rn.r(2.4, 3.6), a.cz + Math.cos(an) * R], h = [Math.cos(an), 0, -Math.sin(an)], v = vnorm([-Math.sin(an) * .35, 1, -Math.cos(an) * .35]), S = 10, rad = [...Array(S)].map(() => rn.r(2.1, 3.3)), P = (i, f) => { const b = i / S * TAU, r = rad[i % S] * f; return vadd(c, vadd(vmul(h, Math.cos(b) * r), vmul(v, Math.sin(b) * r))); }; for (let i = 0; i < S; i++) { dot(c, P(i, 1.25)); for (let g = 1; g < 7; g++) { const A = P(i, g / 6.5), B = P(i + 1, g / 6.5), m = vmul(vadd(A, B), .5), M2 = vadd(m, vmul(vsub(c, m), .1)); dot(A, M2); dot(M2, B); } } }
    for (let k = 0; k < 5; k++) { const p = rn.r(0, TAU), q = p + rn.r(1.6, 3.4), y = rn.r(4.4, 6.2); dot([a.cx + Math.sin(p) * a.r, a.y + y, a.cz + Math.cos(p) * a.r], [a.cx + Math.sin(q) * a.r, a.y + y + rn.r(-1, 1), a.cz + Math.cos(q) * a.r]); }
    return { x: a.cx, z: a.cz, L };
  };
  function scene(t) {
    web = web && web.w === World.arenas ? web : { ...webs(), w: World.arenas }; if (near(web.x, web.z, 30)) for (let i = 0; i < web.L.length; i++) { const l = web.L[i], k = .42 + .3 * Math.sin(t * 1.1 + i * .02); R.line(l[0], l[1], l[2], l[3], l[4], l[5], 1.2, 0xd4e2ff, k); }
    for (const l of World.lights) if (near(l[0], l[2], 34)) R.lights.push(l); for (const k of World.kors) if (near(k.x, k.z, 24)) kor(k, t); for (const g of World.gates) if (near(g.x, g.z, 30)) gate(g, t); if (!G.S) return; secrets(t);
    for (const i of World.items) if (!G.S.items[i.id] && near(i.x, i.z, 20)) { const b = Math.sin(t * 2.2 + i.x) * .07; I(SPH, i.x, i.y + .38 + b, i.z, .2, .26, .2, { m: 10, e: 1, t: C.lilac, l: 1 }); ringQ(i.x, i.y + .05, i.z, .22, .3, .7, 0, .7, C.lilac, 14); R.lights.push([i.x, i.y + .8, i.z, 3, .55, C.lilac]); }
    const s = G.S.stain; if (s && near(s.x, s.z, 20)) { const y = World.hAt(s.x, s.z); for (let i = 0; i < 5; i++) { const a = t * 1.3 + i * TAU / 5; I(SPH, s.x + Math.sin(a) * .3, y + .45 + Math.sin(t * 2 + i) * .18, s.z + Math.cos(a) * .3, .15, .2, .15, { m: 10, e: 1, t: C.soul, l: 1 }); } R.lights.push([s.x, y + .7, s.z, 4, .8, C.soul]); }
    for (const e of G.foes) if (near(e.x, e.z, 22)) { body(e.swell ? { ...e, look: { ...e.look, bulk: e.look.bulk * (1 + (1 - e.dying) * .4) } } : e, e.f.boss ? .72 : .66); trail(e, .85, C.red); if (e.f.boss) R.lights.push([e.x, e.y + 2.2 * e.scale, e.z, 8, .6, 0xc4d4ff]); }
    for (const n of G.npcs) if (near(n.x, n.z, 20)) body(n, .62); for (const h of G.heads) if (near(h.x, h.z, 20)) body({ ...h, y: h.y - 1.34, yaw: .6, scale: 1, clock: t, spd: 0, walk: 0, act: null, lost: { aR: 1, aL: 1, wp: 1, body: 1, legs: 1 }, wpModel: 'none', reach: .5 }, .62);
    if (G.threadUp || G.state === 'ending' && G.endHow === 'bagla') { const x = G.endX(), z = G.endZ(), y = World.hAt(x, z); for (let i = 0; i < 14; i++) I(BOX, x + Math.sin(t * 1.4 + i * .5) * .05 * i * .3, y + i * 1.1 + .5, z, .05, 1.15, .05, { m: 10, e: 1, t: 0xfff2f4, l: 1 }); R.lights.push([x, y + 2, z, 6, 1, 0xfff2f4]); }
    const p = G.pl; if (p && !p.gone) { body(p, 1); trail(p, 0, C.ice); Mola.draw(t, { I, C }); } if (p) R.lights.push([p.x, p.y + 1.8, p.z, 7, .6, 0xc4d4ff]); effects(t);
  }

  // ── kamera ──
  v.reset = () => { if (G.pl) v.cam.tgt = [G.pl.x, G.pl.y + .8, G.pl.z]; };
  function follow(dt) {
    const p = G.pl, b = G.boss, H0 = b ? (b.scale > 2 ? 17 : 15) : G.zone === 7 ? 10.5 : 12.5; let x = p.x, z = p.z, y = p.y + .8; const L = G.lock || b; if (L && G.state === 'play') { const d = dist(p, L), k = Math.min(.5, 4.2 / (d + .1)) * .86; x = lerp(p.x, L.x, k); z = lerp(p.z, L.z, k); } else if (G.state === 'play' && G.I && G.I.aim !== null && G.I.aimD) { const d = Math.min(1.6, G.I.aimD * .14); x += Math.sin(G.I.aim) * d; z += Math.cos(G.I.aim) * d; }
    if (G.state === 'dead') { const q = Debris.list.filter(d => d.id === .3).pop(); if (q && !G.fell) { x = lerp(x, q.pos[0], .5); z = lerp(z, q.pos[2], .5); } } const k = 1 - Math.exp(-dt * (G.state === 'dead' ? 2.5 : 7)), T = v.cam.tgt; if (hyp(T[0] - x, T[2] - z) > 22) v.cam.tgt = [x, y, z]; else { T[0] = lerp(T[0], x, k); T[1] = lerp(T[1], y, k * .7); T[2] = lerp(T[2], z, k); }
    // tekerlek hemen karşılık bulur; ölüm, oturma, boss gibi geçişler ağır kalır
    const eski = v.yakin; v.yakin = Math.abs(v.zoom - eski) < .001 ? v.zoom : lerp(eski, v.zoom, 1 - Math.exp(-dt * 11)); v.cam.viewH *= v.yakin / eski;
    const want = G.state === 'dead' ? 6.4 : H0 * (Dokun.on ? .9 : 1) * v.yakin * (p.sit && !(p.act && p.act.type === 'rest') ? (1 - .26 * smooth(p.sit)) * (1 + Mola.uzak()) : 1); v.cam.viewH = lerp(v.cam.viewH, want, 1 - Math.exp(-dt * 2)); if (Math.abs(v.cam.viewH - want) < .02) v.cam.viewH = want;
  }

  // çimeni kim, nerede yatırıyor: [x, z, yarıçap, dışa yürüyen titreşimin yarıçapı]
  function otlar(L, p) {
    const at = (x, z, r, w = 0) => L.length < 10 && L.push([x, z, r, w]);
    if (p.hold) for (const k of [.45, 1.35]) { const q = M.pt(p.hold, [0, k, 0]), h = q[1] - World.hAt(q[0], q[2]); at(q[0], q[2], 1.25 * sat(1.25 - h * .8)); } else at(p.x, p.z, p.gone ? 0 : 1.15);
    for (let i = G.ezik.length - 1; i >= 0; i--) { const q = G.ezik[i], a = G.t - q.t; if (a < 0 || a > 4.2) continue; const r = 1.2 * smooth(a / .06) * (1 + .5 * Math.exp(-a * 5) + .1 * Math.sin(a * 17) * Math.exp(-a * 2.6)) * (1 - smooth((a - 1.3) / 2.7)), w = a < .9 ? .3 + a * 7.4 : 0; at(q.x - q.f[0] * .45, q.z - q.f[1] * .45, r, w); at(q.x + q.f[0] * .45, q.z + q.f[1] * .45, r); }
    for (const n of G.npcs) if (n.mad && near(n.x, n.z, 14)) at(n.x, n.z, 1.2);
  }

  // ── kare ──
  v.ti = { ex: .2, ey: 1.4, ez: 8, hx: -2.1, hz: 2.2, bx: 2.8, bz: -6.8, by: -.5, bs: 3.2, ya: -.42, yw: 0, pi: -.08, fov: .74, far: 13, amb: .08, moon: .16, lr: 12, li: 1 };
  const TL = { beast: 1, big: 1, noArc: 1, gape: .55, lum: .42, col: [0, 0, 0xa89c88, 0x6a5140] };
  v.frame = (dt, mode) => {
    if (!R.ok) return; v.t += dt; const t = v.t; R.begin(); const fx = { t, drop: v.drop, mono: v.mono, bright: v.bright, rip: [], push: [] };
    if (mode === 'title') { // Kor başında tek başına biri, arkasında karanlıkta nefes alan dev
      const K = World.kors.find(k => k.id === 'esik'), kx = K.x, kz = K.z, gy = K.y, T = v.ti, narrow = innerWidth < innerHeight * 1.1, br = Math.sin(t * .85);
      const eye = [kx + T.ex + Math.sin(t * .07) * .35, gy + T.ey + Math.sin(t * .11) * .05, kz + T.ez + (narrow ? 4 : 0)]; v.cam.tgt = [kx, gy + 1, kz - 2];
      for (const l of World.lights) if (near(l[0], l[2], 12) && hyp(l[0] - kx, l[2] - kz) > 1) R.lights.push(l); kor({ ...K, lit: true }, t); R.lights.push([kx, gy + 2.4, kz - 1.4, T.lr, T.li + .12 * Math.sin(t * 8), 0xff8a3c]);
      const c = CLASSES[0], hx = kx + T.hx, hz = kz + T.hz; body({ x: hx, z: hz, y: World.hAt(hx, hz), yaw: Math.atan2(kx - hx, kz - hz), scale: 1, clock: t, spd: 0, walk: 0, act: { type: 'rest', t: 1, T: 1e9 }, lost: {}, look: { ...c.look }, wpModel: 'sword', reach: 1.35, trail: [] }, 1);
      const q = FOES.tazib, bx = kx + T.bx, bz = kz + T.bz; body({ x: bx, z: bz, y: gy + T.by + br * .07, yaw: T.ya + Math.sin(t * .16) * .07, scale: T.bs * (1 + br * .006), clock: t * .5, spd: 0, walk: 0, act: null, lost: {}, look: TL, f: q, foe: 1, beast: 1, wpModel: 'none', reach: 1, trail: [] }, .72);
      if (Math.random() < .25) G.bits.length < 60 && G.bits.push({ x: kx + rnd(-.4, .4), y: gy + 1, z: kz + rnd(-.3, .3), vx: rnd(-.4, .4), vy: rnd(.7, 1.7), vz: rnd(-.3, .5), l: rnd(1.5, 3.2), s: .035, red: 0, em: 1, g: -.25, tint: C.amber });
      for (const b of G.bits) { b.l -= dt; b.x += (b.vx + Math.sin(t * 2 + b.z * 9) * .2) * dt; b.y += b.vy * dt; b.z += b.vz * dt; const k = Math.min(1, b.l); R.line(b.x, b.y, b.z, b.x + b.vx * .05, b.y + .06, b.z, 1.5, 0xffa040, k); } G.bits = G.bits.filter(b => b.l > 0);
      R.frame({ tgt: [kx, gy + 1, kz - 2], yaw: T.yw + Math.sin(t * .07) * .02, pitch: T.pi, persp: { eye, fov: T.fov }, far: 60 }, { ...fx, center: [kx, gy + 1, kz], far: T.far, amb: T.amb, moon: T.moon, split: 0, moonR: .0001, moonP: [9, 9], push: [[hx, hz, 1, 0], [kx, kz, 1.1, 0]], cloud: .3, vig: 1.5 }); return;
    }
    if (mode === 'create') {
      const c = CLASSES[v.cls], W = WEAPONS[c.wp], x = 118.5, z = 198.5, y = World.hAt(x, z), asp = innerWidth / innerHeight, wide = asp > 1.1, H = wide ? 3.5 : 5.4, yaw = Math.PI / 4; const e = { x, z, y, yaw: yaw + .35 + Math.sin(t * .5) * .7, scale: 1, clock: t, spd: 0, walk: 0, act: v.pose ? { type: 'atk', m: v.pose.m, t: v.pose.t, delay: 0, hit: new Set() } : null, lost: {}, look: { ...c.look, shield: c.shield && !W.two }, wpModel: W.model, reach: W.reach, two: W.two, dual: W.dual, trail: [] };
      if (v.pose) { v.pose.t += dt; if (v.pose.t > Rig.total(v.pose.m, 0)) v.pose = null; } const off = wide ? H * asp * .235 : 0, oy = wide ? 0 : -H * .24; const cam = { tgt: [x + Math.cos(yaw) * off, y + .95 + oy, z - Math.sin(yaw) * off], yaw, pitch: .42, viewH: H }; v.cam.tgt = [x, y, z]; body(e, 1); for (const l of World.lights) if (near(l[0], l[2], 30)) R.lights.push(l); R.lights.push([x + .8, y + 2.6, z + 1.8, 7, 1.1, 0xd4e0ff], [x - 1.6, y + 1, z - .4, 5, .9, C.amber]); R.frame(cam, { ...fx, center: [x, y + 1, z], push: [[x, z, 1, 0]], far: 12, amb: .22, moon: .7, vig: 1.6 }); return;
    }
    const p = G.pl; if (mode === 'ending') {
      const T = G.endT, how = G.endHow, rise = sm(.5, 7, T), x = G.endX(), z = G.endZ(), y = World.hAt(x, z); v.cam.tgt = [x, y, z]; scene(t); debris(); const eye = [x + Math.sin(t * .07) * 2, y + 2.2 + rise * 5, z + 13 + rise * 6]; const sp = how === 'kes' ? .03 + sm(2.5, 13, T) * .55 : .03 * (1 - sm(3, 8, T));
      R.frame({ tgt: [x, y + 2, z], yaw: Math.sin(t * .06) * .05, pitch: -.1 - rise * .08, persp: { eye, fov: .9 }, far: 150 }, { ...fx, center: [x, y, z], far: 60, amb: .3 + (how === 'bagla' ? .25 * rise : 0), moon: 1, split: sp, moonR: .3, moonP: [0, .17], cloud: how === 'kes' ? 1 : .4, flash: G.flash, shake: how === 'kes' ? .25 * sm(2, 4, T) * (1 - sm(9, 13, T)) : 0, fade: 1 - .55 * sm(5, 8, T), vig: 1.1 }); return;
    }
    follow(Math.max(dt, .001)); scene(t); debris(); const z7 = G.zone === 7, z4 = G.zone === 4; otlar(fx.push, p); for (const e of G.foes) if (fx.push.length < 10 && near(e.x, e.z, 14)) fx.push.push([e.x, e.z, .9 * Math.sqrt(e.scale) + .2, 0]); fx.rip = G.rip.filter(r => G.t - r[2] < 2.6).map(r => [r[0], r[1], t - (G.t - r[2]), r[3]]);
    if (v.wT === undefined || t - v.wT > .3) { v.wT = t; v.wH = World.waterNear(v.cam.tgt[0], v.cam.tgt[2]); } const dead = G.state === 'dead', D = G.dieT;
    R.frame(v.cam, { ...fx, center: [p.x, p.y + 1, p.z], dl: Mola.dalga(), waterH: v.wH, amb: z7 ? .2 : z4 ? .28 : .3, moon: z7 ? .12 : z4 ? .65 : .8, far: z7 ? 20 : 28, shake: G.shake * v.shakeK * .8, hurt: G.state === 'play' ? Math.max(G.hurt, p.hp < G.maxHp() * .25 ? .35 + .15 * Math.sin(t * 5) : 0) : 0, flash: G.flash * .55, focus: dead ? sm(.5, 1.5, D) : 0, cut: dead ? sm(2, 2.35, D) * .62 + sm(2.35, 9, D) * .12 : 0, cutA: 1.36, glitch: G.boss && G.boss.phase2 && G.boss.act && G.boss.act.type === 'taunt' ? .4 : 0, vig: dead ? 1.8 : 1.1 });
  };
  return v;
})();
