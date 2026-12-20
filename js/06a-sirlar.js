'use strict';
// ───────────── sırlar: kesilerek açılan sandıklar, üç bulmaca, taş yazılar ─────────────
const Giz = (() => {
  const z = { seq: [], wait: null, mum: 0, rev: [] }, done = k => !!G.S.gates['m_' + k], puz = () => World.puz;
  const solid = ids => ids.map(i => { const o = World.inst[i]; return Slice.fromPart(o.mesh, o.m, [o.p[0], o.p[1], o.p[2], o.p[3] * .3, o.p[4]]); });
  const hide = ids => { if (R.ok) for (const i of ids) R.hide(i); }, show = ids => { if (R.ok) for (const i of ids) R.show(i, World.inst[i]); };
  const away = (p, from) => { const a = Math.atan2(p.x - from[0], p.z - from[1]); return [Math.sin(a), Math.cos(a)]; };
  // etiketli parça: bulmaca başa dönerse yerden toplanır
  const spill = (parts, tag, vel, ang, o) => { const b = Debris.add(parts, vel, ang, o); if (b) b.tag = tag; return b; };
  const gather = tag => { Debris.list = Debris.list.filter(b => b.tag !== tag); Debris.dirty = true; };
  const glow = (x, y, zz, n, tint) => { for (let i = 0; i < n; i++) G.bits.push({ x: x + rnd(-.5, .5), y: y + rnd(0, .8), z: zz + rnd(-.5, .5), vx: rnd(-.6, .6), vy: rnd(.8, 2.6), vz: rnd(-.6, .6), l: rnd(.6, 1.5), s: .06, red: 0, em: 1, g: -.4, tint }); };

  // ── sandık ──
  z.body = c => c.b || (c.b = { x: c.x, z: c.z, y: c.y, yaw: c.yaw, scale: 1, look: FOES.sandik.look, clock: 0, spd: 0, walk: 0, act: null, lost: {}, trail: [], wpModel: 'none', reach: 1, flash: 0 });
  z.seen = c => !(c.sec && !c.sec.open), z.reach = c => z.seen(c) && !(c.need && !c.need.open);
  function chest(p, plane, from, how) {
    const c = p.c; if (c.open || !z.reach(c)) return; const heavy = how === 'agir', parts = [], e = z.body(c), d = away(c, from); Rig.parts(e, (mesh, m, lum, mat, red, em, g, tint) => parts.push(Slice.fromPart(mesh, m, [lum * .95, mat, red, 0, tint])));
    const s = plane.n[1] < 0 ? -1 : 1, n = vnorm([plane.n[0] * s * .4, 1, plane.n[2] * s * .4]), [A, B] = Slice.cutAll(parts, n, vdot(n, [c.x, c.y + (heavy ? .3 : .5), c.z]), 0);
    Debris.add(A, [0, 0, 0], [0, 0, 0], { rooted: true, id: .2 }); if (heavy) { const q = [d[1], .1, -d[0]], [X, Y] = Slice.cutAll(B, q, vdot(q, [c.x, c.y, c.z]), 0); for (const [Q, k] of [[X, -1], [Y, 1]]) Debris.add(Q, [d[0] * 3 + q[0] * k * 2.4, 3.4, d[1] * 3 + q[2] * k * 2.4], [rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)], { id: .2 }); } else Debris.add(B, [d[0] * 2, 2.9, d[1] * 2], [d[1] * 3, rnd(-1.5, 1.5), -d[0] * 3], { id: .2 });
    c.open = c.fresh = true; p.soft = 1; G.S.items[c.id] = 1; G.S.cuts++; G.dust(c.x, c.y + .4, c.z, heavy ? 18 : 8, heavy ? 4 : 2); glow(c.x, c.y + .5, c.z, 22, 0xffc65a); sfx('chop', c.x, c.z); sfx('sandik', c.x, c.z);
    G.give(...c.main); if (!heavy) for (const q of c.extra) G.give(...q); else sfx('break', c.x, c.z); G.msg(heavy ? 'Ağır vurdun. İçindekinin bir kısmı kırıldı.' : 'Temiz kesildi. İçindekiler sağlam.', 3.4);
  }

  // ── bulmacalar ──
  const solve = (k, g = puz()[k].gate) => {
    G.S.gates['m_' + k] = 1; G.shake = Math.max(G.shake, .6);
    if (g) { World.openGate(g); g.openT = G.t; sfx('gate', g.x, g.z); for (const [x, q] of g.cells) G.dust(x + .5, g.y, q + .5, 16, 2.6); glow(g.x, g.y + 1, g.z, 26, 0x9fc4ff); }
    else { const s = puz()[k].sec; World.openSecret(s); z.rev = s.tiles.map((c, i) => [c[2], G.t + i * .075, c[0] + .5, c[1] + .5]); sfx('kor'); }
    sfx('gizli'); G.msg({ can: 'Dört çan sustu. Mühürlü taş yere indi.', heykel: 'Gölgeler yerine oturdu. Mühürlü taş yere indi.', fener: 'Karanlıkta bir yol belirdi.', goz: 'Göz ışığı gördü ve açıldı. Mühürlü taş yere indi.', goz2: 'Arşivin öbür gözü de açıldı. Mühürlü taş yere indi.' }[k], 4.2); G.save();
  };
  const reset = k => {
    if (k === 'can') { for (const p of puz().can.bells) if (p.down) { p.down = 0; gather(p); show(p.part); G.sparks([p.x, p.y + 2, p.z], 6, { g: -1 }); } z.seq.length = 0; sfx('fog'); G.msg('Sıra yanlıştı. İpler çanları geri çekti.'); }
    if (k === 'heykel') { z.mum = 0; for (const p of puz().heykel.idols) { gather(p); show(p.segs.slice(p.lv).flat()); if (p.lv < 4) G.dust(p.x, p.y + 1, p.z, 10, 1.6); p.lv = 4; p.h = 2.6; } sfx('fog'); G.msg('Kandil söndü. Heykeller yeniden uzadı.'); }
    if (k === 'fener') { for (const p of puz().fener.lamps) if (p.out) { p.out = 0; p.dead = false; gather(p); show(p.ids); p.light[4] = p.lum; G.sparks(p.light.slice(0, 3), 10, { g: -1 }); } sfx('blink'); }
  };
  const ring = (p, plane, from) => {
    if (p.down || done('can') || z.wait) { sfx('tick', p.x, p.z); return; } const d = away(p, from); p.down = 1; spill(solid(p.part), p, [d[0] * 1.3, .8, d[1] * 1.3], [d[1] * 2, rnd(-1, 1), -d[0] * 2]); hide(p.part); z.seq.push(p.no); G.S.cuts++; sfx('can' + p.no, p.x, p.z); G.hitstop(.05); G.shake = Math.max(G.shake, .22); G.fx.push({ k: 'blast', x: p.x, y: p.y + .1, z: p.z, r: 2.6, t: 0, T: .5 }); AI.noise(p, 11); if (z.seq.length === 4) z.wait = { k: 'can', t: 1.3 };
  };
  const LV = [.4, 1.05, 1.55, 2, 2.6];
  const lower = (p, plane, from) => {
    if (z.wait) return; if (!p.lv) { sfx('block', p.x, p.z); G.sparks([p.x, p.y + .4, p.z], 4); return; } const d = away(p, from), ids = p.segs[--p.lv]; spill(solid(ids), p, [d[0] * 2, 1.9, d[1] * 2], [d[1] * 2.4, rnd(-1.4, 1.4), -d[0] * 2.4]); hide(ids); p.h = LV[p.lv]; G.S.cuts++; G.dust(p.x, p.y + p.h, p.z, 7); G.sparks([p.x, p.y + p.h, p.z], 4); sfx('chop', p.x, p.z);
  };
  const snuff = (p, plane, from) => {
    const n = vnorm([plane.n[0], Math.abs(plane.n[1]) + .2, plane.n[2]]), d = away(p, from), [A, B] = Slice.cutAll(solid(p.ids), n, vdot(n, [p.x, clamp(plane.p[1], p.y + .6, p.y + 1.5), p.z]), 0); p.dead = true; p.out = 1; hide(p.ids); p.light[4] = 0; spill(A, p, [0, 0, 0], [0, 0, 0], { rooted: true }); spill(B, p, [d[0] * 1.2, .9, d[1] * 1.2], [d[1] * 1.5, rnd(-1, 1), -d[0] * 1.5]);
    G.S.cuts++; sfx('chop', p.x, p.z); sfx('blink', p.x, p.z); G.sparks(p.light.slice(0, 3), 14, { sp: 3 }); if (done('fener')) return; const L = puz().fener.lamps;
    if (p.cold) { z.wait = { k: 'fener', t: 1.5 }; G.msg('Soğuk ışık söndü. Yol da seninle birlikte unuttu.'); } else if (!z.wait && L.every(q => q.cold ? !q.out : q.out)) z.wait = { k: 'fener', t: .8 };
  };
  // ── zangocun çanları: ipi kesilen çan düşer ve susar, dinlenince ya da ölünce yeniden asılır ──
  const dusur = (p, d) => { p.down = 1; p.light[4] = 0; spill(solid(p.part), p, [d[0] * 1.4, .8, d[1] * 1.4], [d[1] * 2, rnd(-1, 1), -d[0] * 2]); hide(p.part); sfx('can' + p.no, p.x, p.z); G.shake = Math.max(G.shake, .25); G.dust(p.x, p.y + .2, p.z, 8, 2); };
  const ip = (p, plane, from) => {
    if (p.down) { sfx('tick', p.x, p.z); return; } dusur(p, away(p, from)); G.S.cuts++; G.hitstop(.06); G.sparks([p.x, p.y + 2, p.z], 8, { sp: 4 }); const e = G.boss; if (!e || e.t !== 'zangoc') return;
    if (e.act && e.act.type === 'atk' && e.act.m.k === 'cek' && e.act.t < e.act.m.w + e.act.delay) { breakFoe(e); G.say(e, 'İP KOPTU!', { red: 1, big: 1 }); sfx('crit', e.x, e.z); }
  };
  z.canlar = () => puz().zangoc.bells.filter(p => !p.down);
  z.canAs = () => { for (const p of puz().zangoc.bells) if (p.down) { p.down = 0; gather(p); show(p.part); p.light[4] = p.lum; G.sparks(p.light.slice(0, 3), 8, { g: -1 }); } };
  z.canSus = () => { for (const p of z.canlar()) dusur(p, [rnd(-1, 1), rnd(-1, 1)]); };
  z.canKur = () => { if (!G.S.dead.zangoc) return z.canAs(); for (const p of z.canlar()) { p.down = 1; p.light[4] = 0; hide(p.part); } };
  // ── rasathane: ışık pencereden girer, aynaların baktığı yöne gider, gözü bulursa mühür açılır ──
  const yon = d => [Math.sin(d * Math.PI / 4), Math.cos(d * Math.PI / 4)];
  z.yol = null; z.isikHesap = () => {
    const g = puz().goz, yol = []; let x = g.x, q = g.z, d = [0, 1], son = null, gor = null;
    for (let n = 0; n < 6; n++) {
      let X = x, Q = q, m = null; for (let L = .1; L < 44; L += .15) { X = x + d[0] * L; Q = q + d[1] * L; m = g.mir.find(p => p !== son && hyp(p.x - X, p.z - Q) < .3); if (m || (gor = g.goz.find(e => hyp(e.x - X, e.z - Q) < .6))) break; if (World.solid(X, Q) && World.floor(X, Q) > g.y + 1.2) break; let hit = 0; World.near(X, Q, .08, p => { if (!p.soft && !p.gate && p.sp !== 'ayna' && p.h > 1.3) hit = 1; }, 1.6); if (hit) break; }
      yol.push([x, q, m ? m.x : X, m ? m.z : Q]); if (!m) break; x = m.x; q = m.z; d = yon(m.d); son = m;
    }
    return z.yol = { yol, gor };
  };
  const aynaVur = (p, plane, from, how) => {
    G.sparks([p.x, p.y + 1.3, p.z], 6, { sp: 3 }); if (p.kubbe) { if (p.yor > G.t) { sfx('tick', p.x, p.z); G.say({ x: p.x, y: p.y, z: p.z, h: 1.8, scale: 1 }, 'ÇATLAK'); return; } p.don = p.don ? 0 : 1; sfx('ayna', p.x, p.z); G.hitstop(.03); return; }
    p.d = (p.d + (how === 'agir' ? 7 : 1)) % 8; sfx('ayna', p.x, p.z); G.hitstop(.03); z.isikHesap();
  };
  z.aynalar = () => G.boss && G.boss.t === 'muneccim' ? puz().kubbe : [];
  z.aynaKur = () => { for (const p of puz().kubbe) { p.don = 0; p.yor = 0; } };
  z.yansit = (p, e) => { p.don = 0; p.yor = G.t + 16; G.flash = .35; G.shake = Math.max(G.shake, .8); G.hitstop(.12); G.titre(.6, 1, 260); sfx('cam', p.x, p.z); sfx('crit', e.x, e.z); G.fx.push({ k: 'isin', a: [p.x, p.z], b: [e.x, e.z], y: p.y + 1.3, t: 0, T: .6, own: 1 }); G.sparks([p.x, p.y + 1.3, p.z], 26, { sp: 6 }); };
  const aynalar = dt => {
    for (const p of puz().kubbe) p.a = turnTo(p.a, p.a0 + (p.don ? Math.PI : 0), dt * 9);
    const g = puz().goz; for (const p of g.mir) p.a = turnTo(p.a, p.d * Math.PI / 4, dt * 7); if (!G.pl || hyp(G.pl.x - g.x, G.pl.z - g.z) > 48) return; z.yolT = (z.yolT || 0) - dt; if (z.yolT <= 0 || !z.yol) { z.yolT = .2; z.isikHesap(); }
    for (const q of g.goz) { if (done(q.k)) { q.dolu = 1; continue; } const on = z.yol.gor === q; q.dolu = clamp((q.dolu || 0) + (on ? dt / 1.1 : -dt * 2), 0, 1); if (q.dolu >= 1 && G.state === 'play') solve(q.k, q.gate); }
  };
  z.hit = (p, plane, from, how) => ({ ayna: aynaVur, sandik: chest, can: ring, heykel: lower, fener: snuff, ip })[p.sp](p, plane, from, how);
  const right = { can: () => z.seq.every((n, i) => n === i + 1), heykel: () => puz().heykel.idols.every(p => p.lv === p.tgt), fener: () => puz().fener.lamps.every(q => q.cold ? !q.out : q.out) };

  z.load = () => { // kayıttan: açılmış sandıklar ve çözülmüş bulmacalar yerli yerinde
    const S = G.S; z.yol = null; z.seq = []; z.wait = null; z.mum = 0; z.rev = []; for (const c of World.chests) if (S.items[c.id]) { c.open = true; c.p.soft = 1; z.body(c).open = 1; }
    if (done('can')) for (const p of puz().can.bells) { p.down = 1; hide(p.part); } if (done('heykel')) { z.mum = 1; for (const p of puz().heykel.idols) { hide(p.segs.slice(p.tgt).flat()); p.lv = p.tgt; p.h = LV[p.tgt]; } }
    if (done('fener')) { const s = puz().fener.sec; World.openSecret(s); show(s.under); for (const p of puz().fener.lamps) if (!p.cold) { p.out = 1; p.dead = true; p.light[4] = 0; hide(p.ids); } }
  };
  z.update = dt => {
    aynalar(dt);
    for (let i = z.rev.length - 1; i >= 0; i--) { const [k, t, x, q] = z.rev[i]; if (G.t < t) continue; z.rev.splice(i, 1); show([k]); glow(x, 8.5, q, 4, 0x9fc4ff); sfx('tick', x, q); }
    const w = z.wait; if (w && G.state === 'play' && (w.t -= dt) <= 0) { z.wait = null; right[w.k]() ? solve(w.k) : reset(w.k); }
  };
  z.uses = (add, p) => {
    for (const c of World.chests) if (!c.open && z.reach(c)) add({ ...c, y: c.y - .2 }, dist(p, c) / 1.6, 'İncele', () => { G.msg('Kapak gövdeye kaynamış. Kesmekten başka yol yok. Hafif bir vuruş yeter.', 4); sfx('tick'); });
    for (const e of G.foes) if (e.f.mimic && e.calm) add({ x: e.x, z: e.z, y: e.y - .2 }, dist(p, e) / 1.6, 'İncele', () => { if (e.peek) return AI.spring(e); e.peek = 1; G.msg('Kapağın kenarı ılık. İçeriden yavaş bir ses geliyor.', 4); sfx('growl', e.x, e.z, .25); });
    for (const n of World.notes) add(n, dist(p, n) / 1.7, 'Oku', () => { G.msg(n.txt, 7); sfx('tick'); });
    const h = puz().heykel; if (h && !done('heykel') && !z.wait) add({ x: h.mum.x, z: h.mum.z, y: h.mum.y }, dist(p, h.mum) / 1.5, 'Kandili yak', () => { z.mum = 1; z.wait = { k: 'heykel', t: 1.4 }; sfx('kor', h.mum.x, h.mum.z, .5); glow(h.mum.x, h.mum.y + 1.2, h.mum.z, 12, 0xffb04a); });
  };
  return z;
})();
