# ARSITEKTUR INTEGRASI DATABASE (INTEGRATION ARCHITECTURE)
## Batas Integrasi Database SIMRS vs Database Queue SIMRS
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  

---

## 1. BATAS INTEGRASI DUAL DATABASE

Untuk menjaga stabilitas sistem rumah sakit yang sudah berjalan, Queue SIMRS menerapkan batas tegas pemisahan tanggung jawab antara database sumber SIMRS dan database aplikasi pendamping.

```text
+-------------------------------------------------------------------------------+
|                             QUEUE SIMRS BACKEND                               |
|                                                                               |
|       +----------------------------+     +----------------------------+       |
|       |     SIMRS Adapter Layer    |     |   Internal Repository Layer|       |
|       |    Driver: mysql2/promise  |     |   Driver: Prisma Client    |       |
|       +--------------+-------------+     +-------------+--------------+       |
+----------------------|---------------------------------|----------------------+
                       |                                 |
              Koneksi Terpisah                  Koneksi Terpisah
                       |                                 |
                       v                                 v
        +----------------------------+     +----------------------------+
        |     SIMRS MySQL Database   |     |   Queue SIMRS Internal DB  |
        |        (Legacy Host)       |     |     (Dedicated Schema)     |
        +----------------------------+     +----------------------------+
        | Tabel: mlite_antrian_loket |     | Tabel: users               |
        |                            |     | Tabel: queue_counters      |
        | Sifat:                     |     | Tabel: queue_call_events   |
        | - Status string: '0','1','2|     | Tabel: display_devices     |
        | - Dilarang DDL/Migration   |     | Tabel: command_logs        |
        | - Dilarang DROP/TRUNCATE   |     |                            |
        | - Zero PII Display         |     | Sifat:                     |
        | - Conditional Update Only  |     | - Managed by Prisma Migrate|
        +----------------------------+     +----------------------------+
```

---

## 2. KONTRAK OPERASI BACA & TULIS SIMRS

### 2.1 Operasi Baca (Read Contracts)
- **Ambil Antrian Menunggu:**
  ```sql
  SELECT kd, type, noantrian, postdate, start_time, status, loket
  FROM mlite_antrian_loket
  WHERE postdate = ? AND status = '0' AND type = ?
  ORDER BY kd ASC;
  ```
- **Ambil Antrian Aktif per Loket:**
  ```sql
  SELECT kd, type, noantrian, postdate, start_time, status, loket
  FROM mlite_antrian_loket
  WHERE postdate = ? AND status = '1' AND loket = ? AND type = ?
  LIMIT 1;
  ```

### 2.2 Operasi Tulis (Write Contracts)
- **Panggil Antrian Menunggu (0 $\rightarrow$ 1):**
  ```sql
  UPDATE mlite_antrian_loket
  SET status = '1', loket = ?, end_time = CURTIME()
  WHERE kd = ? AND status = '0';
  ```
- **Selesaikan Pelayanan (1 $\rightarrow$ 2):**
  ```sql
  UPDATE mlite_antrian_loket
  SET status = '2', end_time = CURTIME()
  WHERE kd = ? AND status = '1';
  ```
- **Panggil Ulang (1 $\rightarrow$ 1):**
  - **TIDAK ADA QUERY UPDATE/INSERT KE SIMRS.**
  - Pencatatan event dilakukan 100% pada tabel internal `queue_call_events`.

---

## 3. PROTOKOL REKONSILIASI & PENANGANAN GANGGUAN JARINGAN

1. **SIMRS Connection Pool Exhaustion:**
   Adapter membatasi koneksi pool ke nilai aman (`connectionLimit: 10`) untuk mencegah overload pada server database SIMRS.
2. **Koneksi Terputus:**
   Jika query ke SIMRS gagal akibat timeout atau socket error, operasi segera dihentikan, melempar `SimrsUnavailableError` (HTTP 503), dan UI menampilkan status peringatan koneksi kepada operator tanpa memicu data tidak konsisten.

