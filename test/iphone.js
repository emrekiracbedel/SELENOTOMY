// sanal iPhone'da kendi kendine gezer, her durağı 'DENEME ad {...}' diye yazar. Yalnız DENEME=1 ile kopyalanan sürümde çalışır
(async () => {
  const hata = [], bekle = s => new Promise(r => setTimeout(r, s * 1000)); addEventListener('error', e => hata.push(e.message)); addEventListener('unhandledrejection', e => hata.push(String(e.reason)));
  const kare = s => new Promise(r => { let n = 0, t0 = performance.now(); const f = t => { n++; t - t0 < s * 1000 ? requestAnimationFrame(f) : r(+(n / (t - t0) * 1000).toFixed(1)); }; requestAnimationFrame(f); });
  const yaz = async (ad, ek) => { const gl = document.getElementById('c').getContext('webgl2'); console.log('DENEME ' + ad + ' ' + JSON.stringify({ ekran: [innerWidth, innerHeight, devicePixelRatio], tuval: document.getElementById('c').getBoundingClientRect().height, kenar: ['left', 'right', 'bottom'].map(k => { const d = document.createElement('div'); d.style.cssText = `position:fixed;width:env(safe-area-inset-${k},0px)`; document.body.append(d); const w = d.offsetWidth; d.remove(); return w; }), dokun: Dokun.on, dil: Dil.en ? 'en' : 'tr', dilCihaz: navigator.language, gl: gl ? gl.getError() : 'yok', kart: gl && gl.getParameter(gl.RENDERER), fps: await kare(2), hata, ...ek })); await bekle(14); };
  await bekle(3); await yaz('baslik');
  KD.UI.create(0); await bekle(2); await yaz('yarat');
  T.start('surgun'); await bekle(4); await yaz('oyun', { durum: KD.G.state });
  T.pose('sovalye', 2, -2); await bekle(.3); KD.G.toggleLock(); await yaz('dusman', { mob: KD.G.foes.length });
  KD.UI.inv(KD.UI.close); await bekle(1); await yaz('canta'); KD.UI.close();
  localStorage.setItem('selenotomy-sinama', '1'); await yaz('son', { kayit: localStorage.getItem('selenotomy-sinama'), can: KD.G.pl.hp });
})();
