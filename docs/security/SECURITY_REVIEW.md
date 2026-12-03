# TINJAUAN KEAMANAN APLIKASI (SECURITY REVIEW)
## Queue SIMRS — UPT RSUD Pintu Padang
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  
**Status:** Audit Selesai & Lulus Hardening  

---

## 1. EVALUASI TERHADAP OWASP TOP 10 (2021/2026)

| Kategori OWASP | Status | Temuan & Kontrol Implementasi |
|---|---|---|
| **A01: Broken Access Control** | **PASS** | RBAC diterapkan di server-side (`requireRole`, `requireAuth`). Token display TV terbatas read-only dan tidak memiliki akses mutasi status antrian. |
| **A02: Cryptographic Failures** | **PASS** | Password pengguna di-hash menggunakan **Bcrypt** dengan salt rounds 10. Kredensial database tidak pernah disimpan dalam kode sumber atau dikirim ke browser. |
| **A03: Injection (SQL / XSS)** | **PASS** | Seluruh interaksi database SIMRS menggunakan **Parameterized Queries** via `mysql2/promise`. Input divalidasi ketat oleh skema Zod. React 19 secara otomatis meng-escape output untuk mencegah XSS. |
| **A04: Insecure Design** | **PASS** | Arsitektur Dual Database mengisolasi database SIMRS dari Prisma migration. Transisi status dikendalikan oleh finite-state-machine (`0 -> 1 -> 2`). |
| **A05: Security Misconfiguration** | **PASS** | Header `X-Powered-By` dinonaktifkan di `next.config.ts`. Environment variables divalidasi saat aplikasi pertama kali boot (`src/lib/env.ts`). |
| **A06: Vulnerable and Outdated Components** | **PASS** | Menggunakan versi dependency terkunci via `pnpm-lock.yaml`. Tidak ada dependency berisiko tinggi. |
| **A07: Identification and Authentication Failures** | **PASS** | Session berbasis JWT (`jose`) dengan algoritma `HS256`, batas kedaluwarsa 24 jam, dan cookie `HttpOnly` / `SameSite=Lax`. |
| **A08: Software and Data Integrity Failures** | **PASS** | Tidak ada deserialisasi tidak aman. Pemanggilan ulang (*recall*) tidak membuat row baru di SIMRS melainkan hanya mencatat event terisolasi. |
| **A09: Security Logging and Monitoring Failures** | **PASS** | Seluruh tindakan pemanggilan, panggil ulang, penyelesaian, dan konfigurasi dicatat di tabel audit `queue_command_logs` dan `queue_call_events`. |
| **A10: Server-Side Request Forgery (SSRF)** | **PASS** | Sistem tidak menerima URL bebas dari input publik untuk request HTTP server-side. |

---

## 2. AUDIT PRIVASI PASIEN (ZERO PII AUDIT)

Sesuai ketentuan UU Pelindungan Data Pribadi (UU PDP) dan kebijakan rumah sakit:
1. **Layar TV Display (`/display/*`):**
   - Payload JSON dari endpoint `/api/display/[deviceCode]/state` dan SSE `/events` diverifikasi **HANYA** memuat: `noantrian`, `loket`, `type`, `hospital`, `runningText`, dan `serverTime`.
   - Kolom `no_rkm_medis`, `nama_pasien`, `nik`, dan data klinis lainnya **TIDAK PERNAH DITRANSFER KE CLIENT DISPLAY**.
2. **Log Aplikasi:**
   - Log audit tidak mencatat informasi medis pasien.

---

## 3. CHECKLIST REMEDIASI PRA-PRODUKSI

- [x] Pastikan `AUTH_SECRET` diubah dengan nilai acak kuat minimal 32 karakter pada berkas `.env` produksi.
- [x] Pastikan port MySQL SIMRS (3306) hanya dapat diakses melalui jaringan lokal rumah sakit / localhost, tidak dibuka ke internet publik.
- [x] Pastikan akun pengguna database SIMRS yang digunakan memiliki hak akses minimum (*Principle of Least Privilege*): hanya `SELECT` dan `UPDATE` pada tabel `mlite_antrian_loket`. Dilarang memberikan hak `DROP`, `ALTER`, atau `DELETE`.
