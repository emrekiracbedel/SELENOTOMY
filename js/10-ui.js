'use strict';
// ───────────── arayüz: menüler, HUD, konuşma, ölüm ve bitiş ekranları ─────────────
const UI = (() => {
  const $ = id => document.getElementById(id), u = { opt: { blood: true, shake: true, mono: false, size: 1, kare: 1, bright: 1, ana: .8, ses: .9, muzik: .6 }, screen: null, back: null }; const scr = $('scr');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), cut = (t, on) => `<span class="cut${on ? ' on' : ''}" data-t="${esc(t)}">${esc(t)}</span>`;
  const btn = (act, label, extra = '', attr = '') => `<button data-a="${act}" ${attr}>${cut(label)}${extra}</button>`;
  const time = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} sa ${m} dk` : `${m} dk`; }, num = n => Math.round(n).toLocaleString('tr-TR');
  let acts = {};
  // ekran aç: html + eylemler. Esc u.back çağırır
  u.show = (name, html, a = {}, back = null, focus = 0) => {
    u.screen = name; acts = a; u.back = back; u.tab = null; scr.className = 'on ' + name; scr.innerHTML = html; Icon.fill(scr);
    const f = focus === null ? null : typeof focus === 'string' && scr.querySelector(focus) || btns()[Math.min(+focus || 0, btns().length - 1)]; cur = null; f && u.sel(f, true); document.body.classList.remove('play');
  };
  u.close = () => { u.screen = null; acts = {}; u.back = null; scr.className = ''; scr.innerHTML = ''; if (document.activeElement) document.activeElement.blur(); if (G.S && G.state === 'play') document.body.classList.add('play'); u.hold = .18; };
  // seçim: sayfa odakta olmasa da (gömülü pencere) çalışsın diye sınıfla tutulur
  let drag = null, cur = null; u.sel = (e, quiet) => { if (!e || e === cur) return; if (cur) cur.classList.remove('f'); cur = e; e.classList.add('f'); if (document.activeElement !== e) e.focus({ preventScroll: true }); if (e.tagName === 'BUTTON' && !quiet) sfx('ui'); const f = acts['@focus']; f && f(e); };
  const btns = () => [...scr.querySelectorAll('button:not(:disabled),input')];
  scr.addEventListener('mouseover', e => { if (drag) return; const b = e.target.closest('button'); if (b && !b.disabled && !(cur && cur.tagName === 'INPUT' && cur.value === '' && document.activeElement === cur)) u.sel(b); });
  scr.addEventListener('focusin', e => u.sel(e.target));
  scr.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled || u.tr || !b.dataset.a) return; const [k, ...r] = b.dataset.a.split(':'); sfx('cut'); const f = acts[k]; f && f(r.join(':'), b); });
  // yön tuşları ve gamepad ile gezinme: o yöndeki en yakın düğmeye git
  u.nav = (dx, dy) => {
    const L = btns(), c = cur; if (!L.length) return; if (!L.includes(c)) { u.sel(L[0]); return; } if (dx && c.dataset.s) { slide(c, u.opt[c.dataset.s] + dx * .05, 1); return; }
    const mid = e => { const r = e.getBoundingClientRect(); return [r.left + Math.min(r.width, 160) / 2, r.top + r.height / 2]; }, [ax, ay] = mid(c); let b = null, s = 1e9;
    for (const e of L) { if (e === c) continue; const [X, Y] = mid(e), x = X - ax, y = Y - ay, f = x * dx + y * dy, o = Math.abs(x * dy) + Math.abs(y * dx); if (f < 4) continue; const q = f + o * 2.6; if (q < s) { s = q; b = e; } }
    if (b) { u.sel(b); b.scrollIntoView({ block: 'nearest' }); }
  };
  u.press = () => { const c = cur; if (c && scr.contains(c) && c.tagName === 'BUTTON') c.click(); };

  // ── logo ──
  let logoT = 0; u.drawLogo = (cv, t) => { if (cv.t0 === undefined) cv.t0 = logoT ? t - 9 : t; logoT = 1; Logo(cv, t - cv.t0); };

  // ── başlık ve kayıt ekranları ──
  const slots = () => [0, 1, 2].map(i => Save.get(i));
  u.title = () => {
    G.state = 'title'; $('hud').classList.remove('on'); const S = slots(), last = S.map((s, i) => [s, i]).filter(q => q[0]).sort((a, b) => (b[0].at || 0) - (a[0].at || 0))[0];
    u.show('title', `<canvas id="logo" role="img" aria-label="Selenotomy"></canvas><div class="menu">${last ? btn('cont', 'Devam et') : ''}${btn('new', 'Yeni yolculuk')}${last ? btn('slots', 'Kayıtlar') : ''}${btn('set', 'Ayarlar')}${btn('keys', 'Kontroller')}${EXE ? btn('cik', 'Oyundan çık') : ''}</div><div class="foot">Klavye ve fare ya da gamepad ile oynanır. Ses açıkken daha iyi.</div>`, {
      cont: () => u.play(S[last[1]]), new: () => { const e = S.findIndex(s => !s); e < 0 ? u.slots(true) : u.create(e); }, slots: () => u.slots(), set: () => u.settings(u.title), keys: () => u.keys(u.title), cik: () => EXE.cik() });
  };
  const slotRow = (s, i) => s ? `<button data-a="go:${i}">${cut(s.name)}<i>${CLASSES.find(c => c.id === s.cls).name}, seviye ${s.lv}${s.ng ? ', YO+' + s.ng : ''}, ${time(s.time)}, ${s.deaths} ölüm</i></button>` : `<button data-a="mk:${i}">${cut('Boş')}<i>yeni yolculuk</i></button>`;
  u.slots = full => {
    const S = slots(); u.show('slots', `<div class="shade"></div><div class="panel"><h2>${full === true ? 'Üç kayıt da dolu. Birini sil ya da devam et.' : 'Kayıtlar'}</h2><div class="list">${S.map(slotRow).join('')}</div><div class="acts">${btn('bk', 'Geri')}${S.map((s, i) => s ? btn('del:' + i, s.name + ' kaydını sil') : '').join('')}</div></div>`, {
      go: i => u.play(S[i]), mk: i => u.create(+i), bk: u.title, del: i => u.ask(`${S[i].name} silinsin mi? Geri gelmez, bu diyarda bile.`, 'Sil', () => { Save.del(+i); slots().some(Boolean) ? u.slots() : u.title(); }, u.slots) }, u.title);
  };
  u.ask = (q, yes, fn, no) => u.show('ask', `<div class="shade"></div><div class="panel s"><h2>${esc(q)}</h2><div class="acts">${btn('n', 'Vazgeç')}${btn('y', yes)}</div></div>`, { y: fn, n: () => no() }, () => no());
  u.play = S => u.trans(() => { G.load(S); u.enter(); });
  u.enter = () => { u.close(); $('hud').classList.add('on'); document.body.classList.add('play'); View.reset(); View.cam.viewH = 9; u.banT = 0; $('ban').classList.remove('on'); cache = {}; shown = G.S.souls; lagH = 1; };
  u.trans = fn => { if (!u.tr) u.tr = { t: 0, fn }; }; // harfler dökülür, yeni sahne gelir

  // ── karakter yaratma ──
  u.create = slot => {
    let c = 0, g = 0; const stat = k => { const v = CLASSES[c].s[k]; return `${STATS[k][0].padEnd(14)}<span class="red">${'/'.repeat(v)}</span><span class="dim">${'.'.repeat(Math.max(0, 18 - v))}</span> ${v}\n`; };
    const info = () => { const q = CLASSES[c]; $('ci').innerHTML = `<p>${esc(q.d)}</p><div class="bars" style="margin-top:8px">${Object.keys(STATS).map(stat).join('')}</div><p class="dim">${WEAPONS[q.wp].name}${q.shield ? ' ve kalkan' : ''}. Seviye ${q.lv}.</p>`; $('gi').textContent = GIFTS[g].d; scr.querySelectorAll('[data-a^="c:"]').forEach((b, i) => b.classList.toggle('sel', i === c)); scr.querySelectorAll('[data-a^="g:"]').forEach((b, i) => b.classList.toggle('sel', i === g)); };
    const pick = i => { c = View.cls = +i; View.pose = { m: WEAPONS[CLASSES[c].wp].heavy, t: 0 }; info(); }, leave = () => { u.mode = null; u.title(); }; View.cls = 0; View.pose = null; u.mode = 'create';
    u.show('create', `<div class="side"><h2>Kimdin?</h2><div class="list cls">${CLASSES.map((q, i) => btn('c:' + i, q.name)).join('')}</div><div id="ci" style="margin-top:10px;min-height:196px"></div><h3>Yanında ne getirdin?</h3><div class="list cls">${GIFTS.map((q, i) => `<button data-a="g:${i}"><span class="li">${q.id === 'yok' ? '<span class="ic0"></span>' : Icon.tag(Object.keys(q.give)[0], 26)}${cut(q.name)}</span></button>`).join('')}</div><p id="gi" class="dim" style="margin-top:4px"></p><h3><label for="nm">Adın (mezar taşı için)</label></h3><div class="nm"><input id="nm" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Adsız"></div><div class="acts">${btn('ok', 'Uyan')}${btn('bk', 'Geri')}</div></div>`, {
      c: pick, g: i => { g = +i; info(); }, bk: leave, ok: () => { const S = G.newSave(slot, $('nm').value.trim() || 'Adsız', CLASSES[c].id, GIFTS[g].id); u.trans(() => { u.mode = null; G.load(S); u.enter(); G.save(); u.intro(); }); },
      '@focus': b => { const a = b.dataset && b.dataset.a || ''; if (a.startsWith('c:') && u.kb && +a.slice(2) !== c) pick(a.slice(2)); $('gi').textContent = GIFTS[a.startsWith('g:') ? +a.slice(2) : g].d; } }, leave); info();
  };
  const HINT = [['<kbd>W A S D</kbd> yürü. Fare nereye bakarsa oraya vurursun.', 6], ['<kbd>Sol tık</kbd> hızlı, <kbd>sağ tık</kbd> ağır. Mezar taşlarında dene, kimse kızmaz.', 8], ['<kbd>Boşluk</kbd> yuvarlan. <kbd>Shift</kbd> koş. İkisi de nefes yer.', 8], ['<kbd>Q</kbd> tam zamanında: savuştur. Basılı tut: siper al.', 8], ['<kbd>Tab</kbd> düşmana kilitlen. <kbd>R</kbd> Kor şişesinden iç.', 8], ['İleride bir ateş var. Yak, dinlen, unutulma.', 8]];
  u.intro = () => { u.hints = HINT.map(h => h.slice()); u.hintT = 3.6; u.banner('SELENOTOMY', 'Ay ikiye ayrıldı. Altındaki her şey de.', 4, 2); };

  // ── duraklatma ──
  u.pause = () => {
    if (u.screen || G.state !== 'play' || u.tr) return; sfx('tick'); const S = G.S; u.show('pause', `<div class="shade"></div><div class="panel s"><h2>Durdun. Onlar da durdu.</h2><div class="menu">${btn('go', 'Devam et')}${btn('inv', 'Çanta')}${btn('st', 'Durum')}${btn('set', 'Ayarlar')}${btn('keys', 'Kontroller')}${btn('quit', 'Kaydet ve çık')}</div><p class="desc">${esc(S.name)}, seviye ${S.lv}. ${time(S.time)} oynandı, ${S.deaths} kez kesildi, ${num(S.cuts)} şey kesti.</p></div>`, {
      go: u.close, inv: () => u.inv(u.repause), st: () => u.status(u.repause), set: () => u.settings(u.repause), keys: () => u.keys(u.repause), quit: u.quit }, u.close);
  };
  u.repause = () => { u.screen = null; u.pause(); };
  const toTitle = () => { G.state = 'title'; G.S = null; G.pl = null; G.foes = []; G.npcs = []; G.boss = null; G.lock = null; G.threadUp = 0; World.build(); R.setStatic(World.inst); Debris.reset(); u.title(); };
  u.park = () => { const p = G.pl, S = G.S; if (S && p && G.state === 'play') S.pos = G.boss || p.act && p.act.type === 'fog' ? null : [p.safe[0], p.safe[1], p.hp, p.flask]; };
  u.quit = () => { u.park(); G.save(); u.trans(toTitle); };

  // ── çanta: kare kare, sekmeli; sağda resim, hikâye ve karşılaştırma ──
  const TABS = [['Silahlar', 'uzun', 'Silahın yok. Bu cesaret değil.'], ['Eşyalar', 'bomba', 'Kullanacak bir şey yok. Yerde parlayanları kaçırma.'], ['Yüzükler', 'yuzuk_kan', 'Parmakların boş. Şimdilik hepsi yerinde.'], ['Değerliler', 'ruh_can', 'Henüz kıymetli bir şeyin yok.']];
  const tabOf = k => WEAPONS[k] ? 0 : ITEMS[k].ring ? 2 : ITEMS[k].use ? 1 : 3, nameOf = k => k === 'sise' ? 'Kor Şişesi' : WEAPONS[k] ? WEAPONS[k].name + (G.S.weps[k] ? ' +' + G.S.weps[k] : '') : ITEMS[k].name, grade = v => v >= 1.1 ? 'S' : v >= .9 ? 'A' : v >= .7 ? 'B' : v >= .5 ? 'C' : v >= .3 ? 'D' : 'E', meter = (v, n = 10) => `<span class="amb">${'/'.repeat(clamp(Math.round(v * n), 1, n))}</span><span class="dk">${'.'.repeat(n - clamp(Math.round(v * n), 1, n))}</span>`;
  const slotBtn = (k, act, n, mark, on) => `<button class="slot${on ? ' on' : ''}" data-a="${act}" data-k="${k}" aria-label="${esc(nameOf(k))}">${Icon.tag(k, 76)}${n ? `<b>${n}</b>` : ''}${mark ? `<i>${mark}</i>` : ''}</button>`;
  u.inv = (back, f = 0) => {
    const S = G.S, T = u.bagT = u.bagT || 0, all = [...Object.keys(S.weps), ...Object.keys(S.inv).filter(k => S.inv[k] > 0)], L = all.filter(k => tabOf(k) === T), N = Math.max(20, Math.ceil(L.length / 5) * 5);
    const cell = k => { const w = WEAPONS[k], on = w ? S.wp === k || S.wp2 === k : ITEMS[k].ring ? S.rings.includes(k) : S.quick === k; return slotBtn(k, 'p:' + k, w ? (S.weps[k] ? '+' + S.weps[k] : '') : ITEMS[k].ring ? '' : S.inv[k], S.wp === k ? 'elde' : S.wp2 === k ? 'sırtta' : on ? (ITEMS[k].ring ? 'takılı' : 'hazır') : '', on); };
    const eq = (k, lb, n) => `<div class="eq">${k ? slotBtn(k, 'e:' + k, n || '') : '<div class="slot no"></div>'}<span>${lb}</span></div>`, q = S.quick && S.inv[S.quick] > 0 ? S.quick : null;
    u.show('inv', `<div class="shade"></div><div class="panel bag"><div class="bagh"><h2>Çanta</h2><div class="tabs" role="tablist">${TABS.map((t, i) => `<button role="tab" aria-selected="${i === T}" class="${i === T ? 'on' : ''}" data-a="t:${i}">${Icon.tag(t[1], 30)}${cut(t[0])}</button>`).join('')}</div></div><div class="bagb"><div class="bagl"><div class="grid">${L.map(cell).join('')}${'<div class="slot no"></div>'.repeat(N - L.length)}</div><p class="dim eqt">Üzerindekiler</p><div class="eqs">${eq(S.wp, 'el')}${eq(S.wp2, 'sırt')}${eq(S.rings[0], 'yüzük')}${eq(S.rings[1], 'yüzük')}${eq(q, u.pad ? 'Y' : 'F', q && S.inv[q])}${eq('sise', u.pad ? 'X' : 'R', G.pl.flask)}</div></div><div class="bagd" id="bagd"></div><div class="bagc" id="bagc"></div></div><div class="acts">${btn('bk', 'Geri')}<span class="dim">${u.pad ? 'LB / RB sekme değiştirir' : 'Q / R sekme değiştirir'}</span></div></div>`, {
      t: i => { u.bagT = +i; u.inv(back, '.grid button'); }, bk: () => back(), e: k => { if (k === 'sise') return; u.bagT = tabOf(k); u.inv(back, `.grid [data-k="${k}"]`); },
      p: k => {
        const it = ITEMS[k]; if (WEAPONS[k]) { if (S.wp === k) return; S.wp2 = S.wp; S.wp = k; G.setWeapon(); } else if (it.ring) { const i = S.rings.indexOf(k); if (i >= 0) S.rings.splice(i, 1); else { if (S.rings.length >= 2) S.rings.shift(); S.rings.push(k); } G.pl.hp = Math.min(G.pl.hp, G.maxHp()); G.pl.st = Math.min(G.pl.st, G.maxSt()); } else if (it.use) S.quick = k; else return; u.inv(back, `.grid [data-k="${k}"]`);
      }, '@focus': b => { if (b.dataset.k) detail(b.dataset.k); } }, () => back(), f || '.grid button');
    if (!L.length) { $('bagd').innerHTML = `<p class="dim none">${TABS[T][2]}</p>`; hero(S); } u.tab = d => { u.bagT = (T + d + 4) % 4; sfx('tick'); u.inv(back, '.grid button'); };
  };
  const hero = (S, S2) => { const A = derived(S), B = S2 ? derived(S2) : A; $('bagc').innerHTML = `<h3>${esc(S.name)}</h3><p class="dim">${CLASSES.find(c => c.id === S.cls).name}<br>Seviye ${S.lv}</p><table>${Object.keys(STATS).map(k => `<tr><td class="dim">${STATS[k][0]}</td><td>${S.s[k]}</td></tr>`).join('')}</table><table>${A.map((r, i) => `<tr><td class="dim">${r[0]}</td><td>${B[i][1] === r[1] ? r[1] : `${r[1]} <span class="${B[i][1] > r[1] ? 'up' : 'red'}">→ ${B[i][1]}</span>`}</td></tr>`).join('')}<tr><td class="dim">Ruh</td><td class="sl">${num(S.souls)}</td></tr></table>`; };
  const detail = k => {
    const S = G.S, w = WEAPONS[k], it = ITEMS[k], lo = LORE[k] || ['', '']; let st = '', act = '', S2 = null;
    if (w) { const m = w.light[0], now = Math.round(G.atk(S, k)), d = now - Math.round(G.atk(S)); st = `<tr><td>Hasar</td><td>${now}${d ? ` <span class="${d > 0 ? 'up' : 'red'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : ''}</td></tr><tr><td>Hız</td><td>${meter(1.16 - (m.w + m.a + m.r) * .85)}</td></tr><tr><td>Menzil</td><td>${meter(w.reach / 2.2)}</td></tr><tr><td>Sarsma</td><td>${meter(w.poise / 70)}</td></tr><tr><td>Kanama</td><td>${w.bleed ? meter(w.bleed / 26) : 'yok'}</td></tr>${Object.entries(w.sc).sort((a, b) => b[1] - a[1]).map(([s, v]) => `<tr><td>${STATS[s][0]}</td><td><span class="amb">${grade(v)}</span></td></tr>`).join('')}`; act = S.wp === k ? 'Şu an elinde.' : 'Seçersen eline alırsın.' + (w.two ? G.cls().shield ? ' İki el ister, kalkan iner.' : ' İki el ister.' : ''); if (S.wp !== k) S2 = { ...S, wp: k, wp2: S.wp }; }
    else if (k === 'sise') { st = `<tr><td>Kalan</td><td>${G.pl.flask} / ${S.flaskMax}</td></tr>`; act = `${u.pad ? 'X' : 'R'} ile iç.`; }
    else if (it.ring) { const on = S.rings.includes(k); st = `<tr><td>Etki</td><td>${esc(it.d)}</td></tr>`; act = on ? 'Takılı. Seçersen çıkarırsın.' : S.rings.length >= 2 ? 'Seçersen takarsın, ilk yüzüğün çıkar.' : 'Seçersen takarsın.'; S2 = { ...S, rings: on ? S.rings.filter(r => r !== k) : [...S.rings.slice(-1), k] }; if (!on && S.rings.length < 2) S2.rings = [...S.rings, k]; }
    else { st = `<tr><td>Sende</td><td>${S.inv[k]}</td></tr>`; act = it.use ? (S.quick === k ? `Hazır. ${u.pad ? 'Y' : 'F'} ile kullan.` : `Seçersen ${u.pad ? 'Y' : 'F'} tuşuna gelir.`) : { tas: 'Demirci Ösk\'e götür, silahını bilesin.', kirik: 'Bir Kor\'da dinlenince kendiliğinden kullanılır.', anahtar: 'Doğru kapıda kendiliğinden kullanılır.', isik_kesik: 'Elinde asa varken ağır saldırıyla çalışır.', ok_catal: 'Elinde asa varken hafif saldırıyla çalışır.' }[k] || 'Büyük kapı bunu duyar.'; }
    $('bagd').innerHTML = `<div class="pic">${Icon.tag(k, 208)}<table>${st}</table></div><h3>${esc(nameOf(k))}</h3><p class="dim">${lo[0]}</p><p class="lore">${esc(lo[1])}</p><p class="amb use">${act}</p>`; Icon.fill($('bagd')); hero(S, S2);
  };
  const derived = S => [['Sağlık', G.maxHp(S)], ['Dayanıklılık', G.maxSt(S)], ['Öz', G.maxOz(S)], ['Silah hasarı', Math.round(G.atk(S))], ['Büyü hasarı', Math.round(G.spell(S))]];
  u.status = back => { const S = G.S; u.show('status', `<div class="shade"></div><div class="panel"><h2>${esc(S.name)}</h2><div class="row"><div class="grow"><table>${Object.keys(STATS).map(k => `<tr><td>${STATS[k][0]}</td><td>${S.s[k]}</td></tr>`).join('')}</table></div><div class="grow"><table>${derived(S).map(r => `<tr><td class="dim">${r[0]}</td><td>${r[1]}</td></tr>`).join('')}<tr><td class="dim">Ruh</td><td class="sl">${num(S.souls)}</td></tr><tr><td class="dim">Sonraki seviye</td><td>${num(G.cost(S.lv))}</td></tr></table></div></div><p class="desc">${CLASSES.find(c => c.id === S.cls).name}, seviye ${S.lv}${S.ng ? ', Yeni Oyun+' + S.ng : ''}. ${num(S.kills)} öldürme, ${S.deaths} ölüm.</p><div class="acts">${btn('bk', 'Geri')}</div></div>`, { bk: back }, back); };

  // ── ayarlar ──
  const EXE = window.Masaustu, pct = v => Math.round(v * 100) + '%', OPT = { ana: ['Genel ses', pct], ses: ['Efektler', pct], muzik: ['Müzik', pct], size: ['Harf boyu', v => ['küçük', 'orta', 'büyük', 'dev'][v]], kare: ['Kare sınırı', v => ['60', '120', 'sınırsız'][v]], bright: ['Parlaklık', pct], mono: ['Renk', v => v ? 'tek renk' : 'renkli'], blood: ['Kan', v => v ? 'bol' : 'az'], shake: ['Ekran sarsıntısı', v => v ? 'açık' : 'kapalı'], full: ['Tam ekran', () => (EXE ? EXE.tamEkran() : document.fullscreenElement) ? 'açık' : 'kapalı'] };
  // sürgüler: tutup sürükle, ya da sağ/sol
  const SL = { ana: [0, 1], ses: [0, 1], muzik: [0, 1], bright: [.7, 1.5] }, slPos = (k, v) => (v - SL[k][0]) / (SL[k][1] - SL[k][0]) * 100; let slT = 0;
  const slide = (b, v, key) => {
    const k = b.dataset.s, [lo, hi] = SL[k]; v = clamp(Math.round(v * 100) / 100, lo, hi); if (v === u.opt[k]) return; u.opt[k] = v; const q = slPos(k, v) + '%'; b.querySelector('.fl').style.width = q; b.querySelector('u').style.left = q; b.querySelector('em').textContent = pct(v); b.setAttribute('aria-valuenow', Math.round(v * 100)); u.apply(true); const n = performance.now(); if (key || n - slT > 90) { slT = n; sfx('tick'); }
  };
  const dragTo = e => { const t = drag.querySelector('.tr').getBoundingClientRect(), [lo, hi] = SL[drag.dataset.s]; slide(drag, lo + clamp((e.clientX - t.left) / t.width, 0, 1) * (hi - lo)); };
  scr.addEventListener('pointerdown', e => { const b = e.target.closest('button[data-s]'); if (!b || e.button) return; e.preventDefault(); u.sel(b, true); drag = b; b.classList.add('drag'); try { b.setPointerCapture(e.pointerId); } catch (q) { } dragTo(e); });
  scr.addEventListener('pointermove', e => { if (drag) dragTo(e); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) scr.addEventListener(ev, () => { if (drag) { drag.classList.remove('drag'); drag = null; } });
  u.apply = light => { const o = u.opt; Object.assign(Snd.vol, { ana: o.ana, ses: o.ses, muzik: o.muzik }); Snd.setVol(); View.mono = o.mono; View.bright = o.bright; View.shakeK = o.shake ? 1 : 0; !light && u.resize && u.resize(); try { localStorage.setItem('selenotomy-ayar', JSON.stringify(o)); } catch (e) { } };
  u.settings = (back, f = 0) => {
    const o = u.opt; u.show('settings', `<div class="shade"></div><div class="panel s"><h2>Ayarlar</h2><div class="set">${Object.keys(OPT).map(k => `<span>${OPT[k][0]}</span>${SL[k] ? `<button class="sld" data-s="${k}" role="slider" aria-label="${OPT[k][0]}" aria-valuemin="${SL[k][0] * 100}" aria-valuemax="${SL[k][1] * 100}" aria-valuenow="${Math.round(o[k] * 100)}"><span class="tr"><span class="fl" style="width:${slPos(k, o[k])}%"></span><u style="left:${slPos(k, o[k])}%"></u></span><em>${pct(o[k])}</em></button>` : `<button data-a="o:${k}" aria-label="${OPT[k][0]}">${OPT[k][1](o[k])}</button>`}`).join('')}</div><p class="desc">Yüzdeleri tutup sürükle ya da sağ, sol tuşlarıyla kaydır. Diğerleri tıklayınca değişir. Zorluk ayarı arıyorsan: yok.</p><div class="acts">${btn('bk', 'Geri')}</div></div>`, {
      o: (k, b) => {
        const i = btns().indexOf(b); if (k === 'full') { if (EXE) EXE.tamEkran(1); else if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => G.msg('Tarayıcı tam ekrana izin vermedi.')); setTimeout(() => u.screen === 'settings' && u.settings(back, i), 350); return; }
        if (k === 'size') o.size = (o.size + 1) % 4; else if (k === 'kare') o.kare = (o.kare + 1) % 3; else o[k] = !o[k]; u.apply(); u.settings(back, i);
      }, bk: () => back() }, () => back(), f);
  };
  const KEYS = [['Yürü', 'W A S D', 'sol çubuk'], ['Nişan al', 'fare', 'sağ çubuk'], ['Hızlı saldırı', 'sol tık', 'RB'], ['Ağır saldırı', 'sağ tık', 'RT'], ['Yuvarlan', 'boşluk', 'B'], ['Koş', 'Shift', 'B basılı'], ['Savuştur, basılı tut: siper', 'Q', 'LB'], ['Kor şişesi', 'R', 'X'], ['Eşya kullan', 'F', 'Y'], ['Eşya değiştir', 'G', 'yön aşağı'], ['Silah değiştir', 'X', 'yön sağ'], ['Etkileşim', 'E', 'A'], ['Kilitlen', 'Tab, orta tık', 'R3'], ['Hedef değiştir', 'tekerlek (kilitliyken)', 'yön sol'], ['Yakınlaştır', 'tekerlek', ''], ['Çanta', 'I', 'Select'], ['Duraklat', 'Esc, P', 'Start']];
  u.keys = back => u.show('keys', `<div class="shade"></div><div class="panel"><h2>Kontroller</h2><table>${KEYS.map(k => `<tr><td>${k[0]}</td><td style="text-align:left" class="amb">${k[1]}</td><td class="dim">${k[2]}</td></tr>`).join('')}</table><div class="acts">${btn('bk', 'Geri')}</div></div>`, { bk: () => back() }, () => back());

  // ── Kor: seviye, şişe, yolculuk ──
  const stand = () => { if (G.pl.act && G.pl.act.type === 'rest') G.pl.act = null; u.close(); };
  u.rest = k => {
    u.banT = 0; $('ban').classList.remove('on');
    const S = G.S, n = S.inv.kirik || 0, tr = S.dead.can || S.dead.tazi || S.dead.terzi; u.show('rest', `<div class="shade" style="background:linear-gradient(90deg,rgba(4,6,12,.9),transparent 60%)"></div><div class="panel s" style="left:6vw;transform:translate(0,-50%);width:min(460px,88vw)"><h2>${esc(k.name)}</h2><div class="menu">${btn('lv', 'Seviye atla')}${btn('fl', `Kor kırığı yak (${n})`, '', n ? '' : 'disabled')}${btn('tr', 'Yolculuk', '', tr ? '' : 'disabled')}${S.won ? btn('ng', 'Yeni Oyun+') : ''}${btn('up', 'Kalk')}</div><p class="desc">Ruh: <span class="sl">${num(S.souls)}</span>. Şişe hakkı: ${S.flaskMax}. ${tr ? '' : 'Yolculuk için önce bir büyük ruh gerek.'}</p></div>`, {
      lv: () => u.level(k), fl: () => { S.inv.kirik--; S.flaskMax++; G.pl.flask = S.flaskMax; sfx('kor'); G.save(); u.rest(k); }, tr: () => u.travel(k), up: stand,
      ng: () => u.ask('Diyar baştan dikilsin mi? Seviyen ve silahların kalır, düşmanlar da güçlenir.', 'Baştan', () => u.trans(() => { G.S.won = null; G.ngPlus(); u.enter(); }), () => u.rest(k)) }, stand);
  };
  u.level = (k, add = {}, f = 0) => {
    const S = G.S, T = { ...S, s: { ...S.s } }; let lv = S.lv, cost = 0; for (const q in add) { T.s[q] += add[q]; for (let i = 0; i < add[q]; i++) cost += G.cost(lv++); } T.lv = lv; const left = S.souls - cost, nx = G.cost(lv), a = derived(S), b = derived(T), can = left >= nx;
    u.show('level', `<div class="shade"></div><div class="panel"><h2>Seviye ${S.lv}${lv > S.lv ? ` <span class="amb">→ ${lv}</span>` : ''}</h2><div class="row"><div class="grow"><div class="list">${Object.keys(STATS).map(q => `<button data-a="p:${q}" data-d="${STATS[q][1]}">${cut(STATS[q][0])}<i>${add[q] ? `<span class="amb">${T.s[q]}</span>` : T.s[q]}</i></button>`).join('')}</div></div><div class="grow"><table>${a.map((r, i) => `<tr><td class="dim">${r[0]}</td><td>${r[1]}${b[i][1] !== r[1] ? ` <span class="amb">→ ${b[i][1]}</span>` : ''}</td></tr>`).join('')}<tr><td class="dim">Ruh</td><td class="sl">${num(left)}</td></tr><tr><td class="dim">Sonraki seviye</td><td class="${can ? '' : 'red'}">${num(nx)}</td></tr></table></div></div><p class="desc" id="ds">${can ? 'Bir özelliğe bas, bir puan ekle.' : 'Ruh yetmiyor. Ruhlar dışarıda, yürüyorlar.'}</p><div class="acts">${btn('ok', 'Onayla', '', cost ? '' : 'disabled')}${btn('rs', 'Sıfırla', '', cost ? '' : 'disabled')}${btn('bk', 'Geri')}</div></div>`, {
      p: q => { if (can) u.level(k, { ...add, [q]: (add[q] || 0) + 1 }, Object.keys(STATS).indexOf(q)); else sfx('tick'); }, rs: () => u.level(k), bk: () => u.rest(k), '@focus': e => { if (e.dataset.d && can) $('ds').textContent = e.dataset.d + '.'; },
      ok: () => { S.souls = left; S.s = T.s; S.lv = lv; G.pl.hp = G.maxHp(); G.pl.st = G.maxSt(); G.pl.oz = G.maxOz(); sfx('soul'); G.save(); u.level(k); } }, () => u.rest(k), f);
  };
  u.travel = k => u.show('travel', `<div class="shade"></div><div class="panel s"><h2>Hangi ateşe?</h2><div class="menu">${World.kors.filter(q => q.lit).map(q => btn('t:' + q.id, q.name, '', q.id === k.id ? 'disabled' : '')).join('')}${btn('bk', 'Geri')}</div></div>`, { t: id => u.trans(() => { G.travel(id); u.enter(); }), bk: () => u.rest(k) }, () => u.rest(k));

  // ── konuşma, demirci, satıcı ──
  u.talk = (id, head) => {
    const S = G.S, T = TALK[id], n = World.npcs.find(q => q.id === id), L = head ? [T.head] : !S.talked[id] ? [...T.first] : [T.idle[Math.floor(rnd(T.idle.length))]], shop = id === 'mirk' ? 'Alışveriş' : id === 'osk' && !head ? 'Silah güçlendir' : null; let i = 0; if (!head && id === 'osk' && S.talked.osk_kus) { L.splice(0, S.talked[id] ? 9 : 0, ...T.dayak); S.talked.osk_kus = 0; } if (!head) S.talked[id] = 1;
    const go = () => { const last = i >= L.length - 1; u.show('talk', `<div class="say"><h2>${esc(n.name)}${head ? ' (kafası)' : ''}</h2><p>${esc(L[i])}</p><div class="acts">${last ? (shop ? btn('sh', shop) : '') + btn('end', head ? 'Yere bırak' : 'Görüşürüz') : btn('nx', 'Devam')}</div></div>`, { nx: () => { i++; go(); }, end: u.close, sh: () => id === 'mirk' ? u.shop(head) : u.smith() }, u.close); }; go();
  };
  u.shop = (head, f = 0) => {
    const S = G.S, mul = head ? 2 : 1; u.show('shop', `<div class="shade"></div><div class="panel"><h2>Satıcı Mırk${head ? ' (kafası)' : ''}</h2><div class="list">${SHOP.map(([k, p, m], i) => { const left = m - (S.bought[k] || 0), c = p * mul; return `<button data-a="b:${i}" data-d="${esc(LORE[k][1])} Sende ${S.inv[k] || 0} tane var." ${left > 0 ? '' : 'disabled'}><span class="li">${Icon.tag(k, 36)}${cut(ITEMS[k].name)}</span><i>${left > 0 ? `<span class="${S.souls >= c ? 'sl' : 'red'}">${num(c)} ruh</span>, ${left} kaldı` : 'bitti'}</i></button>`; }).join('')}</div><p class="desc" id="ds"></p><p>Ruh: <span class="sl">${num(S.souls)}</span></p><div class="acts">${btn('bk', 'Yeter')}</div></div>`, {
      b: (i, e) => { const [k, p] = SHOP[i], c = p * mul; if (S.souls < c) { $('ds').textContent = 'Ruhun yetmiyor. Veresiye defterini de kestiler.'; return; } S.souls -= c; S.bought[k] = (S.bought[k] || 0) + 1; G.give(k, 1, true); sfx('pickup'); const q = btns().indexOf(e); G.save(); u.shop(head, q); }, bk: u.close, '@focus': e => { if (e.dataset.d) $('ds').textContent = e.dataset.d; } }, u.close, f);
  };
  const upCost = v => [v < 3 ? 1 : v < 6 ? 2 : 3, Math.round(260 * Math.pow(v + 1, 1.35) / 10) * 10];
  u.smith = (f = 0) => {
    const S = G.S; u.show('smith', `<div class="shade"></div><div class="panel"><h2>Demirci Ösk</h2><div class="list">${Object.keys(S.weps).map(k => { const v = S.weps[k], [t, r] = upCost(v), ok = (S.inv.tas || 0) >= t && S.souls >= r; return `<button data-a="u:${k}" ${v >= 10 ? 'disabled' : ''} data-d="Hasar ${Math.round(G.atk(S, k))}, sonra ${Math.round(G.atk({ ...S, weps: { ...S.weps, [k]: v + 1 } }, k))}."><span class="li">${Icon.tag(k, 36)}${cut(WEAPONS[k].name + (v ? ' +' + v : ''))}</span><i>${v >= 10 ? 'daha keskini yok' : `<span class="${ok ? 'sl' : 'red'}">${t} taş, ${num(r)} ruh</span>`}</i></button>`; }).join('')}</div><p class="desc" id="ds"></p><p>Kesik Taşı: ${S.inv.tas || 0}. Ruh: <span class="sl">${num(S.souls)}</span></p><div class="acts">${btn('bk', 'Yeter')}</div></div>`, {
      u: (k, e) => { const [t, r] = upCost(S.weps[k]); if ((S.inv.tas || 0) < t || S.souls < r) { $('ds').textContent = (S.inv.tas || 0) < t ? 'Taş yok. Taşsız olmaz.' : 'Ruh yok. Ruhsuz da olmaz.'; return; } S.inv.tas -= t; S.souls -= r; S.weps[k]++; sfx('parry'); const q = btns().indexOf(e); G.save(); u.smith(q); }, bk: u.close, '@focus': e => { if (e.dataset.d) $('ds').textContent = e.dataset.d; } }, u.close, f);
  };

  // ── ölüm ve son ──
  u.dead = () => {
    const again = () => u.trans(() => { G.toKor(); u.enter(); }), w = G.fell ? 'DÜŞTÜN' : 'KESİLDİN'; u.show('dead', `<div class="w">${cut(w)}</div><div class="b fade" style="animation-delay:1.1s"><p>${esc(G.dieLine)}</p>${btn('go', 'Yeniden birleş')}</div>`, { go: again }, again);
    $('hud').classList.remove('on'); const c = scr.querySelector('.w .cut'); void c.offsetWidth; requestAnimationFrame(() => c.classList.add('on'));
  };
  const END = { kes: ['AÇIK YARA', ['İplik koptu.', 'Ay\'ın iki yarısı birbirine son bir kez baktı, sonra herkes kendi yoluna gitti.', 'Diyar artık tamamen kesik. Kimse dikmeye kalkmıyor.', 'Kılıcını yere bıraktın. O da ikiye ayrıldı, alışkanlıktan.']], bagla: ['DİKİŞ TUTTU', ['Düğümü attın.', 'Ay yerine oturdu. Biraz yamuk ama yerinde.', 'Dikiş tutsun diye ipin ucunda birinin beklemesi gerekiyor.', 'O biri sensin. Kolun yorulunca haber ver.']] };
  u.ending = () => {
    const e = END[G.endHow], S = G.S; let i = 0; $('hud').classList.remove('on'); const next = () => {
      if (i < e[1].length) { u.show('end', `<div class="in"><p class="fade">${esc(e[1][i])}</p></div><div class="foot">${btn('n', 'Devam')}</div>`, { n: next }, next); i++; return; }
      u.show('end', `<div class="in"><h2 class="fade">${cut(e[0], 1)}</h2><p class="fade" style="animation-delay:.5s">${esc(S.name)}, ${CLASSES.find(c => c.id === S.cls).name}, seviye ${S.lv}</p><table class="fade" style="animation-delay:.9s;max-width:420px;margin:18px auto;text-align:left"><tr><td>Süre</td><td>${time(S.time)}</td></tr><tr><td>Kesilen can</td><td>${num(S.kills)}</td></tr><tr><td>Kesilen her şey</td><td>${num(S.cuts)}</td></tr><tr><td>Kesildiğin</td><td>${num(S.deaths)} kez</td></tr></table><div class="acts fade" style="justify-content:center;animation-delay:1.6s">${btn('ng', 'Yeni Oyun+')}${btn('mn', 'Ana menü')}</div></div>`, { ng: () => u.trans(() => { G.S.won = null; G.ngPlus(); u.enter(); }), mn: () => u.trans(toTitle) });
    }; next();
  };

  // ── HUD geri bildirimleri ──
  let msgT = 0, soulT = 0, soulN = 0, shown = 0, saveT = 0, cache = {}, lagH = 1, lagB = 1; const set = (id, h) => { if (cache[id] !== h) { cache[id] = h; $(id).innerHTML = h; } };
  G.msg = u.msg = (t, T = 3.4) => { $('msg').innerHTML = t; $('msg').style.opacity = 1; msgT = T; };
  u.got = (n, c, k) => { const d = document.createElement('div'); d.innerHTML = `<span>${esc(n)}${c > 1 ? ' ×' + c : ''}</span>${k && Icon.has(k) ? Icon.tag(k, 48) : ''}`; Icon.fill(d); $('got').appendChild(d); setTimeout(() => d.remove(), 3400); sfx('pickup'); };
  u.souls = n => { soulN += n; soulT = 1.6; }; u.saved = () => { saveT = 1.6; };
  u.banner = (t, s, T = 3, kind) => { const b = $('bt'); b.className = 'cut'; b.dataset.t = t; b.textContent = t; b.style.setProperty('--c', kind === 1 ? 'var(--red)' : kind === 2 ? 'var(--amber)' : 'var(--ink)'); $('bs').textContent = s || ''; $('ban').classList.add('on'); void b.offsetWidth; requestAnimationFrame(() => b.classList.add('on')); u.banT = T; };
  u.zone = n => { if (!(u.banT > 1)) u.banner(n, '', 3); };
  const bar = (n, v, lag, col, ch) => { const a = clamp(Math.ceil(n * v - .001), 0, n), b = clamp(Math.ceil(n * lag), a, n); return `<span style="color:${col}">${ch.repeat(a)}</span><span style="color:#f3e9d0">${'-'.repeat(b - a)}</span><span style="color:#465275">${'.'.repeat(n - b)}</span>`; };
  u.hud = dt => {
    if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0; if (u.banT > 0 && (u.banT -= dt) <= 0) $('ban').classList.remove('on'); if (saveT > 0) { saveT -= dt; $('save').style.opacity = saveT > 0 ? 1 : 0; } if (soulT > 0 && (soulT -= dt) <= 0) soulN = 0;
    if (G.state === 'dead' && u.banT > 0) { u.banT = 0; $('ban').classList.remove('on'); } if (!G.S || !G.pl) return; const p = G.pl, S = G.S, H = G.maxHp(), hf = Math.max(0, p.hp / H); lagH = hf > lagH ? hf : Math.max(hf, lagH - dt * .35);
    set('bars', bar(clamp(Math.round(H / 9), 16, 44), hf, lagH, '#ff4058', '/') + '\n' + bar(clamp(Math.round(G.maxSt() / 5), 14, 50), p.st / G.maxSt(), 0, '#62cf7e', '|') + '\n' + bar(clamp(Math.round(G.maxOz() / 5), 6, 40), p.oz / G.maxOz(), 0, '#bda9f5', '='));
    const q = S.quick && S.inv[S.quick] > 0 ? S.quick : null, hs = (k, key, n, dim) => k ? `<div class="hs${dim ? ' z' : ''}">${Icon.tag(k, 50)}<em>${key}</em>${n !== '' ? `<b>${n}</b>` : ''}</div>` : '', hh = hs('sise', u.pad ? 'X' : 'R', p.flask, !p.flask) + hs(q, u.pad ? 'Y' : 'F', q && S.inv[q]) + hs(S.wp2, u.pad ? '→' : 'X', ''); if (cache.bl !== hh) { set('bl', hh); Icon.fill($('bl')); }
    shown = Math.abs(S.souls - shown) < 2 ? S.souls : lerp(shown, S.souls, Math.min(1, dt * 9)); set('sl', num(shown)); if (soulN) set('sp', '+' + num(soulN)); $('sp').style.opacity = soulT > 0 ? 1 : 0;
    const b = G.boss; $('boss').style.display = b ? 'block' : 'none'; if (b) { const f = Math.max(0, b.hp / b.hpM); lagB = u.bl !== b ? 1 : Math.max(f, lagB - dt * .12); u.bl = b; set('bn', `<span class="red">${b.f.name}</span><small>${esc(b.f.title)}</small>`); set('bb', bar(clamp(Math.floor(innerWidth * .46 / 8), 28, 84), f, lagB, '#ff4058', '/')); }
    if (u.hints && u.hints.length && G.state === 'play' && !u.screen) { if (S.lit.esik) { u.hints = null; return; } u.hintT -= dt; if (u.hintT <= 0 && msgT <= 0) { const h = u.hints.shift(); G.msg(h[0], h[1] - 1.2); u.hintT = h[1]; } }
  };
  // diyar halkının sözü: koyu şerit üstünde durur, arkada ne olursa olsun okunur. Sonuna kadar parlak kalır, en son bir anda söner
  const soz = (g, f, font) => {
    const e = f.e, [px, py] = R.project([e.x, e.y + (e.h || 1.7) + .55, e.z]), s = f.sz || (f.red ? 19 : 15); font(s, f.red); const w = g.measureText(f.txt).width + 24, h = s + 14, x = clamp(px, w / 2 + 8, Math.max(w / 2 + 8, innerWidth - w / 2 - 8)), y = clamp(py - 14 - f.dy, h / 2 + 8, innerHeight - h / 2 - 8);
    g.globalAlpha = sat((f.T - f.t) / .16); g.fillStyle = f.red ? '#12060b' : '#05070d'; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = f.red ? '#ff4058' : '#8792ad'; g.fillRect(x - w / 2, y - h / 2, 2, h); g.fillStyle = f.red ? '#ff6b7d' : '#eef2fb'; g.fillText(f.txt, x + 1, y + 1); g.globalAlpha = 1;
  };
  // düşman çubukları, hasar sayıları, kilit işareti, etkileşim yazısı
  u.overlay = (g, use) => {
    g.clearRect(0, 0, innerWidth, innerHeight); if (!G.pl || !R.vp || G.state === 'title' || G.state === 'ending' || u.mode === 'create') return; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const font = (s, b) => g.font = `${b ? 'bold ' : ''}${s}px "Cascadia Mono",Consolas,Menlo,monospace`, txt = (t, x, y, c, a = 1) => { g.globalAlpha = a; g.lineWidth = 4; g.strokeStyle = '#05070d'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); g.globalAlpha = 1; }, play = G.state === 'play';
    if (play) for (const e of G.foes) { if (e.f.boss || !(e.hpT > 0 || e === G.lock)) continue; const [x, y] = R.project([e.x, e.y + e.h + .45, e.z]), n = e.f.elite ? 14 : 10, k = Math.ceil(sat(e.hp / e.hpM) * n); font(12, 1); const cw = g.measureText('/').width, x0 = x - n * cw / 2; g.textAlign = 'left'; txt('/'.repeat(k), x0, y, '#ff5468'); txt('.'.repeat(n - k), x0 + k * cw, y, '#8792ad'); g.textAlign = 'center'; }
    if (G.lock && play) { const e = G.lock, [x, y] = R.project([e.x, e.y + e.h * .55, e.z]), o = 1.5 + Math.sin(View.t * 6); g.fillStyle = '#ff4058'; g.strokeStyle = '#05070d'; g.lineWidth = 1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * o, y - 6); g.lineTo(x + s * (o + 6), y); g.lineTo(x + s * o, y + 6); g.closePath(); g.fill(); g.stroke(); } }
    for (const f of G.floats) { if (f.e && f.e.npc ? u.screen : G.state === 'dead') continue; if (f.e && f.e.npc) { soz(g, f, font); continue; } const e = f.e, [x, y] = R.project(e ? [e.x, e.y + (e.h || 1.7) + .55, e.z] : [f.x, f.y, f.z]), k = f.t / f.T; font(f.sz || (f.big ? 34 : f.num ? (f.red ? 19 : 15) : 15), f.red || f.num); txt(f.txt, x + (f.num ? Math.sin(f.y * 99 + f.x * 7) * 16 : 0), y - (f.num ? 10 + 34 * Math.sqrt(k) : 14 + f.dy), f.num ? (f.red ? '#ffd27a' : '#f2ecd8') : f.red ? '#ff6476' : '#dfe5f2', k > .7 ? (1 - k) / .3 : 1); }
    if (use && play && !u.screen && !$('ban').classList.contains('on')) { const [x, y] = R.project([use.x, use.y, use.z]); font(15); const t = `${u.pad ? 'A' : 'E'}  ${use.txt}`, tw = g.measureText(t).width + 22; g.globalAlpha = .88; g.fillStyle = '#05070d'; g.fillRect(x - tw / 2, y - 14, tw, 28); g.globalAlpha = 1; g.fillStyle = '#e8324a'; g.fillRect(x - tw / 2, y - 14, 2, 28); g.fillStyle = '#dfe5f2'; g.fillText(t, x + 2, y + 1); }
  };
  u.loadOpt = () => { try { Object.assign(u.opt, JSON.parse(localStorage.getItem('selenotomy-ayar') || '{}')); delete u.opt.fx; } catch (e) { } }; return u;
})();
G.ui = UI;
