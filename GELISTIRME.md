# Geliştirme notları

Bu dosya oyunu geliştirenler içindir. Oynamak için gerekmez, [README](README.md) yeterli.

## Exe'yi kaynaktan oluşturma

Bilgisayarda Node.js (22.12 ya da üstü) kurulu olmalı.

```
npm install
npm run exe
```

Oyun `dist/SELENOTOMY-win32-x64/` klasöründe, zip hâli `indir/` klasöründe oluşur.

## Geliştirirken açma

```
npm start
```

Pencerede açmak için: `npm start -- --pencere`. Oyunda F11 tam ekranı açıp kapatır.

## Klasörler

- `index.html`: ekran, arayüz stilleri ve dosyaların yüklenme sırası
- `js/`: oyunun kodu, dosyalar numara sırasıyla yüklenir
- `js/00-dil.js`: İngilizce sözlük. Metinlerin aslı kodda Türkçe durur; yeni bir metin eklenince karşılığı buraya yazılır
- `js/10c-dokun.js`: telefon ve tablet için dokunmatik kontroller (yalnız yatay)
- `masaustu/`: oyun penceresi, kayıt dosyası, simge ve exe oluşturma
- `indir/`: oyunun hazır Windows sürümü (Git LFS ile tutulur)
- `test/`: testler ve geliştirme araçları

## Testler

`node test/world.test.js` gibi tek tek çalıştırılır: `world`, `sim`, `demirci`, `mola`, `sirlar`, `kilit`, `dil`. `dil` testi İngilizcesi eksik kalan metinleri listeler.
