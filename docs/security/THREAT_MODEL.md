# THREAT MODEL (MODEL ANCAMAN KEAMANAN)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  
**Penanggung Jawab:** Application Security Engineer & Technical Lead  

---

## 1. PENDAHULUAN & METODOLOGI

Dokumen ini menganalisis potensi ancaman keamanan pada aplikasi Queue SIMRS menggunakan metodologi **STRIDE** (*Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege*).

Tujuan utama pemodelan ancaman ini adalah:
1. Melindungi database SIMRS dari mutasi tidak sah atau kerusakan struktural.
2. Mencegah kebocoran data medis pasien (*Personally Identifiable Information* / PII) ke ruang publik.
3. Menjamin keandalan panggilan real-time tanpa gangguan *race condition* atau eksploitasi API.

---

## 2. ASET KRITIS SISTEM

| ID | Aset Kritis | Tingkat Klasifikasi | Dampak Jika Terkompromi |
|---|---|---|---|
| **A-1** | Database SIMRS (`mlite_antrian_loket`) | **Kritis (Confidential / Integrity)** | Gangguan operasional pendaftaran rumah sakit, antrian korup |
| **A-2** | Data Medis Pasien (No. RM, NIK, Riwayat) | **Kritis (Privacy / UU PDP)** | Pelanggaran kerahasiaan medis pasien dan sanksi regulasi |
| **A-3** | Kredensial & Sesi Operator Loket | **Tinggi (Authentication)** | Penyalahgunaan wewenang pemanggilan antrian |
| **A-4** | Token Perangkat Smart TV Display | **Sedang (Authorization)** | Manipulasi tampilan monitor ruang tunggu |
| **A-5** | Log Audit Pemanggilan (`queue_call_events`) | **Tinggi (Integrity / Repudiation)** | Kehilangan jejak forensik dan akuntabilitas petugas |

---

## 3. ANALISIS ANCAMAN STRIDE & KONTROL MITIGASI

### 3.1 Spoofing (Pemalsuan Identitas)
- **Ancaman S-1:** Pengguna tidak sah mengaku sebagai operator loket untuk memanggil atau menyelesaikan antrian.
  - *Mitigasi:* Seluruh endpoint mutasi (`/api/queue/*`) memvalidasi cookie session terenkripsi berbasis JWT (`jose`) dan hash password Bcrypt (10 rounds).
- **Ancaman S-2:** Perangkat liar di jaringan rumah sakit mengaku sebagai Smart TV untuk menerima payload data.
  - *Mitigasi:* Display TV diautentikasi menggunakan bearer token unik `dsp_[token]` yang dapat dirotasi oleh Administrator di konsol `/admin`.

### 3.2 Tampering (Manipulasi Data)
- **Ancaman T-1:** Operator memanipulasi parameter HTTP request untuk mengubah status antrian yang sudah selesai (`status = '2'`) atau melompati urutan.
  - *Mitigasi:* Validasi state machine ketat di server-side: status `'2'` ditolak keras (`InvalidStatusTransitionError`). Mutasi status wajib menyertakan kondisi status awal (`WHERE kd = ? AND status = '0'`).
- **Ancaman T-2:** Serangan SQL Injection melalui input parameter `noantrian` atau `counterCode`.
  - *Mitigasi:* Seluruh query SQL pada adapter `mysql2` menggunakan **Parameterized Queries** murni (`execute(sql, params)`). Tidak ada concatenasi string SQL mentah.

### 3.3 Repudiation (Penyangkalan Tindakan)
- **Ancaman R-1:** Petugas menyangkal telah memanggil nomor tertentu atau menyelesaikan antrian tanpa melayani pasien.
  - *Mitigasi:* Setiap mutasi dicatat secara atomik ke tabel internal `queue_call_events` dan `queue_command_logs` lengkap dengan `actorUserId`, `counterSnapshot`, `ipAddress`, dan timestamp server (ISO-8601).

### 3.4 Information Disclosure (Kebocoran Informasi)
- **Ancaman I-1:** Nomor Rekam Medis (`no_rkm_medis`), NIK, atau identitas pasien bocor ke layar publik Smart TV atau disadap dari respons API publik.
  - *Mitigasi:* **Zero PII Policy**. Endpoint display publik (`/api/display/[deviceCode]/state` dan SSE events) secara tegas tidak pernah menyertakan kolom `no_rkm_medis` atau data identitas pasien. Hanya nomor antrian (misal `"A-008"`) dan nomor loket yang ditransmisikan.
- **Ancaman I-2:** Detail error sistem membocorkan struktur tabel database atau connection string melalui stack trace.
  - *Mitigasi:* Formatter respons terpusat [`src/lib/api-response.ts`](file:///c:/ProjectWeb/antrianpipa/src/lib/api-response.ts) menyaring seluruh pesan error internal dan mengembalikan kode error terstandarisasi tanpa stack trace pada mode produksi.

### 3.5 Denial of Service (Gangguan Ketersediaan)
- **Ancaman D-1:** Klik ganda cepat (*rapid double clicking*) oleh operator menyebabkan lonjakan request mutasi paralel.
  - *Mitigasi:* Implementasi status loading button, optimistik locking, dan transaksi atomik dengan `affectedRows === 1`.
- **Ancaman D-2:** Smart TV client melakukan spam koneksi ulang saat jaringan terputus.
  - *Mitigasi:* Client SSE menerapkan *exponential backoff auto-reconnect* dan polling fallback terkontrol (interval 10 detik).

### 3.6 Elevation of Privilege (Peningkatan Hak Akses)
- **Ancaman E-1:** Operator loket mengakses modul administrasi pengguna atau konfigurasi sistem rumah sakit.
  - *Mitigasi:* Pembagian peran tegas pada tingkat skema (`Role.ADMINISTRATOR` vs `Role.OPERATOR`). Endpoint `/api/admin/*` memvalidasi peran pengguna sebelum mengeksekusi operasi.

---

## 4. KESIMPULAN THREAT MODELING

Arsitektur aplikasi Queue SIMRS telah menerapkan prinsip **Defense in Depth**:
1. Server-side validation mutlak (Zod).
2. Parameterized SQL queries murni (mysql2).
3. Pemisahan logis dan hak akses database (Dual DB).
4. Zero PII pada layer presentasi publik.
