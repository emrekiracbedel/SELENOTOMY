'use strict';
// Oyunun bütün simgelerini tek çizimden üretir: logodaki S, harflerle dokunmuş, kor bir kesikle ikiye ayrılmış.
// Windows (masaustu/simge.ico), iPhone (simge + açılış resmi), Android (zemin + ön katman). Çalıştırma: npx electron masaustu/simge.js
const { app, BrowserWindow } = require('electron'), fs = require('fs'), zlib = require('zlib'), path = require('path'), kok = path.join(__dirname, '..'), oku = f => fs.readFileSync(path.join(kok, 'js', f), 'utf8');
// harfin kendisi oyundaki logodan gelir
const logo = oku('10a-logo.js'), a = logo.indexOf('const W = 1800'), b = logo.indexOf('function build()'); if (a < 0 || b < 0) throw Error('10a-logo.js içinde harfler bulunamadı');
const cizim = `${oku('01-math.js').replace("'use strict';", '')}\nconst HARF = (() => { ${logo.slice(a, b)} return G; })();` + String.raw`
const N = 1024, yA = 622, yB = 402, RENK = [[0, '#d9d6cc'], [.35, '#f3ead6'], [.66, '#ffcf94'], [.84, '#ff8f45'], [1, '#c43a1e']];
const tuval = (n = N) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return [c, g]; };
const zemin = g => { g.fillStyle = '#05070d'; g.fillRect(-N, -N, N * 3, N * 3); const r = g.createRadialGradient(512, 1080, 0, 512, 1080, 720); r.addColorStop(0, 'rgba(220,70,30,.5)'); r.addColorStop(1, 'rgba(196,58,30,0)'); g.fillStyle = r; g.fillRect(-N, -N, N * 3, N * 3); };
const kivilcim = (g, n = 40) => { for (let i = 0; i < n; i++) { const x = 512 + (hash2(i, 1) - .5) * 900, y = 980 - Math.pow(hash2(i, 2), 1.6) * 900, l = 14 + hash2(i, 4) * 34, e = (hash2(i, 5) - .5) * .9; g.strokeStyle = ['#ffb45e', '#ff7a36', '#ffd9a0'][i % 3]; g.globalAlpha = .35 + .65 * hash2(i, 6); g.lineWidth = 3 + hash2(i, 7) * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(e) * l, y - Math.cos(e) * l); g.stroke(); } g.globalAlpha = 1; };
// ch: dokudaki harf boyu, 0 ise düz boya (küçük simgeler); kalin: harfe eklenen kenar
const harf = (ol, ch, kalin) => {
  const [m, c] = tuval(); c.translate(512, 512); c.scale(ol, ol); c.translate(-61, -209); c.fillStyle = c.strokeStyle = '#fff'; if (kalin) { const f = c.fill.bind(c); c.lineJoin = 'round'; c.lineWidth = kalin; c.fill = () => { f(); c.stroke(); }; } HARF.S[1](c, 0);
  const [s, g] = tuval(), q = g.createLinearGradient(0, 100, 0, 930); RENK.forEach(k => q.addColorStop(...k)); g.fillStyle = '#05070d'; g.fillRect(0, 0, N, N); g.fillStyle = q; g.globalAlpha = ch ? .62 : 1; g.fillRect(0, 0, N, N);
  if (ch) { const d = m.getContext('2d').getImageData(0, 0, N, N).data, cw = ch * .56, GL = '=+*xX%#@&$8B'; g.font = 'bold ' + ch * 1.16 + 'px Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let y = ch / 2, r = 0; y < N; y += ch, r++) for (let x = cw / 2, n = 0; x < N; x += cw, n++) { if (!d[((y | 0) * N + (x | 0)) * 4 + 3]) continue; g.globalAlpha = .78 + .22 * hash2(n * 5, r); g.fillText(GL[Math.floor(hash2(n, r * 3) * GL.length)], x, y); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); return s;
};
const kes = (g, s, ara) => { for (const q of [-1, 1]) { g.save(); g.beginPath(); g.moveTo(0, q < 0 ? 0 : N); g.lineTo(N, q < 0 ? 0 : N); g.lineTo(N, yB + q * ara); g.lineTo(0, yA + q * ara); g.clip(); g.drawImage(s, q * -30, q * 10); g.restore(); } };
const hat = (g, w) => { const l = g.createLinearGradient(0, 0, N, 0); [[0, 'rgba(255,80,40,0)'], [.1, 'rgba(255,96,48,.95)'], [.5, 'rgba(255,205,140,1)'], [.9, 'rgba(255,96,48,.95)'], [1, 'rgba(255,80,40,0)']].forEach(k => l.addColorStop(...k)); g.save(); g.shadowColor = '#ff4a20'; g.shadowBlur = 26; g.strokeStyle = l; g.lineWidth = w; g.beginPath(); g.moveTo(0, yA); g.lineTo(N, yB); g.stroke(); g.restore(); };
const ESAS = { ol: 3.7, ch: 24, kalin: 0, ara: 9, cizgi: 9 }, UFAK = { ol: 3.85, ch: 0, kalin: 9, ara: 26, cizgi: 34 };
const katman = (o, arka) => { const [c, g] = tuval(); if (arka) { zemin(g); if (o.ch) kivilcim(g); } kes(g, harf(o.ol, o.ch, o.kalin), o.ara); hat(g, o.cizgi); return c; };
const kucult = (c, n) => { let m = c.width; while (m / 2 >= n) { m /= 2; const [t, g] = tuval(m); g.drawImage(c, 0, 0, m, m); c = t; } if (m !== n) { const [t, g] = tuval(n); g.drawImage(c, 0, 0, n, n); c = t; } return c; };
const png = c => c.toDataURL('image/png').split(',')[1];
const ham = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.width).data, p = []; for (let i = 0; i < d.length; i += 4) p.push(String.fromCharCode(d[i], d[i + 1], d[i + 2])); return btoa(p.join('')); };
const yuvarlak = n => { const c = kucult(katman(n <= 64 ? UFAK : ESAS, true), n), [t, g] = tuval(n); g.beginPath(); g.roundRect(0, 0, n, n, n * .18); g.clip(); g.drawImage(c, 0, 0); return t; };
// Android: 108 birimlik tuvalin görünen kısmı ortadaki 72; çizim onun 65'ine oturur ki yuvarlak maskede de kesilmesin
const PAY = 65 / 108; const android = (n, arka) => { const [c, g] = tuval(); g.translate(512, 512); g.scale(PAY, PAY); g.translate(-512, -512); if (arka) { zemin(g); kivilcim(g); } else g.drawImage(katman({ ...ESAS, ch: 30 }, false), 0, 0); return kucult(c, n); };
`;
// App Store saydamlık kanalı olan simgeyi kabul etmiyor: düz RGB PNG
const rgb = (n, p) => { const b = Buffer.alloc((n * 3 + 1) * n); for (let y = 0; y < n; y++) p.copy(b, y * (n * 3 + 1) + 1, y * n * 3, (y + 1) * n * 3); const k = (t, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(zlib.crc32(o.subarray(4, d.length + 8)), d.length + 8); return o; }, h = Buffer.alloc(13); h.writeUInt32BE(n); h.writeUInt32BE(n, 4); h.set([8, 2], 8); return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), k('IHDR', h), k('IDAT', zlib.deflateSync(b, { level: 9 })), k('IEND', Buffer.alloc(0))]); };
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('data:text/html,<body>'); const al = async k => Buffer.from(await w.webContents.executeJavaScript(`(() => {${cizim}\nreturn ${k};})()`), 'base64');
  const yaz = (b, ...y) => { const f = path.join(kok, ...y); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); };
  const B = [16, 24, 32, 48, 64, 128, 256], P = []; for (const n of B) P.push(await al(`png(yuvarlak(${n}))`));
  const h = Buffer.alloc(6 + 16 * B.length); h.writeUInt16LE(1, 2); h.writeUInt16LE(B.length, 4); let o = h.length;
  B.forEach((n, i) => { const a = 6 + i * 16; h[a] = h[a + 1] = n % 256; h.writeUInt16LE(1, a + 4); h.writeUInt16LE(32, a + 6); h.writeUInt32LE(P[i].length, a + 8); h.writeUInt32LE(o, a + 12); o += P[i].length; });
  yaz(Buffer.concat([h, ...P]), 'masaustu', 'simge.ico');
  const X = ['mobil', 'ios', 'App', 'App', 'Assets.xcassets']; yaz(rgb(1024, await al('ham(katman(ESAS, true))')), ...X, 'AppIcon.appiconset', 'simge.png'); for (const k of [1, 2, 3]) yaz(await al(`png(kucult(katman(ESAS, false), ${180 * k}))`), ...X, 'Splash.imageset', `acilis${k}.png`);
  for (const [d, n] of [['mdpi', 108], ['hdpi', 162], ['xhdpi', 216], ['xxhdpi', 324], ['xxxhdpi', 432]]) for (const [ad, z] of [['ic_launcher_background', true], ['ic_launcher_foreground', false]]) yaz(await al(`png(android(${n}, ${z}))`), 'mobil', 'android', 'app', 'src', 'main', 'res', 'mipmap-' + d, ad + '.png');
  app.quit();
}).catch(e => { console.error(e); app.exit(1); });
