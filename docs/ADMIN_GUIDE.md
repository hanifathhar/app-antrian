# PANDUAN PENGGUNA — ADMINISTRATOR (ADMIN GUIDE)
## Konsol Administrasi & Pengaturan Queue SIMRS
**UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)**  
**Versi:** 1.1.0  

---

## 1. MENGAKSES KONSOL ADMINISTRASI
1. Buka browser dan arahkan ke alamat URL: `http://<IP_SERVER>:3000/admin`.
2. Halaman ini menyediakan 6 menu utama:
   - **Ringkasan (Overview):** Status umum dan ringkasan metrik pemanggilan.
   - **Manajemen Pengguna:** Menambah dan mengelola akun operator.
   - **Manajemen Loket:** Menambah dan mengonfigurasi loket pendaftaran / CS.
   - **Perangkat Display TV:** Menghubungkan dan mengelola monitor Smart TV.
   - **Pengaturan Aplikasi:** Konfigurasi nama rumah sakit, video, dan running text.
   - **Laporan Operasional:** Meninjau jejak audit dan ekspor data ke Excel/CSV.

---

## 2. PANDUAN PENGATURAN HARIAN

### 2.1 Menghubungkan Layar Smart TV di Ruang Tunggu
1. Buka peramban pada Smart TV ruang tunggu.
2. Buka URL display: `http://<IP_SERVER>:3000/display/TV-1` (atau sesuaikan dengan kode TV yang didaftarkan).
3. **PENTING UNTUK SUARA TV:** Saat pertama kali layar dibuka setiap pagi, tekan atau klik layar sekali pada tombol banner kuning *"Klik Layar untuk Mengaktifkan Suara Antrian"* agar browser Smart TV memberikan izin pemutaran audio otomatis.
4. Tekan tombol fullscreen pada kontrol video di pojok kanan bawah agar tampilan memenuhi layar 16:9 secara penuh.

### 2.2 Menambah Petugas Loket Baru
1. Buka menu **Manajemen Pengguna**.
2. Masukkan Username, Nama Lengkap, Password, dan pilih Peran (*OPERATOR* atau *ADMINISTRATOR*).
3. Klik tombol **"Tambah Pengguna"**.

### 2.3 Mengganti atau Mengunggah Video Edukasi Layar TV
Sistem mendukung dua pilihan pemutaran video:
1. **Opsi 1: Memberikan Tautan / Link Video:**
   - **Link YouTube:** Masukkan URL lengkap YouTube (contoh: `https://www.youtube.com/watch?v=G4im8_n0OoI`) atau cukup ID videonya saja (`G4im8_n0OoI`).
   - **Tautan Video Langsung:** Masukkan URL berkas video langsung (`https://.../video.mp4` atau `/uploads/videos/...`).
   - Klik tombol **"Simpan Pengaturan"**.
2. **Opsi 2: Mengunggah Berkas Video Lokal (Offline MP4):**
   - Sangat disarankan jika rumah sakit ingin memutar video profil RSUD tanpa bergantung pada koneksi internet.
   - Klik tombol **Pilih File** (format MP4, WebM, OGG hingga 200 MB).
   - Klik tombol biru **"Unggah Video"**.
   - Berkas akan tersimpan di server dan Layar Smart TV ruang tunggu akan langsung memutarnya secara berulang (*loop*).

### 2.4 Mengunduh Laporan Pemanggilan (Ekspor CSV)
1. Buka menu **Laporan Operasional**.
2. Tentukan rentang tanggal pada kolom tanggal mulai dan tanggal selesai.
3. Klik tombol hijau **"Ekspor CSV"**.
4. Berkas CSV akan otomatis terunduh dan dapat langsung dibuka menggunakan Microsoft Excel atau Google Sheets.

