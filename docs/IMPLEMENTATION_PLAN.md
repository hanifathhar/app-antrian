# RENCANA IMPLEMENTASI PROYEK (IMPLEMENTATION PLAN)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  
**Penanggung Jawab:** Technical Lead & Professional Engineering Team  

---

## 1. PENDEKATAN & METODOLOGI

Pengembangan aplikasi Queue SIMRS dilaksanakan secara bertahap (*Phased Engineering Delivery*) dengan mengacu pada prinsip **Specification before Implementation**, **Test-Driven Development (TDD)**, dan **Strict Quality Gates**.

Setiap fase memiliki sasaran terukur (*deliverables*), pengujian wajib (*verification*), dan pintu kelulusan (*quality gate*) yang harus dipenuhi sebelum melanjutkan ke fase berikutnya.

---

## 2. STRUKTUR FOLDER TARGET (NEXT.JS 16 APP ROUTER)

Aplikasi akan disusun dengan pola arsitektur bersih (*Clean / Hexagonal Architecture*):

```text
antrianpipa/
├── .env.example
├── .rules                      # Aturan engineering mutlak
├── spec.md                     # Single Source of Truth
├── prototype.png               # Referensi visual utama UI/UX
├── dump-db_simrs-*.sql         # Database dump SIMRS
├── docs/                       # Dokumentasi teknik lengkap
│   ├── DISCOVERY_REPORT.md
│   ├── TECHNICAL_GAP_ANALYSIS.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── RISK_REGISTER.md
│   ├── architecture/
│   ├── design/
│   ├── security/
│   └── qa/
├── prisma/                     # Database Queue SIMRS (Prisma ORM)
│   ├── schema.prisma
│   └── migrations/
├── public/                     # Aset statis, audio chime, video fallback
│   ├── audio/
│   │   ├── bell.mp3
│   │   └── numbers/
│   └── videos/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/login/
│   │   ├── (operator)/dashboard/
│   │   ├── (display)/display/[deviceCode]/
│   │   ├── (admin)/admin/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/
│   │   │   ├── queue/
│   │   │   │   ├── summary/route.ts
│   │   │   │   ├── waiting/route.ts
│   │   │   │   ├── active/route.ts
│   │   │   │   ├── call-next/route.ts
│   │   │   │   ├── [kd]/call/route.ts
│   │   │   │   ├── [kd]/recall/route.ts
│   │   │   │   └── [kd]/complete/route.ts
│   │   │   ├── display/[deviceCode]/
│   │   │   │   ├── state/route.ts
│   │   │   │   └── events/route.ts   # SSE Endpoint
│   │   │   └── health/route.ts
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/             # Reusable UI Components
│   │   ├── ui/                 # shadcn/ui primitives
│   │   ├── operator/           # Komponen Dashboard Operator
│   │   ├── display/            # Komponen TV Display 16:9
│   │   └── shared/             # Komponen bersama (Header, Clock, dsb.)
│   ├── core/                   # Domain & Business Logic (Framework-independent)
│   │   ├── entities/
│   │   ├── errors/
│   │   ├── use-cases/
│   │   └── events/
│   ├── infrastructure/         # External Services & Adapters
│   │   ├── db/
│   │   │   ├── prisma.ts       # Queue SIMRS DB Client
│   │   │   └── simrs-mysql.ts  # SIMRS MySQL Pool Adapter (mysql2)
│   │   ├── sse/                # SSE Broadcaster & Event Store
│   │   └── logging/            # Structured Logger
│   └── lib/                    # Utilities, validasi Zod, helpers
├── tests/                      # Unit, Integration, & E2E Suites
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── playwright.config.ts
```

---

## 3. ROADMAP TAHAPAN PENGEMBANGAN (PHASE 0 S.D. PHASE 7)

### PHASE 0 — Discovery & Reverse Engineering (SAAT INI)
- **Tugas:**
  1. Pemeriksaan mendalam terhadap `.rules`, `spec.md`, dan prototype visual.
  2. Analisis empiris data tabel `mlite_antrian_loket` pada dump database.
  3. Pemetaan semantik kolom `type`, `loket`, `noantrian`, `start_time`, `end_time`.
  4. Penyusunan dokumen `DISCOVERY_REPORT.md`, `TECHNICAL_GAP_ANALYSIS.md`, `IMPLEMENTATION_PLAN.md`, dan `RISK_REGISTER.md`.
- **Quality Gate:** Persetujuan pemilik proyek atas temuan discovery dan strategi arsitektur sebelum scaffolding kode dan mutasi database.

---

### PHASE 1 — Architecture & Foundation
- **Tugas:**
  1. Inisialisasi Next.js 16 App Router dengan React 19, TypeScript strict mode, Tailwind CSS, dan shadcn/ui.
  2. Setup Prisma ORM untuk database Queue SIMRS (`DATABASE_URL`).
  3. Desain `prisma/schema.prisma` (User, Role, Counter, OperatorAssignment, DisplayDevice, CallEvent, AuditLog, AppSetting).
  4. Setup koneksi adapter `mysql2` untuk database SIMRS (`SIMRS_DATABASE_*`).
  5. Setup validasi konfigurasi environment berbasis Zod (`src/lib/env.ts`).
  6. Setup autentikasi Auth.js dengan password hashing Argon2/Bcrypt dan session secure.
  7. Setup endpoint health check `/api/health`.
- **Deliverables:** Scaffold project, skema Prisma terkompilasi, SIMRS adapter teruji koneksinya, autentikasi dasar.
- **Quality Gate:** Health check lulus, koneksi kedua database terverifikasi terpisah dan aman.

---

### PHASE 2 — Queue Core Engine (Service Layer & Business Rules)
- **Tugas:**
  1. Implementasi SIMRS Queue Repository (`mysql2`):
     - `getWaitingQueues(date, type)`
     - `getActiveQueue(date, loket, type)`
     - `callNextQueueAtomic(loket, type)` (dengan row locking & conditional update)
     - `recallQueue(kd)` (verifikasi status `1`, tanpa DML SIMRS, insert ke event store)
     - `completeQueue(kd, loket)` (conditional update `status = '2'`)
     - `callSpecificNumber(noantrian, loket, type)`
  2. Implementasi Queue Application Services dengan validasi Zod dan idempotency handling.
  3. Implementasi audit logging untuk seluruh aksi pemanggilan dan penyelesaian.
  4. Implementasi API endpoints (`/api/queue/*`).
- **Deliverables:** Service layer, repository layer, API endpoints, unit tests & integration tests.
- **Quality Gate:** Seluruh transisi status (`0 -> 1`, `1 -> 1`, `1 -> 2`, penolakan `2`) lulus 100% pada integration tests.

---

### PHASE 3 — Operator Dashboard Interface
- **Tugas:**
  1. Implementasi Sidebar Navigasi dengan Dark Navy theme `#0c2340`, logo palang, menu item, dan user profile footer.
  2. Implementasi Header Operator dengan badge tanggal, live digital clock, dan status koneksi live.
  3. Implementasi Tabel Antrian Menunggu (badge total menunggu, kolom No., No. Antrian, Waktu).
  4. Implementasi Kartu "Sedang Dipanggil" hijau (`#16a34a`) dengan nomor raksasa, loket, waktu panggil, dan counter panggil.
  5. Implementasi 3 Tombol Utama: Panggil Berikutnya (hijau), Panggil Ulang (biru), Selesaikan Pelayanan (oranye).
  6. Implementasi Tombol Sekunder: Panggil Nomor (modal dialog) dan Lewati.
  7. Implementasi Modal Konfirmasi Selesaikan Pelayanan.
  8. Implementasi Tabel Riwayat Pemanggilan dengan badge status.
  9. Optimistic UI updates dan integrasi Server-Sent Events / re-fetch otomatis.
- **Deliverables:** Halaman Dashboard Operator lengkap, responsif, dan identik dengan referensi prototype visual.
- **Quality Gate:** Operator workflow lulus manual testing dan E2E test Playwright.

---

### PHASE 4 — Smart TV Display & Audio Engine
- **Tugas:**
  1. Implementasi Layar Display TV rasio 16:9 (1920×1080) landscape.
  2. Implementasi Top Header (Logo palang, "RSUD Tapanuli Selatan", tanggal, jam raksasa digital).
  3. Implementasi Video Player edukasi (70% lebar konten) dengan fallback jika pemutaran video gagal.
  4. Implementasi Panel Antrian (30% lebar konten) dengan kartu nomor aktif raksasa kuning dan daftar 3 antrian berikutnya.
  5. Implementasi Running Text Footer informasi publik.
  6. Implementasi Server-Sent Events (SSE) Client pada TV dengan auto-reconnect dan indikator status koneksi.
  7. Implementasi Audio Queue Service: Web Speech API (ID-ID) dengan fallback chime lokal, visual flash animation saat panggil/recall, dan modal interaksi awal untuk membuka izin autoplay audio browser.
- **Deliverables:** Halaman TV Display `/display/[deviceCode]`, audio engine, visual highlighting, running text.
- **Quality Gate:** Pengujian pemanggilan baru dan pemanggilan ulang pada resolusi 1080p, audio bersuara lancar tanpa menghentikan video.

---

### PHASE 5 — Administration, Configuration & Reporting
- **Tugas:**
  1. Manajemen Pengguna (Admin, Operator, Auditor).
  2. Manajemen Loket (Kode loket, nama loket, tipe antrian).
  3. Manajemen Perangkat Display (Device token generator, scope loket display).
  4. Pengaturan Aplikasi (Identitas RS, URL/ID Video YouTube atau lokal, running text, suara/volume).
  5. Riwayat Lengkap & Laporan Operasional Antrian.
- **Deliverables:** Modul admin dan laporan operasional.
- **Quality Gate:** Hak akses RBAC teruji secara ketat, konfigurasi tersimpan dengan benar di database Queue SIMRS.

---

### PHASE 6 — Security Hardening, Concurrency & QA
- **Tugas:**
  1. Threat modeling dan review keamanan menyeluruh (OWASP Top 10).
  2. Concurrency stress test: simulasi 2-5 operator memanggil bersamaan.
  3. Verifikasi Zero PII pada display publik dan audit log.
  4. Regression testing, unit testing (Vitest), dan E2E testing (Playwright).
  5. Penanganan error terpusat dan sanitasi pesan error (tanpa kebocoran stack trace/SQL).
- **Deliverables:** Laporan QA, laporan security review, hasil test suite.
- **Quality Gate:** Zero critical/high vulnerabilities, 100% test kritis lulus.

---

### PHASE 7 — Deployment & Production Readiness
- **Tugas:**
  1. Penyusunan konfigurasi production (`next build`, PM2 / Docker).
  2. Prosedur backup dan pemulihan database Queue SIMRS.
  3. Panduan operasional Petugas Loket & Administrator.
  4. Checklist pra-rilis (*Go-Live Checklist*).
- **Deliverables:** Dokumen deployment, panduan pengguna, production build terverifikasi.
- **Quality Gate:** Persetujuan pemilik proyek untuk go-live operasional.

---

## 4. DEFINITION OF DONE (DoD)

Setiap tahapan dinyatakan selesai hanya jika:
- Seluruh spesifikasi pada `spec.md` dan aturan pada `.rules` terpenuhi.
- Desain antarmuka setia pada prototype desain (`prototype.png`).
- Tidak ada operasi destruktif atau mutasi skema pada database SIMRS.
- Seluruh pengujian otomatis dan manual yang disyaratkan berhasil dijalankan dan didokumentasikan.

