'use strict';
// ───────────── gamepad tuş simgeleri: Xbox'ta dolu renkli düğme, PlayStation'da koyu düğme üstünde şekil ─────────────
const Tus = (() => {
  const AMB = '#ffb454', KOYU = '#0a0d16', RENK = { A: '#78c24a', B: '#ee5a52', X: '#4b9bea', Y: '#f4be3c' }, SONY = { A: '#8fb4f2', B: '#ff7a8c', X: '#eaa0da', Y: '#5fd3ae' };
  // harfler çizgiyle: [en, yol], boy 1. Yollar yalnız M L Q Z ve mutlak sayı çifti, her yere taşınıp çevrilebilsin
  const HARF = {
    A: [.8, 'M0 1L.4 0L.8 1M.15 .66L.65 .66'], B: [.64, 'M0 .48L.33 .48Q.58 .48 .58 .24Q.58 0 .33 0L0 0L0 1L.36 1Q.64 1 .64 .74Q.64 .48 .33 .48'], X: [.72, 'M0 0L.72 1M.72 0L0 1'], Y: [.76, 'M0 0L.38 .5L.76 0M.38 .5L.38 1'],
    L: [.5, 'M0 0L0 1L.5 1'], R: [.62, 'M0 1L0 0L.34 0Q.62 0 .62 .27Q.62 .54 .34 .54L0 .54M.32 .54L.62 1'], T: [.66, 'M0 0L.66 0M.33 0L.33 1'], 1: [.28, 'M0 .2L.28 0L.28 1'], 2: [.56, 'M.02 .24Q.06 0 .29 0Q.54 0 .54 .26Q.54 .44 .36 .62L0 1L.56 1'], 3: [.56, 'M.03 .13Q.12 0 .29 0Q.53 0 .53 .24Q.53 .47 .24 .47Q.56 .47 .56 .74Q.56 1 .28 1Q.08 1 0 .86'],
  };
  const tasi = (d, f) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => f(+x, +y).map(v => +v.toFixed(2)).join(' '));
  const yaz = (s, cx, cy, h) => { let x = cx - ([...s].reduce((a, c) => a + HARF[c][0], 0) + .26 * (s.length - 1)) * h / 2, d = ''; for (const c of s) { const x0 = x; d += tasi(HARF[c][1], (a, b) => [x0 + a * h, cy + (b - .5) * h]); x += (HARF[c][0] + .26) * h; } return d; };
  const dolap = (x, y, r) => { let d = `M${x} ${y - r}`; const q = 8; for (let i = 1; i <= q; i++) { const a = i / q * Math.PI * 2, b = a - Math.PI / q, R = r / Math.cos(Math.PI / q); d += `Q${(x + Math.sin(b) * R).toFixed(2)} ${(y - Math.cos(b) * R).toFixed(2)} ${(x + Math.sin(a) * r).toFixed(2)} ${(y - Math.cos(a) * r).toFixed(2)}`; } return d + 'Z'; };
  const OMUZ = 'M11 4L29 4Q32 4 32 7L32 17Q32 20 29 20L5 20Q2 20 2 17L2 13Q2 4 11 4Z', TETIK = 'M15 1.5L28 1.5Q31.5 1.5 31.5 5L31.5 19Q31.5 22.5 28 22.5L6 22.5Q2.5 22.5 3 19Q5 1.5 15 1.5Z', KOL = 'M8.6 1.5L15.4 1.5L15.4 7.4L12 10.8L8.6 7.4Z', ARTI = 'M8.6 1.5L15.4 1.5L15.4 8.6L22.5 8.6L22.5 15.4L15.4 15.4L15.4 22.5L8.6 22.5L8.6 15.4L1.5 15.4L1.5 8.6L8.6 8.6Z', HAP = 'M12 10.5Q15.5 10.5 15.5 14L15.5 19Q15.5 22.5 12 22.5Q8.5 22.5 8.5 19L8.5 14Q8.5 10.5 12 10.5Z';
  const YON = { DU: 0, DR: 1, DD: 2, DL: 3 }, don = (d, n) => { for (; n > 0; n--) d = tasi(d, (x, y) => [24 - y, x]); return d; };
  // simge = { w: en (boy 24), p: [[yol, dolgu, çizgi, kalınlık]] }
  const yap = (k, ps) => {
    const ac = ps ? '#e6ecf8' : '#c9d3e8', zem = ps ? '#121931' : '#c9d3e8', kn = ps ? '#8391b8' : null, ya = ps ? ac : KOYU;
    if (RENK[k]) return { w: 24, p: ps ? [[dolap(12, 12, 11), '#121931', '#5d6a90', 1.5], [{ A: 'M7.6 7.6L16.4 16.4M16.4 7.6L7.6 16.4', B: dolap(12, 12, 5.3), X: 'M7.6 7.6L16.4 7.6L16.4 16.4L7.6 16.4Z', Y: 'M12 6.2L17.4 15.6L6.6 15.6Z' }[k], null, SONY[k], 2.3]] : [[dolap(12, 12, 11.5), RENK[k], null, 0], [yaz(k, 12, 12, 11), null, KOYU, 2.8]] };
    if (/^[LR][BT]$/.test(k)) { const s = k[0], t = k[1] === 'T', d = t ? TETIK : OMUZ; return { w: 34, p: [[s === 'L' ? d : tasi(d, (x, y) => [34 - x, y]), zem, kn, 1.6], [yaz(ps ? s + (t ? 2 : 1) : k, t ? s === 'L' ? 18 : 16 : 17, 12.2, t ? 10.5 : 9.5), null, ya, 2.3]] }; }
    if (/^[LR]S$/.test(k)) return { w: 24, p: [[dolap(12, 12, 11), '#121931', ac, 1.5], [dolap(12, 12, 7.6), zem, ps ? ac : null, 1.3], [yaz(k[0], 12.2, 12, 7.4), null, ya, 2]] };
    if (/^[LR]3$/.test(k)) return { w: 24, p: [[dolap(12, 14.6, 8.7), zem, ps ? ac : null, 1.5], [yaz(ps ? k : k[0], 12, 14.6, ps ? 7 : 8), null, ya, ps ? 1.7 : 2.1], ['M7.2 .2L16.8 .2L12 5Z', AMB, null, 0]] };
    if (k in YON) return { w: 24, p: [...(ps ? [0, 1, 2, 3].map(i => [don(KOL, i), '#121931', '#8391b8', 1.4]) : [[ARTI, '#232c48', ac, 1.5]]), [don(KOL, YON[k]), AMB, ps ? AMB : null, 1.4]] };
    if (k === 'Select') return { w: 24, p: ps ? [[HAP, '#121931', ac, 1.6], ['M12 1.5L12 7M5.6 3.4L8.4 8M18.4 3.4L15.6 8', null, ac, 1.8]] : [[dolap(12, 12, 11), '#232c48', ac, 1.5], ['M6.6 6.6L13.8 6.6L13.8 13.8L6.6 13.8Z', null, ac, 1.7], ['M10.2 10.2L17.4 10.2L17.4 17.4L10.2 17.4Z', '#232c48', ac, 1.7]] };
    if (k === 'Start') return { w: 24, p: ps ? [[HAP, '#121931', ac, 1.6], ['M7 1.4L17 1.4M7 4.4L17 4.4M7 7.4L17 7.4', null, ac, 1.6]] : [[dolap(12, 12, 11), '#232c48', ac, 1.5], ['M7 8L17 8M7 12L17 12M7 16L17 16', null, ac, 2]] };
    return null;
  };
  const on = {}, al = (k, ps) => on[k + (ps ? 1 : 0)] || (on[k + (ps ? 1 : 0)] = yap(k, ps));
  const AD = { A: 'Cross', B: 'Circle', X: 'Square', Y: 'Triangle', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', LS: 'L', RS: 'R', Select: 'Share', Start: 'Options' }, XAD = { Select: 'View', Start: 'Menu' }, DAD = { DU: 'D-pad up', DR: 'D-pad right', DD: 'D-pad down', DL: 'D-pad left' };
  const ad = (k, ps) => ps === 2 && k === 'Select' ? 'Create' : DAD[k] || (ps ? AD[k] : XAD[k]) || k;
  // yazının içine: boyu yazıya uyar
  const html = (k, ps) => { const s = al(k, ps); return `<svg class="tus" viewBox="0 0 ${s.w} 24" style="width:${s.w / 16}em" role="img" aria-label="${ad(k, ps)}">${s.p.map(([d, f, c, w]) => `<path d="${d}" fill="${f || 'none'}"${c ? ` stroke="${c}" stroke-width="${w}"` : ''}/>`).join('')}</svg>`; };
  // tuvale: x sol kenar, y orta. Enini döndürür
  const en = (k, ps, h) => al(k, ps).w * h / 24;
  const ciz = (g, k, ps, x, y, h) => { const s = al(k, ps), q = h / 24; s.y = s.y || s.p.map(p => new Path2D(p[0])); g.save(); g.translate(x, y - h / 2); g.scale(q, q); g.lineCap = g.lineJoin = 'round'; s.p.forEach(([, f, c, w], i) => { if (f) { g.fillStyle = f; g.fill(s.y[i]); } if (c) { g.strokeStyle = c; g.lineWidth = w; g.stroke(s.y[i]); } }); g.restore(); return s.w * q; };
  return { html, ciz, en, ad, NO: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', 'DU', 'DD', 'DL', 'DR'], RE: /\b(LB|RB|LT|RT|LS|RS|L3|R3|DU|DR|DD|DL|Select|Start|[ABXY])\b/g, sony: id => /dual ?sense|0ce6|0df2/i.test(id || '') ? 2 : /054c|dual ?shock|playstation|sony/i.test(id || '') ? 1 : 0 }; // 1: PS3 ve PS4, 2: PS5
})();
