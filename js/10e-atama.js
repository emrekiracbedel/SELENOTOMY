'use strict';
// ───────────── tuş atama: hangi tuş ne yapar. Klavye ve fare için iki yer, gamepad için bir yer ─────────────
const Atama = (() => {
  // id, ad, klavye ve fare [1., 2.], gamepad düğmesi, değişmeyen klavye yazısı (1. yerde durur), değişmeyen gamepad simgesi
  const L = [
    ['ileri', 'İleri yürü', ['KeyW', 'ArrowUp'], null, '', 'LS'], ['geri', 'Geri yürü', ['KeyS', 'ArrowDown'], null, '', 'LS'], ['sol', 'Sola yürü', ['KeyA', 'ArrowLeft'], null, '', 'LS'], ['sag', 'Sağa yürü', ['KeyD', 'ArrowRight'], null, '', 'LS'],
    ['nisan', 'Nişan al', null, null, 'fare', 'RS'], ['light', 'Hızlı saldırı', ['Mouse0', 'KeyJ'], 5], ['heavy', 'Ağır saldırı', ['Mouse2', 'KeyK'], 7], ['roll', 'Yuvarlan', ['Space', null], 1], ['run', 'Koş', ['ShiftLeft', 'ShiftRight'], 10], ['parry', 'Savuştur, basılı tut: siper', ['KeyQ', null], 4],
    ['lock', 'Kilitlen', ['Tab', 'Mouse1'], 11], ['target', 'Hedef değiştir', [null, null], 14, 'tekerlek'], ['heal', 'Kor şişesi', ['KeyR', null], 2], ['use', 'Eşya kullan', ['KeyF', null], 3], ['item', 'Eşya değiştir', ['KeyG', null], 13], ['swap', 'Silah değiştir', ['KeyX', null], 15],
    ['act', 'Etkileşim', ['KeyE', null], 0], ['zoom', 'Yakınlaştır', [null, null], 12, 'tekerlek'], ['bag', 'Çanta', ['KeyI', null], 8], ['pause', 'Duraklat', [null, 'KeyP'], 9, 'Esc'],
  ].map(([id, ad, k, p, sk, sp]) => ({ id, ad, k, p, sk, sp }));
  const a = { L, k: {}, p: {}, ctrl: false }, bul = id => L.find(q => q.id === id), PAD = 16; let ogr = {};
  const bastan = () => { a.k = {}; a.p = {}; for (const q of L) { if (q.k) a.k[q.id] = q.k.slice(); if (q.p !== null) a.p[q.id] = q.p; } };
  a.sifirla = bastan; bastan();
  a.degisik = () => L.some(q => q.k && q.k.some((c, i) => a.k[q.id][i] !== c) || q.p !== null && a.p[q.id] !== q.p);
  // tuştan işe: yoksa null
  a.ne = c => { for (const id in a.k) if (a.k[id].includes(c)) return id; return null; }; a.neP = i => { for (const id in a.p) if (a.p[id] === i) return id; return null; };
  a.var_ = re => Object.values(a.k).some(v => v.some(c => c && re.test(c)));
  // Esc hep duraklatır, F5, F11 ve F12 tarayıcının ve pencerenin. Ctrl tarayıcıda sekme kapatır (Ctrl+W), yalnız exe'de atanır
  a.olur = c => !/^(Escape|F5|F11|F12|Meta.*|OS.*|AltRight|PrintScreen|ContextMenu|Unidentified|)$/.test(c) && (a.ctrl || !/^Control/.test(c));
  const kaldi = id => a.k[id].some(Boolean) || !!bul(id).sk;
  // ata: tuş başka işteyse ikisi yer değiştirir. Dönen: { o: etkilenen iş, hal: 'yer' | 'eksik' | 'tussuz' } ya da null
  a.ata = (id, s, c) => {
    const v = a.k[id], eski = v[s]; if (eski === c) return null; const o = a.ne(c); if (!o) { v[s] = c; return null; } const w = a.k[o], t = w.indexOf(c); w[t] = eski; v[s] = c; if (o === id) return null;
    if (!w[0] && w[1] && !bul(o).sk) w.reverse(); return { o, hal: eski ? 'yer' : kaldi(o) ? 'eksik' : 'tussuz' };
  };
  a.ataP = (id, i) => { const eski = a.p[id]; if (eski === i) return null; const o = a.neP(i); a.p[id] = i; if (!o) return null; a.p[o] = eski; return { o, hal: 'yer' }; };

  // ── kayıt: bozuk ya da eski bir kayıt gelirse o tuş baştaki hâlinde kalır ──
  a.yaz = () => a.degisik() ? { k: a.k, p: a.p, ad: ogr } : undefined;
  a.oku = d => {
    bastan(); ogr = {}; if (!d || typeof d !== 'object') return; const K = d.k || {}, P = d.p || {}, g = new Set(), h = new Set();
    for (const c in d.ad || {}) if (typeof d.ad[c] === 'string' && d.ad[c].length < 3) ogr[c] = d.ad[c];
    const oku = (q, i) => { const c = Array.isArray(K[q.id]) ? K[q.id][i] : undefined; return c === null || typeof c === 'string' && a.olur(c) && !(q.sk && i === 0) ? c : undefined; };
    for (const q of L) if (q.k) a.k[q.id] = [0, 1].map(i => { const c = oku(q, i); if (c === undefined) return undefined; if (c && g.has(c)) return null; g.add(c); return c; });
    for (const q of L) if (q.k) { a.k[q.id] = a.k[q.id].map((c, i) => { if (c !== undefined) return c; const b = q.k[i]; if (!b || g.has(b)) return null; g.add(b); return b; }); }
    for (const q of L) if (q.p !== null) { const i = P[q.id]; a.p[q.id] = Number.isInteger(i) && i >= 0 && i < PAD && !h.has(i) ? i : -1; h.add(a.p[q.id]); }
    for (const q of L) if (a.p[q.id] === -1) { let i = h.has(q.p) ? 0 : q.p; while (h.has(i)) i++; a.p[q.id] = i; h.add(i); }
  };

  // ── tuşun ekranda yazan adı ──
  const AD = { Space: 'Boşluk', Enter: 'Enter', Tab: 'Tab', Backspace: 'Sil', CapsLock: 'Caps', ShiftLeft: 'Shift', ShiftRight: 'Sağ Shift', ControlLeft: 'Ctrl', ControlRight: 'Sağ Ctrl', AltLeft: 'Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', Mouse0: 'Sol tık', Mouse1: 'Orta tık', Mouse2: 'Sağ tık', Mouse3: 'Fare 4', Mouse4: 'Fare 5',
    NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num ⏎', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Slash: '/', Comma: ',', Period: '.', Minus: '-', Equal: '=', Backquote: '`', IntlBackslash: '<' };
  const harf = (c, h) => h === 'i' ? (c === 'KeyI' ? 'I' : '\u0130') : h === '\u0131' ? 'I' : h.length === 1 ? h.toUpperCase() : '';
  let duzen = null; a.duzen = m => { duzen = m; }; // klavyenin kendi düzeni: F klavyede ya da Türkçe harflerde doğru harf yazsın
  a.ogren = (c, h) => { if (h && h.length === 1 && h !== ' ' && /^(Key|Semi|Quote|Bracket|Back|Slash|Comma|Period|Minus|Equal|Intl)/.test(c)) ogr[c] = harf(c, h); };
  a.ad = c => { if (!c) return ''; const h = duzen && duzen.get && duzen.get(c); if (h && harf(c, h) && !AD[c]?.[1]) return harf(c, h); if (ogr[c]) return ogr[c]; return AD[c] ? dil(AD[c]) : c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '); };
  a.yazi = id => a.ad(a.k[id].find(Boolean)) || (bul(id).sk ? dil(bul(id).sk) : '–'); // yazılarda geçen: ilk dolu yer
  return a;
})();
