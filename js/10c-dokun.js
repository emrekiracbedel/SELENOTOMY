'use strict';
// ───────────── dokunmatik kontroller: solda çubuk, sağda düğmeler ─────────────
const Dokun = (() => {
  const d = { on: false, x: 0, y: 0, m: 0, sprint: false, block: false, aim: null, hedef: null, hedefT: 0 };
  const S = p => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">${p}</svg>`;
  const SEK = {
    roll: S('<path d="M25 11a10 10 0 1 0 1 7"/><path d="M26 4v8h-8"/>'), block: S('<path d="M16 4l10 4v8c0 6-4 10-10 12C10 26 6 22 6 16V8z"/><path d="M16 9v14"/>'), lock: S('<path d="M4 11V4h7M21 4h7v7M28 21v7h-7M11 28H4v-7"/><path d="M16 12l4 4-4 4-4-4z" fill="currentColor"/>'),
    act: S('<path d="M10 17V8M14 16V5M18 16V6M22 17V9"/><path d="M22 16v5c0 4-3 7-7 7-3 0-5-2-6-4l-4-7 3-1 3 4"/>'), bag: S('<path d="M6 12h20l-2 16H8z"/><path d="M11 12c0-9 10-9 10 0"/>'), pause: S('<path d="M11 7v18M21 7v18"/>'), swap: S('<path d="M6 11h19l-5-5M26 21H7l5 5"/>')
  };
  // ad, ekran okuyucu yazısı, çap, sağdan ve alttan merkez (düğme birimi cinsinden)
  const DUG = [['light', 'Hızlı saldırı', 1.5, 1.25, 1.2], ['heavy', 'Ağır saldırı', 1.05, .88, 2.68], ['roll', 'Yuvarlan', 1.15, 2.78, .88], ['block', 'Savuştur, basılı tut: siper', 1.05, 2.28, 2.18], ['heal', 'Kor şişesi', .95, 3.9, .7], ['use', 'Eşya kullan', .95, 3.55, 1.76], ['lock', 'Kilitlen', .85, 2, 3.42], ['act', 'Etkileşim', 1, 3.3, 2.95], ['swap', 'Silah değiştir', .8, .72, 3.86]];
  let kok, H = {}, cubuk = null, B = {}, eski = {}, R0 = 54;
  const titre = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) { } };

  // düğmeye basınca önündeki en yakın düşmana döner, yoksa yürüdüğü yöne vurur
  const nisan = () => { const p = G.pl; if (!p || G.lock) return; const e = G.nearLock(4.6, G.I.mag > .2 ? G.I.dir : p.yaw) || G.nearLock(2.6); d.hedef = e; d.hedefT = .6; };
  const bas = { light: () => { nisan(); H.press.light = true; }, heavy: () => { nisan(); H.press.heavy = true; }, roll: () => H.press.roll = true, block: () => { H.press.parry = true; d.block = true; }, heal: () => H.press.heal = true, use: () => { nisan(); H.press.use = true; }, lock: () => G.toggleLock(), act: () => H.act(), swap: () => H.swap(), bag: () => UI.inv(UI.close), pause: () => UI.pause() };
  const birak = { block: () => d.block = false, light: () => d.aim = null, heavy: () => d.aim = null };

  // telefonda yalnız yatay: olan yerde ekranı kilitler, olmayan yerde "yan çevir" ekranı çıkar
  const dik = matchMedia('(orientation:portrait)'); d.yatay = () => { const e = document.documentElement; if (!d.on || window.Masaustu || window.Mobil || !e.requestFullscreen) return; (document.fullscreenElement ? Promise.resolve() : e.requestFullscreen({ navigationUI: 'hide' })).then(() => screen.orientation.lock('landscape')).catch(() => { }); };
  const dikse = () => { if (!d.on || !dik.matches) return; sifir(); if (G.S) UI.pause(); };
  const ac = v => { if (d.on === v) return; d.on = v; document.body.classList.toggle('dokun', v); if (!v) sifir(); dikse(); };
  const sifir = () => { d.x = d.y = d.m = 0; d.sprint = d.block = false; d.aim = null; cubuk = null; if (kok) { kok.querySelector('.ck').classList.remove('on'); kok.querySelectorAll('.b.on').forEach(b => b.classList.remove('on')); } };

  function kur() {
    kok = document.createElement('div'); kok.id = 'dk';
    kok.innerHTML = `<div class="alan"></div><div class="ck"><i></i></div>${DUG.map(([k, , c, x, y]) => `<button class="b ${k}" data-b="${k}" tabindex="-1" style="--c:${c};--x:${x};--y:${y}">${SEK[k] || ''}</button>`).join('')}<div class="ust">${['bag', 'pause'].map(k => `<button class="b u" data-b="${k}" tabindex="-1">${SEK[k]}</button>`).join('')}</div>`;
    document.body.append(kok); kok.querySelectorAll('[data-b]').forEach(b => B[b.dataset.b] = b); const ck = kok.querySelector('.ck'), top = ck.firstChild, alan = kok.querySelector('.alan');
    kok.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // arkadan sahte fare tıklaması gelmesin
    alan.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return; if (e.clientX > innerWidth * .46) { sec(e.clientX, e.clientY); return; } if (cubuk) return;
      R0 = clamp(Math.min(innerWidth, innerHeight) * .14, 42, 66); cubuk = { id: e.pointerId, x: clamp(e.clientX, R0 + 8, innerWidth), y: clamp(e.clientY, R0 + 8, innerHeight - R0 - 8) }; try { alan.setPointerCapture(e.pointerId); } catch (q) { } ck.style.cssText = `left:${cubuk.x}px;top:${cubuk.y}px;--r:${R0}px`; ck.classList.add('on'); sur(e);
    });
    const sur = e => { if (!cubuk || e.pointerId !== cubuk.id) return; let x = e.clientX - cubuk.x, y = e.clientY - cubuk.y; const q = hyp(x, y), k = q > R0 ? R0 / q : 1; d.x = x / (q || 1); d.y = -y / (q || 1); d.m = q < R0 * .2 ? 0 : Math.min(1, q / (R0 * .8)); d.sprint = q > R0 * 1.45; ck.classList.toggle('kos', d.sprint); top.style.transform = `translate(${x * k}px,${y * k}px)`; if (q > R0 * 2.1) { const t = (q - R0 * 2.1) / q; cubuk.x += x * t; cubuk.y += y * t; ck.style.left = cubuk.x + 'px'; ck.style.top = cubuk.y + 'px'; } }; // parmak uzaklaşırsa çubuk peşinden gelir
    const son = e => { if (cubuk && e.pointerId === cubuk.id) { cubuk = null; d.m = 0; d.sprint = false; ck.classList.remove('on', 'kos'); top.style.transform = ''; } };
    alan.addEventListener('pointermove', sur); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) alan.addEventListener(t, son);
    for (const k in B) {
      const b = B[k]; let id = null, x0 = 0, y0 = 0;
      b.addEventListener('pointerdown', e => { if (id !== null || !H.playing()) return; e.preventDefault(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; try { b.setPointerCapture(id); } catch (q) { } b.classList.add('on'); titre(8); bas[k](); });
      b.addEventListener('pointermove', e => { if (e.pointerId !== id || k !== 'light' && k !== 'heavy') return; const x = e.clientX - x0, y = e.clientY - y0; if (hyp(x, y) > 26) { d.aim = [x, -y]; d.hedef = null; } }); // basıp kaydırınca vuruş o yöne gider
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { if (e.pointerId !== id) return; id = null; b.classList.remove('on'); birak[k] && birak[k](); });
    }
  }
  // ekranda düşmana dokununca ona kilitlenir
  const sec = (x, y) => { if (!H.playing()) return; let b = null, s = 62; for (const e of G.foes) { if (e.dying || e.calm && (e.f.boss || e.f.mimic) || dist(e, G.pl) > 15) continue; const [a, c] = R.project([e.x, e.y + e.h * .5, e.z]), q = hyp(a - x, c - y); if (q < s && G.los(G.pl, e)) { s = q; b = e; } } if (b) { G.lock = b === G.lock ? null : b; sfx('tick'); titre(8); } };

  d.init = h => {
    H = h; kur(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') ac(true); }, true); addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && hyp(e.movementX, e.movementY) > 2) ac(false); }, true);
    dik.addEventListener('change', dikse); addEventListener('resize', dikse); const ad = () => { for (const k in B) B[k].setAttribute('aria-label', dil(k === 'bag' ? 'Çanta' : k === 'pause' ? 'Duraklat' : DUG.find(q => q[0] === k)[1])); }; ad(); Dil.dinle.push(ad);
    if (window.Mobil || matchMedia('(hover:none) and (pointer:coarse)').matches) ac(true);
  };
  const ikon = (k, ad, n, yazi) => { const q = ad + '|' + yazi; if (eski[k] === q) return; eski[k] = q; B[k].innerHTML = ad ? Icon.tag(ad, n) + (yazi === '' ? '' : `<em>${yazi}</em>`) : ''; Icon.fill(B[k]); };
  d.update = (dt, use) => {
    if (!d.on) return; kok.classList.toggle('ac', H.playing()); if (!H.playing()) { if (d.m || cubuk || d.block) sifir(); return; }
    if (d.hedefT > 0 && (d.hedefT -= dt) <= 0) d.hedef = null; const W = G.S, q = W.quick && W.inv[W.quick] > 0 ? W.quick : null;
    ikon('light', W.wp, 60, ''); ikon('heavy', W.wp, 60, ''); ikon('heal', 'sise', 44, G.pl.flask); ikon('use', q, 44, q ? W.inv[q] : '');
    for (const [k, g] of [['use', q], ['swap', W.wp2], ['act', use]]) B[k].classList.toggle('yok', !g); B.heal.classList.toggle('bos', !G.pl.flask); B.lock.classList.toggle('on', !!G.lock);
  };
  return d;
})();
