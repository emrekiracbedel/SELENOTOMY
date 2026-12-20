'use strict';
// ───────────── girdi ve ana döngü ─────────────
(() => {
  const cv = document.getElementById('c'), ov = document.getElementById('ov'), og = ov.getContext('2d');
  if (!R.init(cv)) { document.getElementById('nogl').style.display = 'flex'; return; }
  const keys = new Set(), press = {}; let mx = innerWidth / 2, my = innerHeight / 2, mouseOn = false, blockM = false, use = null;
  G.I = { press, block: false, sprint: false, aim: null, aimD: 0, mag: 0, dir: 0 };

  function resize() {
    const s = UI.opt.size, w = innerWidth; R.resize(clamp(Math.round(w / [320, 250, 200, 150][s]), [3, 4, 5, 6][s], [5, 8, 10, 13][s]));
    const d = Math.min(2, devicePixelRatio || 1); ov.width = w * d; ov.height = innerHeight * d; og.setTransform(d, 0, 0, d, 0, 0);
  }
  UI.resize = resize; addEventListener('resize', resize); document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); // iki parmak sayfayı büyütmesin

  // ── klavye ve fare ──
  const playing = () => G.state === 'play' && !UI.screen && !UI.tr;
  const doUse = () => { if (playing() && use && !(G.pl.act && G.pl.act.type !== 'guard')) use.fn(); };
  const cycleItem = () => { const S = G.S, L = Object.keys(S.inv).filter(k => ITEMS[k].use && S.inv[k] > 0); if (L.length) { S.quick = L[(L.indexOf(S.quick) + 1) % L.length]; sfx('tick'); } };
  const swapWep = () => { const S = G.S; if (!S.wp2 || G.pl.act) return; [S.wp, S.wp2] = [S.wp2, S.wp]; G.setWeapon(); G.pl.combo = 0; sfx('tick'); G.say(G.pl, WEAPONS[S.wp].name); };
  const YAKIN = [1, .66, 1.42], yakinlas = () => { let i = 0; YAKIN.forEach((z, k) => { if (Math.abs(z - View.zoom) < Math.abs(YAKIN[i] - View.zoom)) i = k; }); View.zoom = YAKIN[(i + 1) % 3]; sfx('tick'); };
  // basınca olan işler. Yürümek, koşmak ve siper basılı tutulan tuşlardan okunur: tut()
  const YAP = { light: () => press.light = true, heavy: () => press.heavy = true, roll: () => press.roll = true, parry: () => press.parry = true, heal: () => press.heal = true, use: () => press.use = true, act: doUse, lock: () => G.toggleLock(), target: () => G.switchLock(1), item: cycleItem, swap: swapWep, zoom: yakinlas, bag: () => UI.inv(UI.close), pause: () => UI.pause() }, yap = id => { if (id && YAP[id]) YAP[id](); }, tut = id => Atama.k[id].some(c => c && keys.has(c));
  addEventListener('keydown', e => {
    Snd.start(); UI.pad = false; const c = e.code, inp = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (!e.shiftKey && !e.altKey && !e.ctrlKey) Atama.ogren(c, e.key);
    if (UI.bekle) { e.preventDefault(); if (!e.repeat) UI.tusGeldi(c); return; }
    const is = c === 'Enter' || c === 'Space' || inp ? null : Atama.ne(c); // menüde Enter, boşluk, Esc ve yön tuşları atama ne olursa olsun çalışır
    if (UI.screen) {
      UI.kb = true; const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c] || { ileri: [0, -1], geri: [0, 1], sol: [-1, 0], sag: [1, 0] }[is];
      if (UI.tab && (c === 'KeyQ' || c === 'KeyR')) { if (!e.repeat) UI.tab(c === 'KeyQ' ? -1 : 1); } else if (d && !(inp && d[0])) { UI.nav(...d); e.preventDefault(); } else if (c === 'Escape' && !e.repeat) { e.preventDefault(); if (UI.back && !UI.tr) UI.back(); } else if (c === 'Enter' && inp) { UI.nav(0, 1); e.preventDefault(); } else if (c === 'Space' && !inp) { e.preventDefault(); if (!e.repeat) UI.press(); } else if ((is === 'act' || is === 'bag' && UI.screen === 'inv' || is === 'pause' && UI.screen === 'pause') && !e.repeat) { e.preventDefault(); is === 'act' ? UI.press() : UI.back && UI.back(); } return;
    }
    if (e.metaKey || e.ctrlKey && !Atama.var_(/^Control/) || e.altKey && !Atama.var_(/^Alt/)) return; if (Atama.ne(c) || ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote'].includes(c)) e.preventDefault();
    if (e.repeat) return; keys.add(c); if (G.state !== 'play') return; if (c === 'Escape') { e.preventDefault(); UI.pause(); } else yap(Atama.ne(c));
  });
  addEventListener('keyup', e => { keys.delete(e.code); if (/^Alt/.test(e.code) && Atama.ne(e.code)) e.preventDefault(); });
  addEventListener('blur', () => { keys.clear(); blockM = false; if (playing()) UI.pause(); });
  addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; mouseOn = true; UI.kb = false; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) UI.pad = false; });
  for (const t of ['pointerdown', 'pointerup', 'click']) addEventListener(t, () => Snd.start()); // dokunmatikte ses ancak parmak kalkınca açılabiliyor
  // tuş atarken fareye basılırsa atanan odur; arkasından gelen tıklama ekrandaki bir düğmeye gitmesin
  let yut = false; addEventListener('mousedown', e => { if (!UI.bekle) return; e.preventDefault(); e.stopPropagation(); yut = true; if (Dokun.on) UI.birak(); else UI.tusGeldi('Mouse' + e.button); }, true); addEventListener('click', e => { if (yut) { e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener('mouseup', e => { keys.delete('Mouse' + e.button); if (e.button > 2) e.preventDefault(); if (yut) setTimeout(() => yut = false); }, true);
  cv.addEventListener('mousedown', e => { if (!playing()) return; e.preventDefault(); mouseOn = true; const c = 'Mouse' + e.button; keys.add(c); yap(Atama.ne(c)); });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('wheel', e => { if (!playing()) return; if (G.lock && !G.boss) { if (wheelT <= 0) { G.switchLock(e.deltaY > 0 ? 1 : -1); wheelT = .18; } } else View.zoom = clamp(View.zoom * (e.deltaY > 0 ? 1.08 : .925), .62, 1.5); }, { passive: true }); let wheelT = 0;

  // ── gamepad ──
  const toW = (a, b) => { const q = View.cam.yaw, s = Math.sin(q), c = Math.cos(q); return Math.atan2(c * a - s * b, -s * a - c * b); }; // ekran yönü → dünya yönü
  let pb = [], navT = 0, navN = 0, gp = null, kos = false, itti = false, padNo = -1, padId = '', padZ = 0, gecT = 0, bosta = {};
  addEventListener('gamepaddisconnected', () => { if (UI.pad && playing() && !pad(0)) UI.pause(); });
  // titreşim: ekran sarsıntısı arttıkça kendiliğinden, vuruşlar G.titre ile gelir. Süren güçlü bir titreşimi zayıfı kesmez
  let sarsO = 0, titB = 0, titG = 0;
  function titret() {
    const d = G.shake - sarsO; sarsO = G.shake; if (d > .07) G.titre(Math.min(1, d * 1.15), Math.min(1, d * .55), 80 + d * 240);
    const q = G.tit; G.tit = null; if (!q || !gp || !UI.pad || !UI.opt.titre) return; const v = gp.vibrationActuator; if (!v || !v.playEffect) return;
    const n = performance.now(), k = q.g + q.z * .6; if (n < titB && k < titG) return; titB = n + q.ms; titG = k;
    try { const r = v.playEffect('dual-rumble', { startDelay: 0, duration: q.ms, strongMagnitude: q.g, weakMagnitude: q.z }); r && r.catch && r.catch(() => { }); } catch (e) { }
  }
  // birden çok kol takılıysa en son kullanılan: öbürüne basılınca ona geçer. Aynı kolu iki kere gösteren programlarda ikisi birden basılı görünür, geçmez
  const basili = q => q.buttons.some(b => b.pressed || b.value > .4);
  function kol(dt) {
    let L = []; try { L = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(q => q && q.connected && q.buttons.length > 9); } catch (e) { } let g = L.find(q => q.index === padNo) || L[0] || null; if (!g) { padNo = -1; return null; }
    for (const q of L) if (!basili(q)) bosta[q.index] = 1; const y = L.find(q => q !== g && bosta[q.index] && basili(q)); gecT = y && !basili(g) ? gecT + dt : 0; if (gecT > .05) { g = y; gecT = 0; } padNo = g.index; return g;
  }
  function pad(dt) {
    const g = gp = kol(dt); if (!g) { pb = []; kos = false; return null; }
    const b = g.buttons.map(q => q.pressed || q.value > .4), hit = i => b[i] && !pb[i], ax = g.axes, o = { lx: ax[0], ly: ax[1], rx: ax[2] || 0, ry: ax[3] || 0, b }; if (b.some(Boolean) || hyp(ax[0], ax[1]) > .4) UI.pad = true; if (g.id !== padId) { padId = g.id; UI.ps = Tus.sony(g.id); } const z = (UI.pad ? 1 : 0) + (UI.ps || 0) * 2; if (z !== padZ) { padZ = z; if (UI.taze && !UI.bekle) UI.taze(); } if (b.some((q, i) => q && !pb[i])) Snd.start();
    if (UI.bekle) { const i = b.findIndex((q, k) => q && !pb[k]); pb = b; if (i >= 0) UI.padGeldi(i); return o; }
    const P = Atama.p; if (UI.screen) { UI.kb = UI.pad; navT -= dt; const dx = b[15] || ax[0] > .6 ? 1 : b[14] || ax[0] < -.6 ? -1 : 0, dy = b[13] || ax[1] > .6 ? 1 : b[12] || ax[1] < -.6 ? -1 : 0; if (!dx && !dy) navT = navN = 0; else if (navT <= 0) { UI.nav(dy ? 0 : dx, dy); navT = navN++ ? .12 : .32; } if (Math.abs(o.ry) > .25) UI.kay(o.ry * dt * 900); if (UI.tab && (hit(4) || hit(5))) UI.tab(hit(4) ? -1 : 1); else if (hit(0)) UI.press(); else if (hit(1) && UI.back) UI.back(); else if ((hit(9) || hit(P.pause)) && UI.screen === 'pause') UI.close(); else if ((hit(8) || hit(P.bag)) && UI.screen === 'inv' && UI.back) UI.back(); }
    else if (G.state === 'play') { for (const id in P) if (hit(P[id])) { if (id === 'run') kos = !kos; else yap(id); } const it = hyp(o.rx, o.ry); if (it > .65 && !itti) { itti = true; if (G.lock) G.yanLock(toW(o.rx, -o.ry)); } else if (it < .35) itti = false; }
    pb = b; return o;
  }
  function input(dt) {
    const I = G.I, p = G.pl, g = pad(dt); wheelT -= dt; if (!p || !playing() || UI.hold > 0) { I.mag = 0; I.block = I.sprint = false; if (!playing() || UI.hold > 0) for (const k in press) press[k] = false; if (UI.hold > 0) UI.hold -= dt; return; }
    let x = tut('sag') - tut('sol'), y = tut('ileri') - tut('geri'), m = x || y ? 1 : 0; I.block = tut('parry'); I.sprint = tut('run');
    const c = View.cam;
    I.aim = null; I.aimD = 0; if (g && UI.pad) { const q = hyp(g.lx, g.ly); if (q > .22) { x = g.lx; y = -g.ly; m = Math.min(1, (q - .12) / .75); } if (q < .5 || p.gasp) kos = false; I.block = I.block || g.b[Atama.p.parry]; I.sprint = I.sprint || g.b[Atama.p.roll] || kos; if (hyp(g.rx, g.ry) > .4) { I.aim = toW(g.rx, -g.ry); I.aimD = 8 * hyp(g.rx, g.ry); } }
    else if (Dokun.on) { const D = Dokun; x = D.x; y = D.y; m = D.m; I.block = D.block; I.sprint = D.sprint; if (D.aim) { I.aim = toW(D.aim[0], D.aim[1]); I.aimD = 4; } else if (D.hedef && D.hedef.hp > 0) { I.aim = angTo(p, D.hedef); I.aimD = dist(p, D.hedef); } }
    else if (mouseOn && R.vp) { const s = R.project([p.x, p.y + .9, p.z]), k = c.viewH / innerHeight, a = (mx - s[0]) * k, b = -(my - s[1]) * k / Math.sin(c.pitch); if (hyp(a, b) > .3) { I.aim = toW(a, b); I.aimD = hyp(a, b); } }
    I.mag = m; if (m) I.dir = toW(x, y);
  }

  // ── ana döngü ──
  let lastT = performance.now(), acc = 0, autoT = 0; const STEP = 1 / 60;
  function frame(now) {
    requestAnimationFrame(frame); const sinir = [60, 120, 0][UI.opt.kare]; if (sinir && now - lastT < 1000 / sinir - 1.2) return; let dt = Math.min(.1, (now - lastT) / 1000); lastT = now; if (dt <= 0) return;
    try { tick(dt); } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } }
  }
  function tick(dt) {
    if (UI.bekle && performance.now() > UI.bekle.t) UI.birak(); input(dt); const tr = UI.tr; if (tr) { tr.t += dt; if (!tr.done) { View.drop = Math.min(1.2, tr.t / .55 * 1.2); if (tr.t >= .55) { tr.done = 1; View.drop = 0; tr.fn(); tr.t = 0; } } else { View.drop = Math.max(0, .8 * (1 - tr.t / .4)); if (tr.t > .4) { View.drop = 0; UI.tr = null; } } }
    const run = G.state !== 'title' && (!UI.screen || G.state !== 'play') && !(tr && !tr.done);
    if (run) { acc += dt; let n = 0; while (acc >= STEP && n++ < 5) { G.adimOnce(); G.step(STEP); acc -= STEP; } if (n >= 5) acc = 0; } else acc = 0; Mola.update(dt, run); titret();
    if (G.state === 'play' && !UI.screen) { use = G.boss || G.pl.act && G.pl.act.type !== 'guard' ? null : G.findUse(); if ((autoT += dt) > 20) { autoT = 0; if (!G.boss && !G.foes.some(e => e.mode === 'hunt')) { UI.park(); G.quietSave(); } } } else use = null;
    if (G.state === 'dead' && G.dieT > (G.fell ? .8 : 2.2) && !UI.screen && !tr) UI.dead(); if (G.state === 'ending' && G.endT > 4 && !UI.screen && !tr) UI.ending();
    if (run) G.araKare(acc / STEP); try { View.frame(dt, UI.mode === 'create' ? 'create' : G.state === 'title' ? 'title' : G.state === 'ending' ? 'ending' : 'play'); const lg = UI.screen === 'title' && document.getElementById('logo'); if (lg) UI.drawLogo(lg, View.t); UI.hud(dt); UI.overlay(og, use); } finally { G.araBitti(); } Dokun.update(dt, use);
  }
  // Android'in geri tuşu: menüde geri, oyunda duraklat. Başlıkta false döner, uygulama arka plana geçer
  window.GeriTusu = () => { if (UI.tr) return true; if (UI.screen === 'title') return false; if (UI.screen) UI.back && UI.back(); else UI.pause(); return true; };
  document.addEventListener('visibilitychange', () => { Snd.pause(document.hidden); if (document.hidden) { if (playing()) UI.pause(); if (G.S && G.state === 'play') { UI.park(); G.quietSave(); } } });
  addEventListener('pagehide', () => { if (G.S && G.state === 'play') { UI.park(); G.quietSave(); } });

  Atama.ctrl = !!window.Masaustu; try { navigator.keyboard.getLayoutMap().then(Atama.duzen, () => { }); } catch (e) { }
  UI.loadOpt(); Dokun.init({ press, playing, act: doUse, swap: swapWep }); UI.apply(); World.build(); R.setStatic(World.inst); UI.title(); requestAnimationFrame(frame); window.KD = { G, AI, UI, View, World, R, Debris, FOES, Snd, tick };
})();
