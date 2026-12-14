window.K = (c, d = 1) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true }));
window.TAP = (c, s = .5) => { K(c); T.run(.1); K(c, 0); T.run(s); };
window.UIs = () => KD.UI.screen + ' ' + [...document.querySelectorAll('#scr [data-a]')].map(b => b.dataset.a + ':' + b.textContent.slice(0, 22) + (b.disabled ? '(x)' : '')).join(' | ');
window.CL = a => { const b = [...document.querySelectorAll('#scr [data-a]')].find(b => b.dataset.a === a); if (!b) return 'YOK ' + a; b.click(); T.run(.4); return UIs(); };
