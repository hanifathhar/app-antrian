# REGISTER RISIKO PROYEK (RISK REGISTER)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  
**Penanggung Jawab:** Application Security Engineer & Technical Lead  

---

## 1. PENDAHULUAN

Register Risiko ini mengidentifikasi, mengukur, dan merumuskan langkah mitigasi proaktif terhadap potensi ancaman teknis, integritas data, keamanan, dan operasional dalam pembangunan dan penerapan aplikasi Queue SIMRS.

Setiap risiko diklasifikasikan berdasarkan **Probabilitas (P)** dan **Dampak (I)** menjadi skala risiko **Rendah (Low)**, **Sedang (Medium)**, **Tinggi (High)**, atau **Kritis (Critical)**.

---

## 2. MATRIKS REGISTER RISIKO

| ID | Kategori | Deskripsi Risiko | P | I | Level | Kontrol Pencegahan (Preventative Controls) | Rencana Mitigasi & Kontinjensi | Pemilik Risiko |
|---|---|---|---|---|---|---|---|---|
| **R-01** | Database SIMRS | Kerusakan atau perubahan skema database SIMRS akibat eksekusi migration/DDL | L | C | **High** | Prisma ORM secara eksklusif hanya diarahkan ke database Queue SIMRS. Akses SIMRS hanya melalui driver `mysql2` dengan hak akses database terbatas (SELECT, UPDATE spesifik). Larangan mutlak DDL di `.rules`. | Backup berkala dump database SIMRS sebelum pengujian integrasi; read-only fallback mode. | DBA / Database Engineer |
| **R-02** | Concurrency | Dua operator memanggil nomor antrian berikutnya secara bersamaan sehingga terjadi panggilan ganda (*race condition*) | M | H | **High** | Menggunakan transaksi database dengan klausa `FOR UPDATE` saat seleksi antrian dan *conditional update* `WHERE kd = ? AND status = '0'`. Memeriksa `affectedRows === 1`. | Jika update gagal (affectedRows = 0), transaksi di-rollback secara otomatis dan sistem mengarahkan operator untuk memanggil kandidat berikutnya (*Optimistic Locking*). | Backend Engineer |
| **R-03** | Integritas Antrian | Pemanggilan ulang (*recall*) memicu penambahan baris baru di `mlite_antrian_loket` atau error status | M | H | **High** | Aturan bisnis terkunci di backend: Panggil ulang hanya mengeksekusi operasi baca verifikasi (status harus `'1'`) dan menambahkan event ke `queue_call_events` internal. Tidak ada perintah `INSERT` ke SIMRS. | Test integrasi otomatis memvalidasi bahwa total baris di tabel `mlite_antrian_loket` tidak bertambah sebelum dan sesudah pemanggilan ulang. | QA & Backend Engineer |
| **R-04** | Real-Time TV | Koneksi Server-Sent Events (SSE) terputus pada Smart TV di ruang tunggu sehingga display tertinggal/stale | H | M | **Medium** | Client SSE dilengkapi algoritma *exponential backoff auto-reconnect* dan polling berkala (misal setiap 10 detik) sebagai fallback tersinkronisasi. | Tampilan TV menampilkan indikator visual jika status data terputus dan melakukan refresh otomatis saat koneksi pulih kembali. | Real-Time & Audio Engineer |
| **R-05** | Audio / Media | Browser Smart TV memblokir suara pemanggilan akibat kebijakan Autoplay tanpa interaksi pengguna | H | H | **High** | Menyediakan tombol/layar splash awal "Mulai Layar Antrian & Audio" yang disentuh/diklik sekali oleh petugas saat menyalakan TV setiap pagi. | Jika Web Speech API tidak didukung oleh browser TV, sistem secara otomatis menggunakan fallback audio berkas audio WAV/MP3 lokal. | Real-Time & Frontend Engineer |
| **R-06** | Video Display | Video edukasi gagal dimuat atau crash sehingga merusak seluruh tampilan antrian di Smart TV | M | M | **Medium** | Memisahkan komponen video ke dalam kontainer mandiri dengan *React Error Boundary*. Jika video gagal dimuat, panel antrian tetap beroperasi 100% normal dan video digantikan poster statis. | Menyediakan opsi pemutaran video lokal alternatif atau gambar edukasi kesehatan statis bila URL streaming eksternal terblokir. | Frontend & UI/UX Engineer |
| **R-07** | Privasi Data Pasien | Informasi medis pasien (PII seperti NIK, No. RM, Diagnosa) bocor ke layar publik Smart TV | L | C | **High** | Desain display TV secara tegas hanya menampilkan `noantrian` dan `loket`. API endpoint untuk display (`/api/display/*`) tidak pernah menyertakan kolom `no_rkm_medis` atau data pasien lainnya. | Audit kode otomatis dan verifikasi QA untuk memastikan payload JSON display tidak memuat informasi sensitif apa pun. | Application Security Engineer |
| **R-08** | Akses Tidak Sah | Display TV disalahgunakan untuk mengeksekusi endpoint mutasi pemanggilan antrian | L | H | **Medium** | Display TV hanya diberikan token read-only (*Bearer Display Token*). Seluruh endpoint mutasi (`/api/queue/*/call`, dll.) mewajibkan sesi operator terautentikasi dan izin loket. | Rate limiting ketat dan penolakan langsung (HTTP 403 Forbidden) jika token display mencoba memanggil endpoint mutasi. | Application Security Engineer |
| **R-09** | Sinkronisasi Waktu | Perbedaan waktu jam sistem server dan perangkat display menyebabkan ketidaksesuaian log antrian | M | L | **Low** | Server dikonfigurasi menggunakan NTP server resmi dengan zona waktu `Asia/Jakarta`. Waktu pada display TV dikirimkan dari server melalui SSE / payload state. | Log terstruktur menggunakan timestamp UTC standar ISO-8601 dengan konversi tampilan ke WIB di sisi UI. | DevOps & SRE Engineer |
| **R-10** | Ketidakhadiran Pasien | Pasien yang dipanggil tidak hadir di loket pendaftaran sehingga antrian menggantung | M | M | **Medium** | Disediakan tombol "Lewati" (*Skip*) yang mencatat event `SKIPPED` pada event store aplikasi dan memungkinkan operator melanjutkan ke nomor berikutnya. | Antrian yang dilewati dapat dipanggil kembali melalui fitur "Panggil Nomor Tertentu" jika pasien kemudian hadir di loket. | Product Owner & BA |

---

## 3. PROTOKOL PENANGANAN INSIDEN & ROLLBACK

1. **Insiden Koneksi Database SIMRS:** Jika koneksi database SIMRS terputus, backend mengembalikan status HTTP 503 dengan kode error `SIMRS_UNAVAILABLE`. Operator menerima pemberitahuan jelas dan tombol aksi dinonaktifkan sementara untuk mencegah data korup.
2. **Insiden Kegagalan Mutasi Antrian:** Setiap mutasi status antrian dibungkus dalam transaksi database atomik. Jika terjadi kesalahan di tengah proses, transaksi langsung di-rollback dan error dicatat ke audit log.
3. **Pemberitahuan Stakeholder:** Setiap anomali integritas data atau insiden kritis wajib dilaporkan langsung kepada Technical Lead dan pemilik proyek sebelum tindakan perbaikan manual dilakukan.

