// tarayıcı konsolunda elle ilerletme ve otomatik oyuncu (yalnızca test)
window.T = {
  run(s, each) { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { each && each(i / 60); KD.tick(1 / 60); } return T.st(); },
  st() { const { G, UI } = KD, p = G.pl; return { durum: G.state, ekran: UI.screen, p: p && [p.x.toFixed(1), p.z.toFixed(1), p.y.toFixed(1), Math.round(p.hp)], mob: G.foes.filter(e => e.mode === 'hunt').length, boss: G.boss && G.boss.t, kesik: KD.Debris.list.length }; },
  go(x, z) { const p = KD.G.pl; p.x = x; p.z = z; p.y = KD.World.hAt(x, z); p.safe = [x, z]; p.act = null; KD.View.reset(); },
  start(cls = 'surgun', gift = 'yok') { const { G, UI } = KD; const S = G.newSave(2, 'Deneme', cls, gift); G.load(S); UI.mode = null; UI.tr = null; KD.View.drop = 0; UI.enter(); return T.st(); },
  ms(n = 30) { const t = performance.now(); for (let i = 0; i < n; i++) KD.tick(1 / 60); const gl = document.getElementById('c').getContext('webgl2'), px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return ((performance.now() - t) / n).toFixed(1) + ' ms/kare'; }
};
// piksel büyüteci: tuvalin bir parçasını gerçek pikselleriyle büyütür
T.lens = (x, y, w = 320, k = 4) => { let o = document.getElementById('lens'); if (!o) { o = document.createElement('canvas'); o.id = 'lens'; o.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;image-rendering:pixelated;background:#000'; document.body.append(o); } const h = Math.round(w * innerHeight / innerWidth), c = document.getElementById('c'), d = KD.R.dpr; o.width = innerWidth; o.height = innerHeight; KD.View.frame(1 / 60, KD.G.state === 'title' ? 'title' : 'play'); const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, (x - w / 2) * d, (y - h / 2) * d, w * d, h * d, 0, 0, o.width, o.height); };
T.unlens = () => document.getElementById('lens')?.remove();
// bir düşmanı oyuncunun yanına koy, kıpırdatma
T.pose = (t, dx = 2, dz = -2) => { const { G } = KD, p = G.pl; G.foes.length = 0; const e = G.mkFoe(t, p.x + dx, p.z + dz); e.y = KD.World.hAt(e.x, e.z); e.yaw = Math.atan2(p.x - e.x, p.z - e.z) + .5; for (let i = 0; i < 90; i++) KD.View.frame(1 / 60, 'play'); return T.at(e); };
T.at = e => KD.R.project([e.x, e.y + .9 * (e.scale || 1), e.z]).map(Math.round);
