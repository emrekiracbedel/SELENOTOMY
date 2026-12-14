'use strict';
// simge.ico üretir: ikiye kesilmiş ay. Çalıştırma: npx electron masaustu/simge.js
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path');
const ciz = n => {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), s = n / 256; g.scale(s, s);
  g.fillStyle = '#080c17'; g.beginPath(); g.roundRect(4, 4, 248, 248, 44); g.fill(); g.save(); g.clip(); g.translate(128, 128); g.rotate(-.42);
  for (const y of [-1, 1]) { g.save(); g.translate(y * 11, y * 7); g.beginPath(); g.arc(0, 0, 86, y < 0 ? Math.PI : 0, y < 0 ? Math.PI * 2 : Math.PI); g.closePath(); const q = g.createLinearGradient(0, -86, 0, 86); q.addColorStop(0, '#f6f1e4'); q.addColorStop(1, '#a9b8d8'); g.fillStyle = q; g.fill(); if (n >= 48) { g.clip(); g.fillStyle = 'rgba(60,76,116,.42)'; for (const [x, v, r] of [[-38, -42, 15], [24, -55, 9], [38, -22, 12], [-22, 34, 12], [30, 46, 17], [-54, 22, 7]]) { g.beginPath(); g.arc(x, v, r, 0, 7); g.fill(); } } g.restore(); }
  g.fillStyle = '#ff4058'; g.fillRect(-150, n < 48 ? -7 : -3.5, 300, n < 48 ? 14 : 7); g.restore(); return c.toDataURL('image/png').split(',')[1];
};
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('data:text/html,<body>'); const B = [16, 24, 32, 48, 64, 128, 256], P = [];
  for (const n of B) P.push(Buffer.from(await w.webContents.executeJavaScript(`(${ciz})(${n})`), 'base64'));
  const h = Buffer.alloc(6 + 16 * B.length); h.writeUInt16LE(1, 2); h.writeUInt16LE(B.length, 4); let o = h.length;
  B.forEach((n, i) => { const a = 6 + i * 16; h[a] = h[a + 1] = n % 256; h.writeUInt16LE(1, a + 4); h.writeUInt16LE(32, a + 6); h.writeUInt32LE(P[i].length, a + 8); h.writeUInt32LE(o, a + 12); o += P[i].length; });
  fs.writeFileSync(path.join(__dirname, 'simge.ico'), Buffer.concat([h, ...P])); app.quit();
});
