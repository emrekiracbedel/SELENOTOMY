'use strict';
// ───────────── düşman zekâsı ─────────────
// Oyuncuyu izler ve öğrenir: ne zaman yuvarlandığını, hangi yöne kaçtığını, hangi saldırının işe yaradığını.
// Öğrendikleri kayda yazılır; ölüp geri gelince de hatırlar.
const AI = (() => {
  const a = { learn: {}, habit: null, flowT: 0 };
  a.newHabit = () => ({ roll: .85, n: 0, side: 0, back: 0, heal: 0, parry: 0, greed: 0 });
  const stat = (t, k) => { const L = a.learn[t] || (a.learn[t] = {}); return L[k] || (L[k] = { n: 0, h: 0 }); };
  const acting = (e, t) => e.act && e.act.type === t;
  const isAtk = e => acting(e, 'atk');

  // ── oyuncudan gelen sinyaller ──
  a.onRoll = dir => {
    const p = G.pl, H = a.habit; let best = null, bd = 9; for (const e of G.foes) if (isAtk(e) && e.act.m.w && dist(p, e) < bd + e.r) { best = e; bd = dist(p, e); } if (!best) return;
    const T = best.act, r = clamp(T.t / (T.m.w || .5), 0, 2); H.roll = lerp(H.roll, r, .22); H.n++; const to = angTo(best, p), d = angDiff(to, dir); H.side = lerp(H.side, clamp(Math.sin(d), -1, 1), .25); H.back = lerp(H.back, Math.cos(d), .25);
  };
  a.onDodge = e => { e.whiff = (e.whiff || 0) + 1; };
  a.onHit = e => { if (e.act) e.act.landed = 1; e.hitChain = (e.hitChain || 0) + 1; };
  a.onHeal = () => { a.habit.heal = lerp(a.habit.heal, 1, .2); for (const e of G.foes) if (e.mode === 'hunt' && !e.calm && rnd() < e.iq) e.punish = { t: .06 + (1 - e.iq) * .35, T: 1.1 }; };
  const asleep = e => e.f.mimic && e.calm; // sandık kılığında yatan ne sese ne görüntüye uyanır
  a.noise = (p, r) => { if (p === G.pl && G.ring('yuzuk_golge')) r *= .5; for (const e of G.foes) { if (asleep(e)) continue; const d = dist(p, e); if (d < r + e.r + 2 && e.f.blind) e.heard = { x: p.x, z: p.z, t: G.t }; if (d < r && e.mode === 'idle' && !(e.f.boss) && Math.abs(e.y - p.y) < 2.5 && (!e.calm || d < r * .55)) wake(e); } };
  a.say = e => { const b = BARKS[e.t === 'tazib' ? 'x' : e.t]; if (b) G.say(e, b[Math.floor(rnd(b.length))], { red: 1, T: 1.5 }); };
  const wake = e => { if (e.mode === 'hunt') return; e.mode = 'hunt'; e.calm = 0; e.think = rnd(.1, .4); e.lostT = 0; if (e.f.suda) { e.act = { type: 'cik', t: 0, T: .95 }; sucra(e, 16); } if (rnd() < .7) a.say(e); sfx(e.f.beast ? 'growl' : 'alert', e.x, e.z, .6); };
  a.alert = (e, r) => { wake(e); for (const o of G.foes) if (o !== e && o.mode === 'idle' && !o.f.boss && !asleep(o) && !(o.f.suda && o.calm) && dist(o, e) < r && G.los(o, e)) wake(o); };

  // sudan çıkan ya da suya dalan beden
  const sucra = (e, n) => { sfx('su', e.x, e.z); G.ripple(e.x, e.z, 1.5); for (let i = 0; i < n; i++) { const q = rnd(TAU), v = rnd(.6, 2.6); G.bits.push({ x: e.x, y: World.hAt(e.x, e.z) + .1, z: e.z, vx: Math.sin(q) * v, vy: rnd(2, 5), vz: Math.cos(q) * v, l: rnd(.4, .9), s: rnd(.04, .1), red: 0, em: .5, g: 12, tint: 0x9fd0e8 }); } };
  a.spring = e => { wake(e); e.nearT = 0; a.start(e, dist(e, G.pl) > 2.2 ? 'l' : 'b'); G.shake = Math.max(G.shake, .35); };

  // ── yol bulma: oyuncudan yayılan mesafe alanı ──
  const FW = 64; let fx0 = 0, fz0 = 0; const flow = new Uint16Array(FW * FW), Q = new Int32Array(FW * FW);
  function buildFlow() {
    const p = G.pl, W = World; fx0 = Math.floor(p.x) - FW / 2; fz0 = Math.floor(p.z) - FW / 2; flow.fill(65535); let h = 0, t = 0; const s = FW / 2 + (FW / 2) * FW; flow[s] = 0; Q[t++] = s;
    while (h < t) { const i = Q[h++], x = i % FW, z = (i / FW) | 0, d = flow[i], y = W.hAt(x + fx0, z + fz0); for (let k = 0; k < 4; k++) { const X = x + (k === 0) - (k === 1), Z = z + (k === 2) - (k === 3); if (X < 0 || Z < 0 || X >= FW || Z >= FW) continue; const j = X + Z * FW; if (flow[j] !== 65535) continue; const wx = X + fx0, wz = Z + fz0; if (W.solid(wx, wz)) continue; const H = W.hAt(wx, wz); if (H <= VOID || Math.abs(H - y) > .62) continue; flow[j] = d + 1; Q[t++] = j; } }
  }
  function steer(e, tx, tz) { // hedefe doğru yön
    if (G.los(e, { x: tx, z: tz, y: e.y }) && clear(e, tx, tz)) return Math.atan2(tx - e.x, tz - e.z);
    const x = Math.floor(e.x) - fx0, z = Math.floor(e.z) - fz0; if (x < 1 || z < 1 || x >= FW - 1 || z >= FW - 1) return Math.atan2(tx - e.x, tz - e.z); let b = flow[x + z * FW], bx = 0, bz = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j) continue; const q = flow[x + i + (z + j) * FW]; if (i && j && (flow[x + i + z * FW] === 65535 || flow[x + (z + j) * FW] === 65535)) continue; if (q < b) { b = q; bx = i; bz = j; } } if (!bx && !bz) return Math.atan2(tx - e.x, tz - e.z); return Math.atan2(Math.floor(e.x) + bx + .5 - e.x, Math.floor(e.z) + bz + .5 - e.z);
  }
  const clear = (e, tx, tz) => { const n = Math.ceil(hyp(tx - e.x, tz - e.z)); let y = e.y; for (let i = 1; i <= n; i++) { const h = World.hAt(lerp(e.x, tx, i / n), lerp(e.z, tz, i / n)); if (h <= VOID || Math.abs(h - y) > .7) return false; y = h; } return true; };

  // ── saldırı seçimi ──
  function choose(e, d, o = {}) {
    const f = e.f, p = G.pl, H = a.habit; let tot = 0; const L = []; const behind = Math.abs(angDiff(e.yaw, angTo(e, p))) > 1.9;
    for (const k in f.moves) {
      const m = f.moves[k]; let w = m.wt; if (e.phase2 && m.p2) w = m.p2; if (!w || e.cd[k] > 0) continue; if (e.lost.aR && (m.k === 'arc' || m.k === 'thrust' || m.k === 'shot' || m.k === 'isin')) continue; const dd = d - e.r * .5;
      if (dd < m.rng[0] || dd > m.rng[1] || m.k === 'cek' && !Giz.canlar().length || m.asa && !WEAPONS[G.S.wp].cast || m.k === 'dal' && World.matAt(e.x, e.z) !== WATER) continue; if (o.gap && !(m.gap || m.k === 'shot' || m.k === 'orb' || m.k === 'fan' || m.k === 'wave' || m.w < .45)) w *= .15; if (o.quick) w *= m.quick || m.w < .35 ? 5 : .4; if (m.behind) w *= behind ? 7 : .25; else if (behind && !m.spin) w *= .4; if (m.spin && e.hitChain === 0 && H.back < -.3) w *= 1.8;
      const s = stat(e.t, k); w *= .45 + 1.6 * (s.h + 1) / (s.n + 2.2); if (k === e.last) w *= .35; if (w > 0) { L.push([k, w]); tot += w; }
    }
    if (!L.length) { if (e.lost.aR && d < 2.4) { a.start(e, '_bas', { k: 'bite', w: .36, a: .16, r: .6, dmg: 32, lunge: 5 }); return true; } return false; }
    let r = rnd(tot); for (const [k, w] of L) if ((r -= w) <= 0) { a.start(e, k); return true; } return false;
  }
  a.start = (e, k, mv, combo) => {
    const f = e.f, m0 = mv || f.moves[k], H = a.habit; let m = m0; const fast = (e.phase2 ? .86 : 1) * (combo ? .95 : 1); if (fast !== 1) m = { ...m0, w: m0.w * fast, r: m0.r * (e.phase2 ? .88 : 1) };
    // öğrenilmiş gecikme: oyuncu hazırlığın hangi anında yuvarlanıyorsa, darbe yuvarlanmanın bittiği ana kaydırılır
    let delay = 0; if (H.n > 3 && (m.k === 'arc' || m.k === 'thrust' || m.k === 'bite' || m.k === 'claw' || m.k === 'nova') && rnd() < e.iq * (f.boss ? .55 : .4)) delay = clamp(H.roll * m.w + .43 - m.w, 0, f.boss ? .55 : .42); else if (f.boss && rnd() < .16) delay = rnd(.12, .38);
    e.act = { type: 'atk', m, k, t: 0, delay, hit: new Set(), n: combo || 0, aim: null }; e.block = 0; e.last = k; if (m0.cd) e.cd[k] = m0.cd * (e.phase2 ? .75 : 1); if (!mv) stat(e.t, k).n++; e.trail.length = 0; if (f.yay) e.kur = (e.kur || 0) + 1;
    if (f.beast) sfx('growl', e.x, e.z, .5); else if (f.boss && m.w > .6) sfx('windup', e.x, e.z, .7);
  };
  const tokens = e => { let n = 0; for (const o of G.foes) if (o !== e && isAtk(o) && !o.f.ranged) n++; return n < (G.foes.filter(o => o.mode === 'hunt' && o.f.pack).length > 2 ? 2 : 2); };

  // ── karar ──
  function decide(e, d, dt) {
    const f = e.f, p = G.pl, H = a.habit, pa = p.act, face = Math.abs(angDiff(p.yaw, angTo(p, e))); e.think = rnd(.06, .2) + (1 - e.iq) * .22;
    if (e.force && f.moves[e.force]) { const k = e.force; e.force = null; a.start(e, k); return; }
    if (f.flask && e.flask > 0 && e.hp < e.hpM * .36) { if (d > 5.5) { e.flask--; e.act = { type: 'heal', t: 0, T: 1.35 }; sfx('drink', e.x, e.z); return; } if (f.dodge && !(e.cd.dg > 0)) { dodge(e, angTo(p, e), 1.3); e.cd.dg = 1.2; return; } }
    const can = (f.boss || tokens(e)) && G.state === 'play'; const los = G.los(e, p); if (!los) return;
    if (f.blink && d < 3.4 && !(e.cd.bl > 0) && rnd() < (f.boss ? .3 : .75)) { e.cd.bl = f.blink * (e.phase2 ? .7 : 1); blink(e, f.boss ? 'behind' : 'away'); return; }
    // oyuncunun hatasını cezalandır
    const whiff = pa && pa.type === 'atk' && pa.t > pa.m.w + pa.m.a, low = p.st < 22, stuck = pa && (pa.type === 'stag' || pa.type === 'broken');
    if (can && (whiff || stuck) && d < 4 + e.r && rnd() < e.iq) { if (choose(e, d, { quick: 1 })) return; }
    if (f.ranged) { if (can || rnd() < .5) { if (choose(e, d)) { e.wait = rnd(.3, 1.1); return; } } return; }
    if (e.wait > 0 && !low) return; const eager = .5 + e.iq * .35 + (low ? .3 : 0) + (H.greed > .5 ? .1 : 0); if (f.beast && !f.boss && face < 1 && d > 2 && rnd() < .45) return; // tazı: önden değil, yandan/arkadan dalar
    if (can && rnd() < eager && choose(e, d)) { e.wait = f.boss ? rnd(0, .35) : rnd(.15, .95) * (1.5 - e.iq); return; }
    if (!f.beast && !f.boss && rnd() < .04) e.orb *= -1;
  }
  function react(e, d, dt) { // anlık refleksler
    const f = e.f, p = G.pl, pa = p.act; const threat = pa && pa.type === 'atk' && pa.t < pa.m.w + pa.m.a && d < (f.ayna && pa.m.spell ? 14 : p.reach + 1.6 + e.r) && Math.abs(angDiff(p.yaw, angTo(p, e))) < 1.1;
    if (threat && pa !== e.seen) { e.seen = pa; a.habit.greed = lerp(a.habit.greed, pa.n > 1 ? 1 : .3, .05); const r = rnd(); if (f.parry && r < f.parry * (pa.heavy ? 1.3 : .8) && !(e.cd.pr > 0)) { e.cd.pr = 5; e.act = { type: 'eparry', t: -Math.max(0, pa.m.w - .16), T: .5 }; return true; } if (f.dodge && r < (f.ayna && pa.m.spell ? .8 : f.dodge) && !(e.cd.dg > 0)) { e.cd.dg = f.ayna && pa.m.spell ? 1 : f.boss ? 1.5 : 2.4; const s = rnd() < .5 ? 1 : -1; dodge(e, angTo(p, e) + (rnd() < .4 ? 0 : s * 1.25), 1, pa.m.spell && f.ayna ? Math.max(0, pa.m.w - pa.t + d / 15 - .2) : Math.max(0, pa.m.w * .35)); return true; } if (f.shield && !e.lost.aL && r < e.iq + .25) e.block = .7; }
    if (e.punish) { e.punish.t -= dt; e.punish.T -= dt; if (e.punish.T <= 0) e.punish = null; else if (e.punish.t <= 0 && G.los(e, p) && choose(e, d, { gap: 1 })) { e.punish = null; return true; } } return false;
  }
  const dodge = (e, dir, k = 1, wait = 0) => { e.act = { type: 'roll', t: 0, T: .5, dir, k }; e.iv = .36; e.block = 0; sfx('roll', e.x, e.z, .6); };
  function blink(e, how) {
    const p = G.pl, b = how === 'behind' ? p.yaw + Math.PI + rnd(-.5, .5) : rnd(TAU), R0 = how === 'behind' ? 2.6 : 8; G.sparks([e.x, e.y + 1.2, e.z], 24, { red: 0, g: -1 }); for (let i = 0; i < 14; i++) { const an = b + i * .45 * (i % 2 ? 1 : -1), x = p.x + Math.sin(an) * R0, z = p.z + Math.cos(an) * R0; if (World.solid(x, z) || Math.abs(World.hAt(x, z) - p.y) > 1 || e.arena && hyp(x - e.arena.cx, z - e.arena.cz) > e.arena.r - 1 || !G.los({ x, z, y: p.y }, p)) continue; e.x = x; e.z = z; e.y = World.hAt(x, z); break; }
    e.yaw = angTo(e, p); G.sparks([e.x, e.y + 1.2, e.z], 24, { g: -1 }); sfx('blink', e.x, e.z); e.think = .12; if (how === 'behind') a.start(e, 'a');
  }

  // ── sürmekte olan eylem ──
  const dirN = y => [Math.sin(y), Math.cos(y)];
  function runAct(e, dt) {
    const f = e.f, p = G.pl, c = e.act, t0 = c.t; c.t += dt; const t1 = c.t; const d = dist(e, p); let vx = 0, vz = 0;
    const tgt = f.blind && e.heard ? e.heard : p;
    if (c.type === 'roll') { const s = 8 * c.k * (1 - c.t / c.T * .6) * Math.sqrt(e.scale); vx = Math.sin(c.dir) * s; vz = Math.cos(c.dir) * s; if (c.t >= c.T) { e.act = null; e.think = .04; } return [vx, vz]; }
    if (c.type === 'eparry') { e.yaw = turnTo(e.yaw, angTo(e, p), dt * 12); if (c.t >= c.T) e.act = null; return [0, 0]; }
    if (c.type === 'heal') { if (t0 < .85 && t1 >= .85) { e.hp = Math.min(e.hpM, e.hp + e.hpM * (f.boss ? .16 : .32)); G.sparks([e.x, e.y + 1.2, e.z], 16, { g: -3 }); } if (c.t >= c.T) e.act = null; return [0, 0]; }
    if (c.type === 'kur' && Math.floor(t0 / .26) !== Math.floor(t1 / .26)) sfx('tick', e.x, e.z);
    if (c.type === 'cik') e.lift = c.t >= c.T ? 0 : -1.75 * (1 - easeOut(sat(c.t / (c.T * .8))));
    if (c.type !== 'atk') { if (c.t >= c.T) { e.act = null; e.think = .05; } return [0, 0]; }
    const m = c.m, A0 = m.w + c.delay, A1 = A0 + m.a, end = A1 + m.r, H = a.habit; const base = f.reach * e.scale;
    if (m.k === 'dal') return dal(e, c, t0, t1, A0, A1, end, dt);
    if (m.k === 'huzme') return huzme(e, c, t0, t1, A0, A1, end);
    if (m.k === 'isin') { if (t1 < A0 - .36) c.y = turnTo(c.y ?? e.yaw, angTo(e, p), dt * 4.2); e.yaw = c.y; c.L = isinBoy(e, c.y); c.kilit = t1 >= A0 - .36; if (c.kilit && !c.ses) { c.ses = 1; sfx('tick', e.x, e.z); } }
    else if (t1 < A0) { // hazırlık: hedefi takip et; kaçış alışkanlığına doğru hafifçe önceden dön
      let aim = Math.atan2(tgt.x - e.x, tgt.z - e.z); if (H.n > 5 && (m.gap || m.k === 'wave' || m.k === 'leap') && t1 > A0 - .22) aim += clamp(H.side, -1, 1) * .28 * e.iq; if (t1 < A0 - .1) e.yaw = turnTo(e.yaw, aim, dt * (f.boss ? 5.2 : 4.6) * (t1 < m.w * .6 ? 1.5 : 1));
      if (m.k === 'iai' && !c.ln && t1 > .12) { c.ln = 1; const y = angTo(e, p); for (let i = 0; i < (e.phase2 ? 3 : 1); i++) { const q = y + (i ? (i === 1 ? .5 : -.5) : 0), x = p.x, z = p.z, L = 17; G.fx.push({ k: 'line', a: [x - Math.sin(q) * L, z - Math.cos(q) * L], b: [x + Math.sin(q) * L, z + Math.cos(q) * L], y: e.y, w: .7, t: 0, T: A0 - .12 + i * .28, dmg: m.dmg, from: e }); } }
    }
    else if (t1 < A1) { if (m.k !== 'dash') e.yaw = turnTo(e.yaw, Math.atan2(tgt.x - e.x, tgt.z - e.z), dt * 1.1); }
    if (t0 < A0 && t1 >= A0) trigger(e, m, c);
    if (m.k === 'hayal' && t1 >= A0 && t1 < A1) { const n = e.phase2 ? 5 : 3, i = Math.floor((t1 - A0) / (e.phase2 ? .3 : .45)); if (i >= (c.hy || 0) && (c.hy || 0) < n) { c.hy = (c.hy || 0) + 1; hayal(e, m); } }
    if (m.lunge && t1 > A0 - Math.min(.14, m.w * .35) && t1 < A1) { const stop = m.k === 'dash' ? 0 : e.r + p.r + base * .35; const L = m.lunge * (d < stop ? .05 : 1) * Math.sqrt(e.scale > 1.6 ? 1.25 : 1); vx = Math.sin(e.yaw) * L; vz = Math.cos(e.yaw) * L; }
    if (m.k === 'leap') { if (t1 >= A0 && t1 < A1) { if (!c.to) { const dd = clamp(d, 1.5, 12), ld = .16 * H.n > 1 ? .9 : .3, q = angTo(e, p); c.fr = [e.x, e.z]; let tx = p.x + p.vx * .3 * e.iq + Math.cos(q) * H.side * ld, tz = p.z + p.vz * .3 * e.iq - Math.sin(q) * H.side * ld; if (e.arena) { const D = hyp(tx - e.arena.cx, tz - e.arena.cz), M = e.arena.r - 1.2; if (D > M) { tx = e.arena.cx + (tx - e.arena.cx) / D * M; tz = e.arena.cz + (tz - e.arena.cz) / D * M; } } if (World.solid(tx, tz) || World.hAt(tx, tz) <= VOID) { tx = p.x; tz = p.z; } c.to = [tx, tz]; G.fx.push({ k: 'mark', x: tx, z: tz, y: World.hAt(tx, tz), r: m.rad, t: 0, T: m.a }); sfx('swingH', e.x, e.z); } const k = (t1 - A0) / m.a; e.x = lerp(c.fr[0], c.to[0], k); e.z = lerp(c.fr[1], c.to[1], k); e.lift = (f.float || 0) + Math.sin(Math.PI * k) * 2.3 * Math.sqrt(e.scale); e.iv = .05; return [0, 0]; }
      if (t0 < A1 && t1 >= A1) { e.lift = f.float || 0; e.y = World.hAt(e.x, e.z); slam(e, e.x, e.z, m.rad, m.dmg, c); if (m.wave) ring(e, e.x, e.z, m.wave, m.dmg * .55); } }
    if (t1 > A0 && t0 < A1 && m.dmg && ['arc', 'thrust', 'bite', 'claw', 'tail', 'bash', 'dash', 'wave'].includes(m.k)) G.sweep(e, Math.max(t0, A0), Math.min(t1, A1), (b, n, bw) => {
      if (!c.hit.has(p) && G.state === 'play') { const [q, y] = G.segDist(b, p.x, p.z); if (q < p.r + bw && y > p.y - 1 - e.scale * .4 && y < p.y + p.h + .8 + e.scale * .5 && G.los(e, p)) { c.hit.add(p); const an = angTo(e, p), r = hurtPlayer(m.dmg, e, [Math.sin(an), Math.cos(an)], { n, p: [p.x, clamp(y, p.y + .5, p.y + 1.5), p.z] }, 'melee', { po: m.po || (m.dmg > 75 ? 68 : 40) }); if (r === 'hit') c.landed = 1; if (r === 'dodge') { c.hit.delete(p); c.dodged = 1; } if (r === 'parry') return; } }
      World.near(b[1][0], b[1][2], .4, q => { if (q.gate || c.hit.has(q)) return; const [D, y] = G.segDist(b, q.x, q.z); if (D < q.r + bw) { c.hit.add(q); cutProp(q, { n, p: [q.x, clamp(y, q.y, q.y + q.h), q.z] }, [e.x, e.z]); } });
    });
    if (e.act !== c) return [0, 0];
    if (t0 < A1 && t1 >= A1) { if (m.wave) { const b = Rig.blade(e, A1 - .01)[1]; slam(e, b[0], b[2], 1.5, 0, c); ring(e, b[0], b[2], m.wave, m.dmg * .5); } if (c.landed && !c.sc) { c.sc = 1; stat(e.t, c.k).h++; } }
    if (t1 > A1 + m.r * .22 && !c.chk) { c.chk = 1; if (c.landed && !c.sc) { c.sc = 1; stat(e.t, c.k).h++; } const mx = f.boss ? 4 : f.elite ? 3 : 2; if (m.combo && !(f.yay && e.kur >= f.yay) && c.n < mx && d < Math.max(3.2, base + 2.4) && rnd() < e.iq * (c.landed ? .95 : c.dodged ? .72 : .6)) { let k = m.combo[Math.floor(rnd(m.combo.length))]; a.start(e, k, null, c.n + 1); return [0, 0]; } }
    if (t1 >= end) { e.act = null; e.lift = f.float || 0; e.hitChain = 0; e.think = rnd(.02, .18); if (f.yay && e.kur >= f.yay) { e.kur = 0; e.act = { type: 'kur', t: 0, T: 2.3 }; G.say(e, 'YAYI BOŞALDI'); sfx('kurma', e.x, e.z); } } return [vx, vz];
  }
  // ── rasathane ──
  // ışının duvara ya da eşyaya kadar boyu
  const isinBoy = (e, an, M = 24) => { const s = Math.sin(an), c = Math.cos(an); for (let L = .8; L < M; L += .4) { const x = e.x + s * L, z = e.z + c * L; if (World.solid(x, z) && World.floor(x, z) > e.y + 1.2) return L; let hit = 0; World.near(x, z, .1, q => { if (!q.soft && !q.gate && q.h > 1.3) hit = 1; }, 1.6); if (hit) return L; } return M; };
  // yürüdüğün yöne bakıp varacağın yere hayalini koyar. Yön değiştiren kurtulur
  function hayal(e, m) {
    const p = G.pl, T = .74, v = hyp(p.vx, p.vz), k = v > 5 ? 5 / v : 1; let x = p.x + p.vx * k * T, z = p.z + p.vz * k * T; if (e.arena) { const D = hyp(x - e.arena.cx, z - e.arena.cz), M = e.arena.r - .6; if (D > M) { x = e.arena.cx + (x - e.arena.cx) / D * M; z = e.arena.cz + (z - e.arena.cz) / D * M; } } if (World.solid(x, z) || World.hAt(x, z) <= VOID) { x = p.x; z = p.z; }
    sfx('hayal', x, z); G.fx.push({ k: 'hayal', x, z, y: World.hAt(x, z), r: m.rad, t: 0, T, dmg: m.dmg, from: e, yaw: v > .6 ? Math.atan2(p.vx, p.vz) : p.yaw, v });
  }
  // dönen ay ışığı. Ona bakan bir aynaya değerse kaynağına geri döner
  function huzme(e, c, t0, t1, A0, A1, end) {
    const p = G.pl, m = c.m, A = e.arena || { cx: e.x, cz: e.z };
    if (!c.kur) { c.kur = 1; G.sparks([e.x, e.y + 1.4, e.z], 24, { g: -1 }); e.x = A.cx; e.z = A.cz; e.y = World.hAt(e.x, e.z); G.sparks([e.x, e.y + 1.4, e.z], 24, { g: -1 }); sfx('blink', e.x, e.z); c.s = rnd() < .5 ? 1 : -1; c.y0 = angTo(e, p) + Math.PI * .72 * c.s; }
    const aci = t => c.y0 - c.s * TAU * 1.18 * sat((t - A0) / (A1 - A0)); e.yaw = aci(t1);
    if (t1 >= A0 && t0 < A1) {
      if (t0 < A0) { sfx('huzme', e.x, e.z); G.shake = Math.max(G.shake, .4); } const a0 = aci(t0), a1 = aci(t1), degdi = (o, w) => { const D = dist(e, o), a = angTo(e, o), q = w / Math.max(D, .8), x = angDiff(a1, a), y = angDiff(a0, a); return Math.abs(x) < q || Math.abs(y) < q || x * y < 0 && Math.abs(x) + Math.abs(y) < .5; };
      for (const q of Giz.aynalar()) if (q.don && degdi(q, .55)) { Giz.yansit(q, e); e.cd.u = m.cd; breakFoe(e); e.act.T = 3.2; G.say(e, 'IŞIK GERİ DÖNDÜ', { red: 1, big: 1 }); return [0, 0]; }
      if (!c.vur && !(c.kac > t1) && G.state === 'play' && dist(e, p) < 15 && degdi(p, .42 + p.r)) { const a = angTo(e, p) - c.s * 1.57, r = hurtPlayer(m.dmg, e, [Math.sin(a), Math.cos(a)], { n: [.1, 1, .1], p: [p.x, p.y + 1, p.z] }, 'huzme', { po: 60 }); if (r === 'hit') { c.vur = 1; c.landed = 1; stat(e.t, c.k).h++; } else if (r === 'dodge') c.kac = t1 + .35; else c.vur = 1; }
    }
    if (t1 >= end) { e.act = null; e.hitChain = 0; e.think = rnd(.1, .3); } return [0, 0];
  }
  // burç: yıldızlar yere düşer, aralarındaki çizgiler sırayla keser. Beşgenin ortası sağlamdır
  function burc(e, m, dmg, gec = 0) {
    const p = G.pl, n = m.n, R = m.rad, a0 = rnd(TAU), oa = rnd(TAU), of = n > 3 ? rnd(.4, 1.7) : rnd(.8, 1.5), cx = p.x + p.vx * .35 + Math.sin(oa) * of, cz = p.z + p.vz * .35 + Math.cos(oa) * of, S = i => { const a = a0 + i * TAU * (n > 3 ? 2 / n : 1 / n); return [cx + Math.sin(a) * R, cz + Math.cos(a) * R]; };
    for (let i = 0; i < n; i++) { const a = S(i), T = .86 + gec + i * .1; G.fx.push({ k: 'yildiz', x: a[0], z: a[1], y: e.y, t: 0, T: T + .3, i }); G.fx.push({ k: 'line', a, b: S(i + 1), y: e.y, w: .32, t: 0, T, dmg, from: e }); }
  }
  // dalış: bedeni suya iner, bir süre yalnız yansıması ve bıraktığı halkalar görünür, sonra dibinde çıkıp vurur
  function dal(e, c, t0, t1, A0, A1, end, dt) {
    const p = G.pl, m = c.m; if (t1 < A0) { e.lift = -1.9 * easeIn(sat(t1 / A0)); if (!c.su) { c.su = 1; sucra(e, 12); } return [0, 0]; }
    if (t1 < A1) {
      if (!e.dip) { e.dip = 1; e.trail.length = 0; if (G.lock === e) { G.lock = null; c.kilit = 1; } sucra(e, 8); } e.lift = 0; e.yaw = turnTo(e.yaw, angTo(e, p), dt * 7); const kal = A1 - t1; c.hl = (c.hl || 0) - dt; if (c.hl <= 0) { c.hl = kal > .7 ? .2 : .11; G.ripple(e.x, e.z, kal > .7 ? .75 : 1.3); }
      if (kal > .7) { const q = p.yaw + Math.PI, tx = p.x + Math.sin(q) * 1.25, tz = p.z + Math.cos(q) * 1.25, D = hyp(tx - e.x, tz - e.z), s = Math.min(D / Math.max(dt, .01), e.f.boss ? 7.4 : 5.4), y = Math.atan2(tx - e.x, tz - e.z), X = e.x + Math.sin(y) * .5, Z = e.z + Math.cos(y) * .5; return World.matAt(X, Z) === WATER ? [Math.sin(y) * s, Math.cos(y) * s] : [0, 0]; }
      if (!c.iz) { c.iz = 1; sfx('windup', e.x, e.z, .6); G.fx.push({ k: 'mark', x: e.x, z: e.z, y: World.hAt(e.x, e.z), r: m.rad, t: 0, T: kal }); } return [0, 0];
    }
    if (t0 < A1) { e.dip = 0; e.y = World.hAt(e.x, e.z); sucra(e, 26); slam(e, e.x, e.z, m.rad, m.dmg, c); if (c.kilit && !G.lock) G.lock = e; if (c.landed) stat(e.t, c.k).h++; }
    e.lift = 0; if (t1 >= end) { e.act = null; e.hitChain = 0; e.think = rnd(.05, .25); } return [0, 0];
  }
  const ring = (e, x, z, r1, dmg, wait = 0, spd = 8.5) => G.fx.push({ k: 'ring', x, z, y: World.hAt(x, z), r: .4, r1, spd, dmg, from: e, wait });
  function slam(e, x, z, r, dmg, c) { const p = G.pl; G.shake = Math.max(G.shake, .25 + e.scale * .16); sfx('slam', x, z); const y = World.hAt(x, z); G.dust(x, y > VOID ? y : e.y, z, 14, 4); World.near(x, z, r * .75, q => { if (!q.gate) cutProp(q, { n: [rnd(-.3, .3), 1, rnd(-.3, .3)], p: [q.x, q.y + q.h * .35, q.z] }, [x, z]); }); if (dmg && hyp(p.x - x, p.z - z) < r + p.r) { const an = Math.atan2(p.x - x, p.z - z), q = hurtPlayer(dmg, e, [Math.sin(an), Math.cos(an)], { n: [.15, 1, .1], p: [p.x, p.y + .9, p.z] }, 'slam', { po: 72 }); if (q === 'hit') c.landed = 1; } }
  function trigger(e, m, c) {
    const p = G.pl, f = e.f, y = angTo(e, p), hy = e.y + (e.lift || 0) + 1.25 * e.scale, dmg = m.dmg; const shoot = (an, spd, o) => G.proj.push({ x: e.x + Math.sin(an) * (e.r + .5), y: Math.min(hy, e.y + 1.8), z: e.z + Math.cos(an) * (e.r + .5), vx: Math.sin(an) * spd, vz: Math.cos(an) * spd, r: .16, l: 2.2, dmg, from: e, ...o });
    if (m.k === 'shot') { const t = dist(e, p) / m.spd, lead = e.iq * rnd(.6, 1.1), an = Math.atan2(p.x + p.vx * t * lead - e.x, p.z + p.vz * t * lead - e.z); e.yaw = an; shoot(an, m.spd, { k: 'arrow' }); sfx('bow', e.x, e.z); c.shots = (c.shots || 1); if (m.n && c.shots < m.n) { c.t = m.w + c.delay - .24; c.shots++; } }
    else if (m.k === 'orb') { sfx('cast', e.x, e.z); const n = m.n || 1; for (let i = 0; i < n; i++) shoot(e.yaw + (n > 1 ? (i - 1) * .75 : 0), m.spd, { k: 'orb', r: .25, home: m.straight ? 0 : 2.1, l: m.straight ? 1.6 : 3.4, wait: i * .16 }); }
    else if (m.k === 'fan') { sfx('cast', e.x, e.z); for (let i = 0; i < m.n; i++) shoot(y + (i - (m.n - 1) / 2) * .2, m.spd, { k: 'needle', r: .14, l: 1.5 }); if (e.phase2) for (let i = 0; i < m.n - 1; i++) shoot(y + (i - (m.n - 2) / 2) * .2, m.spd, { k: 'needle', r: .14, l: 1.8, wait: .34 }); }
    else if (m.k === 'nova') { slam(e, e.x, e.z, m.rad, dmg, c); G.fx.push({ k: 'blast', x: e.x, z: e.z, y: e.y, r: m.rad, t: 0, T: .25 }); }
    else if (m.k === 'toll') { sfx('bell', e.x, e.z); G.say(e, 'DAN!', { red: 1, big: 1 }); for (let i = 0; i < (e.phase2 ? 3 : 1); i++) ring(e, e.x, e.z, 14, dmg, i * .95, 8.2); G.shake = .6; }
    else if (m.k === 'cek') { sfx('bell', e.x, e.z); G.say(e, 'DAN! DAN!', { red: 1, big: 1 }); Giz.canlar().forEach((b, i) => { ring(e, b.x, b.z, m.rad, dmg, .1 + i * .5, 7.6); G.sparks(b.light.slice(0, 3), 10, { sp: 3 }); }); G.shake = .6; }
    else if (m.k === 'cagir') { sfx('can3', e.x, e.z); G.say(e, 'DAN!', { red: 1 }); ring(e, e.x, e.z, m.rad, dmg, 0, 7); for (const o of G.foes) if (o !== e && !o.f.boss && !asleep(o) && dist(o, e) < 9 && Math.abs(o.y - e.y) < 2.5) { wake(o); o.cosku = G.t + 6; } }
    else if (m.k === 'dash') { sfx('swingH', e.x, e.z); }
    else if (m.k === 'isin') { const an = c.y, s = Math.sin(an), q = Math.cos(an), L = isinBoy(e, an), dx = p.x - e.x, dz = p.z - e.z, f0 = dx * s + dz * q; sfx('isin', e.x, e.z); G.fx.push({ k: 'isin', a: [e.x + s * .9, e.z + q * .9], b: [e.x + s * L, e.z + q * L], y: e.y + 1.3, t: 0, T: .3 }); G.sparks([e.x + s * L, e.y + 1.2, e.z + q * L], 8); if (f0 > 0 && f0 < L + .3 && Math.abs(dx * q - dz * s) < .32 + p.r && Math.abs(p.y - e.y) < 2.4 && hurtPlayer(dmg, e, [s, q], { n: vnorm([q, .4, -s]), p: [p.x, p.y + 1.2, p.z] }, 'isin', { po: 48 }) === 'hit') c.landed = 1; }
    else if (m.k === 'burc') { sfx('burc', e.x, e.z); burc(e, m, dmg); if (e.phase2) burc(e, m, dmg, .75); }
    else if (m.k === 'hayal') sfx('cast', e.x, e.z);
    else if (m.k === 'gezegen') { sfx('burc', e.x, e.z); G.fx = G.fx.filter(q => q.k !== 'gezegen' || q.from !== e); G.fx.push({ k: 'gezegen', from: e, n: m.n, y: e.y, t: 0, T: 7, dmg, vur: [] }); }
    else if (m.k === 'wave') { sfx('slash', e.x, e.z); const n = e.phase2 ? 2 : 1; for (let i = 0; i < n; i++) shoot(e.yaw + (n > 1 ? (i - .5) * .42 : 0), m.spd, { k: 'wave', r: 1.25, l: 1.5, pierce: 1, po: 62, tilt: m.a0 < 0 ? .3 : -.3, y: e.y + 1 }); }
    else if (m.k === 'threads') { sfx('cast', e.x, e.z); const n = m.n + (e.phase2 ? 3 : 0); for (let i = 0; i < n; i++) { const an = i === 0 ? y : rnd(Math.PI), ox = p.x + (i ? rnd(-5, 5) : p.vx * .4), oz = p.z + (i ? rnd(-5, 5) : p.vz * .4), L = 15; G.fx.push({ k: 'line', a: [ox - Math.sin(an) * L, oz - Math.cos(an) * L], b: [ox + Math.sin(an) * L, oz + Math.cos(an) * L], y: e.y, w: .34, t: 0, T: .85 + i * .13, dmg, from: e }); } }
    else if (m.k === 'howl') { sfx('roar', e.x, e.z); G.shake = .7; if (G.foes.filter(q => q.minion).length < 3) for (const s of [-1, 1]) { const q = G.mkFoe('tazi', e.x + Math.cos(e.yaw) * s * 2.6, e.z - Math.sin(e.yaw) * s * 2.6, { minion: 1, yaw: e.yaw, dy: e.dy }); if (World.hAt(q.x, q.z) <= VOID || World.solid(q.x, q.z)) { q.x = e.x; q.z = e.z; } q.y = World.hAt(q.x, q.z); q.mode = 'hunt'; } for (let i = 0; i < 9; i++) G.fx.push({ k: 'zone', x: p.x + rnd(-5, 5) * (i ? 1 : 0), z: p.z + rnd(-5, 5) * (i ? 1 : 0), y: e.y, r: 1.3, t: -i * .16, T: .9, dmg: 60, from: e }); }
    else if (m.k === 'stitch') { G.say(e, 'DİKİLDİN. KALK.', { red: 1 }); sfx('swell', e.x, e.z); const b = Debris.list.find(q => q.flesh && hyp(q.pos[0] - e.arena.cx, q.pos[2] - e.arena.cz) < e.arena.r), x = b ? b.pos[0] : e.x + 2, z = b ? b.pos[2] : e.z; const q = G.mkFoe('dikilmis', x, z, { minion: 1, dy: e.dy }); if (World.hAt(x, z) <= VOID || World.solid(x, z)) { q.x = e.x; q.z = e.z; } q.y = World.hAt(q.x, q.z); q.hp *= .6; q.mode = 'hunt'; q.act = { type: 'taunt', t: 0, T: 1.1 }; G.blood([q.x, q.y + .5, q.z], [0, 0], 24); }
    else if (m.k === 'iai') { sfx('slash', e.x, e.z); if (!(e.arena && hyp(p.x - e.arena.cx, p.z - e.arena.cz) > e.arena.r)) { const q = [p.x + Math.sin(y) * 2.6, p.z + Math.cos(y) * 2.6]; if (!World.solid(q[0], q[1]) && Math.abs(World.hAt(q[0], q[1]) - e.y) < .6) { for (let i = 0; i < 10; i++) G.bits.push({ x: lerp(e.x, q[0], i / 10), y: e.y + 1.2, z: lerp(e.z, q[1], i / 10), vx: 0, vy: .5, vz: 0, l: .4, s: .14, red: 0, em: 1, g: 0 }); e.x = q[0]; e.z = q[1]; e.yaw = y; } } }
    else if (!f.beast) sfx(e.scale > 1.6 || e.two ? 'swingH' : 'swing', e.x, e.z, .8); else sfx('bite', e.x, e.z, .7);
  }
  function phase2(e) {
    e.phase2 = 1; e.pz = 0; e.act = { type: 'taunt', t: 0, T: 1.7 }; e.iv = 1.5; e.cd = {}; G.shake = .9; sfx('roar', e.x, e.z); G.proj.length = 0;
    const L = { can: 'ÇAN ÇATLADI', tazib: null, terzi: 'YANLIŞ DİKİŞ. SÖKÜYORUM.', son: 'DAHA AZ YER, DAHA AZ YALAN.', zangoc: 'İPLER GERİLSİN!', yansi: 'BEN HEP BURADAYDIM.', muneccim: 'BU SAYFAYI BEN YAZMADIM.' }[e.t]; if (L) G.say(e, L, { red: 1, T: 2.6 });
    if (e.t === 'zangoc') { Giz.canAs(); e.force = 'x'; } if (e.f.ayna) e.force = 'v'; if (e.t === 'muneccim') e.force = 'u';
    if (e.t === 'son') { const p = G.pl, A = e.arena, q = Math.atan2(A.cx - p.x, A.cz - p.z) + rnd(-.6, .6); const n = [Math.sin(q), Math.cos(q)]; G.fx.push({ k: 'acut', x: A.cx, z: A.cz, y: A.y, n, d: 2.2, t: 0, T: 2, r: A.r }); e.x = A.cx - n[0] * 4; e.z = A.cz - n[1] * 4; e.y = World.hAt(e.x, e.z); e.safe = n; } if (e.t === 'tazib') { e.cd.h = 0; e.force = 'h'; }
  }

  // yanan Kor'un ışığındaki oyuncuyu uzaktan kimse fark etmez; dibine girerse, ses ederse ya da vurursa yine uyanırlar
  const KOR_R = 7, korda = p => World.kors.some(k => k.lit && dist(k, p) < KOR_R);

  // ── her karede ──
  a.update = dt => {
    const p = G.pl; if (!p) return; a.flowT -= dt; if (a.flowT <= 0) { a.flowT = .22; buildFlow(); } const gizli = korda(p);
    for (const e of [...G.foes]) {
      const f = e.f, d = dist(e, p); e.clock += dt; if (e.flash > 0) e.flash -= dt; if (e.iv > 0) e.iv -= dt; if (e.hpT > 0) e.hpT -= dt; if (e.pzT > 0) e.pzT -= dt; else if (e.pz > 0) e.pz = Math.max(0, e.pz - dt * f.poise * .4); if (e.bl > 0) e.bl = Math.max(0, e.bl - dt * 3); for (const k in e.cd) if (e.cd[k] > 0) e.cd[k] -= dt; if (e.wait > 0) e.wait -= dt; if (e.block > 0) e.block -= dt;
      while (e.trail.length && G.t - e.trail[0].t > .15) e.trail.shift(); if (e.dying) { e.dying -= dt; if (rnd() < dt * 30) G.blood([e.x, e.y + 1, e.z], [0, 0], 2, 1); if (e.dying <= 0) { boom(e); continue; } }
      if ((e.dip || e.lift < 0) && !(e.act && (e.act.type === 'cik' || isAtk(e) && e.act.m.k === 'dal'))) { e.dip = 0; e.lift = f.float || 0; } if (f.ayna && !e.act) G.yansit(e);
      if (d > 46 && e.mode === 'idle') continue; let vx = 0, vz = 0, faceT = null, spd = f.sp * (e.phase2 ? 1.14 : 1) * (e.cosku > G.t ? 1.28 : 1); if (e.cosku > G.t && rnd() < dt * 8) G.sparks([e.x, e.y + 1.3 * e.scale, e.z], 1, { g: -1 }); // çırağın çanı coşturdu
      if (f.boss && e.hp < e.hpM * .55 && !e.phase2 && !acting(e, 'broken') && G.boss === e && e.lift <= (f.float || 0) + .01) phase2(e);
      if (e.act) { [vx, vz] = runAct(e, dt); }
      else if (G.state !== 'play') { if (d < 6 && rnd() < dt * .6 && G.state === 'dead') e.act = { type: 'taunt', t: 0, T: 1.2 }; }
      else if (e.mode === 'idle') {
        if (asleep(e)) { e.nearT = d < 1.75 ? (e.nearT || 0) + dt : Math.max(0, (e.nearT || 0) - dt); if (e.nearT > 3.4 && G.state === 'play') a.spring(e); }
        else if (!f.boss) { if (f.suda && e.calm && d < 14) e.yaw = turnTo(e.yaw, angTo(e, p), dt * 1.3); const an = Math.abs(angDiff(e.yaw, angTo(e, p))), see = e.calm || gizli ? 3.2 : f.uzak || (f.ranged ? 14 : 10.5); if (Math.abs(e.y - p.y) < 3.6 && (d < see && an < 1.15 || d < 2.4) && G.los(e, p)) a.alert(e, 6); else if (!e.calm) { if (!(e.pt > 0)) { e.pt = rnd(2, 6); e.pa = rnd(TAU); e.pw = rnd() < .5; } e.pt -= dt; if (e.pw && hyp(e.x - e.hx, e.z - e.hz) < 2.4) { vx = Math.sin(e.pa) * .8; vz = Math.cos(e.pa) * .8; faceT = e.pa; } else if (hyp(e.x - e.hx, e.z - e.hz) >= 2.4) { e.pa = Math.atan2(e.hx - e.x, e.hz - e.z); vx = Math.sin(e.pa) * .8; vz = Math.cos(e.pa) * .8; faceT = e.pa; } } }
      } else if (e.mode === 'home') { const q = Math.atan2(e.hx - e.x, e.hz - e.z); if (hyp(e.hx - e.x, e.hz - e.z) < 1) { e.mode = 'idle'; e.hp = e.hpM; if (f.mimic || f.suda) { e.calm = 1; e.peek = 0; e.x = e.hx; e.z = e.hz; e.yaw = e.yaw0 ?? e.yaw; e.walk = e.spd = e.sx = e.sz = 0; continue; } } vx = Math.sin(q) * spd * .6; vz = Math.cos(q) * spd * .6; faceT = q; if (d < (gizli ? 3.2 : 7) && G.los(e, p)) wake(e); e.homeT = (e.homeT || 0) + dt; if (e.homeT > 8) { e.x = e.hx; e.z = e.hz; e.y = World.hAt(e.x, e.z); e.homeT = 0; } }
      else { // av
        const T = f.blind && e.heard && G.boss === e ? e.heard : p, dT = hyp(T.x - e.x, T.z - e.z); if (!f.boss) { const los = G.los(e, p); e.lostT = los && d < 24 ? 0 : (e.lostT || 0) + dt; if (e.lostT > 7 || d > 34) { e.mode = 'home'; e.homeT = 0; continue; } }
        if (react(e, d, dt)) { /* refleks devrede */ } else { if (f.blind && G.t - (e.heard ? e.heard.t || 0 : 0) > 2.2 && dT < 2) { faceT = e.yaw + dt * 40 * Math.sin(e.clock * 1.4); if (rnd() < dt * .9) G.say(e, 'NEREDESİN?', { red: 1 }); if (rnd() < dt * .5) choose(e, 5); } else { e.think -= dt; if (e.think <= 0) decide(e, f.blind ? dT : d, dt); } }
        if (!e.act) {
          const want = f.ranged ? (f.ranged[0] + f.ranged[1]) / 2 : Math.max(1.25, f.reach * e.scale * .72 + e.r * .6 + .35), los = G.los(e, p); let q = steer(e, T.x, T.z), s = 0; faceT = los ? Math.atan2(T.x - e.x, T.z - e.z) : q;
          const tok = f.boss || tokens(e);
          if (f.ranged) { if (!los || dT > f.ranged[1]) s = spd; else if (dT < f.ranged[0]) { s = spd * .85; q = angTo(p, e); if (!clear(e, e.x + Math.sin(q) * 1.6, e.z + Math.cos(q) * 1.6)) q += 1.5 * e.orb; } else { q += 1.57 * e.orb; s = spd * .4; } }
          else if (!tok || e.wait > 0 && !f.boss) { const R0 = f.beast ? 4.6 : 3.5; if (dT > R0 + 1) s = spd * .8; else { const back = f.pack ? 1 : .6; q = Math.atan2(T.x - e.x, T.z - e.z) + (dT < R0 - .6 ? 2.4 : 1.5) * e.orb; s = spd * (f.beast ? .62 : .38) * back; if (!clear(e, e.x + Math.sin(q) * 1.2, e.z + Math.cos(q) * 1.2)) { e.orb *= -1; s = 0; } } }
          else if (dT > want) s = spd * (dT > want + 4 ? 1.12 : 1); else if (dT < want * .5) { q = angTo(p, e); s = spd * .5; } else { q += 1.5 * e.orb; s = spd * (f.boss ? .42 : .3); }
          if (f.shield && !e.lost.aL && e.mode === 'hunt' && dT < 5.5 && !(e.block > 0) && rnd() < dt * 2) e.block = rnd(.5, 1.4); if (e.block > 0) s *= .55; vx = Math.sin(q) * s; vz = Math.cos(q) * s;
          for (const o of G.foes) if (o !== e) { const D = dist(o, e), m = (o.r + e.r) * 1.35 + .25; if (D < m && D > .01) { vx += (e.x - o.x) / D * (m - D) * 6; vz += (e.z - o.z) / D * (m - D) * 6; } }
        }
      }
      if (faceT !== null) e.yaw = turnTo(e.yaw, faceT, dt * (f.boss ? 4 : 6.5)); const K = acting(e, 'stag') || acting(e, 'broken') ? 1 : 1; e.sx = lerp(e.sx || 0, vx, Math.min(1, dt * 12)); e.sz = lerp(e.sz || 0, vz, Math.min(1, dt * 12)); if (isAtk(e) || acting(e, 'roll')) { e.sx = vx; e.sz = vz; }
      const bx = e.x, bz = e.z; if (e.sx || e.sz || Math.abs(e.kx) + Math.abs(e.kz) > .05) G.move(e, (e.sx + e.kx * K) * dt, (e.sz + e.kz * K) * dt, false); e.kx *= Math.exp(-dt * 8); e.kz *= Math.exp(-dt * 8); const h = World.hAt(e.x, e.z); if (h > VOID && !(isAtk(e) && e.act.m.k === 'leap')) e.y = lerp(e.y, h, Math.min(1, dt * 14)); if (h <= VOID && f.boss && e.arena) { e.x = lerp(e.x, e.arena.cx - (e.safe ? e.safe[0] * 5 : 0), dt * 6); e.z = lerp(e.z, e.arena.cz - (e.safe ? e.safe[1] * 5 : 0), dt * 6); } else if (h <= VOID) { G.kill(e, { n: [0, 1, 0], p: [e.x, e.y + 1, e.z] }, [0, 1]); continue; }
      const sp = hyp(e.x - bx, e.z - bz) / Math.max(dt, .001), w0 = e.walk; e.spd = lerp(e.spd, Math.min(sp, 9), .25); Rig.stride(e, e.x - bx, e.z - bz); e.walk += e.spd * dt * 2.35 / Math.sqrt(e.scale); if (e.spd > .7 && Math.floor(w0 / Math.PI) !== Math.floor(e.walk / Math.PI) && d < 16) { if (World.matAt(e.x, e.z) === WATER) G.ripple(e.x, e.z, Math.min(1.2, .6 * e.scale)); if (e.scale > 2) { G.shake = Math.max(G.shake, .1); sfx('slam', e.x, e.z, .25); } }
      // oyuncuyla iç içe geçme
      const m = e.r + p.r; if (d < m && d > .01 && G.state === 'play' && !e.dip && !(f.suda && e.calm) && !(p.act && p.act.type === 'roll' && !f.boss) && e.lift < 1) { const o = (m - d), kx = (p.x - e.x) / d, kz = (p.z - e.z) / d; const still = f.boss ? .9 : asleep(e) ? 1 : .5; G.move(p, kx * o * still, kz * o * still, false); if (!f.boss && !asleep(e)) G.move(e, -kx * o * .5, -kz * o * .5, false); }
    }
  };
  return a;
})();
