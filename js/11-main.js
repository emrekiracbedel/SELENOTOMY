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
  addEventListener('keydown', e => {
    Snd.start(); UI.pad = false; const c = e.code, inp = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (UI.screen) {
      UI.kb = true; const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c] || !inp && { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[c];
      if (UI.tab && (c === 'KeyQ' || c === 'KeyR')) { if (!e.repeat) UI.tab(c === 'KeyQ' ? -1 : 1); } else if (d && !(inp && d[0])) { UI.nav(...d); e.preventDefault(); } else if (c === 'Escape' && !e.repeat) { e.preventDefault(); if (UI.back && !UI.tr) UI.back(); } else if (c === 'Enter' && inp) { UI.nav(0, 1); e.preventDefault(); } else if (c === 'Space' && !inp) { e.preventDefault(); if (!e.repeat) UI.press(); } else if ((c === 'KeyE' || c === 'KeyI' && UI.screen === 'inv' || c === 'KeyP' && UI.screen === 'pause') && !inp && !e.repeat) { c === 'KeyE' ? UI.press() : UI.back && UI.back(); } return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey && c !== 'AltLeft') return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote'].includes(c)) e.preventDefault();
    if (e.repeat) return; keys.add(c); if (G.state !== 'play') return;
    if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); UI.pause(); } else if (c === 'Space') press.roll = true; else if (c === 'KeyQ') press.parry = true; else if (c === 'KeyR') press.heal = true; else if (c === 'KeyF') press.use = true; else if (c === 'KeyJ') press.light = true; else if (c === 'KeyK') press.heavy = true; else if (c === 'KeyE') doUse(); else if (c === 'Tab') G.toggleLock(); else if (c === 'KeyG') cycleItem(); else if (c === 'KeyX') swapWep(); else if (c === 'KeyI') UI.inv(UI.close);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); blockM = false; if (playing()) UI.pause(); });
  addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; mouseOn = true; UI.kb = false; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) UI.pad = false; });
  for (const t of ['pointerdown', 'pointerup', 'click']) addEventListener(t, () => Snd.start()); // dokunmatikte ses ancak parmak kalkınca açılabiliyor
  cv.addEventListener('mousedown', e => { if (!playing()) return; e.preventDefault(); mouseOn = true; if (e.button === 0) press.light = true; else if (e.button === 2) press.heavy = true; else if (e.button === 1) G.toggleLock(); });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('wheel', e => { if (!playing()) return; if (G.lock && !G.boss) { if (wheelT <= 0) { G.switchLock(e.deltaY > 0 ? 1 : -1); wheelT = .18; } } else View.zoom = clamp(View.zoom * (e.deltaY > 0 ? 1.08 : .925), .62, 1.5); }, { passive: true }); let wheelT = 0;

  // ── gamepad ──
  let pb = [], navT = 0;
  function pad(dt) {
    let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(q => q && q.connected && q.buttons.length > 9); } catch (e) { } if (!g) { pb = []; return null; }
    const b = g.buttons.map(q => q.pressed || q.value > .4), hit = i => b[i] && !pb[i], ax = g.axes, o = { lx: ax[0], ly: ax[1], rx: ax[2] || 0, ry: ax[3] || 0, b }; if (b.some(Boolean) || hyp(ax[0], ax[1]) > .4) UI.pad = true;
    if (UI.screen) { UI.kb = UI.pad; navT -= dt; const dx = b[15] || ax[0] > .6 ? 1 : b[14] || ax[0] < -.6 ? -1 : 0, dy = b[13] || ax[1] > .6 ? 1 : b[12] || ax[1] < -.6 ? -1 : 0; if (!dx && !dy) navT = 0; else if (navT <= 0) { UI.nav(dy ? 0 : dx, dy); navT = .2; } if (UI.tab && (hit(4) || hit(5))) UI.tab(hit(4) ? -1 : 1); else if (hit(0)) UI.press(); else if (hit(1) && UI.back) UI.back(); else if (hit(9) && UI.screen === 'pause') UI.close(); }
    else if (G.state === 'play') { if (hit(5)) press.light = true; if (hit(7)) press.heavy = true; if (hit(1)) press.roll = true; if (hit(4)) press.parry = true; if (hit(2)) press.heal = true; if (hit(3)) press.use = true; if (hit(0)) doUse(); if (hit(11)) G.toggleLock(); if (hit(13)) cycleItem(); if (hit(15)) swapWep(); if (hit(14)) G.switchLock(1); if (hit(8)) UI.inv(UI.close); else if (hit(9)) UI.pause(); }
    pb = b; return o;
  }
  function input(dt) {
    const I = G.I, p = G.pl, g = pad(dt); wheelT -= dt; if (!p || !playing() || UI.hold > 0) { I.mag = 0; I.block = I.sprint = false; if (!playing() || UI.hold > 0) for (const k in press) press[k] = false; if (UI.hold > 0) UI.hold -= dt; return; }
    let x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), y = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), m = x || y ? 1 : 0; I.block = keys.has('KeyQ'); I.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const c = View.cam, ry = Math.sin(c.yaw), rx = Math.cos(c.yaw), toW = (a, b) => Math.atan2(rx * a - ry * b, -ry * a - rx * b); // ekran yönü → dünya yönü
    I.aim = null; I.aimD = 0; if (g && UI.pad) { const q = hyp(g.lx, g.ly); if (q > .22) { x = g.lx; y = -g.ly; m = Math.min(1, (q - .12) / .75); } I.block = I.block || g.b[4]; I.sprint = I.sprint || g.b[1]; if (hyp(g.rx, g.ry) > .4) { I.aim = toW(g.rx, -g.ry); I.aimD = 8 * hyp(g.rx, g.ry); } }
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
    input(dt); const tr = UI.tr; if (tr) { tr.t += dt; if (!tr.done) { View.drop = Math.min(1.2, tr.t / .55 * 1.2); if (tr.t >= .55) { tr.done = 1; View.drop = 0; tr.fn(); tr.t = 0; } } else { View.drop = Math.max(0, .8 * (1 - tr.t / .4)); if (tr.t > .4) { View.drop = 0; UI.tr = null; } } }
    const run = G.state !== 'title' && (!UI.screen || G.state !== 'play') && !(tr && !tr.done);
    if (run) { acc += dt; let n = 0; while (acc >= STEP && n++ < 5) { G.step(STEP); acc -= STEP; } if (n >= 5) acc = 0; } else acc = 0; Mola.update(dt, run);
    if (G.state === 'play' && !UI.screen) { use = G.boss || G.pl.act && G.pl.act.type !== 'guard' ? null : G.findUse(); if ((autoT += dt) > 20) { autoT = 0; if (!G.boss && !G.foes.some(e => e.mode === 'hunt')) { UI.park(); G.quietSave(); } } } else use = null;
    if (G.state === 'dead' && G.dieT > (G.fell ? .8 : 2.2) && !UI.screen && !tr) UI.dead(); if (G.state === 'ending' && G.endT > 4 && !UI.screen && !tr) UI.ending();
    View.frame(dt, UI.mode === 'create' ? 'create' : G.state === 'title' ? 'title' : G.state === 'ending' ? 'ending' : 'play'); const lg = UI.screen === 'title' && document.getElementById('logo'); if (lg) UI.drawLogo(lg, View.t); UI.hud(dt); UI.overlay(og, use); Dokun.update(dt, use);
  }
  // Android'in geri tuşu: menüde geri, oyunda duraklat. Başlıkta false döner, uygulama arka plana geçer
  window.GeriTusu = () => { if (UI.tr) return true; if (UI.screen === 'title') return false; if (UI.screen) UI.back && UI.back(); else UI.pause(); return true; };
  document.addEventListener('visibilitychange', () => { Snd.pause(document.hidden); if (document.hidden) { if (playing()) UI.pause(); if (G.S && G.state === 'play') { UI.park(); G.quietSave(); } } });
  addEventListener('pagehide', () => { if (G.S && G.state === 'play') { UI.park(); G.quietSave(); } });

  UI.loadOpt(); Dokun.init({ press, playing, act: doUse, swap: swapWep }); UI.apply(); World.build(); R.setStatic(World.inst); UI.title(); requestAnimationFrame(frame); window.KD = { G, AI, UI, View, World, R, Debris, FOES, Snd, tick };
})();
