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
    const y = k.y, on = k.lit, a = k.a ?? .7, cx = Math.cos(a), sx = Math.sin(a); for (const s of [-1, 1]) I(FRUS, k.x + cx * s * .42, y + .42, k.z - sx * s * .42, .62, .95, .86, { a, c: -s * .24, t: 0x8b96b4, l: .85 });
    I(BOX, k.x, y + .2, k.z, .2, .5, .7, { a, m: 10, e: on ? 1 : .5, t: C.amber, l: on ? 1 : .6 }); if (!on) return;
    for (let i = 0; i < 6; i++) { const f = .55 + .45 * Math.sin(t * (6 + i * 1.3) + i * 2.1), q = (i - 2.5) * .11; I(CONE, k.x + sx * q + Math.sin(t * 5 + i) * .04, y + .62 + f * .32, k.z + cx * q, .2, .6 + f * .75, .2, { m: 10, e: 1, t: i % 3 ? C.amber : 0xff7a3c, l: 1, c: Math.sin(t * 3 + i) * .12 }); }
    R.lights.push([k.x + Math.sin(t * 7) * .05, y + 1.5, k.z + Math.cos(t * 6) * .05, 12, 3.1 + .3 * Math.sin(t * 9) + .14 * Math.sin(t * 23), 0xff9a3c]);
    for (let i = 0; i < 64; i++) { const q = (t * (.7 + (i % 7) * .09) + i * .618) % 1, an = i * 2.4 + t * .6, r = (.34 + .12 * (i % 3)) * (1 - q * .8), sw = Math.sin(t * 5 + i + q * 6) * .12 * q, h = y + .45 + q * 1.9, X = k.x + Math.sin(an) * r + sw, Z = k.z + Math.cos(an) * r, L = .34 * (1 - q) + .08; R.line(X, h, Z, X + sw * .6 - Math.sin(an) * r * .25, h + L, Z - Math.cos(an) * r * .25, 1.7 - q * .7, q < .25 ? 0xffe9a8 : q < .55 ? 0xffb04a : q < .8 ? 0xff7a3c : 0xd8402c, 1 - q * q * .7); }
    if (Math.random() < .12) G.bits.push({ x: k.x + rnd(-.2, .2), y: y + 1.1, z: k.z + rnd(-.2, .2), vx: rnd(-.3, .3), vy: rnd(.6, 1.4), vz: rnd(-.3, .3), l: rnd(.6, 1.4), s: .05, red: 0, em: 1, g: -.4, tint: C.amber });
  }
  // düşen ruhlar: çimenin üstünde dönen közler, göğe yükselen ışık ve yerde yayılan halka. Uzaktan da görünsün diye sütun uzundur
  // ölüm anında bedenin kesilişini örtmesin diye yavaş yavaş belirir
  function ruhlar(s, t) {
    const y = World.hAt(s.x, s.z), k = G.state === 'dead' ? sm(.9, 2.8, G.dieT) : 1, nb = .5 + .5 * Math.sin(t * 2.6);
    for (let i = 0; i < 6; i++) { const a = t * 1.5 + i * TAU / 6, r = .42 + .06 * Math.sin(t * 2 + i * 2), q = .17 + .07 * k; I(SPH, s.x + Math.sin(a) * r, y + .55 + .35 * k + Math.sin(t * 2 + i) * .2, s.z + Math.cos(a) * r, q, q * 1.35, q, { m: 10, e: 1, t: C.soul, l: 1 }); }
    R.lights.push([s.x, y + 1.1, s.z, 4 + 6 * k, .8 + (1.5 + .5 * nb) * k, C.soul]); if (k <= 0) return;
    const c = .3 + .05 * nb; I(SPH, s.x, y + .95, s.z, c * k, c * 1.5 * k, c * k, { m: 10, e: 1, t: 0xe6fff6, l: 1 });
    const h = t * .55 % 1; for (const e of [h, (h + .5) % 1]) ringQ(s.x, y + .06, s.z, .3 + e * 1.9, .42 + e * 1.9 + .14 * (1 - e), (1 - e) * k, 0, (1 - e) * k, C.soul, 28);
    for (let i = 0; i < 110; i++) { const q = (t * (.14 + (i % 5) * .025) + i * .618) % 1, a = i * 2.4 + t * .8 + q * 2.6, r = (.62 - .4 * q) * (.35 + .33 * (i % 3)), X = s.x + Math.sin(a) * r, Z = s.z + Math.cos(a) * r, H = y + .3 + q * 7, L = .5 + .8 * (1 - q); R.line(X, H, Z, X - Math.sin(a) * .05, H + L, Z - Math.cos(a) * .05, 3.6 - q * 1.8, q < .22 ? 0xf0fff9 : i % 4 ? C.soul : 0x5fd8b8, Math.min(1, q * 8) * (1 - q * q) * k); }
  }
  // mühürlü taş: çözülünce yere iner
  function seal(g, t) {
    const k = g.open ? g.openT === undefined ? 1 : sm(0, 1.5, G.t - g.openT) : 0; if (k >= 1) return; const az = g.face[0] !== 0, y = g.y - k * g.hh, n = g.n, goz = World.puz.goz.goz.find(q => q.gate === g), lit = g.id === 'm_can' ? Giz.seq.length : g.open ? n : 0, fx = g.face[0] * .3, fz = g.face[1] * .3;
    for (const [x, z] of g.cells) { I(BOX, x + .5, y + g.hh / 2, z + .5, az ? .5 : 1.01, g.hh, az ? 1.01 : .5, { m: 1, t: 0x9aa6d0, l: .85 }); for (const h of [.14, .5, .86]) I(BOX, x + .5, y + g.hh * h, z + .5, az ? .6 : 1.02, .1, az ? 1.02 : .6, { m: 7, t: 0x6f7ba6, l: .8 }); }
    if (goz) { // kapalı göz: ışık değdikçe aralanır
      const d = g.open ? 1 : goz.dolu || 0, Y = y + g.hh * .62, at = (u, h, o) => I(BOX, g.x + (az ? fx * 1.2 : u), Y + h, g.z + (az ? u : fz * 1.2), az ? .08 : o.w, o.h, az ? o.w : .08, { m: 10, e: o.e, t: o.t, l: 1 }), c = d > .02 ? C.amber : 0x8fb4ff, e = .45 + .12 * Math.sin(t * 1.7) + .5 * d;
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; at(u * .62, s * (1 - u * u) * (.05 + .3 * d), { w: .2, h: .06, e, t: c }); } for (let i = 0; i < 4; i++) at((i - 1.5) * .3, -.16 - .3 * d - .05 * (i % 3 ? 1 : 0), { w: .04, h: .16, e: e * .8, t: c }); if (d > .1) at(0, 0, { w: .26, h: .5 * d, e: 1, t: 0xfff2d0 });
      if (near(g.x, g.z, 22)) R.lights.push([g.x + g.face[0], g.y + 1.8, g.z + g.face[1], 4 + 3 * d, .6 + 1.4 * d, c]); return;
    }
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * .42, X = g.x + (az ? fx : u), Z = g.z + (az ? u : fz), on = i < lit || g.open, o = { m: on ? 10 : 0, e: on ? 1 : .35 + .12 * Math.sin(t * 1.7 + i), t: on ? C.amber : 0x8fb4ff, l: 1 }; if (g.id === 'm_can') { I(CONE, X, y + g.hh * .7, Z, .2, .24, .2, o); I(BOX, X, y + g.hh * .7 - .13, Z, az ? .1 : .24, .05, az ? .24 : .1, o); } else { I(BOX, X, y + g.hh * .66, Z, az ? .08 : .15, .34, az ? .15 : .08, o); I(SPH, X, y + g.hh * .66 + .25, Z, .13, .14, .13, o); } } if (near(g.x, g.z, 18)) R.lights.push([g.x + g.face[0], g.y + 1.6, g.z + g.face[1], 3.2, .5, 0x8fb4ff]);
  }
  // sırlar: sandıklar, duvar çatlaklarından sızan toz, kandil
  function secrets(t) {
    for (const c of World.chests) if (!c.fresh && Giz.seen(c) && near(c.x, c.z, 20)) body(Giz.body(c), .66);
    for (const q of World.wisps) if (!q.s.open && near(q.x, q.z, 15)) for (let j = 0; j < 9; j++) { const r = hash2(j * 7 + 1, q.x | 0), p = (t * (.16 + .1 * r) + r * 9) % 1, u = (hash2(j, 5 + (q.z | 0)) - .5) * q.w, h = q.y + .15 + hash2(j + 3, 2) * (q.hh - .5) - p * .25, d = .46 + p * 1.1, sx = q.f[1] ? u : 0, sz = q.f[0] ? u : 0, x = q.x + sx + q.f[0] * d, z = q.z + sz + q.f[1] * d; R.line(x, h, z, x + q.f[0] * .22, h - .05, z + q.f[1] * .22, 1.5, 0xdfe7fb, .8 * Math.sin(p * Math.PI)); }
    const h = World.puz.heykel; if (h && Giz.mum && near(h.mum.x, h.mum.z, 18)) { const m = h.mum; for (let i = 0; i < 3; i++) I(CONE, m.x + (i - 1) * .16, (m.cutY ?? m.y + 1.26) + .1 + (i % 2) * .12, m.z, .09, .24 + .05 * Math.sin(t * 9 + i * 2), .09, { m: 10, e: 1, t: C.amber, l: 1 }); R.lights.push([m.x, m.y + 1.7, m.z, 6, 1.3 + .1 * Math.sin(t * 8), 0xff9a3c]); }
  }
  function gate(g, t) {
    if (g.gizli && !g.gizli.open) return;
    if (g.kind === 'seal') return seal(g, t); if (g.open) return; const xs = new Set(g.cells.map(c => c[0])).size, zs = new Set(g.cells.map(c => c[1])).size, alongZ = zs >= xs; const souls = g.kind === 'great' && G.S ? g.need ? g.need.every(k => G.has(k)) ? 99 : 0 : GREAT.filter(k => G.has(k)).length : 0;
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
      else if (f.k === 'isin') { const c = f.own ? 0xe6f0ff : C.red, u = 1 - k; strip(f.a, f.b, f.y, .16 * u + .02, 1, f.own ? 0 : 1, 1, c); strip(f.a, f.b, f.y + .02, .05 * u + .01, 1, 0, 1, 0xfff6e0); strip(f.a, f.b, (f.y0 ?? f.y - 1.2), .3 * u, .5 * u, f.own ? 0 : 1, .6 * u, c); R.lights.push([f.b[0], f.y, f.b[1], 6, 1.6 * u, c]); }
      else if (f.k === 'yildiz') { const g = sat(f.t / .22), h = (1 - easeOut(g)) * 7, s = .16 + .07 * Math.sin(t * 9 + f.i); I(SPH, f.x, y + .16 + h, f.z, s * 1.8, s * 1.8, s * 1.8, { m: 10, e: 1, t: 0xfff0c0, l: 1 }); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t * .7; strip([f.x, f.z], [f.x + Math.sin(a) * .62, f.z + Math.cos(a) * .62], y + .02, .05, 1, 0, 1, C.amber); } if (g < 1) R.line(f.x, y + h, f.z, f.x, y + h + 1.6, f.z, 2.4, 0xfff0c0, .9); R.lights.push([f.x, y + .5 + h, f.z, 3, .8, C.amber]); }
      else if (f.k === 'hayal') { // yarınki sen: birazdan burada kesilecek
        ringQ(f.x, y, f.z, f.r - .09, f.r, .9, 1, .9, C.red, 30); ringQ(f.x, y - .01, f.z, 0, f.r * k, .5, 1, .4, C.red, 24); const p = G.pl, g = { ...p, x: f.x, y: f.y, z: f.z, yaw: f.yaw, act: null, sit: 0, block: 0, spd: f.v, walk: t * 8, look: p.look, lost: {}, flash: 0, trail: [], lx: 0, lz: 1 }; Rig.parts(g, (m, mt, l, mat, r, em, gr, tint) => R.inst(m, mt, .5 + .5 * k, 10, 1, .35 + .5 * k, .5, 0xff4a5c)); R.lights.push([f.x, y + 1.2, f.z, 4, .5 + k, C.red]); if (k > .8) { const s = (k - .8) / .2, a = f.yaw + .8; strip([f.x - Math.sin(a) * 2.4 * s, f.z - Math.cos(a) * 2.4 * s], [f.x + Math.sin(a) * 2.4 * s, f.z + Math.cos(a) * 2.4 * s], y + 1, .05 + .08 * s, 1, 0, 1, C.ice); } }
      else if (f.k === 'gezegen') { const o = f.from, g = sat(f.t / .9) * sat((f.T - f.t) / .5), RN = [0xff8a5c, 0xe8d080, 0x8fb4ff, 0xd88aff, 0xff5c74]; G.gezegen(f).forEach(([x, z, r], i) => { ringQ(o.x, y - .02, o.z, r - .03, r + .03, .5 * g, .6, .5, C.red, 40); if (f.vur[i]) return; const s = (.42 + .08 * (i % 3)) * g; I(SPH, x, y + .95, z, s, s, s, { m: 10, e: 1, r: .45, t: RN[i % 5], l: 1 }); if (i % 2) ringQ(x, y + .95, z, s * .7, s * .95, 1, .3, 1, RN[i % 5], 16); R.lights.push([x, y + 1, z, 3.4, .9 * g, RN[i % 5]]); }); }
      else if (f.k === 'dusen') { const h = (1 - easeIn(k)) * 12; ringQ(f.x, y, f.z, f.r - .08, f.r, .8, 0, .8, C.lilac, 30); ringQ(f.x, y - .01, f.z, 0, f.r * k, .4, 0, .4, C.lilac, 24); I(SPH, f.x, y + h + .3, f.z, .5, .5, .5, { m: 10, e: 1, t: 0xf4ecff, l: 1 }); for (let i = 0; i < 9; i++) { const a = i * 2.4; R.line(f.x + Math.sin(a) * .16, y + h + .5, f.z + Math.cos(a) * .16, f.x + Math.sin(a) * .05, y + h + 2 + (i % 4) * .7, f.z + Math.cos(a) * .05, 2.4, i % 3 ? C.lilac : 0xffffff, .9); } R.lights.push([f.x, y + h, f.z, 7, 1.8, C.lilac]); }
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

  // yalnız sudaki yansımada (kod 1) ya da yalnız yukarıda (kod 3) görünen beden
  const yarim = (e, id, kod, em0 = 0) => Rig.parts(e, (m, mt, l, mat, r, em, g, tint, fl) => R.inst(m, mt, l, mat, r, -kod - Math.max(em, em0), id, tint, fl));
  const yansimasiz = () => G.S.ayna || G.boss && G.boss.f.ayna; // yansıman ya ölmüştür ya da karşındadır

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
  // çan ipleri: zangoç uyanıkken dört çanın ipi de elindedir, çekerken gerilir ve kızarır
  const ipler = () => {
    const e = G.boss; if (!e || e.t !== 'zangoc') return; const c = e.act && e.act.type === 'atk' && e.act.m.k === 'cek' ? e.act : null, g = c ? c.t < c.m.w + c.delay ? easeOut(sat(c.t / c.m.w)) : 1 - sat((c.t - c.m.w - c.delay) / .5) : 0, h = [e.x + Math.sin(e.yaw) * .5, e.y + (1.5 - .3 * g) * e.scale, e.z + Math.cos(e.yaw) * .5];
    for (const p of Giz.canlar()) { const a = p.light, n = 16, f = k => [lerp(a[0], h[0], k), lerp(a[1], h[1], k) - Math.sin(k * Math.PI) * lerp(1.3, .04, g), lerp(a[2], h[2], k)]; for (let i = 0; i < n; i++) { const q = f(i / n), r = f((i + .85) / n); R.line(q[0], q[1], q[2], r[0], r[1], r[2], 1.6 + 1.4 * g, g > .25 ? C.red : 0xd8c49a, .55 + .45 * g); } }
  };
  // ── rasathane: aynalar, gezen ışık, gözcünün nişanı, dönen huzme ──
  function aynaYuz(p, t) {
    const a = p.a, c = p.yor > G.t, lit = p.kubbe ? p.don ? 1 : .25 : .7, s = Math.sin(a), q = Math.cos(a), Y = p.y + 1.45; I(BOX, p.x, Y, p.z, .98, 1.12, .07, { a, m: 7, t: 0xe8b552, l: .95 }); I(BOX, p.x + s * .05, Y, p.z + q * .05, .8, .94, .05, { a, m: c ? 1 : 10, e: c ? 0 : .35 + .5 * lit, t: c ? 0x4a5270 : 0xcfe4ff, l: c ? .4 : 1 }); for (const [u, h] of [[0, .64], [0, -.64], [.55, 0], [-.55, 0]]) I(SPH, p.x + q * u, Y + h, p.z - s * u, .14, .14, .14, { m: 7, t: 0xe8b552, l: 1 });
    if (c) { const L = (x0, y0, x1, y1) => R.line(p.x + s * .1 + q * x0, Y + y0, p.z + q * .1 - s * x0, p.x + s * .1 + q * x1, Y + y1, p.z + q * .1 - s * x1, 1.6, 0xdfe8ff, .9); L(0, 0, .36, .4); L(0, 0, -.34, .3); L(0, 0, -.2, -.42); L(0, 0, .3, -.3); } else if (lit > .5) R.lights.push([p.x + s * .7, Y, p.z + q * .7, 3.6, .7 * lit, 0xbcd6ff]);
    if (!c && (!p.kubbe || p.don)) { const b = p.y + .05, o = .75, e = 1.45; strip([p.x + s * o, p.z + q * o], [p.x + s * e, p.z + q * e], b, .05, .9, 0, .9, 0xcfe4ff); for (const k of [-1, 1]) strip([p.x + s * e, p.z + q * e], [p.x + s * (e - .24) + q * k * .2, p.z + q * (e - .24) - s * k * .2], b, .05, .9, 0, .9, 0xcfe4ff); } // yerde baktığı yön
  }
  const huzmeCiz = (x0, z0, x1, z1, y, t, w, c) => { // havada ince tozlu bir ışık sütunu
    const L = hyp(x1 - x0, z1 - z0) || 1, dx = (x1 - x0) / L, dz = (z1 - z0) / L, n = Math.ceil(L * 2.6); strip([x0, z0], [x1, z1], y, w * .16, 1, 0, 1, 0xffffff); for (const h of [-.14, .14]) strip([x0, z0], [x1, z1], y + h, w * .05, .8, 0, .8, c);
    for (let i = 0; i < n; i++) { const q = (hash2(i, 7) + t * .05 * (1 + i % 3)) % 1 * L, u = (hash2(i, 3) - .5) * w, h = (hash2(i, 9) - .5) * w + Math.sin(t + i) * .05, l = .25 + hash2(i, 5) * .7; R.line(x0 + dx * q - dz * u, y + h, z0 + dz * q + dx * u, x0 + dx * Math.min(L, q + l) - dz * u, y + h, z0 + dz * Math.min(L, q + l) + dx * u, 1.3, c, .5 + .4 * Math.sin(t * 2 + i)); }
    for (let q = 1.5; q < L; q += 4) if (near(x0 + dx * q, z0 + dz * q, 20)) R.lights.push([x0 + dx * q, y, z0 + dz * q, 4.5, .55, c]);
  };
  function rasat(t) {
    const g = World.puz.goz; for (const p of [...g.mir, ...World.puz.kubbe]) if (near(p.x, p.z, 24)) aynaYuz(p, t);
    if (Giz.yol && near(g.x, g.z + 8, 44)) for (const [x0, z0, x1, z1] of Giz.yol.yol) huzmeCiz(x0, z0, x1, z1, g.y + 1.45, t, .42, 0xcfe4ff);
    for (const e of G.foes) { const c = e.act; if (!c || c.type !== 'atk') continue;
      if (c.m.k === 'isin' && c.L && c.t < c.m.w + c.delay && near(e.x, e.z, 26)) { const s = Math.sin(c.y), q = Math.cos(c.y), k = sat(c.t / c.m.w), yan = !c.kilit || Math.sin(t * 60) > -.3, a = [e.x + s * .9, e.z + q * .9], b = [e.x + s * c.L, e.z + q * c.L]; if (yan) { strip(a, b, e.y + 1.3, c.kilit ? .05 : .012 + .014 * k, 1, 1, .5 + .5 * k, C.red); strip(a, b, e.y + .07, c.kilit ? .3 : .03 + .1 * k, .25 + .3 * k, 1, .2 + .3 * k, C.red); } R.lights.push([a[0], e.y + 1.4, a[1], 3, .5 + k, C.red]); }
      if (c.m.k === 'huzme' && c.kur) { const A0 = c.m.w + c.delay, A1 = A0 + c.m.a, s = Math.sin(e.yaw), q = Math.cos(e.yaw), L = 13.4; if (c.t < A0) { const k = c.t / A0; strip([e.x, e.z], [e.x + s * L, e.z + q * L], e.y + .07, .04 + .3 * k, .5, 1, .3 + .4 * k, C.red); for (let i = 0; i < 9; i++) { const a = e.yaw - c.s * (.12 + i * .13 + t % .13), r = 5.4, b = a - c.s * .07; strip([e.x + Math.sin(a) * r, e.z + Math.cos(a) * r], [e.x + Math.sin(b) * r, e.z + Math.cos(b) * r], e.y + .07, .14, .9 - i * .09, 1, .9 - i * .09, C.red); } } else if (c.t < A1) { strip([e.x, e.z], [e.x + s * L, e.z + q * L], e.y + .07, .5, 1, .35, .8, 0xbcd2ff); huzmeCiz(e.x + s * .8, e.z + q * .8, e.x + s * L, e.z + q * L, e.y + 1.3, t, .9, 0xdfeaff); } } }
  }
  function scene(t) {
    if (G.S) rasat(t);
    web = web && web.w === World.arenas ? web : { ...webs(), w: World.arenas }; if (near(web.x, web.z, 30)) for (let i = 0; i < web.L.length; i++) { const l = web.L[i], k = .42 + .3 * Math.sin(t * 1.1 + i * .02); R.line(l[0], l[1], l[2], l[3], l[4], l[5], 1.2, 0xd4e2ff, k); }
    ipler(); for (const l of World.lights) if (near(l[0], l[2], 34)) R.lights.push(l); for (const k of World.kors) if (near(k.x, k.z, 24)) kor(k, t); for (const g of World.gates) if (near(g.x, g.z, 30)) gate(g, t); if (!G.S) return; secrets(t);
    for (const i of World.items) if (!G.S.items[i.id] && near(i.x, i.z, 20)) { const b = Math.sin(t * 2.2 + i.x) * .07; I(SPH, i.x, i.y + .38 + b, i.z, .2, .26, .2, { m: 10, e: 1, t: C.lilac, l: 1 }); ringQ(i.x, i.y + .05, i.z, .22, .3, .7, 0, .7, C.lilac, 14); R.lights.push([i.x, i.y + .8, i.z, 3, .55, C.lilac]); }
    if (G.S.stain && near(G.S.stain.x, G.S.stain.z, 27)) ruhlar(G.S.stain, t);
    for (const e of G.foes) if (near(e.x, e.z, 22) && !(e.arena && e.arena.gizli && !e.arena.gizli.open)) { if (e.dip || e.f.suda && e.calm) { yarim(e, .66, 1, .58); continue; } body(e.swell ? { ...e, look: { ...e.look, bulk: e.look.bulk * (1 + (1 - e.dying) * .4) } } : e, e.f.boss ? .72 : .66); trail(e, .85, C.red); if (e.f.boss) R.lights.push([e.x, e.y + 2.2 * e.scale, e.z, 8, .6, 0xc4d4ff]); }
    for (const n of G.npcs) if (near(n.x, n.z, 20)) body(n, .62); for (const h of G.heads) if (near(h.x, h.z, 20)) body({ ...h, y: h.y - 1.34, yaw: .6, scale: 1, clock: t, spd: 0, walk: 0, act: null, lost: { aR: 1, aL: 1, wp: 1, body: 1, legs: 1 }, wpModel: 'none', reach: .5 }, .62);
    if (G.threadUp || G.state === 'ending' && G.endHow === 'bagla') { const x = G.endX(), z = G.endZ(), y = World.hAt(x, z); for (let i = 0; i < 14; i++) I(BOX, x + Math.sin(t * 1.4 + i * .5) * .05 * i * .3, y + i * 1.1 + .5, z, .05, 1.15, .05, { m: 10, e: 1, t: 0xfff2f4, l: 1 }); R.lights.push([x, y + 2, z, 6, 1, 0xfff2f4]); }
    const p = G.pl; if (p && !p.gone) { yansimasiz() ? yarim(p, 1, 3) : body(p, 1); trail(p, 0, C.ice); Mola.draw(t, { I, C }); } if (p) R.lights.push([p.x, p.y + 1.8, p.z, 7, .6, 0xc4d4ff]); effects(t);
  }

  // ── kamera ──
  v.reset = () => { if (G.pl) v.cam.tgt = [G.pl.x, G.pl.y + .8, G.pl.z]; };
  function follow(dt) {
    const p = G.pl, b = G.boss, H0 = b ? (b.scale > 2 ? 17 : 15) : G.zone === 7 ? 10.5 : G.zone === 8 ? 11.5 : 12.5; let x = p.x, z = p.z, y = p.y + .8; const L = G.lock || b; if (L && G.state === 'play') { const d = dist(p, L), k = Math.min(.5, 4.2 / (d + .1)) * .86; x = lerp(p.x, L.x, k); z = lerp(p.z, L.z, k); } else if (G.state === 'play' && G.I && G.I.aim !== null && G.I.aimD) { const d = Math.min(1.6, G.I.aimD * .14); x += Math.sin(G.I.aim) * d; z += Math.cos(G.I.aim) * d; }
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
    for (const n of G.npcs) if (n.mad && near(n.x, n.z, 14)) at(n.x, n.z, 1.2); const s = G.S && G.S.stain; if (s && G.state !== 'dead' && near(s.x, s.z, 20)) at(s.x, s.z, 1.3);
  }

  // ── kare ──
  // başlık: kor başında oturan sen, ufukta kesik ay, ayın önünde nefes alan dev. Ay, logodaki kesiğin uzantısına oturur (v.bas: UI'dan gelen çizgi)
  v.ti = { ex: 0, ey: 2.3, ez: 10.5, hx: .85, hz: 1.9, bx: 2.2, bz: -22, by: 0, bs: 6, ya: -.3, yw: 0, pi: -.1, fov: .74, sx: .3, sy: .2, far: 22, amb: .08, moon: .16, lr: 12, li: 1, mx: .72, mr: .28, ka: .7, sp: .018 };
  v.mx = v.my = v.fmx = v.fmy = 0; v.bas = null; v.kisi = null;
  const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)'); addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || hareketsiz.matches) return; v.fmx = e.clientX / innerWidth * 2 - 1; v.fmy = e.clientY / innerHeight * 2 - 1; });
  // ekrandaki bir noktanın (ndc) kameradan D uzaktaki dünyadaki yeri. Kamera bir önceki kareninki
  const ekrandan = (cam, nx, ny, D) => { const B = R.basis, f = Math.tan(cam.persp.fov / 2), a = innerWidth / innerHeight, e = cam.persp.eye; if (!B) return e; return [0, 1, 2].map(i => e[i] - B.bk[i] * D + B.rt[i] * (nx - (cam.persp.sx || 0)) * f * a * D + B.up[i] * (ny - (cam.persp.sy || 0)) * f * D); };
  // ayın önünden arada bir geçen kuşlar: kanatları iki çizgi
  function kuslar(cam, t, X, Y, Rm) { const d = 15, k = t % d; if (k > 6.5) return; const q = k / 6.5, nx = X / innerWidth * 2 - 1, ny = 1 - Y / innerHeight * 2; for (let i = 0; i < 4; i++) { const o = [0, .06, .1, .17][i], P = ekrandan(cam, nx - .6 + (q - o * .4) * 1.3, ny + Rm * .25 + q * Rm * .2 + Math.sin(q * 3 + i) * .03 + [0, .035, -.03, .02][i], 30), w = .32, f = Math.sin(t * 9 + i * 1.7) * .6, B = R.basis; if (!B) return; const s = (u, h) => [P[0] + B.rt[0] * u + B.up[0] * h, P[1] + B.rt[1] * u + B.up[1] * h, P[2] + B.rt[2] * u + B.up[2] * h]; for (const z of [-1, 1]) { const a = s(0, 0), b = s(z * w * .5, w * (.15 + f * .5)), c = s(z * w, w * f * .3); R.line(...a, ...b, 2.2, 0x07080d, 1); R.line(...b, ...c, 1.8, 0x07080d, 1); } } }
  const TL = { beast: 1, big: 1, noArc: 1, gape: .55, lum: .42, col: [0, 0, 0xa89c88, 0x6a5140] };
  v.frame = (dt, mode) => {
    if (!R.ok) return; v.t += dt; const t = v.t; R.begin(); const fx = { t, drop: v.drop, mono: v.mono, bright: v.bright, rip: [], push: [] };
    if (mode === 'title') { // Kor başında tek başına biri, arkasında karanlıkta nefes alan dev
      const K = World.kors.find(k => k.id === 'esik'), kx = K.x, kz = K.z, gy = K.y, T = v.ti, narrow = innerWidth < innerHeight * 1.1, br = Math.sin(t * .85), ease = x => 1 - Math.pow(1 - sat(x), 3);
      const sk = 1 - Math.exp(-dt * 2.5); v.mx += (v.fmx - v.mx) * sk; v.my += (v.fmy - v.my) * sk; const bt = v.bas ? v.bas.t : 9, tr = UI.tr && !UI.tr.done ? UI.tr.t / .55 : 0;
      const eye = [kx + T.ex + Math.sin(t * .07) * .35 + v.mx * .3, gy + T.ey + Math.sin(t * .11) * .05 - v.my * .12, kz + T.ez + (narrow ? 4 : 0)]; v.cam.tgt = [kx, gy + 1, kz - 2];
      for (const l of World.lights) if (near(l[0], l[2], 12) && hyp(l[0] - kx, l[2] - kz) > 1) R.lights.push(l); kor({ ...K, lit: true, a: T.ka }, t); R.lights.push([kx, gy + 2.4, kz - 1.4, T.lr, T.li + .12 * Math.sin(t * 8), 0xff8a3c]);
      const ki = v.kisi || { look: CLASSES[0].look, wpModel: 'sword', reach: 1.35 }, hx = kx + T.hx, hz = kz + T.hz; body({ x: hx, z: hz, y: World.hAt(hx, hz), yaw: Math.atan2(kx - hx, kz - hz), scale: 1, clock: t, spd: 0, walk: 0, act: { type: 'rest', t: 1, T: 1e9 }, lost: {}, trail: [], ...ki, look: { ...ki.look } }, 1);
      const q = FOES.tazib, bx = kx + T.bx, bz = kz + T.bz; body({ x: bx, z: bz, y: gy + T.by + br * .07, yaw: T.ya + Math.sin(t * .16) * .07, scale: T.bs * (1 + br * .006), clock: t * .5, spd: 0, walk: 0, act: null, lost: {}, look: TL, f: q, foe: 1, beast: 1, wpModel: 'none', reach: 1, trail: [] }, .72);
      if (Math.random() < .25) G.bits.length < 60 && G.bits.push({ x: kx + rnd(-.4, .4), y: gy + 1, z: kz + rnd(-.3, .3), vx: rnd(-.4, .4), vy: rnd(.7, 1.7), vz: rnd(-.3, .5), l: rnd(1.5, 3.2), s: .035, red: 0, em: 1, g: -.25, tint: C.amber });
      for (const b of G.bits) { b.l -= dt; b.x += (b.vx + Math.sin(t * 2 + b.z * 9) * .2) * dt; b.y += b.vy * dt; b.z += b.vz * dt; const k = Math.min(1, b.l); R.line(b.x, b.y, b.z, b.x + b.vx * .05, b.y + .06, b.z, 1.5, 0xffa040, k); } G.bits = G.bits.filter(b => b.l > 0);
      const cam = { tgt: [kx, gy + 1, kz - 2], yaw: T.yw + Math.sin(t * .07) * .02 + v.mx * .025, pitch: T.pi + v.my * .015, persp: { eye, fov: T.fov, sx: narrow ? 0 : T.sx, sy: T.sy }, far: 90 };
      const W = innerWidth, H = innerHeight, mr = Math.min(T.mr, .21 * W / H), X = W * (narrow ? .6 : T.mx), k = v.bas ? v.bas.k : .0411, Y = v.bas ? v.bas.y0 - k * X : H * .3, nl = Math.hypot(k, 1); kuslar(cam, t, X, Y, mr * 2 * H / H);
      R.frame(cam, { ...fx, center: [kx, gy + 1, kz], far: T.far, amb: T.amb, moon: T.moon, split: T.sp * ease((bt - 1.05) / .8) + .22 * ease(tr), kes: [-k / nl, 1 / nl], moonR: mr, moonP: R.gok(X, Y), push: [[hx, hz, 1, 0], [kx, kz, 1.1, 0]], cloud: .45, vig: 1.3 }); return;
    }
    if (mode === 'create') {
      const c = CLASSES[v.cls], W = WEAPONS[c.wp], x = 118.5, z = 198.5, y = World.hAt(x, z), asp = innerWidth / innerHeight, wide = asp > 1.1, H = wide ? 3.5 : 5.4, yaw = Math.PI / 4; const e = { x, z, y, yaw: yaw + .35 + Math.sin(t * .5) * .7, scale: 1, clock: t, spd: 0, walk: 0, act: v.pose ? { type: 'atk', m: v.pose.m, t: v.pose.t, delay: 0, hit: new Set() } : null, lost: {}, look: { ...c.look, shield: c.shield && !W.two }, wpModel: W.model, reach: W.reach, two: W.two, dual: W.dual, trail: [] };
      if (v.pose) { v.pose.t += dt; if (v.pose.t > Rig.total(v.pose.m, 0)) v.pose = null; } const off = wide ? H * asp * .235 : 0, oy = wide ? 0 : -H * .24; const cam = { tgt: [x + Math.cos(yaw) * off, y + .95 + oy, z - Math.sin(yaw) * off], yaw, pitch: .42, viewH: H }; v.cam.tgt = [x, y, z]; body(e, 1); for (const l of World.lights) if (near(l[0], l[2], 30)) R.lights.push(l); R.lights.push([x + .8, y + 2.6, z + 1.8, 7, 1.1, 0xd4e0ff], [x - 1.6, y + 1, z - .4, 5, .9, C.amber]); R.frame(cam, { ...fx, center: [x, y + 1, z], push: [[x, z, 1, 0]], far: 12, amb: .22, moon: .7, vig: 1.6 }); return;
    }
    const p = G.pl; if (mode === 'ending') {
      const T = G.endT, how = G.endHow, rise = sm(.5, 7, T), x = G.endX(), z = G.endZ(), y = World.hAt(x, z); v.cam.tgt = [x, y, z]; scene(t); debris(); const eye = [x + Math.sin(t * .07) * 2, y + 2.2 + rise * 5, z + 13 + rise * 6]; const sp = how === 'kes' ? .03 + sm(2.5, 13, T) * .55 : .03 * (1 - sm(3, 8, T));
      R.frame({ tgt: [x, y + 2, z], yaw: Math.sin(t * .06) * .05, pitch: -.1 - rise * .08, persp: { eye, fov: .9 }, far: 150 }, { ...fx, center: [x, y, z], far: 60, amb: .3 + (how === 'bagla' ? .25 * rise : 0), moon: 1, split: sp, moonR: .3, moonP: [0, .17], cloud: how === 'kes' ? 1 : .4, flash: G.flash, shake: how === 'kes' ? .25 * sm(2, 4, T) * (1 - sm(9, 13, T)) : 0, fade: 1 - .55 * sm(5, 8, T), vig: 1.1 }); return;
    }
    follow(Math.max(dt, .001)); scene(t); debris(); const z7 = G.zone === 7 || G.zone === 8, z4 = G.zone === 4; otlar(fx.push, p); for (const e of G.foes) if (fx.push.length < 10 && near(e.x, e.z, 14)) fx.push.push([e.x, e.z, .9 * Math.sqrt(e.scale) + .2, 0]); fx.rip = G.rip.filter(r => G.t - r[2] < 2.6).map(r => [r[0], r[1], t - (G.t - r[2]), r[3]]);
    if (v.wT === undefined || t - v.wT > .3) { v.wT = t; v.wH = World.waterNear(v.cam.tgt[0], v.cam.tgt[2]); } const dead = G.state === 'dead', D = G.dieT;
    R.frame(v.cam, { ...fx, center: [p.x, p.y + 1, p.z], dl: Mola.dalga(), waterH: v.wH, amb: G.zone === 8 ? .27 : z7 ? .2 : z4 ? .28 : .3, moon: z7 ? .12 : z4 ? .65 : G.zone === 9 ? 1 : .8, far: z7 ? 20 : 28, shake: G.shake * v.shakeK * .8, hurt: G.state === 'play' ? Math.max(G.hurt, p.hp < G.maxHp() * .25 ? .35 + .15 * Math.sin(t * 5) : 0) : 0, flash: G.flash * .55, focus: dead ? sm(.5, 1.5, D) : 0, cut: dead ? sm(2, 2.35, D) * .62 + sm(2.35, 9, D) * .12 : 0, cutA: 1.36, glitch: G.boss && G.boss.phase2 && G.boss.act && G.boss.act.type === 'taunt' ? .4 : 0, vig: dead ? 1.8 : 1.1 });
  };
  return v;
})();
