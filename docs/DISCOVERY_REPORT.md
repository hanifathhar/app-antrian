# DOKUMEN DISCOVERY & REVERSE ENGINEERING (PHASE 0)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi Dokumen:** 1.0.0  
**Status:** Baseline Terverifikasi  
**Tanggal:** 09 November 2026  
**Penanggung Jawab:** Professional Software Engineering Team  

---

## 1. PENDAHULUAN & MANDAT PROYEK

Aplikasi **Queue SIMRS** merupakan aplikasi pemanggilan antrian rumah sakit modern, aman, andal, dan real-time yang dirancang khusus untuk UPT RSUD Pintu Padang. Aplikasi ini memulihkan dan memodernisasi fungsi pemanggilan antrian loket pendaftaran dan customer service yang sebelumnya tidak berfungsi, dengan tetap mempertahankan integritas data operasional SIMRS yang berbasis MySQL (`mlite_antrian_loket`).

Dokumen Discovery ini disusun sesuai mandat **Master Prompt Queue SIMRS** dan aturan **`.rules`**, dengan memisahkan secara tegas antara **Fakta Terverifikasi**, **Asumsi Teruji**, dan **Hal yang Belum Diketahui**.

---

## 2. INVENTARISASI ATURAN & SUMBER KEBENARAN (SSOT)

Berdasarkan pemeriksaan menyeluruh terhadap root project:
1. **Aturan Mutlak (`.rules`)**:
   - Sumber kebenaran tertinggi adalah keputusan pemilik proyek, disusul `spec.md`, data empiris database SIMRS, dan dokumen arsitektur.
   - **Prinsip Utama:** *Zero destructive operations*. Dilarang keras melakukan `DROP`, `TRUNCATE`, atau mutasi struktur database SIMRS.
   - **Prisma ORM** hanya boleh digunakan untuk mengelola database internal aplikasi (`Queue SIMRS MySQL`).
   - Akses ke database SIMRS wajib menggunakan **`mysql2`** dengan parameterized queries dan conditional update.
   - Dilarang membuat record baru pada `mlite_antrian_loket` saat pemanggilan ulang (recall).
   - Seluruh akses database wajib berada di sisi server (*Server-side only*). Tidak boleh ada koneksi database dari browser client.
   - Display TV publik tidak boleh menampilkan data medis/PII pasien (nama, NIK, No. RM, diagnosa).

2. **Spesifikasi Produk (`spec.md`)**:
   - Mengatur 9 Kebutuhan Fungsional utama (FR-01 s.d. FR-09).
   - Menetapkan siklus hidup antrian: `0` (Belum Dipanggil) $\rightarrow$ `1` (Sedang Dipanggil) $\rightarrow$ `2` (Selesai).
   - Pemanggilan ulang tetap berstatus `1`, namun wajib memicu event audio-visual baru via event store aplikasi.

---

## 3. ANALISIS REFERENSI DESAIN UI/UX (`prototype.png`)

Pemeriksaan berkas citra prototype visual resolusi tinggi (`prototype.png` / `Perbandingan Dashboard Operator dan Layar TV Antrean.png`) menghasilkan spesifikasi desain terinci:

### 3.1 Dashboard Operator (Desktop Workstation)
- **Struktur Layout:**
  - **Sidebar Navigasi (Kiri):** Menggunakan latar warna biru dongker gelap (*Deep Navy* `#0c2340` / `#132f50`). Memuat identitas aplikasi: Logo palang medis putih + teks "SIMRS RSUD - Pemanggilan Antrian", menu item vertikal (Antrian [aktif], Riwayat, Laporan, Pengaturan), dan profil operator di bagian bawah ("Petugas Loket 1 - Operator").
  - **Header Utama:** Memuat judul "Dashboard Operator", subjudul "Loket Pendaftaran", badge tanggal ("Selasa, 21 Jan 2026"), badge jam real-time digital ("10:24:36"), dan status koneksi live.
  - **Area Kerja Antrian (2 Kolom):**
    - **Kolom Kiri (Daftar Antrian Belum Dipanggil):** Menampilkan badge counter total antrian menunggu (contoh: "12"). Tabel bersih berisi kolom `No.`, `No. Antrian` (misal A-008 s.d. A-013), dan `Waktu` registrasi (misal 10:05).
    - **Kolom Kanan (Panel Antrian Aktif):**
      - **Kartu Sedang Dipanggil:** Latar hijau tebal (`#16a34a`), menampilkan nomor antrian berukuran besar (contoh "A-008"), ikon loket + label "Loket 1", serta sub-kartu putih di sisi kanan yang menampilkan "Waktu Panggil: 10:22:15" dan "Jumlah Panggil: 1x".
      - **Tombol Aksi Utama (Grid 3 Tombol):**
        1. **Panggil Berikutnya** (Warna Hijau `#16a34a` dengan ikon megaphone/speaker).
        2. **Panggil Ulang** (Warna Biru `#2563eb` dengan ikon refresh).
        3. **Selesaikan Pelayanan** (Warna Oranye `#ea580c` dengan ikon checkmark dalam lingkaran).
      - **Tombol Aksi Sekunder (Grid 2 Tombol Outline):**
        1. **Panggil Nomor** (Tombol outline biru dengan ikon keypad modal).
        2. **Lewati** (Tombol outline oranye/merah dengan ikon bendera).
  - **Komponen Alur & Dialog:**
    - Visualisasi alur proses antrian 3 langkah: `0 Belum Dipanggil` $\rightarrow$ `1 Sedang Dipanggil` $\rightarrow$ `2 Selesai`.
    - Modal dialog "Panggil Nomor": Input nomor antrian tujuan dengan tombol Batal dan Panggil.
    - Modal dialog konfirmasi "Selesaikan Pelayanan?": Menanyakan konfirmasi penyelesaian sebelum mengubah status menjadi `2`.
  - **Tabel Riwayat Pemanggilan (Bawah):** Filter tanggal, kolom No. Antrian, Loket, Waktu Panggil, Waktu Selesai, dan Badge Status (Hijau "Selesai", Biru "Dipanggil").

### 3.2 Layar TV Display Antrean (Landscape 16:9, Target 1920×1080)
- **Top Header:**
  - Kiri: Logo Palang Putih + Teks Instansi besar "RSUD Tapanuli Selatan" dan subjudul "Rumah Sakit Umum Daerah".
  - Kanan: Badge Kalender "Selasa, 21 Januari 2026" dan Jam Digital Raksasa "10:24".
- **Komposisi Area Konten (70% Video : 30% Panel Antrian):**
  - **Area Video Dominan (70% lebar kiri):** Menampilkan video edukasi kesehatan / profil rumah sakit dengan pemutar video terintegrasi (indikator durasi, tombol kontrol, progress bar). Video tidak boleh terhenti saat pemanggilan berlangsung.
  - **Panel Antrian (30% lebar kanan, Kontainer Biru Elegan):**
    - **Kartu Nomor Antrian Aktif:** Latar biru tua kontras, judul "Nomor Antrian", teks nomor antrian **RAKSASA** berwarna Kuning/Amber terang (contoh "A-008"), disertai teks keterangan dan ikon: "Silakan menuju Loket 1".
    - **Kartu Antrian Berikutnya:** Sub-panel memuat daftar antrian yang akan dipanggil berikutnya (contoh A-009 Loket 1, A-010 Loket 1, A-011 Loket 1) dalam bentuk kartu pill putih yang jelas terbaca.
- **Bottom Running Text (Footer):**
  - Banner informasi publik biru dengan ikon info lingkaran: "Selamat datang di RSUD Tapanuli Selatan | Silakan tunggu nomor antrian Anda dipanggil."

---

## 4. ANALISIS DATABASE EMPIRIS (`dump-db_simrs-202611091334.sql`)

Pemeriksaan langsung terhadap berkas dump MySQL SIMRS menghasilkan fakta empiris berikut:

### 4.1 Tabel Sumber Antrian: `mlite_antrian_loket`
```sql
CREATE TABLE `mlite_antrian_loket` (
  `kd` int NOT NULL AUTO_INCREMENT,
  `type` varchar(50) NOT NULL,
  `noantrian` varchar(50) NOT NULL,
  `no_rkm_medis` varchar(50) DEFAULT NULL,
  `postdate` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL DEFAULT '00:00:00',
  `status` varchar(10) NOT NULL DEFAULT '0',
  `loket` varchar(10) NOT NULL DEFAULT '0',
  PRIMARY KEY (`kd`)
) ENGINE=InnoDB AUTO_INCREMENT=311 DEFAULT CHARSET=utf8mb3;
```

### 4.2 Analisis Data Aktual (269 Baris Data Terverifikasi)
1. **Distribusi Kolom `type`:**
   - `Loket`: 268 baris (99.6%)
   - `CS`: 1 baris (0.4%)
2. **Distribusi Kolom `status`:**
   - `'0'` (Belum dipanggil): 263 baris
   - `'1'` (Sedang dipanggil): 4 baris
   - `'2'` (Selesai): 2 baris
3. **Distribusi Kolom `loket`:**
   - `'0'`: 263 baris (Semua record dengan status `'0'` memiliki nilai loket `'0'`)
   - `'1'`: 5 baris (Ketika status `'1'` atau `'2'`, nilai loket terisi nomor loket pemanggil, misal Loket 1)
   - `'2'`: 1 baris (Contoh panggilan CS ke Loket 2)
4. **Semantik Waktu (`start_time` & `end_time`):**
   - Saat antrian dibuat oleh anjungan/SIMRS (status `'0'`), `start_time` mencatat jam pembuatan antrian (misal `13:02:29`), sedangkan `end_time` bernilai default `'00:00:00'`.
   - Pada baris status `'1'` dan `'2'`, `end_time` mencatat jam saat pemanggilan/penyelesaian dilakukan oleh petugas.
5. **Kolom `no_rkm_medis`:**
   - 100% sampel bernilai `NULL`. Hal ini membuktikan bahwa tiket antrian loket dicetak di anjungan sebelum pasien melakukan identifikasi rekam medis di loket pendaftaran.
6. **Penomoran `noantrian`:**
   - Berupa string numerik `"1"`, `"2"`, `"3"`, dst., yang di-reset harian per tanggal (`postdate`) dan per tipe (`type`).

### 4.3 Konfigurasi Instansi pada `mlite_settings`
Tabel `mlite_settings` memuat konfigurasi resmi rumah sakit:
- `nama_instansi`: **UPT RSUD Pintu Padang**
- `alamat`: **Jalan Mandailing No.KM.18, Pintu Padang I, Kec. Batang Angkola**
- `kota`: **Tapanuli Selatan**, Provinsi: **Sumatera Utara**
- `vidio` anjungan: **`G4im8_n0OoI`** (Video YouTube RSUD)
- `text_loket` / `text_anjungan`: "SELAMAT DATANG DI UPT RSUD. PINTU PADANG. MOHON PERHATIAN, PELAYANAN PASIEN DILAKUKAN SESUAI NOMOR ANTRIAN. HARAP MENUNGGU PANGGILAN PETUGAS. TERIMA KASIH ATAS KERJA SAMA ANDA."
- `timezone`: **Asia/Jakarta**
- `responsivevoice`: **true**

---

## 5. INVENTARISASI REPOSITORY & RUNTIME ENVIRONMENT

- **Sistem Operasi:** Windows (PowerShell Shell).
- **Node.js Runtime:** `v24.9.0` (LTS compatible).
- **Package Manager:** `pnpm` versi `10.14.0` (sesuai mandat).
- **Git:** `v2.51.0.windows.2`.
- **Status Workspace:** Bersih, siap untuk scaffolding project Next.js 16.

---

## 6. KESIMPULAN FASE 0 & REKOMENDASI

1. Seluruh spesifikasi bisnis, batasan teknis database, referensi visual UI/UX, dan data empiris telah terpetakan secara lengkap dan akurat.
2. Arsitektur pemisahan dua database (Database SIMRS unmanaged via `mysql2` dan Database Queue SIMRS managed via `Prisma`) wajib menjadi fondasi utama.
3. Tim engineering siap beralih ke penyusunan dokumen kesenjangan teknis (`TECHNICAL_GAP_ANALYSIS.md`), rencana implementasi (`IMPLEMENTATION_PLAN.md`), dan register risiko (`RISK_REGISTER.md`).

