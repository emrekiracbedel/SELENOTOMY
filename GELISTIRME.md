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
- `mobil/`: Android ve iPhone uygulaması (Capacitor). Oyunun kendisi burada değil, paketlerken kopyalanır
- `test/`: testler ve geliştirme araçları

## Android paketi

JDK 21 ya da üstü ve Android SDK gerekir. SDK'nın yeri `mobil/android/local.properties` dosyasına `sdk.dir=...` olarak yazılır.

```
cd mobil
npm install
npm run apk
```

Çıkan dosya: `indir/SELENOTOMY-android.apk`. Bu bir deneme paketidir; mağaza için imzalı paket (AAB) ayrıca üretilir.

## iPhone paketi

Mac'te Xcode ile açılan hazır proje: `cd mobil && npm install && npm run iphone`. Çıkan dosya `indir/SELENOTOMY-iphone-proje.zip`, Mac'te başka hiçbir kurulum istemez. İçindeki kimlik `com.selenotomy.deneme`; App Store paketi `com.selenotomy.game` olacak.

Aynı zip'i GitHub'ın Mac'i de derleyip sanal telefonda dener (`.github/workflows/iphone.yml`). Her çalıştırma hesabın aylık ücretsiz hakkından birkaç dakika yer.

```
git push origin main:iphone
```

Sonuç `iphone-paket` dalına düşer: `SELENOTOMY-iphone.ipa` (imzasız), sanal iPhone 13'ün ekran görüntüleri ve kayıtlar. İmza, telefona kurulurken atılır. Simge ve açılış resmi `npx electron mobil/simge.js` ile üretilir.

## Testler

`node test/world.test.js` gibi tek tek çalıştırılır: `world`, `sim`, `demirci`, `mola`, `sirlar`, `kilit`, `dil`. `dil` testi İngilizcesi eksik kalan metinleri listeler.
