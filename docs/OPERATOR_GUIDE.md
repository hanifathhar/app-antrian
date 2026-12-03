# PANDUAN PENGGUNA — PETUGAS LOKET (OPERATOR GUIDE)
## Dashboard Pemanggilan Antrian Loket
**UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)**  
**Versi:** 1.1.0  

---

## 1. CARA MASUK KE DASHBOARD OPERATOR
1. Buka browser (Google Chrome atau Microsoft Edge disarankan).
2. Masukkan alamat URL: `http://<IP_SERVER>:3000/dashboard`.
3. Pastikan indikator koneksi di pojok kanan atas menunjukkan status hijau **Online**.

---

## 2. MEMAHAMI TAMPILAN DASHBOARD

```text
+-----------------------------------------------------------------------------------+
| SIMRS RSUD    Dashboard Operator - Loket 1         [Selasa, 21 Jan] [10:24:36] (•) |
+-------------+------------------------------------+--------------------------------+
| [Antrian]   | DAFTAR MENUNGGU (12)               | SEDANG DIPANGGIL               |
| [Riwayat]   | 1. A-008  10:05                    |           A-008                |
| [Laporan]   | 2. A-009  10:08                    |          Loket 1               |
|             | 3. A-010  10:11                    |  Waktu: 10:22:15 | Panggil: 1x |
|             | 4. A-011  10:13                    +--------------------------------+
|             |                                    | [Panggil]   [Panggil]   [Selesai|
|             |                                    | Berikutnya    Ulang     Pelayan]|
|             |                                    | [Panggil Nomor]       [Lewati] |
+-------------+------------------------------------+--------------------------------+
```

---

## 3. PANDUAN LANGKAH KERJA PEMANGGILAN

### 3.1 Memanggil Antrian Pertama / Berikutnya
1. Lihat kartu hijau di sebelah kanan. Jika belum ada antrian aktif, perhatikan jumlah di **Daftar Antrian (Belum Dipanggil)**.
2. Klik tombol hijau **"Panggil Berikutnya"**.
3. Sistem secara otomatis memilih nomor antrian paling awal yang belum dipanggil, menampilkan nomor pada kartu aktif, memancarkan nomor raksasa ke Smart TV ruang tunggu, dan membunyikan suara panggilan otomatis.

### 3.2 Memanggil Ulang Pasien (Recall)
1. Jika pasien yang dipanggil belum segera datang ke loket, klik tombol biru **"Panggil Ulang"**.
2. Suara lonceng dan panggilan akan berbunyi kembali di ruang tunggu.
3. Jumlah pemanggilan pada kartu aktif akan otomatis bertambah (misal menjadi `2x`).

### 3.3 Menyelesaikan Pelayanan Pasien
1. Setelah pelayanan administrasi pasien di loket selesai, klik tombol oranye **"Selesaikan Pelayanan"**.
2. Muncul jendela konfirmasi: *"Ubah status antrian A-008 menjadi Selesai (2)?"*.
3. Klik tombol hijau **"Ya, Selesaikan"**.
4. Kartu aktif akan kembali bersih dan data otomatis masuk ke tabel **Riwayat Pemanggilan**.

### 3.4 Memanggil Nomor Tertentu
1. Jika ada pasien yang perlu dipanggil secara khusus, klik tombol outline **"Panggil Nomor"**.
2. Masukkan nomor antrian (contoh: `A-009`) atau pilih langsung dari daftar antrian menunggu di dalam formulir.
3. Klik **"Panggil"**.

### 3.5 Pasien Tidak Hadir (Lewati)
1. Jika setelah dipanggil berulang kali pasien tetap tidak hadir, klik tombol outline merah **"Lewati"**.
2. Status antrian akan dicatat dilewati dan sistem otomatis siap memanggil nomor antrian berikutnya.

