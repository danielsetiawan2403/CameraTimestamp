# 📸 Camera Timestamp, Weather & Location

Aplikasi mobile berbasis **React Native (Expo)** untuk mengambil foto dan menempelkan stempel informasi **tanggal & jam real-time**, **alamat & koordinat GPS**, **temperatur & kondisi cuaca**, serta watermark **Developed by Daniel Setiawan** secara permanen ke dalam hasil foto yang tersimpan di galeri.

---

## 🖼️ Tampilan Hasil Foto Aplikasi

Berikut adalah contoh hasil foto berstempel yang diambil dan disimpan langsung ke galeri menggunakan aplikasi ini:

| Hasil Foto 1 | Hasil Foto 2 | Hasil Foto 3 |
| :---: | :---: | :---: |
| <img src="docs/screenshots/hasil-1.jpg" width="240" alt="Hasil Foto 1" /> | <img src="docs/screenshots/hasil-2.jpg" width="240" alt="Hasil Foto 2" /> | <img src="docs/screenshots/hasil-3.jpg" width="240" alt="Hasil Foto 3" /> |

---


## 👤 Identitas Pembuat

| Keterangan | Detail |
| :--- | :--- |
| **Nama** | Daniel Setiawan |
| **NIM** | `41155050240018` |
| **Mata Kuliah** | Pemrograman Mobile |
| **Tugas** | Sesi 11 — Camera Timestamp, Weather, Location |

---

## 📥 Download Aplikasi (Android APK)

Ingin langsung mencoba aplikasinya di HP Android tanpa perlu menjalankan proyek atau scan QR Expo Go?

👉 **[Download & Install APK (Expo EAS Build)](https://expo.dev/accounts/dnl123/projects/camera-timestamp/builds/bd9157bd-ccff-4618-b69a-19c2828b5388)**

**Cara Install di Android:**
1. Buka link di atas langsung melalui browser di HP Android.
2. Klik tombol **Install / Download** untuk mengunduh file `.apk`.
3. Buka file `.apk` yang sudah terunduh, lalu izinkan **Install dari sumber tidak dikenal (Unknown Sources)** bila diminta.
4. Buka aplikasi **Camera Timestamp**, berikan izin **Kamera**, **Lokasi**, dan **Galeri**, lalu mulai memotret.

---

## ✨ Tentang Aplikasi & Fitur Utama

Aplikasi ini dirancang untuk kebutuhan dokumentasi lapangan maupun laporan foto yang membutuhkan bukti waktu, lokasi, dan kondisi cuaca secara otomatis:

1. **Kamera Langsung (`expo-camera`)**
   - Mendukung kamera belakang dan depan (**Ganti Kamera**).
   - Menampilkan preview overlay metadata secara real-time sebelum foto diambil.
2. **Timestamp Real-time (`id-ID`)**
   - Menampilkan hari, tanggal, bulan, tahun, hingga detik dalam format Indonesia yang terus diperbarui setiap detik dan terkunci tepat saat tombol shutter ditekan.
3. **Lokasi & Koordinat GPS (`expo-location`)**
   - Mengambil titik koordinat (`latitude, longitude`) secara otomatis.
   - Melakukan *reverse geocoding* untuk mengubah koordinat menjadi nama jalan, kecamatan/kelurahan, dan kota/kabupaten.
   - Dilengkapi tombol **Refresh Info** untuk memperbarui lokasi dan cuaca kapan saja.
4. **Suhu & Kondisi Cuaca Gratis (`Open-Meteo API`)**
   - Mengambil suhu udara (°C) dan kode cuaca WMO secara gratis tanpa memerlukan API key, lalu menerjemahkannya ke dalam Bahasa Indonesia (`Cerah`, `Cerah Berawan`, `Berawan`, `Berkabut`, `Gerimis`, `Hujan`, `Salju`, `Badai Petir`).
5. **Merge Foto + Watermark & Simpan ke Galeri (`react-native-view-shot` + `expo-media-library`)**
   - Membungkus foto hasil jepretan bersama kartu stempel informasi dan watermark **`Developed by Daniel Setiawan`** di dalam frame full-bleed tanpa bingkai, lalu menyimpannya sebagai satu file gambar JPG utuh ke galeri perangkat.

---


## 🛠️ Tech Stack

| Teknologi / Library | Versi | Kegunaan |
| :--- | :--- | :--- |
| **Expo SDK** | `~58.1.4` | Framework & tooling pengembangan aplikasi mobile |
| **React Native** | `0.88.2` | Cross-platform mobile UI framework |
| **React** | `19.3.0` | Library UI berbasis komponen |
| **TypeScript** | `~6.0.3` | Static typing untuk kode yang lebih aman dan terstruktur |
| **expo-camera** | `~58.0.15` | Komponen `CameraView` & manajemen izin kamera |
| **expo-location** | `~58.0.24` | GPS (`getCurrentPositionAsync`) & reverse geocoding alamat |
| **expo-media-library** | `~58.0.15` | Menyimpan foto hasil capture langsung ke galeri (`Asset.create`) |
| **react-native-view-shot** | `6.1.1` | Menangkap tampilan foto + overlay stempel menjadi satu file JPG (`captureRef`) |
| **Open-Meteo API** | Free (No API Key) | Data temperatur (`temperature_2m`) & kode cuaca (`weather_code`) real-time |
| **Expo EAS Build** | Cloud Build | Membangun APK Android standalone secara otomatis di cloud |

---

## 📂 Struktur Proyek

```text
CameraTimestamp/
├── assets/                  # Ikon aplikasi & aset statis Expo
├── docs/
│   └── screenshots/         # Contoh hasil foto dari aplikasi
├── App.tsx                  # Kode utama aplikasi (kamera, lokasi, cuaca, preview, save)
├── app.json                 # Konfigurasi Expo, package Android, dan izin plugin native
├── eas.json                 # Konfigurasi profil EAS Build (preview APK & production)
├── index.ts                 # Entry point Expo
├── package.json             # Daftar dependensi dan script
└── tsconfig.json            # Konfigurasi TypeScript
```

---

## 🚀 Cara Menjalankan Proyek Ini

### Prasyarat
- [Node.js](https://nodejs.org/) (disarankan versi LTS)
- `npm` (sudah termasuk bersama Node.js)
- HP Android/iOS dengan aplikasi **Expo Go**, atau akun [Expo](https://expo.dev/) untuk build APK lewat **EAS Build**

### 1. Clone Repository
```bash
git clone https://github.com/danielsetiawan2403/CameraTimestamp.git
cd CameraTimestamp
```

### 2. Install Dependensi
```bash
npm install
```

### 3. Jalankan Development Server
```bash
npx expo start
```
Lalu scan QR code menggunakan **Expo Go** atau tekan `a` untuk membuka di Android Emulator.

> **Catatan:** Untuk pengujian izin galeri (`expo-media-library`) secara penuh di Android terbaru, disarankan menjalankan via **Development Build** atau **Preview APK**.

### 4. Build APK Mandiri via Expo EAS Build (Opsional)
Jika ingin mem-build file `.apk` sendiri di cloud tanpa compile lokal:
```bash
npx eas-cli login
npx eas-cli build --platform android --profile preview
```
Setelah proses build di cloud selesai, Expo akan memberikan link untuk langsung mengunduh file `.apk`.

---

<p align="center">
  <b>Developed by Daniel Setiawan</b> — NIM 41155050240018<br/>
  Tugas Sesi 11 • Pemrograman Mobile
</p>
