# PROSEDUR BACKUP & PEMULIHAN SISTEM (BACKUP & RECOVERY)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  

---

## 1. STRATEGI CADANGAN (BACKUP STRATEGY)

Pencadangan data dibagi menjadi dua kategori berdasarkan pemisahan database:

### 1.1 Database Queue SIMRS Internal (`db_queue_simrs`)
Menyimpan data akun pengguna, loket, event log pemanggilan (`queue_call_events`), dan jejak audit.
- **Frekuensi:** Harian otomatis setiap pukul 23:59 WIB.
- **Retensi:** 90 hari kalender.
- **Skrip Cron Cadangan (`backup-queue.sh`):**
  ```bash
  #!/bin/bash
  BACKUP_DIR="/var/backups/queue_simrs"
  TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
  mkdir -p $BACKUP_DIR

  mysqldump -u root -p'Password' db_queue_simrs | gzip > "$BACKUP_DIR/queue_db_$TIMESTAMP.sql.gz"

  # Hapus cadangan yang lebih tua dari 90 hari
  find $BACKUP_DIR -type f -name "*.sql.gz" -mtime +90 -delete
  ```

### 1.2 Tabel Sumber Antrian SIMRS (`mlite_antrian_loket`)
- Tim pengembang Queue SIMRS **TIDAK MENGUBAH STRUKTUR** tabel SIMRS.
- Pastikan backup harian SIMRS rumah sakit yang sudah berjalan tetap mencakup tabel `mlite_antrian_loket`.

---

## 2. PROSEDUR PEMULIHAN SISTEM (DISASTER RECOVERY)

Jika terjadi insiden crash pada server aplikasi atau korupsi database:

### 2.1 Pemulihan Database Queue SIMRS
```bash
# 1. Ekstrak cadangan terbaru
gunzip < /var/backups/queue_simrs/queue_db_20261109_235900.sql.gz > restore.sql

# 2. Impor kembali ke MySQL
mysql -u root -p'Password' db_queue_simrs < restore.sql

# 3. Sinkronkan skema Prisma jika ada perubahan versi
pnpm exec prisma db push
```

### 2.2 Pemulihan Proses Aplikasi
```bash
# Restart proses di PM2
pm2 restart queue-simrs

# Verifikasi status kesehatan sistem
curl -s http://localhost:3000/api/health | jq .
```

---

## 3. RENCANA ROLLBACK CEPAT

Jika rilis versi baru mengalami kendala di lingkungan produksi:
1. Kembalikan ke tag git rilis stabil sebelumnya:
   ```bash
   git checkout tags/v1.0.0
   pnpm install --frozen-lockfile
   pnpm build
   pm2 restart queue-simrs
   ```
2. Database SIMRS dipastikan aman karena tidak ada modifikasi skema DDL yang dilakukan oleh aplikasi ini.

