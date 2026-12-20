'use strict';
// ───────────── mola: uzun süre kıpırdamayan çöker, silahını yanına bırakır. Her silah beklerken başka bir şey yapar ─────────────
const Mola = (() => {
  const z = { SURE: 12, PLANT: .72 }, MOR = 0x9a4dff, MORLAR = [0xb46bff, 0x8a3dff, 0xd9a8ff, 0x9a5cff, 0xeed4ff, 0x7030ff], INIS = [.18, 1.05], DIZ = [-.21, .63, .35], SOL = [.21, .63, .35];
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], at = (w, k) => [w.h[0] + w.d[0] * k, w.h[1] + w.d[1] * k, w.h[2] + w.d[2] * k], W = (p, q) => M.pt(M.trs(p.x, p.y, p.z, p.yaw, 0, 0, 1, 1, 1), q);
  const bump = q => q <= 0 || q >= 1 ? 0 : 4 * q * (1 - q), saw = q => q - Math.floor(q);

  // silahın bırakıldığı yer. h: kabza, d: uç yönü, tan: ağzın baktığı yön, hr: sağ elin işi, tut: el kabzada kalır
  const YER = {
    sword: (R, T) => ({ h: [-.52, R - .14, .24], d: [.04, -1, .05], tan: [1, 0, 0], tut: 1, lit: .12 + .5 * bump((T % 3.6) / .9) }),
    great: (R, T) => ({ h: [-.6, R - .2, .24], d: [.05, -1, .05], tan: [1, 0, 0], lit: .12 + .5 * bump((T % 3.6) / .9) }),
    axe: (R, T) => { const c = T % 5.4, q = saw(c / .9), on = T > .3 && c < 2.7; return { h: [-.64, .34 + R * .82, .16], d: [.03, -1, .02], tan: [0, 0, 1], hr: on ? [-.56, .34 + lerp(.34, -.02, smooth(q / .75)), .72] : null, bile: on && q > .12 && q < .68 }; },
    dagger: (R, T) => { const c = T > .6 ? (T - .6) % 4.4 : 9, q = c / 1.5, air = q < 1, a = air ? q * TAU * 3 : 0, y = R - .09; return { h: [-.36, y + (air ? bump(q) * 1.35 : 0), .5], d: [0, -Math.cos(a), Math.sin(a)], tan: [1, 0, 0], hr: air ? [-.36, q < .1 || q > .92 ? y : .78, .42] : null, w2: { h: [.34, y + .03, .56], d: [.08, -1, .1], tan: [1, 0, 0] }, lit: air ? .3 : 0 }; },
    spear: () => ({ h: [-.56, .9, .26], d: [0, 1, 0], tan: [1, 0, 0], tut: 1, lit: .5 }),
    staff: (R, T) => ({ h: [-.54, .76, .34], d: [.02, 1, .02], tan: [1, 0, 0], lit: 0 }),
    broken: (R, T) => ({ h: [-.5, .42 + .05 * Math.sin(T * 1.7), .42], d: [0, 1, 0], tan: [1, 0, 0], lit: .25 }),
    saw: (R, T) => { const s = T > .5 && T % 5 < 2.2 ? Math.sin(T * 15) * .13 : 0; return { h: [-.5 - .12 * s, 1.0 - s, .02 + .35 * s], d: [-.1, -.92, .36], tan: [0, .3, 1] }; },
    scythe: () => ({ h: [-.62, .6, .2], d: [0, 1, 0], tan: [.2, 0, 1], lit: .35 }),
    needle: (R, T) => ({ h: [-.46, 1.02, .36], d: [.1, -1, .06], tan: [1, 0, 0], lit: .2 }),
    bell: (R, T) => ({ h: [-.72 + Math.sin(T * 70) * .014 * Math.exp(-(T % 3.4) * 2.2), R * 1.08, .2], d: [0, -1, 0], tan: [1, 0, 0] }),
    chain: (R, T) => ({ h: [-.5, .48, .3], d: [-.3, -.16 + .01 * Math.sin(T * 1.8), .94], tan: [1, 0, 0] }),
    scissor: (R, T) => { const c = T % 1.2, j = T > .6 ? Math.exp(-c * 9) * .16 : 0; return { h: [-.58, 1.2, .3], d: [j, 1, 0], tan: [1, 0, 0], lit: j * 3 }; },
    crescent: (R, T) => { const a = T * .9, d = [Math.sin(a), .12 * Math.sin(T * 1.3), Math.cos(a)], k = sat(T / 1.2); return { h: [-1.4 - d[0] * R / 2, lerp(.5, 1.05, smooth(k)) + .07 * Math.sin(T * 2), .3 - d[2] * R / 2], d, tan: [0, 1, 0], lit: .55 }; },
    thin: (R, T) => ({ h: [-.5, R - .34, .3], d: [.1, -1, .04], tan: [1, 0, 0], lit: .15 + .5 * bump(T % 2.4 / 2.4) })
  };
  z.yer = e => { const f = YER[e.wpModel] || YER.sword, w = f(e.reach, e.mT || 0); w.d = vnorm(w.d); return w; };

  // oturuşu iskelet pozuna işler
  z.pose = (e, P, hand) => {
    const s = e.sit, b = e.look.bulk || 1, k1 = smooth(s / .5), k2 = smooth((s - .28) / .44), k3 = smooth((s - .76) / .24), w = z.yer(e), d0 = dirYP(P.th, P.fi);
    P.crouch = lerp(P.crouch, .54, k1); P.lean = lerp(P.lean, .24 + .02 * Math.sin(e.clock * 1.4), k1); P.head = lerp(P.head, .22 + .06 * Math.sin(e.clock * .5), k1); P.twist = lerp(P.twist, 0, k1); P.sit = k1; const h0 = hand(P, b);
    const u = sat((s - .28) / .44), blt = e.wpModel === 'axe', kal = e.wpModel === 'staff' ? .5 : (Sahne.T[e.wpModel] || {}).kal || 0, kh = kal ? smooth(u / .6) : k2, yuk = kh * (1 - easeIn((u - .7) / .3)), tut = blt ? .38 * kh : 0; P.wp = { h: mix(h0, w.h, kh), d: vnorm(mix(d0, w.d, kh)), tan: mix([Math.cos(P.th), 0, -Math.sin(P.th)], w.tan, k2), lit: (w.lit || 0) * k3 }; P.wp.h[1] += kal * yuk; if (blt) { P.wp.h[0] += .36 * yuk; P.wp.h[2] += .14 * yuk; } if (kal && e.wpModel !== 'staff') P.lean += .22 * kh * (1 - k3) - .4 * yuk; P.hr = mix(at(P.wp, tut), w.hr || (w.tut ? w.h : DIZ), k3);
    if (w.w2) { P.w2 = { h: mix([-h0[0] + .02, h0[1], h0[2]], w.w2.h, kh), d: vnorm(mix([-d0[0], d0[1], d0[2]], w.w2.d, kh)), tan: w.w2.tan }; P.w2.h[1] += kal * yuk; } if (!e.look.shield) P.hl = w.w2 ? mix(P.w2.h, SOL, k3) : mix(e.two ? at(P.wp, -.28 + (blt ? .94 * kh : 0)) : [.36 * b, .82 - P.crouch * .75, .12], SOL, blt ? smooth((s - .66) / .16) : k2);
  };

  const SES = { sword: ['chop', .7], great: ['slam', .6], axe: ['slam', .7], dagger: ['tick', 1], spear: ['chop', .7], staff: ['asavur', .8], broken: ['cast', .5], saw: ['chop', .7], scythe: ['chop', .7], needle: ['tick', 1], bell: ['can4', .5], chain: ['can2', .4], scissor: ['chop', .7], crescent: ['cast', .6], thin: ['blink', .7] };
  let dal = null, otur = false; z.dalga = () => { if (!dal) return null; if (dal.w !== 'staff') return Sahne.dalga(dal); const q = sat(dal.t / 4.2), g = smooth(dal.t / .2) * (1 - smooth((dal.t - 4.4) / 4.2)) * dal.k; return [dal.x, dal.z, 15.5 * (1 - (1 - q) * (1 - q)), g, dal.t, dal.y, 0, 0, .5, .22, .95, .74, .38, 1]; };
  z.uzak = () => dal && dal.w !== 'staff' ? .24 * Math.min(1, Sahne.dalga(dal)[3]) : 0; // sahne sürerken kamera biraz geri çekilir
  z.nabiz = T => lerp(1, .06 + .94 * Math.pow(.5 + .5 * Math.cos((T - 2.4) * 2.5), 1.4), smooth((T - 1.6) / .8)); // asanın yanıp sönüşü
  // sahnenin ne zaman başladığı, yerdeki ortası ve silahın üst ucu
  const bas = k => k === 'staff' ? INIS[1] : Sahne.T[k] ? Sahne.T[k].bas : 1e9, NOKTA = { staff: [-.54, 0, .34], sword: [-.5, 0, .26], axe: [-.64, 0, .16], broken: [-.5, 0, .42] }, UST = { axe: [-.62, 1.1, .17], spear: [-.56, 2.95, .26], broken: [-.5, 1.1, .42] };
  const basla = (p, k) => { const g = W(p, NOKTA[k] || [0, 0, 0]); dal = { p, w: k, x: g[0], z: g[2], y: p.y, yaw: p.yaw, ust: W(p, UST[k] || [0, 1, 0]), t: 0, k: 1 }; };
  // run: oyun akıyor mu (Kor menüsünde akmaz, parçacık atılmaz)
  z.update = (dt, run) => {
    const p = G.pl; if (!p || G.state !== 'play') { if (p) p.sit = p.bos = 0; dal = null; return; } if (dal) { dal.t += dt; if (!otur || p.wpModel !== dal.w || p.mT < bas(dal.w)) dal.k -= dt / 1.1; if (dal.k <= 0 || (dal.w === 'staff' ? dal.t > 8.7 : Sahne.bitti(dal)) || dal.p !== p || hyp(p.x - dal.x, p.z - dal.z) > 18) dal = null; } const I = G.I || {}, rest = p.act && p.act.type === 'rest';
    const mesgul = p.hold || p.act && !rest || !rest && (p.spd > .15 || I.mag > .15 || I.block || G.lock || G.boss || p.heal > 0 || p.mK !== p.wpModel || G.foes.some(e => e.mode === 'hunt' && dist(e, p) < 24)); p.mK = p.wpModel;
    if (mesgul) p.bos = 0; else if (run) p.bos = (p.bos || 0) + dt; const ister = otur = !!(rest || p.bos > z.SURE), s0 = p.sit || 0; p.sit = ister ? Math.min(1, s0 + dt / 1.7) : Math.max(0, s0 - dt / (p.act ? .15 : .34)); if (!p.sit) { p.mT = 0; return; } if (!ister) return;
    const k = p.wpModel; if (s0 < z.PLANT && p.sit >= z.PLANT) { p.mT = 0; const q = SES[k] || SES.sword, g = W(p, [-.52, 0, .3]); sfx(q[0], p.x, p.z, q[1]); if (run) { G.dust(g[0], p.y, g[2], k === 'axe' || k === 'bell' || k === 'great' ? 16 : 6, 1.6); if (k === 'staff') G.shake = Math.max(G.shake, .16); if (k === 'staff') for (let i = 0; i < 46; i++) { const a = rnd(TAU), v = rnd(1.5, 5); G.bits.push({ x: g[0], y: p.y + rnd(.2, 2), z: g[2], vx: Math.sin(a) * v, vy: rnd(.3, 3), vz: Math.cos(a) * v, l: rnd(.8, 2), s: rnd(.05, .1), red: 0, em: 1, g: .6, tint: MORLAR[i % 6] }); } else if (k !== 'crescent' && k !== 'broken') G.sparks([g[0], p.y + .1, g[2]], 7, { sp: 2.4 }); } }
    if (p.sit < z.PLANT) return; const T0 = p.mT, T = p.mT = T0 + dt, gec = per => Math.floor(T0 / per) !== Math.floor(T / per), an = t => T0 < t && T >= t;
    if (k === 'staff') { if (an(INIS[0])) sfx('asain', p.x, p.z, .7); if (an(INIS[1])) { basla(p, k); sfx('dalga', p.x, p.z, .8); if (run) G.shake = Math.max(G.shake, .1); } } else if (Sahne.T[k]) { if (an(bas(k))) basla(p, k); Sahne.olay(k, p, T0, T, run); } if (!run) return;
    if (k === 'axe') { const w = YER.axe(p.reach, T); if (w.bile && rnd() < dt * 46) { const q = W(p, w.hr); G.sparks(q, 2, { sp: 2.6 }); } if (w.bile && !YER.axe(p.reach, T0).bile) sfx('tick', p.x, p.z, .7); }
    else if (k === 'dagger' && T > 2 && saw((T0 - .6) / 4.4) * 4.4 < 1.5 && saw((T - .6) / 4.4) * 4.4 >= 1.5) { const q = W(p, [-.36, .05, .5]); sfx('tick', p.x, p.z, .8); G.sparks(q, 5, { sp: 2 }); }
    else if (k === 'bell' && gec(6.8)) sfx('can4', p.x, p.z, .3); else if (k === 'scissor' && T > .6 && gec(1.2)) sfx('tick', p.x, p.z, .4);
    else if (k === 'saw' && T % 5 < 2.2 && rnd() < dt * 12) { const q = W(p, [-.6, 0, .42]); G.dust(q[0], p.y, q[2], 2, 1.2); }
  };

  // ── silahın bekleyişi: ışıklar, halkalar, iplikler ──
  const easeIn2 = q => sat(q) ** 1.5;
  // dalganın geçtiği yerden kalkan mor ışık taneleri
  function taneler(inst) { const d = z.dalga(); if (!d || d[3] < .02) return; if (dal.w !== 'staff') return Sahne.yer(dal, inst); for (let i = 0; i < 30; i++) { const a = i * 2.4, r = .8 + 6.4 * Math.sqrt(hash2(i, 4)), q0 = dal.t * .38 + hash2(i, 8), q = saw(q0); if (r > d[2]) continue; const x = d[0] + Math.sin(a) * r, zz = d[1] + Math.cos(a) * r, h = World.hAt(x, zz); if (h < VOID + 1) continue; const g = Math.sin(q * Math.PI) * d[3], y = h + .1 + q * 1.5; if (g < .03) continue; inst(SPH, x, y, zz, .09 * g, .09 * g, .09 * g, { m: 10, e: g, t: MORLAR[i % 6], l: 1 }); R.line(x, y - .05, zz, x, y - .05 - .35 * g, zz, 1.3, MORLAR[i % 6], .6 * g); } for (const [dx, dz] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]]) if (d[2] > 2.6) R.lights.push([d[0] + dx, d[5] + 1.3, d[1] + dz, 5.5, .55 * d[3], MOR]); }
  z.draw = (t, { I: inst, C }) => {
    taneler(inst);
    const p = G.pl, s = p && p.sit || 0, k = p && p.wpModel, sah = Sahne.T[k], once = sah && otur && s > .28 && s < z.PLANT; if (s < z.PLANT && !once || p.gone || p.hold) return; const T = p.mT || 0, R0 = p.reach, w = z.yer(p), on = (k === 'staff' || sah) && otur ? 1 : smooth((s - z.PLANT) / .2), y0 = p.y + .06, L = (q, r, a, c) => R.lights.push([q[0], q[1], q[2], r, a * on, c]), wp = q => W(p, q), tip = wp(at(w, R0)), top = wp(w.h), gr = wp([w.h[0], 0, w.h[2]]);
    const dot = (q, r, c, e = 1) => inst(SPH, q[0], q[1], q[2], r, r, r, { m: 10, e, t: c, l: 1 }), ln = (a, b, wd, c, al) => { if (al > .02) R.line(a[0], a[1], a[2], b[0], b[1], b[2], wd, c, Math.min(1, al * on)); };
    const halka = (c, r, al, col, wd = 1.5, n = 30, a0 = 0, a1 = TAU) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + .8) / n); ln([c[0] + Math.sin(a) * r, y0, c[2] + Math.cos(a) * r], [c[0] + Math.sin(b) * r, y0, c[2] + Math.cos(b) * r], wd, col, al); } }, me = [p.x, y0, p.z];
    if (sah) { const o = { p, w, wp, at, R0, top, tip, gr, y0, inst }; if (once) return Sahne.once(k, o, sat((s - .28) / .44), t); if (otur) Sahne.el(k, o); }
    if (k === 'staff') { // Kâhin: vuruşta mor ışık kubbesi açılır, ışık uçtan aşağı iner, yere değince yer dalgalanır, sonra asa yanıp söner
      const u0 = -.72, u1 = R0 * .88, uc = wp(at(w, u1)), b = z.nabiz(T), q = sat(T / 1.1), bas = lerp(u1, u0, easeIn2((T - INIS[0]) / (INIS[1] - INIS[0]))), yan = T > INIS[0];
      if (q < 1) { const r1 = .3 + 5.6 * easeOut(q), al = Math.pow(1 - q, 1.3); for (const [f, n] of [[.02, 46], [.3, 42], [.56, 36], [.78, 26], [.94, 14]]) { const r = r1 * Math.sqrt(1 - f * f), y = y0 + r1 * f * .8, P = i => [gr[0] + Math.sin(i / n * TAU + f * 3) * r, y, gr[2] + Math.cos(i / n * TAU + f * 3) * r]; for (let i = 0; i < n; i++) ln(P(i), P(i + .72), 3.2 - f, MORLAR[i % 3], al * 1.3); } L([gr[0], p.y + 1.2, gr[2]], 10, 2.6 * al, MOR); }
      for (let i = 0; i < 16; i++) { const s0 = lerp(u0, u1, i / 16), s1 = lerp(u0, u1, (i + 1) / 16), m = (s0 + s1) / 2, d = m - bas; if (!yan || d < 0) continue; const iz = Math.exp(-d * 3.2) * (T < INIS[1] + .5 ? 1 : 0), g = Math.max(iz, b * .9), a = wp(at(w, s0)), c = wp(at(w, s1)), o = wp(at(w, m)), kal = .05 + .045 * g; inst(BOX, o[0], o[1], o[2], kal, (s1 - s0) * 1.02, kal, { m: 10, e: .95 * g, t: iz > .6 ? 0xe2bcff : MOR, l: 1 }); ln(a, c, 1.6 + 2.6 * g, iz > .6 ? 0xe6c8ff : 0xa050ff, .25 + .75 * g); }
      const ug = yan ? b : sat(T / INIS[0]); inst(SPH, uc[0], uc[1], uc[2], .29 + .07 * ug, .29 + .07 * ug, .29 + .07 * ug, { m: 10, e: .22 + .78 * ug, t: ug > .8 ? 0xc890ff : MOR, l: 1 }); L(uc, 5.6, .25 + 1.7 * ug, MOR);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + T * .5, f = .2 + .36 * ug + .05 * Math.sin(T * 6 + i * 2); ln(uc, [uc[0] + Math.sin(a) * f, uc[1] + .6 * f * Math.cos(i * 2.4 + T), uc[2] + Math.cos(a) * f], 1.6, MORLAR[i % 6], .8 * ug); }
      if (yan && T < INIS[1]) { const h = wp(at(w, bas)); dot(h, .24, 0xe6c8ff); L(h, 5, 2, MOR); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + T * 9, f = .14 + .12 * hash2(i, T * 30 | 0); ln(h, [h[0] + Math.sin(a) * f, h[1] + .12 + .25 * hash2(i, 3), h[2] + Math.cos(a) * f], 1.6, MORLAR[i % 6], .9); } }
      if (T >= INIS[1]) L([gr[0], p.y + .3, gr[2]], 5, .2 + .8 * b, MOR);
    } else if (k === 'sword' || k === 'great') { // Sürgün Şövalye: ay ışığı çelikten aşağı akar, yere değince yeminin halkası açılır
      const c = T % 3.6, q = c / .9; if (q < 1) { const a = wp(at(w, lerp(.1, R0, q))); dot(a, .13, C.ice); ln(top, a, 2, C.ice, .6); L(a, 3.2, 1, C.ice); } const r = (c - .9) / 1.5; if (r > 0 && r < 1) { halka(gr, .25 + 1.5 * easeOut(r), 1 - r, C.ice, 1.8, 28); for (const [x, zz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ln(gr, [gr[0] + x * 1.1 * easeOut(r), y0, gr[2] + zz * 1.1 * easeOut(r)], 1.4, C.fog, (1 - r) * .8); } L([top[0], top[1], top[2]], 2.6, .35, C.ice);
    } else if (k === 'axe') { // Cellat: baltasını biler
      if (w.hr && s >= 1) { const q = wp(w.hr); inst(BOX, q[0], q[1], q[2], .1, .2, .08, { m: 9, t: 0x9aa3bb, l: 1, a: p.yaw }); if (w.bile) { L(q, 3.4, 1.1, C.amber); for (let i = 0; i < 5; i++) { const a = p.yaw + (hash2(i, T * 40 | 0) - .5) * 1.6, n = .25 + .3 * hash2(i + 5, T * 40 | 0); ln(q, [q[0] + Math.sin(a) * n, q[1] - .1 - .25 * hash2(i, 2), q[2] + Math.cos(a) * n], 1.8, C.amber, .95); } } }
    } else if (k === 'dagger') { // Haydut: hançeri havada çevirir
      const c = T > .6 ? (T - .6) % 4.4 : 9; if (c < 1.5) { for (let j = 0; j < Math.min(11, c / .016 - 1); j++) { const f = q => wp(at(YER.dagger(R0, T - q), R0 * .9)); ln(f(j * .016), f((j + 1) * .016), 2.8 - j * .2, j < 4 ? C.ice : 0x40f0d0, .95 - j * .075); } L(wp(w.h), 3, .9, 0x6ff4dc); }
    } else if (k === 'spear') { // Nöbetçi: ucundaki ışık etrafı tarar
      if (T < .95) return; const r = 2.6 * sat((T - .95) / 1.2), a = Sahne.aci(T), e = [p.x + Math.sin(a) * r, y0, p.z + Math.cos(a) * r]; dot(tip, .15 + .03 * Math.sin(T * 6), C.amber); halka(me, r, .28, C.amber, 1.2, 34); for (let j = 0; j < 9; j++) { const b = a - j * .075; ln(tip, [p.x + Math.sin(b) * r, y0, p.z + Math.cos(b) * r], 1.7 - j * .1, C.amber, .5 - j * .052); } halka(me, r, .95, C.amber, 2.6, 9, a - .7, a); L([e[0], e[1] + .5, e[2]], 4, 1.3, C.amber); L(tip, 4.5, .8, C.amber);
    } else if (k === 'broken') { // Hiç: kılıcın kayıp yarısı ışıktan geri gelir, sonra yine dağılır
      const c = T % 6.4, n = 7; for (let i = 0; i < n; i++) { const u = R0 + .07 + i * .115, hd = wp(at(w, u)), st = [gr[0] + (hash2(i, 1) - .5) * 2.4, y0 + .05, gr[2] + (hash2(i, 2) - .5) * 2.4], g = smooth((c - i * .22) / 1.5), f = c > 4.7 ? (c - 4.7 - (n - i) * .05) : 0, q = f > 0 ? [hd[0] + (hash2(i, 5) - .5) * f * 1.6, Math.max(y0, hd[1] - 4.5 * f * f), hd[2] + (hash2(i, 6) - .5) * f * 1.6] : mix(st, hd, g), al = f > 0 ? 1 - sat(f / 1.3) : .3 + .7 * g, wd = (.12 - i * .011) * (.4 + .6 * al); inst(BOX, q[0], q[1], q[2], wd, .115 * (.4 + .6 * al), .035, { m: 10, e: .9 * al, t: C.soul, l: 1, a: p.yaw + (1 - g) * 5, b: (1 - g) * 4 + f * 6 }); if (g > .05 && g < .97 && !f) ln(q, mix(q, st, .25), 1.2, C.soul, .5); } const full = c > 3 && c < 4.7; L(wp(at(w, R0 + .4)), 4, full ? 1.3 : .5, C.soul); if (full) ln(wp(at(w, R0)), wp(at(w, R0 + .84)), 3, C.ice, .8 * bump((c - 3) / 1.7));
    } else if (k === 'saw') { for (let i = 0; i < 4; i++) { const c = saw(T * .55 + i * .27), a = wp(at(w, .35 + i * .22)), y = a[1] - c * c * 1.3; if (y > y0) ln([a[0], y + .09, a[2]], [a[0], y, a[2]], 2.2, C.red, .9); else halka([a[0], 0, a[2]], .08 + (c - .7) * .5, .6, C.red, 1.2, 10); } }
    else if (k === 'scythe') { // Ay Orağı: yapraklar ağzın etrafında döner, değen ikiye ayrılır
      const tp = wp(at(w, R0)); for (let i = 0; i < 14; i++) { const a = -T * 1.1 + i / 14 * TAU, r = .75 + .5 * hash2(i, 3), y = .25 + saw(hash2(i, 8) + T * .06) * 2, cut = y > 1.5; for (const q of cut ? [-.06, .06] : [0]) inst(BOX, gr[0] + Math.sin(a) * r + q, p.y + y, gr[2] + Math.cos(a) * r, cut ? .05 : .11, .02, .07, { m: 10, e: .7, t: 0xe9e2ff, l: 1, a: a * 2, b: T * 2 + i, c: T + i }); } L(tp, 4, .9, C.lilac);
    } else if (k === 'needle') { // Dikiş İğnesi: ipliği etrafını diker, sonra söker
      const N = 30, c = T * 5 % (N * 2 + 10), n = c < N ? c : c < N + 10 ? N : N * 2 + 10 - c, P = i => { const a = p.yaw - .9 + i / N * TAU; return [p.x + Math.sin(a) * 1.5, y0 + (i % 2 ? .16 : .01), p.z + Math.cos(a) * 1.5]; }; for (let i = 0; i < Math.floor(n); i++) ln(P(i), P(i + 1), 2, C.red, .95); const e = P(Math.floor(n)), eye = wp(at(w, -.3)); let o = eye; for (let i = 1; i <= 6; i++) { const q = mix(eye, e, i / 6); q[1] -= bump(i / 6) * .35; ln(o, q, 1.5, C.red, .8); o = q; } L(eye, 2.4, .6, C.red);
    } else if (k === 'bell' || k === 'chain') { for (const o of [0, .18, .36]) { const q = (T % 3.4) / 2.2 - o; if (q > 0 && q < 1) halka(gr, .35 + 3 * easeOut(q), (1 - q) * .8, C.amber, 2.2 - o * 2, 36); } L([gr[0], p.y + .7, gr[2]], 3.5, .5 + .9 * Math.exp(-(T % 3.4) * 1.6), C.amber); }
    else if (k === 'scissor') { // Terzinin Makası: yukarıdan inen iplikleri keser
      const n = Math.floor(T / 1.2), c = T % 1.2; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .4, x = gr[0] + Math.sin(a) * .42, zz = gr[2] + Math.cos(a) * .42, cut = T > .6 && i === n % 5, tY = p.y + 4.2, bY = p.y + .9 + .5 * hash2(i, 2), mY = p.y + 2.35; if (cut) { ln([x, tY, zz], [x, mY + c * .9, zz], 1.4, C.red, .8); const f = c * c * 4; ln([x, Math.max(y0, mY - f), zz], [x + c * .3, Math.max(y0, bY - f), zz], 1.4, C.red, .8 * (1 - c / 1.2)); } else ln([x, tY, zz], [x + .03 * Math.sin(T * 2 + i), T > .6 && i === (n + 4) % 5 ? lerp(tY - .9, bY, sat(c)) : bY, zz], 1.4, C.red, .8); } L([gr[0], p.y + 2, gr[2]], 3, .5 + Math.exp(-c * 8), C.red);
    } else if (k === 'crescent') { const c = wp([-1.4, 1.05, .3]); halka(c, 1 + .05 * Math.sin(T * 2), .55, C.ice, 1.8, 34); halka(c, .55, .3, C.fog, 1.2, 20); for (let i = 0; i < 9; i++) { const q = saw(T * .22 + hash2(i, 5)), a = i * 2.4 + T * .4; dot([c[0] + Math.sin(a) * .85, p.y + q * 1.7, c[2] + Math.cos(a) * .85], .055 * Math.sin(q * Math.PI), C.ice); } L([c[0], c[1] + .6, c[2]], 6.5, 1.5, C.ice); }
    else if (k === 'thin') { // Fenersiz: çevredeki ateşböceklerini çağırır, hepsini söndürür
      for (let i = 0; i < 14; i++) { const q = saw(T * .24 + hash2(i, 5)), a = i * 2.4 + q * 2.6, r = 3 * (1 - easeIn(q) * .97), e = 1 - smooth((q - .7) / .3), f = u => [gr[0] + Math.sin(a - u) * (r + u * .3), p.y + lerp(1.5 * hash2(i, 3) + .3, .75, q), gr[2] + Math.cos(a - u) * (r + u * .3)]; dot(f(0), .075 * (.3 + .7 * e) * sat(q * 8), C.amber, .2 + .8 * e); ln(f(0), f(.25), 1.4, e > .4 ? C.amber : 0x3c5cff, .5 * sat(q * 6)); if (i % 5 === 0) L(f(0), 2.4, .8 * e, C.amber); } L(top, 2.6, .5, 0x3c5cff);
    }
  };
  return z;
})();
