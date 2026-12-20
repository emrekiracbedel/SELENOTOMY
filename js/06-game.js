'use strict';
// ───────────── oyun durumu ve dövüş ─────────────
const SFX = { f: () => { } }; const sfx = (n, ...a) => SFX.f(n, ...a); // ses modülü sonradan bağlanır
const G = {
  state: 'title', t: 0, pl: null, foes: [], npcs: [], proj: [], fx: [], bits: [], decals: [], floats: [], boss: null, lock: null, stop: 0, slow: 1, slowT: 0, shake: 0, hurt: 0, flash: 0, S: null, I: null, msg: () => { }, ui: {}, heads: []
};
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const dist = (a, b) => hyp(a.x - b.x, a.z - b.z);
const angTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

// ── kayıt ──
const Save = {
  key: i => 'selenotomy-' + i, mem: {},
  get(i) { try { const s = localStorage.getItem(Save.key(i)); return s ? JSON.parse(s) : Save.mem[i] || null; } catch (e) { return Save.mem[i] || null; } },
  put(i, d) { Save.mem[i] = JSON.parse(JSON.stringify(d)); try { localStorage.setItem(Save.key(i), JSON.stringify(d)); } catch (e) { G.saveFail = true; } },
  del(i) { delete Save.mem[i]; try { localStorage.removeItem(Save.key(i)); } catch (e) { } }
};
G.newSave = (slot, name, cls, gift) => {
  const c = CLASSES.find(q => q.id === cls), g = GIFTS.find(q => q.id === gift);
  const S = { v: 1, slot, name: name || c.name, cls, lv: c.lv, lv0: c.lv, up0: 0, s: { ...c.s }, souls: 0, kor: 'esik', lit: {}, inv: { bicak: 0 }, weps: { [c.wp]: 0 }, wp: c.wp, wp2: null, rings: [], flaskMax: 4, dead: {}, gates: {}, items: {}, npc: {}, talked: {}, bought: {}, stain: null, time: 0, deaths: 0, kills: 0, cuts: 0, ng: 0, learn: {}, habit: null, quick: null, fresh: true };
  for (const k in g.give) S.inv[k] = (S.inv[k] || 0) + g.give[k];
  const ring = Object.keys(S.inv).find(k => ITEMS[k] && ITEMS[k].ring); if (ring) S.rings.push(ring);
  S.quick = ['bomba', 'bicak', 'solgun'].find(k => S.inv[k] > 0) || null;
  return S;
};
G.cls = () => CLASSES.find(c => c.id === G.S.cls);
G.ring = r => G.S.rings.includes(r);
G.maxHp = (S = G.S) => Math.round((82 + S.s.can * 12) * (S.rings.includes('yuzuk_kan') ? 1.15 : 1));
G.maxSt = (S = G.S) => 70 + S.s.day * 3;
G.maxOz = (S = G.S) => 34 + S.s.irf * 5;
G.atk = (S = G.S, w = S.wp) => { const W = WEAPONS[w], u = S.weps[w] || 0; let a = W.dmg * (1 + .13 * u); for (const k in W.sc) a += Math.max(0, S.s[k] - 7) * W.sc[k] * 1.55 * (1 + .05 * u); return a; };
G.spell = (S = G.S) => 26 + Math.max(0, S.s.irf - 6) * 2.5 * (1 + .1 * (S.weps[S.wp] || 0));
G.cost = lv => Math.round(120 + lv * 26 + Math.pow(lv, 2.15) * 1.9);
G.has = k => (G.S.inv[k] || 0) > 0;
G.give = (it, n = 1, quiet) => {
  if (it.startsWith('W:')) { const w = it.slice(2); if (G.S.weps[w] === undefined) G.S.weps[w] = 0; if (!quiet) G.ui.got && G.ui.got(WEAPONS[w].name, 1, w); return; }
  if (WEAPONS[it]) return G.give('W:' + it, n, quiet);
  G.S.inv[it] = (G.S.inv[it] || 0) + n; if (ITEMS[it].use && !G.S.quick) G.S.quick = it; if (!quiet) G.ui.got && G.ui.got(ITEMS[it].name, n, it);
};

// ── varlıklar ──
G.setWeapon = () => { const p = G.pl, w = WEAPONS[G.S.wp]; p.reach = w.reach; p.wpModel = w.model; p.two = w.two; p.dual = w.dual; p.look = { ...G.cls().look, shield: G.cls().shield && !w.two && !w.dual && !w.cast, wk: w.wk }; };
G.mkPlayer = () => {
  const k = World.kors.find(q => q.id === G.S.kor), p = G.pl = { x: World.start.x, z: World.start.z, yaw: Math.PI, scale: 1, r: .3, h: 1.7, clock: 0, spd: 0, walk: 0, act: null, block: 0, iv: 0, flash: 0, vy: 0, lost: {}, combo: 0, comboT: 0, buf: null, trail: [], stD: 0, vx: 0, vz: 0, kx: 0, kz: 0, safe: null };
  if (!G.S.fresh && k) { p.x = k.x + 1; p.z = k.z + 1; p.yaw = angTo(p, k); }
  p.y = World.hAt(p.x, p.z); p.hp = G.maxHp(); p.st = G.maxSt(); p.oz = G.maxOz(); p.flask = G.S.flaskMax; G.setWeapon(); p.safe = [p.x, p.z]; return p;
};
// ── denge: düşman seninle büyür, ama senden yavaş ──
const enIyi = S => Math.max(0, ...Object.values(S.weps));
// can: seviye az, dövme çok (senin vuruşunu dövme büyütür). vuruş: tersi (senin canını seviye büyütür)
G.olcek = e => {
  const S = G.S, f = e.f, ng = 1 + (S ? S.ng : 0) * .45, [l0, u0] = !S ? [0, 0] : S.ng ? [S.lv0, S.up0] : TABAN[e.t] || [8, 0], l = S ? Math.max(0, S.lv - l0) : 0, u = S ? Math.max(0, enIyi(S) - u0) : 0, k = e.hpM ? e.hp / e.hpM : 1;
  e.hpM = f.hp * ng * (1 + l * .005 + u * .035); e.hp = e.hpM * k; e.ng = ng * (1 + l * .007 + u * .015); e.iq = Math.max(f.iq, Math.min(.95, f.iq + l * .003 + u * .006));
};
G.olcekle = () => { for (const e of G.foes) G.olcek(e); };
// taşıdığın ruhla çıkabileceğin seviye de sayılır: harcamayıp biriktirmek sınırı aşırmaz
G.doyum = e => {
  const S = G.S, D = DIYAR[e.dy] || DIYAR[1]; if (e.f.boss || e.once) return 1; let l = S.lv, s = S.souls; while (s >= G.cost(l)) s -= G.cost(l++);
  return Math.pow(.7, Math.max(0, l + s / G.cost(l) - (D.ilk ? S.lv0 + D.ilk : D.sv + (S.ng ? S.lv0 - 7 : 0))));
};
G.odul = e => Math.max(1, Math.round(e.f.souls * (e.minion ? .2 : 1) * (1 + G.S.ng * .6) * (G.ring('yuzuk_ac') ? 1.25 : 1) * (e.f.boss ? 1 : (DIYAR[e.dy] || DIYAR[1]).ruh * G.doyum(e))));
G.mkFoe = (t, x, z, o = {}) => {
  const f = FOES[t], sc = f.scale || 1;
  const e = { foe: 1, t, f, x, z, y: World.hAt(x, z), yaw: o.yaw ?? rnd(TAU), hx: x, hz: z, scale: sc, r: f.r, h: (f.beast ? 1.05 : f.look.crawl ? .6 : 1.75) * sc, hp: 0, hpM: 0, dy: o.dy || World.zoneAt(x, z), look: f.look, wpModel: f.look.wp, two: f.look.two, reach: f.reach, clock: rnd(9), seed: rnd(9), spd: 0, walk: rnd(6), act: null, block: 0, iv: 0, flash: 0, pz: 0, pzT: 0, bl: 0, lost: {}, mode: 'idle', think: rnd(.4), cd: {}, kx: 0, kz: 0, vy: 0, trail: [], hpT: 0, calm: o.calm, orb: rnd() < .5 ? 1 : -1, lift: f.float || 0, flask: f.flask || 0, born: G.t, minion: o.minion, hitChain: 0 };
  G.olcek(e); G.foes.push(e); return e;
};
G.populate = () => {
  G.foes = G.foes.filter(() => false); G.proj.length = 0; G.fx.length = 0; G.boss = null; G.lock = null;
  for (const s of World.spawns) if (!(FOES[s.t].boss) && !(s.once && G.S.items[s.once])) { const e = G.mkFoe(s.t, s.x, s.z, s); if (s.once) { e.once = s.once; e.drop = s.drop; e.yaw0 = e.yaw; } }
  for (const a of World.arenas) if (!G.S.dead[a.id]) { const b = ARENA_BOSS[a.id], e = G.mkFoe(b, a.cx, a.cz, { yaw: { terzi: -1, zangoc: 1, yansi: 1, muneccim: 1 }[a.id] * Math.PI / 2 || 0 }); e.arena = a; e.calm = 1; if (e.f.ayna) G.yansit(e); }
  Giz.canKur(); Giz.aynaKur();
};
// suda kalan: senin bedenin ve elindeki silah, rengi solmuş. Dövüşte silah değiştirirsen o da değiştirir
const solgun = c => [16, 8, 0].reduce((s, k) => s | Math.round(lerp(c >> k & 255, 0x8fd0cc >> k & 255, .58)) << k, 0);
G.yansit = e => { const w = WEAPONS[G.S.wp]; if (e.wpModel === w.model && e.look.wk === w.wk && e.ay) return; const L = G.cls().look; e.ay = 1; e.look = { ...L, shield: G.cls().shield && !w.two && !w.dual && !w.cast, lum: .95, col: L.col.map(solgun), wc: 0xc4f0ee, wk: w.wk }; e.wpModel = w.model; e.two = w.two; e.dual = w.dual; e.reach = clamp(w.reach, 1.15, 1.85); };
G.mkNpcs = () => {
  G.npcs = []; G.heads = [];
  for (const n of World.npcs) {
    const dead = G.S.npc[n.id], look = { osk: { head: 'bare', bulk: 1.35, belt: 1, col: [0x8a6a5a, 0xe0b48c] }, vey: { head: 'hood', robe: 1, bulk: .9, scarf: 1, col: [0xa9b8d4, 0x5f9ad0] }, mirk: { head: 'sack', bulk: 1.15, belly: 1, col: [0x9a7a5a, 0xd8a04a] }, sus: { head: 'veil', robe: 1, bulk: .85, col: [0xe0e6f5, 0xdfe4f2] } }[n.id];
    const e = { npc: 1, id: n.id, name: n.name, x: n.x, z: n.z, y: World.hAt(n.x, n.z), yaw: n.yaw, yaw0: n.yaw, scale: 1, r: .35, h: 1.75, hp: 160, hpM: 160, look, wpModel: n.id === 'osk' ? 'bell' : n.id === 'sus' ? 'needle' : 'none', reach: .7, clock: rnd(9), spd: 0, walk: 0, act: null, lost: {}, pz: 0, flash: 0, kx: 0, kz: 0, trail: [] };
    e.hx = n.x; e.hz = n.z; if (n.id === 'osk') e.hp = e.hpM = 900; if (dead) G.heads.push({ id: n.id, name: n.name, x: dead.x, z: dead.z, y: World.hAt(dead.x, dead.z), look }); else G.npcs.push(e);
  }
};
G.load = S => {
  G.S = S; World.build(); if (R.ok) R.setStatic(World.inst); Debris.reset(); G.decals.length = 0; G.bits.length = 0; G.floats.length = 0; G.ezik.length = 0;
  if (S.lv0 == null) { S.lv0 = S.ng ? S.lv : CLASSES.find(c => c.id === S.cls).lv; S.up0 = S.ng ? enIyi(S) : 0; } // eski kayıt
  if (S.ng > 0 && !Object.keys(S.lit).length) S.lit.esik = 1; if (S.lit.yarik && !S.dead.muneccim) S.gates.yarik_ic = 1; if (S.dead.son) S.gates.ay = 1; // rasathaneden önceki kayıt: Kopuk Ada'dakinin yolu açık kalsın
  for (const k of World.kors) { k.lit = !!S.lit[k.id]; korLight(k); }
  for (const a of World.arenas) if (S.dead[a.id]) a.gates.forEach(g => World.openGate(g));
  for (const g of World.gates) if (S.gates[g.id]) World.openGate(g);
  for (const p of World.props) if (p.gateCells && S.gates[p.id]) { hideProp(p); World.cutGate(p); } Giz.load();
  AI.learn = S.learn || (S.learn = {}); AI.habit = S.habit || (S.habit = AI.newHabit());
  G.threadUp = S.dead.son && !S.won ? 1 : 0; G.threadT = 0; G.mkPlayer();
  { const s = S.stain; if (s && (World.hAt(s.x, s.z) <= VOID || World.solid(s.x, s.z))) { s.x = G.pl.x; s.z = G.pl.z; } } // harita değişince boşlukta kalan ruh, son Kor'un yanına gelir
  if (S.pos) { const p = G.pl, [x, z, hp, fl] = S.pos; if (World.hAt(x, z) > VOID && !World.solid(x, z)) { p.x = x; p.z = z; p.y = World.hAt(x, z); p.safe = [x, z]; p.hp = clamp(hp, 1, G.maxHp()); p.flask = fl; } S.pos = null; } G.populate(); G.mkNpcs(); G.slow = 1; G.slowT = G.stop = 0; G.zone = 0; G.state = 'play'; G.hurt = 0; G.dieT = 0; G.endT = 0; G.cut = 0; AI.flowT = 0;
};
const korLight = k => { k.light[3] = k.lit ? 9 : 3.5; k.light[4] = k.lit ? 1.5 : .5; };
G.quietSave = () => { if (!G.S) return; G.S.habit = AI.habit; G.S.learn = AI.learn; G.S.at = Date.now(); Save.put(G.S.slot, G.S); };
G.save = () => { if (!G.S) return; G.quietSave(); G.ui.saved && G.ui.saved(); };

// ── hareket ve çarpışma ──
function stand(x, z, y, r, fall) {
  const c = World.hAt(x, z); if (World.solid(x, z)) return false; if (c > y + .62) return false; if (!fall && (c <= VOID || c < y - 1.1)) return false;
  for (let i = 0; i < 8; i++) { const X = x + Math.sin(i * TAU / 8) * r, Z = z + Math.cos(i * TAU / 8) * r; if (World.solid(X, Z)) return false; const h = World.hAt(X, Z); if (h > y + .62) return false; if (!fall && (h <= VOID || h < y - 1.1)) return false; }
  return true;
}
// taklayla ya da itilerek kenara, duvara değen biri kilitlenmesin: gövdesi taşıyorsa yalnız taştığı yandan uzaklaşan adım serbest
function kurtul(e, dx, dz, r, fall) {
  const x = e.x + dx, z = e.z + dz, c = World.hAt(x, z); if (World.solid(x, z) || c <= VOID || c > e.y + .62 || c < e.y - 1.1) return false; let bx = 0, bz = 0, n0 = 0, n1 = 0; const kotu = (X, Z) => { const h = World.hAt(X, Z); return World.solid(X, Z) || h > e.y + .62 || !fall && (h <= VOID || h < e.y - 1.1); };
  for (let i = 0; i < 8; i++) { const s = Math.sin(i * TAU / 8), q = Math.cos(i * TAU / 8); if (kotu(e.x + s * r, e.z + q * r)) { n0++; bx += s; bz += q; } if (kotu(x + s * r, z + q * r)) n1++; }
  return n0 > 0 && n1 <= n0 && (dx * bx + dz * bz < 1e-6 || n1 < n0);
}
G.move = (e, dx, dz, fall) => {
  const n = Math.max(1, Math.ceil(hyp(dx, dz) / .25)); dx /= n; dz /= n; const r = Math.min(e.r, .48); let ok = true;
  for (let i = 0; i < n; i++) {
    if (stand(e.x + dx, e.z + dz, e.y, r, fall)) { e.x += dx; e.z += dz; } else if (stand(e.x + dx, e.z, e.y, r, fall)) { e.x += dx; ok = false; } else if (stand(e.x, e.z + dz, e.y, r, fall)) { e.z += dz; ok = false; } else { ok = false; const t = kurtul(e, dx, dz, r, fall) ? [dx, dz] : dx && kurtul(e, dx, 0, r, fall) ? [dx, 0] : dz && kurtul(e, 0, dz, r, fall) ? [0, dz] : null; if (!t) break; e.x += t[0]; e.z += t[1]; }
    const h = World.hAt(e.x, e.z); if (h > VOID && Math.abs(h - e.y) < .7) e.y = h;
  }
  World.near(e.x, e.z, e.r, p => {
    if (p.soft || p.gate) return; if (e.f && e.f.boss) { if (e.act && e.act.type === 'atk') cutProp(p, { n: [0, 1, 0], p: [p.x, p.y + p.h * .4, p.z] }, [e.x, e.z]); return; }
    const d = hyp(p.x - e.x, p.z - e.z) || .01, o = e.r + p.r - d; if (o > 0) { const ax = (e.x - p.x) / d * o, az = (e.z - p.z) / d * o; if (stand(e.x + ax, e.z + az, e.y, r, false)) { e.x += ax; e.z += az; } }
  });
  return ok;
};
function gravity(e, dt) {
  const h = World.hAt(e.x, e.z); if (e.y > h + .05) { e.vy -= 22 * dt; e.y += e.vy * dt; if (h > VOID && e.y <= h) { const v = e.vy; e.y = h; e.vy = 0; if (e === G.pl && v < -13) { hurtPlayer((-v - 11) * 16, null, [0, 0], { p: [e.x, e.y + .8, e.z], n: [0, 1, 0] }, 'fall'); } } } else { e.y = h > VOID ? h : e.y; e.vy = 0; }
}
G.los = (a, b) => { const d = dist(a, b), n = Math.ceil(d / .5); for (let i = 1; i < n; i++) { const k = i / n, x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k); if (World.solid(x, z) && (World.B[World.I(Math.floor(x), Math.floor(z))] || World.floor(x, z) > lerp(a.y, b.y, k) + 1.2)) return false; } return true; };

// ── görsel parçacıklar ──
G.blood = (p, dir, n, sp = 4) => { if (G.ui.opt && !G.ui.opt.blood) n = Math.ceil(n * .25); for (let i = 0; i < n; i++) G.bits.push({ x: p[0], y: p[1], z: p[2], vx: dir[0] * rnd(.3, 1) * sp + rnd(-1.6, 1.6), vy: rnd(.5, 4.6), vz: dir[1] * rnd(.3, 1) * sp + rnd(-1.6, 1.6), l: rnd(.4, 1.1), s: rnd(.05, .13), red: 1, em: .25, g: 14, stain: rnd() < .22 }); };
G.sparks = (p, n, o = {}) => { for (let i = 0; i < n; i++) G.bits.push({ x: p[0], y: p[1], z: p[2], vx: rnd(-1, 1) * (o.sp || 4), vy: rnd(-.2, 1) * (o.sp || 4), vz: rnd(-1, 1) * (o.sp || 4), l: rnd(.15, .5) * (o.l || 1), s: o.s || .06, red: o.red || 0, em: 1, g: o.g ?? 9 }); };
G.dust = (x, y, z, n, sp = 2) => { for (let i = 0; i < n; i++) { const a = rnd(TAU); G.bits.push({ x, y: y + .1, z, vx: Math.sin(a) * sp * rnd(.4, 1), vy: rnd(.2, 1.4), vz: Math.cos(a) * sp * rnd(.4, 1), l: rnd(.3, .7), s: rnd(.06, .16), red: 0, em: .15, g: 1.5 }); } };
// yere çarpan beden çimeni ezer: bıçaklar dışa yatar, halka halka titrer, birkaç saniyede doğrulur
G.ezik = []; G.ez = (x, z, f) => {
  const cim = World.matAt(x, z) === 15, y = World.hAt(x, z); if (y <= VOID) return; G.ezik = G.ezik.filter(q => G.t >= q.t && G.t - q.t < 4.2 && hyp(q.x - x, q.z - z) > .7).slice(-2); G.ezik.push({ x, z, f, t: G.t });
  if (cim) for (let i = 0; i < 34; i++) { const a = rnd(TAU), v = rnd(1.2, 4.6), r = rnd(.2, .9); G.bits.push({ x: x + Math.sin(a) * r, y: y + rnd(.05, .25), z: z + Math.cos(a) * r, vx: Math.sin(a) * v, vy: rnd(1.6, 4.8), vz: Math.cos(a) * v, l: rnd(.7, 1.6), s: rnd(.05, .1), red: 0, em: .3, g: 7, tint: [0x4fae6c, 0x78d08a, 0x3c8a5c][i % 3] }); }
};
G.say = (e, txt, o = {}) => { if (txt) G.floats.push({ e, txt: dil(txt), t: 0, T: o.T || 1.3, red: o.red, dy: o.dy || 0, big: o.big, sz: o.sz }); };
G.rip = []; G.ripple = (x, z, s = 1) => { G.rip.push([x, z, G.t, s]); if (G.rip.length > 14) G.rip.shift(); };
G.hitstop = t => { G.stop = Math.max(G.stop, t); };
// gamepad titreşimi: olaylar burada birikir, 11-main karede bir kez çalar. g kalın, z ince motor (0-1). Ekran sarsıntıları kendiliğinden eklenir
G.titre = (g, z, ms) => { const q = G.tit || (G.tit = { g: 0, z: 0, ms: 0 }); q.g = Math.max(q.g, g); q.z = Math.max(q.z, z); q.ms = Math.max(q.ms, ms); };

// ── kesme ──
const hideProp = p => { p.dead = true; if (R.ok) for (const i of p.ids) R.hide(i); if (p.light) { p.light[4] = 0; } };
// sahte duvar moloz olur: üstü toza döner, altı küçük parçalara ayrılıp iki yana saçılır; arkasındaki görünür kalır
function rubble(p, parts, dx, dz) {
  let L = [Slice.cutAll(parts, [0, 1, 0], p.y + 1.15, 0)[0]]; const cut = (n, d) => { L = L.flatMap(q => Slice.cutAll(q, n, d, 0).filter(a => a.length)); };
  cut(vnorm([rnd(-.2, .2), 1, rnd(-.2, .2)]), p.y + .55); const sx = dz, sz = -dx; for (const o of [-.45, .05, .5]) { const n = vnorm([sx + rnd(-.3, .3), rnd(-.35, .35), sz + rnd(-.3, .3)]); cut(n, vdot(n, [p.x + sx * o, p.y + .5, p.z + sz * o])); }
  for (const q of L) { const s = rnd(-1, 1); Debris.add(q, [dx * rnd(.2, 1.3) + sx * s * 1.8, rnd(.6, 2.4), dz * rnd(.2, 1.3) + sz * s * 1.8], [rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)], {}); }
  for (let y = .6; y < p.h; y += .7) G.dust(p.x, p.y + y, p.z, 9, 2.2);
}
// by: oyuncunun vuruşu ('hafif' / 'agir'). Sırlara yalnızca oyuncu dokunabilir
function cutProp(p, plane, from, power = 1, by) {
  if (p.dead) return; if (p.sp) { if (by) Giz.hit(p, plane, from, by); return; } const parts = p.ids.map(i => { const o = World.inst[i]; return Slice.fromPart(o.mesh, o.m, [o.p[0], o.p[1], o.p[2], o.p[3] * .2, o.p[4]]); });
  hideProp(p); let n = vnorm(plane.n); if (n[1] < 0) n = vmul(n, -1); let py = clamp(plane.p[1], p.y + .15, p.y + p.h * .92); p.cutY = py; const d = vdot(n, [p.x, py, p.z]);
  let [A, B] = Slice.cutAll(parts, n, d, p.flesh ? 1 : 0); if (!B.length) { B = A; A = []; }
  const a = Math.atan2(p.x - from[0], p.z - from[1]) + (p.sec && p.kind !== 'fake' ? 2.5 : 0), dx = Math.sin(a), dz = Math.cos(a), big = p.h > 2 && !p.sec; // gizli odanın ağacı dışarı devrilir
  if (p.kind === 'fake') rubble(p, parts, dx, dz); else {
  if (A.length) Debris.add(A, [0, 0, 0], [0, 0, 0], { rooted: true });
  Debris.add(B, [dx * (big ? .9 : 2.6) * power + n[0] * .6, big ? .8 : 2.2, dz * (big ? .9 : 2.6) * power + n[2] * .6], [dz * rnd(.6, 1.8), rnd(-1.4, 1.4), -dx * rnd(.6, 1.8)], { flesh: p.flesh }); }
  if (p.flesh) G.blood([p.x, py, p.z], [dx, dz], 12); else { G.dust(p.x, py, p.z, 6); } G.sparks([p.x, py, p.z], 4);
  G.S.cuts++; sfx('chop', p.x, p.z); if (p.gateCells) { World.cutGate(p); G.S.gates[p.id] = 1; G.msg(p.msg || 'Duvar, duvar değilmiş.'); if (p.sec) { sfx('gizli'); G.dust(p.x, p.y, p.z, 26, 3.4); } }
  if ((p.kind === 'pot' || p.kind === 'barrel' || p.kind === 'crate') && rnd() < .16) { const it = rnd() < .6 ? 'bicak' : 'bomba'; G.give(it, it === 'bicak' ? 2 : 1); }
}
function cutBody(b, plane, dir) {
  const parts = Debris.worldParts(b); let [A, B] = Slice.cutAll(parts, plane.n, vdot(plane.n, plane.p), b.flesh ? 1 : 0); if (!A.length || !B.length) { if (!b.rooted) { b.sleep = false; b.still = 0; b.vel = vadd(b.vel, [dir[0] * 2.4, 2.2, dir[1] * 2.4]); b.w = [rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)]; Debris.dirty = true; } b.hitT = .35; return; }
  Debris.list.splice(Debris.list.indexOf(b), 1); const lowA = !b.rooted || plane.n[1] >= 0;
  const mk = (P, s, root) => { const q = Debris.add(P, root ? [0, 0, 0] : [dir[0] * 2 + plane.n[0] * s * 1.4, rnd(1.4, 2.8), dir[1] * 2 + plane.n[2] * s * 1.4], root ? [0, 0, 0] : [rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)], { flesh: b.flesh, rooted: root }); if (q) { q.hitT = .35; q.tag = b.tag; } };
  mk(A, -1, b.rooted && lowA); mk(B, 1, b.rooted && !lowA); if (b.flesh) G.blood(plane.p, dir, 8); else G.sparks(plane.p, 3); G.S.cuts++; sfx(b.flesh ? 'flesh' : 'chop', plane.p[0], plane.p[2], .6);
}
// canlıyı saldırının gerçek düzleminden ikiye ayır
function splitBody(e, plane, dir, force = 1) {
  const parts = []; Rig.parts({ ...e, flash: 0 }, (mesh, m, lum, mat, red, em, gr, tint) => parts.push(Slice.fromPart(mesh, m, [lum * .9, mat, red, em > .8 && mat === 10 ? .5 : 0, tint])));
  let n = vnorm(plane.n); const c = [e.x, clamp(plane.p[1], e.y + e.h * .3, e.y + e.h * .78), e.z]; if (Math.abs(n[1]) < .12) n = vnorm([n[0], .35, n[2]]); if (n[1] < 0) n = vmul(n, -1);
  if (e.hold) { const m = e.hold, q = M.pt(m, [0, .95, 0]); n = vnorm([m[1], m[5] + .15, m[9]]); c.splice(0, 3, ...q); } // elde tutulan beden belinden ayrılır
  const d = vdot(n, c); const [A, B] = Slice.cutAll(parts, n, d, 1); const s = e.scale;
  Debris.add(B, [dir[0] * 3.2 * force + n[0] * 1.2, 3.4 + s * .4, dir[1] * 3.2 * force + n[2] * 1.2], [dir[1] * 5 / s, rnd(-3, 3) / s, -dir[0] * 5 / s], { flesh: true, id: e === G.pl ? .3 : .2 });
  Debris.add(A, [dir[0] * .7, .4, dir[1] * .7], [dir[1] * 1.5 / s, rnd(-.8, .8) / s, -dir[0] * 1.5 / s], { flesh: true, id: e === G.pl ? .3 : .2 });
  G.blood(c, dir, Math.min(70, 26 * s), 4 + s); G.decal(e.x + dir[0] * .4, e.z + dir[1] * .4, 1.1 * s);
}
G.decal = (x, z, s) => { const h = World.hAt(x, z); if (h <= VOID || G.ui.opt && !G.ui.opt.blood) return; G.decals.push([x, h, z, s, rnd(TAU)]); if (G.decals.length > 90) G.decals.shift(); };
function sever(e, gr, dir) { // yaşayan düşmandan uzuv koparma
  const parts = []; Rig.parts({ ...e, flash: 0 }, (mesh, m, lum, mat, red, em, g, tint) => { if (g === gr || gr === 'aR' && g === 'wp') parts.push(Slice.fromPart(mesh, m, [lum, mat, red, 0, tint])); }); if (!parts.length) return; e.lost[gr] = 1; if (gr === 'aR') e.lost.wp = 1;
  Debris.add(parts, [dir[0] * 4 + rnd(-1, 1), 4.5, dir[1] * 4 + rnd(-1, 1)], [rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)], { flesh: true }); G.blood([e.x, e.y + e.h * .7, e.z], dir, 16, 5); sfx('flesh', e.x, e.z); G.S.cuts++;
}

// ── hasar ──
function hurtPlayer(dmg, from, dir, plane, kind, o = {}) {
  const p = G.pl; if (G.state !== 'play' || p.hp <= 0) return 'no'; if (p.iv > 0 && kind !== 'fall') { if (from && from.act) { from.act.dodged = 1; AI.onDodge(from); if (G.ring('yuzuk_yanki') && !from.act.echo && p.act && p.act.type === 'roll') { from.act.echo = 1; p.st = Math.min(G.maxSt(), p.st + 24); sfx('yanki', p.x, p.z); G.sparks([p.x, p.y + .9, p.z], 8, { sp: 2.5, g: -1 }); } } return 'dodge'; }
  const face = from ? Math.abs(angDiff(p.yaw, Math.atan2(from.x - p.x, from.z - p.z))) : 9;
  if (p.act && p.act.type === 'parry' && p.act.t > .03 && p.act.t < (p.look.shield ? .25 : .2) * (p.act.spam ? .5 : 1) && face < 1.3 && kind === 'melee') {
    sfx('parry', p.x, p.z); G.sparks([p.x + Math.sin(p.yaw) * .7, p.y + 1.2, p.z + Math.cos(p.yaw) * .7], 22, { sp: 7 }); G.hitstop(.14); G.titre(.45, 1, 140); G.flash = .22; G.shake = .5; p.act = null; p.st = Math.min(G.maxSt(), p.st + 25); G.say(p, 'SAVUŞTU!');
    if (from.f.boss) { from.pz += from.f.poise * .42; if (from.pz >= from.f.poise) breakFoe(from); else from.act = { type: 'stag', t: 0, T: .7, side: 1 }; } else breakFoe(from); AI.habit.parry = lerp(AI.habit.parry, 1, .2); return 'parry';
  }
  dmg *= 1 - (G.cls().armor || 0) - (G.ring('yuzuk_demir') ? .1 : 0); if (from) dmg *= from.ng || 1; const po = o.po || 40;
  if (p.block > 0 && face < 1.35 && kind !== 'fall' && !o.unb) {
    const sh = p.look.shield, c = dmg * (sh ? .52 : .85); p.st -= c; p.stD = .9; const through = dmg * (sh ? .1 : .48); p.hp -= through; sfx('block', p.x, p.z); G.sparks([p.x + Math.sin(p.yaw) * .5, p.y + 1.1, p.z + Math.cos(p.yaw) * .5], 9, { sp: 5 }); G.shake = Math.max(G.shake, .25); G.titre(.3, .5, 90); p.kx += dir[0] * 3.4; p.kz += dir[1] * 3.4;
    if (p.st <= 0) { p.st = 0; p.act = { type: 'stag', t: 0, T: 1.05, side: 1 }; p.block = 0; G.say(p, 'KALKAN DÜŞTÜ', { red: 1 }); sfx('break', p.x, p.z); } else p.act = { type: 'guard', t: 0, T: .16 }; if (p.hp > 0) return 'block';
  } else { p.hp -= dmg; G.hurt = 1; G.shake = Math.max(G.shake, .4 + dmg / 260); G.titre(Math.min(1, .45 + dmg / 180), .5, 170 + Math.min(160, dmg)); G.hitstop(.055); sfx('hurt', p.x, p.z); G.blood([p.x, p.y + 1.1, p.z], dir, 12); p.kx += dir[0] * (2.5 + po * .05); p.kz += dir[1] * (2.5 + po * .05); const heavy = p.act && p.act.type === 'atk' && WEAPONS[G.S.wp].two && p.act.heavy && po < 60; if (!heavy) { p.act = { type: 'stag', t: 0, T: po > 60 ? .72 : .4, side: rnd() < .5 ? 1 : -1 }; p.buf = null; } { const T = p.act ? p.act.T || .4 : .4, again = G.t - (p.lastHurt ?? -9) < 1.2; p.iv = Math.max(p.iv, again ? T + .3 : kind === 'melee' ? .3 : T + .12); p.lastHurt = G.t; } if (from && from.foe) { AI.onHit(from); } }
  if (p.hp <= 0 && kind !== 'fall' && G.ring('yuzuk_ayna') && !G.S.ayna) { aynaKir(p); return 'hit'; }
  if (p.hp <= 0) killPlayer(plane, dir, from); return 'hit';
}
// ayna yüzüğü: yansıman senin yerine ölür, Kor'da dinlenene kadar suda görünmezsin
function aynaKir(p) {
  G.S.ayna = 1; p.hp = G.maxHp() * .3; p.iv = 1.4; G.flash = .3; G.slow = .35; G.slowT = .5; G.titre(.9, .9, 320); sfx('cam', p.x, p.z); G.msg('Yansıman senin yerine öldü.'); G.ripple(p.x, p.z, 1.5);
  for (let i = 0; i < 46; i++) { const a = rnd(TAU), h = rnd(.2, 1.7), v = rnd(1, 4); G.bits.push({ x: p.x + Math.sin(a) * .35, y: p.y + h, z: p.z + Math.cos(a) * .35, vx: Math.sin(a) * v, vy: rnd(.5, 3.4), vz: Math.cos(a) * v, l: rnd(.7, 1.5), s: rnd(.05, .13), red: 0, em: 1, g: 8, tint: 0xa8ecf0 }); }
}
function killPlayer(plane, dir, from, fell) {
  const p = G.pl; p.hp = 0; G.titre(1, .7, 600); G.state = 'dead'; G.dieT = 0; G.S.deaths++; G.killer = from; G.dieLine = fell ? 'Boşluk seni bir süre düşündü, sonra bıraktı.' : DEATH_LINES[Math.floor(rnd(DEATH_LINES.length))]; G.fell = fell;
  G.S.stain = G.S.souls > 0 ? { x: p.safe[0], z: p.safe[1], n: G.S.souls } : null; G.S.souls = 0; G.lock = null; G.slow = .22; G.slowT = 1.1; sfx('death'); if (!fell) splitBody(p, plane || { n: [.2, 1, 0], p: [p.x, p.y + 1, p.z] }, dir && (dir[0] || dir[1]) ? dir : [Math.sin(p.yaw), Math.cos(p.yaw)]); p.gone = !fell; G.save();
}
G.killPlayer = (plane, dir, from) => killPlayer(plane, dir, from); G.killNpc = (e, plane, dir) => killNpc(e, plane, dir);
function breakFoe(e) { e.pz = 0; e.act = { type: 'broken', t: 0, T: e.f.boss ? 2.7 : 2.1 }; e.block = 0; sfx('break', e.x, e.z); G.say(e, 'SARSILDI', { red: 1 }); G.sparks([e.x, e.y + e.h * .6, e.z], 12); }

// oyuncunun bir şeye vurması
G.hitFoe = (e, dmg, po, dir, plane, o = {}) => {
  const p = G.pl; if (e.hp <= 0 || e.dying || e.dip) return; if (e.iv > 0) { G.say(e, 'SIYIRDI'); return; } const f = e.f; let mul = 1, crit = false, txt = null;
  if (e.npc && e.id === 'osk') return Usta.hit(e, dmg, dir, plane, o);
  if (e.npc) { e.hp -= dmg; e.flash = .12; G.blood([e.x, e.y + 1.2, e.z], dir, 10); sfx('flesh', e.x, e.z); G.say(e, ['NE YAPIYORSUN?', 'DUR!', 'BEN SATICIYIM LAN!', 'AH!'][Math.floor(rnd(4))], { red: 1 }); if (e.hp <= 0) killNpc(e, plane, dir); return; }
  const back = Math.abs(angDiff(e.yaw, Math.atan2(p.x - e.x, p.z - e.z))) > 2.1, nap = (f.mimic || f.suda) && e.calm, icer = f.ayna && e.act && e.act.type === 'heal' && e.act.t < .85; e.mode = 'hunt'; e.hpT = 4; e.calm = 0; AI.alert(e, 9);
  if (e.act && e.act.type === 'eparry' && e.act.t < .3 && !o.ranged && !back) { sfx('parry', e.x, e.z); G.titre(.7, .9, 220); G.hitstop(.12); G.flash = .15; G.sparks([e.x, e.y + 1.3, e.z], 18, { sp: 6 }); p.act = { type: 'broken', t: 0, T: 1.15 }; p.st = Math.max(0, p.st - 25); G.say(p, 'SAVUŞTURULDUN', { red: 1 }); e.act = null; e.think = .05; e.force = 'x'; return; }
  if (e.act && (e.act.type === 'broken' || e.act.type === 'kur')) { mul = (e.act.type === 'kur' ? 2.2 : 2.7) * (o.crit || 1) * (G.ring('yuzuk_kutup') ? 1.3 : 1); crit = true; txt = 'KRİTİK'; e.act = { type: 'stag', t: 0, T: f.boss ? .9 : .8, side: 1 }; e.iv = .12; G.hitstop(.16); G.shake = .7; G.flash = .12; }
  else if (nap) { mul = 2; txt = 'UYKUDA'; G.shake = Math.max(G.shake, .4); } else if (back && !f.boss && !o.ranged) { mul = (o.model === 'dagger' ? 1.9 : 1.4) * (G.ring('yuzuk_golge') ? 1.25 : 1); txt = 'ARKADAN'; }
  if (e.block > 0 && !back && !crit && !o.ranged && f.shield && !e.lost.aL) {
    e.pz += po * 1.2; sfx('block', e.x, e.z); G.sparks([e.x + Math.sin(e.yaw) * .5, e.y + 1.1, e.z + Math.cos(e.yaw) * .5], 8, { sp: 5 }); G.hitstop(.03); e.hp -= dmg * .12; if (e.pz >= f.poise) { breakFoe(e); if (o.heavy && rnd() < .5) sever(e, 'aL', dir); } else e.counter = 1; if (e.hp > 0) return;
  }
  dmg = dmg * mul * rnd(.95, 1.05); e.hp -= dmg; e.flash = .1; if (!o.foe) crit ? G.titre(.9, .9, 200) : G.titre(Math.min(.5, .12 + dmg / 500), .3 + Math.min(.3, dmg / 300), 65); G.hitstop(crit ? .16 : .035 + Math.min(.05, dmg / 2400)); sfx(crit ? 'crit' : 'flesh', e.x, e.z); G.blood([e.x, clamp(plane.p[1], e.y + .3, e.y + e.h), e.z], dir, crit ? 34 : 9 + Math.min(14, dmg / 9)); G.shake = Math.max(G.shake, .12 + Math.min(.3, dmg / 400));
  G.floats.push({ x: e.x, y: e.y + e.h * .85, z: e.z, txt: Math.round(dmg) + (txt ? ' ' + dil(txt) : ''), t: 0, T: .9, red: crit, num: 1 }); if (o.bleed) { e.bl += o.bleed; if (e.bl >= 100) { e.bl = 0; const b = 45 + e.hpM * (f.boss ? .055 : .16); e.hp -= b; G.blood([e.x, e.y + e.h * .6, e.z], dir, 40, 6); G.say(e, dil('KANAMA {0}', Math.round(b)), { red: 1 }); sfx('crit', e.x, e.z); } }
  if (e.hp <= 0) return G.kill(e, plane, dir);
  if (icer) { e.flask = 0; breakFoe(e); G.say(e, 'ŞİŞESİ KIRILDI', { red: 1, big: 1 }); sfx('cam', e.x, e.z); return; } // içerken vurulursa şişesi elinde kırılır
  if (!f.boss && !f.beast && e.hp < e.hpM * .45 && !e.cutOnce && dmg > e.hpM * .12 && rnd() < (f.elite ? .22 : .4)) { e.cutOnce = 1; sever(e, rnd() < .5 ? 'aR' : 'aL', dir); e.pz += f.poise * .5; }
  e.kx += dir[0] * 12 * po / (f.poise + 40) / e.scale; e.kz += dir[1] * 12 * po / (f.poise + 40) / e.scale; e.pz += crit ? 0 : po; e.pzT = 3.5; const hyper = e.act && e.act.type === 'atk' && (e.act.m.hy || f.boss);
  if (e.pz >= f.poise) { if (f.boss || f.elite) breakFoe(e); else { e.pz = 0; e.act = { type: 'stag', t: 0, T: .52, side: rnd() < .5 ? 1 : -1 }; } } else if (!hyper && !f.boss && !f.elite && po >= f.poise * .55 && !(e.act && e.act.type === 'atk' && e.act.t > e.act.m.w)) e.act = { type: 'stag', t: 0, T: .3, side: 1 };
};
function killNpc(e, plane, dir) {
  G.npcs.splice(G.npcs.indexOf(e), 1); const hd = { x: e.x + dir[0] * 1.2, z: e.z + dir[1] * 1.2 }; if (World.solid(hd.x, hd.z) || World.hAt(hd.x, hd.z) <= VOID) { hd.x = e.x; hd.z = e.z; } const E = { ...e, lost: { head: 1 } }; G.S.npc[e.id] = hd; splitBody(E, { n: plane.n, p: plane.p }, dir);
  G.heads.push({ id: e.id, name: e.name, x: hd.x, z: hd.z, y: World.hAt(hd.x, hd.z), look: e.look }); G.S.cuts++; sfx('crit', e.x, e.z); G.msg(dil('{0} ikiye ayrıldı. Kafa hâlâ konuşuyor.', dil(e.name))); if (e.id === 'mirk') G.give('bomba', 3); if (e.id === 'osk') G.give('tas', 1); if (e.id === 'sus') G.give('solgun', 2);
}
G.kill = (e, plane, dir) => {
  const f = e.f; if (f.boom && !e.dying) { e.dying = .95; e.swell = 1; e.act = { type: 'stag', t: 0, T: 2 }; G.say(e, 'GELİYOR...', { red: 1 }); sfx('swell', e.x, e.z); return; }
  const i = G.foes.indexOf(e); if (i >= 0) G.foes.splice(i, 1); if (G.lock === e) { G.lock = null; G.relock = .25; } splitBody(e, plane, dir, f.boss ? .7 : 1); G.S.kills++; G.S.cuts++;
  const s = G.odul(e), tok = G.doyum(e); if (!G.S.doydu && !e.minion && tok < .4) { G.S.doydu = 1; G.msg('Bu ruhlar artık seni doyurmuyor.'); } G.S.souls += s; G.ui.souls && G.ui.souls(s); for (let k = 0; k < Math.min(14, 3 + s / 60); k++) G.bits.push({ x: e.x + rnd(-.4, .4), y: e.y + rnd(.3, 1.4), z: e.z + rnd(-.4, .4), vx: rnd(-1, 1), vy: rnd(1, 3), vz: rnd(-1, 1), l: 1.6, s: .09, red: 0, em: 1, g: -1, home: 1 });
  if (dist(e, G.pl) < 8) G.titre(.4, .5, 130); if (G.ring('yuzuk_toz')) G.pl.hp = Math.min(G.maxHp(), G.pl.hp + G.maxHp() * .05); G.hitstop(.07);
  if (f.split) for (const s2 of [-1, 1]) { const q = G.mkFoe('surunen', e.x + Math.cos(e.yaw) * s2 * .7, e.z - Math.sin(e.yaw) * s2 * .7, { yaw: e.yaw, minion: 1, dy: e.dy }); if (!stand(q.x, q.z, q.y, .3)) { q.x = e.x; q.z = e.z; q.y = e.y; } q.mode = 'hunt'; q.act = { type: 'stag', t: 0, T: .7, side: s2 }; }
  if (e.once) { G.S.items[e.once] = 1; for (const d of e.drop) G.give(...d); sfx('sandik', e.x, e.z); } else if (!f.boss && !e.minion && rnd() < .13 * Math.max(.2, tok)) { const it = rnd() < .34 ? 'tas' : rnd() < .5 ? 'bicak' : rnd() < .6 ? 'bomba' : 'kul'; G.give(it, it === 'bicak' ? 3 : 1); }
  if (f.boss) bossDown(e);
};
function boom(e) { const i = G.foes.indexOf(e); if (i >= 0) G.foes.splice(i, 1); e.dying = 0; e.f = { ...e.f, boom: 0 }; G.foes.push(e); explode(e.x, e.y, e.z, 2.9, 78, null, e); G.kill(e, { n: [rnd(-.5, .5), 1, rnd(-.5, .5)], p: [e.x, e.y + 1, e.z] }, [rnd(-1, 1), rnd(-1, 1)]); }
function explode(x, y, z, r, dmg, byPl, self) {
  sfx('boom', x, z); G.shake = Math.max(G.shake, .8); G.sparks([x, y + .6, z], 46, { sp: 9, s: .1, red: .4, l: 1.5 }); G.dust(x, y, z, 24, 5); G.fx.push({ k: 'blast', x, y, z, r, t: 0, T: .3 });
  const hit = (e, d) => { const a = Math.atan2(e.x - x, e.z - z), dir = [Math.sin(a), Math.cos(a)]; return [dir, { n: [dir[0] * .3, 1, dir[1] * .3], p: [e.x, e.y + e.h * .55, e.z] }]; };
  for (const e of [...G.foes, ...G.npcs]) if (e !== self && hyp(e.x - x, e.z - z) < r + e.r) { const [d, pl] = hit(e); G.hitFoe(e, byPl ? dmg : dmg * .8, 60, d, pl, { ranged: 1, foe: !byPl }); }
  if (hyp(G.pl.x - x, G.pl.z - z) < r && !(byPl && hyp(G.pl.x - x, G.pl.z - z) > r * .6)) { const [d, pl] = hit(G.pl); hurtPlayer(byPl ? dmg * .5 : dmg, null, d, pl, 'blast', { po: 75 }); }
  World.near(x, z, r * .9, p => { if (!p.gate || byPl) cutProp(p, { n: [rnd(-.4, .4), 1, rnd(-.4, .4)], p: [p.x, p.y + p.h * rnd(.2, .6), p.z] }, [x, z], 1.5, byPl ? 'agir' : 0); });
}
function bossDown(e) {
  const a = e.arena; G.S.dead[a.id] = 1; G.boss = null; G.slow = .18; G.slowT = 1.5; G.shake = 1; a.gates.forEach(g => World.openGate(g)); G.fx.length = 0; G.proj.length = 0; for (const f of [...G.foes]) if (f.minion) G.kill(f, { n: [0, 1, 0], p: [f.x, f.y + .8, f.z] }, [0, 1]);
  G.ui.banner && G.ui.banner(e.f.son || 'BÜYÜK RUH BİÇİLDİ', FOES[e.t].name, 4.6); if (a.id === 'zangoc') Giz.canSus(); sfx('victory'); for (const d of e.f.drop) G.give(...[d].flat()); if (a.id === 'son') { G.threadUp = 1; G.threadT = G.t + 2; G.S.stats = 1; } G.pl.hp = Math.min(G.maxHp(), G.pl.hp + G.maxHp() * .5); G.save();
}

// ── oyuncu eylemleri ──
const canAct = p => !p.act || (p.act.type === 'guard') || p.act.type === 'atk' && p.act.t > p.act.m.w + p.act.m.a + p.act.m.r * .42;
function startAttack(kind) {
  const p = G.pl, w = WEAPONS[G.S.wp]; if (p.st <= 1) { G.say(p, 'NEFES...'); return false; } let m; const heavy = kind === 'heavy';
  if (heavy) { m = w.heavy; p.combo = 0; } else { m = w.light[p.combo % w.light.length]; p.combo++; } if (p.sprintT > .25 && !heavy) { m = { ...m, lunge: (m.lunge || 1) + 4.5, mul: (m.mul || 1) * 1.2 }; }
  if (m.spell && !m.free) { const c = m.spell === 'ok' ? 7 : 20; if (p.oz < c) { G.say(p, 'ÖZ YOK'); m = { ...m, spell: null }; } else p.oz -= c; }
  p.st -= m.st; p.stD = .55; p.act = { type: 'atk', m, t: 0, delay: 0, heavy, hit: new Set() }; p.trail.length = 0; aimYaw(p, true); sfx(heavy || w.two ? 'swingH' : 'swing', p.x, p.z); AI.noise(p, 7); return true;
}
// zangoca kilitliyken: o uzaktaysa vuruş, dibindeki çanın ipine döner. Müneccimde de aynaya
const ipYakin = p => { const L = G.lock.t === 'zangoc' ? Giz.canlar() : G.lock.t === 'muneccim' ? Giz.aynalar().filter(q => !q.don) : null; return L && dist(p, G.lock) > p.reach + G.lock.r + .9 ? L.find(b => dist(p, b) < p.reach + b.r + .35) : null; };
function aimYaw(p, snap) { let a = null; if (G.lock) a = angTo(p, ipYakin(p) || G.lock); else if (G.I.aim !== null) a = G.I.aim; else if (G.I.mag > .2) a = G.I.dir; if (a !== null) p.yaw = snap ? a : turnTo(p.yaw, a, .25); }
function startRoll() {
  const p = G.pl; if (p.st <= 1) { G.say(p, 'NEFES...'); return false; } const I = G.I, rm = G.cls().roll || 1; p.st -= 21; p.stD = .5; const L = G.lock, a = I.mag > .2 ? I.dir : (L ? angTo(p, L) : p.yaw) + Math.PI; p.act = { type: 'roll', t: 0, T: .52 / Math.sqrt(rm), dir: a }; if (!L) p.yaw = a; /* kilitliyken yüz düşmanda kalır, beden gittiği yöne takla atar */ p.iv = .37 * rm; p.block = 0; p.trail.length = 0; sfx('roll', p.x, p.z); G.dust(p.x, p.y, p.z, 5); AI.onRoll(a); AI.noise(p, 9); return true;
}
function castSpell(p, kind) {
  const d = G.spell() * (WEAPONS[G.S.wp].cast ? 1 : .7), h = [p.x + Math.sin(p.yaw) * .8, p.y + 1.15, p.z + Math.cos(p.yaw) * .8]; sfx('cast', p.x, p.z);
  if (kind === 'isik' && !G.S.inv.isik_kesik && G.S.wp === 'asa') { for (const o of [-.16, 0, .16]) G.proj.push({ own: 1, k: 'orb', x: h[0], y: h[1], z: h[2], vx: Math.sin(p.yaw + o) * 15, vz: Math.cos(p.yaw + o) * 15, r: .28, dmg: d * .85, po: 22, l: 1.1, by: 'agir' }); }
  else if (kind === 'isik') G.proj.push({ own: 1, k: 'wave', x: h[0], y: h[1] - .15, z: h[2], vx: Math.sin(p.yaw) * 15, vz: Math.cos(p.yaw) * 15, r: 1.1, dmg: d * 1.9, po: 45, l: .95, pierce: 1, hit: new Set(), tilt: p.act && p.act.m.a0 < 0 ? .3 : -.3 });
  else if (kind === 'yildiz') { const L = G.lock, D = L ? 0 : G.I.aimD ? clamp(G.I.aimD, 2, 11) : 6, x = L ? L.x + (L.sx || 0) * .3 : p.x + Math.sin(p.yaw) * D, z = L ? L.z + (L.sz || 0) * .3 : p.z + Math.cos(p.yaw) * D, y = World.hAt(x, z); sfx('burc', x, z); G.fx.push({ k: 'dusen', x, z, y: y > VOID ? y : p.y, r: 1.75, t: 0, T: .5, dmg: d * 2.5 }); }
  else { const two = G.S.inv.ok_catal && G.S.wp === 'asa'; for (const o of two ? [-.085, .085] : [0]) G.proj.push({ own: 1, k: 'orb', x: h[0], y: h[1], z: h[2], vx: Math.sin(p.yaw + o) * 17, vz: Math.cos(p.yaw + o) * 17, r: .26, dmg: d * (two ? .64 : 1), po: two ? 10 : 16, l: 1.15 }); }
}
function useItem() {
  const p = G.pl, k = G.S.quick; if (!k || !G.has(k)) { G.S.quick = Object.keys(G.S.inv).find(i => ITEMS[i].use && G.S.inv[i] > 0) || null; return; }
  if (k === 'solgun') { G.S.inv[k]--; G.S.souls += 400; G.ui.souls && G.ui.souls(400); sfx('soul'); G.sparks([p.x, p.y + 1, p.z], 14, { g: -2 }); return; }
  if (k === 'kul') { if (G.boss) { G.msg('Burada kül işe yaramıyor. Sen de kaçmıyorsun.'); return; } G.S.inv[k]--; G.toKor(); return; } aimYaw(p, true); p.act = { type: 'item', t: 0, T: .55, k }; G.S.inv[k]--; p.stD = .4; p.st -= 8;
}
function throwItem(p, k) { const a = p.yaw, d = G.lock ? Math.min(13, dist(p, G.lock)) : G.I.aimD ? clamp(G.I.aimD, 2, 12) : 8, s = { x: p.x + Math.sin(a) * .5, y: p.y + 1.4, z: p.z + Math.cos(a) * .5 }; if (k === 'bomba') { const v = 11, t = d / v; G.proj.push({ own: 1, k: 'bomb', ...s, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 9 * t - 1.1 / t, g: 18, r: .2, l: 3, dmg: 95 + G.S.lv * 2.5 }); } else G.proj.push({ own: 1, k: 'knife', ...s, y: p.y + 1.2, vx: Math.sin(a) * 22, vz: Math.cos(a) * 22, r: .2, l: .8, dmg: 26 + G.S.s.cev * 1.4, po: 8, bleed: 12 }); sfx('swing', p.x, p.z); }

// kesici kenarı takip ederek çarpışma
function sweep(e, t0, t1, onHit) {
  const n = 5; let pv = Rig.blade(e, t0); const bw = (e === G.pl ? WEAPONS[G.S.wp].bw || .26 : .3 * Math.max(1, e.scale * .8));
  for (let i = 1; i <= n; i++) {
    const b = Rig.blade(e, lerp(t0, t1, i / n)), mv = vsub(vlerp(b[0], b[1], .8), vlerp(pv[0], pv[1], .8)), bd = vsub(b[1], b[0]); let nn = vcross(bd, mv); if (vlen(nn) < 1e-5) nn = [.25, 1, .1]; nn = vnorm(nn); if (nn[1] < 0) nn = vmul(nn, -1);
    e.trail.push({ a: vlerp(b[0], b[1], .35), b: b[1], t: G.t }); if (e.trail.length > 26) e.trail.shift(); onHit(b, nn, bw, mv); pv = b;
  }
}
const segDist = (b, x, z) => { const dx = b[1][0] - b[0][0], dz = b[1][2] - b[0][2], L = dx * dx + dz * dz, k = L > 1e-6 ? sat(((x - b[0][0]) * dx + (z - b[0][2]) * dz) / L) : 0; return [hyp(b[0][0] + dx * k - x, b[0][2] + dz * k - z), lerp(b[0][1], b[1][1], k), k]; };
G.segDist = segDist; G.sweep = sweep;
function playerSwing(p, a, t0, t1) {
  const w = WEAPONS[G.S.wp], base = G.atk();
  sweep(p, t0, t1, (b, n, bw) => {
    for (const e of [...G.foes, ...G.npcs]) { if (a.hit.has(e) || e.dip) continue; const [d, y, k] = segDist(b, e.x, e.z); const dd = Math.min(d, hyp(p.x - e.x, p.z - e.z) - .5); if (dd > e.r + bw || y < e.y - .9 || y > e.y + e.h + .9 || !G.los(p, e)) continue; a.hit.add(e); const an = angTo(p, e), dir = [Math.sin(an), Math.cos(an)]; G.hitFoe(e, base * (a.m.mul || 1), w.poise * (a.m.po || 1), dir, { n, p: [e.x, y, e.z] }, { bleed: w.bleed, crit: w.crit, heavy: a.heavy, model: w.model }); }
    World.near(b[1][0], b[1][2], 1.2, q => { if (a.hit.has(q)) return; const [d, y] = segDist(b, q.x, q.z); if (d < q.r + bw * .8 && y < q.y + q.h + .5 && y > q.y - .3) { a.hit.add(q); cutProp(q, { n, p: [q.x, y, q.z] }, [p.x, p.z], 1, a.heavy ? 'agir' : 'hafif'); G.hitstop(.02); } });
    for (const q of [...Debris.list]) { if (q.hitT > 0 || q.rad < .24 || Math.abs(q.pos[0] - p.x) > 4 || Math.abs(q.pos[2] - p.z) > 4) continue; const [d, y] = segDist(b, q.pos[0], q.pos[2]); if (d < Math.min(.7, q.rad * .6) + bw && Math.abs(Math.max(p.y + .25, y - .5) - q.pos[1]) < .55 + q.rad * .6) { const an = Math.atan2(q.pos[0] - p.x, q.pos[2] - p.z); cutBody(q, { n: vnorm([n[0] + rnd(-.5, .5), n[1] * .6, n[2] + rnd(-.5, .5)]), p: vadd(q.pos, [rnd(-.05, .05), 0, rnd(-.05, .05)]) }, [Math.sin(an), Math.cos(an)]); } }
    // boss'u biçen kombonun devamı ipliği kesmesin: ilk iki saniyede değen savuruş sayılmaz
    if (G.threadUp && !a.th) { const [d] = segDist(b, G.endX(), G.endZ()); if (d < .9) { a.th = 1; if (G.t > G.threadT) G.ending('kes'); } }
  });
}
G.endX = () => World.arenas[3].cx; G.endZ = () => World.arenas[3].cz;

function updatePlayer(dt) {
  const p = G.pl, I = G.I, w = WEAPONS[G.S.wp]; p.clock += dt; if (p.iv > 0) p.iv -= dt; if (p.flash > 0) p.flash -= dt; if (p.stD > 0) p.stD -= dt; else p.st = Math.min(G.maxSt(), p.st + dt * (p.block > 0 ? 16 : 44) * (G.ring('yuzuk_kurt') ? 1.3 : 1)); p.oz = Math.min(G.maxOz(), p.oz + dt * 1.1); p.comboT -= dt; if (p.comboT < 0 && !p.act) p.combo = 0;
  // girdi tamponu
  for (const k of ['light', 'heavy', 'roll', 'heal', 'use', 'parry']) if (I.press[k]) { p.buf = { k, t: .3 }; I.press[k] = false; } if (p.buf && (p.buf.t -= dt) <= 0) p.buf = null;
  if (G.lock && (G.lock.hp <= 0 || dist(p, G.lock) > 19 || !G.foes.includes(G.lock))) G.lock = null; if (G.relock > 0) { G.relock -= dt; if (G.relock <= 0 && !G.lock) { const n = G.nearLock(7); if (n) G.lock = n; } }
  if (p.act && p.act.type === 'fog') { const a = p.act; a.t += dt; const k = a.t / a.T; p.x = lerp(a.f[0], a.to[0], k); p.z = lerp(a.f[1], a.to[1], k); p.y = World.hAt(p.x, p.z); p.spd = 2.4; p.walk += dt * 7; p.iv = .2; if (k >= 1) { p.act = null; G.startBoss(a.g.arena); } return; }
  if (p.act && p.act.type === 'held') { p.act.t += dt; p.buf = null; p.block = 0; p.iv = .3; p.vx = p.vz = p.kx = p.kz = p.spd = 0; return; } // demircinin elinde
  if (p.buf && canAct(p)) { const k = p.buf.k; let ok = false; if (k === 'light' || k === 'heavy') ok = startAttack(k); else if (k === 'roll') ok = startRoll(); else if (k === 'heal') { if (p.flask > 0) { if (p.hp < G.maxHp() || p.oz < G.maxOz() * .8) { p.flask--; p.act = { type: 'heal', t: 0, T: 1.12 }; sfx('drink', p.x, p.z); AI.onHeal(); } ok = true; } else G.say(p, 'ŞİŞE BOŞ'); } else if (k === 'use') { useItem(); ok = true; } else if (k === 'parry' && p.st > 5) { p.act = { type: 'parry', t: 0, T: .46, spam: G.t - (p.parT ?? -9) < .9 }; p.parT = G.t; p.st -= 7; p.stD = .4; aimYaw(p, true); sfx('swing', p.x, p.z, .5); ok = true; } p.buf = null; }
  else if (p.buf && p.buf.k === 'roll' && p.act && p.act.type === 'atk' && p.act.t < p.act.m.w * .45) { p.act = null; startRoll(); p.buf = null; }
  let vx = 0, vz = 0, fall = false; const a = p.act; p.block = 0;
  if (a) {
    const t0 = a.t; a.t += dt; const t1 = a.t; if (G.lock && (a.type === 'roll' || a.type === 'heal' || a.type === 'item')) p.yaw = turnTo(p.yaw, angTo(p, G.lock), dt * 13);
    if (a.type === 'atk') {
      const m = a.m, A0 = m.w, A1 = m.w + m.a; if (t1 < A0 * .8) aimYaw(p); if (t1 > A0 * .6 && t1 < A1 && m.lunge) { let L = m.lunge; const tg = G.lock || G.nearLock(3, p.yaw); if (tg && dist(p, tg) < tg.r + .75) L *= .15; vx = Math.sin(p.yaw) * L; vz = Math.cos(p.yaw) * L; }
      if (m.spell && t0 < A0 && t1 >= A0) castSpell(p, m.spell); if (t1 > A0 && t0 < A1 && (!m.spell || m.free || m.k === 'arc' && G.S.wp !== 'asa')) playerSwing(p, a, Math.max(t0, A0), Math.min(t1, A1)); if (m.wave && t0 < A1 && t1 >= A1) { G.fx.push({ k: 'ring', x: p.x + Math.sin(p.yaw) * 1.7, z: p.z + Math.cos(p.yaw) * 1.7, y: p.y, r: .3, r1: 3.2, spd: 9, dmg: G.atk() * .5, own: 1, hit: new Set() }); G.shake = .6; sfx('slam', p.x, p.z); }
      if (t1 >= m.w + m.a + m.r) { p.act = null; p.comboT = .35; }
    } else if (a.type === 'roll') { const k = a.t / a.T, s = 8.6 * (G.cls().roll || 1) * (1 - k * .62); vx = Math.sin(a.dir) * s; vz = Math.cos(a.dir) * s; fall = true; if (k >= 1) { p.act = null; p.sprintT = 0; } }
    else if (a.type === 'heal') { if (I.mag > .2) { vx = Math.sin(I.dir) * 1.1; vz = Math.cos(I.dir) * 1.1; } if (t0 < a.T * .62 && t1 >= a.T * .62) { p.heal = G.maxHp() * .46; p.oz = Math.min(G.maxOz(), p.oz + G.maxOz() * .5); G.sparks([p.x, p.y + 1, p.z], 12, { g: -3, sp: 2 }); } if (a.t >= a.T) p.act = null; }
    else if (a.type === 'item') { if (t0 < a.T * .5 && t1 >= a.T * .5) throwItem(p, a.k); if (a.t >= a.T) p.act = null; }
    else if (a.t >= a.T || a.type === 'parry' && a.t > .26 && I.block) p.act = null;
  }
  if (p.heal > 0) { const h = Math.min(p.heal, G.maxHp() * 1.6 * dt); p.heal -= h; p.hp = Math.min(G.maxHp(), p.hp + h); }
  const free = !p.act || p.act.type === 'guard'; p.sprint = false;
  if (free) {
    if (I.block && p.st > 0) p.block = 1; let s = 0; if (I.mag > .15) { s = p.block ? 2.1 : 4.35 * Math.min(1, I.mag); if (I.sprint && !p.block && p.st > 0 && !p.gasp) { s = 6.5; p.st -= 13 * dt; p.stD = .25; p.sprint = true; p.sprintT = (p.sprintT || 0) + dt; if (p.st <= 0) { p.st = 0; p.gasp = 1; } } } if (!p.sprint) { p.sprintT = 0; if (p.st > 25) p.gasp = 0; }
    vx = Math.sin(I.dir) * s; vz = Math.cos(I.dir) * s; const fa = G.lock ? angTo(p, G.lock) : p.block && I.aim !== null ? I.aim : I.mag > .15 ? I.dir : null; if (fa !== null) p.yaw = turnTo(p.yaw, fa, dt * 13); if (s > 5) AI.noise(p, 8); else if (s > 3) AI.noise(p, 4.5);
  }
  const wet = World.matAt(p.x, p.z) === WATER; if (wet && free) { vx *= .8; vz *= .8; }
  const k = Math.min(1, dt * (a && a.type === 'roll' ? 40 : 16)); p.vx = lerp(p.vx, vx, k); p.vz = lerp(p.vz, vz, k); const bx = p.x, bz = p.z;
  G.move(p, (p.vx + p.kx) * dt, (p.vz + p.kz) * dt, fall); p.kx *= Math.exp(-dt * 9); p.kz *= Math.exp(-dt * 9); gravity(p, dt);
  const sp = hyp(p.x - bx, p.z - bz) / Math.max(dt, .001); p.spd = lerp(p.spd, Math.min(sp, 8), .3); Rig.stride(p, p.x - bx, p.z - bz); const w0 = p.walk; p.walk += p.spd * dt * 2.35; if (!a && Math.floor(w0 / Math.PI) !== Math.floor(p.walk / Math.PI) && p.spd > 1) { sfx(wet ? 'stepW' : 'step', p.x, p.z); if (wet) G.ripple(p.x, p.z, 1); if (wet) G.sparks([p.x, p.y + .1, p.z], 2, { sp: 1.4 }); }
  if (p.y <= World.hAt(p.x, p.z) + .05 && World.hAt(p.x, p.z) > VOID && stand(p.x, p.z, p.y, .3, false)) p.safe = [p.x, p.z]; if (World.hAt(p.x, p.z) <= VOID && p.y < World.hAt(...p.safe) - 11) killPlayer(null, null, null, true);
  if (p.trail.length && (!p.act || p.act.type !== 'atk')) { if (G.t - p.trail[0].t > .12) p.trail.shift(); } while (p.trail.length && G.t - p.trail[0].t > .13) p.trail.shift();
}
// kilitlenemeyenler: uyuyan boss ve sandık, sudan kalkmamış ya da suya dalmış beden
const ortulu = e => e.dip || e.calm && (e.f.boss || e.f.mimic || e.f.suda);
G.nearLock = (r, yaw) => { let b = null, s = 1e9; const p = G.pl; for (const e of G.foes) { if (ortulu(e) || e.dying) continue; const d = dist(p, e); if (d > r + e.r) continue; let q = d; const ref = yaw ?? (G.I.aim !== null ? G.I.aim : p.yaw), an = Math.abs(angDiff(ref, angTo(p, e))); if (yaw !== undefined && an > .9) continue; q += an * 2.4; if (q < s && G.los(p, e)) { s = q; b = e; } } return b; };
G.toggleLock = () => { if (G.lock) { G.lock = null; return; } G.lock = G.nearLock(15); if (!G.lock) G.say(G.pl, '?'); };
// kilidi, kilitli düşmana göre itilen yöndeki en yakın düşmana geçirir (sağ çubuk)
G.yanLock = yon => { const p = G.pl, L = G.lock; if (!L) return; let b = null, s = 1e9; for (const e of G.foes) { if (e === L || e.dying || dist(p, e) > 15 || ortulu(e) || !G.los(p, e)) continue; const an = Math.abs(angDiff(yon, angTo(L, e))); if (an > 1.1) continue; const q = dist(L, e) * (1 + an * 1.5); if (q < s) { s = q; b = e; } } if (b) { G.lock = b; sfx('tick'); } };
G.switchLock = s => { if (!G.lock) return G.toggleLock(); const p = G.pl, a0 = angTo(p, G.lock); let b = null, bd = 9; for (const e of G.foes) { if (e === G.lock || dist(p, e) > 15 || !G.los(p, e) || ortulu(e)) continue; const d = angDiff(a0, angTo(p, e)) * -s; const q = d > 0 ? d : d + TAU; if (q < bd) { bd = q; b = e; } } if (b) G.lock = b; };

// ── mermiler ve alan etkileri ──
function updateProj(dt) {
  for (let i = G.proj.length - 1; i >= 0; i--) {
    const q = G.proj[i]; if (!q) continue; q.l -= dt; if (q.wait > 0) { q.wait -= dt; continue; } if (q.home && G.state === 'play') { const a = Math.atan2(q.vx, q.vz), b = Math.atan2(G.pl.x - q.x, G.pl.z - q.z), s = hyp(q.vx, q.vz), n = turnTo(a, b, q.home * dt); q.vx = Math.sin(n) * s; q.vz = Math.cos(n) * s; }
    q.x += q.vx * dt; q.z += q.vz * dt; if (q.g) { q.vy -= q.g * dt; q.y += q.vy * dt; } else { const h = World.hAt(q.x, q.z); if (h > VOID && q.k !== 'arrow') q.y = lerp(q.y, h + 1.05, dt * 5); } let dead = q.l <= 0; const fl = World.hAt(q.x, q.z);
    if (World.solid(q.x, q.z) && World.floor(q.x, q.z) > q.y - .2 || q.g && q.y < fl + .1) { dead = true; if (q.k !== 'bomb') { G.sparks([q.x, q.y, q.z], 5); if (q.k === 'arrow') sfx('tick', q.x, q.z); } }
    const a = Math.atan2(q.vx, q.vz), dir = [Math.sin(a), Math.cos(a)], pn = q.k === 'wave' ? vnorm([dir[1] * (q.tilt || 0), 1, -dir[0] * (q.tilt || 0)]) : vnorm([dir[1], .25, -dir[0]]);
    const wd = (o) => { const dx = o.x - q.x, dz = o.z - q.z; if (q.k !== 'wave') return hyp(dx, dz) < q.r + o.r; const f = dx * dir[0] + dz * dir[1], s = Math.abs(dx * dir[1] - dz * dir[0]); return Math.abs(f) < .45 + o.r && s < q.r + o.r; };
    if (!dead || q.k === 'bomb') {
      if (q.own) { for (const e of [...G.foes, ...G.npcs]) if (!e.dip && wd(e) && (!q.hit || !q.hit.has(e)) && q.y < e.y + e.h + .6) { if (q.k === 'bomb') { dead = true; break; } q.hit && q.hit.add(e); G.hitFoe(e, q.dmg * (q.k !== 'knife' && e.f && e.f.buyu || 1), q.po, dir, { n: pn, p: [e.x, q.y, e.z] }, { ranged: 1, bleed: q.bleed }); if (!q.pierce) { dead = true; break; } } }
      else if (G.state === 'play' && wd(G.pl) && !q.done) { const r = hurtPlayer(q.dmg, q.from, dir, { n: pn, p: [G.pl.x, q.y, G.pl.z] }, 'proj', { po: q.po || 30 }); if (r === 'hit' || r === 'block') { if (q.from && q.from.act) q.from.act.landed = 1; if (!q.pierce) dead = true; else q.done = 1; } }
      if (q.k === 'wave' || q.k === 'arrow' && rnd() < .3 || q.k === 'orb' || q.k === 'knife') World.near(q.x, q.z, q.k === 'wave' ? q.r : .1, p => { if (p.soft || p.gate && !q.own || dead && q.k !== 'wave') return; const pl = { n: pn, p: [p.x, q.y, p.z] }, fr = [p.x - dir[0], p.z - dir[1]]; if (q.k === 'wave') { if (q.hit) { if (q.hit.has(p)) return; q.hit.add(p); } cutProp(p, pl, fr, 1, q.own ? 'agir' : 0); } else if (q.own && (p.sp || p.gate && q.k === 'orb')) { if (p.sp === 'sandik' && dist(G.pl, p) > 9) return; cutProp(p, pl, fr, 1, q.by || 'hafif'); dead = true; } else if (p.h > 1 && q.k !== 'knife') dead = true; }, 1.6);
    }
    if (q.k === 'orb' && rnd() < .5) G.bits.push({ x: q.x, y: q.y, z: q.z, vx: 0, vy: .3, vz: 0, l: .3, s: .06, red: q.own ? 0 : 1, em: 1, g: 0 }); if (dead) { if (q.k === 'bomb') explode(q.x, Math.max(fl, q.y - .3), q.z, 2.7, q.dmg, true); G.proj.splice(i, 1); }
  }
}
function updateFx(dt) {
  for (let i = G.fx.length - 1; i >= 0; i--) {
    const f = G.fx[i]; f.t = (f.t || 0) + dt; let done = false; const p = G.pl;
    if (f.k === 'ring') { if (f.wait > 0) { f.wait -= dt; f.t = 0; continue; } f.r += f.spd * dt; done = f.r > f.r1; const chk = o => Math.abs(hyp(o.x - f.x, o.z - f.z) - f.r) < .5 + (f.own ? o.r : 0) && Math.abs(o.y - f.y) < 1.2; if (f.own) { for (const e of [...G.foes]) if (!f.hit.has(e) && chk(e)) { f.hit.add(e); const a = Math.atan2(e.x - f.x, e.z - f.z); G.hitFoe(e, f.dmg, 35, [Math.sin(a), Math.cos(a)], { n: [0, 1, 0], p: [e.x, e.y + .7, e.z] }, { ranged: 1 }); } } else if (!f.done && G.state === 'play' && chk(p)) { const a = Math.atan2(p.x - f.x, p.z - f.z), r = hurtPlayer(f.dmg, f.from, [Math.sin(a), Math.cos(a)], { n: [.1, 1, 0], p: [p.x, p.y + .7, p.z] }, 'ring', { po: 62 }); f.done = 1; if (r === 'hit' && f.from && f.from.act) f.from.act.landed = 1; } }
    else if (f.k === 'zone') { if (f.t >= f.T) { done = true; G.shake = Math.max(G.shake, .35); sfx('slam', f.x, f.z, .6); G.dust(f.x, f.y, f.z, 10, 3); G.fx.push({ k: 'blast', x: f.x, y: f.y, z: f.z, r: f.r, t: 0, T: .22 }); if (hyp(p.x - f.x, p.z - f.z) < f.r + .15) hurtPlayer(f.dmg, f.from, [0, 0], { n: [1, .3, 0], p: [p.x, p.y + 1, p.z] }, 'zone', { po: 50 }); World.near(f.x, f.z, f.r * .7, q => cutProp(q, { n: [.2, 1, 0], p: [q.x, q.y + q.h * .4, q.z] }, [f.x, f.z])); } }
    else if (f.k === 'line') { if (f.t >= f.T && !f.done) { f.done = 1; sfx('slash', p.x, p.z); G.shake = Math.max(G.shake, .4); const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], L = hyp(dx, dz), s = Math.abs((p.x - f.a[0]) * -dz + (p.z - f.a[1]) * dx) / L, k = ((p.x - f.a[0]) * dx + (p.z - f.a[1]) * dz) / L / L; if (s < f.w + .2 && k > -.02 && k < 1.02) { const r = hurtPlayer(f.dmg, f.from, [-dz / L, dx / L], { n: vnorm([-dz / L, .4, dx / L]), p: [p.x, p.y + 1, p.z] }, 'line', { po: 45 }); if (r === 'hit' && f.from) f.from.lineHit = 1; } for (let k2 = 0; k2 <= 1; k2 += .7 / L) World.near(f.a[0] + dx * k2, f.a[1] + dz * k2, .1, q => cutProp(q, { n: [0, 1, 0], p: [q.x, q.y + .6, q.z] }, [q.x + dz, q.z - dx])); } done = f.t > f.T + .25; }
    else if (f.k === 'hayal') { if (f.t >= f.T) { done = true; sfx('slash', f.x, f.z); G.shake = Math.max(G.shake, .3); G.sparks([f.x, f.y + 1, f.z], 16, { sp: 5, red: 1 }); if (hyp(p.x - f.x, p.z - f.z) < f.r + .1 && hurtPlayer(f.dmg, f.from, [Math.sin(f.yaw), Math.cos(f.yaw)], { n: vnorm([Math.cos(f.yaw), .7, -Math.sin(f.yaw)]), p: [p.x, p.y + 1, p.z] }, 'zone', { po: 50 }) === 'hit' && f.from.act) f.from.act.landed = 1; } }
    else if (f.k === 'gezegen') { done = f.t >= f.T || f.from.hp <= 0 || !G.foes.includes(f.from); if (!done && f.t > .9 && G.state === 'play') G.gezegen(f).forEach(([x, z], i) => { if (f.vur[i] || Math.abs(p.y - f.from.y) > 2 || hyp(p.x - x, p.z - z) > .3 + p.r) return; const a = Math.atan2(p.x - f.from.x, p.z - f.from.z), r = hurtPlayer(f.dmg, f.from, [Math.sin(a), Math.cos(a)], { n: [.2, 1, 0], p: [p.x, p.y + 1, p.z] }, 'proj', { po: 42 }); if (r !== 'dodge' && r !== 'no') { f.vur[i] = 1; G.sparks([x, f.y + 1, z], 12, { sp: 4 }); } }); }
    else if (f.k === 'dusen') { if (f.t >= f.T) { done = true; sfx('slam', f.x, f.z); sfx('isin', f.x, f.z); G.shake = Math.max(G.shake, .45); G.dust(f.x, f.y, f.z, 14, 4); G.sparks([f.x, f.y + .4, f.z], 24, { sp: 6 }); G.fx.push({ k: 'blast', x: f.x, y: f.y, z: f.z, r: f.r, t: 0, T: .28 }); for (const e of [...G.foes]) if (hyp(e.x - f.x, e.z - f.z) < f.r + e.r && Math.abs(e.y - f.y) < 2.4) { const a = Math.atan2(e.x - f.x, e.z - f.z); G.hitFoe(e, f.dmg * (e.f.buyu || 1), 52, [Math.sin(a), Math.cos(a)], { n: [.2, 1, .1], p: [e.x, e.y + e.h * .6, e.z] }, { ranged: 1 }); } World.near(f.x, f.z, f.r * .8, q => cutProp(q, { n: [.2, 1, .1], p: [q.x, q.y + q.h * .4, q.z] }, [f.x, f.z], 1.2, 'agir')); } }
    else if (f.k === 'acut') { if (f.t >= f.T && !f.done) { f.done = 1; dropArena(f); } done = f.t > f.T + .4; }
    else done = f.t >= f.T; if (done) G.fx.splice(i, 1);
  }
}
// müneccimin gezegenleri: içtekiler hızlı, komşular ters yöne döner
G.gezegen = f => Array.from({ length: f.n }, (_, i) => { const R = 2.2 + i * 1.25, a = i * 2.4 + f.t * (2.5 - i * .32) * (i % 2 ? -1 : 1); return [f.from.x + Math.sin(a) * R, f.from.z + Math.cos(a) * R, R]; });
// son boss: arenayı keser, yarısı boşluğa düşer
function dropArena(f) {
  sfx('boom'); sfx('slash'); G.shake = 1.4; G.flash = .3; G.dropped = []; let n = 0; for (const c of World.arenaCells) { if ((c.x + .5 - f.x) * f.n[0] + (c.z + .5 - f.z) * f.n[1] < f.d) continue; const h = World.hAt(c.x, c.z); if (h <= VOID) continue; G.dropped.push([c, h]); World.dropCell(c.x, c.z); R.ok && R.hide(c.k); if (n++ % 4 === 0) { const o = World.inst[c.k]; Debris.add([Slice.fromPart(BOX, M.box(c.x + .5, h - .6, c.z + .5, 1.9, 1.2, 1.9, rnd(1)), [.8, 2, 0, 0, 0x9a90cc])], [f.n[0] * rnd(.5, 2), rnd(-1, 1.5), f.n[1] * rnd(.5, 2)], [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]); } }
  World.near(f.x, f.z, 16, p => { if (World.hAt(p.x, p.z) <= VOID && !p.dead) { const parts = p.ids.map(i => Slice.fromPart(World.inst[i].mesh, World.inst[i].m, World.inst[i].p)); hideProp(p); Debris.add(parts, [f.n[0], 0, f.n[1]], [rnd(-1, 1), 0, rnd(-1, 1)]); } });
}
G.restoreArena = () => { if (!G.dropped) return; for (const [c, h] of G.dropped) { World.setH(c.x, c.z, h); R.ok && R.show(c.k, World.inst[c.k]); } G.dropped = null; };

G.startBoss = id => { const e = G.foes.find(q => q.arena && q.arena.id === id); if (!e) return; G.boss = e; e.calm = 0; e.mode = 'hunt'; e.act = { type: 'taunt', t: 0, T: 1.5 }; e.think = .2; e.heard = { x: G.pl.x, z: G.pl.z }; AI.say(e); sfx('roar', e.x, e.z); G.ui.banner && G.ui.banner(e.f.name, e.f.title, 3.2, 1); G.lock = e; G.shake = .7; };

// düşen ruhlar üstünden geçince alınır: tuş istemez, boss dövüşürken de olur
const RUH_R = 1.35;
function ruhTopla() {
  const s = G.S.stain, p = G.pl; if (!s || dist(p, s) > RUH_R) return; const y = World.hAt(s.x, s.z); if (Math.abs(p.y - y) > 1.6) return;
  G.S.souls += s.n; G.S.stain = null; G.titre(.1, .45, 160); G.ui.souls && G.ui.souls(s.n); sfx('soul', s.x, s.z); G.msg('Ruhlar geri döndü. Biraz soğumuşlar.');
  for (let i = 0; i < 34; i++) { const a = i * 2.4, r = .2 + .5 * (i % 5) / 4; G.bits.push({ x: s.x + Math.sin(a) * r, y: y + .3 + i * .07, z: s.z + Math.cos(a) * r, vx: Math.sin(a) * 1.6, vy: rnd(.6, 2.2), vz: Math.cos(a) * 1.6, l: rnd(1.3, 1.9), s: .1, red: 0, em: 1, g: -1, home: 1 }); }
}

// ── etkileşim ──
G.findUse = () => {
  const p = G.pl, L = []; const add = (o, d, txt, fn) => { if (d < 1) L.push({ d, txt, fn, x: o.x, z: o.z, y: (o.y ?? World.hAt(o.x, o.z)) + 1.5 }); };
  for (const k of World.kors) add(k, dist(p, k) / 2, k.lit ? 'Dinlen' : 'Kor\'u yak', () => G.useKor(k));
  for (const i of World.items) if (!G.S.items[i.id]) add(i, dist(p, i) / 1.5, 'Al', () => { G.S.items[i.id] = 1; G.give(i.it, i.n); sfx('pickup'); }); for (const n of G.npcs) if (!n.angry) add(n, dist(p, n) / 2.1, dil('Konuş: {0}', dil(n.name)), () => G.ui.talk(n.id, false)); for (const n of G.heads) add(n, dist(p, n) / 1.6, 'Kafayla konuş', () => G.ui.talk(n.id, true));
  for (const g of World.gates) if (!g.open) { let d = 99; for (const c of g.cells) d = Math.min(d, hyp(c[0] + .5 - p.x, c[1] + .5 - p.z)); add(g, d / 1.9, g.kind === 'fog' ? 'Sisi geç' : g.kind === 'great' ? 'Kapıyı dinle' : g.kind === 'seal' ? 'İncele' : 'Kapıyı aç', () => G.useGate(g)); }
  Giz.uses(add, p); if (G.threadUp) add({ x: G.endX(), z: G.endZ() }, hyp(G.endX() - p.x, G.endZ() - p.z) / 2, 'Son ipliği bağla   (ya da kes)', () => G.ending('bagla')); L.sort((a, b) => a.d - b.d); return L[0] || null;
};
G.useGate = g => {
  const p = G.pl; if (g.kind === 'fog') { if (G.boss) return; const a = World.arenas.find(q => q.id === g.arena), an = Math.atan2(a.cx - p.x, a.cz - p.z); let to = null; let best = g.cells[0], bd = 99; for (const c of g.cells) { const d = hyp(c[0] + .5 - p.x, c[1] + .5 - p.z); if (d < bd) { bd = d; best = c; } } const ox = best[0] + .5, oz = best[1] + .5, n = Math.atan2(a.cx - ox, a.cz - oz); to = [a.cx - Math.sin(n) * (a.r - 1.5), a.cz - Math.cos(n) * (a.r - 1.5)]; p.yaw = n; p.act = { type: 'fog', t: 0, T: 1.1, f: [p.x, p.z], to, g }; p.block = 0; sfx('fog'); G.lock = null; return; }
  if (g.kind === 'seal') { G.msg(g.hint); sfx('tick'); return; }
  if (g.kind === 'door') { const s = g.from[0] ? (p.x - g.x) * g.from[0] : (p.z - g.z) * g.from[1]; if (s < 0) { G.msg('Bu taraftan açılmıyor.'); sfx('tick'); return; } }
  if (g.kind === 'lock') { if (!G.has(g.key)) { G.msg('Kilitli. Anahtar deliği paslı.'); sfx('tick'); return; } G.S.inv[g.key]--; }
  if (g.need && !g.need.every(k => G.has(k))) { G.msg('Kapı bir isim okuyor, seninki değil. Müneccim\'in ruhunu istiyor.', 4); sfx('roar', g.x, g.z, .4); return; }
  if (g.kind === 'great' && !g.need) { const n = GREAT.filter(k => G.has(k)).length; if (n < 3) { G.msg(n ? dil('Kapı {0} büyük ruh duyuyor. Üç istiyor.', n) : 'Kapı nefes alıyor. Üç büyük ruh istiyor.'); sfx('roar', g.x, g.z, .4); return; } } World.openGate(g); G.S.gates[g.id] = 1; G.shake = .5; sfx('gate', g.x, g.z); G.msg(dil('{0} açıldı.', dil(g.name || 'Kapı'))); G.save();
};
G.useKor = k => { if (G.boss) return; const S = G.S; S.fresh = false; if (!k.lit) { k.lit = true; S.lit[k.id] = 1; S.kor = k.id; korLight(k); G.titre(.25, .35, 420); G.ui.banner && G.ui.banner('KOR YANDI', k.name, 2.6, 2); sfx('kor', k.x, k.z); G.sparks([k.x, k.y + 1, k.z], 50, { sp: 5, g: -3, l: 2.5 }); G.pl.hp = G.maxHp(); G.pl.flask = S.flaskMax; G.save(); return; } S.kor = k.id; G.rest(k); G.ui.rest && G.ui.rest(k); };
G.rest = k => { const p = G.pl; G.S.ayna = 0; p.hp = G.maxHp(); p.st = G.maxSt(); p.oz = G.maxOz(); p.flask = G.S.flaskMax; p.act = { type: 'rest', t: 0, T: 1e9 }; p.yaw = angTo(p, k); G.restoreArena(); G.populate(); sfx('rest'); G.save(); };
G.toKor = () => { const S = G.S; S.ayna = 0; G.cutT = .0001; S.fresh = false; if (!Object.keys(S.lit).length) S.fresh = true; G.restoreArena(); G.mkPlayer(); G.populate(); G.state = 'play'; G.boss = null; G.lock = null; G.zone = 0; G.slow = 1; G.hurt = 0; G.save(); };
G.travel = id => { G.S.kor = id; G.toKor(); };

G.ending = how => { if (G.state !== 'play') return; G.threadUp = 0; G.state = 'ending'; G.endT = 0; G.endHow = how; G.S.won = how; G.slow = .3; G.slowT = 1; G.flash = .5; sfx(how === 'kes' ? 'slash' : 'kor'); G.save(); };
G.ngPlus = () => { const S = G.S; S.ng++; S.lv0 = S.lv; S.up0 = enIyi(S); S.doydu = 0; S.dead = {}; S.gates = {}; S.items = {}; S.npc = {}; S.talked = {}; S.bought = {}; S.stain = null; S.lit = {}; S.kor = 'esik'; S.fresh = true; for (const k of [...GREAT, 'ruh_muneccim']) delete S.inv[k]; G.threadUp = 0; G.load(S); G.save(); };

// ── ara kareler ──
// oyun saniyede 60 adım ilerler, ekran daha sık yenilenir, kamera ise her karede kayar. Bedenler adımdan adıma atlarsa
// koşan karakter kameranın önünde titrer, göz bunu bulanık görür. Çizimden önce herkes son iki adımın arasına konur, çizimden sonra yerine döner
const ARA = ['x', 'y', 'z', 'yaw', 'walk', 'clock'], araL = []; const herkes = f => { if (G.pl) f(G.pl); G.foes.forEach(f); G.npcs.forEach(f); G.proj.forEach(f); };
G.adimOnce = () => herkes(e => { const o = e.onc || (e.onc = {}); for (const k of ARA) o[k] = e[k]; o.act = e.act; o.t = e.act ? e.act.t : 0; });
G.araKare = k => herkes(e => {
  const o = e.onc; if (!o || hyp(e.x - o.x, e.z - o.z) > 1.2) return; const s = { e, act: null, t: 0 }; for (const q of ARA) { s[q] = e[q]; if (typeof e[q] !== 'number' || typeof o[q] !== 'number') continue; const d = e[q] - o[q]; e[q] = o[q] + (q === 'yaw' ? Math.atan2(Math.sin(d), Math.cos(d)) : d) * k; }
  if (e.act && e.act === o.act && e.act.type !== 'atk') { s.act = e.act; s.t = e.act.t; e.act.t = o.t + (s.t - o.t) * k; } araL.push(s); // savuruşun izi gerçek adımda durur, kılıç ondan kopmasın
});
G.araBitti = () => { for (const s of araL) { for (const q of ARA) if (s[q] !== undefined) s.e[q] = s[q]; if (s.act) s.act.t = s.t; } araL.length = 0; };

// ── ana adım ──
G.step = dt => {
  if (G.slowT > 0) { G.slowT -= dt; if (G.slowT <= 0) G.slow = 1; } if (G.stop > 0) { G.stop -= dt; dt *= .04; } dt *= G.slow; G.t += dt; if (G.state === 'play') G.S.time += dt;
  if (G.state === 'play') { updatePlayer(dt); if (G.state === 'play') ruhTopla(); const z = World.zoneAt(G.pl.x, G.pl.z); if (z && z !== G.zone) { const first = G.zone !== 0 || G.S.fresh; G.zone = z; if (first && !G.boss && G.ui.zone) G.ui.zone(ZONES[z]); } } else if (G.state === 'dead') { G.dieT += dt / Math.max(G.slow, .22) * (G.slow < 1 ? .55 : 1); if (G.fell) { G.pl.y -= 12 * dt; } }
  else if (G.state === 'ending') G.endT += dt / G.slow; if (G.state !== 'title') { AI.update(dt); Giz.update(dt); Usta.update(dt); } updateProj(dt); updateFx(dt); Debris.ground = (x, z, y) => { const h = World.floor(x, z); return h > y + .9 ? World.hAt(x, z) : h; }; Debris.update(dt);
  for (let i = G.bits.length - 1; i >= 0; i--) { const b = G.bits[i]; b.l -= dt; if (b.home && b.l < 1.2 && G.pl) { const p = G.pl; b.x = lerp(b.x, p.x, dt * 5); b.y = lerp(b.y, p.y + 1, dt * 5); b.z = lerp(b.z, p.z, dt * 5); } b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const h = World.hAt(b.x, b.z); if (b.g > 0 && b.y < h + .03 && h > VOID) { b.y = h + .03; b.vx *= .5; b.vz *= .5; b.vy = 0; if (b.stain) { b.stain = false; G.decal(b.x, b.z, rnd(.18, .5)); } } if (b.l <= 0) G.bits.splice(i, 1); } if (G.bits.length > 700) G.bits.splice(0, G.bits.length - 700);
  for (let i = G.floats.length - 1; i >= 0; i--) if ((G.floats[i].t += dt) > G.floats[i].T) G.floats.splice(i, 1); const D = Math.min(dt, .05); G.shake *= Math.exp(-D * 9); G.hurt *= Math.exp(-D * 3.2); G.flash *= Math.exp(-D * 12); for (const n of G.npcs) { n.clock += dt; if (n.flash > 0) n.flash -= dt; if (n.angry) continue; if (dist(n, G.pl) < 4) n.yaw = turnTo(n.yaw, angTo(n, G.pl), dt * 4); else n.yaw = turnTo(n.yaw, n.yaw0, dt * 2); }
  for (const b of Debris.list) if (b.bleed > 0 && !b.sleep) { b.bleed -= dt; if (rnd() < dt * 22) G.blood(b.pos, [0, 0], 1, 1); }
};
