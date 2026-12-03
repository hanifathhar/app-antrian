# CATATAN RILIS RESMI (RELEASE NOTES)
## Queue SIMRS — Versi 1.1.0
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Tanggal Rilis:** 09 November 2026  
**Status Rilis:** Production Ready  

---

## 1. RINGKASAN RILIS

Versi 1.1.0 merupakan rilis resmi perdana aplikasi **Queue SIMRS** yang dibangun menggunakan standar rekayasa perangkat lunak profesional (*Professional Multi-Agent Software Engineering & Delivery*).

Aplikasi ini berhasil memulihkan fungsi pemanggilan antrian rumah sakit yang sebelumnya tidak berfungsi, dengan tetap mempertahankan integritas database MySQL SIMRS eksisting (`mlite_antrian_loket`) dan mengusung arsitektur modern berbasis Next.js 16, React 19, TypeScript Strict, Tailwind CSS, Prisma ORM, dan Server-Sent Events (SSE).

---

## 2. FITUR UTAMA YANG DIRILIS

### 2.1 Dashboard Operator Workstation
- Tata letak setia 100% pada referensi prototype visual (`prototype.png`).
- Sidebar navigasi *Deep Navy* (`#0c2340`) dengan logo palang medis.
- Header dengan jam digital berdetak presisi (*HH:mm:ss*) dan tanggal berbahasa Indonesia resmi.
- Tabel antrian menunggu dengan badge total antrian yang belum dipanggil.
- Kartu aktif hijau tebal (`#16a34a`) dengan nomor antrian berukuran besar dan rincian waktu serta frekuensi panggilan.
- Tiga tombol aksi utama (*Panggil Berikutnya*, *Panggil Ulang*, *Selesaikan Pelayanan*).
- Dua tombol sekunder (*Panggil Nomor Tertentu* dan *Lewati*).
- Dialog konfirmasi penyelesaian pelayanan untuk mencegah salah klik.
- Sinkronisasi real-time instan melalui Server-Sent Events (SSE).

### 2.2 Smart TV Display (Layar Ruang Tunggu 16:9)
- Target resolusi 1920×1080 Full HD landscape.
- Komposisi seimbang: **70% Video Edukasi Rumah Sakit** dan **30% Panel Antrian Raksasa**.
- Nomor antrian aktif berwarna kuning/amber berpijar raksasa dengan animasi highlight saat pemanggilan.
- Daftar 3 nomor antrian berikutnya dalam kartu pill putih bersih.
- Running text pengumuman institusi di bagian footer layar.
- **Audio Engine Mandiri:** Synthesizer lonceng ding-dong dua nada Web Audio API dan pelafalan nomor antrian otomatis via Web Speech API (ID-ID) dengan antrean pemutaran FIFO.
- Penanganan kebijakan autoplay Smart TV dengan prompt aktivasi satu sentuhan.

### 2.3 Konsol Administrasi & Pelaporan Terpadu
- Manajemen pengguna dengan hashing password aman (Bcrypt).
- Manajemen loket pelayanan (Loket 1, Loket 2, Loket CS).
- Manajemen perangkat Smart TV display dan penerbitan token otorisasi.
- Pengaturan identitas rumah sakit, video YouTube, dan teks pengumuman dinamis.
- Rekapitulasi metrik operasional dan fitur ekspor jejak audit ke format CSV.

### 2.4 Keamanan & Integritas Data (Zero Destructive Operations)
- **Zero PII Policy:** Data medis pasien (nama, NIK, No. RM) tidak pernah dikirim ke layar TV publik.
- **Atomic Concurrency Protection:** Transaksi database terisolasi dengan locking `FOR UPDATE` mencegah terjadinya panggilan ganda saat dua operator memanggil bersamaan.
- **Recall Tanpa DML SIMRS:** Pemanggilan ulang tidak menambah baris baru di SIMRS, melainkan dicatat pada event store internal aplikasi.
- **Pemisahan Dual Database:** Prisma ORM hanya mengelola database Queue SIMRS internal; akses SIMRS legacy 100% menggunakan driver parameterized `mysql2`.

---

## 3. HASIL VERIFIKASI KUALITAS & PENGUJIAN

- **Unit & Integration Tests:** 25/25 test lulus 100% (Vitest).
- **TypeScript Strict Compilation:** 0 error.
- **Production Build (`next build`):** 18/18 rute terkompilasi optimal.
- **Health Check Status:** Endpoint `/api/health` mengonfirmasi status `HEALTHY` untuk server dan kedua koneksi database.

