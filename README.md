# antrianpipa — Queue SIMRS (Sistem Pemanggilan Antrian Loket RSUD)

> **Versi:** 1.1.0  
> **Target Pengguna:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
> **Teknologi:** Next.js 15 • React 19 • TypeScript • Tailwind CSS • Prisma ORM • mysql2 • Server-Sent Events (SSE) • Web Audio API & Web Speech API

---

## 📌 Ringkasan Sistem

Queue SIMRS adalah aplikasi manajemen dan pemanggilan antrian loket pendaftaran rawat jalan rumah sakit yang dirancang untuk beroperasi secara modern, real-time, non-destruktif, dan terintegrasi langsung dengan database legacy SIMRS (`mlite_antrian_loket`).

### Prinsip Utama Sistem:
1. **Zero Data Destruction:** Dilarang menambah atau memodifikasi skema tabel SIMRS legacy. SIMRS diakses murni menggunakan driver `mysql2` dengan *parameterized queries* dan transaksi atomik `SELECT ... FOR UPDATE`.
2. **Pemisahan Database (Dual DB):** Database internal antrian dikelola oleh Prisma ORM untuk menyimpan akun pengguna, konfigurasi loket, display, riwayat pemanggilan, dan audit log tanpa mengotori database SIMRS.
3. **Sinkronisasi Real-Time (SSE):** Smart TV Display dan Dashboard Operator terhubung melalui Server-Sent Events dengan mekanisme reconnection otomatis dan buffer pemulihan event 20 slot.
4. **Audio Synthesizer Lokal:** Smart TV memutar lonceng dua-nada (Chime / Ding-dong) berbasis Web Audio API synthesizer murni dan pelafalan nomor antrian bahasa Indonesia berbasis Web Speech API tanpa ketergantungan API pihak ketiga.
5. **Zero PII Leakage:** Nomor rekam medis dan data sensitif pasien tidak pernah dikirimkan ke layar display publik Smart TV.

---

## 🚀 Panduan Memulai Cepat (Quick Start)

### 1. Prasyarat Sistem
- **Node.js:** Versi >= 20.x (disarankan v22 atau v24)
- **Package Manager:** `pnpm` (versi 10.x disarankan)
- **Database:** MySQL 8.x atau MariaDB 10.x yang berjalan pada server lokal/jaringan

### 2. Konfigurasi Lingkungan (`.env`)
Salin berkas konfigurasi atau sesuaikan berkas `.env` di root direktori:

```ini
NODE_ENV="development"
PORT=3000

# Database Internal Aplikasi (Prisma)
DATABASE_URL="mysql://root:@localhost:3306/db_antrian"

# Database SIMRS Legacy (MySQL2 Pool)
SIMRS_DB_HOST="localhost"
SIMRS_DB_PORT=3306
SIMRS_DB_USER="root"
SIMRS_DB_PASSWORD=""
SIMRS_DB_NAME="db_simrs"
SIMRS_DB_CONNECTION_LIMIT=10

# Autentikasi JWT
AUTH_SECRET="queue-simrs-enterprise-secret-key-min-32-chars-2026"
AUTH_EXPIRATION="8h"
```

### 3. Inisialisasi Database & Seeding
Jalankan perintah berikut untuk membuat skema database internal dan mengisi data awal (loket, admin, display):

```bash
# Push skema tabel internal ke MySQL (DATABASE_URL)
pnpm exec prisma db push

# Isi data awal loket dan akun default
pnpm db:seed
```

### 4. Menjalankan Aplikasi
```bash
# Mode Pengembang (Hot-reload)
pnpm dev

# Mode Produksi
pnpm build
pnpm start
```
Aplikasi akan aktif di `http://localhost:3000`.

---

## 🔑 Kredensial Default

Setelah menjalankan `pnpm db:seed`, gunakan akun berikut untuk masuk:

| Role | Username | Password | Deskripsi Hak Akses |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin` | `admin123` | Konfigurasi loket, manajemen user, manajemen TV, running text, dan ekspor laporan |
| **Operator Loket 1** | `operator1` | `operator123` | Pemanggilan antrian, pemanggilan ulang, dan penyelesaian antrian Loket 1 |

---

## 🖥️ Navigasi Halaman Utama

- **Halaman Login:** [`/login`](http://localhost:3000/login)
- **Dashboard Operator:** [`/dashboard`](http://localhost:3000/dashboard) (Dirancang 100% presisi sesuai desain prototype loket)
- **Display Smart TV (Lobi):** [`/display/TV-LOBBY-01`](http://localhost:3000/display/TV-LOBBY-01) (Landscape 16:9, Video Edukasi 70%, Panel Antrian 30%, Running Text)
- **Panel Administrator:** [`/admin`](http://localhost:3000/admin) (Manajemen Loket, Pengguna, Perangkat TV, Pengaturan Running Text & Video, serta Laporan)
- **Health Check API:** [`/api/health`](http://localhost:3000/api/health) (Memeriksa koneksi Prisma dan pool SIMRS secara real-time)

---

## 📂 Struktur Dokumentasi Proyek

Dokumentasi arsitektur, keamanan, pengujian, dan operasional tersedia lengkap di folder `docs/`:

- **Spesifikasi & Aturan Utama:** [spec.md](spec.md) dan [.rules](.rules)
- **Discovery & Analisis Data Empiris:**
  - [docs/DISCOVERY_REPORT.md](docs/DISCOVERY_REPORT.md)
  - [docs/TECHNICAL_GAP_ANALYSIS.md](docs/TECHNICAL_GAP_ANALYSIS.md)
  - [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)
  - [docs/RISK_REGISTER.md](docs/RISK_REGISTER.md)
- **Arsitektur & Integrasi:**
  - [docs/architecture/SYSTEM_ARCHITECTURE.md](docs/architecture/SYSTEM_ARCHITECTURE.md)
  - [docs/architecture/DATA_FLOW.md](docs/architecture/DATA_FLOW.md)
  - [docs/architecture/INTEGRATION_ARCHITECTURE.md](docs/architecture/INTEGRATION_ARCHITECTURE.md)
- **Keamanan & Pengujian:**
  - [docs/security/THREAT_MODEL.md](docs/security/THREAT_MODEL.md)
  - [docs/security/SECURITY_REVIEW.md](docs/security/SECURITY_REVIEW.md)
  - [docs/qa/TEST_PLAN.md](docs/qa/TEST_PLAN.md)
- **Operasional & Panduan Pengguna:**
  - [docs/deployment/DEPLOYMENT_GUIDE.md](docs/deployment/DEPLOYMENT_GUIDE.md)
  - [docs/BACKUP_AND_RECOVERY.md](docs/BACKUP_AND_RECOVERY.md)
  - [docs/OPERATOR_GUIDE.md](docs/OPERATOR_GUIDE.md)
  - [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md)
  - [docs/RELEASE_NOTES.md](docs/RELEASE_NOTES.md)

---

## 🧪 Pengujian & Kualitas Kode

```bash
# Menjalankan seluruh Unit Tests (Vitest)
pnpm test

# Pengecekan Type Safety TypeScript (Strict Mode)
pnpm typecheck

# Pengujian E2E (Playwright)
pnpm test:e2e
```

>>>>>>> 3f79b66 (feat: complete SIMRS queue call system with Smart TV audio ducking, operator dashboard, and admin management)
