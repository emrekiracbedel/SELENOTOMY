# SELENOTOMY

Windows için izometrik, ASCII görünümlü souls-like oyun. Steam'de çıkması planlanıyor.

## İndir ve oyna

1. [SELENOTOMY-windows.zip](https://github.com/emrekiracbedel/SELENOTOMY/raw/main/indir/SELENOTOMY-windows.zip) dosyasını indir (yaklaşık 160 MB).
2. Zip'e sağ tıkla, **Tümünü ayıkla** de.
3. Çıkan klasördeki `SELENOTOMY.exe` dosyasını aç.

Windows 10 ya da 11 (64 bit) gerekir. Exe yanındaki dosyalar olmadan çalışmaz, klasörü bütün olarak taşı. Windows "bilinmeyen yayımcı" uyarısı verirse nedeni exe'nin henüz imzalı olmamasıdır.

| Ne | Klavye ve fare | Gamepad |
| --- | --- | --- |
| Yürü, koş | W A S D, Shift | sol çubuk, B basılı |
| Hızlı ve ağır saldırı | sol tık, sağ tık | RB, RT |
| Yuvarlan | boşluk | B |
| Savuştur, siper al | Q | LB |
| Kilitlen | Tab | R3 |
| Kor şişesi | R | X |
| Etkileşim | E | A |
| Çanta | I | Select |
| Tam ekran | F11 | |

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

## Kayıtlar

Windows'ta `%APPDATA%\SELENOTOMY\kayit.json` dosyasında durur. Yanındaki `.yedek` dosyası bir önceki kayıttır.

## Klasörler

- `index.html`: ekran, arayüz stilleri ve dosyaların yüklenme sırası
- `js/`: oyunun kodu, dosyalar numara sırasıyla yüklenir
- `masaustu/`: oyun penceresi, kayıt dosyası, simge ve exe oluşturma
- `indir/`: oyunun hazır Windows sürümü (Git LFS ile tutulur)
- `test/`: testler ve geliştirme araçları

## Testler

`node test/world.test.js` gibi tek tek çalıştırılır: `world`, `sim`, `demirci`, `mola`, `sirlar`, `kilit`.
