'use strict';
// ───────────── sayfa ile pencere arasındaki köprü ─────────────
const { contextBridge, ipcRenderer } = require('electron');
const bizim = k => k.startsWith('selenotomy-'), topla = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (bizim(k)) o[k] = localStorage.getItem(k); } return o; };

// açılışta asıl kayıt dosyadır
const d = ipcRenderer.sendSync('kayit-oku'); if (d) { for (const k of Object.keys(topla())) localStorage.removeItem(k); for (const k in d) if (bizim(k)) localStorage.setItem(k, d[k]); }
let son = d ? JSON.stringify(topla()) : '';
const esitle = () => { const o = topla(), s = JSON.stringify(o); if (s !== son && ipcRenderer.sendSync('kayit-yaz', o)) son = s; };
setInterval(esitle, 1000); window.addEventListener('load', () => window.addEventListener('pagehide', esitle)); // oyunun son kaydından sonra çalışsın

contextBridge.exposeInMainWorld('Masaustu', { tamEkran: ters => ipcRenderer.sendSync('tam-ekran', !!ters), cik: () => { esitle(); ipcRenderer.send('cik'); } });
