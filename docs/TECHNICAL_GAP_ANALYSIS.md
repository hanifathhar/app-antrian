# ANALISIS KESENJANGAN TEKNIS (TECHNICAL GAP ANALYSIS)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  
**Penanggung Jawab:** Solution Architect & Technical Lead  

---

## 1. PENDAHULUAN

Analisis Kesenjangan Teknis (*Technical Gap Analysis*) ini membandingkan kondisi sistem eksisting (modul antrian SIMRS legacy yang tidak berfungsi) dengan spesifikasi target modern yang diatur dalam `spec.md`, `.rules`, dan `prototype.png`. Dokumen ini merumuskan jembatan arsitektural dan teknis yang harus dibangun tanpa merusak atau mengubah skema database SIMRS.

---

## 2. MATRIKS KESENJANGAN ARSITEKTUR & TEKNOLOGI

| Dimensi | Kondisi Eksisting (Legacy SIMRS) | Target Queue SIMRS (Modern) | Strategi Mitigasi / Jembatan Teknis |
|---|---|---|---|
| **Framework & UI** | Modul web PHP legacy / template kaku, pemanggilan macet | Next.js 16 (App Router), React 19, TypeScript Strict, Tailwind CSS, shadcn/ui | Membangun antarmuka modern yang modular, cepat, dan reaktif sesuai prototype |
| **Koneksi Database** | Akses langsung ke satu database monolitik SIMRS | Arsitektur Dual Database: SIMRS MySQL (`mysql2`) + Queue SIMRS MySQL (`Prisma ORM`) | Pemisahan logis ketat: `DATABASE_URL` untuk Prisma, `SIMRS_DATABASE_*` untuk adapter server-side |
| **ORM & Migrasi** | Tidak ada versioned migration terstruktur | Prisma Migrate hanya untuk database Queue SIMRS. Zero DDL/migration pada SIMRS | Menetapkan larangan migration pada database SIMRS; hanya parameterized SQL via `mysql2` |
| **Real-Time Sync** | Polling berat / refresh halaman manual | Server-Sent Events (SSE) dengan reconnection handling + controlled polling fallback | SSE endpoint `/api/display/{deviceCode}/events` dengan event ID unik dan reconnection replay |
| **Manajemen Audio** | Pemanggilan berbasis script lama yang rawan blokir autoplay | Web Speech API (ID-ID) + Fallback Audio Lokal dengan Audio Playback Queue | Implementasi antrean pemutaran audio di client display TV agar suara tidak saling memotong |
| **Display TV Publik** | Tampilan statis, video dan antrian tidak terintegrasi dengan baik | Display 16:9 (1920×1080), 70% Video Player, 30% Panel Antrian Raksasa | CSS Grid 16:9 fleksibel, video tetap berjalan saat pemanggilan berbunyi |
| **Pencegahan Concurrency** | Rawan race condition (dua operator memanggil nomor yang sama) | Transaksi atomik, conditional update (`status = '0'`), checking affected rows | Query atomic selection dengan row locking (`FOR UPDATE`) dan conditional update |
| **Audit & Event Store** | Tidak ada jejak audit pemanggilan ulang / aksi operator | Dedicated event store `queue_call_events` & `queue_audit_logs` pada DB internal | Pencatatan setiap mutasi dan pemanggilan ulang lengkap dengan request ID & user ID |
| **Privasi Data Pasien** | Rawan mengekspos data medis jika digabungkan sembarangan | Zero PII di layar publik; display hanya menampilkan nomor antrian & loket | Isolasi data: Display endpoint hanya mengirim nomor antrian dan loket tujuan |

---

## 3. BEDAH DETAIL KESENJANGAN TEKNIS KRITIS

### 3.1 Kesenjangan Integritas Status & Pemanggilan Ulang (Recall)
- **Masalah:** Pada sistem SIMRS legacy, pemanggilan ulang seringkali menyebabkan error karena status antrian sudah berubah menjadi `1` atau justru memicu penambahan record baru yang merusak nomor urut.
- **Solusi Target:**
  - Status tetap `1` pada `mlite_antrian_loket`.
  - Dilarang keras melakukan `INSERT` baru pada tabel SIMRS.
  - Backend menerbitkan record baru pada tabel internal `queue_call_events` dengan `event_type = 'RECALLED'`, UUID baru, dan timestamp server.
  - Display TV menerima event baru ini melalui stream SSE, menyalakan highlight visual, dan memutar suara ulang tanpa memutus video yang sedang berjalan.

### 3.2 Kesenjangan Penanganan Concurrency (Race Condition Antar Operator)
- **Masalah:** Ketika dua petugas loket menekan tombol "Panggil Berikutnya" pada saat yang hampir bersamaan, keduanya berpotensi mendapatkan nomor antrian yang sama.
- **Solusi Target:**
  ```sql
  -- Langkah 1: Ambil kandidat dengan locking dalam transaksi database SIMRS
  SELECT kd, noantrian, type 
  FROM mlite_antrian_loket 
  WHERE postdate = CURDATE() AND status = '0' AND type = ?
  ORDER BY kd ASC 
  LIMIT 1 
  FOR UPDATE;

  -- Langkah 2: Conditional update atomik
  UPDATE mlite_antrian_loket 
  SET status = '1', loket = ?, end_time = CURTIME()
  WHERE kd = ? AND status = '0';
  ```
  - Backend memvalidasi `affectedRows === 1`. Jika `affectedRows === 0`, transaksi di-rollback dan operator diarahkan untuk retry secara aman (*Optimistic Concurrency Control*).

### 3.3 Kesenjangan Pemutar Audio & Smart TV Autoplay Policies
- **Masalah:** Browser modern (Chrome, Tizen, WebOS pada Smart TV) secara ketat memblokir pemutaran audio otomatis tanpa adanya interaksi pengguna (*gesture user*).
- **Solusi Target:**
  - Menyediakan overlay modal/tombol "Mulai Tampilan Layar & Audio" yang diaktifkan oleh petugas rumah sakit saat menghidupkan Smart TV di pagi hari.
  - Implementasi *Audio Queue Service* berbasis Web Audio Context / HTML5 Audio: setiap event panggilan masuk ke dalam antrean (FIFO), diputar bergantian dengan jeda teratur, dan dilengkapi opsi volume control serta test chime.

### 3.4 Kesenjangan Kontrol Hak Akses (RBAC) & Keamanan Display
- **Masalah:** Ketiadaan autentikasi berbasis peran yang membedakan petugas pendaftaran, administrator, dan perangkat display publik.
- **Solusi Target:**
  - Implementasi **Auth.js** dengan session cookie secure (HttpOnly, SameSite=Lax/Strict).
  - Pembagian 4 peran: `ADMINISTRATOR`, `OPERATOR`, `AUDITOR`, `DISPLAY`.
  - Endpoint publik untuk Display TV dilindungi dengan `device_token` berbasis bearer atau API key perangkat display yang dapat dirotasi dan hanya memiliki hak baca (*read-only*). Display TV tidak memiliki akses mutasi status.

---

## 4. KESIMPULAN ARSITEKTURAL

Kesenjangan teknis antara sistem SIMRS lama dan spesifikasi target dapat dijembatani secara elegan melalui pola **Hexagonal Architecture (Ports and Adapters)**:
1. Domain Core Queue SIMRS tetap murni dan tidak bergantung pada detail database legacy.
2. SIMRS Adapter menangani integrasi baca/tulis ke tabel `mlite_antrian_loket` secara aman, terisolasi, dan ber-audit.
3. Event Publisher mendistribusikan event ke Display TV secara real-time via Server-Sent Events (SSE).

