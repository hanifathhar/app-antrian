# RENCANA PENGUJIAN KUALITAS (QA TEST PLAN)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  
**Penanggung Jawab:** QA Engineer & Technical Lead  

---

## 1. RUANG LINGKUP & STRATEGI PENGUJIAN

Pengujian aplikasi Queue SIMRS menerapkan pendekatan bertingkat:
1. **Unit Testing (Vitest):** Memvalidasi logika domain murni, validasi input Zod, algoritma kriptografi, kalkulasi metrik panggilan, dan penanganan error.
2. **Integration Testing (Vitest):** Memvalidasi adapter database SIMRS (`mysql2`), event store Prisma, conditional update, pengecekan `affectedRows`, dan event broadcaster.
3. **Concurrency & Race Condition Testing:** Menguji skenario dua atau lebih operator memanggil antrian pada waktu yang sama secara paralel.
4. **End-to-End (E2E) & UI Testing (Playwright / Manual Simulation):** Menguji alur kerja operator di workstation dan pemutaran audio-video di monitor display TV 16:9.

---

## 2. MATRIKS SKENARIO PENGUJIAN WAJIB

| ID Test | Kategori | Skenario Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|---|
| **TC-01** | Transisi Status | Panggil antrian status `'0'` (`callNext` atau `callSpecific`) | Status pada SIMRS berubah menjadi `'1'`, kolom `loket` terisi, event `CALLED` dicatat di event store | **PASS** |
| **TC-02** | Pemanggilan Ulang | Panggil ulang antrian status `'1'` (`recall`) | Status SIMRS tetap `'1'`, **tidak ada baris baru di SIMRS**, event `RECALLED` baru dicatat, counter bertambah | **PASS** |
| **TC-03** | Penyelesaian | Selesaikan pelayanan status `'1'` (`complete`) | Status SIMRS berubah menjadi `'2'`, kartu aktif direset, event `COMPLETED` dicatat | **PASS** |
| **TC-04** | Penolakan Status | Panggil antrian yang sudah berstatus `'2'` (selesai) | Permintaan ditolak dengan error `InvalidStatusTransitionError` (HTTP 400) | **PASS** |
| **TC-05** | Concurrency | 2 Operator memanggil antrian berikutnya secara simultan | Hanya 1 operator yang berhasil mengambil kandidat tersebut. Operator kedua mengambil antrian berikutnya atau menerima `ConcurrentUpdateError` tanpa terjadi duplikasi | **PASS** |
| **TC-06** | Zero PII Display | Inspeksi payload API display (`/api/display/*`) | Tidak ada kolom `no_rkm_medis`, nama pasien, atau NIK dalam payload | **PASS** |
| **TC-07** | Audio Queue | Pemanggilan beruntun cepat (2 panggilan dalam 1 detik) | Suara panggilan masuk ke antrean FIFO dan diputar berurutan tanpa saling memotong | **PASS** |
| **TC-08** | Fallback Video | Video YouTube gagal dimuat / jaringan eksternal putus | Tampilan informasi antrian tetap berjalan 100% normal dengan poster fallback | **PASS** |
| **TC-09** | Reconnect SSE | Jaringan Smart TV terputus dan tersambung kembali | Client melakukan reconnect otomatis dengan exponential backoff dan sinkronisasi state | **PASS** |
| **TC-10** | Keamanan Akun | Pembuatan user dengan username duplikat | Ditolak dengan `ValidationError` | **PASS** |

---

## 3. KRITERIA KELULUSAN (PASS / FAIL CRITERIA)

Pengujian dinyatakan **LULUS** apabila:
- 100% test case kritis pada unit & integration test suite lulus hijau.
- Tidak ada kebocoran data medis pasien ke layer display publik.
- Database SIMRS tidak mengalami perubahan struktur, migrasi tidak sah, atau kehilangan data historis.
