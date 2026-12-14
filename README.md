# SELENOTOMY

Windows için izometrik, ASCII görünümlü souls-like oyun. Steam'de çıkması planlanıyor.

## Oyunu exe yapma

Bilgisayarda Node.js (22.12 ya da üstü) kurulu olmalı.

```
npm install
npm run exe
```

Oyun `dist/SELENOTOMY-win32-x64/` klasöründe oluşur, `SELENOTOMY.exe` ile açılır. Exe yanındaki dosyalar olmadan çalışmaz, klasörü bütün olarak taşı.

## Geliştirirken açma

```
npm start
```

Pencerede açmak için: `npm start -- --pencere`. Oyunda F11 tam ekranı açıp kapatır.

## Kayıtlar

Windows'ta `%APPDATA%\SELENOTOMY\kayit.json` dosyasında durur. Yanındaki `.yedek` dosyası bir önceki kayıttır.

## Klasörler

- `index.html`: ekran, arayüz stilleri ve dosyaların yüklenme sırası
- `js/`: oyunun kodu, dosyalar numara sırasıyla yüklenir
- `masaustu/`: oyun penceresi, kayıt dosyası, simge ve exe oluşturma
- `test/`: testler ve geliştirme araçları

## Testler

`node test/world.test.js` gibi tek tek çalıştırılır: `world`, `sim`, `demirci`, `mola`, `sirlar`, `kilit`.
