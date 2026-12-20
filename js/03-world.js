'use strict';
// ───────────── dünya: elle çizilmiş, birbirine bağlı diyarlar ─────────────
const VOID = -99, WN = 240;
const SLAB = 2, DIRT = 3, PLANK = 4, WATER = 5, ROCK = 9, WALL = 1, CITY = 11, GRASS = 15, LEAF = 16;
// diyar paletleri: [duvar, döşeme, toprak, kaya, bina, çimen, yapraklar]
const PAL = {
  1: { 1: 0x93a2c0, 2: 0x8c9ab5, 3: 0x7d7466, 9: 0x6f8298, 11: 0x7f90b4, 15: 0x4ba06c, leaf: [0x58a86c, 0x3f8f62, 0x78b47c, 0xc9803c, 0xc4cede] },
  2: { 1: 0x8a97ba, 2: 0x8391b3, 3: 0x7d7466, 9: 0x72819e, 11: 0x7c90c0, 15: 0x5fa352, leaf: [0xe0873a, 0xd0653a, 0xe8b04a, 0x6aa65c] },
  3: { 1: 0x8f86b8, 2: 0x8a84a8, 3: 0x8678a8, 9: 0x7a70a8, 11: 0x7f78b0, 15: 0x8a78d8, leaf: [0xb7a2f0, 0x8d7be0, 0xe6dcff] },
  4: { 1: 0x6d9ac4, 2: 0x6a94b8, 3: 0x6a94b8, 9: 0x5f88a8, 11: 0x6d9ac4, 15: 0x3f9f8c, leaf: [0x3f9f8c] },
  5: { 1: 0xb09a78, 2: 0xa89878, 3: 0xa89878, 9: 0x98886e, 11: 0xa89878, 15: 0xa89878, leaf: [0xd9a94a] },
  6: { 1: 0xa79be0, 2: 0x9a90cc, 3: 0x8a7fc0, 9: 0x7568b8, 11: 0x8a80d0, 15: 0xe0527a, leaf: [0xf06a90, 0xf2e6ff, 0xc94a78] },
  7: { 1: 0x6f9c90, 2: 0x6a9488, 3: 0x6a9488, 9: 0x5d8a80, 11: 0x6f9c90, 15: 0x58a070, leaf: [0x58a070] },
  8: { 1: 0xa8957a, 2: 0x94886f, 3: 0x94886f, 9: 0x7d7262, 11: 0xa8957a, 15: 0x58a070, leaf: [0x58a070] },
  9: { 1: 0x8398d2, 2: 0x7688b8, 3: 0x8a7f6a, 9: 0x6478b0, 11: 0x8398d2, 15: 0x6fa8c8, leaf: [0x9fc4e8, 0xcfe0ff, 0x7fa0d8] }
};
const MATC = { 0: 0xdfe6f5, 4: 0xa27a54, 5: 0x2a3c66, 6: 0xded7bc, 7: 0xa9b8d4, 8: 0x9298b0, 10: 0xffb04a, 12: 0x9fb4ff, 14: 0xd01a26 };
const ZONES = { 1: 'EŞİK', 2: 'ÇÖKMÜŞ KENT', 3: 'KEMİK ORMANI', 4: 'BOĞULMUŞ KATEDRAL', 5: 'ÇAN KULESİ', 6: 'YARIK', 7: 'UNUTULMUŞ MAHZEN', 8: 'BATIK SARNIÇ', 9: 'RASATHANE' };

const World = (() => {
  const w = { N: WN };
  const I = (x, z) => z * WN + x;
  let H, T, S, Z, B, rng, inst, taken, blk, floats, dik;
  const inb = (x, z) => x >= 0 && z >= 0 && x < WN && z < WN;

  // ── oyma araçları ──
  const set = (x, z, h, t, zn) => { if (!inb(x, z)) return; const i = I(x, z); H[i] = h; T[i] = t; Z[i] = zn; };
  const disc = (cx, cz, r, h, t, zn, jit = .9) => { for (let z = cz - r - 1; z <= cz + r + 1; z++) for (let x = cx - r - 1; x <= cx + r + 1; x++) { const a = Math.atan2(z - cz, x - cx); if (hyp(x - cx, z - cz) < r + .4 - jit * (.5 + .5 * Math.sin(a * 5 + cx) * Math.cos(a * 3 + cz))) set(x, z, h, t, zn); } };
  const rect = (x0, z0, x1, z1, h, t, zn) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, z, h, t, zn); };
  const path = (x0, z0, x1, z1, hw, h0, h1, t, zn, keep) => {
    const L = hyp(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
    for (let z = Math.min(z0, z1) - hw - 1; z <= Math.max(z0, z1) + hw + 1; z++) for (let x = Math.min(x0, x1) - hw - 1; x <= Math.max(x0, x1) + hw + 1; x++) {
      const k = (x - x0) * dx + (z - z0) * dz, o = Math.abs((x - x0) * -dz + (z - z0) * dx);
      if (k < -.5 || k > L + .5 || o > hw + .45) continue;
      if (keep && inb(x, z) && H[I(x, z)] > VOID) continue;
      set(x, z, Math.round(lerp(h0, h1, sat(k / L)) * 4) / 4, t, zn);
    }
  };

  w.build = seed => {
    const n = WN * WN; H = w.H = new Float32Array(n).fill(VOID); T = w.T = new Uint8Array(n); S = w.S = new Float32Array(n); Z = w.Z = new Uint8Array(n); B = w.B = new Uint8Array(n);
    rng = RNG(seed || 11); inst = w.inst = []; w.props = []; w.lights = []; w.spawns = []; w.kors = []; w.gates = []; w.items = []; w.npcs = []; w.arenas = []; w.notes = []; w.grid = new Map(); taken = new Set(); w.floorFx = []; blk = []; floats = []; dik = []; w.secrets = []; w.chests = []; w.wisps = []; w.puz = {};
    carve(); solids(); terrain(); gates(); decor(); content(); secrets();
    return w;
  };

  function carve() {
    // EŞİK — merkez mezarlık
    disc(120, 196, 14, 0, GRASS, 1); disc(111, 203, 9, 0, GRASS, 1); disc(129, 203, 8, 0, GRASS, 1); disc(129, 197, 4, -.25, WATER, 1); rect(104, 187, 111, 193, 0, SLAB, 1); path(120, 208, 120, 183, 1, 0, 0, SLAB, 1);
    path(120, 183, 120, 166, 3, 0, 2, SLAB, 1);
    // ÇÖKMÜŞ KENT
    rect(118, 138, 122, 150, 2, SLAB, 2); rect(117, 151, 123, 167, 2, SLAB, 2); rect(111, 140, 129, 150, 2, SLAB, 2); rect(98, 146, 112, 150, 2, SLAB, 2); rect(97, 139, 106, 156, 2, SLAB, 2);
    rect(128, 143, 140, 147, 2, SLAB, 2); rect(133, 137, 144, 152, 2, SLAB, 2); rect(123, 155, 131, 159, 2, SLAB, 2); rect(128, 154, 137, 163, 2, SLAB, 2); rect(106, 159, 118, 163, 2, SLAB, 2); rect(101, 157, 107, 165, 2, SLAB, 2);
    rect(124, 133, 127, 141, 2, SLAB, 2); rect(124, 131, 131, 134, 2, SLAB, 2); // gizli avlu
    rect(112, 141, 114, 142, 2, GRASS, 2); rect(126, 148, 128, 150, 2, GRASS, 2); rect(98, 152, 103, 155, 2, GRASS, 2); rect(139, 148, 143, 151, 2, GRASS, 2); rect(109, 121, 112, 126, 2, GRASS, 2); path(120, 139, 120, 129, 2, 2, 5, SLAB, 2); rect(108, 118, 132, 129, 5, SLAB, 2); rect(109, 121, 112, 126, 5, GRASS, 2); rect(128, 121, 131, 126, 5, GRASS, 2);
    // ÇAN KULESİ
    rect(118, 114, 122, 118, 5, SLAB, 5); disc(120, 104, 12, 5, SLAB, 5, 0); rect(118, 90, 122, 94, 5, SLAB, 5); rect(113, 83, 127, 90, 5, SLAB, 5);
    // doğu kanadı: halat avlusu, merdivenli teras, çan odasının önü, zangocun odası. Oradan büyük kapının önüne inilir, iç kapı Kor'a kestirme açar
    rect(134, 80, 148, 94, 6, SLAB, 5); path(127, 87, 134, 87, 2, 5, 6, SLAB, 5, true); rect(155, 78, 166, 93, 7, SLAB, 5); path(148, 89, 155, 89, 2, 6, 7, SLAB, 5, true); rect(155, 60, 166, 72, 8, SLAB, 5); path(160, 78, 160, 72, 2, 7, 8, SLAB, 5, true);
    disc(141, 66, 10, 8, SLAB, 5, 0); rect(150, 64, 155, 68, 8, SLAB, 5); rect(114, 73, 127, 77, 6, SLAB, 5); path(134, 72, 126, 77, 2, 8, 6, SLAB, 5, true); path(120, 84, 120, 77, 2, 5, 6, SLAB, 5, true);
    // KEMİK ORMANI
    path(97, 148, 88, 149, 2, 2, -2, SLAB, 3, true); disc(80, 150, 8, -2, GRASS, 3); disc(66, 158, 9, -2, GRASS, 3); disc(55, 144, 8, -2, GRASS, 3); disc(71, 134, 7, -2, GRASS, 3); disc(46, 129, 8, -2, GRASS, 3); disc(57, 146, 3, -2.25, WATER, 3);
    path(80, 150, 66, 158, 2, -2, -2, DIRT, 3, true); path(66, 158, 55, 144, 2, -2, -2, DIRT, 3, true); path(80, 150, 71, 134, 2, -2, -2, DIRT, 3, true); path(71, 134, 55, 144, 2, -2, -2, DIRT, 3, true); path(55, 144, 46, 129, 2, -2, -2, DIRT, 3, true);
    disc(40, 107, 13, -2, GRASS, 3, 0); disc(40, 107, 7, -2.25, WATER, 3, 0); path(45, 127, 42, 117, 2, -2, -2, DIRT, 3, true); disc(52, 163, 6, -2, DIRT, 3); path(58, 161, 53, 163, 2, -2, -2, DIRT, 3, true);
    path(66, 164, 78, 178, 2, -2, -2, DIRT, 3, true); disc(81, 181, 7, -2, GRASS, 3); path(84, 184, 99, 203, 2, -2, 0, SLAB, 3, true); path(99, 203, 108, 203, 2, 0, 0, SLAB, 1, true);
    // BOĞULMUŞ KATEDRAL
    path(144, 147, 155, 147, 2, 2, -3, SLAB, 4, true); rect(155, 138, 191, 156, -3, SLAB, 4); rect(160, 144, 187, 150, -3.25, WATER, 4); rect(172, 123, 181, 168, -3, SLAB, 4); rect(173, 144, 180, 150, -3.25, WATER, 4);
    disc(204, 147, 12, -3, SLAB, 4, 0); path(176, 168, 176, 177, 2, -3, -5, SLAB, 7); rect(165, 177, 187, 188, -5, SLAB, 7); rect(168, 180, 184, 185, -5.25, WATER, 7);
    path(165, 183, 151, 191, 2, -5, -3, SLAB, 7, true); path(151, 191, 136, 201, 2, -3, 0, SLAB, 1, true); disc(151, 191, 3, -3, SLAB, 7, 0);
    // BATIK SARNIÇ — Mahzen'in altı: Kor odası, kemiklik, sütunlu salon. Salonun batı duvarının arkasında suda kalanın odası var
    path(182, 189, 182, 198, 2, -5.25, -8, SLAB, 8); rect(176, 198, 188, 205, -8, SLAB, 8); path(188, 202, 196, 202, 2, -8, -9, SLAB, 8, true); rect(196, 193, 214, 209, -9, SLAB, 8); rect(205, 201, 212, 207, -9.25, WATER, 8);
    path(204, 210, 204, 215, 2, -9, -9.5, SLAB, 8, true); rect(188, 215, 222, 233, -9.5, SLAB, 8); rect(188, 217, 202, 231, -9.75, WATER, 8); rect(206, 217, 220, 231, -9.75, WATER, 8); path(186, 205, 191, 215, 1, -8, -9.5, SLAB, 8, true);
    disc(172, 224, 10, -9.75, WATER, 8, 0); rect(182, 223, 184, 225, -9.5, SLAB, 8);
    // YARIK
    path(120, 73, 120, 68, 2, 6, 8, SLAB, 6, true); disc(120, 62, 7, 8, SLAB, 6); path(116, 57, 105, 57, 1, 8, 8.5, SLAB, 6, true); disc(106, 51, 6, 8.5, GRASS, 6); path(107, 52, 123, 42, 2, 8.5, 9, SLAB, 6, true); disc(124, 42, 7, 9, SLAB, 6); disc(136, 38, 4, 9, GRASS, 6); path(124, 42, 136, 38, 2, 9, 9, SLAB, 6, true);
    path(123, 37, 119, 29, 2, 9, 9, SLAB, 6, true); disc(118, 17, 13, 9, SLAB, 6, 0);
    // RASATHANE — Yarık'ın kıyısından köprüyle çıkılır: ön avlu, ay saati, çarkhane, mercek galerisi, yıldız arşivi, kubbe. Kubbenin öbür kapısı Kopuk Ada'ya iner
    path(125, 56, 149, 47, 2, 8, 9, SLAB, 6, true); rect(150, 40, 166, 54, 9, SLAB, 9); path(166, 47, 176, 47, 2, 9, 10, SLAB, 9, true); disc(188, 47, 12, 10, SLAB, 9, 0);
    path(176, 70, 171, 70, 1, 9, 9, SLAB, 9, true); path(171, 70, 171, 53, 1, 9, 9, SLAB, 9, true); path(171, 53, 166, 53, 1, 9, 9, SLAB, 9, true);
    path(188, 59, 188, 66, 2, 10, 9, SLAB, 9, true); rect(176, 66, 204, 84, 9, SLAB, 9); path(204, 75, 210, 75, 2, 9, 10, SLAB, 9, true); rect(210, 34, 224, 84, 10, SLAB, 9); path(217, 34, 217, 27, 2, 10, 12, SLAB, 9, true);
    rect(191, 6, 224, 27, 12, SLAB, 9); path(191, 16, 187, 16, 2, 12, 12, SLAB, 9, true); rect(178, 10, 187, 26, 12, SLAB, 9); disc(162, 18, 12, 12, SLAB, 9, 0); path(178, 18, 173, 18, 2, 12, 12, SLAB, 9, true); path(180, 26, 164, 40, 2, 12, 9, SLAB, 9, true); path(151, 18, 138, 36, 2, 12, 9, SLAB, 6, true);
    // ışığı ve nişanı kesen taşlar
    const direk = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { H[I(x, z)] = VOID; dik.push(I(x, z)); } };
    for (const z of [42, 50, 58, 66]) { direk(213, z, 214, z + 1); direk(220, z, 221, z + 1); } for (const x of [183, 196]) for (const z of [71, 78]) direk(x, z, x + 1, z + 1);
    direk(207, 6, 208, 13); direk(207, 20, 208, 27);
    // rampayla meydanın birleştiği yerde kalan, adımın çıkamayacağı küçük basamakları yumuşat
    for (let n = 0; n < 4; n++) for (let z = 1; z < WN - 1; z++) for (let x = 1; x < WN - 1; x++) for (const [a, b] of [[1, 0], [0, 1]]) { const i = I(x, z), j = I(x + a, z + b); if (H[i] <= VOID || H[j] <= VOID) continue; const d = H[i] - H[j]; if (Math.abs(d) > .6 && Math.abs(d) < .95) { if (d > 0) H[i] = H[j] + .5; else H[j] = H[i] + .5; } }
  }

  // yürünebilir alanın çevresine duvar/kaya; kameranın önündekiler alçak tutulur
  function solids() {
    const n = WN * WN, D = new Uint8Array(n).fill(255), nh = new Float32Array(n), nz = new Uint8Array(n), q = [];
    for (let i = 0; i < n; i++) if (H[i] > VOID) { D[i] = 0; nh[i] = H[i]; nz[i] = Z[i]; q.push(i); }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % WN, z = (i / WN) | 0; if (D[i] >= 9) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = z + b; if (!inb(X, Y)) continue; const j = I(X, Y); if (D[j] === 255) { D[j] = D[i] + 1; nh[j] = nh[i]; nz[j] = nz[i]; q.push(j); } } }
    for (let i = 0; i < n; i++) {
      if (!D[i] || D[i] === 255) continue; const x = i % WN, z = (i / WN) | 0, d = D[i], zn = nz[i]; let s = 0, t = WALL;
      if (zn === 2) { const b = hash2(Math.floor(x / 5) + 9, Math.floor(z / 5) + 4), c = hash2(Math.floor(x / 3), Math.floor(z / 4)); if (d <= 9) { s = 2.5 + b * 7 + c * 2; t = b > .28 ? CITY : WALL; } }
      else if (zn === 4) { if (d <= 2) { s = 7; t = WALL; } else if (d <= 4 && hash2(Math.floor(x / 2), Math.floor(z / 2)) > .72) { s = 5; t = WALL; } }
      else if (zn === 7) { if (d <= 3) { s = 3.5; t = ROCK; } }
      else if (zn === 8) { if (d <= 3) s = 4; }
      else if (zn === 3) { if (d <= 5) { s = .8 + d * .55 + hash2(x >> 1, z >> 1) * 1.8; t = ROCK; } }
      else if (zn === 1) { if (d <= 3 && !(x > 114 && x < 126 && z < 186)) { s = .5 + d * .35 + hash2(x >> 1, z >> 1) * 1.1; t = ROCK; } }
      else if (zn === 5) { if (d <= 2) { s = 1.2 + hash2(x >> 1, z >> 1) * 2.4; t = WALL; } }
      else if (zn === 9) { if (d <= 2) { s = d === 1 ? 2.4 : 1.6 + hash2(x >> 2, z >> 2) * 3.4; t = WALL; } }
      if (!s) continue;
      // görüş hattı: arkasında (−x,−z) yürünen yer varsa yükseklik sınırlanır
      for (let k = 1; k < 10; k++) { const X = x - k, Y = z - k; if (inb(X, Y) && D[I(X, Y)] === 0) { s = Math.min(s, .35 + (k - 1) * .95 + (nh[I(X, Y)] - nh[i])); break; } }
      s = Math.round(s * 2) / 2; if (s < .5) s = .5;
      S[i] = s; H[i] = nh[i]; T[i] = t; Z[i] = zn;
    }
    for (const i of dik) S[i] = 2.5;
  }
  w.solid = (x, z) => { x = Math.floor(x); z = Math.floor(z); if (!inb(x, z)) return true; const i = I(x, z); return S[i] > 0 || B[i] > 0; };
  w.hAt = (x, z) => { x = Math.floor(x); z = Math.floor(z); return inb(x, z) ? H[I(x, z)] : VOID; };
  w.floor = (x, z) => { x = Math.floor(x); z = Math.floor(z); if (!inb(x, z)) return VOID; const i = I(x, z); return S[i] > 0 ? H[i] + S[i] : H[i]; };
  w.zoneAt = (x, z) => { x = Math.floor(x); z = Math.floor(z); return inb(x, z) ? Z[I(x, z)] : 0; };
  w.matAt = (x, z) => { x = Math.floor(x); z = Math.floor(z); return inb(x, z) ? T[I(x, z)] : 0; };

  const shade = (c, k) => (clamp(Math.round((c >> 16) * k), 0, 255) << 16) | (clamp(Math.round((c >> 8 & 255) * k), 0, 255) << 8) | clamp(Math.round((c & 255) * k), 0, 255);
  w.tint = (mat, x, z) => { const i = inb(Math.floor(x), Math.floor(z)) ? Z[I(Math.floor(x), Math.floor(z))] : 0, c = PAL[i || 6][mat] ?? MATC[mat] ?? 0xb8c4d8; return shade(c, .86 + .28 * hash2(Math.floor(x * 1.3), Math.floor(z * 1.3))); };
  const add = (mesh, m, lum, mat, red = 0, emis = 0, tint = 0) => { inst.push({ mesh, m, p: [lum, mat, red, emis, tint || w.tint(mat, m[3], m[11])] }); return inst.length - 1; };

  function terrain() {
    const done = new Uint8Array(WN * WN); w.arenaCells = [];
    for (let z = 0; z < WN; z++) for (let x = 0; x < WN; x++) {
      const i = I(x, z); if (done[i] || H[i] <= VOID) continue;
      const fin = Z[i] === 6 && hyp(x - 118, z - 17) < 15, lim = fin ? 1 : S[i] ? 4 : 6; // son arena parça parça: dövüşte kopacak
      let wd = 1, dp = 1; const same = j => !done[j] && H[j] === H[i] && T[j] === T[i] && S[j] === S[i] && Z[j] === Z[i];
      while (wd < lim && x + wd < WN && same(i + wd)) wd++;
      grow: while (dp < lim && z + dp < WN) { for (let k = 0; k < wd; k++) if (!same(i + k + dp * WN)) break grow; dp++; }
      for (let b = 0; b < dp; b++) for (let a = 0; a < wd; a++) done[i + a + b * WN] = 1;
      const s = S[i], zn = Z[i], under = zn === 6 || zn === 9 ? 2.5 + hash2(x, z) * 3.5 : 7, top = H[i] + s, hgt = s + under, cx = x + wd / 2, cz = z + dp / 2;
      const lum = s ? (T[i] === CITY ? .8 : T[i] === ROCK ? .75 : .8) : T[i] === WATER ? .5 : T[i] === GRASS ? .95 : .78;
      const k = add(BOX, M.box(cx, top - hgt / 2, cz, wd, hgt, dp), lum, T[i]), bl = { k, x, z, wd, dp, top, hgt, deco: [], per: null }; if (s) for (let b = 0; b < dp; b++) for (let a = 0; a < wd; a++) blk[i + a + b * WN] = bl;
      if (fin) w.arenaCells.push({ x, z, k });
      if (s > 2 && T[i] === CITY && wd * dp >= 6 && rng() < .75) roofTop(cx, top, cz, wd, dp);
      else if (s >= 1 && T[i] !== ROCK && rng() < .5) add(BOX, M.trs(cx + rng.r(-.4, .4) * wd, top + .15, cz + rng.r(-.4, .4) * dp, rng.r(0, 3), rng.r(-.2, .2), 0, rng.r(.4, 1), rng.r(.3, .9), rng.r(.4, .9)), lum, T[i] === CITY ? WALL : T[i]);
      else if (T[i] === ROCK && rng() < .7) add(rng() < .5 ? FRUS : CONE, M.trs(cx, top + .2, cz, rng.r(0, 6), rng.r(-.3, .3), rng.r(-.3, .3), wd * rng.r(.5, .9), rng.r(.6, 1.9), dp * rng.r(.5, .9)), .45, ROCK);
      for (let q = k + 1; q < inst.length; q++) bl.deco.push(q);
    }
  }
  function roofTop(x, y, z, a, b) {
    const k = rng();
    if (k < .35) add(ROOF, M.box(x, y + .7, z, a * 1.02, 1.4, b * 1.02), .5, WALL);
    else if (k < .6) { add(CYL, M.box(x, y + .7, z, 1, 1.4, 1), .5, PLANK); add(CONE, M.box(x, y + 1.8, z, 1.3, .8, 1.3), .45, WALL); }
    else if (k < .8) { add(BOX, M.box(x, y + 1.6, z, .1, 3.2, .1), .8, 0); add(BOX, M.box(x, y + 2.5, z, 1, .07, .07), .8, 0); }
    else add(FRUS, M.box(x, y + 1.2, z, a * .7, 2.4, b * .7), .5, WALL);
  }

  // ── eşyalar (kesilebilir) ──
  const cellKey = (x, z) => Math.floor(x / 4) + Math.floor(z / 4) * 100;
  // pay: geniş nesnenin merkezi komşu karede kalabilir, mermi onu da görsün
  w.near = (x, z, r, fn, pay = 0) => { const R = r + pay, a = Math.floor((x - R) / 4), b = Math.floor((x + R) / 4), c = Math.floor((z - R) / 4), d = Math.floor((z + R) / 4); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const l = w.grid.get(i + j * 100); if (l) for (const p of l) if (!p.dead && hyp(p.x - x, p.z - z) < r + p.r) fn(p); } };
  const PK = {
    grave(P, r) { P(BOX, 0, .5, 0, .7, 1, .18, .62, WALL); if (r() < .5) P(BOX, 0, 1.05, 0, .5, .2, .18, .62, WALL); P(BOX, 0, .06, .7, .8, .14, 1.3, .35, DIRT); return { r: .32, h: 1.1 }; },
    cross(P) { P(BOX, 0, .75, 0, .13, 1.5, .13, .6, PLANK); P(BOX, 0, 1.1, 0, .75, .12, .12, .6, PLANK); return { r: .2, h: 1.5 }; },
    sword(P) { P(BOX, 0, .6, 0, .12, 1.2, .04, .95, 7); P(BOX, 0, 1.15, 0, .42, .07, .08, .8, 7); P(BOX, 0, 1.35, 0, .07, .35, .07, .6, PLANK); return { r: .15, h: 1.4 }; },
    leaf(P, r, s, o) { const h = r.r(2.2, 3.2), t = o.tint; P(FRUS, 0, h / 2, 0, .42, h, .42, .75, PLANK); const n = r.i(5, 7); for (let i = 0; i < n; i++) { const a = r.r(0, TAU), d = i ? r.r(.5, 1.15) : 0, q = r.r(1.5, 2.3); P(SPH, Math.sin(a) * d, h + r.r(-.1, 1.15), Math.cos(a) * d, q, q * .82, q, .95, LEAF, r.r(0, 3), 0, 0, 0, 0, shade(t, r.r(.85, 1.15))); } return { r: .32, h: h + 1.6 }; },
    pine(P, r, s, o) { const h = r.r(3.4, 5); P(CYL, 0, .5, 0, .26, 1, .26, .7, PLANK); for (let i = 0; i < 4; i++) { const k = 1 - i * .22; P(CONE, 0, .9 + i * h * .2, 0, 2.1 * k, h * .34, 2.1 * k, .9, LEAF, i, 0, 0, 0, 0, shade(o.tint, .8 + i * .1)); } return { r: .28, h }; },
    bush(P, r, s, o) { for (let i = 0; i < 3; i++) P(SPH, r.r(-.35, .35), .3, r.r(-.35, .35), r.r(.6, 1), r.r(.5, .75), r.r(.6, 1), .9, LEAF, r.r(0, 3), 0, 0, 0, 0, shade(o.tint, r.r(.8, 1.1))); return { r: .1, h: .6, soft: 1 }; },
    tree(P, r, s) { const h = r.r(2.6, 4.2); P(FRUS, 0, h / 2, 0, .5, h, .5, .5, 6); let n = r.i(4, 6); for (let i = 0; i < n; i++) { const a = r.r(0, TAU), y = h * r.r(.45, .95), L = r.r(.8, 1.8); const b = [Math.sin(a) * L, y + r.r(.3, 1), Math.cos(a) * L]; P.limb([0, y, 0], b, .13, .5, 6); P.limb(b, [b[0] * 1.5 + r.r(-.3, .3), b[1] + r.r(-.1, .7), b[2] * 1.5 + r.r(-.3, .3)], .07, .5, 6); } return { r: .3, h: h }; },
    bonetree(P, r) { const h = r.r(3.4, 5.2); let a = [0, 0, 0]; for (let i = 0; i < 5; i++) { const b = [a[0] + r.r(-.25, .25), a[1] + h / 5, a[2] + r.r(-.25, .25)]; P.limb(a, b, .42 - i * .06, .85, 6); if (i > 0) for (const s of [-1, 1]) { const c = [b[0] + s * r.r(.9, 1.4) * (1 - i * .12), b[1] + .15, b[2] + r.r(-.3, .3)]; P.limb(b, c, .12, .85, 6); P.limb(c, [c[0] * .75, c[1] - .75, c[2] + .3], .09, .85, 6); } a = b; } P(SPH, a[0], a[1] + .25, a[2], .6, .7, .65, .95, 6); P(SPH, a[0] - .13, a[1] + .27, a[2] + .28, .16, .18, .1, 0, 0); P(SPH, a[0] + .13, a[1] + .27, a[2] + .28, .16, .18, .1, 0, 0); return { r: .35, h }; },
    column(P, r, s, o) { const h = o.h || r.r(3.6, 5.6); P(BOX, 0, .15, 0, 1.05, .3, 1.05, .6, WALL); P(CYL, 0, h / 2, 0, .7, h, .7, .66, 6); if (!o.broken) P(BOX, 0, h + .12, 0, 1.05, .3, 1.05, .6, WALL); return { r: .42, h }; },
    stump(P, r) { const h = r.r(.7, 1.8); P(BOX, 0, .15, 0, 1.05, .3, 1.05, .55, WALL); P(CYL, 0, h / 2, 0, .7, h, .7, .6, 6); return { r: .42, h }; },
    statue(P, r) { P(BOX, 0, .4, 0, 1, .8, 1, .55, WALL); P(FRUS, 0, 1.5, 0, .85, 1.5, .7, .75, 6); P(BOX, 0, 2.2, 0, .85, .3, .35, .75, 6); P.limb([-.38, 2.2, 0], [-.15, 1.6, .45], .16, .75, 6); P.limb([.38, 2.2, 0], [.15, 1.6, .45], .16, .75, 6); if (r() < .55) P(SPH, 0, 2.6, .03, .38, .46, .4, .8, 6); P.limb([0, 1, .48], [0, 2.1, .48], .1, .9, 7); return { r: .5, h: 2.7 }; },
    barrel(P) { P(CYL, 0, .45, 0, .62, .9, .62, .6, PLANK); P(CYL, 0, .25, 0, .66, .06, .66, .9, 7); P(CYL, 0, .68, 0, .66, .06, .66, .9, 7); return { r: .32, h: .9 }; },
    crate(P, r) { P(BOX, 0, .35, 0, .7, .7, .7, .55, PLANK, r.r(0, 1)); if (r() < .4) P(BOX, .1, .95, 0, .5, .5, .5, .6, PLANK, r.r(0, 1)); return { r: .4, h: .9 }; },
    pot(P) { P(SPH, 0, .28, 0, .5, .56, .5, .65, 6); P(CYL, 0, .56, 0, .28, .14, .28, .7, 6); return { r: .22, h: .6 }; },
    fence(P) { for (const x of [-.8, 0, .8]) { P(BOX, x, .5, 0, .09, 1, .09, .75, 7); P(CONE, x, 1.1, 0, .16, .25, .16, .85, 7); } P(BOX, 0, .75, 0, 1.8, .06, .05, .7, 7); P(BOX, 0, .3, 0, 1.8, .06, .05, .7, 7); return { r: .55, h: 1.1 }; },
    lamp(P) { P(BOX, 0, 1.2, 0, .1, 2.4, .1, .7, 7); P(BOX, .25, 2.35, 0, .6, .07, .07, .7, 7); P(FRUS, .5, 2.1, 0, .28, .36, .28, .5, 7, 0, 0, 0, 0, .95); P(CONE, .5, 2.36, 0, .34, .16, .34, .7, 7); return { r: .14, h: 2.4, light: [.5, 2, 0, 6, .95] }; },
    candles(P, r) { for (let i = 0; i < 5; i++) { const h = r.r(.12, .45), x = r.r(-.35, .35), z = r.r(-.35, .35); P(CYL, x, h / 2, z, .1, h, .1, .85, 0); P(CONE, x, h + .08, z, .07, .16, .07, 1, 10, 0, 0, 0, 0, 1); } return { r: .1, h: .4, light: [0, .6, 0, 4, .7], soft: 1 }; },
    cart(P) { P(BOX, 0, .65, 0, 1.1, .12, 1.9, .55, PLANK); P(BOX, -.55, .9, 0, .07, .45, 1.9, .55, PLANK); P(BOX, .55, .9, 0, .07, .45, 1.9, .55, PLANK); for (const s of [-1, 1]) P(CYL, s * .68, .45, .2, .9, .1, .9, .6, PLANK, 0, 0, Math.PI / 2); P(SPH, 0, .85, .3, .4, .35, .4, .8, 6); P.limb([-.2, .8, -.6], [.3, .85, .3], .14, .8, 6); return { r: .75, h: 1.1 }; },
    ribs(P, r) { P.limb([0, .2, -1.3], [0, .25, 1.3], .22, .9, 6); for (let i = 0; i < 5; i++) { const z = -1 + i * .5, k = 1 - Math.abs(i - 1.7) * .16; for (const s of [-1, 1]) { P.limb([0, .25, z], [s * .85 * k, .8 * k, z], .12, .9, 6); P.limb([s * .85 * k, .8 * k, z], [s * .6 * k, 1.55 * k, z + .1], .1, .9, 6); } } return { r: .8, h: 1.3 }; },
    skull(P) { P(SPH, 0, .95, -.1, 1.9, 1.8, 2.1, .85, 6); P(BOX, 0, .45, .85, 1.05, .7, .7, .8, 6); for (const s of [-1, 1]) P(SPH, s * .42, .95, .82, .5, .55, .35, .02, 0); P(CONE, 0, .62, 1.05, .25, .3, .25, .02, 0); return { r: 1, h: 1.7 }; },
    gallows(P) { P(BOX, -1, 1.6, 0, .16, 3.2, .16, .6, PLANK); P(BOX, -.15, 3.1, 0, 1.9, .14, .14, .6, PLANK); P(BOX, .55, 2.6, 0, .04, 1, .04, .9, 0); P(SPH, .55, 2, 0, .26, .3, .26, .8, 8); P(FRUS, .55, 1.5, 0, .4, .75, .26, .6, 8); P.limb([.45, 1.1, 0], [.45, .5, 0], .12, .55, 8); P.limb([.65, 1.1, 0], [.66, .52, .03], .12, .55, 8); return { r: .25, h: 3.2, off: [-1, 0], flesh: 1 }; },
    pew(P) { P(BOX, 0, .42, 0, 2, .1, .5, .55, PLANK); P(BOX, 0, .75, -.25, 2, .65, .08, .55, PLANK); for (const s of [-.9, .9]) P(BOX, s, .2, 0, .1, .42, .5, .5, PLANK); return { r: .6, h: 1 }; },
    altar(P) { P(BOX, 0, .5, 0, 1.8, 1, .9, .65, WALL); P(BOX, 0, 1.05, 0, 2, .12, 1.05, .8, 6); P(SPH, 0, 1.3, 0, .4, .4, .4, .95, 6); return { r: .9, h: 1.3 }; },
    shard(P, r) { const h = r.r(1.4, 3.6); P(FRUS, 0, h / 2, 0, r.r(.5, .9), h, r.r(.3, .6), .85, ROCK, r.r(0, 3), r.r(-.2, .2), r.r(-.25, .25)); P(CONE, .4, .4, .2, .35, .9, .35, .7, ROCK, 0, .2, -.3); return { r: .45, h }; },
    spike(P, r) { for (let i = 0; i < 3; i++) { const x = r.r(-.5, .5), z = r.r(-.5, .5); P.limb([x, 0, z], [x + r.r(-.3, .3), r.r(1.1, 1.8), z + r.r(-.3, .3)], .09, .7, PLANK); } P(SPH, 0, 1.25, 0, .28, .34, .3, .85, 8); return { r: .4, h: 1.5, flesh: 1 }; },
    banner(P) { P(BOX, 0, 1.7, 0, .1, 3.4, .1, .65, PLANK); P(BOX, .45, 3.2, 0, 1, .07, .07, .65, PLANK); P(BOX, .5, 2.4, 0, .8, 1.5, .04, .55, 8, 0, 0, 0, .8); return { r: .14, h: 3.3 }; },
    needle(P, r) { const h = r.r(2.4, 4.4); P(FRUS, 0, h / 2, 0, .16, h, .16, 1, 7, 0, r.r(-.18, .18), r.r(-.18, .18)); P(BOX, 0, .2, 0, .5, .14, .5, .5, WALL); return { r: .15, h }; },
    wall(P) { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) P(BOX, -1 + i + (j % 2) * .2, .35 + j * .68, 0, .97, .66, .7, .5, WALL); return { r: 1.2, h: 2.8, gate: 1 }; },
    // kesilince arkasında oda çıkan duvar ve kaya
    fake(P, r, s, o) { const W = o.w || 2, hh = o.hh || 2.8, n = Math.max(2, Math.round(hh / .68)), q = hh / n; if (o.mat === ROCK) for (let j = 0; j < n; j++) for (let i = 0; i < W; i++) P(BOX, i + .5 - W / 2 + r.r(-.08, .08), (j + .5) * q, r.r(-.06, .1), 1.08, q * 1.08, .86, .62, ROCK, r.r(-.16, .16), r.r(-.08, .08), r.r(-.1, .1)); else for (let j = 0; j < n; j++) { const m = W + (j % 2), k = W / m; for (let i = 0; i < m; i++) P(BOX, (i + .5) * k - W / 2, (j + .5) * q, 0, k * .96, q * .95, .78, .56, o.mat || WALL); } return { r: W * .5, h: hh, gate: 1 }; },
    stele(P) { P(BOX, 0, .08, 0, 1.05, .16, .6, .5, WALL); P(BOX, 0, .78, 0, .86, 1.3, .2, .75, 6, 0, -.1); P(CYL, 0, 1.42, -.07, .86, .2, .86, .75, 6, 0, Math.PI / 2 - .1); for (let i = 0; i < 4; i++) P(BOX, (i % 2) * .05 - .03, 1.2 - i * .24, .12 - i * .024, .6 - (i === 3 ? .25 : 0), .06, .04, .02, 0, 0, -.1); return { r: .45, h: 1.5 }; },
    canlik(P, r, s, o) { P(BOX, 0, 1.2, 0, .14, 2.4, .14, .6, PLANK); P(BOX, .3, 2.34, 0, .95, .12, .12, .6, PLANK); P.limb([0, 1.8, 0], [.42, 2.3, 0], .07, .6, PLANK); P(BOX, 0, .08, 0, .6, .16, .6, .5, WALL); for (let i = 0; i < o.no; i++) { const x = (i - (o.no - 1) / 2) * .46; P(SPH, x, .2, .72, .36, .38, .4, .95, 6); for (const q of [-1, 1]) P(BOX, x + q * .08, .23, .9, .09, .1, .06, .02, 0); P(BOX, x, .06, .84, .2, .1, .16, .85, 6); } const a = P.n(); P(BOX, .58, 2.08, 0, .035, .5, .035, .95, 0); P(SPH, .58, 1.84, 0, .24, .2, .24, .95, 7, 0, 0, 0, 0, 0, 0xe8b552); P(FRUS, .58, 1.6, 0, .5, .46, .5, .95, 7, 0, 0, 0, 0, 0, 0xe8b552); P(CYL, .58, 1.37, 0, .6, .09, .6, 1, 7, 0, 0, 0, 0, 0, 0xffd27a); P(SPH, .58, 1.29, 0, .14, .16, .14, .5, 7, 0, 0, 0, 0, 0, 0x8c5c22); return { r: .5, h: 2.4, seg: [a, P.n()] }; },
    // çan odasının direği: ipi kesilince çanı düşer
    ipcan(P) { P(BOX, 0, .1, 0, .8, .2, .8, .5, WALL); P(BOX, 0, 1.75, 0, .2, 3.5, .2, .6, PLANK); P(BOX, .48, 3.4, 0, 1.4, .16, .16, .6, PLANK); P.limb([0, 2.6, 0], [.62, 3.32, 0], .1, .6, PLANK); const a = P.n(), g = 0xe8b552; P(BOX, .98, 3.06, 0, .05, .6, .05, .95, 0); P(SPH, .98, 2.74, 0, .38, .3, .38, .95, 7, 0, 0, 0, 0, 0, g); P(FRUS, .98, 2.36, 0, .8, .72, .8, .95, 7, 0, 0, 0, 0, 0, g); P(CYL, .98, 2, 0, .94, .12, .94, 1, 7, 0, 0, 0, 0, 0, g); P(SPH, .98, 1.88, 0, .2, .24, .2, .8, 7); P(BOX, .98, 1.3, 0, .05, 1, .05, .95, 0); return { r: .42, h: 3.5, seg: [a, P.n()], light: [.98, 1.9, 0, 3.4, .4] }; },
    // boyu dört parçadan oluşan heykel: her vuruş en üsttekini alır
    idol(P) { P(BOX, 0, .2, 0, .95, .4, .95, .55, WALL); const g = [P.n()]; P(FRUS, 0, .72, 0, .8, .64, .66, .8, 6); g.push(P.n()); P(FRUS, 0, 1.28, 0, .62, .46, .52, .78, 6); P(BOX, 0, 1.1, 0, .6, .08, .5, .9, 7); g.push(P.n()); P(BOX, 0, 1.76, 0, .86, .46, .42, .82, 6); P.limb([-.4, 1.9, 0], [-.14, 1.62, .4], .15, .82, 6); P.limb([.4, 1.9, 0], [.14, 1.62, .4], .15, .82, 6); g.push(P.n()); P(SPH, 0, 2.26, .02, .42, .5, .44, .9, 6); P(CYL, 0, 2.3, -.2, .8, .06, .8, .9, 7, 0, Math.PI / 2, 0, 0, 0, 0xe8b552); g.push(P.n()); return { r: .5, h: 2.6, seg: g }; },
    kandil(P) { P(BOX, 0, .12, 0, .62, .24, .62, .55, WALL); P(CYL, 0, .55, 0, .26, .7, .26, .7, 6); P(FRUS, 0, .98, 0, .3, .2, .3, .8, 7, 0, Math.PI); P(CYL, 0, 1.06, 0, .6, .08, .6, .9, 7); for (let i = 0; i < 3; i++) P(CYL, (i - 1) * .16, 1.16 + (i % 2) * .06, 0, .09, .2 + (i % 2) * .12, .09, .95, 0); return { r: .34, h: 1.2 }; },
    fener(P, r, s, o) { const c = o.col, k = o.soguk; P(BOX, 0, .1, 0, .46, .2, .46, .5, WALL); P(BOX, 0, 1.15, 0, .1, 2.3, .1, .7, 7); P(BOX, .25, 2.25, 0, .62, .07, .07, .7, 7); P(BOX, .5, 2.14, 0, .03, .2, .03, .8, 7); P(k ? BOX : SPH, .5, 1.84, 0, k ? .26 : .4, k ? .46 : .42, k ? .26 : .4, 1, 10, 0, 0, 0, 0, .95, c); P(CONE, .5, 2.1, 0, .42, .16, .42, .8, 7); P(BOX, .5, 1.6, 0, .3, .05, .3, .8, 7); return { r: .3, h: 2.35, light: [.5, 1.8, 0, 5, 1.1, c] }; },
    // ── rasathane ──
    raf(P, r) { P(BOX, 0, 1.1, -.12, 1.7, 2.2, .3, .42, PLANK); for (const x of [-.85, .85]) P(BOX, x, 1.1, .06, .09, 2.24, .62, .6, PLANK); for (let j = 0; j < 4; j++) P(BOX, 0, .07 + j * .7, .06, 1.7, .08, .6, .62, PLANK); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { if (r() < .16) continue; const h = r.r(.38, .56); P(BOX, -.69 + i * .23, .12 + j * .7 + h / 2, .14, r.r(.14, .2), h, .36, .85, WALL, 0, 0, r() < .2 ? .18 : 0, 0, 0, r.pick([0xc24a4a, 0x4f78b8, 0xd8a04a, 0x6f9a62, 0xd8ccb0, 0x8a6fd0])); } return { r: .78, h: 2.25 }; },
    kure(P) { const g = 0xe8b552, hal = (f, w) => { for (let i = 0; i < 14; i++) ids(f(i / 14 * TAU), f((i + 1) / 14 * TAU), w); }, ids = (a, b, w) => P.limb(a, b, w, .95, 7, g); P(FRUS, 0, .16, 0, .9, .32, .9, .55, WALL); P(CYL, 0, .55, 0, .16, .6, .16, .85, 7, 0, 0, 0, 0, 0, g); hal(a => [Math.cos(a) * .72, 1.5, Math.sin(a) * .72], .07); hal(a => [Math.cos(a) * .72, 1.5 + Math.sin(a) * .72, 0], .06); hal(a => [0, 1.5 + Math.cos(a) * .66, Math.sin(a) * .66], .05); P(SPH, 0, 1.5, 0, .4, .4, .4, 1, 6, 0, 0, 0, 0, .25, 0xcfe0ff); return { r: .5, h: 2.2 }; },
    durbun(P) { const g = 0xe8b552; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; P.limb([Math.sin(a) * .5, 0, Math.cos(a) * .5], [0, 1.25, 0], .07, .6, PLANK); } P.limb([-.5, .98, 0], [.42, 1.78, 0], .2, .95, 7, g); P.limb([.36, 1.73, 0], [.8, 2.11, 0], .28, .95, 7, g); P.limb([.76, 2.07, 0], [.82, 2.125, 0], .32, 1, 7, 0xffd98a); P(SPH, -.52, .96, 0, .14, .14, .14, .9, 7); return { r: .4, h: 2.1 }; },
    gnomon(P) { P(CYL, 0, .14, 0, 2.2, .28, 2.2, .6, WALL); P(CYL, 0, .34, 0, 1.6, .14, 1.6, .8, 6); for (let i = 0; i < 5; i++) { const k = i / 5; P(BOX, 0, .4 + (i + .5) * .62, -.5 + k * .95 + .35, .2, .64, 1.5 * (1 - k) + .16, .95, 7, 0, 0, 0, 0, 0, 0xe8b552); } return { r: .85, h: 3.4 }; },
    disli(P, r) { const R = r.r(1.1, 1.9), g = 0xa8843e, n = Math.round(R * 8); P(CYL, 0, .05, 0, R * 2, .1, R * 2, .6, 7, 0, 0, 0, 0, 0, g); P(CYL, 0, .08, 0, R * 1.3, .1, R * 1.3, .4, 7, 0, 0, 0, 0, 0, 0x5c4a2a); P(CYL, 0, .11, 0, R * .5, .12, R * .5, .85, 7, 0, 0, 0, 0, 0, 0xe8b552); for (let i = 0; i < n; i++) { const a = i / n * TAU; P(BOX, Math.sin(a) * (R + .08), .05, Math.cos(a) * (R + .08), .2, .1, .24, .6, 7, a, 0, 0, 0, 0, g); } return { r: .05, h: .14, soft: 1 }; },
    cark(P, r) { const g = 0xc89a4a, R = .95; P(BOX, 0, .1, 0, 1.5, .2, .6, .5, WALL); P(CYL, 0, 1.05, 0, R * 2, .2, R * 2, .8, 7, 0, Math.PI / 2, 0, 0, 0, g); P(CYL, 0, 1.05, 0, R * 1.2, .26, R * 1.2, .4, 7, 0, Math.PI / 2, 0, 0, 0, 0x5c4a2a); P(CYL, 0, 1.05, 0, .4, .5, .4, .95, 7, 0, Math.PI / 2, 0, 0, 0, 0xffd98a); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P(BOX, Math.sin(a) * (R + .08), 1.05 + Math.cos(a) * (R + .08), 0, .2, .22, .2, .85, 7, 0, 0, -a, 0, 0, g); } return { r: .75, h: 2.1 }; },
    // ışığı baktığı yöne yollayan ayna: ayağı burada, dönen yüzü görüntü katmanında
    ayna(P) { P(BOX, 0, .12, 0, .86, .24, .86, .5, WALL); P(CYL, 0, .3, 0, .56, .14, .56, .8, 6); P(CYL, 0, .66, 0, .16, .64, .16, .9, 7, 0, 0, 0, 0, 0, 0xe8b552); return { r: .44, h: 2 }; },
    tuft(P, r) { for (let i = 0; i < 4; i++) P.limb([r.r(-.2, .2), 0, r.r(-.2, .2)], [r.r(-.45, .45), r.r(.25, .6), r.r(-.45, .45)], .04, .6, 0); return { r: .05, h: .4, soft: 1 }; },
    bones(P, r) { for (let i = 0; i < 4; i++) { const a = r.r(0, 3), x = r.r(-.5, .5), z = r.r(-.5, .5); P.limb([x, .06, z], [x + Math.sin(a) * .5, .1, z + Math.cos(a) * .5], .09, .8, 6); } if (r() < .6) P(SPH, r.r(-.3, .3), .15, r.r(-.3, .3), .28, .3, .32, .85, 6); return { r: .05, h: .2, soft: 1 }; },
    rubble(P, r) { for (let i = 0; i < 5; i++) { const s = r.r(.12, .4); P(BOX, r.r(-.6, .6), s * .3, r.r(-.6, .6), s, s * .7, s, .5, WALL, r.r(0, 3), r.r(-.3, .3), r.r(-.3, .3)); } return { r: .05, h: .25, soft: 1 }; }
  };
  w.prop = (kind, x, z, yaw = 0, o = {}) => {
    const y = o.y ?? w.hAt(x, z); if (y <= VOID) return null;
    const root = M.trs(x, y, z, yaw, 0, 0, o.s || 1, o.s || 1, o.s || 1), ids = [], r = RNG((x * 91 + z * 57 + 13) | 0);
    o.tint = o.tint || r.pick(PAL[w.zoneAt(x, z) || 1].leaf); const P = (mesh, px, py, pz, sx, sy, sz, lum, mat, a = 0, b = 0, c = 0, red = 0, em = 0, tint = 0) => ids.push(add(mesh, M.mul(root, M.trs(px, py, pz, a, b, c, sx, sy, sz)), Math.min(1, lum * 1.15), mat, red, em, tint));
    P.limb = (a, b, wd, lum, mat, tint = 0) => ids.push(add(BOX, M.mul(root, M.limb(a, b, wd, wd)), lum, mat, 0, 0, tint)); P.n = () => ids.length;
    const d = PK[kind](P, r, o.s || 1, o), off = d.off ? M.pt(root, [d.off[0], 0, d.off[1]]) : [x, y, z];
    const p = { kind, x: off[0], z: off[2], y, r: d.r * (o.s || 1), h: d.h * (o.s || 1), ids, dead: false, soft: d.soft, flesh: d.flesh, gate: d.gate, uid: w.props.length }; if (d.seg) p.seg = d.seg;
    if (d.light) { const l = M.pt(root, d.light.slice(0, 3)); p.light = [l[0], l[1], l[2], d.light[3], d.light[4], d.light[5] || 0]; w.lights.push(p.light); }
    w.props.push(p); const k = cellKey(p.x, p.z); if (!w.grid.has(k)) w.grid.set(k, []); w.grid.get(k).push(p);
    return p;
  };

  // ── kapılar: sis perdeleri, kestirmeler, büyük kapı ──
  function gates() {
    const G = (id, kind, cells, o = {}) => { for (const [x, z] of cells) B[I(x, z)] = 1; const cx = cells.reduce((s, c) => s + c[0] + .5, 0) / cells.length, cz = cells.reduce((s, c) => s + c[1] + .5, 0) / cells.length; const g = { id, kind, cells, x: cx, z: cz, y: w.hAt(cx, cz), open: false, ...o }; w.gates.push(g); return g; };
    const A = (id, cx, cz, r) => {
      const cells = []; for (let z = cz - r - 3; z <= cz + r + 3; z++) for (let x = cx - r - 3; x <= cx + r + 3; x++) { const d = hyp(x - cx, z - cz); if (d >= r + .9 && d < r + 2.3 && H[I(x, z)] > VOID && !S[I(x, z)]) cells.push([x, z]); }
      const groups = []; const left = new Set(cells.map(c => c[0] + ',' + c[1])); // bitişik hücreleri ayrı perdelere ayır
      while (left.size) { const s = [...left][0].split(',').map(Number), g = [], q = [s]; left.delete(s.join()); while (q.length) { const c = q.pop(); g.push(c); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (c[0] + a) + ',' + (c[1] + b); if (left.has(k)) { left.delete(k); q.push([c[0] + a, c[1] + b]); } } } groups.push(g); }
      const ar = { id, cx: cx + .5, cz: cz + .5, r, y: w.hAt(cx, cz), gates: [] }; groups.forEach((g, i) => ar.gates.push(G(id + i, 'fog', g, { arena: id }))); w.arenas.push(ar); return ar;
    };
    A('can', 120, 104, 12); A('tazi', 40, 107, 13); A('terzi', 204, 147, 12); A('son', 118, 17, 13); A('zangoc', 141, 66, 10); A('yansi', 172, 224, 10); A('muneccim', 162, 18, 12);
    const line = (x0, z0, x1, z1) => { const c = []; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (H[I(x, z)] > VOID && !S[I(x, z)]) c.push([x, z]); return c; };
    G('bati', 'door', line(101, 199, 101, 207), { from: [-1, 0], name: 'Batı Kapısı' });
    G('dogu', 'door', line(140, 190, 140, 206), { from: [1, 0], name: 'Doğu Kapısı' });
    G('buyuk', 'great', line(117, 71, 123, 71), { name: 'Yarık Kapısı' });
    G('kule_ic', 'door', line(117, 81, 123, 81), { from: [0, -1], name: 'Kule Kapısı' });
    // boşluğun üstündeki kapılar: iki yandaki boş hücreler de kapalı, kenardan takla atıp geçilmesin
    const bos = (x0, z0, x1, z1) => { const c = []; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) c.push([x, z]); return c; };
    G('ay', 'great', bos(114, 33, 128, 33), { name: 'Ay Kapısı', need: ['ruh_muneccim'] }); G('yarik_ic', 'door', bos(112, 52, 112, 59), { from: [-1, 0], name: 'Kopuk Kapı' });
    G('cark_ic', 'door', line(168, 60, 174, 60), { from: [0, 1], name: 'Çarkhane Kapısı' });
    G('rasat_ic', 'door', line(172, 29, 182, 29), { from: [0, -1], name: 'Rasathane Kapısı' });
    G('m_goz', 'seal', line(189, 13, 189, 19), { face: [1, 0], hh: 3, n: 1, name: 'Mühürlü Kapı', hint: 'Taş mühürlü. Üstünde kapalı bir göz kazılı, ışık bekliyor.' });
    G('sarnic', 'door', line(184, 210, 193, 210), { from: [0, 1], name: 'Sarnıç Kapısı' });
    G('kilit', 'lock', line(106, 159, 108, 163).filter(c => c[0] === 108), { name: 'Paslı Kapı', key: 'anahtar' });
  }
  w.openGate = (g, silent) => { if (g.open) return; g.open = true; for (const [x, z] of g.cells) B[I(x, z)] = 0; if (g.sec) w.openSecret(g.sec); };
  w.closeGate = g => { if (!g.open) return; g.open = false; for (const [x, z] of g.cells) B[I(x, z)] = 1; };

  const free = (x, z, r = 1.2) => { const h = w.hAt(x, z); if (h <= VOID || w.solid(x, z)) return false; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (w.hAt(x + a, z + b) !== h || w.solid(x + a, z + b)) return false; let ok = true; w.near(x, z, r * .7, () => ok = false); return ok; };
  const onRoad = (x, z) => Math.abs(x - 120.5) < 2.6 && z > 138;
  function scatter(zone, kinds, n, o = {}) {
    let t = 0, c = 0; while (c < n && t++ < n * 40) {
      const i = Math.floor(rng() * WN * WN); if (Z[i] !== zone || H[i] <= VOID || S[i]) continue; const x = i % WN + rng(), z = Math.floor(i / WN) + rng();
      if (w.arenas.some(a => hyp(a.cx - x, a.cz - z) < a.r + 3) && !o.arena) continue; const k = rng.pick(kinds); const soft = k === 'tuft' || k === 'bones' || k === 'rubble';
      if (!soft && (onRoad(x, z) || !free(x, z, o.gap || 1.3)) || soft && w.solid(x, z)) continue; if (T[i] === WATER && soft && k !== 'bones') continue;
      if (o.edge) { let e = false; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (w.solid(x + a, z + b)) e = true; if (!e) continue; }
      w.prop(k, x, z, rng.r(0, TAU), { s: rng.r(.85, 1.15) }); c++;
    }
  }
  function decor() {
    const p = w.prop;
    // Eşik
    p('skull', 129, 208, 2.6, { s: 1.5 }); for (const [x, z] of [[116.5, 187], [123.5, 187], [115.6, 183.5], [124.4, 183.5]]) p('lamp', x, z, x < 120 ? 0 : Math.PI);
    for (const [x, z] of [[104.6, 187.6], [104.6, 190.5], [104.6, 193.4], [107.5, 187.6], [110.8, 187.6]]) p('column', x, z, 0, { h: rng.r(2.4, 4.2), broken: rng() < .5 });
    scatter(1, ['leaf', 'leaf', 'pine'], 13, { gap: 1.7, edge: true }); scatter(1, ['leaf'], 5, { gap: 2 }); scatter(1, ['grave', 'grave', 'cross', 'sword', 'grave'], 26); scatter(1, ['bones', 'rubble', 'bush', 'bush'], 34);
    // Kent
    for (const [x, z] of [[116.8, 164], [123.2, 153.5], [131.5, 154.3], [117.8, 150], [122.2, 140], [112, 141], [128, 141], [112, 149.5], [128.5, 149.5], [97.8, 139.8], [143.5, 137.8], [109, 119], [131.5, 119], [117.5, 128.5], [122.5, 128.5]]) p('lamp', x, z, rng.r(0, 6));
    p('gallows', 115, 143, .4); p('gallows', 126, 148.5, -.5); p('statue', 120, 143.5, Math.PI); p('cart', 122.7, 161.6, .9); p('cart', 102, 151, 2.2); p('statue', 111, 124, .8); p('statue', 129, 124, -.8);
    scatter(2, ['barrel', 'crate', 'pot', 'spike', 'cart', 'fence', 'barrel'], 46, { edge: true, gap: .9 }); scatter(2, ['rubble', 'rubble', 'bones'], 46); for (const [x, z] of [[99, 154], [102.5, 152.8], [142.5, 150.5], [140, 149], [112.8, 141.6], [127.5, 149.3], [110, 122.5], [130.5, 122.5], [111, 125.6], [129, 125.4], [136.4, 155.2]]) p('leaf', x, z, rng.r(0, 6));
    for (let i = 0; i < 4; i++) p('banner', 110 + i * 6.6, 118.6, 0);
    // Orman
    scatter(3, ['bonetree', 'tree', 'bonetree', 'ribs', 'leaf'], 62, { gap: 1.6 }); scatter(3, ['bones', 'bush', 'bones'], 70); p('skull', 60, 140, .8, { s: 1.6 }); p('skull', 47, 124, .4, { s: 1.9 }); p('skull', 84, 154, 3.6, { s: 1.3 });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .3; p(i % 2 ? 'ribs' : 'bonetree', 40.5 + Math.sin(a) * 11.6, 107.5 + Math.cos(a) * 11.6, a); }
    // Katedral
    for (let x = 158; x < 190; x += 5) if (x < 171 || x > 182) for (const z of [142.5, 152.5]) p('column', x + .5, z, 0, { h: 5.6 }); for (let z = 126; z < 166; z += 6) if (z < 138 || z > 156) for (const x of [173, 181]) p('column', x, z, 0, { h: 5 });
    for (const x of [163, 166, 169, 184, 187]) for (const z of [140.2, 154.6]) p('pew', x, z, Math.PI / 2); p('altar', 176.5, 124.8, 0); for (const [x, z] of [[157, 139.5], [157, 155], [190, 139.5], [190, 155], [174, 125], [179, 125], [174, 166], [180, 166]]) p('candles', x, z);
    scatter(4, ['statue', 'pot', 'needle', 'stump'], 14, { gap: 1.5 }); scatter(4, ['bones', 'rubble'], 34); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p('needle', 204.5 + Math.sin(a) * 10.9, 147.5 + Math.cos(a) * 10.9, a); }
    scatter(7, ['pot', 'ribs', 'grave', 'stump', 'spike'], 16); scatter(7, ['bones', 'bones', 'rubble'], 26); for (const [x, z] of [[166, 178], [186.5, 178], [166, 187.5], [186.5, 187.5]]) p('candles', x, z);
    // Çan Kulesi
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; p(i % 3 ? 'column' : 'stump', 120.5 + Math.sin(a) * 11, 104.5 + Math.cos(a) * 11, 0, { h: 2 + rng() * 3, broken: 1 }); } for (const [x, z] of [[114, 84], [126.5, 84], [114, 89.6], [126.5, 89.6]]) p('lamp', x, z);
    for (const [x, z] of [[134.9, 84.4], [134.9, 90.3], [148.2, 86.4], [148.2, 92.2], [155.6, 86.4], [155.6, 92.2], [157.5, 78.7], [163.4, 78.7], [157.5, 71.7], [163.4, 71.7], [155.7, 62.8], [155.7, 69.8], [127.2, 73.7], [114.8, 76.8], [123.6, 73.6]]) p('lamp', x, z, x > 140 ? Math.PI : 0);
    for (const [x, z] of [[135, 80.8], [139.6, 80.8], [144, 80.8], [148, 80.8], [156, 78.6], [165.8, 78.8], [156, 60.8], [161, 60.8], [165.8, 60.8], [115, 73.8]]) p('column', x, z, 0, { h: 2.2 + rng() * 2.6, broken: rng() < .6 }); for (const [x, z, a] of [[137.2, 92.8, .5], [146.6, 82.6, 3.4], [164.6, 91.8, 2.4], [164.4, 62.6, 4]]) p('ipcan', x, z, a); for (const [x, z] of [[137.4, 80.6], [141.8, 80.6], [158.4, 60.6], [163.4, 60.6]]) p('banner', x, z, 0);
    for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * TAU; if (Math.abs(angDiff(a, Math.PI / 2)) < .4 || Math.abs(angDiff(a, -.9)) < .45) continue; p(i % 2 ? 'column' : 'stump', 141.5 + Math.sin(a) * 9.5, 66.5 + Math.cos(a) * 9.5, 0, { h: 1.6 + rng() * 2.4, broken: 1 }); }
    scatter(5, ['barrel', 'crate', 'pot', 'stump', 'barrel'], 16, { edge: true, gap: 1.1 }); scatter(5, ['rubble', 'rubble', 'bones'], 26);
    // Yarık
    scatter(6, ['shard', 'sword', 'statue', 'shard', 'leaf'], 26, { gap: 1.1 }); scatter(6, ['rubble', 'bones'], 26); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; if (Math.abs(angDiff(a, 0)) < .35) continue; p('shard', 118.5 + Math.sin(a) * 12.2, 17.5 + Math.cos(a) * 12.2, a); }
    // boşlukta süzülen dev parçalar
    for (let i = 0; i < 70; i++) { const x = rng.r(84, 156), z = rng.r(-6, 84); let ok = true; for (let a = -4; a <= 4; a += 2) for (let b = -4; b <= 4; b += 2) if (w.hAt(x + a, z + b) > VOID) ok = false; if (!ok) continue; const s = rng.r(1, 4.5); floats.push(inst.length); add(rng.pick([BOX, FRUS, CONE]), M.trs(x, rng.r(-2, 6), z, rng.r(0, 6), rng.r(-.8, .8), rng.r(-.8, .8), s, s * rng.r(.8, 2.4), s * .9), .5, rng.pick([ROCK, CITY, WALL])); }
    // Batık Sarnıç: sütunlar ve fenerler suya vursun diye su kıyısında
    for (const x of [191, 197, 211, 217]) for (const z of [219, 229.5]) p('column', x + .5, z, 0, { h: 4.6 + rng() }); for (const x of [197.5, 211.5]) p('column', x, 224.5, 0, { h: 5 }); for (const [x, z] of [[203.6, 219], [205.4, 224.5], [203.6, 230], [189.2, 216], [221.4, 216], [221.6, 232.6], [189, 232.6]]) p('lamp', x, z, x > 204 ? 0 : Math.PI);
    for (const [x, z] of [[179.4, 189.6], [184.6, 189.6], [176.6, 198.6], [188.4, 198.6], [196.7, 193.7], [213.6, 193.7], [196.7, 208.6], [213.6, 208.6]]) p('lamp', x, z, x > 190 ? Math.PI : 0); for (const [x, z, a] of [[199, 194, 0], [209.4, 194.2, 1], [213.6, 199, 1.6], [197, 199.4, 1.4]]) p('ribs', x, z, a, { s: .8 }); for (const [x, z, a] of [[202.4, 193.9, .2], [213.2, 204.6, -1.4]]) p('skull', x, z, a, { s: .9 });
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; if (Math.abs(angDiff(a, Math.PI / 2)) < .3) continue; const x = 172.5 + Math.sin(a) * 9.4, z = 224.5 + Math.cos(a) * 9.4; i % 3 === 1 ? p('lamp', x, z, a + Math.PI / 2) : p(i % 2 ? 'column' : 'stump', x, z, 0, { h: 2 + rng() * 2.6, broken: 1 }); }
    scatter(8, ['pot', 'stump', 'pot'], 9, { edge: true, gap: 1.2 }); scatter(8, ['bones', 'bones', 'rubble'], 30);
    rasathane(p);
  }
  // yere kakılmış ince ışık çizgisi ve çember
  const kakma = (x0, z0, x1, z1, y, w, em, tint) => add(BOX, M.trs((x0 + x1) / 2, y + .012, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), 0, 0, w, .024, hyp(x1 - x0, z1 - z0)), .9, 10, 0, em, tint);
  const cember = (cx, cz, r, y, w, em, tint, n = 44) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + .86) / n * TAU; kakma(cx + Math.sin(a) * r, cz + Math.cos(a) * r, cx + Math.sin(b) * r, cz + Math.cos(b) * r, y, w, em, tint); } };
  function rasathane(p) {
    const BR = 0xe8b552, AY = 0x9fc4ff;
    // ön avlu
    for (const [x, z] of [[150.8, 44.4], [150.8, 49.6], [166.2, 44.4], [166.2, 49.6], [158.4, 40.7], [150.7, 53.3], [166.2, 53.3]]) p('lamp', x, z, x > 160 ? Math.PI : 0); p('kure', 161.5, 43.5, .4, { s: 1.5 }); p('durbun', 152.6, 52.4, 2.4); p('durbun', 164.2, 52, 1); p('statue', 152.4, 41.6, .6);
    // ay saati: ortadaki ibre ve yerdeki on iki çizgi
    p('gnomon', 188.5, 47.5, .5); cember(188.5, 47.5, 10.3, 10, .12, .5, BR, 60); cember(188.5, 47.5, 4.2, 10, .08, .4, BR, 34); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = Math.sin(a), c = Math.cos(a), k = i % 3 ? 8.6 : 6.6; kakma(188.5 + s * k, 47.5 + c * k, 188.5 + s * 10, 47.5 + c * 10, 10, i % 3 ? .1 : .2, .6, BR); }
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; if (Math.abs(angDiff(a, -Math.PI / 2)) < .4 || Math.abs(angDiff(a, 0)) < .4) continue; p(i % 4 === 1 ? 'lamp' : i % 3 ? 'column' : 'stump', 188.5 + Math.sin(a) * 11.4, 47.5 + Math.cos(a) * 11.4, a + Math.PI / 2, { h: 2 + rng() * 2.6, broken: rng() < .6 }); }
    // çarkhane
    for (const [x, z, s] of [[190.5, 75.5, 1.5], [179.5, 82, 1], [201, 69.5, 1.1], [186.6, 81.2, .8], [194, 69, .8]]) p('disli', x, z, rng.r(0, 1), { s }); for (const [x, z, a] of [[177, 75, Math.PI / 2], [181, 66.8, 0], [194.5, 66.8, 0], [199.4, 66.8, 0], [177, 81, Math.PI / 2]]) p('cark', x, z, a); for (const [x, z] of [[185.4, 66.7], [191.8, 66.7], [176.8, 66.8], [170.3, 71.7], [170.3, 57], [204.2, 72.4], [204.2, 78], [182, 83.6], [199, 83.6]]) p('lamp', x, z, x > 200 ? Math.PI : 0);
    // galeri: boşluğa bakan dürbünler
    for (const z of [39, 47, 55, 63, 71]) { p('durbun', 223.2, z, .3); p('lamp', 210.7, z, 0); } for (const [x, z] of [[211, 83.4], [224, 83.4], [211, 35], [224, 35]]) p('column', x, z, 0, { h: 4 + rng() }); p('kure', 222, 78, 1, { s: 1.2 });
    // arşiv: raflar. İkisi ışığın yolunda
    for (const [x, z, a] of [[211.2, 7, 0], [216, 7, 0], [218.2, 7, 0], [220.4, 7, 0], [222.6, 7, 0], [216.8, 12.4, 0], [219, 12.4, 0], [221.2, 12.4, 0], [221.4, 19.4, 0], [223.6, 19.4, 0], [192.4, 7, 0], [202.4, 7, 0], [204.6, 7, 0], [199.4, 16.5, Math.PI / 2], [203, 12.9, Math.PI / 4], [194.2, 24.6, 0], [196.4, 24.6, 0], [201.6, 24.6, 0], [203.8, 24.6, 0]]) p('raf', x, z, a); for (const [x, z] of [[209.7, 25.6], [223.8, 25.6], [191.8, 12.4], [191.8, 20.6], [206, 19.8], [209.8, 13]]) p('lamp', x, z, 0); p('kure', 194.6, 10.6, .7); for (const [x, z] of [[213.6, 7.4], [200.2, 7.2], [205.8, 26.2]]) p('candles', x, z);
    // kubbe: yere çizilmiş gökyüzü, arkada kalan kırık kaburgalar
    for (const [x, z] of [[178.8, 10.8], [187, 10.8], [187, 25.6], [178.8, 13.4]]) p('lamp', x, z, x > 180 ? Math.PI : 0); p('durbun', 185.8, 12, 2.2);
    const X = 162.5, Z0 = 18.5; cember(X, Z0, 11.2, 12, .14, .5, AY, 70); cember(X, Z0, 7.4, 12, .07, .35, AY, 54); cember(X, Z0, 3.2, 12, .1, .45, BR, 30); { const y = RNG(23), S = []; for (let i = 0; i < 26; i++) { const a = y.r(0, TAU), r = y.r(3.8, 10.6); S.push([X + Math.sin(a) * r, Z0 + Math.cos(a) * r]); add(CYL, M.box(S[i][0], 12.015, S[i][1], .26, .03, .26), 1, 10, 0, .8, 0xe6f0ff); } for (let i = 0; i < 26; i++) { let b = -1, d = 4.2; for (let j = i + 1; j < 26; j++) { const q = hyp(S[i][0] - S[j][0], S[i][1] - S[j][1]); if (q < d) { d = q; b = j; } } if (b >= 0) kakma(...S[i], ...S[b], 12, .04, .4, AY); } }
    for (let i = 0; i < 7; i++) { const a = -Math.PI * .98 + i * .245, kirik = i % 3 === 1 ? 4 : 6, f = k => { const q = k * .2, r = 13.4 * Math.cos(q) + .3; return [X + Math.sin(a) * r, 12.5 + Math.sin(q) * 9.5, Z0 + Math.cos(a) * r]; }; for (let k = 0; k < kirik; k++) add(BOX, M.limb(f(k), f(k + 1), .62 - k * .05, .5), .7, WALL, 0, 0, 0x8398d2); if (i < 6) for (const k of [2, 4]) if (k < kirik) { const b = a + .245, r = 13.4 * Math.cos(k * .2) + .3, y = 12.5 + Math.sin(k * .2) * 9.5; add(BOX, M.limb([X + Math.sin(a) * r, y, Z0 + Math.cos(a) * r], [X + Math.sin(b) * r, y, Z0 + Math.cos(b) * r], .2, .2), .9, 7, 0, 0, BR); } }
    scatter(9, ['pot', 'crate', 'stump', 'durbun'], 10, { edge: true, gap: 1.2 }); scatter(9, ['rubble', 'rubble', 'bones'], 34);
  }

  function content() {
    const K = (id, name, x, z) => { w.kors.push({ id, name, x, z, y: w.hAt(x, z), lit: false }); w.lights.push(w.kors[w.kors.length - 1].light = [x, w.hAt(x, z) + 1.1, z, 3.5, .5, 0]); };
    K('esik', 'Eşik', 120.5, 193.5); K('kent', 'Asılmışlar Meydanı', 120.5, 147.5); K('kemik', 'Kemik Ağacı', 64.5, 160.5); K('nef', 'Boğulmuş Nef', 157.5, 147.5); K('kule', 'Çan Kulesi', 120.5, 87.5); K('yarik', 'Kopuk Ada', 137.5, 38.5); K('sarnic', 'Batık Sarnıç', 179.5, 202.5); K('rasat', 'Rasathane', 156.5, 44.5); K('galeri', 'Mercek Galerisi', 217.5, 80.5);
    // uyanık düşman Kor'a 12.5 birimden yakın konmaz (world testi bakar): dinlenip kalkan oyuncu üstünde kimseyi bulmasın
    const E = (t, x, z, o) => w.spawns.push({ t, x: x + .5, z: z + .5, ...o });
    E('artik', 121, 200, { calm: 1 }); E('artik', 110, 205, { calm: 1 }); E('artik', 131, 202, { calm: 1 }); E('artik', 120, 173);
    E('artik', 119, 163); E('artik', 119, 161); E('okcu', 130, 156); E('artik', 128, 157); E('siskin', 132, 159); E('artik', 112, 161);
    E('nobetci', 105, 148); E('artik', 101, 143); E('artik', 103, 153); E('okcu', 99, 155); E('siskin', 100, 141); E('nobetci', 133, 145); E('sovalye', 139, 142); E('artik', 137, 150); E('okcu', 142, 139);
    E('okcu', 112, 121); E('okcu', 128, 121); E('nobetci', 117, 124); E('nobetci', 123, 124); E('sovalye', 120, 120);
    E('tazi', 80, 150); E('tazi', 83, 147); E('tazi', 78, 154); E('dikilmis', 72, 149); E('tazi', 55, 144); E('tazi', 52, 146); E('tazi', 56, 140); E('rahip', 71, 131); E('siskin', 68, 135); E('siskin', 74, 136); E('dikilmis', 46, 129); E('tazi', 49, 126); E('sovalye', 50, 162); E('dikilmis', 81, 181); E('artik', 91, 193);
    E('nobetci', 169, 140); E('nobetci', 169, 155); E('sovalye', 172, 147); E('rahip', 176, 128); E('artik', 174, 133); E('rahip', 186, 147); E('dikilmis', 176, 162); E('okcu', 187, 140);
    E('artik', 170, 181); E('artik', 176, 184); E('artik', 182, 180); E('siskin', 179, 186); E('sovalye', 171, 186); E('artik', 152, 190);
    E('sovalye', 118, 61); E('sovalye', 123, 64); E('rahip', 104, 49); E('dikilmis', 108, 53); E('nobetci', 119, 41); E('rahip', 123, 37); E('sovalye', 102, 52);
    // kulenin doğu kanadı
    E('nobetci', 140, 84); E('nobetci', 141, 91); E('cirak', 145, 87); E('artik', 160, 85); E('artik', 162, 89); E('siskin', 158, 91); E('cirak', 163, 81); E('sovalye', 160, 66); E('okcu', 163, 63);
    // sarnıç. Boğulanlar kalkana kadar yalnız sudaki yansımada görünür: hepsi suyun içinde durmalı
    E('artik', 200, 197); E('artik', 201, 206); E('okcu', 212, 196); E('sovalye', 207, 197); for (const [x, z] of [[209, 204], [194, 221], [200, 226], [192, 228], [209, 221], [214, 227], [218, 222]]) E('bogulan', x, z, { calm: 1 }); E('rahip', 213, 231); E('nobetci', 204, 227);
    // rasathane. Gözcü uzaktan nişan alır: önünde hep bir taş ya da sütun bulunur
    E('cark', 192, 41); E('artik', 183, 53); E('gozcu', 197, 50); E('artik', 194, 54);
    E('artik', 181, 75); E('cark', 190, 72); E('siskin', 192, 81); E('sayar', 201, 79);
    E('gozcu', 217, 36); E('nobetci', 217, 55); E('artik', 212, 61); E('cark', 217, 46); E('sayar', 211, 40);
    E('sayar', 221, 10); E('okcu', 222, 23); E('cark', 198, 12); E('rahip', 194, 21); E('nobetci', 217, 16); E('artik', 203, 21);
    const L = (id, x, z, it, n = 1) => w.items.push({ id, x: x + .5, z: z + .5, it, n, y: w.hAt(x, z) });
    L('e1', 130, 208, 'kirik'); L('e2', 107, 208, 'bicak', 5); L('e3', 105, 189, 'solgun'); L('k1', 133, 160, 'testere'); L('k2', 104, 158, 'kirik'); L('k3', 129, 132, 'tas', 2); L('k4', 98, 140, 'bomba', 3); L('k5', 143, 151, 'tas'); L('k6', 131, 119, 'mizrak'); L('k7', 109, 128, 'tas'); L('k8', 126, 132, 'yuzuk_kan');
    L('o1', 71, 130, 'orak'); L('o2', 51, 164, 'yuzuk_kurt'); L('o3', 55, 141, 'tas', 2); L('o4', 81, 184, 'kirik'); L('o5', 75, 134, 'solgun'); L('o6', 43, 131, 'tas'); L('d1', 176, 124, 'isik_kesik'); L('d2', 187, 155, 'tas', 2); L('d3', 173, 165, 'solgun'); L('d4', 184, 187, 'kirik'); L('d5', 167, 187, 'igne'); L('d6', 186, 179, 'tas', 2); L('y1', 104, 47, 'tas', 3); L('y2', 126, 64, 'solgun', 2); L('y3', 128, 43, 'kirik');
    L('c1', 147, 93, 'tas', 2); L('c2', 135, 92, 'solgun', 2); L('c3', 165, 85, 'kirik'); L('c4', 165, 70, 'tas', 3); L('c5', 116, 75, 'solgun', 2);
    L('s1', 187, 204, 'solgun', 2); L('s2', 213, 206, 'tas', 2); L('s3', 221, 219, 'tas', 3); L('s4', 190, 230, 'solgun', 3); L('s5', 213, 194, 'bomba', 3);
    L('r1', 164, 41, 'solgun', 2); L('r2', 177, 83, 'tas', 2); L('r3', 203, 67, 'bomba', 4); L('r4', 223, 68, 'tas', 3); L('r5', 211, 36, 'kul', 2); L('r6', 223, 8, 'kirik'); L('r7', 192, 26, 'tas', 3); L('r8', 179, 25, 'solgun', 3); L('r9', 188, 57, 'solgun', 2);
    w.npcs.push({ id: 'osk', name: 'Demirci Ösk', x: 107.5, z: 190.5, yaw: .5 }, { id: 'vey', name: 'Haritacı Vey', x: 123.5, z: 190, yaw: -.9 }, { id: 'mirk', name: 'Satıcı Mırk', x: 127.5, z: 143, yaw: -.8 }, { id: 'sus', name: 'Dikişsiz Rahibe', x: 158, z: 152.5, yaw: 2.6 });
    const wl = w.prop('wall', 126, 140.4, 0); // gizli avlunun kesilebilir duvarı
    if (wl) { wl.gateCells = []; for (let x = 124; x <= 127; x++) { B[I(x, 140)] = 1; wl.gateCells.push([x, 140]); } wl.id = 'gizli'; }
    w.start = { x: 120.5, z: 206.5 };
  }
  w.cutGate = p => { if (p.gateCells) for (const [x, z] of p.gateCells) B[I(x, z)] = 0; if (p.sec) w.openSecret(p.sec); };

  // ── gizli odalar: harita ve süsler bittikten sonra hazır kabuğun içine oyulur ──
  // kapısı kesilene kadar oda, eski duvarın tıpatıp aynısıyla örtülüdür
  const uncover = (k, on) => { inst[k].off = on ? 1 : 0; };
  const split = b => { // birleşik bloğu hücre hücre ayır
    if (b.per) return b.per; b.per = new Map(); uncover(b.k, 1); const q = inst[b.k].p;
    for (let c = 0; c < b.dp; c++) for (let a = 0; a < b.wd; a++) b.per.set(I(b.x + a, b.z + c), add(BOX, M.box(b.x + a + .5, b.top - b.hgt / 2, b.z + c + .5, 1, b.hgt, 1), q[0], q[1], 0, 0, q[4])); return b.per;
  };
  const clearAt = (x, z, r) => w.near(x, z, r, p => { if (p.gate || p.keep) return; p.dead = true; for (const k of p.ids) uncover(k, 1); if (p.light) p.light[4] = 0; });
  // o: {id, r:[x0,z0,x1,z1] oda, door:[[x,z]..], face:[dx,dz] kapının baktığı yön, h, t, zn, wall, kind:'fake'|'tree'|'seal'}
  function secret(o) {
    const s = { id: o.id, open: false, h: o.h, t: o.t || SLAB, zn: o.zn, cells: [], cover: [], under: [], low: new Map(), lamps: [] }, room = new Set(), door = new Set(o.door.map(c => I(...c))), all = new Set(door), wm = o.wall || WALL;
    for (let z = o.r[1]; z <= o.r[3]; z++) for (let x = o.r[0]; x <= o.r[2]; x++) { room.add(I(x, z)); all.add(I(x, z)); }
    const floor = (i, t) => add(BOX, M.box(i % WN + .5, o.h - 3.5, ((i / WN) | 0) + .5, 1, 7, 1), .78, t), blocks = new Set(); let top = 0;
    for (const i of all) { const b = S[i] ? blk[i] : null; if (b) { blocks.add(b); if (door.has(i)) top = Math.max(top, b.top - o.h); } }
    // kameranın önünde kalan yüksek duvarlar oda açılınca alçalır
    for (const i of all) for (let k = 1; k < 10; k++) { const x = i % WN + k, z = ((i / WN) | 0) + k; if (!inb(x, z)) break; const j = I(x, z); if (all.has(j) || H[j] > VOID && !S[j]) break; if (!S[j]) continue; const v = Math.max(.5, Math.round(Math.min(S[j], .35 + (k - 1) * .95 + o.h - H[j]) * 2) / 2); if (v < S[j] && blk[j]) { s.low.set(j, Math.min(v, s.low.get(j) ?? 99)); blocks.add(blk[j]); } }
    for (const b of blocks) { const per = split(b); for (const k of b.deco) if (!inst[k].off) s.cover.push(k); for (const [i, k] of per) if (room.has(i)) s.cover.push(k); else if (door.has(i)) uncover(k, 1); else if (s.low.has(i)) { s.cover.push(k); const v = s.low.get(i), q = inst[k].p, n = add(BOX, M.box(i % WN + .5, H[i] + v - (v + 7) / 2, ((i / WN) | 0) + .5, 1, v + 7, 1), q[0], q[1], 0, 0, q[4]); uncover(n, 1); s.under.push(n); } }
    s.cover = [...new Set(s.cover)];
    for (const i of room) { s.cells.push(i); }
    for (const i of door) { H[i] = o.h; S[i] = 0; T[i] = s.t; Z[i] = o.zn; B[i] = 1; floor(i, s.t); }
    // boşluğa bakan yüzlere duvar ör
    for (const i of all) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = i % WN + a, z = ((i / WN) | 0) + b, j = I(x, z); if (all.has(j) || H[j] > VOID) continue; let v = o.wh || 3; for (let k = 1; k < 10; k++) if (all.has(I(x - k, z - k))) { v = Math.min(v, .35 + (k - 1) * .95); break; } v = Math.max(.5, Math.round(v * 2) / 2); H[j] = o.h; S[j] = v; T[j] = wm; Z[j] = o.zn; const n = add(BOX, M.box(x + .5, o.h + v - (v + 7) / 2, z + .5, 1, v + 7, 1), .75, wm); uncover(n, 1); s.under.push(n); }
    { const keep = Z; for (const i of room) { const z0 = keep[i]; Z[i] = o.zn; const n = floor(i, s.t); Z[i] = z0; uncover(n, 1); s.under.push(n); } }
    // kapının kendisi
    const cx = o.door.reduce((q, c) => q + c[0] + .5, 0) / o.door.length, cz = o.door.reduce((q, c) => q + c[1] + .5, 0) / o.door.length, yaw = Math.atan2(o.face[0], o.face[1]), hh = Math.min(top || 2, o.kind === 'seal' ? 3 : 3.2); clearAt(cx + o.face[0] * 1.5, cz + o.face[1] * 1.5, .7);
    if (top > hh + .1) for (const i of door) s.cover.push(add(BOX, M.box(i % WN + .5, o.h + (hh + top) / 2, ((i / WN) | 0) + .5, 1, top - hh, 1), .8, wm));
    if (o.kind === 'seal') { const g = { id: o.id, kind: 'seal', cells: o.door, x: cx, z: cz, y: o.h, hh, open: false, sec: s, face: o.face, name: 'Mühürlü Kapı', n: o.n || 3, hint: o.hint }; w.gates.push(g); s.gate = g; }
    else { const p = w.prop(o.kind === 'tree' ? o.tree || 'leaf' : 'fake', cx, cz, o.kind === 'tree' ? .4 : yaw, { w: o.door.length, hh, mat: wm, y: o.h, s: o.s }); p.gate = 1; p.gateCells = o.door; p.id = o.id; p.sec = s; p.msg = o.msg; s.door = p; if (o.kind === 'fake' && !o.sessiz) w.wisps.push({ x: cx, z: cz, y: o.h, f: o.face, w: o.door.length, hh, s }); }
    w.secrets.push(s); if (o.kind === 'tree') { const g = B; w.openSecret(s, 1); for (const i of door) g[i] = 1; } return s;
  }
  // quiet: dünya kurulurken çağrılır, ekrana dokunmaz
  w.openSecret = (s, quiet) => {
    if (s.open) return; s.open = true; const on = !quiet && typeof R !== 'undefined' && R.ok; for (const i of s.cells) { H[i] = s.h; T[i] = s.t; Z[i] = s.zn; S[i] = 0; } for (const [i, v] of s.low) S[i] = v;
    for (const k of s.cover) { inst[k].off = 1; on && R.hide(k); } for (const k of s.under) { inst[k].off = 0; on && !s.slow && R.show(k, inst[k]); } for (const [l, v] of s.lamps) l[4] = v; on && R.zemin(w);
  };
  // odanın içine konan eşya oda açılana kadar görünmez
  const inside = (s, kind, x, z, yaw, o = {}) => { const p = w.prop(kind, x, z, yaw, { y: s.h, ...o }); p.keep = 1; for (const k of p.ids) { inst[k].off = s.open ? 0 : 1; if (!s.open) s.under.push(k); } if (p.light) { s.lamps.push([p.light, p.light[4]]); if (!s.open) p.light[4] = 0; } return p; };
  const chest = (id, x, z, yaw, main, extra, o = {}) => { const y = o.y ?? (o.sec ? o.sec.h : w.hAt(x, z)), p = { kind: 'sandik', sp: 'sandik', keep: 1, x, z, y, r: .5, h: .85, ids: [], dead: false, uid: w.props.length }, c = { id, x, z, y, yaw, main, extra, sec: o.sec || null, need: o.need || null, p }; p.c = c; if (!o.sec) clearAt(x, z, .9); w.props.push(p); const k = cellKey(x, z); if (!w.grid.has(k)) w.grid.set(k, []); w.grid.get(k).push(p); w.chests.push(c); return c; };
  // boşlukta yeni zemin
  const shelf = (cells, t, zn) => cells.map(([x, z, h]) => { const i = I(x, z), u = 1.4 + hash2(x, z) * 1.6; H[i] = h; T[i] = t; Z[i] = zn; return add(BOX, M.box(x + .5, h - u / 2, z + .5, 1, u, 1), t === GRASS ? .95 : .78, t); });

  function secrets() {
    const N = [0, 1], W_ = [1, 0], q = Math.PI / 2;
    // Eşik
    let s = secret({ id: 'g_agac', r: [107, 183, 109, 185], door: [[109, 186]], face: N, h: 0, t: DIRT, zn: 1, wall: ROCK, wh: 2, kind: 'tree', s: 1.15, msg: 'Ağacın arkası boş değilmiş.' }); chest('s_agac', 107.6, 184.3, .2, ['tas', 1], [['bicak', 6], ['solgun', 1]], { sec: s });
    s = secret({ id: 'g_kaya', r: [100, 187, 102, 190], door: [[103, 188], [103, 189]], face: W_, h: 0, t: DIRT, zn: 1, wall: ROCK, wh: 2.5, kind: 'fake', msg: 'Kaya, kaya değilmiş.' }); chest('s_kaya', 101, 188.2, q, ['tas', 2], [['bomba', 3]], { sec: s }); inside(s, 'candles', 102.4, 190.4, 0);
    // Çökmüş Kent
    s = secret({ id: 'g_bati', r: [100, 134, 103, 137], door: [[101, 138], [102, 138]], face: N, h: 2, zn: 2, kind: 'fake' }); chest('s_bati', 101.6, 135.3, 0, ['kirik', 1], [['bomba', 2], ['bicak', 5]], { sec: s }); inside(s, 'candles', 103.4, 134.7, 0);
    s = secret({ id: 'g_dogu', r: [138, 132, 141, 135], door: [[139, 136], [140, 136]], face: N, h: 2, zn: 2, kind: 'fake' }); chest('s_dogu', 139.6, 133.3, 0, ['yuzuk_golge', 1], [['tas', 2]], { sec: s }); inside(s, 'candles', 141.3, 132.7, 0); inside(s, 'bones', 138.7, 134.4, 0);
    // Çan Kulesi
    s = secret({ id: 'g_kule', r: [108, 85, 111, 88], door: [[112, 86], [112, 87]], face: W_, h: 5, zn: 5, kind: 'fake' }); chest('s_kule', 109.4, 86.6, q, ['kul', 2], [['solgun', 2], ['tas', 1]], { sec: s }); inside(s, 'candles', 109, 88.3, 0);
    s = secret({ id: 'g_kapi', r: [124, 79, 126, 81], door: [[124, 82], [125, 82]], face: N, h: 5, zn: 5, kind: 'fake' }); chest('s_kapi', 125.2, 80, .3, ['tas', 2], [['bomba', 3], ['kul', 1]], { sec: s }); inside(s, 'candles', 126.4, 79.6, 0);
    s = secret({ id: 'g_halat', r: [150, 81, 153, 84], door: [[154, 82], [154, 83]], face: W_, h: 7, zn: 5, kind: 'fake' }); chest('s_halat', 151.2, 82.8, q, ['tas', 3], [['solgun', 2], ['bomba', 3]], { sec: s }); inside(s, 'candles', 150.8, 84.3, 0); inside(s, 'bones', 152.6, 81.8, 1);
    // Kemik Ormanı
    s = secret({ id: 'g_kemik', r: [70, 179, 72, 181], door: [[73, 181]], face: W_, h: -2, t: DIRT, zn: 3, wall: ROCK, wh: 2.5, kind: 'tree', s: 1.15, msg: 'Ağacın arkası boş değilmiş.' }); chest('s_kemik', 71.3, 179.7, q, ['tas', 2], [['solgun', 2]], { sec: s });
    s = secret({ id: 'g_in', r: [34, 127, 36, 130], door: [[37, 128], [37, 129]], face: W_, h: -2, t: DIRT, zn: 3, wall: ROCK, wh: 2.5, kind: 'fake', msg: 'Kaya, kaya değilmiş.' }); chest('s_in', 35, 128.4, q, ['kirik', 1], [['tas', 2]], { sec: s }); inside(s, 'candles', 35.2, 130.4, 0); inside(s, 'bones', 36, 127.6, 0);
    // Boğulmuş Katedral
    s = secret({ id: 'g_nef', r: [186, 133, 189, 136], door: [[187, 137], [188, 137]], face: N, h: -3, zn: 4, kind: 'fake' }); chest('s_nef', 187.6, 134.3, 0, ['tas', 3], [['bomba', 3], ['kul', 1]], { sec: s }); inside(s, 'candles', 189.3, 133.7, 0);
    s = secret({ id: 'g_sunak', r: [178, 118, 181, 121], door: [[179, 122], [180, 122]], face: N, h: -3, zn: 4, kind: 'fake' }); chest('s_sunak', 179.6, 119.3, 0, ['solgun', 3], [['tas', 2]], { sec: s }); inside(s, 'candles', 178.6, 118.8, 0);
    // Unutulmuş Mahzen
    s = secret({ id: 'g_mahzen', r: [167, 172, 170, 175], door: [[168, 176], [169, 176]], face: N, h: -5, zn: 7, wall: ROCK, kind: 'fake', msg: 'Kaya, kaya değilmiş.' }); chest('s_mahzen', 168.6, 173.3, 0, ['tas', 3], [['solgun', 2], ['bomba', 2]], { sec: s }); inside(s, 'candles', 170.2, 172.9, 0);
    s = secret({ id: 'g_raf', r: [160, 177, 163, 180], door: [[164, 178], [164, 179]], face: W_, h: -5, zn: 7, wall: ROCK, kind: 'fake', msg: 'Kaya, kaya değilmiş.' }); chest('s_raf', 161.2, 178.6, q, ['tas', 3], [['kul', 2], ['solgun', 1]], { sec: s }); inside(s, 'candles', 160.8, 180.3, 0); inside(s, 'bones', 162.8, 177.8, 1);

    // Batık Sarnıç
    s = secret({ id: 'g_kemiklik', r: [203, 188, 206, 191], door: [[204, 192], [205, 192]], face: N, h: -9, zn: 8, kind: 'fake' }); chest('s_kemiklik', 204.6, 189.3, 0, ['kirik', 1], [['tas', 2], ['solgun', 2]], { sec: s }); inside(s, 'candles', 206.3, 188.8, 0); inside(s, 'bones', 203.8, 190.6, 1);
    // ── suda kalanın kapısı: duvarda görünmez, yalnız sudaki yansımada görünür. Toz da sızdırmaz ──
    s = secret({ id: 'g_su', r: [185, 223, 186, 225], door: [[187, 223], [187, 224], [187, 225]], face: W_, h: -9.5, zn: 8, kind: 'fake', sessiz: 1, msg: 'Suda gördüğün kapı gerçekmiş.' });
    const kemer = (z, su) => { const X = 188.05, f = -9.75, b = (y, dz, h, dw, l, m, e, t) => add(BOX, M.box(X, f + y, z + dz, .16, h, dw), l, m, 0, su ? -1 - e : e, t); for (const q of [-1, 1]) b(1.15, q * 1.12, 2.3, .34, .95, 6, .3, 0xd8c49a); for (let i = 0; i < 5; i++) { const a = (i - 2) * .52; b(2.3 + Math.cos(a) * .55 - .12, Math.sin(a) * 1.12, .36, .52, .95, 6, .3, 0xe6d2a6); } if (su) { b(1.2, 0, 2.3, 1.9, 1, 10, .95, 0xffb04a); b(2.5, 0, .4, 1.2, 1, 10, .95, 0xffb04a); } else { b(1.2, 0, 2.3, 1.9, .03, 0, 0, 0x070910); b(2.5, 0, .4, 1.2, .03, 0, 0, 0x070910); } };
    for (const z of [219.5, 229.5]) { clearAt(189, z, 1.2); kemer(z, 0); } { const n0 = inst.length; kemer(224.5, 1); for (let k = n0; k < inst.length; k++) s.cover.push(k); }
    // kapı açılana kadar arkadaki oda hiç yokmuş gibi durur
    const yan = w.arenas.find(a => a.id === 'yansi'), icte = (x, q) => x < 185 && q > 211 && x > 156; yan.gizli = s; for (const g of yan.gates) g.gizli = s;
    for (let k = 0; k < inst.length; k++) { const o = inst[k]; if (!o.off && icte(o.m[3], o.m[11]) && !s.cover.includes(k)) { uncover(k, 1); s.under.push(k); } } for (const l of w.lights) if (icte(l[0], l[2])) { s.lamps.push([l, l[4]]); l[4] = 0; }

    // ── rasathane: ışığı aynalarla gezdir. Gözlerden biri yolu, öteki odayı açar ──
    s = secret({ id: 'g_cark', r: [183, 62, 185, 64], door: [[184, 65], [185, 65]], face: N, h: 9, zn: 9, kind: 'fake' }); chest('s_cark', 184.4, 63.2, 0, ['tas', 4], [['solgun', 2], ['bomba', 3]], { sec: s }); inside(s, 'candles', 183.4, 62.7, 0);
    s = secret({ id: 'm_goz2', r: [194, 2, 197, 4], door: [[195, 5], [196, 5]], face: N, h: 12, zn: 9, kind: 'seal', n: 1, hint: 'Taş mühürlü. Üstünde kapalı bir göz kazılı, ışık bekliyor.' }); chest('s_goz', 195.6, 3.1, 0, ['yuzuk_kutup', 1], [['tas', 3], ['solgun', 2]], { sec: s }); inside(s, 'candles', 197.3, 2.7, 0);
    { const ay = (x, z, d, o = {}) => { clearAt(x, z, 1); const p = w.prop('ayna', x, z, 0); p.sp = 'ayna'; p.keep = 1; p.d = p.d0 = d; p.a = d * Math.PI / 4; Object.assign(p, o); return p; }, A = w.arenas.find(a => a.id === 'muneccim');
      w.puz.goz = { x: 212.5, z: 6.1, y: 12, mir: [ay(212.5, 16.5, 3), ay(212.5, 22.5, 1)], goz: [{ k: 'goz', x: 190, z: 16.5, gate: w.gates.find(g => g.id === 'm_goz') }, { k: 'goz2', x: 196, z: 6, gate: s.gate }] };
      w.puz.kubbe = [0, 1, 2, 3].map(i => { const a = (i + .5) * Math.PI / 2; return ay(A.cx + Math.sin(a) * 8.4, A.cz + Math.cos(a) * 8.4, 0, { kubbe: 1, a, a0: a }); }); }
    // ışığın geldiği pencere
    add(BOX, M.box(212.5, 13.5, 5.98, 1.1, 2.2, .1), 1, 10, 0, .9, 0xcfe0ff); for (const q of [-.68, .68]) add(BOX, M.box(212.5 + q, 13.5, 6.02, .22, 2.6, .2), .9, 7, 0, 0, 0xe8b552); add(BOX, M.box(212.5, 14.75, 6.02, 1.58, .24, .2), .9, 7, 0, 0, 0xe8b552);

    // ── çanlar: gömdükleri kişi sayısına göre sırayla ──
    s = secret({ id: 'm_can', r: [103, 122, 106, 125], door: [[107, 123], [107, 124]], face: W_, h: 5, zn: 2, kind: 'seal', n: 4, hint: 'Taş mühürlü. Üstünde dört küçük çan kazılı.' }); chest('s_can', 104.5, 123.6, q, ['yuzuk_yanki', 1], [['tas', 3]], { sec: s }); inside(s, 'candles', 104.2, 125.4, 0);
    clearAt(110, 122.5, .6); clearAt(111, 125.6, .6); // mühürlü taşın önü açık dursun
    const bells = [[114.5, 126.6, 3], [126.4, 126.8, 1], [115, 120.8, 2], [126.4, 121, 4]].map(([x, z, no]) => { clearAt(x, z, 1.1); clearAt(x + .6, z + .6, .5); const p = w.prop('canlik', x, z, Math.PI / 4, { no }); p.sp = 'can'; p.keep = 1; p.no = no; p.part = p.ids.slice(...p.seg); return p; });
    const stele = (id, x, z, txt, yaw = Math.PI / 4) => { clearAt(x, z, .8); const p = w.prop('stele', x, z, yaw); p.keep = 1; w.notes.push({ id, x, z, y: p.y, txt }); return p; };
    stele('n_can', 117.4, 125.6, '“Dört çan, dört kış. Her kış bir öncekinden bir kişi fazla gömdük. Çanları da o sırayla çaldık.”'); w.puz.can = { bells, gate: s.gate };
    // ── zangocun odası: dört çan direği. İpler zangocun elinde, kesilen çan susar ──
    w.puz.zangoc = { bells: [[135.2, 60.4, 1], [147.2, 60.2, 3], [147.6, 72.4, 2], [139, 73.8, 4]].map(([x, z, no]) => { clearAt(x, z, 1.2); const p = w.prop('ipcan', x, z, Math.atan2(z - 66.5, 141.5 - x)); p.sp = 'ip'; p.keep = 1; p.no = no; p.part = p.ids.slice(...p.seg); p.lum = p.light[4]; return p; }) };
    stele('n_zangoc', 157.2, 70.4, '“Çanlar onun değil, iplerin. İpi kes, çan susar. O çekerken kesersen kendisi de düşer.”');
    stele('n_sarnic', 186.4, 200.4, '“Burada boğulanlar kalkmadı, yalnız üstlerini su örttü. Suya bak, hâlâ ayaktalar.”'); stele('n_ayna', 203.4, 215.6, '“Duvarda iki kemer var, suda üç. Su yalan söylemez.”');
    stele('n_olcu', 178.6, 43.6, '“Ay\'ı her gece ölçtük. Bir gece ölçü ikiye çıktı. Hesabı yanlış yaptık sandık, cetveli kırdık.”'); stele('n_goz', 214.6, 17.8, '“Ayna ışığı baktığı yere yollar. Vurursan başka yere bakar. Işık kitaptan geçmez.”');
    stele('n_goz2', 204.8, 10, '“Arşivin iki gözü var. Biri yolu açar, öteki sakladığımızı.”'); stele('n_muneccim', 179.6, 22.2, '“Gideceğin yeri o senden önce bilir, yürüdüğün yöne bakması yeter. Işığını bir ayna geri verirse o da görmez olur.”');
    // ── heykeller: duvardaki gölgenin boyuna kadar kısaltılır ──
    s = secret({ id: 'm_heykel', r: [166, 133, 169, 136], door: [[167, 137], [168, 137]], face: N, h: -3, zn: 4, kind: 'seal', n: 3, hint: 'Taş mühürlü. Üstünde üç gölge kazılı.' }); chest('s_heykel', 167.6, 134.3, 0, ['ok_catal', 1], [['tas', 4]], { sec: s }); inside(s, 'candles', 169.3, 133.8, 0);
    clearAt(157, 139.5, .5); clearAt(163, 140.2, .5); clearAt(166, 140.2, .5);
    const idols = [[157, 2], [160.2, 3], [163.4, 1]].map(([x, tgt]) => {
      clearAt(x, 139.6, .9); const p = w.prop('idol', x, 139.6, 0); p.sp = 'heykel'; p.keep = 1; p.lv = 4; p.tgt = tgt; p.segs = [0, 1, 2, 3].map(i => p.ids.slice(p.seg[i], p.seg[i + 1]));
      const X = x + .25, f = -3, z = 138.03, d = (mesh, y, a, b) => add(mesh, M.box(X, f + y, z, a, b, .07), .02, 0, 0, 0, 0x070910); d(BOX, .2, .95, .36); if (tgt > 0) d(FRUS, .72, .8, .58); if (tgt > 1) d(FRUS, 1.28, .62, .42); if (tgt > 2) d(BOX, 1.76, 1.06, .42); if (tgt > 3) d(SPH, 2.26, .44, .5); return p;
    });
    clearAt(165.6, 139.4, .7); const mum = w.prop('kandil', 165.5, 139.2, 0); mum.keep = 1; stele('n_heykel', 155.9, 141.9, '“Gölgeler neyin kalması gerektiğini bilir. Fazlasını al, sonra kandili yak.”'); w.puz.heykel = { idols, mum, gate: s.gate };
    // ── Yarık: kenarın altındaki çıkıntı ──
    const edge = z => { for (let x = 106; x < 125; x++) if (H[I(x, z)] > VOID) return x; return 0; }, e0 = edge(60), led = []; for (let z = 60; z <= 64; z++) for (let a = 1; a <= 2; a++) led.push([edge(z) - a, z, 7]); { const e5 = edge(65), e4 = edge(64); for (let x = e4 - 2; x < e5; x++) led.push([x, 65, x < e5 - 1 ? 7 : 7.5]); } shelf(led.filter(([x, z], i, L) => H[I(x, z)] <= VOID && L.findIndex(c => c[0] === x && c[1] === z) === i), SLAB, 6); chest('s_cikinti', e0 - 1.1, 60.6, .5, ['tas', 4], [['solgun', 3]]);
    // ── fenerler: sıcaklar sönünce boşluktaki köprü görünür ──
    const isl = []; for (let z = 46; z <= 54; z++) for (let x = 84; x <= 92; x++) if (hyp(x - 88, z - 50) < 3.5) isl.push([x, z, 8.5]); const br = []; for (let x = 91; x < 102; x++) for (const z of [50, 51]) if (H[I(x, z)] <= VOID && !isl.some(c => c[0] === x && c[1] === z)) br.push([x, z]);
    for (const k of floats) { const m = inst[k].m; if ([...isl, ...br].some(c => hyp(c[0] + .5 - m[3], c[1] + .5 - m[11]) < 4.6)) uncover(k, 1); }
    shelf(isl, GRASS, 6); const bs = { id: 'm_fener', open: false, slow: 1, h: 8.5, t: SLAB, zn: 6, cells: br.map(c => I(...c)), cover: [], under: [], low: new Map(), lamps: [] }; bs.tiles = br.map(([x, z]) => { const n = add(BOX, M.box(x + .5, 8.42, z + .5, .84, .16, .84), 1, 10, 0, .8, 0x8fb4ff); uncover(n, 1); bs.under.push(n); return [x, z, n]; }).sort((a, b) => b[0] - a[0]); w.secrets.push(bs);
    chest('s_fener', 87.6, 49.6, q, ['W:fenersiz', 1], [['tas', 4]], { need: bs }); w.prop('leaf', 86.6, 52.2, 1, { y: 8.5 });
    const lamps = [[107, 47, 0], [110.3, 50.4, 0], [104, 54, 0], [102.4, 48.5, 1], [101.6, 52.4, 1], [107.6, 54.6, 1]].map(([x, z, cold]) => { clearAt(x, z, .8); const p = w.prop('fener', x, z, Math.PI / 4, { col: cold ? 0x7fb0ff : 0xff9a3c, soguk: cold }); p.sp = 'fener'; p.keep = 1; p.cold = !!cold; p.lum = p.light[4]; return p; });
    stele('n_fener', 106, 50.2, '“Sıcak ışık titrer ve yalan söyler. Soğuk ışık kıpırdamaz, yolu hatırlar.”'); w.puz.fener = { lamps, sec: bs };
    // ── sandık kılığında bekleyenler ──
    const mim = (x, z, yaw, once, drop) => { clearAt(x, z, .9); w.spawns.push({ t: 'sandik', x, z, yaw, calm: 1, once, drop }); }; mim(104.6, 162.6, 0, 't_kent', [['tas', 2], ['solgun', 2]]); mim(59.4, 150.8, .7, 't_orman', [['tas', 2], ['bomba', 4]]); mim(186, 183.4, -q, 't_mahzen', [['yuzuk_ac', 1], ['solgun', 2]]);
  }
  // yakındaki suyun yüksekliği (yansıma düzlemi)
  w.waterNear = (x, z) => { let b = null, bd = 1e9; for (let j = -18; j <= 18; j += 2) for (let i = -18; i <= 18; i += 2) { const X = Math.floor(x) + i, Y = Math.floor(z) + j; if (inb(X, Y) && T[I(X, Y)] === WATER && H[I(X, Y)] > VOID) { const d = i * i + j * j; if (d < bd) { bd = d; b = H[I(X, Y)]; } } } return b; };
  w.dropCell = (x, z) => { H[I(x, z)] = VOID; };
  w.setH = (x, z, h) => { H[I(x, z)] = h; };
  w.I = I;
  return w;
})();
