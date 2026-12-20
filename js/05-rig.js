'use strict';
// ───────────── iskelet: poz hesaplama, silah modelleri, kesici kenar ─────────────
const Rig = (() => {
  const g = {};
  const REST = { one: [.35, .55, 0], two: [.7, .35, 0], spear: [.15, .25, -.1], bow: [0, 1.2, 0], none: [.3, -1.1, -.1], bell: [-.5, -.5, -.05], great: [-.7, -.55, 0], chain: [-.9, -.4, 0], crescent: [-.6, -.5, 0] };
  const restOf = e => REST[e.wpModel] || (e.two ? REST.two : REST.one);

  // adımın bedene göre yönü: lz ileri(+)/geri(-), lx yan. Bacaklar, gövde eğimi ve pelerin bunu izler
  g.stride = (e, dx, dz) => { const d = hyp(dx, dz); if (d < .004) return; const s = Math.sin(e.yaw), c = Math.cos(e.yaw); e.lx = lerp(e.lx ?? 0, (dx * c - dz * s) / d, .22); e.lz = lerp(e.lz ?? 1, (dx * s + dz * c) / d, .22); };

  // saldırı süresinden açıları çıkar
  g.swing = (m, t, delay, rest) => {
    const w = m.w + (delay || 0), q = { ph: 0, k: 0, th: rest[0], fi: rest[1], ex: rest[2], spin: 0 };
    const arc = m.k === 'arc' || m.k === 'wave'; const a0 = arc ? m.a0 : (m.a || 0), p0 = arc ? (m.p0 ?? .1) : (m.p ?? 0), a1 = arc ? m.a1 : a0, p1 = arc ? (m.p1 ?? -.1) : p0, e0 = arc ? 0 : (m.e0 ?? 0), e1 = arc ? .12 : (m.e1 ?? 0);
    const sp = m.spin ? 1 : 0, A1 = sp ? a1 - TAU : a1;
    if (t < w) { const k = easeOut(t / Math.max(.05, m.w * .8)); q.k = t / w; q.th = lerp(rest[0], a0, k); q.fi = lerp(rest[1], p0, k); q.ex = lerp(rest[2], e0, k); if (t > m.w * .8) { const j = t - m.w * .8; q.th -= Math.sign(a1 - a0) * Math.min(.18, j * .35); } }
    else if (t < w + m.a) { const k = (t - w) / m.a; q.ph = 1; q.k = k; if (sp) { q.spin = k * TAU; q.th = a0; q.fi = lerp(p0, p1, k); } else { const s = smooth(k) * .5 + k * .5; q.th = lerp(a0, a1, s); q.fi = lerp(p0, p1, s); } q.ex = lerp(e0, e1, arc ? k : easeOut(k)); }
    else { const k = (t - w - m.a) / m.r, b = smooth((k - .35) / .65); q.ph = 2; q.k = k; q.th = lerp(sp ? a0 : A1, rest[0], b); q.fi = lerp(p1, rest[1], b); q.ex = lerp(e1, rest[2], b); }
    q.sgn = Math.sign(a1 - a0) || 0; q.vert = Math.abs(p1 - p0) > Math.abs(a1 - a0);
    return q;
  };
  g.total = (m, d) => m.w + (d || 0) + m.a + m.r;

  g.pose = (e, tOver) => { const P = poz(e, tOver); if (e.sit > 0) Mola.pose(e, P, handOf); return P; };
  const poz = (e, tOver) => {
    const a = e.act, t = tOver ?? (a ? a.t : 0), rest = restOf(e), L = e.look;
    const P = { th: rest[0], fi: rest[1], ex: rest[2], twist: 0, lean: .05 + (L.hunch ? .28 : 0), crouch: 0, spin: 0, roll: 0, rd: 0, hl: null, head: 0, sgn: 0, vert: false, bodyY: 0, side: 0, bite: 0, claw: 0, tail: 0, jaw: 0, ph: -1 };
    const br = Math.sin(e.clock * 2.1 + (e.seed || 0)); P.fi += br * .03; P.bodyY = br * .012;
    P.lean += clamp(e.spd || 0, 0, 7) * .035 * (e.lz ?? 1);
    if (e.calm && !(e.f && e.f.suda)) { P.crouch = .42; P.lean = .45; P.head = .5; P.fi = -.9; }
    if (!a) { if (e.block > 0) { P.hl = [.16, 1.12, .48]; P.lean += .06; P.crouch = .06; if (!L.shield) { P.th = 1.1; P.fi = .5; P.ex = -.12; } } return P; }
    if (a.type === 'atk') {
      const m = a.m;
      if (m.k === 'arc' || m.k === 'thrust' || m.k === 'wave') { const q = g.swing(m, t, a.delay, rest); P.th = q.th; P.fi = q.fi; P.ex = q.ex; P.spin = q.spin; P.sgn = q.sgn; P.vert = q.vert; P.ph = q.ph; P.k = q.k; P.twist = clamp(q.th, -1.6, 1.6) * .38; P.lean += q.ph === 0 ? -.08 : q.ph === 1 ? .22 : .12; P.crouch = q.ph === 1 ? .1 : .05; if (m.k === 'thrust') { P.twist = q.ph === 0 ? -.5 * q.k : q.ph === 1 ? .35 : .2; } }
      else {
        const w = m.w + (a.delay || 0), ph = t < w ? 0 : t < w + m.a ? 1 : 2, k = ph === 0 ? t / w : ph === 1 ? (t - w) / m.a : (t - w - m.a) / m.r; P.ph = ph; P.k = k;
        const up = ph === 0 ? easeOut(k * 1.4) : ph === 1 ? 1 - k : 0;
        if (m.k === 'shot') { P.hl = [.12, 1.3, .62]; P.bow = ph === 0 ? easeOut(k) : 0; P.twist = -.5; P.th = .05; P.fi = 0; P.ex = -.25 * P.bow; }
        else if (m.k === 'orb' || m.k === 'fan' || m.k === 'threads' || m.k === 'stitch' || m.k === 'burc' || m.k === 'hayal' || m.k === 'gezegen') { P.fi = lerp(rest[1], 1.35, up); P.ex = .15 * up; P.hl = vlerp([.4, .9, .2], [.5, 1.75, .35], up); P.lean -= .14 * up; P.glow = up; }
        else if (m.k === 'isin') { const u = ph === 2 ? 1 - smooth(k) : easeOut(ph ? 1 : k * 3); P.th = lerp(rest[0], .1, u); P.fi = lerp(rest[1], .42, u); P.ex = lerp(rest[2], ph === 1 ? -.12 : .02, u); P.hl = vlerp([.36, .82, .12], [.1, 1.42, .7], u); P.twist = -.25 * u; P.head = .06 * u; P.glow = ph === 0 ? k : 1 - (ph === 2 ? k : 0); }
        else if (m.k === 'huzme') { const u = ph === 0 ? easeOut(k * 1.5) : ph === 1 ? 1 : 1 - smooth(k); P.th = lerp(rest[0], 0, u); P.fi = lerp(rest[1], ph === 0 ? lerp(1.4, .1, easeIn(k)) : .1, u); P.ex = .1 * u; P.lean += .18 * u; P.crouch = .14 * u; P.glow = u; }
        else if (m.k === 'nova' || m.k === 'toll' || m.k === 'cek' || m.k === 'cagir') { P.fi = ph === 0 ? lerp(rest[1], 1.9, easeOut(k)) : ph === 1 ? lerp(1.9, -1.1, k) : lerp(-1.1, rest[1], smooth(k)); P.crouch = ph ? .3 * (1 - (ph === 2 ? k : 0)) : 0; P.glow = up; }
        else if (m.k === 'leap') { if (ph === 0) { P.crouch = .34 * easeOut(k); P.lean += .25 * k; P.fi = lerp(rest[1], 2.2, k); } else if (ph === 1) { P.fi = lerp(2.2, -.5, easeIn(k)); P.lean += .2; P.pitchB = lerp(-.5, .5, k); } else { P.fi = lerp(-.5, rest[1], smooth(k)); P.crouch = .34 * (1 - k); } }
        else if (m.k === 'dal') { if (ph === 0) { P.crouch = .5 * easeOut(k); P.lean += .3 * k; P.fi = lerp(rest[1], -1, k); } else if (ph === 1) { const u = smooth(sat((k - .74) / .18)); P.fi = lerp(-.7, 2.1, u); P.crouch = .18 + .16 * u; } else { P.fi = lerp(-.9, rest[1], smooth(k)); P.crouch = .3 * (1 - k); P.lean += .25 * (1 - k); } }
        else if (m.k === 'bash') { P.hl = ph === 1 ? [.05, 1.1, .85] : [.15, 1.1, .4]; P.lean += ph === 1 ? .3 : 0; P.twist = ph === 1 ? -.4 : .3; }
        else if (m.k === 'iai') { P.th = ph === 0 ? lerp(rest[0], 2.4, easeOut(k * 2)) : -1.6; P.fi = -.2; P.crouch = ph === 0 ? .3 * easeOut(k * 2) : .15; P.lean += .3; P.twist = ph === 0 ? .7 : -.6; P.glow = ph === 0 ? k : 0; }
        else if (m.k === 'bite') { P.bite = ph === 0 ? -.8 * easeOut(k) : ph === 1 ? lerp(-.8, 1, easeOut(k * 1.6)) : 1 - smooth(k); P.jaw = ph === 0 ? k : ph === 1 ? 1 - easeIn(k) : 0; }
        else if (m.k === 'claw') { P.claw = m.dir; P.ck = ph === 0 ? -easeOut(k) : ph === 1 ? lerp(-1, 1, k) : 1 - smooth(k); P.cl = ph === 2 ? 1 - smooth(k) : 1; }
        else if (m.k === 'tail') { P.spin = ph === 0 ? -.6 * easeOut(k) : ph === 1 ? lerp(-.6, TAU, smooth(k)) : 0; P.tail = ph < 2 ? 1 : 1 - k; }
        else if (m.k === 'dash') { P.crouch = ph === 0 ? .3 * easeOut(k) : 0; P.bite = ph === 1 ? .8 : 0; P.jaw = 1; }
        else if (m.k === 'howl') { P.howl = up; P.jaw = up; }
      }
    } else if (a.type === 'roll') { P.rd = (a.dir ?? e.yaw) - e.yaw; P.roll = easeOut(t / a.T) * .25 + t / a.T * .75; P.crouch = .45 * Math.sin(Math.PI * sat(t / a.T)); }
    else if (a.type === 'cik') { const k = 1 - easeOut(sat(t / a.T)); P.crouch = .4 * k; P.lean = .6 * k; P.head = .5 * k; P.fi = lerp(rest[1], -1.2, k); } // sudan kalkış
    else if (a.type === 'stag') { const k = 1 - t / a.T; P.lean -= .5 * k; P.twist = .5 * k * (a.side || 1); P.crouch = .12; P.fi = -.5; P.head = -.3 * k; }
    else if (a.type === 'broken') { P.crouch = .5; P.lean = .55; P.head = .6; P.fi = -1; P.hl = [.3, .5, .3]; }
    else if (a.type === 'kur') { const k = Math.sin(Math.PI * sat(t / a.T * 1.6)); P.crouch = .3 * k; P.lean += .42 * k; P.head = .5 * k; P.fi = lerp(rest[1], -1.1, k); P.hl = vlerp([.36, .82, .12], [.22, 1.15 + .08 * Math.sin(t * 24), -.28], k); P.twist = .06 * Math.sin(t * 24) * k; }
    else if (a.type === 'heal') { const k = Math.sin(Math.PI * sat(t / a.T)); P.hl = vlerp([.42, .9, .2], [.06, 1.62, .26], sat(k * 1.6)); P.head = -.45 * k; P.lean -= .08; P.drink = k; }
    else if (a.type === 'item') { const k = t / a.T; P.hl = k < .5 ? vlerp([.4, 1, .1], [.35, 1.75, -.3], k * 2) : [.2, 1.3, .7]; P.twist = k < .5 ? .5 : -.4; }
    else if (a.type === 'parry') { P.hl = [lerp(.5, -.1, sat(t / .18)), 1.3, .5]; P.twist = lerp(.4, -.5, sat(t / .18)); if (!L.shield) { P.th = lerp(-1, 1.2, sat(t / .18)); P.fi = .6; } }
    else if (a.type === 'guard') { P.hl = [.16, 1.12, .45]; P.lean -= .2 * (1 - t / a.T); }
    else if (a.type === 'rest') { P.crouch = .52; P.lean = .3; P.head = .3; P.fi = -1.2; }
    else if (a.type === 'held') { const s = t * 21; P.th = .9 + .5 * Math.sin(s); P.fi = 1.1 + .5 * Math.cos(s * .8); P.hl = [.62 + .1 * Math.cos(s), 1.55 + .25 * Math.sin(s * 1.1), .15]; P.head = .25 * Math.sin(s * .7); P.twist = .2 * Math.sin(s * .9); P.lean = 0; }
    else if (a.type === 'usta') { // demirci: atla, kollarını aç, savur, parmak salla
      const k = sat(t / a.T); P.ex = .05;
      if (a.k === 'zip') { const h = t < .3 ? easeOut(t / .3) : 0, q = sat((t - .3) / (a.T - .3)); P.crouch = h * .4 + (q > .92 ? .3 : 0); P.lean += .25; P.th = -.5; P.fi = t < .3 ? -1.2 : 1.2; P.hl = t < .3 ? [.5, .6, -.2] : [.5, 1.75, .2]; }
      else if (a.k === 'kap') { const o = k < .7 ? easeOut(k / .7) : 1 - easeIn((k - .7) / .3); P.th = -.1 - 1.15 * o; P.fi = .05 + .45 * o; P.hl = [.12 + .62 * o, 1.2 + .35 * o, .62 - .4 * o]; P.lean += .22 * (1 - o) - .12 * o; P.crouch = .12 * o; }
      else if (a.k === 'carp') { const s = Math.sin(a.psi), c = Math.cos(a.psi), y = Math.pow(Math.abs(c), 3); P.th = 0; P.fi = a.psi; P.crouch = .42 * y; P.lean = .42 * c; P.hl = [.13, 1.2 - P.crouch * .75 + s * .5, .05 + c * .5]; P.head = -.2 * s; }
      else if (a.k === 'bos') { const q = 1 - smooth(k); P.lean += .55 * q; P.crouch = .22 * q; P.fi = -.5; P.hl = [.2, .8, .45]; P.head = .3 * q; }
      else if (a.k === 'soz') { P.th = .05; P.fi = .12 + .16 * Math.sin(t * 13) * (1 - k); P.ex = .2; P.lean += .1; P.hl = [.42, .95, .05]; P.twist = .25; }
    }
    else if (a.type === 'taunt') { const k = Math.sin(Math.PI * sat(t / a.T)); P.fi = lerp(rest[1], 1.5, k); P.lean -= .2 * k; P.howl = k; P.jaw = k; P.head = -.3 * k; }
    return P;
  };

  const handOf = (P, b) => { const d = dirYP(P.th, P.fi), c = [-.1 * b, 1.2 - P.crouch * .75, .05]; const r = .46 + P.ex; return vadd(c, vmul(d, r)); };
  const rootOf = (e, P) => { if (e.hold) return e.hold; let m = M.trs(e.x, e.y + (e.lift || 0), e.z, e.yaw + P.spin, 0, 0, e.scale, e.scale, e.scale); if (P.roll) m = M.mul(m, M.mul(M.trs(0, .5, 0, P.rd, P.roll * TAU, 0, 1, 1, 1), M.trs(0, -.5, 0, -P.rd, 0, 0, 1, 1, 1))); if (P.pitchB) m = M.mul(m, M.mul(M.trs(0, .8, 0, 0, P.pitchB, 0, 1, 1, 1), M.trs(0, -.8, 0, 0, 0, 0, 1, 1, 1))); return m; };
  g.hand = e => { const P = g.pose(e); return M.pt(rootOf(e, P), handOf(P, e.look.bulk || 1)); };
  // dünya uzayında kesici kenar
  g.blade = (e, t) => {
    const P = g.pose(e, t), m = rootOf(e, P), b = e.look.bulk || 1;
    if (e.look.beast) {
      if (P.claw) { const a = P.ck * 1.15 * P.claw, d = dirYP(a, -.12); return [M.pt(m, vadd([0, .55, .35], vmul(d, .25))), M.pt(m, vadd([0, .55, .35], vmul(d, 1.35)))]; }
      if (P.tail) return [M.pt(m, [0, .6, -.5]), M.pt(m, [0, .5, -1.75])];
      return [M.pt(m, [0, .6, .35]), M.pt(m, [0, .55, .85 + .4 * Math.max(0, P.bite)])];
    }
    if (e.look.crawl) return [M.pt(m, [0, .35, .2]), M.pt(m, [0, .35, .95])];
    if (e.act && e.act.m && e.act.m.k === 'bash') return [M.pt(m, [0, 1, .3]), M.pt(m, [0, 1, 1.05])];
    const h = handOf(P, b), d = dirYP(P.th, P.fi); return [M.pt(m, vadd(h, vmul(d, -.1))), M.pt(m, vadd(h, vmul(d, e.reach)))];
  };

  // ── silah modelleri ──
  function weapon(kind, h, d, tan, reach, E, lit) {
    const B = (a, b, w, dp, lum, mat, red = 0, em = 0) => E(BOX, M.limb(a, b, w, dp), lum, mat, red, em, 'wp'), at = k => vadd(h, vmul(d, k)), s = vnorm(vcross(d, tan)), up = vnorm(vcross(s, d));
    const off = (p, v, k) => vadd(p, vmul(v, k));
    // limb genişliği yukarı vektörüne göre; ince yüzü savrulma yönüne bakan bıçak için iki ince kutu
    const blade = (k0, k1, w, lum = 1) => { B(off(at(k0), up, w * .25), off(at(k1), up, w * .1), w * .8, w * .8, lum, 7, 0, lit); };
    if (kind === 'sword') { B(at(-.14), at(.1), .06, .06, .5, 4); B(off(at(.12), up, -.17), off(at(.12), up, .17), .06, .06, .9, 7); blade(.14, reach, .11); }
    else if (kind === 'great') { B(at(-.3), at(.14), .07, .07, .5, 4); B(off(at(.16), up, -.26), off(at(.16), up, .26), .08, .08, .9, 7); blade(.2, reach, .19); }
    else if (kind === 'broken') { B(at(-.12), at(.1), .06, .06, .5, 4); B(off(at(.12), up, -.15), off(at(.12), up, .15), .06, .06, .8, 7); blade(.14, reach, .12, .85); }
    else if (kind === 'dagger') { B(at(-.1), at(.08), .05, .05, .5, 4); blade(.08, reach, .1); }
    else if (kind === 'axe') { B(at(-.45), at(reach), .07, .07, .6, 4); const c = at(reach * .82); B(off(c, up, .05), off(c, up, .52), .1, .62, .95, 7, 0, lit); B(off(c, up, -.05), off(c, up, -.25), .1, .22, .8, 7); }
    else if (kind === 'spear') { B(at(-.9), at(reach * .84), .055, .055, .6, 4); E(CONE, M.limb(at(reach * .8), at(reach), .17, .17, 'y'), 1, 7, 0, lit, 'wp'); }
    else if (kind === 'staff') { B(at(-.75), at(reach * .75), .06, .06, .6, 4); E(SPH, M.box(...at(reach * .88), .26, .26, .26), 1, 10, 0, .9, 'wp'); B(off(at(reach * .72), up, -.14), off(at(reach), up, -.2), .05, .05, .7, 6); B(off(at(reach * .72), up, .14), off(at(reach), up, .2), .05, .05, .7, 6); }
    else if (kind === 'saw') { B(at(-.14), at(.12), .06, .06, .5, 4); blade(.12, reach, .13, .95); for (let i = 0; i < 4; i++) { const p = at(.25 + i * (reach - .3) / 4); E(CONE, M.limb(off(p, up, .05), off(p, up, .24), .12, .1, 'y'), .95, 6, 0, 0, 'wp'); } }
    else if (kind === 'scythe') { B(at(-.6), at(reach), .06, .06, .6, 4); let p = at(reach); for (let i = 0; i < 4; i++) { const n = vadd(off(p, up, .3), vmul(d, .06 - i * .11)); B(p, n, .13 - i * .025, .07, 1, 7, 0, lit); p = n; } }
    else if (kind === 'needle') { B(at(-.3), at(.1), .05, .05, .9, 7); E(CONE, M.limb(at(.1), at(reach), .09, .09, 'y'), 1, 7, 0, lit, 'wp'); B(off(at(-.3), up, -.08), off(at(-.3), up, .08), .05, .05, .9, 7); }
    else if (kind === 'bell') { B(at(-.5), at(reach * .8), .08, .08, .6, 4); E(CYL, M.limb(at(reach * .62), at(reach * 1.02), .44, .44, 'y'), .9, 7, 0, lit, 'wp'); E(CYL, M.limb(at(reach * .98), at(reach * 1.08), .56, .56, 'y'), 1, 7, 0, 0, 'wp'); }
    else if (kind === 'scissor') { B(at(-.15), at(.15), .06, .06, .6, 4); B(off(at(.15), up, -.05), off(at(reach), up, .09), .09, .06, 1, 7, 0, lit); B(off(at(.15), up, .05), off(at(reach * .96), up, -.09), .09, .06, .95, 7, 0, lit); E(CYL, M.limb(off(at(.3), s, -.05), off(at(.3), s, .05), .14, .14, 'y'), .9, 7, 0, 0, 'wp'); }
    else if (kind === 'crescent') { B(at(-.35), at(.2), .07, .07, .5, 4); for (let i = 0; i < 6; i++) { const f = k => off(at(.2 + k * (reach - .2)), up, Math.sin(k * Math.PI) * -.2 + k * k * .42); B(f(i / 6), f((i + 1) / 6), .17 - Math.abs(i - 2.4) * .025, .07, 1, 7, 0, Math.max(lit, .25)); } }
    else if (kind === 'thin') { B(at(-.24), at(.1), .05, .05, .45, 4); E(CYL, M.limb(at(.1), at(.13), .18, .18, 'y'), .9, 7, 0, 0, 'wp'); const f = k => off(at(.13 + k * (reach - .13)), up, k * k * .2 - k * .07); for (let i = 0; i < 5; i++) B(f(i / 5), f((i + 1) / 5), .085 - i * .009, .05, 1, 7, 0, Math.max(lit, .2)); }
    else if (kind === 'elcan') { B(at(-.12), at(.3), .06, .06, .5, 4); E(FRUS, M.limb(at(.72), at(.28), .34, .34, 'y'), .95, 7, 0, lit, 'wp'); E(CYL, M.limb(at(.68), at(.75), .38, .38, 'y'), 1, 7, 0, lit, 'wp'); }
    else if (kind === 'chain') { // sapı, baklaları ve ucundaki çan; savrulmazken baklalar sarkar
      B(at(-.4), at(.22), .08, .08, .5, 4); const sark = lit > .3 ? 0 : .2, n = 9, f = k => { const p = at(lerp(.22, reach * .84, k)); return [p[0], p[1] - sark * Math.sin(k * Math.PI), p[2]]; }; for (let i = 0; i < n; i++) B(f((i + .08) / n), f((i + .92) / n), i % 2 ? .05 : .09, i % 2 ? .09 : .05, .9, 7, 0, lit * .6);
      E(FRUS, M.limb(at(reach * 1.02), at(reach * .82), .4, .4, 'y'), .95, 7, 0, lit, 'wp'); E(CYL, M.limb(at(reach * .99), at(reach * 1.05), .48, .48, 'y'), 1, 7, 0, lit, 'wp'); }
    else if (kind === 'rasat') { // dürbün asası: ucunda iç içe iki halka ve bir yıldız
      B(at(-.8), at(reach * .8), .065, .065, .6, 4); B(at(reach * .62), at(reach * .78), .1, .1, .95, 7, 0, lit); const c = at(reach * .94), hal = (a, b, r, w) => { for (let i = 0; i < 10; i++) { const f = q => vadd(c, vadd(vmul(a, Math.cos(q) * r), vmul(b, Math.sin(q) * r))); B(f(i / 10 * TAU), f((i + 1) / 10 * TAU), w, w, 1, 6, 0, lit * .7); } }; hal(d, up, .24, .05); hal(d, s, .19, .045); E(SPH, M.box(...c, .16, .16, .16), 1, 10, 0, .9, 'wp'); }
    else if (kind === 'durbun') { const M2 = at(reach * .45); E(CYL, M.limb(at(-.28), M2, .15, .15, 'y'), .9, 7, 0, 0, 'wp'); E(CYL, M.limb(at(reach * .4), at(reach * .88), .2, .2, 'y'), 1, 7, 0, lit, 'wp'); E(CYL, M.limb(at(reach * .86), at(reach * .96), .27, .27, 'y'), 1, 7, 0, lit, 'wp'); E(SPH, M.box(...at(reach * .96), .2, .2, .2), 1, 10, lit > .3 ? .8 : 0, .5 + lit, 'wp'); }
    else if (kind === 'ibre') { B(at(-.5), at(.3), .09, .09, .6, 4); E(CYL, M.limb(off(at(.34), s, -.05), off(at(.34), s, .05), .34, .34, 'y'), 1, 7, 0, lit, 'wp'); B(at(.4), at(reach * .7), .13, .07, 1, 7, 0, lit); const c = at(reach * .74); B(off(c, up, -.2), at(reach), .12, .07, 1, 7, 0, lit); B(off(c, up, .2), at(reach), .12, .07, 1, 7, 0, lit); B(off(c, up, -.2), off(c, up, .2), .1, .07, 1, 7, 0, lit); }
    else if (kind === 'bow') return;
  }

  const ik = (a, c, l, bend) => { const v = vsub(c, a), d = Math.min(vlen(v), l * 1.999), mid = vadd(a, vmul(vnorm(v), d / 2)); return vadd(mid, vmul(bend, Math.sqrt(Math.max(0, l * l - d * d / 4)))); };

  // ── gövdeyi parçalara dök: E(mesh, matris, lum, mat, red, emis, grup) ──
  g.parts = (e, E0, P) => {
    P = P || g.pose(e); const L = e.look, b = L.bulk || 1, root = rootOf(e, P), lm = (L.lum || 1) * (e.flash > 0 ? 1.6 : 1), fl = e.flash > 0 ? .55 : 0;
    const lost = e.lost || {}; const foe = e.foe, eye = foe ? 1 : 0;
    const col = L.col || [], tn = (mat, gr) => mat === 7 ? (gr === 'wp' ? L.wc || 0xe4ecfa : col[0] || 0xa9b8d4) : mat === 8 ? col[1] || 0x8a90aa : mat === 6 ? col[2] || 0xe2dcc2 : mat === 17 ? col[3] || 0xb08a62 : mat === 4 ? 0xa27a54 : mat === 10 ? 0xffb04a : 0xe8eefc;
    const E = (mesh, m, lum, mat, red, em, gr) => { if (lost[gr]) return; let w = null; if (mat === 17) { const d = gr === 'legs' ? [0, -1, -.25] : gr === 'head' ? [0, .15, -1] : [0, -.5, -1]; w = vnorm([root[0] * d[0] + root[1] * d[1] + root[2] * d[2], root[4] * d[0] + root[5] * d[1] + root[6] * d[2], root[8] * d[0] + root[9] * d[1] + root[10] * d[2]]); } E0(mesh, M.mul(root, m), lum * lm, mat, red, Math.max(em, fl * lum), gr, tn(mat, gr), w); };
    if (L.sandik) return sandik(e, P, E, L);
    if (L.beast) return beast(e, P, E, L, eye);
    if (L.crawl) return crawl(e, P, E, L, eye);
    const cr = P.crouch * .75, hip = .84 - cr + P.bodyY, tw = P.twist, ln = P.lean, sn = Math.sin(tw), cs = Math.cos(tw);
    const up = k => [0, hip + k * Math.cos(ln), k * Math.sin(ln) + .0]; // gövde ekseni
    const bodyR = (p, k) => { const o = up(k); return [p[0] * cs + p[2] * sn + o[0], p[1] + o[1], -p[0] * sn + p[2] * cs + o[2]]; };
    const skin = L.naked ? .95 : .72, mt = L.robe ? 8 : L.naked ? 8 : 7, cloth = 8;
    // bacaklar
    const amp = Math.min(1, (e.spd || 0) / 4.5), ph = e.walk || 0, lx = e.lx ?? 0, lz = e.lz ?? 1;
    if (L.robe) { const sw = Math.sin(ph) * amp * .12; E(FRUS, M.trs(-lx * amp * .06, hip * .5 + .06, -.04 - amp * .08 * lz, tw * .4, .1 * amp * lz, sw + .1 * amp * lx, .62 * b, hip + .16, .52 * b), .62, cloth, 0, 0, 'legs'); }
    else for (const s of [-1, 1]) {
      const q = ph + (s > 0 ? Math.PI : 0), air = P.roll ? .5 : 0, f = [s * .14 * b + Math.sin(q) * .26 * amp * lx, .05 + Math.max(0, Math.cos(q)) * .2 * amp + air * .4, Math.sin(q) * .42 * amp * lz + (P.ph === 1 ? (s > 0 ? .3 : -.28) : s * .07)], a = [s * .12 * b, hip, 0], kn = ik(a, f, .45, [s * .15, 0, 1]);
      E(BOX, M.limb(a, kn, .17 * b, .18 * b), .68, L.naked ? 8 : cloth, 0, 0, 'legs'); E(BOX, M.limb(kn, f, .14 * b, .15 * b), .78, mt, 0, 0, 'legs'); E(BOX, M.box(f[0], f[1], f[2] + .07, .13 * b, .1, .28), .7, mt, 0, 0, 'legs');
    }
    // gövde
    E(BOX, M.trs(0, hip + .03, 0, tw * .3, 0, 0, .34 * b, .2, .24 * b), .6, cloth, 0, 0, 'body');
    const mid = up(.3); E(BOX, M.trs(mid[0], mid[1], mid[2], tw, ln, 0, .42 * b, .5, (L.belly ? .5 : .26) * b), .82, mt, 0, 0, 'body');
    if (L.belly) E(SPH, M.box(mid[0], mid[1] - .1, mid[2] + .12, .62 * b, .66, .62 * b), .85, cloth, e.swell ? .7 : .12, e.swell ? .5 : 0, 'body');
    const sh = up(.52); E(BOX, M.trs(sh[0], sh[1], sh[2], tw, ln, 0, .58 * b, .16, .27 * b), .9, mt, 0, 0, 'body');
    if (L.kambur) { const q = bodyR([.06 * b, .04, -.2 * b], .5); E(SPH, M.box(q[0], q[1], q[2], .52 * b, .44, .46 * b), .7, cloth, 0, 0, 'body'); for (const s of [-1, 1]) { const o = [s * .24 * b, hip - .06, .16 * b]; E(FRUS, M.box(o[0], o[1], o[2], .15, .16, .15), .95, 7, 0, 0, 'body'); } }
    if (L.kurma) { const q = bodyR([0, -.02, -.2 * b], .4), k = e.act && e.act.type === 'kur' ? e.act.t * 9 : -(e.kur || 0) * .8 - (e.clock || 0) * .25, d = bodyR([0, -.02, -.5 * b], .4); E(BOX, M.limb(q, d, .07, .07), .9, 7, 0, 0, 'body'); for (const s of [-1, 1]) { const c = Math.cos(k) * .2 * s, v = Math.sin(k) * .2 * s; E(BOX, M.limb(d, [d[0] + c, d[1] + v, d[2] - .02], .12, .06), 1, 7, 0, 0, 'body'); E(SPH, M.box(d[0] + c * 1.35, d[1] + v * 1.35, d[2] - .02, .17, .17, .08), 1, 7, 0, 0, 'body'); } const g = bodyR([0, 0, .16 * b], .36); E(CYL, M.mul(M.trs(g[0], g[1], g[2], tw, 0, 0, 1, 1, 1), M.trs(0, 0, 0, 0, Math.PI / 2, 0, .3, .08, .3)), 1, 10, 0, e.act && e.act.type === 'kur' ? .15 : .7, 'body'); }
    if (L.belt) E(BOX, M.trs(0, hip + .1, .02, tw * .3, 0, 0, .46 * b, .08, .32 * b), .3, 4, 0, 0, 'body');
    if (L.scarf) E(BOX, M.trs(sh[0], sh[1] + .12, sh[2], tw, ln, 0, .3, .12, .3), .5, cloth, .85, 0, 'body');
    if (L.cape) { const c = up(.5), k = Math.min(1, (e.spd || 0) / 5), fl2 = Math.sin(e.clock * 7) * .05 * k, w = .5 * b, p0 = [c[0], c[1], c[2] - .16], bk = Math.max(lz, -.2), p1 = [fl2 - lx * k * .22, c[1] - .55 + k * .12, c[2] - .25 - k * .3 * bk], p2 = [fl2 * 2 - lx * k * .55, Math.max(.1, c[1] - 1.05 + k * .3), c[2] - .3 - k * .72 * bk]; E(BOX, M.limb(p0, p1, w, .04), .5, cloth, L.cape === 2 ? .55 : 0, 0, 'body'); E(BOX, M.limb(p1, p2, w * 1.12, .04), .42, cloth, L.cape === 2 ? .55 : 0, 0, 'body'); }
    // kafa
    const hd = up(.82), hy = P.head + ln * .4, H = (mesh, x, y, z, sx, sy, sz, lum, mat, red = 0, em = 0, rx = 0, rz = 0) => E(mesh, M.mul(M.trs(hd[0], hd[1], hd[2], tw * .5, hy, 0, 1, 1, 1), M.trs(x, y, z, 0, rx, rz, sx, sy, sz)), lum, mat, red, em, 'head');
    const eyes = (y, z, w = .07) => { if (eye) for (const s of [-1, 1]) H(BOX, s * w, y, z, .05, .04, .04, 1, 0, 1, .95); };
    switch (L.head) {
      case 'helm': H(CYL, 0, .02, 0, .27, .32, .29, .95, 7); H(CONE, 0, .24, 0, .28, .16, .28, .95, 7); H(BOX, 0, .03, .14, .2, .035, .03, .02, 0); H(BOX, 0, -.04, .14, .03, .14, .03, .05, 0); eyes(.03, .15); break;
      case 'plume': H(CYL, 0, .02, 0, .27, .32, .29, .95, 7); H(BOX, 0, .03, .14, .2, .035, .03, .02, 0); H(BOX, 0, .28, -.06, .05, .24, .38, .8, 8, .9); eyes(.03, .15); break;
      case 'horned': H(CYL, 0, .02, 0, .28, .34, .3, .9, 7); for (const s of [-1, 1]) { H(CONE, s * .22, .22, 0, .1, .38, .1, .95, 6, 0, 0, 0, -s * .75); } H(BOX, 0, .03, .15, .2, .04, .03, .02, 0); eyes(.03, .16); break;
      case 'sack': H(FRUS, 0, .08, 0, .34, .42, .34, .75, 8); H(BOX, -.06, .05, .15, .05, .05, .03, .02, 0); H(BOX, .06, .05, .15, .05, .05, .03, .02, 0); break;
      case 'hood': H(FRUS, 0, .05, -.02, .34, .38, .36, .68, 8); H(BOX, 0, .0, .13, .17, .2, .06, .03, 0); eyes(.02, .17, .045); break;
      case 'veil': H(FRUS, 0, .05, 0, .34, .5, .34, .85, 8); H(BOX, 0, -.2, .13, .28, .5, .03, .8, 8); H(CONE, 0, .42, 0, .12, .34, .12, .9, 7); eyes(.06, .16, .06); break;
      case 'skull': H(SPH, 0, .05, 0, .27, .3, .3, .95, 6); H(BOX, 0, -.09, .07, .16, .1, .14, .85, 6); for (const s of [-1, 1]) H(BOX, s * .065, .05, .13, .07, .07, .05, .02, 0); eyes(.05, .155, .065); break;
      case 'bare': H(SPH, 0, .05, 0, .27, .33, .29, .95, 8); for (const s of [-1, 1]) H(BOX, s * .06, .06, .135, .045, .04, .03, .02, 0); eyes(.06, .15, .06); break;
      case 'twin': for (const s of [-1, 1]) { H(SPH, s * .2, .03, 0, .27, .3, .29, .95, 6); H(BOX, s * .2, .04, .14, .14, .05, .03, 1, 0, 1, .9); } H(BOX, 0, 0, .1, .1, .04, .04, .4, 8, 1); break;
      case 'mercek': H(FRUS, 0, .05, -.03, .34, .38, .36, .6, 8); H(BOX, 0, 0, .12, .2, .22, .06, .03, 0); H(CYL, .05, .05, .22, .15, .24, .15, 1, 7, 0, 0, Math.PI / 2); H(CYL, .05, .05, .34, .19, .05, .19, 1, 7, 0, 0, Math.PI / 2); H(SPH, .05, .05, .36, .12, .12, .06, 1, 10, .3, 1); H(BOX, 0, .13, 0, .36, .05, .36, .4, 4); break;
      case 'halka': H(FRUS, 0, .05, -.02, .33, .4, .35, .68, 8); H(BOX, 0, 0, .13, .17, .2, .06, .03, 0); eyes(.02, .17, .045); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + (e.clock || 0) * .5, r = .36; H(i % 3 ? BOX : SPH, Math.sin(a) * r, .34 + Math.cos(a) * .06, Math.cos(a) * r - .02, i % 3 ? .1 : .11, i % 3 ? .03 : .11, i % 3 ? .1 : .11, 1, i % 3 ? 7 : 10, 0, i % 3 ? .2 : .9); } break;
      case 'kurma': H(CYL, 0, .03, 0, .3, .34, .3, .95, 7); H(CYL, 0, .22, 0, .36, .05, .36, 1, 7); H(FRUS, 0, .3, 0, .24, .12, .24, .9, 7); H(BOX, 0, .05, .15, .22, .05, .03, .02, 0); H(CYL, 0, -.1, .15, .12, .04, .12, .8, 7, 0, 0, Math.PI / 2); eyes(.05, .16, .06); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; H(BOX, Math.sin(a) * .19, .22, Math.cos(a) * .19, .06, .07, .06, 1, 7); } break;
      case 'kure': { // halkalı küre: yarılınca halkalar çarpılır, içindeki yıldız kızarır
        const t = e.clock || 0, p2 = e.phase2, K = (n, r, w, ax, ay) => { const R = M.mul(M.trs(hd[0], hd[1] + .12, hd[2], tw * .5, hy, 0, 1, 1, 1), M.trs(0, 0, 0, ay, ax, 0, 1, 1, 1)); for (let i = 0; i < n; i++) { const f = q => [Math.sin(q) * r, Math.cos(q) * r, 0]; E(BOX, M.mul(R, M.limb(f(i / n * TAU), f((i + 1) / n * TAU), w, w)), 1, 7, 0, .12, 'head'); } };
        H(CYL, 0, -.12, 0, .2, .16, .2, .8, 7); H(FRUS, 0, -.2, 0, .44, .14, .44, .6, 8); K(14, .36, .05, 0, t * .5); K(14, .31, .045, 1.57 + (p2 ? .5 : 0), t * .5); K(12, .26, .04, .9, -t * .8); H(SPH, 0, .12, 0, .26, .26, .26, 1, 10, p2 ? 1 : .15, 1); if (eye) for (const s of [-1, 1]) H(BOX, s * .07, .13, .12, .05, .05, .05, 1, 0, 1, 1); for (let i = 0; i < 3; i++) { const a = t * (1.2 - i * .3) + i * 2.1, r = .36 - i * .05; H(SPH, Math.sin(a) * r, .12 + Math.sin(a + i) * .1, Math.cos(a) * r, .08, .08, .08, 1, 10, 0, .9); } break; }
      case 'bell': H(CYL, 0, .12, 0, .42, .42, .42, .95, 7); H(CYL, 0, -.08, 0, .54, .08, .54, 1, 7); H(SPH, 0, .34, 0, .24, .16, .24, .9, 7); H(BOX, 0, .02, .2, .05, .26, .05, .02, 0); if (e.phase2) H(BOX, .06, .12, .2, .05, .4, .05, 1, 0, 1, .9, 0, .3); else eyes(-.02, .235, .1); break;
      case 'blind': H(SPH, 0, .04, 0, .27, .36, .29, 1, 8); H(BOX, 0, .07, .02, .3, .09, .31, .3, 8, .9); H(FRUS, 0, .2, -.05, .34, .26, .36, .45, 8); for (let i = 0; i < 5; i++) H(BOX, (i - 2) * .07, .42, -.06, .015, .34, .015, 1, 7, 0, 0, 0, -(i - 2) * .22); break;
      case 'moon': H(CYL, 0, .02, 0, .26, .34, .28, 1, 7); H(BOX, 0, .03, .14, .18, .04, .03, 1, 0, 1, 1); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i * .42 + .2, c = (i + 1) * .42 + .2, r = .4; const p = q => [s * Math.sin(q) * r, .28 + r - Math.cos(q) * r, 0]; const A0 = p(a), A1 = p(c); E(BOX, M.mul(M.trs(hd[0], hd[1], hd[2], tw * .5, hy, 0, 1, 1, 1), M.limb(A0, A1, .1 - i * .018, .06)), 1, 7, 0, .35, 'head'); } break;
    }
    // kollar
    const d = dirYP(P.th, P.fi), hr = P.hr || handOf(P, b); const tan = P.vert ? [0, P.sgn >= 0 && P.ph >= 0 ? -1 : -1, .01] : [Math.cos(P.th) * (P.sgn || 1), 0, -Math.sin(P.th) * (P.sgn || 1)];
    const sR = bodyR([-.3 * b, 0, 0], .5), sL = bodyR([.3 * b, 0, 0], .5);
    const arm = (s, h, gr, side) => { const el = ik(s, h, .37, vnorm([side * .6, -.8, -.25])); E(BOX, M.limb(s, el, .14 * b, .14 * b), .8, mt, 0, 0, gr); E(BOX, M.limb(el, h, .11 * b, .11 * b), .88, L.naked ? 8 : mt, 0, 0, gr); E(SPH, M.box(h[0], h[1], h[2], .13, .13, .13), skin, 8, 0, 0, gr); E(SPH, M.box(s[0], s[1], s[2], .2 * b, .2 * b, .2 * b), .9, mt, 0, 0, gr); };
    arm(sR, hr, 'aR', -1);
    let hl = P.hl; if (!hl) { if (e.two && !lost.aR) hl = vadd(hr, vmul(d, e.wpModel === 'staff' ? .25 : -.28)); else if (e.dual) hl = [-hr[0] + .02, hr[1], hr[2]]; else if (L.shield) hl = [lerp(.34, .52, P.sit || 0), lerp(1.02 - cr, .42, P.sit || 0), lerp(.26, .2, P.sit || 0)]; else hl = [.36 * b, .82 - cr, .12 + Math.sin(ph) * .16 * amp]; }
    arm(sL, hl, 'aL', 1);
    if (L.arms4) for (const s of [-1, 1]) { const a0 = bodyR([s * .28 * b, -.16, -.06], .42), t = e.clock * 1.7 + s, a2 = [s * (.62 + .1 * Math.sin(t)) * b, 1.0 - cr + .16 * Math.sin(t * 1.3), .38 + .08 * Math.cos(t)]; const el = ik(a0, a2, .4, vnorm([s, -.4, -.4])); E(BOX, M.limb(a0, el, .09 * b, .09 * b), .75, 8, 0, 0, 'body'); E(BOX, M.limb(el, a2, .07 * b, .07 * b), .85, 8, 0, 0, 'body'); if (L.head === 'blind') E(BOX, M.limb(a2, vadd(a2, [s * .1, .42, .1]), .03, .03), 1, 7, 0, 0, 'body'); }
    if (P.drink) E(CYL, M.box(hl[0], hl[1] + .06, hl[2], .11, .2, .11), 1, 10, 0, .95, 'aL');
    if (L.shield && !lost.aL) { const f = P.hl ? .12 : .06; E(BOX, M.trs(hl[0], hl[1], hl[2] + f, P.hl ? .1 : .9, 0, 0, .52, .72, .07), .85, 7, 0, 0, 'aL'); E(SPH, M.trs(hl[0] + (P.hl ? 0 : .04), hl[1], hl[2] + f + .04, 0, 0, 0, .17, .17, .12), 1, 7, 0, 0, 'aL'); E(BOX, M.trs(hl[0], hl[1], hl[2] + f + .045, P.hl ? .1 : .9, 0, 0, .05, .6, .03), .4, 0, .8, 0, 'aL'); }
    if (e.wpModel === 'bow') { const k = P.bow || 0, c = hl; let p = null; for (let i = -3; i <= 3; i++) { const q = [c[0], c[1] + i * .19, c[2] + .1 - i * i * .025 - k * Math.abs(i) * .02]; if (p) E(BOX, M.limb(p, q, .05, .05), .8, 4, 0, 0, 'aL'); p = q; } const s0 = [c[0], c[1] + .57, c[2] - .12], s1 = [c[0], c[1] - .57, c[2] - .12], sm = [c[0], c[1], c[2] - .12 - k * .4]; E(BOX, M.limb(s0, sm, .015, .015), .9, 0, 0, 0, 'aL'); E(BOX, M.limb(sm, s1, .015, .015), .9, 0, 0, 0, 'aL'); if (k > .1) E(BOX, M.limb(sm, [c[0], c[1], c[2] + .35], .035, .035), 1, 0, k > .85 ? 1 : 0, k > .85 ? 1 : .3, 'aL'); }
    else if (e.wpModel !== 'none' && !lost.aR) { const lit = P.ph === 1 ? .55 : (P.glow || 0) * .6; if (P.wp) { for (const w of [P.wp, P.w2]) if (w) weapon(L.wk || e.wpModel, w.h, w.d, w.tan, e.reach, E, w.lit || 0); } else weapon(L.wk || e.wpModel, hr, d, tan, e.reach, E, lit); if (e.dual && !P.wp) { const d2 = [-d[0], d[1], d[2]], t2 = [-tan[0], tan[1], tan[2]]; weapon(e.wpModel, hl, d2, t2, e.reach, E, lit); } }
    if (!foe && !e.npc) E(SPH, M.box(.2 * b, hip + .02, .14, .1, .12, .1), 1, 10, 0, .9, 'body'); // belindeki köz
  };

  function beast(e, P, E, L, eye) {
    const ph = e.walk || 0, amp = Math.min(1, (e.spd || 0) / 5), bob = Math.abs(Math.sin(ph)) * .08 * amp, cr = P.crouch * .6 + (P.bite < 0 ? -P.bite * .16 : 0), z = P.bite * .22, hw = P.howl || 0;
    const hp = [0, .78 + bob - cr * .5, -.5 + z * .4], ch = [0, .82 + bob - cr + hw * .12, .38 + z], nk = [0, .98 + bob - cr + hw * .35, .66 + z], hd = [0, nk[1] + .04 + hw * .3, nk[2] + .26 - hw * .1], tip = [0, hd[1] - .05 + hw * .34, hd[2] + .36 - hw * .12];
    E(BOX, M.limb(hp, ch, .34, .38), .75, 17, 0, 0, 'body'); E(BOX, M.limb([0, ch[1] - .02, ch[2] - .3], [0, ch[1], ch[2] + .1], .44, .5), .85, 17, 0, 0, 'body');
    for (let i = 0; i < 5; i++) { const p = vlerp(hp, ch, i / 4); E(CONE, M.trs(p[0], p[1] + .26, p[2], 0, -.4, 0, .09, .22 + (L.big ? .14 : 0), .09), .95, 6, 0, 0, 'body'); if (i) for (const s of [-1, 1]) E(BOX, M.trs(s * .18, p[1], p[2], 0, 0, s * .3, .05, .36, .07), 1, 6, 0, 0, 'body'); }
    E(BOX, M.limb(ch, nk, .3, .34), .8, 17, 0, 0, 'head'); E(BOX, M.limb(vadd(hd, [0, 0, -.16]), vadd(hd, [0, 0, .12]), .27, .28), .95, 6, 0, 0, 'head'); E(BOX, M.limb(vadd(hd, [0, .03, .08]), vadd(tip, [0, .04, 0]), .16, .13), 1, 6, 0, 0, 'head');
    const j = P.jaw + (L.gape || 0); E(BOX, M.limb(vadd(hd, [0, -.09, .05]), vadd(tip, [0, -.1 - j * .24, -.04]), .13, .07), .9, 6, .3, 0, 'head');
    if (L.gape) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const k = i / 4, u = vlerp(vadd(hd, [s * .07, -.05, .12]), vadd(tip, [s * .06, -.03, -.01]), k), w = vlerp(vadd(hd, [s * .055, -.07 - j * .06, .12]), vadd(tip, [s * .05, -.07 - j * .24, -.06]), k), q = i === 3 ? .1 : .055; E(CONE, M.trs(u[0], u[1] - q * .4, u[2], 0, Math.PI, 0, .03, q, .03), 2, 6, 0, 0, 'head'); E(CONE, M.trs(w[0], w[1] + q * .4, w[2], 0, 0, 0, .028, q, .028), 2, 6, 0, 0, 'head'); }
    for (const s of [-1, 1]) { E(BOX, L.gape ? M.trs(s * .105, hd[1] + .075, hd[2] + .1, 0, 0, s * .5, .05, .022, .05) : M.box(s * .1, hd[1] + .08, hd[2] + .1, .06, .05, .05), 1, 0, 1, 1, 'head'); E(CONE, M.trs(s * .11, hd[1] + .26, hd[2] - .1, 0, -.5, -s * .2, .1, L.big ? .5 : .24, .1), .9, 6, 0, 0, 'head'); }
    if (L.big && !L.noArc) for (let i = 0; i < 5; i++) { const a = -1 + i * .5, c = a + .5, f = q => [Math.sin(q) * .42, ch[1] + .42 + Math.cos(q) * .42, ch[2] - .1]; E(BOX, M.limb(f(a), f(c), .09, .06), 1, 7, 0, .8, 'body'); }
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([s, f], i) => {
      const q = ph + (i === 0 || i === 3 ? 0 : Math.PI) + (f < 0 ? .5 : 0), a = f > 0 ? [s * .2, ch[1] - .1, ch[2]] : [s * .17, hp[1] - .05, hp[2]]; let ft = [s * .22, .04 + Math.max(0, Math.cos(q)) * .24 * amp, a[2] + Math.sin(q) * .42 * amp + (f > 0 ? .05 : -.02)];
      if (f > 0 && P.claw && s === P.claw) { const t = P.ck * 1.15 * P.claw, d = dirYP(t, -.1); ft = vlerp(ft, vadd([0, .55, .35], vmul(d, 1.3)), P.cl); }
      if (P.pitchB) ft = vadd(ft, [0, .2, f * .25]);
      const kn = ik(a, ft, .44, [0, 0, f > 0 ? -1 : 1]); E(BOX, M.limb(a, kn, .15, .17), .8, 17, 0, 0, 'legs'); E(BOX, M.limb(kn, ft, .09, .1), .9, 6, 0, 0, 'legs'); E(BOX, M.box(ft[0], ft[1], ft[2] + .07, .13, .08, .2), .95, 6, 0, 0, 'legs');
    });
    let t = hp, w = .13; const sw = Math.sin(e.clock * 5) * .12; for (let i = 0; i < 4; i++) { const n = [t[0] + sw * (i + 1) * .4, t[1] + (P.tail ? -.05 : .1 - i * .07), t[2] - (P.tail ? .36 : .25)]; E(BOX, M.limb(t, n, w, w), .9, 17, 0, 0, 'body'); t = n; w *= .74; }
  }
  // sandık: uyuyan düşmanla gerçeği aynı parçalardan kurulur, aradaki tek fark nefes
  function sandik(e, P, E, L) {
    const awake = e.foe && !e.calm, br = e.foe && e.calm ? Math.max(0, Math.sin(e.clock * 1.5)) : 0, ph = e.walk || 0, amp = Math.min(1, (e.spd || 0) / 4), up = awake ? .46 + Math.abs(Math.sin(ph)) * .07 * amp - P.crouch * .4 : 0, z = awake ? P.bite * .26 : 0, tl = awake ? -.1 - P.bite * .22 + (P.howl || 0) * -.3 : 0;
    const jw = awake ? .28 + Math.max(P.jaw, P.howl || 0) * .75 + Math.sin(e.clock * 3) * .05 : br * .075, B = M.mul(M.trs(0, up, z, 0, 0, 0, 1, 1, 1), M.trs(0, 0, 0, 0, tl, 0, 1, 1, 1)), K = (mesh, m, lum, mat, red = 0, em = 0, gr = 'body') => E(mesh, M.mul(B, m), lum, mat, red, em, gr);
    K(BOX, M.box(0, .27, 0, 1.02, .46, .62), .74, 4); for (const y of [.07, .47]) K(BOX, M.box(0, y, 0, 1.07, .07, .67), .8, 7); for (const x of [-.46, 0, .46]) { K(BOX, M.box(x, .27, .32, .1, .46, .05), .85, 7); K(BOX, M.box(x, .27, -.32, .1, .46, .05), .85, 7); }
    if (e.open) { K(BOX, M.box(0, .5, 0, .9, .04, .5), .03, 0); return; }
    const H = M.mul(M.trs(0, .5, -.3, 0, 0, 0, 1, 1, 1), M.trs(0, 0, 0, 0, -jw, 0, 1, 1, 1)), T = (mesh, m, lum, mat, red = 0, em = 0) => K(mesh, M.mul(H, m), lum, mat, red, em, 'head');
    T(BOX, M.box(0, .09, .3, 1.02, .18, .62), .8, 4); T(BOX, M.box(0, .22, .3, .94, .1, .44), .86, 4); for (const x of [-.46, 0, .46]) { T(BOX, M.box(x, .1, .3, .1, .21, .66), .9, 7); T(BOX, M.box(x, .24, .3, .1, .09, .48), .9, 7); } T(BOX, M.box(0, .04, .64, .2, .22, .06), 1, 7); T(BOX, M.box(0, .02, .675, .05, .09, .02), .02, 0);
    if (!e.foe) return; if (!awake) { if (br > .35) K(BOX, M.box(0, .515, .3, .86, .02, .02), .5, 14, 1, .35 * br); return; }
    K(BOX, M.box(0, .48, 0, .9, .05, .5), .12, 8, .7); for (let i = 0; i < 7; i++) { const x = -.42 + i * .14, q = i % 2 ? .15 : .22; K(CONE, M.trs(x, .5 + q / 2, .29, 0, 0, 0, .1, q, .09), 1, 6, 0, 0, 'head'); T(CONE, M.trs(x + .07 * (i < 6 ? 1 : 0), -q / 2, .59, 0, Math.PI, 0, .1, q, .09), 1, 6); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K(CONE, M.trs(s * .48, .58, -.12 + i * .17, 0, 0, 0, .08, .16, .08), 1, 6, 0, 0, 'head');
    for (const s of [-1, 1]) T(BOX, M.box(s * .2, -.035, .42, .1, .05, .1), 1, 0, 1, 1);
    const tg = .35 + .5 * Math.max(0, P.bite) + .12 * Math.sin(e.clock * 4); let a = [0, .52, .05]; for (let i = 1; i < 5; i++) { const k = i / 4, b = [Math.sin(e.clock * 3 + i) * .06 * i, .54 + Math.sin(k * 2.6) * .1 - k * k * .22 * (1 - Math.max(0, P.bite)), .05 + k * (tg + .3)]; K(BOX, M.limb(a, b, .26 - i * .035, .07), .9, 8, .75, 0, 'head'); a = b; }
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([s, f], i) => { const q = ph + (i === 0 || i === 3 ? 0 : Math.PI), A = M.pt(B, [s * .38, .08, f * .2]), ft = [s * .62, .03 + Math.max(0, Math.cos(q)) * .2 * amp + (P.pitchB ? .25 : 0), f * .36 + z * .4 + Math.sin(q) * .34 * amp], kn = ik(A, ft, .42, [s * .75, .55, 0]); E(BOX, M.limb(A, kn, .11, .11), .9, 6, 0, 0, 'legs'); E(BOX, M.limb(kn, ft, .08, .08), .95, 6, 0, 0, 'legs'); E(CONE, M.trs(ft[0], ft[1] + .02, ft[2] + .08, 0, Math.PI / 2, 0, .09, .2, .07), 1, 6, 0, 0, 'legs'); });
  }
  function crawl(e, P, E, L, eye) {
    const k = Math.sin(e.walk || 0), z = P.bite * .3; E(BOX, M.trs(0, .26, -.05 + z * .5, k * .12, -1.2, 0, .5, .6, .28), .8, 8, 0, 0, 'body'); E(BOX, M.trs(0, .16, -.42, 0, 0, 0, .38, .16, .24), .5, 8, 1, 0, 'body');
    E(SPH, M.box(0, .42, .42 + z, .28, .3, .3), .95, 6, 0, 0, 'head'); for (const s of [-1, 1]) { E(BOX, M.box(s * .07, .44, .57 + z, .05, .05, .04), 1, 0, 1, 1, 'head'); const f = [s * .36, .05, .5 + s * k * .22 + z], a = [s * .26, .34, .16 + z * .5], el = ik(a, f, .3, [s * .7, .7, 0]); E(BOX, M.limb(a, el, .11, .11), .8, 8, 0, 0, 'aR'); E(BOX, M.limb(el, f, .09, .09), .9, 8, 0, 0, 'aR'); }
  }
  g.rootOf = rootOf; g.handOf = handOf; g.weapon = weapon;
  return g;
})();
