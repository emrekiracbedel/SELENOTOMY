'use strict';
// ───────────── Demirci Ösk: sabırlı adam. Birkaç vuruşu umursamaz, sonra tutar, yerden yere vurur ─────────────
const Usta = (() => {
  const u = {}, SABIR = 4, SOZ = [
    ['Ha, ne diyordum? Körük.', 'Kral da böyle vururdu. Zırh sağlam kaldı.', 'Çeliğe su verirken acele etmeyeceksin.', 'Elin kaşınıyor galiba. Neyse, örs diyordum.'],
    ['Bu çekiç babamındı. Sapı benim.', 'Sinek de çoğaldı bu ara.', 'İyi bilenmiş kılıç ses etmez. Seninki bağırıyor.', 'Sabırlı adamım ben. Bak, hâlâ konuşuyorum.']];
  const dovdu = () => G.S.talked.osk_dayak || 0, f2 = e => [Math.sin(e.yaw), Math.cos(e.yaw)];
  const de = (e, t, o) => { G.floats = G.floats.filter(f => f.e !== e); G.say(e, t, o); };
  const go = (e, k, T, o = {}) => { e.act = { type: 'usta', k, t: 0, T, ...o }; };
  const ok = (x, z, y) => World.hAt(x, z) > VOID && Math.abs(World.hAt(x, z) - y) < .8 && stand(x, z, World.hAt(x, z), .35, false);
  // çekiç: kavga başlayınca yere düşer, sakinleşince eline döner
  const cekic = (e, al) => {
    if (al) { Debris.list = Debris.list.filter(b => b.tag !== 'cekic'); Debris.dirty = true; e.wpModel = 'bell'; return; }
    if (e.wpModel === 'none') return; const P = []; Rig.parts({ ...e, flash: 0 }, (m, mt, l, mat, r, em, g, tint) => { if (g === 'wp') P.push(Slice.fromPart(m, mt, [l, mat, r, 0, tint])); }); const b = P.length && Debris.add(P, [rnd(-.6, .6), 1.2, rnd(-.6, .6)], [rnd(-2, 2), 0, rnd(-2, 2)], {}); if (b) b.tag = 'cekic'; e.wpModel = 'none';
  };
  // tutulan bedenin yeri: ayaklar F'de, gövde f yönünde a açısıyla uzanır (0 önde yatık, π/2 dik, π arkada)
  const mat = (F, f, a) => { const c = Math.cos(a), s = Math.sin(a), Y = [f[0] * c, s, f[1] * c], Z = [-f[0] * s, c, -f[1] * s], X = vcross(Y, Z); return [X[0], Y[0], Z[0], F[0], X[1], Y[1], Z[1], F[1], X[2], Y[2], Z[2], F[2]]; };
  const ON = -.3, ARKA = Math.PI + .3, YOL = [[.2, ON, 1], [.15, ON], [.42, ARKA, 1], [.15, ARKA], [.38, ON, 1], [.13, ON], [.36, ARKA, 1], [.2, ARKA], [.22, 1]];

  // ── vuruş ──
  u.hit = (e, dmg, dir, plane, o) => {
    if (o.foe) return; const a = e.act; if (a && a.k === 'carp') return;
    if (dovdu() || e.mad) { // uyarıldıktan sonra vuruşlar işler, ama o da karşılık verir
      if (a && a.k === 'kap' && a.sure) return; e.hp -= dmg; e.flash = .12; G.blood([e.x, e.y + 1.2, e.z], dir, 10); sfx('flesh', e.x, e.z); G.hitstop(.04); if (e.hp <= 0) { cekic(e, true); G.killNpc(e, plane, dir); return; } if (!e.mad || a && a.k === 'soz') e.go = 1; return;
    }
    e.flash = .1; G.sparks([e.x, clamp(plane.p[1], e.y + .6, e.y + 1.5), e.z], 9, { sp: 4 }); sfx('block', e.x, e.z); G.hitstop(.03); if (G.t - (e.patT ?? -99) < .3) return;
    if (G.t - (e.patT ?? -99) > 30) { e.pat = 0; e.set = ((e.set ?? -1) + 1) % SOZ.length; } e.patT = G.t; e.pat = (e.pat || 0) + 1; if (e.pat > SABIR) e.go = 1; else de(e, SOZ[e.set][e.pat - 1], { T: 2.8 });
  };

  // ── kavga ──
  const hold = () => { const p = G.pl; p.act = { type: 'held', t: 0, T: 1e9 }; p.buf = null; p.block = 0; p.heal = 0; p.trail.length = 0; p.kx = p.kz = p.vx = p.vz = 0; G.lock = null; };
  const sec = e => { // uzaktaysa üstüne atlar, yakındaysa kollarını açar
    const p = G.pl, d = dist(e, p); if (d > 26 || d > 17 && !e.sure) { de(e, 'KAÇ BAKALIM.', { T: 1.8 }); return don(e); }
    if (d > 2) { const h = iner(e); go(e, 'zip', .3 + .34 + d * .022, { f: [e.x, e.y, e.z], to: h }); sfx('swingH', e.x, e.z); return; } kap(e);
  };
  const iner = e => { const p = G.pl, a0 = angTo(p, e); for (const r of [1.15, 1.5]) for (let i = 0; i < 12; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (ok(x, z, p.y)) return [x, World.hAt(x, z), z]; } return [p.x + Math.sin(a0) * .9, p.y, p.z + Math.cos(a0) * .9]; };
  const kap = e => { go(e, 'kap', e.sure ? .34 : .62, { sure: e.sure }); if (e.sure) { hold(); G.pl.yaw = angTo(G.pl, e); } de(e, dovdu() ? 'SANA NE DEDİM BEN?' : 'YETER ULAN!', { red: 1, T: 1.9, sz: 22, dy: 58 }); sfx('growl', e.x, e.z, .7); };
  // önü fırlatmaya, arkası çarpmaya yetecek en açık yön
  const yon = e => { const a0 = angTo(e, G.pl), bos = (a, n) => { let d = 0; while (d < n && ok(e.x + Math.sin(a) * (d + .5), e.z + Math.cos(a) * (d + .5), e.y)) d += .5; return d; }; let b = a0, s = -9; for (let i = 0; i < 16; i++) { const a = a0 + i * TAU / 16, q = bos(a, 5) + Math.min(2, bos(a + Math.PI, 2)) * 1.5 - Math.abs(angDiff(a0, a)) * .5; if (q > s) { s = q; b = a; } } return [b, bos(b, 5)]; };
  const tut = e => {
    const p = G.pl, [a, n] = yon(e); hold(); p.yaw = angTo(p, e); go(e, 'carp', 1e9, { a0: e.yaw, a1: a, n, i: -1, s: 0, psi: Math.PI / 2, from: [p.x, p.y, p.z], py: p.yaw, pay: e.sure && !dovdu() ? .1 : .16, ilk: !dovdu() }); cekic(e); sfx('hurt', p.x, p.z); G.shake = Math.max(G.shake, .35);
  };
  const acit = (e, k) => { const p = G.pl, a = e.act; if (G.state !== 'play') return; p.hp = Math.max(a.ilk ? Math.min(1, p.hp) : 0, p.hp - G.maxHp() * k); G.hurt = 1; if (p.hp <= 0) { G.killPlayer(null, f2(e), null); G.dieLine = 'Demirci seni uyarmıştı.'; } };
  const carp = (x, y, z, e, k) => {
    sfx('slam', x, z); sfx('flesh', x, z, .6); G.shake = Math.max(G.shake, .85); G.hitstop(.07); G.ez(x, z, f2(e)); G.dust(x, y, z, 22, 3.6); G.blood([x, y + .3, z], [0, 0], 7); G.fx.push({ k: 'blast', x, y: y + .05, z, r: 1.7, t: 0, T: .26 }); G.decal(x, z, rnd(.35, .6)); World.near(x, z, .8, q => { if (!q.gate && !q.sp && !q.soft && q.h > .3) cutProp(q, { n: [rnd(-.3, .3), 1, rnd(-.3, .3)], p: [q.x, q.y + q.h * .4, q.z] }, [e.x, e.z]); }); acit(e, k);
  };
  const don = e => { G.floats = G.floats.filter(f => f.e !== e || f.T > 2); const d = hyp(e.x - e.hx, e.z - e.hz); if (d > .4) go(e, 'zip', .3 + .34 + d * .022, { f: [e.x, e.y, e.z], to: [e.hx, World.hAt(e.hx, e.hz), e.hz], ev: 1 }); else sakin(e); };
  const sakin = e => { e.x = e.hx; e.z = e.hz; e.y = World.hAt(e.x, e.z); e.act = null; e.mad = e.angry = e.go = e.pat = 0; e.patT = -99; e.hp = e.hpM; cekic(e, true); };

  u.update = dt => {
    const e = G.npcs.find(n => n.id === 'osk'), p = G.pl; if (!e || !p) return; if (e.go && G.state === 'play') { e.go = 0; if (!(p.act && p.act.type === 'fog')) { e.mad = e.angry = 1; e.sure = !dovdu(); cekic(e); sec(e); } }
    const a = e.act; if (!a) return; a.t += dt; const k = sat(a.t / a.T), canli = G.state === 'play';
    if (a.k === 'zip') {
      if (!a.ev && canli && e.sure && a.t < a.T * .8) a.to = iner(e); if (!a.ev && a.t < .3) e.yaw = turnTo(e.yaw, angTo(e, p), dt * 14); const q = sat((a.t - .3) / (a.T - .3)), L = hyp(a.to[0] - a.f[0], a.to[2] - a.f[2]);
      e.x = lerp(a.f[0], a.to[0], q); e.z = lerp(a.f[2], a.to[2], q); e.y = lerp(a.f[1], a.to[1], q) + Math.sin(q * Math.PI) * (1.2 + L * .22); if (L > .3) e.yaw = turnTo(e.yaw, Math.atan2(a.to[0] - a.f[0], a.to[2] - a.f[2]), dt * 9);
      if (k >= 1) { e.y = a.to[1]; G.dust(e.x, e.y, e.z, 20, 3.4); sfx('slam', e.x, e.z, .8); G.shake = Math.max(G.shake, a.ev ? .25 : .5); if (a.ev) sakin(e); else if (!canli) don(e); else if (dist(e, p) > 2.4 && !e.sure) sec(e); else kap(e); }
    } else if (a.k === 'kap') {
      e.yaw = turnTo(e.yaw, angTo(e, p), dt * (a.sure ? 18 : k < .7 ? 8 : 0)); if (k > .7) { const d = dist(e, p); if (d > 1.05) G.move(e, Math.sin(e.yaw) * Math.min(d - 1, dt * (a.sure ? 14 : 6)), Math.cos(e.yaw) * Math.min(d - 1, dt * (a.sure ? 14 : 6)), false); }
      if (k >= 1) { if (!canli) return don(e); const d = dist(e, p); if (a.sure || d < 1.75 && p.iv <= 0 && Math.abs(angDiff(e.yaw, angTo(e, p))) < 1.1) tut(e); else { go(e, 'bos', 1.05); sfx('swingH', e.x, e.z); } }
    } else if (a.k === 'bos') { if (k >= 1) canli ? sec(e) : don(e); }
    else if (a.k === 'soz') { if (canli) e.yaw = turnTo(e.yaw, angTo(e, p), dt * 8); if (k >= 1) don(e); }
    else if (a.k === 'carp') savur(e, a, dt);
  };
  function savur(e, a, dt) {
    const p = G.pl, live = G.state === 'play', H = Rig.hand(e), f = f2(e);
    if (a.i < 0) { // yerden koparıp başının üstüne kaldırır
      const q = smooth(sat(a.t / .46)); a.psi = lerp(.15, Math.PI / 2, q); e.yaw = a.a0 + angDiff(a.a0, a.a1) * q; const g = f2(e), b = mat(H, g, Math.PI / 2 - Math.sin(q * Math.PI) * .35); p.hold = b; b[3] = lerp(a.from[0], H[0], q); b[7] = lerp(a.from[1], H[1], easeOut(q)); b[11] = lerp(a.from[2], H[2], q); if (a.t > .6) { a.i = 0; a.s = 0; a.b = Math.PI / 2; sfx('swingH', e.x, e.z); } return;
    }
    if (a.i < YOL.length) {
      const [T, to, hit] = YOL[a.i]; a.s += dt; const q = sat(a.s / T); a.psi = lerp(a.b, to, q * q * (1.6 - .6 * q)); const h2 = Rig.hand(e); if (live) p.hold = mat(h2, f, a.psi);
      if (q >= 1) { if (hit) { const s = Math.cos(to) > 0 ? 1 : -1, x = h2[0] + f[0] * s * 1.2, z = h2[2] + f[1] * s * 1.2; carp(x, World.hAt(x, z) > VOID ? World.hAt(x, z) : e.y, z, e, a.pay); } a.b = to; a.s = 0; a.i++; if (a.i < YOL.length && YOL[a.i][1] !== to) sfx('swingH', e.x, e.z); if (a.i === YOL.length) { a.F = h2; const n = clamp(a.n - 1.9, .6, 2.9); a.L = [e.x + f[0] * n, 0, e.z + f[1] * n]; a.L[1] = World.hAt(a.L[0], a.L[2]) + .17; } } if (!live) { a.olu = (a.olu || 0) + dt; if (a.olu > .9) bitir(e, a); } return;
    }
    // fırlatma, yere düşüş, ayağa kalkış
    a.s += dt; const T = .52; if (!live) { a.olu = (a.olu || 0) + dt; if (a.olu > .9) bitir(e, a); return; }
    if (a.s < T) { const q = a.s / T; p.hold = mat([lerp(a.F[0], a.L[0], q), lerp(a.F[1], a.L[1], q) + Math.sin(q * Math.PI) * 1.1, lerp(a.F[2], a.L[2], q)], f, lerp(1, -TAU, q)); const g = 1 - Math.exp(-dt * 8); p.x = lerp(p.x, a.L[0] + f[0] * .85, g); p.z = lerp(p.z, a.L[2] + f[1] * .85, g); return; }
    if (!a.yer) { a.yer = 1; const x = a.L[0] + f[0] * .85, z = a.L[2] + f[1] * .85; p.x = x; p.z = z; p.y = World.hAt(x, z); carp(x, p.y, z, e, a.pay * .5); if (G.state !== 'play') return; G.S.talked.osk_dayak = dovdu() + 1; G.S.talked.osk_kus = 1; a.say = 0; }
    a.psi = lerp(1, -1.25, smooth(sat((a.s - T) / .45))); const q = smooth(sat((a.s - T - .75) / .5)); p.hold = mat([lerp(a.L[0], p.x, q), lerp(a.L[1], p.y, q), lerp(a.L[2], p.z, q)], f, q * Math.PI / 2); if (!a.say && a.s > T + .35) { a.say = 1; de(e, 'BİR DAHA BANA SAKIN DOKUNMA!', { red: 1, T: 3.6, sz: 24 }); sfx('growl', e.x, e.z); }
    if (q >= 1) bitir(e, a);
  }
  const bitir = (e, a) => { const p = G.pl; p.hold = null; if (G.state === 'play') { p.act = null; p.iv = .8; p.buf = null; p.yaw = angTo(p, e); p.safe = [p.x, p.z]; G.quietSave && G.quietSave(); go(e, 'soz', 2.3); } else { de(e, 'UYARMIŞTIM.', { red: 1, T: 2.4, sz: 20 }); go(e, 'soz', 1.6); } };
  return u;
})();
