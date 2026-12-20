'use strict';
// ───────────── logo: yüksek kontrastlı, sivri harfler; yatay çizgilerle taranmış, tek temiz kesikle ayrılmış ─────────────
const Logo = (() => {
  const W = 1800, H = 420, TOP = 96, BOT = 322, CH = BOT - TOP; let sprite = null;
  // değişken kalınlıkta şerit: pts = [x, y, kalınlık]
  const ribbon = (c, pts) => {
    const L = [], R = []; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = pts[i][2] / 2; L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); R.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]); }
    c.beginPath(); c.moveTo(...L[0]); for (const p of L.slice(1)) c.lineTo(...p); for (const p of R.reverse()) c.lineTo(...p); c.closePath(); c.fill();
  };
  const poly = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  // dik gövde: uçları açılan, ucunda sivri tırnak
  const stem = (c, x, w, up = 0, dn = 0) => {
    const t = TOP, b = BOT, h = w / 2, f = w * .62; c.beginPath(); c.moveTo(x - h - f, t - 5); c.quadraticCurveTo(x - h * .5, t + 5, x, t - up); c.quadraticCurveTo(x + h * .5, t + 5, x + h + f, t - 5);
    c.quadraticCurveTo(x + h, t + 10, x + h * .86, t + CH * .3); c.lineTo(x + h * .86, b - CH * .3); c.quadraticCurveTo(x + h, b - 10, x + h + f, b + 5); c.quadraticCurveTo(x + h * .5, b - 5, x, b + dn); c.quadraticCurveTo(x - h * .5, b - 5, x - h - f, b + 5); c.quadraticCurveTo(x - h, b - 10, x - h * .86, b - CH * .3); c.lineTo(x - h * .86, t + CH * .3); c.quadraticCurveTo(x - h, t + 10, x - h - f, t - 5); c.fill();
  };
  const bez = (p, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n * (p.length - 1), s = Math.min(p.length - 2, Math.floor(k)), t = k - s, P = j => p[Math.max(0, Math.min(p.length - 1, j))], q = j => { const a = P(s - 1)[j], b = P(s)[j], d = P(s + 1)[j], e = P(s + 2)[j]; return .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); }; return [q(0), q(1), Math.max(1, q(2))]; });
  const arm = (c, x0, x1, y, th, s) => poly(c, x0, y - th / 2, x1 - 16, y - th / 2, x1 + 4, y - s * 30 - th / 2, x1, y + th * .6, x0, y + th / 2); // ince kol, ucu kanca
  const S = 34, t = 9, G = {
    S: [128, (c, x) => { ribbon(c, bez([[x + 112, TOP + 46, 2], [x + 104, TOP + 14, 12], [x + 66, TOP - 2, 11], [x + 22, TOP + 26, 24], [x + 22, TOP + 72, 33], [x + 66, TOP + CH * .5, 38], [x + 108, TOP + CH * .68, 33], [x + 104, BOT - 28, 24], [x + 58, BOT + 3, 11], [x + 18, BOT - 12, 12], [x + 8, BOT - 48, 2]], 70)); }],
    E: [122, (c, x) => { stem(c, x + 24, S); arm(c, x + 24, x + 112, TOP + 2, t, -1); arm(c, x + 24, x + 114, BOT - 2, t, 1); poly(c, x + 30, TOP + CH * .47, x + 78, TOP + CH * .47, x + 88, TOP + CH * .47 - 20, x + 88, TOP + CH * .47 + 28, x + 78, TOP + CH * .47 + t, x + 30, TOP + CH * .47 + t); }],
    L: [116, (c, x) => { stem(c, x + 24, S, 26); arm(c, x + 24, x + 112, BOT - 2, t, 1.5); }],
    N: [164, (c, x) => { poly(c, x + 18, TOP, x + 18 + t, TOP, x + 18 + t, BOT + 2, x + 30, BOT + 6, x, BOT + 6, x + 18, BOT - 6); poly(c, x - 6, TOP - 8, x + 34, TOP - 2, x + 152, BOT - 20, x + 150, BOT + 58, x + 138, BOT); poly(c, x + 144, TOP, x + 144 - t * .2, TOP, x + 128, TOP - 6, x + 168, TOP - 6, x + 144 + t, TOP + 8, x + 144 + t, BOT + 24, x + 144, BOT - 4); }],
    O: [176, (c, x) => { const cx = x + 86, cy = (TOP + BOT) / 2; c.beginPath(); c.ellipse(cx, cy, 84, CH / 2 + 7, 0, 0, TAU); c.ellipse(cx, cy, 50, CH / 2 - 4, -.12, 0, TAU, true); c.fill(); }],
    T: [150, (c, x) => { stem(c, x + 74, S, 0, 66); poly(c, x - 2, TOP - 4, x + 150, TOP - 4, x + 156, TOP + 42, x + 140, TOP + t, x + 8, TOP + t, x - 8, TOP + 42); }],
    M: [206, (c, x) => { poly(c, x + 20, TOP, x + 28, TOP, x + 28, BOT - 8, x + 40, BOT + 6, x + 4, BOT + 6, x + 20, BOT - 8); poly(c, x - 2, TOP - 8, x + 42, TOP - 2, x + 108, BOT - 44, x + 100, BOT + 6); poly(c, x + 100, BOT + 6, x + 98, BOT - 34, x + 164, TOP - 2, x + 172, TOP - 2); stem(c, x + 178, S); }],
    Y: [160, (c, x) => { poly(c, x - 10, TOP - 8, x + 40, TOP - 8, x + 92, TOP + CH * .56, x + 70, TOP + CH * .62); poly(c, x + 82, TOP + CH * .6, x + 78, TOP + CH * .5, x + 138, TOP, x + 124, TOP - 8, x + 170, TOP - 8, x + 148, TOP + 2); poly(c, x + 66, TOP + CH * .5, x + 96, TOP + CH * .5, x + 96, BOT - 30, x + 112, BOT + 6, x + 81, BOT - 2, x + 50, BOT + 6, x + 66, BOT - 30); }]
  };
  function build() {
    const m = document.createElement('canvas'); m.width = W; m.height = H; const c = m.getContext('2d'), word = 'SELENOTOMY', gap = 24, kern = { LE: -14, NO: -6, OT: -14, TO: -20, OM: -4, MY: -4 }; let sum = 0; [...word].forEach((q, i) => sum += G[q][0] + (i < 9 ? gap + (kern[q + word[i + 1]] || 0) : 0)); let x = (W - sum) / 2; c.fillStyle = '#fff';
    [...word].forEach((q, i) => { G[q][1](c, x); x += G[q][0] + gap + (kern[q + word[i + 1]] || 0); });
    // boya: kemik rengi, aşağı indikçe ateşin ışığı
    const s = document.createElement('canvas'); s.width = W; s.height = H; const g = s.getContext('2d'), gr = g.createLinearGradient(0, TOP - 20, 0, BOT + 60);[[0, '#d9d6cc'], [.35, '#f3ead6'], [.66, '#ffcf94'], [.84, '#ff8f45'], [1, '#c43a1e']].forEach(q => gr.addColorStop(...q));
    g.fillStyle = gr; g.globalAlpha = .5; g.fillRect(0, 0, W, H); g.globalAlpha = 1; for (let y = 0, r = 0; y < H; y += 6, r++) { let X = -hash2(r, 3) * 40; while (X < W) { const l = 14 + hash2(r, X | 0) * 34, b = .72 + .28 * hash2(X | 0, r * 7); g.globalAlpha = b; g.fillRect(X, y, l, 4); X += l + 3; } } g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); sprite = s;
  }
  // t: zaman. Kelime tek çizgiyle ikiye ayrılır, yarımlar yalnızca birkaç piksel kayar. o.cizgi: false ise kesik çizgisini sayfa çizer; o.ac: yarımları ayrıca açar
  // döner: çizginin ne kadarı çizildi (f) ve ne kadar kızgın (hot)
  return (cv, t, o = {}) => {
    if (!sprite) build(); if (cv.width !== W) { cv.width = W; cv.height = H; } const g = cv.getContext('2d'), k = t < .9 ? 0 : 1 - Math.pow(1 - Math.min(1, (t - .9) / .7), 3), d = k * (6 + Math.sin(t * .8) * 1.2) + (o.ac || 0), yA = 250, yB = 176; g.clearRect(0, 0, W, H);
    for (const q of [-1, 1]) { g.save(); g.beginPath(); if (q < 0) { g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, yB - 1.5 * k); g.lineTo(0, yA - 1.5 * k); } else { g.moveTo(0, H); g.lineTo(W, H); g.lineTo(W, yB + 1.5 * k); g.lineTo(0, yA + 1.5 * k); } g.clip(); g.globalAlpha = Math.min(1, t / .8); g.drawImage(sprite, q * -d, q * d * .35); g.restore(); }
    const f = Math.max(0, Math.min(1, (t - .75) / .35)), hot = .55 + .2 * Math.sin(t * 3.1) + .12 * Math.sin(t * 7.7) + Math.max(0, 1 - Math.abs(t - 1.1) * 2) * .6; if (f > 0 && o.cizgi !== false) { const l = g.createLinearGradient(0, 0, W, 0); l.addColorStop(0, 'rgba(255,80,40,0)'); l.addColorStop(.12, `rgba(255,96,48,${hot})`); l.addColorStop(.5, `rgba(255,190,120,${hot})`); l.addColorStop(.88, `rgba(255,96,48,${hot})`); l.addColorStop(1, 'rgba(255,80,40,0)'); g.strokeStyle = l; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, yA); g.lineTo(W * f, yA + (yB - yA) * f); g.stroke(); } return { f, hot };
  };
})();
