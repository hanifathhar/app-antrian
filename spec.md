# SPEC --- Aplikasi Pemanggilan Antrian SIMRS

**Status dokumen:** Baseline spesifikasi awal\
**Versi:** 1.0.0\
**Bahasa:** Bahasa Indonesia\
**Target IDE/agen:** Antigravity IDE dan agen pengembangan berbasis AI\
**Sistem sumber:** SIMRS berbasis MySQL, modul antrian mLite\
**Nama kerja:** Queue SIMRS

------------------------------------------------------------------------

## 1. Tujuan dan ruang lingkup

Aplikasi ini menggantikan atau memperbarui aplikasi pemanggilan antrian
yang sudah tidak berfungsi, dengan tetap menggunakan data antrian SIMRS
yang bersumber dari tabel `mlite_antrian_loket`.

Sistem menyediakan: - Dashboard operator untuk melihat dan memproses
antrian. - Display publik untuk Smart TV/monitor ruang tunggu. -
Pemanggilan suara dan pemanggilan ulang. - Riwayat aktivitas
pemanggilan. - Pengaturan loket dan tampilan. - Monitoring dan pelaporan
operasional.

Aplikasi **bukan** pengganti SIMRS dan tidak boleh mengambil alih proses
registrasi pasien, rekam medis, billing, atau proses klinis.

### 1.1 Sasaran utama

1.  Memulihkan fungsi pemanggilan antrian secara andal.
2.  Menjaga kompatibilitas dengan mekanisme antrian SIMRS yang sedang
    berjalan.
3.  Menghindari perubahan destruktif pada database SIMRS.
4.  Menyediakan pemanggilan real-time atau near-real-time pada display.
5.  Menyediakan jejak audit atas tindakan operator dan sistem.

### 1.2 Di luar ruang lingkup

-   Membuat atau mengubah registrasi pasien.
-   Mengubah data rekam medis.
-   Mengubah status kunjungan pada `reg_periksa`.
-   Mengelola antrean klinis/dokter yang belum terbukti berasal dari
    `mlite_antrian_loket`.
-   Mengubah skema tabel SIMRS tanpa persetujuan eksplisit pemilik
    sistem.
-   Mengklaim integrasi dengan modul lain sebelum kontrak teknisnya
    diverifikasi.

------------------------------------------------------------------------

## 2. Landasan fakta dan keputusan yang telah disepakati

### 2.1 Fakta database dari backup yang diperiksa

Tabel sumber antrian:

``` sql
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3;
```

Fakta yang dapat disimpulkan dari struktur: - Primary key adalah `kd`. -
`status` disimpan sebagai `varchar(10)`, bukan integer. - `loket`,
`type`, dan `noantrian` juga bertipe teks. - `no_rkm_medis` boleh
`NULL`. - Tidak terlihat foreign key atau unique constraint pada DDL
tabel ini. - Tabel tidak memiliki kolom `no_rawat`, `kd_poli`, atau
`kd_dokter`. - Relasi ke data pasien melalui `no_rkm_medis` hanya
mungkin jika nilainya tersedia; contoh data backup yang diperiksa banyak
menunjukkan nilai `NULL`.

Tabel pendukung yang ditemukan pada backup antara lain `reg_periksa`,
`pasien`, `poliklinik`, dan `dokter`. Keberadaan tabel-tabel tersebut
**tidak membuktikan** bahwa tabel antrian memiliki relasi operasional
langsung dengan semuanya.

**Aturan:** jangan mengasumsikan nomor antrian sama dengan nomor
registrasi, nomor rekam medis, nomor poli, atau nomor dokter.

### 2.2 Keputusan status antrian

  -----------------------------------------------------------------------
  Nilai tersimpan         Makna bisnis            Perilaku
  ----------------------- ----------------------- -----------------------
  `0`                     Belum dipanggil         Menunggu dalam daftar
                                                  antrian

  `1`                     Sedang dipanggil        Antrian aktif; dapat
                                                  dipanggil ulang

  `2`                     Selesai                 Tidak tampil dalam
                                                  daftar aktif; tetap
                                                  tersimpan sebagai
                                                  riwayat
  -----------------------------------------------------------------------

Walaupun kolom bertipe teks, aplikasi harus memperlakukan nilai status
secara konsisten sebagai string `"0"`, `"1"`, dan `"2"` pada batas
database.

### 2.3 Transisi status yang disetujui

  -------------------------------------------------------------------------
  Perintah                 Status awal         Status akhir Ketentuan
  --------------- -------------------- -------------------- ---------------
  Buat antrian                     ---                  `0` Tetap mengikuti
  oleh SIMRS                                                mekanisme SIMRS

  Panggil                          `0`                  `1` Hanya satu
  berikutnya                                                transaksi
                                                            pemenang untuk
                                                            satu record

  Panggil ulang                    `1`                  `1` Tidak membuat
                                                            record baru

  Selesaikan                       `1`                  `2` Record tetap
  pelayanan                                                 dipertahankan

  Panggil record                   `2`              Ditolak Tidak tersedia
  selesai                                                   pada alur
                                                            normal
  -------------------------------------------------------------------------

Pemanggilan ulang harus menghasilkan event pemanggilan baru agar suara
dan display dapat dipicu ulang walaupun nomor antrian tidak berubah.

### 2.4 Hal yang belum terverifikasi

Sebelum integrasi produksi, agen wajib memeriksa kode modul SIMRS lama
atau melakukan observasi terkontrol untuk mengetahui: - Kapan dan oleh
proses apa record `mlite_antrian_loket` dibuat. - Arti operasional
`type` (contoh data memuat `Loket` dan `CS`). - Aturan penomoran
`noantrian` dan apakah nomor dapat berulang antar tipe/loket/tanggal. -
Makna `start_time` dan `end_time`, termasuk kapan keduanya diisi. -
Apakah `loket` menunjukkan loket asal, loket tujuan, atau nilai lain. -
Urutan antrian resmi: `kd`, waktu, atau aturan lain. - Apakah aplikasi
lama mengubah kolom selain `status` saat memanggil/menyelesaikan. -
Apakah ada proses lain yang juga mengubah status.

Jangan mengubah semantik kolom-kolom tersebut berdasarkan dugaan.

------------------------------------------------------------------------

## 3. Pengguna, peran, dan otorisasi

### 3.1 Peran minimum

  -----------------------------------------------------------------------
  Peran                               Hak utama
  ----------------------------------- -----------------------------------
  Administrator                       Mengelola akun, konfigurasi, loket,
                                      perangkat display, dan audit

  Operator loket                      Melihat antrian dalam lingkup
                                      loket; memanggil, memanggil ulang,
                                      dan menyelesaikan

  Display publik                      Membaca informasi publik yang
                                      diizinkan; tanpa hak mutasi

  Auditor/supervisor                  Membaca riwayat, laporan, dan audit
                                      sesuai kewenangan
  -----------------------------------------------------------------------

### 3.2 Prinsip otorisasi

-   Terapkan least privilege.
-   Operator hanya boleh bertindak pada loket/kelompok antrian yang
    ditugaskan.
-   Display TV menggunakan kredensial read-only atau token display
    terbatas.
-   Hak administrator tidak boleh otomatis diberikan kepada operator.
-   Semua endpoint mutasi wajib memeriksa autentikasi, otorisasi, dan
    lingkup loket di server.
-   Jangan mengandalkan penyembunyian tombol di UI sebagai kontrol
    keamanan.

### 3.3 Identitas pasien

Display publik sebaiknya hanya menampilkan nomor antrian dan loket.
Jangan menampilkan nama, NIK, nomor rekam medis, alamat, nomor telepon,
diagnosis, atau informasi klinis kecuali ada dasar kebutuhan dan
persetujuan tata kelola yang jelas.

------------------------------------------------------------------------

## 4. Kebutuhan fungsional

### FR-01 --- Dashboard operator

-   Menampilkan tanggal operasional dan identitas loket.
-   Menampilkan jumlah antrian menunggu.
-   Menampilkan daftar antrian berstatus `0`.
-   Menampilkan satu antrian aktif berstatus `1` untuk konteks
    loket/kanal yang sedang dikelola, sesuai hasil verifikasi aturan
    SIMRS.
-   Menampilkan waktu dan jumlah pemanggilan dari log aplikasi jika
    tersedia.
-   Menampilkan indikator koneksi ke server dan status sinkronisasi.
-   Memperbarui data tanpa mengharuskan operator melakukan refresh
    manual.

### FR-02 --- Panggil berikutnya

-   Operator memilih tindakan "Panggil Berikutnya".
-   Server menentukan kandidat berikutnya berdasarkan aturan urutan yang
    sudah diverifikasi.
-   Server memvalidasi bahwa kandidat masih berstatus `"0"`.
-   Perubahan status dilakukan secara atomik/terlindungi dari race
    condition.
-   Jika kandidat telah berubah status oleh proses lain, server
    mengambil kandidat berikutnya atau meminta operator mencoba kembali;
    jangan mengirim panggilan ganda.
-   Setelah sukses, sistem membuat event pemanggilan dan menerbitkan
    pembaruan ke display.

### FR-03 --- Panggil ulang

-   Hanya tersedia untuk antrian aktif berstatus `"1"`.
-   Tidak mengubah status.
-   Tidak membuat record baru pada `mlite_antrian_loket`.
-   Membuat event pemanggilan baru di penyimpanan audit aplikasi.
-   Mengulang audio dan animasi/penekanan visual display.
-   Jumlah panggilan dan waktu panggilan diturunkan dari event log
    aplikasi, bukan dari tebakan atau penghitung lokal browser.

### FR-04 --- Selesaikan pelayanan

-   Hanya dapat dilakukan pada antrian aktif berstatus `"1"`.
-   Mengubah status menjadi `"2"` setelah validasi server.
-   Menyimpan event penyelesaian pada audit aplikasi.
-   Menghapus nomor tersebut dari panel aktif setelah konfirmasi server.
-   Tidak menghapus record sumber.

### FR-05 --- Panggil nomor tertentu

-   Operator dapat memasukkan atau memilih nomor antrian yang memang
    berada dalam cakupan kewenangannya.
-   Server harus mencari record berdasarkan identitas record dan konteks
    antrian yang tepat; jangan hanya mengandalkan `noantrian` karena
    nomor dapat berulang.
-   Status `2` ditolak.
-   Status `0` mengikuti aturan panggil yang sama dengan pemanggilan
    normal.
-   Status `1` diperlakukan sebagai pemanggilan ulang.
-   Semua tindakan dicatat.

### FR-06 --- Display TV

-   Mode layar penuh, rasio 16:9, optimal pada 1920×1080.
-   Area video edukasi/rumah sakit menjadi konten visual dominan.
-   Komposisi acuan: sekitar 70% area konten untuk video dan 30% untuk
    panel antrian.
-   Panel antrian menampilkan nomor aktif dengan ukuran sangat besar,
    loket tujuan, dan daftar antrian berikutnya.
-   Header menampilkan identitas rumah sakit, tanggal, dan jam.
-   Footer menampilkan pesan layanan/informasi publik.
-   Display tidak menampilkan data pasien yang sensitif.
-   Saat ada pemanggilan baru atau pemanggilan ulang, nomor aktif diberi
    penekanan visual dan audio diputar tanpa menghentikan video.
-   Jika video gagal dimuat, panel antrian harus tetap berjalan.
-   Jika koneksi terputus, tampilkan status koneksi dan pertahankan
    tampilan terakhir dengan indikator data tidak real-time; jangan
    berpura-pura bahwa data masih live.

### FR-07 --- Audio pemanggilan

-   Audio menyebut nomor antrian dan loket sesuai konfigurasi.
-   Dapat menggunakan text-to-speech atau berkas audio yang disediakan.
-   Audio dipicu oleh event pemanggilan baru, bukan semata-mata
    perubahan nilai status.
-   Pemanggilan ulang harus dapat memicu audio lagi.
-   Terapkan antrean pemutaran audio agar beberapa event berdekatan
    tidak saling memotong.
-   Sediakan kontrol volume dan uji audio untuk administrator.
-   Kebijakan autoplay browser/TV harus diuji; sediakan prosedur
    aktivasi audio oleh petugas saat perangkat mulai digunakan.

### FR-08 --- Riwayat dan laporan

-   Filter berdasarkan tanggal, loket, tipe, dan status sesuai data yang
    tersedia.
-   Tampilkan waktu panggil, panggil ulang, dan selesai dari event log
    aplikasi.
-   Bedakan data sumber SIMRS dengan event audit aplikasi.
-   Sediakan ekspor hanya jika dibutuhkan dan setelah kontrol akses
    diterapkan.
-   Riwayat tidak boleh mengubah atau menghapus record sumber SIMRS.

### FR-09 --- Pengaturan

-   Identitas rumah sakit dan logo.
-   Daftar loket dan pemetaan operator.
-   Konfigurasi tipe antrian berdasarkan hasil verifikasi.
-   URL/media video dan pesan footer.
-   Pengaturan suara, volume, dan bahasa pelafalan.
-   Token/perangkat display dan status konektivitas.
-   Semua perubahan konfigurasi dicatat.

------------------------------------------------------------------------

## 5. Aturan bisnis dan konsistensi data

1.  `mlite_antrian_loket.kd` adalah identitas record antrian yang
    diketahui dari skema; gunakan sebagai kunci internal integrasi.
2.  Jangan menggunakan `noantrian` sebagai primary key.
3.  Nomor antrian dapat berulang; pencarian harus memasukkan konteks
    tanggal, tipe, loket, dan/atau `kd` sesuai hasil verifikasi.
4.  Status yang dikenal hanya `"0"`, `"1"`, dan `"2"` sampai bukti kode
    lama menunjukkan nilai lain.
5.  Jangan mengubah atau menghapus data historis.
6.  Operasi mutasi harus dilakukan di server, bukan langsung dari
    browser.
7.  Semua perubahan status harus memiliki kondisi status awal yang
    diharapkan.
8.  Tindakan operator harus idempotent atau memiliki idempotency key
    untuk mencegah klik ganda menghasilkan efek ganda.
9.  Event audio/display harus memiliki ID event unik agar konsumen dapat
    mendeteksi duplikasi.
10. Jam sistem server harus tersinkronisasi dan zona waktu operasional
    ditetapkan secara eksplisit.
11. Jangan mengasumsikan `start_time`/`end_time` sebagai waktu
    panggil/selesai sebelum kode lama diverifikasi.
12. Jika aplikasi baru membutuhkan event log, simpan di database
    aplikasi terpisah atau skema yang disetujui; jangan menambah
    kolom/tabel pada database SIMRS tanpa persetujuan.

### 5.1 Pola mutasi aman

Implementasi harus menggunakan transaksi dan conditional update. Contoh
konseptual (bukan skrip siap eksekusi produksi):

``` sql
UPDATE mlite_antrian_loket
SET status = '1'
WHERE kd = ?
  AND status = '0';
```

Aplikasi wajib memeriksa jumlah baris yang terpengaruh: - `1`: transisi
berhasil. - `0`: record tidak ditemukan atau status sudah berubah; baca
ulang dan tangani konflik. - Lebih dari `1`: kondisi anomali; hentikan
proses dan investigasi.

Untuk penyelesaian:

``` sql
UPDATE mlite_antrian_loket
SET status = '2'
WHERE kd = ?
  AND status = '1';
```

Jangan menambahkan perubahan pada `start_time`, `end_time`, `loket`,
atau kolom lain sebelum semantik dan perilaku aplikasi lama dipastikan.

Pemilihan kandidat "berikutnya" harus dilindungi transaksi/locking atau
strategi concurrency yang setara. Conditional update pada record saja
tidak cukup untuk menjamin dua operator tidak memilih kandidat yang sama
secara bersamaan.

------------------------------------------------------------------------

## 6. Data model aplikasi pendamping

Model berikut adalah **usulan untuk database aplikasi baru**, bukan
struktur yang sudah ada pada backup SIMRS.

### 6.1 `queue_call_events`

Tujuan: mencatat setiap aksi pemanggilan dan penyelesaian tanpa mengubah
record sumber.

Kolom konseptual: - `id` --- UUID/ID unik event. - `source_queue_kd` ---
referensi nilai `mlite_antrian_loket.kd` (tanpa memaksakan foreign key
lintas database). - `event_type` --- `CALLED`, `RECALLED`, `COMPLETED`,
`SKIPPED` jika fitur lewati disetujui. - `queue_number_snapshot` ---
snapshot nomor antrian saat event. - `queue_type_snapshot` --- snapshot
tipe. - `counter_snapshot` --- snapshot loket. - `actor_user_id` ---
operator atau identitas sistem. - `occurred_at` --- timestamp server. -
`request_id` --- korelasi request. - `idempotency_key` --- pencegah
duplikasi request. - `metadata` --- metadata non-sensitif, terstruktur.

Indeks yang disarankan: - `(source_queue_kd, occurred_at)` -
`(event_type, occurred_at)` - unique `(idempotency_key)` bila nilainya
disediakan.

### 6.2 `queue_counters`

-   `id`
-   `counter_code`
-   `counter_name`
-   `queue_type`
-   `is_active`
-   `display_order`

### 6.3 `queue_operator_assignments`

-   `id`
-   `user_id`
-   `counter_id`
-   `valid_from`
-   `valid_until`
-   `is_active`

### 6.4 `queue_display_devices`

-   `id`
-   `device_code`
-   `display_name`
-   `counter_scope` atau pemetaan tipe/loket
-   `is_active`
-   `last_seen_at`
-   `configuration`

### 6.5 `queue_app_settings`

Menyimpan konfigurasi aplikasi, pesan display, media, suara, dan zona
waktu.

### 6.6 Data sumber dan data pendamping

-   Data antrian dan status utamanya tetap berasal dari
    `mlite_antrian_loket`.
-   Log panggilan, identitas aktor, konfigurasi, dan status perangkat
    berasal dari database aplikasi pendamping.
-   Jangan membuat salinan penuh data pasien.
-   Hindari menyimpan PII yang tidak dibutuhkan.

------------------------------------------------------------------------

## 7. Arsitektur logis

``` mermaid
flowchart LR
  SIMRS[(SIMRS MySQL<br/>mlite_antrian_loket)]
  API[Queue Application API]
  DB[(Database aplikasi<br/>event, user, config)]
  OP[Dashboard Operator]
  TV[Display Smart TV]
  AUDIO[Audio / TTS]
  SIMRS <--> API
  API <--> DB
  OP <--> API
  API --> TV
  API --> AUDIO
```

### 7.1 Prinsip arsitektur

-   UI operator dan display TV tidak mengakses MySQL secara langsung.
-   Semua akses database melalui service/repository server-side.
-   Pisahkan adapter SIMRS dari domain aplikasi agar perbedaan versi
    SIMRS tidak menyebar ke UI.
-   Gunakan mekanisme push (WebSocket/SSE) bila infrastruktur mendukung;
    sediakan polling terkontrol sebagai fallback.
-   Event pemanggilan harus diterbitkan setelah transaksi status
    berhasil.
-   Gunakan outbox atau mekanisme reliable event delivery jika
    kehilangan event tidak dapat diterima.
-   Video merupakan media display; kegagalan video tidak boleh
    mengganggu proses antrian.

### 7.2 Teknologi

Stack belum dikunci dalam keputusan proyek ini. Agen wajib: 1. Memeriksa
repositori dan lingkungan yang sudah tersedia. 2. Mengusulkan stack yang
kompatibel dengan server SIMRS dan kemampuan deployment. 3. Menjelaskan
alasan dan trade-off. 4. Meminta persetujuan sebelum mengganti stack,
database, atau pola arsitektur yang sudah diputuskan pemilik proyek.

Jangan menganggap preferensi stack dari proyek lain otomatis berlaku
pada proyek ini.

------------------------------------------------------------------------

## 8. Kontrak API konseptual

Nama endpoint final menyesuaikan stack dan pola repositori. Semua
endpoint wajib memakai autentikasi dan validasi server-side.

  ------------------------------------------------------------------------------------
  Method                  Endpoint konseptual                  Fungsi
  ----------------------- ------------------------------------ -----------------------
  GET                     `/api/queue/summary`                 Ringkasan antrian per
                                                               lingkup

  GET                     `/api/queue/waiting`                 Daftar status `0`

  GET                     `/api/queue/active`                  Daftar status `1`

  POST                    `/api/queue/{kd}/call`               Panggil antrian status
                                                               `0`

  POST                    `/api/queue/{kd}/recall`             Panggil ulang status
                                                               `1`

  POST                    `/api/queue/{kd}/complete`           Selesaikan status `1`

  POST                    `/api/queue/call-next`               Pilih dan panggil
                                                               berikutnya secara
                                                               atomik

  GET                     `/api/queue/history`                 Riwayat event

  GET                     `/api/display/{deviceCode}/state`    Snapshot display

  GET/SSE atau WS         `/api/display/{deviceCode}/events`   Event display

  GET                     `/api/health`                        Health check aplikasi
                                                               dan dependensi
  ------------------------------------------------------------------------------------

### 8.1 Format respons

Respons minimal memuat: - `success` - `data` atau `error` -
`requestId` - `timestamp`

Error harus memiliki kode yang stabil, misalnya: - `QUEUE_NOT_FOUND` -
`INVALID_STATUS_TRANSITION` - `QUEUE_ALREADY_PROCESSED` -
`COUNTER_FORBIDDEN` - `CONCURRENT_UPDATE` - `SIMRS_UNAVAILABLE` -
`VALIDATION_ERROR`

Jangan mengirim stack trace, query SQL, kredensial, atau data sensitif
ke klien.

------------------------------------------------------------------------

## 9. UX dan desain antarmuka

### 9.1 Dashboard operator

Layout desktop: - Sidebar navigasi: Antrian, Riwayat, Laporan,
Pengaturan. - Header: nama loket, tanggal, jam, identitas operator,
status koneksi. - Kolom daftar tunggu: nomor, waktu/tanggal, tipe yang
relevan, status. - Panel antrian aktif: nomor besar, loket, waktu
panggil, jumlah panggilan dari event log. - Tombol utama: **Panggil
Berikutnya**, **Panggil Ulang**, **Selesaikan**. - Aksi tambahan:
**Panggil Nomor** bila diizinkan. - Konfirmasi sebelum penyelesaian dan
aksi yang berdampak besar.

Tombol harus memiliki loading state, disabled state, dan umpan balik
sukses/gagal. Cegah klik ganda.

### 9.2 Display TV

-   Rasio utama 16:9.
-   Header: logo/nama rumah sakit, tanggal dan jam.
-   Konten video: sekitar 70% lebar area konten.
-   Panel antrian: sekitar 30% lebar area konten.
-   Nomor aktif paling menonjol pada panel antrian.
-   Loket tujuan ditampilkan jelas.
-   Daftar 3--5 nomor berikutnya, sesuai ruang.
-   Footer untuk informasi publik.
-   Mode fullscreen dan dukungan resolusi 1920×1080.
-   UI tetap terbaca dari jarak ruang tunggu.
-   Jangan menaruh kontrol operator di display publik.

### 9.3 Aksesibilitas

-   Kontras teks memadai.
-   Status tidak dibedakan dengan warna saja; sertakan label/ikon.
-   Ukuran teks TV besar.
-   Navigasi keyboard untuk operator.
-   Beri label aksesibel pada tombol dan input.
-   Hormati pengaturan reduced motion jika tersedia.

------------------------------------------------------------------------

## 10. Keamanan dan privasi

1.  Kredensial database tidak boleh berada di kode frontend, repositori,
    atau file yang dipublikasikan.
2.  Gunakan akun database khusus aplikasi dengan hak minimum.
3.  Pisahkan kredensial read dan write jika desain operasional
    memungkinkan.
4.  Batasi jaringan database; jangan membuka MySQL SIMRS ke internet.
5.  Gunakan TLS pada koneksi yang melewati jaringan tidak tepercaya.
6.  Terapkan session security, password hashing, CSRF protection sesuai
    mekanisme autentikasi, rate limiting, dan validasi input.
7.  Lindungi endpoint display dengan token terbatas dan rotasi token.
8.  Sanitasi nama file/media dan batasi sumber video.
9.  Jangan menampilkan PII pasien di layar publik atau log aplikasi.
10. Log tidak boleh memuat password, token, connection string, atau
    payload sensitif.
11. Audit setiap aksi panggil, panggil ulang, selesai, login, perubahan
    konfigurasi, dan kegagalan otorisasi.
12. Terapkan backup, retensi, dan pemulihan database aplikasi.
13. Lakukan threat modeling dan pengujian keamanan sebelum produksi.
14. Patuhi kebijakan keamanan informasi dan perlindungan data yang
    berlaku di rumah sakit/instansi.

------------------------------------------------------------------------

## 11. Observability dan audit

Metrik minimum: - Jumlah antrian menunggu, aktif, dan selesai. - Jumlah
panggilan dan panggilan ulang. - Waktu respons API. - Latensi event ke
display. - Kegagalan audio. - Ketersediaan koneksi SIMRS. - Koneksi dan
last-seen perangkat display. - Konflik update dan kegagalan transaksi.

Log terstruktur harus memiliki `requestId`, `eventId`, `actorId` (bila
ada), `sourceQueueKd`, dan timestamp. Terapkan retensi sesuai kebijakan
instansi.

------------------------------------------------------------------------

## 12. Strategi pengujian dan QA

### 12.1 Unit test

-   Pemetaan status `"0"`, `"1"`, `"2"`.
-   Validasi transisi status.
-   Aturan panggil ulang.
-   Penentuan lingkup loket.
-   Format nomor dan pelafalan audio.
-   Filter tanggal dan tipe.

### 12.2 Integration test

-   Koneksi ke database uji yang menyerupai struktur SIMRS.
-   Conditional update dan pemeriksaan affected rows.
-   Transaksi panggil dan selesai.
-   Event log dan idempotency.
-   SSE/WebSocket/polling.
-   Kegagalan dan pemulihan koneksi SIMRS.

### 12.3 Concurrency test

-   Dua operator memanggil antrian berikutnya pada waktu hampir
    bersamaan.
-   Dua operator memanggil record yang sama.
-   Klik ganda pada tombol panggil/selesai.
-   Pemanggilan ulang berulang.
-   Event terkirim ulang atau diterima tidak berurutan.

### 12.4 UI/E2E test

-   Login operator.
-   Melihat daftar tunggu.
-   Memanggil berikutnya.
-   Memanggil ulang.
-   Menyelesaikan pelayanan.
-   Memanggil nomor tertentu.
-   Display memperbarui nomor dan memutar audio.
-   Video gagal tetapi informasi antrian tetap berjalan.
-   Reconnect setelah jaringan terputus.

### 12.5 Security test

-   RBAC dan isolasi loket.
-   Broken access control/IDOR.
-   SQL injection dan XSS.
-   CSRF sesuai metode autentikasi.
-   Rate limiting.
-   Kebocoran data melalui API, log, dan display.
-   Pengujian kredensial dan konfigurasi deployment.

### 12.6 Kriteria QA

Tidak boleh rilis jika: - Transisi status tidak sesuai definisi. -
Panggilan ulang membuat record antrian baru. - Ada kemungkinan dua
operator memanggil kandidat yang sama tanpa kontrol concurrency. -
Display menampilkan informasi pasien yang tidak semestinya. - Aplikasi
dapat mengubah tabel SIMRS di luar kolom/operasi yang disetujui. - Tidak
ada audit trail untuk tindakan mutasi. - Tes kritis gagal atau ada
temuan keamanan kritis/tinggi yang belum ditangani.

------------------------------------------------------------------------

## 13. Deployment dan operasi

Lingkungan minimum: - Development. - Testing/staging dengan database uji
atau salinan yang telah dianonimkan. - Production.

Checklist deployment: - Backup dan rencana rollback. - Verifikasi versi
skema SIMRS. - Verifikasi akun dan hak akses database. - Konfigurasi
environment melalui secret manager/environment variables. - Health check
dan monitoring. - Uji audio dan display pada perangkat sebenarnya. -
Sinkronisasi waktu server. - Uji pemulihan setelah restart dan gangguan
jaringan. - Dokumentasi operator dan administrator.

Jangan melakukan migration otomatis pada database SIMRS. Migration
database aplikasi pendamping harus terpisah dan dapat diulang dengan
aman.

------------------------------------------------------------------------

## 14. Tahapan implementasi

### Tahap 0 --- Discovery dan reverse engineering

-   Inventarisasi repositori dan runtime SIMRS.
-   Telusuri source code modul antrian lama.
-   Petakan seluruh query INSERT/UPDATE/SELECT pada
    `mlite_antrian_loket`.
-   Verifikasi makna `type`, `loket`, `start_time`, `end_time`, urutan
    antrian, dan aturan reset harian.
-   Buat baseline query read-only dan hasil observasi.
-   Persetujuan pemilik sistem sebelum mutasi data.

**Exit gate:** mekanisme legacy dipahami dan didokumentasikan.

### Tahap 1 --- Fondasi

-   Setup proyek, konfigurasi, autentikasi, RBAC.
-   Adapter database SIMRS.
-   Database aplikasi pendamping.
-   Logging, audit, health check.

### Tahap 2 --- Operator

-   Daftar tunggu dan antrian aktif.
-   Panggil berikutnya.
-   Panggil ulang.
-   Selesaikan pelayanan.
-   Panggil nomor tertentu.

### Tahap 3 --- Display TV dan audio

-   Layout TV 16:9.
-   Video dominan dan panel antrian.
-   Event real-time.
-   Audio dan antrean audio.
-   Reconnect dan fallback.

### Tahap 4 --- Riwayat, laporan, dan administrasi

-   Riwayat event.
-   Filter dan laporan.
-   Pengaturan loket, operator, media, dan perangkat display.

### Tahap 5 --- Hardening dan go-live

-   QA lengkap.
-   Security testing.
-   Load/concurrency test.
-   UAT petugas.
-   Pilot terbatas.
-   Rollout dan monitoring.

------------------------------------------------------------------------

## 15. Definition of Done

Fitur dinyatakan selesai hanya jika: - Kebutuhan dan acceptance criteria
terpenuhi. - Implementasi sesuai pola arsitektur dan aturan proyek. -
Validasi server-side tersedia. - Unit/integration/E2E test relevan
lulus. - Penanganan error, loading, empty, dan offline state tersedia. -
Audit dan observability diterapkan untuk mutasi. - Tidak ada secret atau
data sensitif di frontend/log. - Dokumentasi API dan perubahan database
diperbarui. - Review QA dan security selesai. - Tidak ada perubahan
database SIMRS yang tidak disetujui.

------------------------------------------------------------------------

## 16. Pertanyaan terbuka yang wajib ditutup sebelum produksi

1.  Apakah `type` memisahkan kategori antrian atau jenis loket?
2.  Apakah satu nomor dapat dilayani oleh lebih dari satu loket?
3.  Bagaimana aturan resmi urutan panggilan?
4.  Apakah satu loket boleh memiliki lebih dari satu antrian berstatus
    `1`?
5.  Bagaimana mekanisme pembatalan atau pasien tidak hadir? Saat ini
    belum ada status batal yang disetujui.
6.  Apa arti `start_time` dan `end_time` dalam aplikasi lama?
7.  Apakah aplikasi lama mengubah `loket` pada saat panggil?
8.  Apakah audio menggunakan TTS lokal, file audio, atau layanan lain?
9.  Apakah video diputar lokal dari server rumah sakit atau URL
    streaming?
10. Bagaimana autentikasi operator akan diintegrasikan dengan akun SIMRS
    atau akun aplikasi tersendiri?

Jangan mengubah pertanyaan terbuka menjadi keputusan teknis tanpa bukti
atau persetujuan.

------------------------------------------------------------------------

## 17. Catatan integrasi dan batas perubahan

-   Tabel `mlite_antrian_loket` merupakan sumber data antrian yang
    dikonfirmasi.
-   Struktur di atas berasal dari backup database yang diperiksa; selalu
    cocokkan dengan skema aktif sebelum implementasi.
-   Aplikasi pendamping tidak boleh menghapus data dari tabel SIMRS.
-   Tidak boleh menambah index, trigger, foreign key, kolom, atau tabel
    ke database SIMRS tanpa persetujuan tertulis.
-   Semua operasi tulis wajib melalui adapter server-side dengan audit
    dan kontrol concurrency.
-   Jika perilaku kode legacy bertentangan dengan spesifikasi ini,
    hentikan perubahan pada bagian terkait, dokumentasikan konflik, dan
    minta keputusan pemilik sistem.
