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
- `masaustu/`: oyun penceresi, kayıt dosyası ve exe oluşturma. `npx electron masaustu/simge.js` Windows, Android ve iPhone simgelerini tek çizimden üretir
- `indir/`: oyunun hazır Windows, Android ve iPhone paketleri (Git LFS ile tutulur)
- `web/`: tarayıcı sürümünün simgesi ve link önizleme resmi (`paylas.jpg`, exe'ye girmez)
- `mobil/`: Android ve iPhone uygulaması (Capacitor). Oyunun kendisi burada değil, paketlerken kopyalanır
- `test/`: testler ve geliştirme araçları

## Android paketi

JDK 21 ya da üstü ve Android SDK gerekir. SDK'nın yeri `mobil/android/local.properties` dosyasına `sdk.dir=...` olarak ya da `ANDROID_HOME` ortam değişkenine yazılır. SDK'da `platforms;android-37.0` paketi kurulu olmalı; eksik derleme araçlarını Gradle kendisi indirir.

```
cd mobil
npm install
npm run apk
```

Çıkan dosya: `indir/SELENOTOMY-android.apk`. Bu bir deneme paketidir; mağaza için imzalı paket (AAB) ayrıca üretilir.

## iPhone paketi

Derlemek için Mac ve Xcode gerekir. Mac'te başka kurulum istemeyen hazır proje Windows'ta da üretilir:

```
cd mobil
npm install
npm run iphone
```

Çıkan dosya `indir/SELENOTOMY-iphone-proje.zip`. Mac'te açılır, `SELENOTOMY.xcodeproj` ile derlenir. İçindeki kimlik `com.selenotomy.deneme`; App Store paketi `com.selenotomy.game` olacak.

`DENEME=1 node mobil/kopyala.js`, oyunda kendi kendine gezip durum yazan bir sürüm çıkarır (`test/iphone.js`). Oyuncuya gidecek pakette kullanma.

## Tarayıcı sürümü

GitHub Pages, `main` dalının kökündeki `index.html` ve `js/` klasörünü yayınlar: [emrekiracbedel.github.io/SELENOTOMY](https://emrekiracbedel.github.io/SELENOTOMY/). `main`'e gönderilen her değişiklik birkaç dakika içinde linke yansır, ayrıca paketlemek gerekmez. Kökteki `.nojekyll` dosyası GitHub'ın dosyaları olduğu gibi sunmasını sağlar, silinmemeli.

## Testler

`node test/world.test.js` gibi tek tek çalıştırılır: `world`, `sim`, `demirci`, `mola`, `sirlar`, `kilit`, `dil`, `denge`, `kenar`, `kule`, `mahzen`, `rasathane`, `son`, `tus`, `ara`. `dil` testi İngilizcesi eksik kalan metinleri listeler.
