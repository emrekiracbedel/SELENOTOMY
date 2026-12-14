# SELENOTOMY

Tarayıcıda çalışan, izometrik, ASCII görünümlü souls-like oyun. Kurulum ya da derleme gerekmez, dış bağımlılığı yoktur.

## Çalıştırma

Proje klasöründe bir yerel sunucu aç:

```
python -m http.server 8471
```

Sonra tarayıcıda `http://localhost:8471` adresine git. WebGL2 gerekir, tarayıcıda donanım hızlandırma açık olmalı.

## Klasörler

- `index.html`: sayfa, arayüz stilleri ve dosyaların yüklenme sırası
- `js/`: oyunun kodu, dosyalar numara sırasıyla yüklenir
- `test/`: testler ve geliştirme araçları

## Testler

```
node test/world.test.js
node test/sim.test.js
node test/demirci.test.js
node test/mola.test.js
node test/sirlar.test.js
node test/kilit.test.js
```
