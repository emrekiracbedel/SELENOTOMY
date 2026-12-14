// tarayıcıda parmak taklidi: BAS(id,x,y) KAY(id,x,y) CEK(id), DUGME('light') düğmeye dokunur
(() => {
  const P = {}, ev = (t, id, x, y, el) => el.dispatchEvent(new PointerEvent(t, { pointerId: 100 + id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 0 }));
  window.BAS = (id, x, y) => { const el = document.elementFromPoint(x, y); P[id] = { el, x, y }; ev('pointerdown', id, x, y, el); return el.className || el.id; };
  window.KAY = (id, x, y) => { const p = P[id]; p.x = x; p.y = y; ev('pointermove', id, x, y, p.el); };
  window.CEK = id => { const p = P[id]; if (p) { ev('pointerup', id, p.x, p.y, p.el); delete P[id]; } };
  window.ORTA = k => { const r = document.querySelector(`#dk [data-b=${k}]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  window.DUGME = (k, id = 5) => { const a = BAS(id, ...ORTA(k)); CEK(id); return a; };
})();
// telefon ekranlarını sırayla açar: EKRAN('yarat'|'canta'|'ayar'|'kor'|'konus'|'oyun'|'baslik'|'tus')
window.EKRAN = async k => { const { UI, G, World } = KD; if (!Dokun.on) { BAS(0, innerWidth / 2, innerHeight / 3); CEK(0); } if (k === 'baslik') { UI.title(); } else if (k === 'yarat') UI.create(0); else { T.start('surgun'); Object.assign(G.S.inv, { bomba: 3, tas: 2 }); G.S.quick = 'bomba'; T.run(.5); if (k === 'canta') UI.inv(UI.close); if (k === 'ayar') UI.settings(UI.close); if (k === 'tus') UI.keys(UI.close); if (k === 'konus') UI.talk('osk'); if (k === 'dur') UI.pause(); if (k === 'oyun') { BAS(0, innerWidth * .18, innerHeight * .75); KAY(0, innerWidth * .18 + 30, innerHeight * .75 - 25); T.run(4.5); } } await new Promise(r => setTimeout(r, 700)); const s = document.querySelector('#scr .panel,#scr .side'); return s ? { tasma: s.scrollHeight - s.clientHeight, yatay: s.scrollWidth - s.clientWidth } : 1; };
// verilen dilde bütün ekranları açar, kalan Türkçe yazıları, yana taşan panelleri ve ekrandan çıkan düğmeleri listeler
window.GEZ = async k => {
  const { UI, G, World } = KD, out = {}, bekle = ms => new Promise(r => setTimeout(r, ms)), TR = k === 'en' ? /[çğışöüÇĞİŞÖÜ]/ : /\b(the|you|your|and|with)\b/i; Dil.sec(UI.opt.dil = k);
  const bak = ad => { const s = document.getElementById('scr'), not = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, t = n.textContent.trim(); if (t && !/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName) && TR.test(t) && t !== 'Türkçe') not.push(t.slice(0, 70)); }
    for (const e of s.querySelectorAll('[aria-label],[placeholder],[data-d]')) for (const a of ['aria-label', 'placeholder', 'data-d']) { const t = e.getAttribute(a); if (t && TR.test(t)) not.push(a + ': ' + t.slice(0, 70)); }
    const p = s.querySelector('.panel,.side,.say'); if (p && p.scrollWidth - p.clientWidth > 1) not.push('YANA TAŞIYOR ' + (p.scrollWidth - p.clientWidth)); for (const b of s.querySelectorAll('.acts button,.title .menu button')) { const r = b.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) not.push('EKRAN DIŞI ' + b.textContent); }
    if (not.length) out[ad] = [...new Set(not)]; };
  UI.title(); await bekle(60); bak('baslik'); UI.create(0); bak('yarat'); for (let i = 0; i < 6; i++) { document.querySelector(`[data-a="c:${i}"]`).click(); document.querySelector(`[data-a="g:${i}"]`).click(); bak('yarat' + i); } UI.slots(); bak('kayit'); UI.slots(true); bak('kayit dolu');
  T.start('kahin'); const S = G.S; for (const q of Object.keys(ITEMS)) S.inv[q] = 2; for (const q of Object.keys(WEAPONS)) S.weps[q] = 3; S.wp2 = 'uzun'; S.rings = ['yuzuk_kan', 'yuzuk_ac']; S.dead.can = 1; S.souls = 9999; S.ng = 1; S.won = 'kes'; for (const c of World.kors) c.lit = true; T.run(.3);
  for (let t = 0; t < 4; t++) { UI.bagT = t; UI.inv(UI.close); for (const b of [...document.querySelectorAll('.grid button')]) { UI.sel(b); bak('canta ' + b.dataset.k); } } UI.status(UI.close); bak('durum'); UI.close(); UI.pause(); bak('dur'); UI.settings(UI.close); bak('ayar'); UI.keys(UI.close); bak('tus'); UI.ask('x', 'Sil', 0, UI.close);
  UI.rest(World.kors[0]); bak('kor'); UI.level(World.kors[0]); bak('seviye'); UI.travel(World.kors[0]); bak('yolculuk'); UI.shop(false); bak('satici'); UI.shop(true); bak('satici kafa'); UI.smith(); bak('demirci'); for (const id of ['osk', 'vey', 'mirk', 'sus']) { UI.talk(id, false); bak('konus ' + id); UI.talk(id, true); bak('kafa ' + id); }
  G.dieLine = DEATH_LINES[2]; UI.dead(); bak('olum'); for (const h of ['kes', 'bagla']) { G.endHow = h; UI.ending(); for (let i = 0; i < 5; i++) { bak('son ' + h + i); const b = document.querySelector('#scr [data-a=n]'); if (b) b.click(); } } return out;
};
