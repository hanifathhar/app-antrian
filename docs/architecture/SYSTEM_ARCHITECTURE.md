# ARSITEKTUR SISTEM (SYSTEM ARCHITECTURE)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Target Sistem:** UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)  
**Versi:** 1.1.0  
**Status:** Baseline Disetujui  
**Tanggal:** 09 November 2026  

---

## 1. PENDAHULUAN

Queue SIMRS dirancang menggunakan pola **Clean / Hexagonal Architecture (Ports and Adapters)** untuk memastikan pemisahan tegas antara aturan bisnis antrian rumah sakit (*Core Domain*) dengan detail infrastruktur eksternal (*SIMRS MySQL*, *Queue SIMRS Internal DB*, *Real-time SSE Broadcaster*, dan *Web Presentation*).

---

## 2. DIAGRAM ARSITEKTUR UTAMA

```mermaid
flowchart TD
    subgraph Presentation ["Presentation Layer (Client)"]
        OP["Dashboard Operator Workstation<br/>(React 19 / Tailwind / shadcn)"]
        TV["Smart TV Display 16:9<br/>(SSE Client / Video Player / Audio Chime)"]
        ADM["Admin Console<br/>(User, Loket, Audit Logs)"]
    end

    subgraph API ["Next.js 16 Application Server (Server-Side Only)"]
        ROUTES["App Router API Handlers<br/>(/api/queue/*, /api/display/*, /api/health)"]
        AUTH["Auth & RBAC Middleware<br/>(JWT Session, Display Device Token)"]
        SSE["SSE Broadcaster Engine<br/>(Live Event Streaming)"]
        
        subgraph Domain ["Queue Core Domain Layer"]
            UC_CALL["CallNextQueueUseCase<br/>(Atomic Concurrency Guard)"]
            UC_RECALL["RecallQueueUseCase<br/>(Event Store Only)"]
            UC_COMPLETE["CompleteQueueUseCase<br/>(Status 1 -> 2)"]
            ERR["Domain Error System<br/>(Stable Error Codes)"]
        end
        
        subgraph Infrastructure ["Infrastructure & Adapters"]
            SIMRS_ADAPTER["SIMRS MySQL Adapter<br/>(mysql2 Parameterized Pool)"]
            PRISMA_CLIENT["Queue SIMRS DB Client<br/>(Prisma ORM)"]
            AUDIT["Structured Audit Logger"]
        end
    end

    subgraph Databases ["Database Boundary (Strict Separation)"]
        SIMRS_DB[("SIMRS Legacy MySQL<br/>Tabel: mlite_antrian_loket<br/>(READ / CONDITIONAL UPDATE)")]
        QUEUE_DB[("Queue SIMRS Internal MySQL<br/>Tabel: users, queue_call_events,<br/>queue_counters, display_devices")]
    end

    OP <-->|HTTPS REST| ROUTES
    TV <-->|HTTPS REST & SSE Stream| ROUTES
    ADM <-->|HTTPS REST| ROUTES
    
    ROUTES --> AUTH
    ROUTES --> Domain
    
    Domain --> SIMRS_ADAPTER
    Domain --> PRISMA_CLIENT
    Domain --> SSE
    Domain --> AUDIT
    
    SIMRS_ADAPTER <-->|mysql2 Pool| SIMRS_DB
    PRISMA_CLIENT <-->|Prisma Engine| QUEUE_DB
```

---

## 3. PRINSIP ISOLASI DATABASE

1. **Database SIMRS (Legacy):**
   - Dikelola tanpa Prisma.
   - Tidak ada migrasi atau DDL.
   - Hak akses minimum: `SELECT`, `UPDATE` hanya pada baris dan kolom yang disetujui (`status`, `loket`, `end_time`).
   - Sumber kebenaran status antrian utama (`0`, `1`, `2`).

2. **Database Queue SIMRS (Internal):**
   - Dikelola eksklusif oleh **Prisma ORM**.
   - Menyimpan seluruh data operasional aplikasi: akun pengguna, hak akses, loket, perangkat display, jejak audit, dan histori pemanggilan.
   - Menyimpan tabel event stream `queue_call_events` untuk mencatat setiap peristiwa pemanggilan ulang tanpa menyentuh tabel SIMRS.

