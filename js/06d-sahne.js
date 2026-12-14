'use strict';
// ───────────── sahne: on iki saniye duran karakterin silahına özel büyük gösterisi (Kâhin'inki 06c-mola.js içinde) ─────────────
const Sahne = (() => {
  // tur: yeryüzü sahnesinin shader'daki numarası, bas: silah yere değdikten kaç sn sonra, yari ve hiz: nereye kadar ve kaç sn'de yayılır, dur ve son: ne zaman, ne sürede söner, kal: silahın vurmadan önce kalktığı boy
  const z = { T: {
    sword: { tur: 1, bas: .95, yari: 8.7, hiz: 1.7, dur: 6.6, son: 2.6, lo: [.2, .42, .95], hi: [.74, .9, 1], kal: .5 },
    axe: { tur: 2, bas: .02, yari: 13, hiz: .85, dur: 6.2, son: 3, lo: [1, .26, .05], hi: [1, .8, .34], kal: .58 },
    dagger: { tur: 3, bas: .02, yari: 8.5, hiz: .8, dur: 4.6, son: 2.6, lo: [.08, .6, .54], hi: [.45, 1, .9], kal: .5 },
    spear: { tur: 4, bas: .95, yari: 14, hiz: 1.2, dur: 6.8, son: 2.6, lo: [1, .58, .16], hi: [1, .88, .52], kal: .4 },
    broken: { tur: 5, bas: .15, yari: 14, hiz: 1.5, dur: 7, son: 2.6, lo: [.18, .72, .56], hi: [.74, 1, .9], kal: 0, an: 2.85 }
  } };
  const BUZ = [0xdfe8ff, 0x8fb8ff, 0xb9d4ff], KOR = [0xffb04a, 0xff6a20, 0xffd890], TRK = [0x40f0d0, 0xa8fff0, 0x1f9c8c], ALT = [0xffc45a, 0xff9a30, 0xffe6a8], RUH = [0x9fe8d0, 0x5fd0b0, 0xe0fff4], SAG = [.7071, 0, -.7071];
  const fr = x => x - Math.floor(x), h11 = p => { p = fr(p * .1031); p *= p + 33.33; p *= p + p; return fr(p); }, tepe = q => q <= 0 || q >= 1 ? 0 : 4 * q * (1 - q), us = (q, k) => sat(q) ** k, mix = vlerp;
  const ln = (a, b, w, c, al) => { if (al > .02) R.line(a[0], a[1], a[2], b[0], b[1], b[2], w, c, Math.min(1, al)); };
  const halka = (c, r, al, col, w = 1.6, n = 32, a0 = 0) => { if (al > .02) for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, b = a + .78 / n * TAU; ln([c[0] + Math.sin(a) * r, c[1], c[2] + Math.cos(a) * r], [c[0] + Math.sin(b) * r, c[1], c[2] + Math.cos(b) * r], w, col, al); } };
  const zemin = (x, zz, y, f = 1.3) => { const h = World.hAt(x, zz); return Math.abs(h - y) < f && !World.solid(x, zz) ? h : null; };
  const isik = (x, y, zz, r, g, c) => { if (g > .02) R.lights.push([x, y, zz, r, g, c]); };
  const yildiz = (c, r0, r1, al, col, n, w = 2.6, yuk = .5) => { if (al > .02) for (let i = 0; i < n; i++) { const a = i / n * TAU + hash2(i, 3) * .3, f = .6 + .7 * hash2(i, 7), v = [Math.sin(a), yuk * (hash2(i, 11) - .1), Math.cos(a)]; ln(vadd(c, vmul(v, r0 * f)), vadd(c, vmul(v, r1 * f)), w, col[i % col.length], al); } };
  // ışıktan beden ve ışıktan silah: op yoğunluk. Gövdeler kimliklerinde yoğunluklarını taşır, hücreleri ona göre seyrelir
  const ton = (c, k) => Math.min(255, (c >> 16) * k) << 16 | Math.min(255, (c >> 8 & 255) * k) << 8 | Math.min(255, (c & 255) * k), DOKU = { 4: .8, 6: .95, 7: 1, 8: .68, 17: .7 };
  const parca = (mesh, m, lum, mat, op, em, tint, fl) => { const q = mat === 10 ? 7 : mat, c = ton(tint, DOKU[q] || 1); R.inst(mesh, m, lum, q, 0, em, .441 + .032 * Math.min(1, op), c); if (R.sk) R.sk.part(mesh, m, q, c, 0, fl); };
  const hayal = (e, op, em, tint, P, kay) => {
    if (op < .03) return; let i = 0;
    Rig.parts(e, (m, mt, l, mat, r, em0, g, t0, fl) => { const wp = g === 'wp'; parca(m, kay ? kay(i++, mt) : mt, l, mat, op * (wp ? 1.35 : 1), Math.min(1, em * (wp ? 1.25 : 1)), wp ? ton(tint, 1.25) : tint, fl); }, P);
  };
  const kisi = (x, y, zz, yaw, wpModel, reach, look, o) => ({ x, y, z: zz, yaw, scale: 1, clock: 0, spd: 0, walk: 0, act: null, lost: {}, look, wpModel, reach, trail: [], npc: 1, ...o });
  const silah = (kind, K, h, d, tan, reach, op, em, tint) => { if (op > .03) Rig.weapon(kind, h, d, tan, reach, (m, mt, l, mat) => parca(m, K ? M.mul(K, mt) : mt, l, mat, op, em, tint), 0); };
  // silah boyunca yanan parçalar. f(m) → 0..1
  const boy = (o, u0, u1, n, kal, c0, c1, f) => {
    for (let i = 0; i < n; i++) {
      const s0 = lerp(u0, u1, i / n), s1 = lerp(u0, u1, (i + 1) / n), g = f((s0 + s1) / 2); if (g < .04) continue;
      const a = o.wp(o.at(o.w, s0)), b = o.wp(o.at(o.w, s1)), c = mix(a, b, .5), k = kal * (.8 + .6 * Math.min(g, 1));
      o.inst(BOX, c[0], c[1], c[2], k, (s1 - s0) * 1.02, k, { m: 10, e: Math.min(1, g), t: g > .85 ? c1 : c0, l: 1, a: o.p.yaw }); ln(a, b, 1.4 + 2.4 * g, g > .8 ? c1 : c0, .2 + .8 * g);
    }
  };
  const nabiz = (T, t0, hiz) => lerp(1, .1 + .9 * Math.pow(.5 + .5 * Math.cos((T - t0 - .8) * hiz), 1.4), smooth((T - t0) / .8));

  // ── yeryüzü sahnesinin sayıları ──
  z.aci = T => .95 * T + 5 * (1 - Math.exp(-T / 2.1)); // Nöbetçi'nin ışığı: önce hızlı döner, sonra yavaşlar
  const bileme = T => { const c = T % 5.4; return T < .3 ? 9 : c < 2.7 ? c % .9 : c - 1.8; }; // son bileyiden beri geçen sn
  z.dalga = d => {
    const c = z.T[d.w], t = d.t, T = t + c.bas, q = sat((t - (c.an || 0)) / c.hiz), g = smooth(t / .2) * (1 - smooth((t - c.dur) / c.son)) * d.k;
    const x = d.w === 'axe' ? bileme(T) * 7 - .6 : d.w === 'spear' ? z.aci(T) % TAU : c.an || 0;
    return [d.x, d.z, c.yari * (1 - (1 - q) * (1 - q)), g * (d.w === 'sword' ? 1 + .6 * tepe((t - 3.2) / 1.1) : 1), t, d.y, c.tur, x, ...c.lo, ...c.hi];
  };
  z.bitti = d => d.t > z.T[d.w].dur + z.T[d.w].son + .1;

  const SOV = { head: 'helm', cape: 1, bulk: 1.05 }, NOB = { head: 'plume', bulk: 1, shield: 1 }, HAY = { head: 'hood', bulk: .88, scarf: 1 };
  // gökten inen ay ışığı
  const huzme = (x, y, zz, op, t, inst) => {
    if (op < .03) return; inst(CYL, x, y + 8, zz, .95, 16, .95, { m: 18, l: .3 * op, e: .75, t: BUZ[1] }); inst(CYL, x, y + 8, zz, .34, 16, .34, { m: 18, l: .72 * op, e: 1, t: BUZ[0] });
    for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .12 + .55 * hash2(i, 2), h = 9 * (1 - fr(t * (.5 + .5 * hash2(i, 6)) + hash2(i, 9))), X = x + Math.sin(a) * r, Z = zz + Math.cos(a) * r; ln([X, y + h, Z], [X, y + h + .5 + .7 * hash2(i, 4), Z], 1.8, BUZ[i % 3], .9 * op); }
    isik(x, y + 2.2, zz, 7, 1.7 * op, BUZ[1]);
  };
  // zincir baklası: biri önden halka, öteki yandan çubuk
  const bakla = (a, b, yan, c, al) => { const v = vsub(b, a), m = mix(a, b, .5); if (yan) { ln(mix(a, b, -.22), mix(a, b, 1.22), 3.2, c, al); return; } const n = vnorm(vcross(v, [.522, .674, .522])), P = q => vadd(m, vadd(vmul(v, .74 * Math.cos(q)), vmul(n, .085 * Math.sin(q)))); for (let i = 0; i < 8; i++) ln(P(i / 8 * TAU), P((i + 1) / 8 * TAU), 2, c, al); };
  // kutunun kameradan görünen kenarları
  const KAM = [.522, .674, .522], kenar = (m, c, w, al) => { if (al < .03) return; const E = [0, 1, 2].map(k => [m[k] / 2, m[k + 4] / 2, m[k + 8] / 2]), O = [m[3], m[7], m[11]], s = E.map(v => vdot(v, KAM) > 0 ? 1 : -1), kose = (a, b, d) => vadd(O, vadd(vmul(E[0], a), vadd(vmul(E[1], b), vmul(E[2], d)))); for (const [k, i, j] of [[0, 1, 2], [1, 0, 2], [2, 0, 1]]) for (const p of [1, -1]) for (const q of [1, -1]) { if (p !== s[i] && q !== s[j]) continue; const v = [0, 0, 0]; v[i] = p; v[j] = q; v[k] = -1; const a = kose(...v); v[k] = 1; ln(a, kose(...v), p === s[i] && q === s[j] ? w * .7 : w, c, p === s[i] && q === s[j] ? al * .6 : al); } };
  // dev balta: sapının ucundan döner, ağzı yere iner
  const devBalta = (x, y, zz, fi, op) => {
    const S = 3.1, K = M.mul(M.trs(x - SAG[0] * S * 1.2, y + S * .42, zz - SAG[2] * S * 1.2, Math.atan2(SAG[0], SAG[2]), 0, 0, 1, 1, 1), M.mul(M.trs(0, 0, 0, 0, -fi, 0, 1, 1, 1), M.trs(0, 0, 0, 0, 0, 0, S, S, S)));
    silah('axe', K, [0, 0, 0], [0, 0, 1], [0, -1, 0], 1.5, op, .95, KOR[0]);
  };

  // ── yere bağlı olanlar: karakter kalksa da sönerek biter. d: sahne, g: güç, t: yaş ──
  const YER = {
    // ay mührü: hayalet şövalyeler çember olur, diz çöker, kılıçlarını saplar; ışıkları ortada toplanır
    sword(d, g, t, inst) {
      huzme(d.x, d.y + 1.2, d.z, g * (1 + .5 * tepe((t - 3.2) / 1.1)) * (1 - .5 * smooth((t - 4.4) / 2)), t, inst);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU + .39, x = d.x + Math.sin(a) * 5.95, zz = d.z + Math.cos(a) * 5.95, y = zemin(x, zz, d.y), t0 = .7 + i * .05, op = g * smooth((t - t0) / .6), q = t - t0 - 1.55; if (y === null || op < .03) continue;
        hayal(kisi(x, y, zz, a + Math.PI, 'sword', 1.35, SOV, { sit: sat((t - t0 - .47) / 1.5), clock: t + i, mT: Math.max(0, q) }), op * .95, 1, BUZ[2]);
        if (q > 0 && q < .9) halka([x, y + .06, zz], .2 + 1.4 * easeOut(q / .9), (1 - q / .9) * g, BUZ[0], 2, 20);
        if (q > 0 && q < .95) { const k = us(q / .85, 1.6), P = f => { const r = 5.6 * (1 - sat(f)); return [d.x + Math.sin(a) * r, d.y + .1, d.z + Math.cos(a) * r]; }; for (let j = 0; j < 5; j++) ln(P(k - j * .05), P(k - (j + 1) * .05), 4 - j * .6, BUZ[j ? 2 : 0], g * (1 - j * .18)); }
      }
      const b = (t - 3.25) / .9; if (b > 0 && b < 1) { const c = [d.x, d.y + .12, d.z]; halka(c, 8.4 * easeOut(b), (1 - b) * g, BUZ[0], 3.2, 56); halka(c, 6.2 * easeOut(b), (1 - b) * g * .7, BUZ[1], 2, 44); yildiz([d.x, d.y + .6, d.z], .3 + 2 * b, .8 + 3.6 * easeOut(b), (1 - b) * g, BUZ, 18); isik(d.x, d.y + 1.4, d.z, 11, 2.6 * (1 - b) * g, BUZ[0]); }
      for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 7.6 * Math.sqrt(hash2(i, 4)), q = fr(t * (.13 + .08 * hash2(i, 5)) + hash2(i, 8)), w = Math.sin(t * .9 + i) * .2, x = d.x + Math.sin(a) * r + w, zz = d.z + Math.cos(a) * r, y = d.y + 4.6 * (1 - q), e = Math.sqrt(tepe(q)) * g * (.6 + .4 * Math.sin(t * 5 + i * 2)); if (e > .05) { inst(SPH, x, y, zz, .06 * e, .06 * e, .06 * e, { m: 10, e, t: BUZ[i % 3], l: 1 }); ln([x, y, zz], [x - w * .2, y + .28, zz], 1.1, BUZ[1], .5 * e); } }
      for (const [x, zz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) isik(d.x + x, d.y + 1.4, d.z + zz, 5.5, .5 * g * smooth((t - .4) / .8), BUZ[1]);
    },
    // kor çatlakları: taş fırlar, çatlaktan zincirler çıkıp baltayı tutar, sonra kopup kora döner
    axe(d, g, t, inst) {
      if (t < .9) devBalta(d.x, d.y, d.z, 0, (1 - smooth((t - .12) / .7)) * .85 * d.k);
      if (t < .7) { const q = t / .7; yildiz([d.x, d.y + .15, d.z], .4 + 3 * q, 1 + 5.5 * easeOut(q), (1 - q) * d.k, KOR, 26, 3.4, .35); halka([d.x, d.y + .1, d.z], .4 + 7 * easeOut(q), (1 - q) * d.k, KOR[2], 3, 48); isik(d.x, d.y + 1, d.z, 12, 3.4 * (1 - q), KOR[0]); }
      if (t < 1.8) for (let i = 0; i < 30; i++) { const a = i * 2.4 + hash2(i, 1), v = 1.2 + 4.2 * hash2(i, 2), vy = 2.6 + 4.6 * hash2(i, 3), y = vy * t - 5.2 * t * t, b = .07 + .17 * hash2(i, 5); if (y < 0) continue; inst(BOX, d.x + Math.sin(a) * (.3 + v * t), d.y + y + b / 2, d.z + Math.cos(a) * (.3 + v * t), b, b * .7, b * .85, { m: i % 4 ? 1 : 10, e: i % 4 ? 0 : 1, t: i % 4 ? 0x9aa0b8 : KOR[1], l: .9, a: a + t * 5, b: t * (4 + i % 5) }); }
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU + .5 + .4 * (hash2(i, 21) - .5), r = 2.7 + hash2(i, 22), x = d.x + Math.sin(a) * r, zz = d.z + Math.cos(a) * r, y = zemin(x, zz, d.y), t0 = .5 + i * .07, n = 12; if (y === null || t < t0 || t > 5.4) continue;
        const u = easeOut((t - t0) / .32), kop = Math.max(t - 3.5 - i * .13, d.k < 1 ? (1 - d.k) * 1.1 - i * .02 : -9), P = k => { const q = mix([x, y, zz], d.ust, k), s = tepe(k) * (.1 * (1 - u) + (kop > 0 ? 0 : .03 * Math.sin(t * 34 + i * 2))); return [q[0] + s, q[1] + s - tepe(k) * .16, q[2] - s]; };
        for (let j = 0; j < n; j++) {
          const k = j / n * u, f = kop - (n - j) * .035, al = f > 0 ? 1 - f / .55 : 1; if (al <= 0) continue; const p0 = P(k), p1 = P(k + u * .8 / n), s = Math.max(Math.exp(-k * 2.6) * (.55 + .45 * Math.sin(t * 6 + i - k * 7)), f > 0 ? 1 : 0, Math.exp(-(t - t0) * 2.2));
          if (f > 0) for (const q of [p0, p1]) { q[1] = Math.max(d.y + .04, q[1] - 4.5 * f * f); q[0] += (hash2(i * 20 + j, 1) - .5) * f; q[2] += (hash2(i * 20 + j, 2) - .5) * f; }
          bakla(p0, p1, j % 2, s > .75 ? KOR[2] : s > .4 ? KOR[0] : 0xc3cbe0, al * Math.min(1, u * 1.2));
        }
        const b = smooth((t - t0 + .1) / .2) * (1 - smooth(kop / .8)); for (let j = 0; j < 4; j++) { const q = fr(t * 1.7 + j * .25), X = Math.sin(j * 2 + t * 5), Z = Math.cos(j * 2); ln([x + X * .12, y + q * .7, zz + Z * .12], [x + X * .16, y + q * .7 + .25, zz + Z * .16], 2.2, KOR[j % 3], (1 - q) * b); }
      }
      const F = z.dalga(d)[2]; for (let i = 0; i < 54; i++) { const a = i * 2.4, r = .5 + 7.6 * Math.sqrt(hash2(i, 4)), q = fr(t * (.3 + .25 * hash2(i, 5)) + hash2(i, 8)), w = Math.sin(t * 2.2 + i) * .22 * q, x = d.x + Math.sin(a) * r + w, zz = d.z + Math.cos(a) * r, h = r > F ? null : zemin(x, zz, d.y, 3), e = Math.sin(q * Math.PI) * g; if (h === null || e < .05) continue; const y = h + .05 + q * 2.6; inst(SPH, x, y, zz, .07 * e, .07 * e, .07 * e, { m: 10, e, t: KOR[i % 3], l: 1 }); ln([x, y, zz], [x - w * .3, y - .3 * e, zz], 1.4, KOR[1], .8 * e); }
      const b = .7 + .3 * Math.sin(t * 7) + .9 * Math.exp(-bileme(t) * 3); for (const [x, zz] of [[2.8, 0], [-2.8, 0], [0, 2.8], [0, -2.8]]) isik(d.x + x, d.y + .9, d.z + zz, 5.5, .62 * b * g * smooth(t / .4), KOR[1]);
    },
    // gölge havuzu: hançer havadayken gölgeler biçer, yere inince hepsi saplanır. Kesiklerin yeri shader'dakiyle aynı hesap
    dagger(d, g, t, inst) {
      for (let n = 0; n < 12; n++) {
        const q = t - .7 - n * .115; if (q < 0 || q > 1) continue; const cx = d.x + (h11(n * 3.1 + 1.7) - .5) * 7.5, cz = d.z + (h11(n * 5.3 + 2.9) - .5) * 7.5, an = h11(n * 7.7 + .3) * TAU, L = 1.5 + 1.4 * h11(n * 2.3 + 6.1), v = [Math.sin(an), Math.cos(an)], k = lerp(-L, L, Math.min(1, q / .09)), eg = (hash2(n, 3) - .5) * 1.1, P = s => [cx + v[0] * s, d.y + .95 + eg * s / L * .6, cz + v[1] * s];
        for (let j = 0; j < 8; j++) { const a = lerp(-L, k, j / 8), b = lerp(-L, k, (j + 1) / 8); const w = 1 - Math.abs(a / L); ln(P(a), P(b), 1.6 + 6 * w, TRK[0], Math.exp(-q * 4.5) * g); ln(P(a), P(b), .8 + 2 * w, 0xeafffb, Math.exp(-q * 7) * g * 1.3); }
        const x = cx + v[0] * k, zz = cz + v[1] * k, y = zemin(x, zz, d.y, 3), m = WEAPONS.hancer.light[n % WEAPONS.hancer.light.length]; if (y !== null && q < .75) hayal(kisi(x, y, zz, an, 'dagger', .78, HAY, { dual: 1, spd: 6, walk: n * 1.7, clock: t, act: { type: 'atk', m, t: m.w + m.a * Math.min(.99, q / .16), delay: 0 } }), .85 * Math.exp(-q * 3) * g, .95, TRK[0]);
        if (q < .3) isik(cx, d.y + 1, cz, 5, 1.5 * (1 - q / .3) * g, TRK[0]);
      }
      for (let i = 0; i < 8; i++) { // ışıktan hançerler: döner, hepsi birden yere iner
        const dus = sat((t - 2.06 - i * .018) / .11), op = smooth((t - .8 - i * .05) / .25) * (1 - smooth((t - 3.6 - i * .09) / .8)) * g; if (op < .03) continue; const a = i / 8 * TAU + 2.6 * Math.min(t, 2.06), r = lerp(2.1, 2.9, dus), v = [Math.sin(a), 0, Math.cos(a)], x = d.x + v[0] * r, zz = d.z + v[2] * r, y = zemin(x, zz, d.y, 3) ?? d.y, h = [x, lerp(d.y + 1.75 + .1 * Math.sin(t * 5 + i), y + .72, us(dus, 1.4)), zz], q = t - 2.17 - i * .018;
        silah('dagger', null, h, vnorm(mix([v[0], .1, v[2]], [v[0] * .35, -1, v[2] * .35], smooth(dus))), [v[2], 0, -v[0]], .78, op, 1, TRK[1]); if (dus > 0 && dus < 1) ln(h, vadd(h, [0, 1.3, 0]), 3, TRK[1], g);
        if (q > 0 && q < .6) { halka([x, y + .06, zz], .1 + easeOut(q / .6), (1 - q / .6) * g, TRK[0], 2, 16); if (q < .2) yildiz([x, y + .1, zz], .1, .7, g * (1 - q * 5), TRK, 7); }
      }
      const b = (t - 2.08) / .7; if (b > 0 && b < 1) { const c = [d.x, d.y + .1, d.z]; halka(c, 7.5 * easeOut(b), (1 - b) * g, TRK[1], 3, 52); halka(c, 5.6 * easeOut(b), (1 - b) * g * .6, TRK[0], 2, 40); isik(d.x, d.y + 1.2, d.z, 10, 2.2 * (1 - b) * g, TRK[0]); }
      for (let i = 0; i < 34; i++) { const a = i * 2.4 + t * .3, r = .8 + 6.2 * Math.sqrt(hash2(i, 4)), q = fr(t * (.28 + .2 * hash2(i, 5)) + hash2(i, 8)), e = Math.sin(q * Math.PI) * g * smooth((t * 9 - r) / 2), y = d.y + q * 1.7; if (e < .05) continue; let p0 = null; for (let j = 0; j < 4; j++) { const w = j * .9 + t * 2 + i, n = [d.x + Math.sin(a) * r + Math.sin(w) * .14, y + j * .17, d.z + Math.cos(a) * r + Math.cos(w * .8) * .14]; if (p0) ln(p0, n, 2.2 - j * .4, j > 2 ? TRK[2] : 0x2b7d78, e * .75); p0 = n; } }
      isik(d.x, d.y + .6, d.z, 5, .5 * g, TRK[0]);
    },
    // fener: ışık yeri süpürür, arkada artık olmayan kapı doğrulur
    spear(d, g, t, inst) {
      const a = z.aci(t + .95), tip = d.ust, dogus = sat((t - .7) / 1.6), S = .74, kx = d.x - SAG[0] * 3.5, kz = d.z + SAG[2] * 3.5, op = .66 * Math.min(1, g * 1.4) * smooth((t - .7) / .4), ac = smooth((t - 2.5) / 1.5) * (1 - smooth((t - 5.6) / .7));
      const K = M.trs(kx, d.y - 4.8 * (1 - easeOut(dogus)) - 4.8 * us((t - 6.7) / 2.2, 2) + (dogus < 1 && dogus > 0 ? .04 * Math.sin(t * 50) : 0), kz, Math.PI / 4, 0, 0, S, S, S);
      if (op > .03) {
        const B = (mesh, x, y, zz, sx, sy, sz, em = .75, c = 0, o2 = op, tint = ALT[0]) => { const m = M.mul(K, M.trs(x, y, zz, 0, 0, c, sx, sy, sz)), tas = em < 1 && mesh === BOX; R.inst(mesh, m, o2, 18, 0, em, tas ? .045 : 0, tint); if (tas && m[7] + sy * S / 2 > d.y) kenar(m, ALT[2], 1.5, .8 * op); };
        for (const s of [-1, 1]) { B(BOX, s * 2.25, 2.1, 0, .85, 4.2, .85); B(BOX, s * 2.25, .18, 0, 1.15, .36, 1.15); B(BOX, s * 2.25, 4.3, 0, 1.1, .26, 1.1); B(CONE, s * 2.25, 5.05, 0, 1.15, 1.25, 1.15, 1); B(SPH, s * 2.25, 5.8, 0, .24, .24, .24, 2.6); for (const h of [1.1, 2, 2.9]) B(BOX, s * 2.25, h, .45, .5, .07, .05, 1.7); }
        for (let i = 0; i < 9; i++) { const q = (i + .5) / 9 * Math.PI; B(BOX, Math.cos(q) * 1.95, 2.5 + Math.sin(q) * 1.45, 0, .66, .42, .6, .9, q + Math.PI / 2); } B(BOX, 0, 4.3, 0, 3.5, .5, .6); for (let i = -2; i <= 2; i++) B(BOX, i * .72, 4.75, 0, .4, .42, .6);
        const y = ac * 2.9; for (let i = -3; i <= 3; i++) { const h = 2.45 + Math.sqrt(1 - (i * .48 / 1.75) ** 2) * 1.25, b = y + .1; if (b < h) { B(BOX, i * .48, (b + h) / 2, 0, .1, h - b, .1, 1.3); B(CONE, i * .48, b - .08, 0, .18, .26, .18, 1.5, Math.PI); } } for (const h of [.6, 1.3, 2, 2.7]) if (h + y < 3.2) B(BOX, 0, h + y, 0, 3.3, .09, .09, 1.2);
        if (ac > .05) { // kapı açılınca içinden ışık taşar
          B(BOX, 0, 1.45, -.1, 3.2, 2.9, .04, 1.2, 0, .2 * ac * g, ALT[2]); for (let i = 0; i < 13; i++) { const u = (i / 12 - .5) * 2, p0 = M.pt(K, [u * 1.5, .1 + 2.6 * hash2(i, 6) * (1 - u * u), .1]), p1 = [kx + u * SAG[0] * 2 + 3.2, d.y + .08, kz + u * SAG[2] * 2 + 3.2], s = fr(t * .5 + hash2(i, 2)); ln(p0, mix(p0, p1, .9), 1.3, ALT[2], .34 * ac * g); ln(mix(p0, p1, s * .9), mix(p0, p1, s * .9 + .1), 2.4, ALT[2], .9 * ac * g * Math.sin(s * Math.PI)); }
          const q = M.pt(K, [0, 1.6, 1]); isik(q[0], q[1], q[2], 9, 2 * ac * g, ALT[0]);
        }
        for (const s of [-1, 1]) { const x = kx + SAG[0] * s * 2.65 + .4, zz = kz + SAG[2] * s * 2.65 + .4, y = zemin(x, zz, d.y, 3), n = smooth((t - 1.9) / .7) * (1 - smooth((t - 6.2) / 1.2)); if (y === null || n < .03) continue; const e = kisi(x, y, zz, Math.PI / 4, 'spear', 2.15, NOB, { clock: t + s }), P = Rig.pose(e), sel = smooth((t - 2.5) / .5) * (1 - smooth((t - 5.4) / .6)); P.fi = 1.45; P.th = .1; P.ex = -.16; P.head = .3 * sel; P.lean += .1 * sel; hayal(e, .66 * n * g, .9, ALT[0], P); }
      }
      const uz = Math.min(11, z.dalga(d)[2]); for (const [yon, g2] of [[0, 1], [Math.PI, .4]]) for (let j = 0; j < 12; j++) { const b = a + yon - (j - 2) * .03, r = 2 + (uz - 2) * hash2(j, 5), e = [d.x + Math.sin(b) * r, d.y + .06, d.z + Math.cos(b) * r]; ln(tip, e, 2 - j * .08, j < 5 ? ALT[2] : ALT[0], (.62 - j * .035) * g * g2 * d.k ** 3); }
      for (const [r, q] of [[3, 1.3], [6.5, 1.5], [10, 1.2]]) isik(d.x + Math.sin(a) * r, d.y + 1, d.z + Math.cos(a) * r, 5, uz > r - 1 ? q * g : 0, ALT[0]);
      const iz = b => ((a - b) % TAU + TAU) % TAU; // ışık buradan geçeli ne kadar döndü
      for (let i = 0; i < 40; i++) { const b = i / 40 * TAU, da = iz(b), q = Math.exp(-da * 1.5) + .45 * Math.exp(-((da + Math.PI) % TAU) * 1.8), h = .26 + 1.15 * q + .07 * Math.sin(t * 11 + i * 3), x = d.x + Math.sin(b) * 3.05, zz = d.z + Math.cos(b) * 3.05, w = .07 * Math.sin(t * 9 + i * 2), s = g * smooth((t - .15) / .5); ln([x, d.y + .05, zz], [x + w * .5, d.y + .05 + h * .55, zz], 3.6, ALT[q > .4 ? 2 : 0], (.7 + q) * s); ln([x + w * .5, d.y + .05 + h * .55, zz], [x + w, d.y + .05 + h, zz], 2, ALT[1], (.5 + .8 * q) * s); }
      for (let i = 0; i < 34; i++) { const b = i * 2.4, r = 1 + 6.5 * Math.sqrt(hash2(i, 4)), q = fr(t * (.2 + .15 * hash2(i, 5)) + hash2(i, 8)), e = Math.sin(q * Math.PI) * g * (.35 + Math.exp(-iz(b) * 1.3)); if (e < .05) continue; inst(SPH, d.x + Math.sin(b) * r, d.y + .1 + q * 2.2, d.z + Math.cos(b) * r, .06 * e, .06 * e, .06 * e, { m: 10, e: Math.min(1, e), t: ALT[i % 3], l: 1 }); }
      if (t < .8) { const q = t / .8; yildiz(tip, .2 + .5 * q, .6 + 3.4 * easeOut(q), (1 - q) * d.k, ALT, 20, 3, 1.4); halka([d.x, d.y + .1, d.z], .3 + 9 * easeOut(q), (1 - q) * d.k, ALT[2], 3, 54); isik(tip[0], tip[1], tip[2], 13, 3 * (1 - q), ALT[0]); }
    },
    // eski hâli: ışık kırıkları içeri akar, kılıç tamamlanınca cam gibi saçılır, arkasında bir zamanlar olduğu kişi durur
    broken(d, g, t, inst) {
      const e = z.T.broken.an, M0 = d.ust;
      if (t < e + .1) for (let i = 0; i < 64; i++) {
        const ti = .55 + (e - .5) * hash2(i, 31), r0 = 3.6 + 5 * hash2(i, 33), h0 = .1 + 2.6 * hash2(i, 34), P = q => { const k = us(q, 1.8), a = i * 2.4 + k * 2.3, r = r0 * (1 - k); return [d.x + Math.sin(a) * r, lerp(d.y + h0, M0[1], k), d.z + Math.cos(a) * r]; }, q = (t - ti + 1.25) / 1.25; if (q <= 0 || q >= 1) continue;
        const p = P(q), al = smooth(q * 4) * g, b = .05 + .08 * hash2(i, 35); inst(BOX, p[0], p[1], p[2], b, b * 1.7, .03, { m: 10, e: al, t: RUH[i % 3], l: 1, a: t * 7 + i, b: t * 5 + i }); let o = p; for (let j = 1; j < 5; j++) { const n = P(Math.max(0, q - j * .035)); ln(o, n, 2.6 - j * .5, RUH[j < 2 ? 2 : 0], al * (1 - j * .2)); o = n; }
      }
      if (t < e) { isik(M0[0], M0[1], M0[2], 5, 1.4 * smooth((t - .3) / 1.6), RUH[0]); for (let j = 0; j < 3; j++) { const q = fr(t * .62 + j / 3); halka([d.x, d.y + .07, d.z], 7.5 * (1 - us(q, .8)), Math.sin(q * Math.PI) * .8 * g, RUH[j % 2], 1.8, 46, t); } }
      const f = t - e, F = z.dalga(d)[2], b = f / .85; if (f <= 0) return;
      if (b < 1) { yildiz(M0, .3 + 2.2 * b, .9 + 5.2 * easeOut(b), (1 - b) * d.k, RUH, 30, 3.2, 1.2); halka([d.x, d.y + .1, d.z], .3 + 11 * easeOut(b), (1 - b) * d.k, RUH[2], 3.2, 60); const s = .5 + 4.6 * easeOut(b); inst(SPH, M0[0], M0[1], M0[2], s, s, s, { m: 18, l: .5 * (1 - b) * d.k, e: .9, t: RUH[0] }); isik(M0[0], M0[1] + .5, M0[2], 13, 3.6 * (1 - b) * d.k, RUH[2]); }
      for (let i = 0; i < 62; i++) { // havada asılı cam tozu
        const a = i * 2.4, r = .7 + 8 * Math.sqrt(hash2(i, 4)), q = fr(f * (.16 + .12 * hash2(i, 5)) + .5 * hash2(i, 8)), x = d.x + Math.sin(a) * r, zz = d.z + Math.cos(a) * r, h = r > F ? null : zemin(x, zz, d.y, 3), s = Math.sin(q * Math.PI) * g; if (h === null || s < .05) continue;
        const p = Math.pow(.5 + .5 * Math.sin(t * 5 + i * 1.9), 3), b = .06 + .1 * hash2(i, 9), c = [x, h + .1 + q * 2.1, zz]; inst(BOX, c[0], c[1], c[2], b * s, b * 1.6 * s, .025, { m: 10, e: s * (.35 + .65 * p), t: p > .6 ? RUH[2] : RUH[i % 2], l: 1, a: t * 1.5 + i, b: t * 1.1 + i * 2 }); if (p > .7) { const w = .22 * p * s; ln(vadd(c, [-w, 0, w]), vadd(c, [w, 0, -w]), 1.3, RUH[2], s); ln(vadd(c, [0, -w, 0]), vadd(c, [0, w, 0]), 1.3, RUH[2], s); }
      }
      const n = smooth((f - .12) / .45), dag = f - 2.6, sx = d.p.x - SAG[0] * 1.55, sz = d.p.z + SAG[2] * 1.55; if (n > .03 && dag < 1.7) {
        const E = kisi(sx, d.y, sz, Math.PI / 4 - .15, 'sword', 1.5, { head: 'helm', cape: 1, bulk: 1.12, shield: 1 }, { scale: 1.45, clock: t }), P = Rig.pose(E), k = smooth((f - .5) / .7), y = dag > 0 ? 1 - smooth(dag / 1.6) : 1; P.fi = lerp(P.fi, 1.42, k); P.th = lerp(P.th, .1, k); P.ex = .12 * k; P.lean -= .08 * k; P.head = -.22 * k;
        hayal(E, .78 * n * y * Math.min(1, g * 1.1), .95, RUH[0], P, dag > 0 ? (i, m) => { const q = m.slice(), v = [hash2(i, 41) - .5, .25 + hash2(i, 42), hash2(i, 43) - .5]; q[3] += v[0] * dag * 2.4; q[7] += v[1] * dag * dag * 1.5; q[11] += v[2] * dag * 2.4; return M.mul(q, M.trs(0, 0, 0, dag * 2 * v[0], dag * 3 * v[2], 0, 1, 1, 1)); } : null); isik(sx, d.y + 2, sz, 6, 1.5 * n * y * g, RUH[0]);
      }
      for (const [x, zz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) isik(d.x + x, d.y + 1.2, d.z + zz, 5, .5 * g * (.7 + .3 * Math.sin(t * 3 + x)), RUH[0]);
    }
  };
  z.yer = (d, inst) => YER[d.w](d, Math.min(1, z.dalga(d)[3]), d.t, inst);

  // ── silah yere değmeden önce. u: 0 → 1 kalkış ve iniş ──
  z.once = (k, o, u, t) => {
    const g = smooth(u / .5), P = Rig.pose(o.p), w = P.wp, root = Rig.rootOf(o.p, P), W = q => M.pt(root, q), top = W(w.h), at = s => W(vadd(w.h, vmul(w.d, s))), y0 = o.y0;
    if (k === 'sword') { huzme(top[0], top[1], top[2], g, t, o.inst); ln(top, at(o.R0), 2.6, BUZ[0], g * .7); for (let i = 0; i < 10; i++) { const q = fr(t * 1.6 + i * .1), a = i * 2.4, v = [Math.sin(a), .9, Math.cos(a)]; ln(vadd(top, vmul(v, 1 - q)), vadd(top, vmul(v, .76 * (1 - q))), 1.6, BUZ[i % 3], g * q); } }
    else if (k === 'axe') { devBalta(o.gr[0], o.p.y, o.gr[2], 1.75 * (1 - easeIn((u - .62) / .38)), .85 * g); const c = at(o.R0 * .82); for (let i = 0; i < 16; i++) { const q = fr(t * 1.4 + i / 16), a = i * 2.4 + q * 3, r = 1.5 * (1 - q), n = [c[0] + Math.sin(a) * r, c[1] - .5 * (1 - q), c[2] + Math.cos(a) * r]; ln(n, mix(n, c, .22), 2, KOR[i % 3], g * q); } isik(c[0], c[1], c[2], 5, 1.4 * g, KOR[0]); }
    else if (k === 'dagger') { for (const q of [w, P.w2]) if (q) { const a = W(vadd(q.h, vmul(q.d, .1))), b = W(vadd(q.h, vmul(q.d, o.R0))); ln(a, b, 2.4, TRK[0], g); yildiz(b, .04, .16 + .22 * g, g, TRK, 6, 1.6, 1); isik(b[0], b[1], b[2], 3, .8 * g, TRK[0]); } halka([o.p.x, y0, o.p.z], 2.4 * (1 - .75 * g), g * .8, TRK[2], 2, 30, t * 2); }
    else if (k === 'spear') { const b = at(-.9); for (let i = 0; i < 18; i++) { const q = fr(t * 1.3 + i / 18), a = i * 2.4 - q * 2, r = 2 * (1 - q), n = [b[0] + Math.sin(a) * r, y0 + .1 + (b[1] - y0) * q, b[2] + Math.cos(a) * r]; ln(n, mix(n, b, .2), 2, ALT[i % 3], g * q); } isik(b[0], b[1] + .2, b[2], 4, 1.2 * g, ALT[0]); }
    else if (k === 'broken') for (let i = 0; i < 12; i++) { const a = i * 2.4 + t, r = .5 + .4 * hash2(i, 3), y = y0 + .2 + fr(t * .5 + hash2(i, 4)) * .9; ln([o.gr[0] + Math.sin(a) * r, y, o.gr[2] + Math.cos(a) * r], [o.gr[0] + Math.sin(a + .3) * r, y + .06, o.gr[2] + Math.cos(a + .3) * r], 1.5, RUH[i % 3], g * .7); }
  };

  // ── silahın kendisi: vuruş, ilerleyen ışık, sonra sürüp giden nabız ──
  const EL = {
    sword(o, T) {
      const bas = o.R0 * us(T / .9, 1.5), b = .22 + .78 * nabiz(T, 1.5, 2.1), c = [o.gr[0], o.y0, o.gr[2]]; boy(o, .06, o.R0, 13, .05, BUZ[1], BUZ[0], m => m > bas ? 0 : Math.max(T < 1.5 ? Math.exp(-(bas - m) * 2.6) : 0, b * .85)); isik(c[0], c[1] + .5, c[2], 4, .9 * b, BUZ[1]); if (T < .95) huzme(o.top[0], o.top[1], o.top[2], 1, T, o.inst);
      if (T < .5) yildiz([c[0], c[1] + .1, c[2]], .2 + T * 3, .5 + 2.2 * easeOut(T * 2), 1 - T * 2, BUZ, 16);
      const k = smooth((T - 7.6) / 1.4) * (.35 + .65 * b); if (k > .03) { halka(c, 1.12, .75 * k, BUZ[1], 1.7, 30, T * .12); halka(c, .94, .45 * k, BUZ[2], 1.2, 26, -T * .1); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + T * .12, s = Math.sin(a), q = Math.cos(a), r = i % 2 ? 1.36 : 1.52; ln([c[0] + s * 1.16, c[1], c[2] + q * 1.16], [c[0] + s * r, c[1], c[2] + q * r], 1.7, BUZ[0], .8 * k); } } // mühürden kalan
    },
    axe(o, T) {
      const s = bileme(T), b = T < .3 ? 1 : Math.max(Math.exp(-s * 1.25), Math.exp(-T * .8)), c = o.R0 * .82, P = (u, v) => o.wp(vadd(o.at(o.w, u), vmul(o.w.tan, v))), q = P(c, .55); for (let i = 0; i < 6; i++) { const u0 = c - .31 + i * .62 / 6, u1 = u0 + .62 / 6; ln(P(u0, .53), P(u1, .53), 2.2 + 2.2 * b, b > .6 ? KOR[2] : KOR[1], .25 + .75 * b); ln(P(u0, .4), P(u1, .4), 1.6, KOR[1], .7 * b); } isik(q[0], q[1] + .1, q[2], 3.6, .35 + 1.3 * b, KOR[1]);
      const k = smooth((T - 6.6) / 1.6); if (k > .03) for (let i = 0; i < 8; i++) { let a = i / 8 * TAU + .3 * hash2(i, 1), p0 = [o.gr[0], o.y0, o.gr[2]]; const n = 4 + i % 3; for (let j = 0; j < n; j++) { a += (hash2(i, j + 5) - .5) * 1.3; const l = .16 + .16 * hash2(i, j + 9), p1 = [p0[0] + Math.sin(a) * l, p0[1], p0[2] + Math.cos(a) * l], g = .3 + .25 * Math.sin(T * 2 + i) + Math.exp(-Math.abs(s * 2.6 - j * .3) * 2.4); ln(p0, p1, 2.6 - j * .35, g > .9 ? KOR[2] : KOR[1], k * g * (1 - j / n * .6)); p0 = p1; } }
    },
    dagger(o, T) {
      const c = T > .6 ? (T - .6) % 4.4 : 9, q = (c - 1.5) / .6; if (T < .5) for (const p of [o.gr, o.wp([.34, 0, .56])]) yildiz([p[0], o.y0 + .1, p[2]], .1 + T * 2, .3 + 1.8 * easeOut(T * 2), 1 - T * 2, TRK, 12);
      if (q > 0 && q < 1) { // yere inen hançer çapraz iki kesik bırakır
        const a0 = Math.floor((T - .6) / 4.4) * 1.1 + .5, m = [o.gr[0], o.y0 + .04, o.gr[2]]; halka([m[0], o.y0, m[2]], .15 + 1.5 * easeOut(q), 1 - q, TRK[0], 2.2, 26); for (const s of [-.6, .6]) { const v = [Math.sin(a0 + s), 0, Math.cos(a0 + s)], l = 1.7 * easeOut(q * 3); for (let j = 0; j < 6; j++) { const x0 = lerp(-1, 1, j / 6), x1 = lerp(-1, 1, (j + 1) / 6); ln(vadd(m, vmul(v, x0 * l)), vadd(m, vmul(v, x1 * l)), 4.2 - 3 * Math.abs(x0 + x1) / 2, q < .25 ? TRK[1] : TRK[0], (1 - q) * 1.1); } } isik(m[0], m[1] + .5, m[2], 5, 1.5 * (1 - q), TRK[0]);
      }
      const k = smooth((T - 5) / 1.5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + T * .4, h = fr(T * .45 + hash2(i, 8)), r = .95 - .3 * h, e = Math.sin(h * Math.PI) * k; ln([o.p.x + Math.sin(a) * r, o.y0 + h * 1.1, o.p.z + Math.cos(a) * r], [o.p.x + Math.sin(a + .25) * r, o.y0 + h * 1.1 + .22, o.p.z + Math.cos(a + .25) * r], 2, i % 3 ? TRK[2] : TRK[0], .75 * e); }
      for (const [w, f] of [[o.w, 0], [o.w.w2, 2]]) if (w) ln(o.wp(o.at(w, .1)), o.wp(o.at(w, o.R0)), 1.8, TRK[0], .55 + .35 * Math.sin(T * 3 + f));
    },
    spear(o, T) {
      const u0 = -.88, bas = lerp(u0, o.R0, us((T - .1) / .84, 1.4)), b = .2 + .8 * nabiz(T, 1.6, 2.6), c = [o.gr[0], o.y0, o.gr[2]]; boy(o, u0, o.R0 * .84, 17, .045, ALT[1], ALT[2], m => m > bas ? 0 : Math.max(T < 1.3 ? Math.exp(-(bas - m) * 2.4) : 0, b * .7)); if (T < .95) { const h = o.wp(o.at(o.w, bas)); o.inst(SPH, h[0], h[1], h[2], .2, .2, .2, { m: 10, e: 1, t: ALT[2], l: 1 }); yildiz(h, .08, .34, 1, ALT, 8, 1.8, 1.2); isik(h[0], h[1], h[2], 5, 1.8, ALT[0]); }
      if (T < .6) { const q = T / .6; halka(c, .2 + 3.4 * easeOut(q), 1 - q, ALT[2], 2.8, 40); yildiz([c[0], c[1] + .1, c[2]], .2 + q, .5 + 2 * easeOut(q), 1 - q, ALT, 14); }
      const q = sat((T - .95) / .3); if (q > 0) for (let i = 0; i < 5; i++) { const f = .6 + .4 * Math.sin(T * (9 + i * 2) + i * 2), w = i * 1.3 + T * 4; o.inst(CONE, o.tip[0] + Math.sin(w) * .05, o.tip[1] + .1 + .13 * f, o.tip[2] + Math.cos(w) * .05, .15 * q, (.26 + .28 * f) * q, .15 * q, { m: 10, e: 1, t: ALT[i % 3], l: 1 }); }
    },
    broken(o, T) {
      const c = T % 6.4, b = smooth(c / 2.8) * (1 - smooth((c - 4.7) / .5)), m = o.wp(o.at(o.w, o.R0 * .8)), q = (c - 3) / .7; if (b > .03) for (let j = 0; j < 2; j++) for (let i = 0; i < 16; i++) { const f = q => { const a = q / 16 * TAU + T * (j ? -2.4 : 2), r = lerp(.75, .34, b); return [m[0] + Math.sin(a) * r, m[1] + Math.cos(a + j * 2) * r * .42, m[2] + Math.cos(a) * r]; }; if (i % 4 < 3) ln(f(i), f(i + .8), 1.6, RUH[j ? 1 : 2], .7 * b); }
      if (T > 6 && q > 0 && q < 1) { halka([o.gr[0], o.y0, o.gr[2]], .2 + 2.6 * easeOut(q), 1 - q, RUH[2], 2.4, 36); yildiz(m, .2 + q, .5 + 1.5 * easeOut(q), 1 - q, RUH, 14, 2, 1); } boy(o, .14, o.R0, 6, .045, RUH[1], RUH[2], () => .25 + .65 * b);
    }
  };
  z.el = (k, o) => EL[k](o, o.p.mT || 0);

  // ── anlar: ses ve sarsıntı ──
  z.olay = (k, p, T0, T, run) => {
    const an = t => T0 < t && T >= t, s = (n, v) => sfx(n, p.x, p.z, v), sars = g => { if (run) G.shake = Math.max(G.shake, g); };
    if (k === 'sword') { if (an(.005)) sars(.16); if (an(.95)) { s('muhur', .8); sars(.1); } if (an(3.35)) s('chop', .5); if (an(4.2)) { s('yanki', .9); sars(.14); } }
    else if (k === 'axe') { if (an(.005)) { s('catla', .95); sars(.5); } if (an(.55)) s('zincir', .7); if (an(3.6)) s('zincir', .5); if (an(4)) s('break', .4); }
    else if (k === 'dagger') { if (an(.005)) { s('golge', .8); sars(.12); } for (let n = 0; n < 12; n++) if (an(.72 + n * .115)) s('kesik', .45); if (an(2.1)) { s('slash', .6); sars(.2); } }
    else if (k === 'spear') { if (an(.005)) sars(.2); if (an(.1)) s('asain', .4); if (an(.95)) { s('fener', .8); sars(.08); } if (an(1.75)) s('kapi', .7); if (an(1.9) || an(2.4)) sars(.1); if (an(3.5)) s('zincir', .4); }
    else if (k === 'broken') { if (an(.15)) s('topla', .7); if (an(3)) { s('cam', .85); sars(.24); } if (an(5.6)) s('cam', .35); }
  };
  return z;
})();
