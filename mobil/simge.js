'use strict';
// iPhone simgesini ve açılış resmini üretir: ikiye kesilmiş ay. Çalıştırma: npx electron mobil/simge.js
const { app, BrowserWindow } = require('electron'), fs = require('fs'), zlib = require('zlib'), path = require('path'), K = path.join(__dirname, 'ios', 'App', 'App', 'Assets.xcassets');
const ciz = (n, r, dolu) => {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { alpha: !dolu }), s = n / 256, k = r / 86; g.scale(s, s); if (dolu) { g.fillStyle = '#080c17'; g.fillRect(0, 0, 256, 256); } g.translate(128, 128); g.scale(k, k); g.rotate(-.42);
  for (const y of [-1, 1]) { g.save(); g.translate(y * 11, y * 7); g.beginPath(); g.arc(0, 0, 86, y < 0 ? Math.PI : 0, y < 0 ? Math.PI * 2 : Math.PI); g.closePath(); const q = g.createLinearGradient(0, -86, 0, 86); q.addColorStop(0, '#f6f1e4'); q.addColorStop(1, '#a9b8d8'); g.fillStyle = q; g.fill(); g.clip(); g.fillStyle = 'rgba(60,76,116,.42)'; for (const [x, v, r] of [[-38, -42, 15], [24, -55, 9], [38, -22, 12], [-22, 34, 12], [30, 46, 17], [-54, 22, 7]]) { g.beginPath(); g.arc(x, v, r, 0, 7); g.fill(); } g.restore(); }
  g.fillStyle = '#ff4058'; const u = dolu ? 400 : 116; g.fillRect(-u, -3.5, u * 2, 7); if (!dolu) return c.toDataURL('image/png').split(',')[1];
  const d = g.getImageData(0, 0, n, n).data; let q = ''; for (let i = 0; i < d.length; i += 4) q += String.fromCharCode(d[i], d[i + 1], d[i + 2]); return btoa(q);
};
// App Store saydamlık kanalı olan simgeyi kabul etmiyor: düz RGB PNG
const rgb = (n, p) => { const b = Buffer.alloc((n * 3 + 1) * n); for (let y = 0; y < n; y++) p.copy(b, y * (n * 3 + 1) + 1, y * n * 3, (y + 1) * n * 3); const k = (t, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(zlib.crc32(o.subarray(4, d.length + 8)), d.length + 8); return o; }, h = Buffer.alloc(13); h.writeUInt32BE(n); h.writeUInt32BE(n, 4); h.set([8, 2], 8); return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), k('IHDR', h), k('IDAT', zlib.deflateSync(b, { level: 9 })), k('IEND', Buffer.alloc(0))]); };
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('data:text/html,<body>'); const yaz = async (y, n, r, dolu) => { const b = Buffer.from(await w.webContents.executeJavaScript(`(${ciz})(${n},${r},${dolu})`), 'base64'); fs.writeFileSync(path.join(K, y), dolu ? rgb(n, b) : b); };
  await yaz('AppIcon.appiconset/simge.png', 1024, 84, true); for (const k of [1, 2, 3]) await yaz(`Splash.imageset/ay${k}.png`, 180 * k, 84, false); app.quit();
});
