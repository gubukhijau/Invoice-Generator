# Panduan Ekspor Menjadi File APK Android

Aplikasi **Invoice Generator** ini sudah dilengkapi dukungan **PWA (Progressive Web App)** sehingga pengguna Android & iOS bisa langsung menginstalnya ke layar utama dari browser tanpa mengunduh file manual.

Jika Anda ingin menghasilkan file **`.apk`** yang bisa dibagikan langsung (atau `.aab` untuk Google Play Store), gunakan salah satu cara berikut:

---

## Cara 1 — Cepat & Gratis dengan PWABuilder (Tanpa Android Studio)

Cocok jika Anda ingin file `.apk` cepat tanpa iklan native AdMob:

1. Publikasikan aplikasi ke domain HTTPS Anda (mis. Vercel atau Cloud Run).
2. Buka **https://www.pwabuilder.com**.
3. Masukkan URL aplikasi HTTPS Anda lalu klik **Start**.
4. Pilih **Package for Stores → Android** dan unduh paket `.apk` / `.aab` siap pasang.

---

## Cara 2 — Build APK Native dengan Capacitor + AdMob Asli

Gunakan cara ini agar **pengaturan Google AdMob dari panel admin** aktif secara native di Android:

1. Unduh/ekspor kode sumber proyek ini ke komputer Anda (dengan Node.js dan Android Studio terpasang).
2. Pasang Capacitor & plugin AdMob:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor-community/admob
   ```
3. Bangun versi produksi web lalu buat proyek Android:
   ```bash
   npm run build
   npx cap add android
   npx cap sync android
   ```
4. Tambahkan **AdMob App ID** Anda ke file `android/app/src/main/AndroidManifest.xml` di dalam tag `<application>`:
   ```xml
   <meta-data
       android:name="com.google.android.gms.ads.APPLICATION_ID"
       android:value="ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX" />
   ```
5. Buka proyek di Android Studio:
   ```bash
   npx cap open android
   ```
6. Di Android Studio pilih menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## Mengakses Halaman Admin AdMob Tersembunyi

Tidak ada tombol atau tautan admin yang ditampilkan kepada pengguna biasa. Anda dapat membukanya melalui:

- URL rahasia: `https://domain-anda/#/kelola-admob`
- Atau pintasan keyboard di komputer: `Ctrl + Shift + Alt + A`

**Penting untuk keamanan:** Atur variabel lingkungan **`ADMIN_PASSCODE`** melalui panel **Secrets / Environment Variables** sebelum aplikasi dipublikasikan agar akses admin selalu terlindungi di sisi server.
