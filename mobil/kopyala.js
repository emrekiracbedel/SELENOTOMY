'use strict';
// oyunun dosyalarını telefona girecek klasöre (mobil/www) kopyalar, sayfaya uygulama içinde olduğunu söyler
const fs = require('fs'), path = require('path'), kok = path.join(__dirname, '..'), www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true }); fs.cpSync(path.join(kok, 'js'), path.join(www, 'js'), { recursive: true });
const h = fs.readFileSync(path.join(kok, 'index.html'), 'utf8'), y = h.replace('<script src="js/00-dil.js">', '<script>window.Mobil = 1;</script>$&'); if (y === h) throw Error('index.html içinde ilk oyun dosyası bulunamadı');
// DENEME=1: sanal telefonda kendi kendine oynayan deneme sürümü. Oyuncuya giden pakette yok
const dn = process.env.DENEME ? ['drive', 'iphone'].map(f => { fs.copyFileSync(path.join(kok, 'test', f + '.js'), path.join(www, f + '.js')); return `<script src="${f}.js"></script>`; }).join('') : '';
fs.writeFileSync(path.join(www, 'index.html'), dn ? y.replace('</body>', dn + '</body>') : y); console.log('kopyalandı: ' + fs.readdirSync(path.join(www, 'js')).length + ' dosya');
