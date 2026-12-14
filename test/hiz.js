// tarayıcıda kare süresi ölçümü: HIZ(yer) toplam süreyi ve her aşamanın payını verir
(() => {
  const gl = document.getElementById('c').getContext('webgl2'), AD = ['golge', 'yansima', 'sahne', 'harf', 'cizgi', 'ekran'], px = new Uint8Array(4); let kapali = -1, asama = -1, cizim = 0, ucgen = 0;
  const bf = gl.bindFramebuffer.bind(gl); gl.bindFramebuffer = (a, b) => { asama++; bf(a, b); };
  for (const k of ['drawArrays', 'drawArraysInstanced']) { const f = gl[k].bind(gl); gl[k] = (...a) => { const q = window.YANSIMASIZ && asama > 0 ? asama + 1 : asama; if (q === kapali) return; cizim++; ucgen += a[2] / 3 * (a[3] || 1); f(...a); }; }
  const bitir = () => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.deleteSync(s); };
  const tur = n => { const L = []; for (let i = 0; i < n; i++) { bitir(); asama = -1; cizim = ucgen = 0; const t = performance.now(); KD.View.frame(1e-6, 'play'); const j = performance.now(); bitir(); L.push([performance.now() - t, j - t]); } L.sort((a, b) => a[0] - b[0]); const o = L[n >> 1]; return { ms: o[0], js: o[1], cizim, ucgen }; };
  window.HIZ = (yer, n = 60) => {
    if (yer) { T.go(...yer); T.run(.5); } kapali = -1; tur(15); const a = tur(n), o = { ms: +a.ms.toFixed(2), js: +a.js.toFixed(2), cizim: a.cizim, ucgen: Math.round(a.ucgen / 1000) + 'k' };
    AD.forEach((k, i) => { if (i === 5) return; kapali = i; tur(6); o[k] = +(a.ms - tur(n >> 1).ms).toFixed(2); }); kapali = -1; return o;
  };
})();
// iki çizim ayarını aynı karede karşılaştırır: farklı piksel yüzdesi
window.FARK = (a, b) => { const gl = document.getElementById('c').getContext('webgl2'), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, al = f => { f(); KD.View.frame(0, 'play'); const q = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, q); return q; }, say = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 12) n++; return +(n / (w * h) * 100).toFixed(3); }, x = al(a), y = al(b), z = al(a); return { fark: say(x, y), kendiliginden: say(x, z) }; };
