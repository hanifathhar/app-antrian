# PANDUAN DEPLOYMENT PRODUKSI (DEPLOYMENT GUIDE)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi:** 1.1.0  
**Tanggal:** 09 November 2026  

---

## 1. PRASYARAT SERVER PRODUKSI

- **Sistem Operasi:** Linux (Ubuntu 22.04 LTS / Debian 12) atau Windows Server 2022.
- **Node.js Runtime:** Node.js v20 LTS atau v22/v24 LTS (`node -v`).
- **Package Manager:** `pnpm` v10+ (`npm install -g pnpm`).
- **Process Manager:** `pm2` (`npm install -g pm2`).
- **Reverse Proxy:** Nginx dengan konfigurasi dukungan Server-Sent Events (SSE) tanpa buffering.
- **Database:**
  - MySQL Server untuk database SIMRS eksisting (`db_simrs`).
  - MySQL Server untuk database Queue SIMRS internal (`db_queue_simrs`).

---

## 2. LANGKAH-LANGKAH DEPLOYMENT

### 2.1 Clone & Persiapan Direktori
```bash
cd /var/www
git clone <repository_url> queue-simrs
cd queue-simrs
```

### 2.2 Konfigurasi Environment (`.env`)
Salin berkas `.env.example` menjadi `.env` produksi:
```bash
cp .env.example .env
```
Sesuaikan variabel dengan konfigurasi jaringan rumah sakit:
```ini
NODE_ENV="production"
PORT=3000

# 1. Database Queue SIMRS (Prisma)
DATABASE_URL="mysql://queue_user:SecureQueuePass123!@127.0.0.1:3306/db_queue_simrs"

# 2. Database SIMRS Legacy (mysql2)
# Akses hanya diberikan hak SELECT dan UPDATE pada mlite_antrian_loket
SIMRS_DATABASE_HOST="192.168.1.100"
SIMRS_DATABASE_PORT="3306"
SIMRS_DATABASE_USER="antrian_service"
SIMRS_DATABASE_PASSWORD="SecureSimrsPass456!"
SIMRS_DATABASE_NAME="db_simrs"
SIMRS_DATABASE_CONNECTION_LIMIT="15"

# 3. Kunci Rahasia Autentikasi
AUTH_SECRET="GantiDenganStringAcakMinimal32KarakterKuatDanRahasia!"
NEXTAUTH_URL="http://192.168.1.50:3000"

# 4. Pengaturan Default Institusi
DEFAULT_HOSPITAL_NAME="UPT RSUD Pintu Padang"
DEFAULT_HOSPITAL_SUBTITLE="Rumah Sakit Umum Daerah"
DEFAULT_TIMEZONE="Asia/Jakarta"
DEFAULT_VIDEO_ID="G4im8_n0OoI"
```

### 2.3 Instalasi Dependensi & Migrasi Database Internal
```bash
pnpm install --frozen-lockfile
pnpm exec prisma db push
```
*Catatan Penting: Perintah `prisma db push` hanya berjalan pada database Queue SIMRS internal (`DATABASE_URL`). Database SIMRS tidak tersentuh migrasi.*

### 2.4 Kompilasi Production Build
```bash
pnpm build
```

### 2.5 Jalankan Menggunakan PM2
Buat berkas `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [
    {
      name: "queue-simrs",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      instances: "max",
      exec_mode: "cluster",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
  ],
};
```
Jalankan proses:
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

---

## 3. KONFIGURASI REVERSE PROXY NGINX (DENGAN DUKUNGAN SSE)

Untuk memastikan Server-Sent Events (SSE) pada display Smart TV tidak tertahan oleh buffering proxy:

```nginx
server {
    listen 80;
    server_name antrian.rsudpintupadang.local;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # Konfigurasi Wajib untuk Server-Sent Events (SSE)
        proxy_set_header Connection '';
        proxy_buffering off;
        proxy_cache off;
        chunked_transfer_encoding off;
        proxy_read_timeout 86400s;
    }
}
```

---

## 4. PROSEDUR VERIFIKASI PRA-OPERASIONAL (SMOKE TEST)

1. Buka browser dan akses `http://<IP_SERVER>:3000/api/health`.
   - Pastikan respons menunjukkan `"status": "HEALTHY"` dan dependensi SIMRS `UP`.
2. Buka Dashboard Operator di `http://<IP_SERVER>:3000/dashboard`.
   - Pastikan waktu berdetak dan daftar antrian menunggu muncul.
3. Buka Layar TV di `http://<IP_SERVER>:3000/display/TV-1`.
   - Pastikan video berputar dan teks pengumuman berjalan lancar.

